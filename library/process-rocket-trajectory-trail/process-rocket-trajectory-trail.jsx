import React from "react";
import {
  englishLabels,
  Badge, BADGE_SIZES, Connector, anyBoxesOverlap, Surface, TYPE_SCALE, TextLines, evenCeil, extrudedWalls, measureBadgeLabel, mixHex, offsetBand, prismFaceFills, rampColors, roundCoordinate,
  scopedId, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The trajectory is a cubic curve through controls in a unit box (launch bottom left, rocket top right), drawn width by
// height and grown by growth until every label clears the trail, the rocket and each other.
const CURVE = Object.freeze({ width: 420, height: 240, controls: [[0, 1], [0.58, 1], [0.94, 0.62], [1, 0]], samples: 240, growth: 0.05, maxScale: 3 });
// The exhaust trail tapers from tailHalf at launch to headHalf at the nozzle, sampled every step px. Segments are gap px
// apart; each joint is a chevron chevron times the local half width deep. The ribbon's thickness recedes along wall.
const TRAIL = Object.freeze({ tailHalf: 46, headHalf: 14, step: 7, gap: 6, chevron: 0.42, wall: [5, -6], edgeShade: 0.14, faintest: 0.72 });
// A label's leader leaves the trail's edge and runs leader px, lengthened by leaderStep up to maxLeader until the label
// keeps clearance px from the trail and the rocket; labels keep clearance px from each other.
const LABEL = Object.freeze({ width: 160, leader: 26, leaderStep: 4, maxLeader: 90, titleGap: 3, clearance: 10, knob: 3, noteGap: 14 });
const BADGE = Object.freeze({ size: "sm" });
// The rocket in its own frame, drawn scale times larger: nozzle exit at the origin, pointing up. hull lists the outermost
// points for bounds.
const ROCKET = Object.freeze({
  body: "M-15 -18L-15 -56C-15 -76 -7 -90 0 -98C7 -90 15 -76 15 -56L15 -18Q15 -14 11 -14L-11 -14Q-15 -14 -15 -18Z",
  fin: "M-15 -46C-24 -40 -31 -30 -31 -13L-31 -3C-27 -8 -21 -12 -15 -14Z",
  nozzle: "M-8 -15L8 -15L11 0L-11 0Z",
  noseCap: -77, stripe: [-30, -26], shadeX: 0, window: { y: -56, ring: 8.5, glass: 5.5, glint: 3 },
  hull: [[-31, -13], [-31, -2], [31, -2], [31, -13], [-15, -46], [15, -46], [-15, -60], [15, -60], [-9, -86], [9, -86], [0, -99], [-12, 1], [12, 1]],
  scale: 1.35, stroke: 1, shade: 0.08, finShade: 0.22, metal: 0.45, ring: 0.3,
});
const SCHEMATIC_NOTE = "Schematic: equal segments show order, not duration";

const pathOf = (points) => `M${points.map((point) => point.join(" ")).join("L")}Z`;
const roundPoint = (point) => point.map(roundCoordinate);

function cubicPoint([p0, p1, p2, p3], t) {
  const u = 1 - t;
  return [0, 1].map((axis) => u * u * u * p0[axis] + 3 * u * u * t * p1[axis] + 3 * u * t * t * p2[axis] + t * t * t * p3[axis]);
}

function trajectory(scale) {
  const controls = CURVE.controls.map(([x, y]) => [x * CURVE.width * scale, y * CURVE.height * scale]);
  const points = Array.from({ length: CURVE.samples + 1 }, (_, index) => cubicPoint(controls, index / CURVE.samples));
  const lengths = [0];
  points.slice(1).forEach((point, index) => lengths.push(lengths[index] + Math.hypot(point[0] - points[index][0], point[1] - points[index][1])));
  const total = lengths.at(-1);
  const pointAt = (at) => {
    const clamped = Math.min(total, Math.max(0, at));
    const index = Math.max(1, lengths.findIndex((length) => length >= clamped));
    const share = (clamped - lengths[index - 1]) / (lengths[index] - lengths[index - 1]);
    return [0, 1].map((axis) => points[index - 1][axis] + (points[index][axis] - points[index - 1][axis]) * share);
  };
  const tangentAt = (at) => {
    const [before, after] = [pointAt(at - 1), pointAt(at + 1)], length = Math.hypot(after[0] - before[0], after[1] - before[1]);
    return [(after[0] - before[0]) / length, (after[1] - before[1]) / length];
  };
  return { total, pointAt, tangentAt };
}

function trailSegments(path, count) {
  const halfAt = (at) => TRAIL.tailHalf + (TRAIL.headHalf - TRAIL.tailHalf) * at / path.total;
  const pitch = path.total / count;
  return Array.from({ length: count }, (_, index) => {
    const start = index === 0 ? 0 : index * pitch + TRAIL.gap / 2, end = index === count - 1 ? path.total : (index + 1) * pitch - TRAIL.gap / 2;
    const samples = Math.max(2, Math.ceil((end - start) / TRAIL.step) + 1);
    const along = Array.from({ length: samples }, (_, sample) => start + (end - start) * sample / (samples - 1));
    const band = offsetBand(along.map((at) => roundPoint(path.pointAt(at))), along.map(halfAt));
    const tip = index < count - 1 ? [roundPoint(path.pointAt(end + TRAIL.chevron * halfAt(end)))] : [];
    const notch = index > 0 ? [roundPoint(path.pointAt(start + TRAIL.chevron * halfAt(start)))] : [];
    const face = [...band.left, ...tip, ...[...band.right].reverse(), ...notch];
    const middle = (start + end) / 2, [ux, uy] = path.tangentAt(middle);
    return { face, walls: extrudedWalls(face, TRAIL.wall), middle, center: path.pointAt(middle), left: [uy, -ux], half: halfAt(middle) };
  });
}

function insideBox(box, [x, y], margin) {
  return x > box.left - margin && x < box.right + margin && y > box.top - margin && y < box.bottom + margin;
}

function placeLabel(segment, label, side, obstacles) {
  const normal = segment.left.map((value) => value * side);
  const edge = segment.center.map((value, axis) => value + normal[axis] * segment.half);
  const reach = Math.min(...[label.width / 2, label.height / 2].map((half, axis) => Math.abs(normal[axis]) > 1e-6 ? half / Math.abs(normal[axis]) : Infinity));
  for (let leader = LABEL.leader; leader <= LABEL.maxLeader; leader += LABEL.leaderStep) {
    const anchor = segment.center.map((value, axis) => value + normal[axis] * (segment.half + leader));
    const [cx, cy] = anchor.map((value, axis) => value + normal[axis] * reach);
    const box = { left: cx - label.width / 2, right: cx + label.width / 2, top: cy - label.height / 2, bottom: cy + label.height / 2 };
    if (obstacles.some((point) => insideBox(box, point, LABEL.clearance))) continue;
    const align = normal[0] > 0.5 ? "start" : normal[0] < -0.5 ? "end" : "middle";
    return { edge, anchor, box, align, textX: align === "start" ? box.left : align === "end" ? box.right : cx };
  }
  return undefined;
}

function rocketPose(path) {
  const [ux, uy] = path.tangentAt(path.total), angle = Math.atan2(ux, -uy);
  const [nx, ny] = roundPoint(path.pointAt(path.total));
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)].map((value) => value * ROCKET.scale);
  const place = ([x, y]) => [nx + x * cos - y * sin, ny + x * sin + y * cos];
  return { x: nx, y: ny, degrees: roundCoordinate(angle * 180 / Math.PI), hull: ROCKET.hull.map(place) };
}

