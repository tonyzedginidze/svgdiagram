import React from "react";
import {
  englishLabels,
  Badge, BADGE_SIZES, Connector, Surface, TYPE_SCALE, TextLines, anyBoxesOverlap, evenCeil, measureBadgeLabel, pointAlongPath, rampColors, roundCoordinate,
  styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The trail follows a rising S-curve, a cubic through controls in a unit box (start bottom left, goal top right), drawn
// perStep px wide and tall for every step and grown by growth until every label clears the prints, badges and each other.
const CURVE = Object.freeze({ perStep: [112, 58], controls: [[0, 1], [0.56, 1], [0.44, 0], [1, 0]], growth: 0.05, maxScale: 3 });
// A right footprint in its own frame, toes up (-y), drawn scale times larger: the sole (rounded heel, straight outer
// edge, the arch pinched in on the inner side, the broad ball) and five toe pads from the big toe on the inner side to
// the little toe on the outer side, as [cx, cy, rx, ry, tilt]. outline traces the outermost points for clearance.
const FOOT = Object.freeze({
  sole: "M0 31C5 31 8.6 27 8.6 21.5C8.6 13 11.5 4 13 -5C14.4 -13.5 10.6 -20.5 2 -20.8C-6.4 -21 -13.4 -16.8 -13.4 -9.6C-13.4 -3 -5 1 -4 8.5C-3.4 13.5 -8.6 16 -8.6 21.5C-8.6 27 -5 31 0 31Z",
  toes: [[-9.5, -29.6, 5, 6.4, -8], [-0.3, -29.4, 3.4, 4, 0], [6.7, -27.4, 3.1, 3.6, 10], [12.4, -22.6, 2.7, 3.1, 20], [16, -17.4, 2.3, 2.6, 30]],
  outline: [[0, 31], [6, 29], [8.6, 21.5], [10, 12], [12, 2], [14, -8], [15, -13], [18.3, -17.4], [17, -20], [15.1, -22.6], [13, -25.5], [9.8, -27.4], [6.7, -31],
    [3.1, -29.4], [-0.3, -33.4], [-4.5, -30], [-9.5, -36], [-14.5, -29.6], [-13.4, -18], [-13.4, -9.6], [-8, -2], [-4, 8.5], [-8.6, 21.5], [-6, 29]],
  scale: 0.95,
});
// A pair walks the trail: the left print stride px behind the pair's point and the right stride px ahead, each gauge px
// either side of the trail and turned toeOut degrees outward.
const PAIR = Object.freeze({ stride: 11, gauge: 14, toeOut: 7 });
// The numbered badge sits gap px off the pair's outer print on its label side; the badge lists clearance points on its rim.
const BADGE = Object.freeze({ size: "xs", gap: 6, rim: 12 });
// A label's leader leaves the badge and runs leader px, lengthened by leaderStep up to maxLeader until the label keeps
// clearance px from every print and badge; labels keep clearance px from each other.
const LABEL = Object.freeze({ width: 168, leader: 20, leaderStep: 4, maxLeader: 96, titleGap: 3, clearance: 10, noteGap: 14 });
const SCHEMATIC_NOTE = "Schematic: equal strides show order, not duration";

const add = (point, vector, length) => point.map((value, axis) => value + vector[axis] * length);
const roundPoint = (point) => point.map(roundCoordinate);

function trailPath(scale, count) {
  const [width, height] = CURVE.perStep.map((size) => size * count * scale);
  const [start, ...rest] = CURVE.controls.map(([x, y]) => [roundCoordinate(x * width), roundCoordinate(y * height)]);
  return `M${start.join(" ")}C${rest.map((point) => point.join(" ")).join(" ")}`;
}

function footPrint(center, degrees, mirror) {
  const radians = degrees * Math.PI / 180, [cos, sin] = [Math.cos(radians), Math.sin(radians)];
  const place = ([x, y]) => {
    const [fx, fy] = [x * FOOT.scale * (mirror ? -1 : 1), y * FOOT.scale];
    return [center[0] + fx * cos - fy * sin, center[1] + fx * sin + fy * cos];
  };
  return { x: roundCoordinate(center[0]), y: roundCoordinate(center[1]), degrees: roundCoordinate(degrees), mirror, outline: FOOT.outline.map(place) };
}

function walkPair(path, fraction) {
  const { x, y, angle } = pointAlongPath(path, fraction);
  const radians = angle * Math.PI / 180, tangent = [Math.cos(radians), Math.sin(radians)], left = [tangent[1], -tangent[0]];
  const heading = angle + 90;
  const leftFoot = footPrint(add(add([x, y], tangent, -PAIR.stride), left, PAIR.gauge), heading - PAIR.toeOut, true);
  const rightFoot = footPrint(add(add([x, y], tangent, PAIR.stride), left, -PAIR.gauge), heading + PAIR.toeOut, false);
  return { center: [x, y], left, feet: [leftFoot, rightFoot] };
}

function insideBox(box, [x, y], margin) {
  return x > box.left - margin && x < box.right + margin && y > box.top - margin && y < box.bottom + margin;
}

function badgeOf(pair, side, radius) {
  const normal = pair.left.map((value) => value * side);
  const reach = Math.max(...pair.feet.flatMap((foot) => foot.outline).map((point) => (point[0] - pair.center[0]) * normal[0] + (point[1] - pair.center[1]) * normal[1]));
  const center = add(pair.center, normal, reach + BADGE.gap + radius);
  const rim = Array.from({ length: BADGE.rim }, (_, index) => add(center, [Math.cos(index * 2 * Math.PI / BADGE.rim), Math.sin(index * 2 * Math.PI / BADGE.rim)], radius));
  return { normal, center, rim, edge: add(center, normal, radius) };
}

function placeLabel(badge, label, obstacles) {
  const { normal } = badge;
  const reach = Math.min(...[label.width / 2, label.height / 2].map((half, axis) => Math.abs(normal[axis]) > 1e-6 ? half / Math.abs(normal[axis]) : Infinity));
  for (let leader = LABEL.leader; leader <= LABEL.maxLeader; leader += LABEL.leaderStep) {
    const anchor = add(badge.edge, normal, leader);
    const [cx, cy] = add(anchor, normal, reach);
    const box = { left: cx - label.width / 2, right: cx + label.width / 2, top: cy - label.height / 2, bottom: cy + label.height / 2 };
    if (obstacles.some((point) => insideBox(box, point, LABEL.clearance))) continue;
    const align = normal[0] > 0.5 ? "start" : normal[0] < -0.5 ? "end" : "middle";
    return { anchor, box, align, textX: align === "start" ? box.left : align === "end" ? box.right : cx };
  }
  return undefined;
}

function arrange(labels, scale, radius) {
  const path = trailPath(scale, labels.length);
  const pairs = labels.map((_, index) => walkPair(path, (index + 0.5) / labels.length));
  const badges = pairs.map((pair, index) => badgeOf(pair, index % 2 === 0 ? 1 : -1, radius));
  const obstacles = [...pairs.flatMap((pair) => pair.feet.flatMap((foot) => foot.outline)), ...badges.flatMap((badge) => badge.rim)];
  const placed = badges.map((badge, index) => placeLabel(badge, labels[index], obstacles));
  const clear = placed.every(Boolean) && !anyBoxesOverlap(placed.map((label) => label.box), LABEL.clearance);
  return { clear, pairs, badges, placed, obstacles };
}

export function layoutFootprintTrail({ steps }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const radius = BADGE_SIZES[BADGE.size].badgeSize / 2;
  const labels = steps.map((step, index) => {
    const title = wrapLines(step.title, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const description = wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const number = measureBadgeLabel(String(index + 1), { size: BADGE.size, measureText });
    return { title, description, number, width: Math.max(title.width, description.width), height: title.height + LABEL.titleGap + description.height };
  });
  let scale = 1, scene = arrange(labels, scale, radius);
  while (!scene.clear) {
    scale += CURVE.growth;
    if (scale > CURVE.maxScale) throw new Error("Footprint trail labels never clear the prints");
    scene = arrange(labels, scale, radius);
  }
  const note = wrapLines(localize(SCHEMATIC_NOTE), { style: TYPE_SCALE.small, maxWidth: LABEL.width * 3, measureText });
  const painted = [...scene.obstacles, ...scene.placed.flatMap(({ box }) => [[box.left, box.top], [box.right, box.bottom]])];
  const [left, top] = [0, 1].map((axis) => Math.min(...painted.map((point) => point[axis])));
  const [right, bottom] = [0, 1].map((axis) => Math.max(...painted.map((point) => point[axis])));
  const origin = [Math.ceil(padding - left), Math.ceil(padding - top)];
  const noteY = roundCoordinate(bottom + LABEL.noteGap);
  return {
    width: evenCeil(Math.max(right - left, note.width) + padding * 2),
    height: evenCeil(noteY + note.height - top + padding * 2),
    origin, note, noteX: roundCoordinate(left), noteY, radius,
    pairs: scene.pairs.map((pair, index) => {
      const label = labels[index], placed = scene.placed[index], badge = scene.badges[index];
      return {
        feet: pair.feet.map(({ x, y, degrees, mirror }) => ({ x, y, degrees, mirror })),
        badge: roundPoint(badge.center), edge: roundPoint(badge.edge), anchor: roundPoint(placed.anchor),
        number: label.number, title: label.title, description: label.description, align: placed.align,
        textX: roundCoordinate(placed.textX), titleY: roundCoordinate(placed.box.top), descriptionY: roundCoordinate(placed.box.top + label.title.height + LABEL.titleGap),
      };
    }),
  };
}

function Footprint({ foot, fill }) {
  return <g transform={`translate(${foot.x} ${foot.y}) rotate(${foot.degrees}) scale(${foot.mirror ? -FOOT.scale : FOOT.scale} ${FOOT.scale})`} fill={fill}>
    <path d={FOOT.sole} />
    {FOOT.toes.map(([cx, cy, rx, ry, tilt], index) => <ellipse key={index} cx={cx} cy={cy} rx={rx} ry={ry} transform={tilt ? `rotate(${tilt} ${cx} ${cy})` : undefined} />)}
  </g>;
}

export function FootprintTrailBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const fills = rampColors(accent, layout.pairs.length, { faintest: 0.62, deepest: 0, theme });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
      {layout.pairs.map((pair, index) => <g key={index}>
        {pair.feet.map((foot, side) => <Footprint key={side} foot={foot} fill={fills[index]} />)}
        <Connector x1={pair.edge[0]} y1={pair.edge[1]} x2={pair.anchor[0]} y2={pair.anchor[1]} lineWidth={1.5} />
        <Badge label={pair.number} size={BADGE.size} radius="full" x={roundCoordinate(pair.badge[0] - layout.radius)} y={roundCoordinate(pair.badge[1] - layout.radius)} color={accent} variant="solid" />
        <TextLines textLines={pair.title} x={pair.textX} y={pair.titleY} anchor={pair.align} textColor={colors.strong} />
        <TextLines textLines={pair.description} x={pair.textX} y={pair.descriptionY} anchor={pair.align} textColor={colors.muted} />
      </g>)}
      <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteY} textColor={colors.muted} />
    </g>
  </g>;
}