function arrange(labels, scale) {
  const path = trajectory(scale);
  const segments = trailSegments(path, labels.length);
  const rocket = rocketPose(path);
  const obstacles = [...segments.flatMap((segment) => [...segment.face, ...segment.walls.flatMap((wall) => wall.points)]), ...rocket.hull];
  const placed = segments.map((segment, index) => placeLabel(segment, labels[index], index % 2 === 0 ? -1 : 1, obstacles));
  const clear = placed.every(Boolean) && !anyBoxesOverlap(placed.map((label) => label.box), LABEL.clearance);
  return { clear, segments, rocket, placed, obstacles };
}

export function layoutRocketTrajectory({ steps }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const labels = steps.map((step, index) => {
    const title = wrapLines(step.title, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const description = wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const number = measureBadgeLabel(String(index + 1), { size: BADGE.size, measureText });
    return { title, description, number, width: Math.max(title.width, description.width), height: title.height + LABEL.titleGap + description.height };
  });
  let scale = 1, scene = arrange(labels, scale);
  while (!scene.clear) {
    scale += CURVE.growth;
    if (scale > CURVE.maxScale) throw new Error("Rocket trajectory labels never clear the trail");
    scene = arrange(labels, scale);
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
    origin, note, noteX: roundCoordinate(left), noteY,
    rocket: scene.rocket,
    badgeSize: BADGE_SIZES[BADGE.size].badgeSize,
    segments: scene.segments.map((segment, index) => {
      const label = labels[index], placed = scene.placed[index];
      return {
        face: pathOf(segment.face),
        lit: segment.walls.filter((wall) => wall.facing === "top").map((wall) => pathOf(wall.points)),
        shaded: segment.walls.filter((wall) => wall.facing !== "top").map((wall) => pathOf(wall.points)),
        center: roundPoint(segment.center), number: label.number, title: label.title, description: label.description,
        edge: roundPoint(placed.edge), anchor: roundPoint(placed.anchor), align: placed.align,
        textX: roundCoordinate(placed.textX), titleY: roundCoordinate(placed.box.top), descriptionY: roundCoordinate(placed.box.top + label.title.height + LABEL.titleGap),
      };
    }),
  };
}

function Rocket({ rocket, accent }) {
  const { colors } = useTheme();
  const bodyClip = scopedId("rocket-body", [ROCKET.body]);
  const finEdge = mixHex(accent, colors.strong, ROCKET.finShade);
  const metal = mixHex(colors.surface, colors.strong, ROCKET.metal);
  const { window } = ROCKET;
  return <g transform={`translate(${rocket.x} ${rocket.y}) rotate(${rocket.degrees}) scale(${ROCKET.scale})`}>
    <defs><clipPath id={bodyClip}><path d={ROCKET.body} /></clipPath></defs>
    <path d={ROCKET.nozzle} fill={metal} stroke={mixHex(metal, colors.strong, ROCKET.shade)} strokeWidth={ROCKET.stroke} strokeLinejoin="round" />
    <path d={ROCKET.fin} fill={accent} stroke={finEdge} strokeWidth={ROCKET.stroke} strokeLinejoin="round" />
    <path d={ROCKET.fin} transform="scale(-1 1)" fill={finEdge} stroke={finEdge} strokeWidth={ROCKET.stroke} strokeLinejoin="round" />
    <path d={ROCKET.body} fill={colors.surface} />
    <g clipPath={`url(#${bodyClip})`}>
      <rect x={-16} y={-100} width={32} height={100 + ROCKET.noseCap} fill={accent} />
      <rect x={-16} y={ROCKET.stripe[0]} width={32} height={ROCKET.stripe[1] - ROCKET.stripe[0]} fill={accent} />
      <rect x={ROCKET.shadeX} y={-100} width={16} height={100} fill={colors.strong} opacity={ROCKET.shade} />
    </g>
    <path d={ROCKET.body} fill="none" stroke={colors.edge} strokeWidth={ROCKET.stroke} strokeLinejoin="round" />
    <circle cx={0} cy={window.y} r={window.ring} fill={mixHex(colors.surface, colors.strong, ROCKET.ring)} />
    <circle cx={0} cy={window.y} r={window.glass} fill={mixHex(accent, colors.strong, ROCKET.finShade)} />
    <circle cx={-window.glint / 2} cy={window.y - window.glint / 2} r={window.glint / 2} fill={colors.surface} opacity={0.75} />
  </g>;
}

export function RocketTrajectoryBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const fills = rampColors(accent, layout.segments.length, { faintest: TRAIL.faintest, deepest: 0, theme });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
      {layout.segments.map((segment, index) => {
        const faces = prismFaceFills(fills[index], theme);
        return <g key={index}>
          {segment.lit.map((d, wall) => <path key={`lit-${wall}`} d={d} fill={faces.top} />)}
          {segment.shaded.map((d, wall) => <path key={`shaded-${wall}`} d={d} fill={faces.right} />)}
        </g>;
      })}
      {layout.segments.map((segment, index) => <path key={index} d={segment.face} fill={fills[index]} stroke={mixHex(fills[index], colors.strong, TRAIL.edgeShade)} strokeWidth={1} strokeLinejoin="round" />)}
      <Rocket rocket={layout.rocket} accent={accent} />
      {layout.segments.map((segment, index) => <g key={index}>
        <Badge label={segment.number} size={BADGE.size} radius="full" x={roundCoordinate(segment.center[0] - layout.badgeSize / 2)} y={roundCoordinate(segment.center[1] - layout.badgeSize / 2)} color={accent} variant="solid" />
        <Connector x1={segment.edge[0]} y1={segment.edge[1]} x2={segment.anchor[0]} y2={segment.anchor[1]} color={mixHex(fills[index], colors.strong, TRAIL.edgeShade * 2)} lineWidth={1.5} />
        <circle cx={segment.edge[0]} cy={segment.edge[1]} r={LABEL.knob} fill={mixHex(fills[index], colors.strong, TRAIL.edgeShade * 2)} />
        <TextLines textLines={segment.title} x={segment.textX} y={segment.titleY} anchor={segment.align} textColor={colors.strong} />
        <TextLines textLines={segment.description} x={segment.textX} y={segment.descriptionY} anchor={segment.align} textColor={colors.muted} />
      </g>)}
      <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteY} textColor={colors.muted} />
    </g>
  </g>;
}
