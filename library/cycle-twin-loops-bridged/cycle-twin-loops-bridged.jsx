import React from "react";
import {
  SOLID_FACE_RADIUS, SolidShadow, StableIcon, StyleShape, TYPE_SCALE, TextFitError, TextLines, accentShade, accentTint, anyBoxesOverlap, evenCeil, insidePolygon,
  intersectParts, itemColors, measureLines, mixHex, offsetBand, placeRadialLabel, prismFaceFills, roundCoordinate, styleGeometry, styleText, useTheme, visibleParts,
  wrapLines,
} from "svgdiagram-ai/kit";

// Plan oblique: rings and bridges keep their true plan shape on the page and their material hangs thickness px straight
// down from each lit top face. The inner edge of every ring carries a bevel bevel px wide on the face that slopes
// bevelDepth px down into the hole. Arcs are sampled every step degrees (multiples of 90 included, where walls turn
// from facing the viewer to facing away). A wall faces the shaded +u side once its outward normal points right more
// than shadedSide.
const SOLID = Object.freeze({ thickness: 16, bevel: 12, bevelDepth: 7, step: 5, shadedSide: 0.25 });
// Bridges are as wide as the rings so they leave and enter them tangentially: at least minWidth px, or the handoff label
// plus inset px above and below it. Their centerlines are sampled every sample px; each ends in a point tip × width
// ahead of the ring it enters. gap px of clear arc separates every segment from its neighbours and the bridges.
const BAND = Object.freeze({ minWidth: 56, inset: 10, labelWidth: 120, wordCap: 200, sample: 8, tip: 0.5, gap: 8 });
// The forward bridge rises lift px over the return bridge on a flat deck that holds its label and the whole crossing,
// easing up and down over ramp px, and ending at least endPad px before either ring. Its shadow falls straight down on
// the return bridge, leaning lean px right per px of height. Handoff labels keep labelPad px clear of their deck's ends
// and of whatever covers them.
const CROSS = Object.freeze({ lift: 24, ramp: 84, lean: 0.18, endPad: 12, labelPad: 12 });
// The rings move apart from the steepest crossing (maxAngle degrees from horizontal) in step px until every label fits,
// giving up below minAngle.
const SEPARATION = Object.freeze({ maxAngle: 40, minAngle: 20, step: 6 });
// Each hub is a coin thickness px deep carrying its loop's icon (icon px, iconGap px above the name, wrapped to nameWidth
// px), with pad px around that content and gap px clear of the ring's bevel and walls.
const HUB = Object.freeze({ icon: 26, iconGap: 4, nameWidth: 104, pad: 8, thickness: 8, gap: 6, samples: 48 });
// The stage number on its face keeps pad px clear of the face's outline.
const NUMBER = Object.freeze({ style: TYPE_SCALE.title, pad: 3 });
// Stage labels outside the rings: wrapped to width px (wordCap for one long word), gap px clear of the ring's outer wall,
// between px apart from each other.
const LABEL = Object.freeze({ width: 120, wordCap: Infinity, gap: 10, between: 6 });
// The lit rim where a top face meets the walls hanging under it.
const RIM = Object.freeze({ width: 1, opacity: 0.75 });
const MARGIN = 4;
const FACING = 1e-6;

const radians = (degrees) => (degrees * Math.PI) / 180;
const degrees = (value) => (value * 180) / Math.PI;
// Angles are degrees clockwise from the top of the page, as the kit's radial helpers read them.
const direction = (angle) => [Math.sin(radians(angle)), -Math.cos(radians(angle))];
const polar = ([x, y], radius, angle) => [x + radius * direction(angle)[0], y + radius * direction(angle)[1]];
const lowered = ([x, y], depth) => [roundCoordinate(x), roundCoordinate(y + depth)];
const add = (point, vector, scale = 1) => [point[0] + vector[0] * scale, point[1] + vector[1] * scale];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const unit = ([x, y]) => [x / Math.hypot(x, y), y / Math.hypot(x, y)];
const smooth = (value) => value * value * (3 - 2 * value);
const toPoints = (points) => points.map((point) => point.join(",")).join(" ");
const rectangle = ({ left, top, right, bottom }) => [[left, top], [right, top], [right, bottom], [left, bottom]];

function arcAngles(start, end) {
  const angles = [start];
  for (let angle = Math.floor(start / SOLID.step) * SOLID.step + SOLID.step; angle < end; angle += SOLID.step) angles.push(angle);
  return [...angles, end];
}

// The runs of consecutive sampled angles whose sub-arcs satisfy visible at their middle.
function arcRuns(angles, visible) {
  return angles.slice(1).reduce((runs, angle, index) => {
    const shown = visible((angles[index] + angle) / 2), last = runs.at(-1);
    if (last && last.shown === shown) last.angles.push(angle);
    else runs.push({ shown, angles: [angles[index], angle] });
    return runs;
  }, []).filter((run) => run.shown).map((run) => run.angles);
}

// The walls hanging depth px under a flat polygon: one per run of consecutive edges that face the viewer (down the page)
// and turn less than 30° from edge to edge, each with its front edge and its middle outward normal.
function hangingWalls(points, depth) {
  const area = points.reduce((sum, [x, y], index) => {
    const [nx, ny] = points[(index + 1) % points.length];
    return sum + x * ny - nx * y;
  }, 0);
  const edges = points.map((point, index) => {
    const next = points[(index + 1) % points.length];
    const normal = unit([(next[1] - point[1]) * Math.sign(area), -(next[0] - point[0]) * Math.sign(area)]);
    return { point, next, normal, shown: normal[1] > FACING };
  });
  const joined = (index) => {
    const previous = edges[(index - 1 + edges.length) % edges.length];
    return previous.shown && dot(previous.normal, edges[index].normal) > Math.cos(radians(30));
  };
  const start = edges.findIndex((edge, index) => edge.shown && !joined(index));
  if (start < 0) return [];
  const runs = [];
  for (let step = 0; step < edges.length; step++) {
    const index = (start + step) % edges.length, edge = edges[index];
    if (!edge.shown) continue;
    if (joined(index) && runs.length) runs.at(-1).push(edge);
    else runs.push([edge]);
  }
  return runs.map((run) => {
    const front = [run[0].point, ...run.map((edge) => edge.next)];
    return { front, normal: unit(run.reduce((sum, edge) => add(sum, edge.normal), [0, 0])), points: [...front, ...[...front].reverse().map((point) => lowered(point, depth))] };
  });
}

// One stage's piece of a ring, clockwise from start to end: its lit top face, the bevel sloping into the hole, the outer
// wall on the front half, the inner wall seen through the hole on the back half, and the cut ends that face the viewer.
function ringSegment(center, radii, start, end) {
  const { inner, outer } = radii, bevelEdge = inner + SOLID.bevel;
  const at = (radius, angle, depth = 0) => lowered(polar(center, radius, angle), depth);
  const angles = arcAngles(start, end), reversed = [...angles].reverse();
  const face = [...angles.map((angle) => at(outer, angle)), ...reversed.map((angle) => at(bevelEdge, angle))];
  const bevel = [...angles.map((angle) => at(bevelEdge, angle)), ...reversed.map((angle) => at(inner, angle, SOLID.bevelDepth))];
  const arcWall = (radius, top, outward) => arcRuns(angles, (angle) => outward * -Math.cos(radians(angle)) > FACING).map((run) => {
    const front = run.map((angle) => at(radius, angle, top));
    const middle = direction((run[0] + run.at(-1)) / 2);
    return { front, normal: [outward * middle[0], outward * middle[1]], points: [...front, ...[...run].reverse().map((angle) => at(radius, angle, SOLID.thickness))] };
  });
  const cut = (angle, turn) => {
    const normal = [turn * Math.cos(radians(angle)), turn * Math.sin(radians(angle))];
    if (normal[1] <= FACING) return [];
    const front = [at(outer, angle), at(bevelEdge, angle), at(inner, angle, SOLID.bevelDepth)];
    return [{ front, normal, points: [...front, at(inner, angle, SOLID.thickness), at(outer, angle, SOLID.thickness)] }];
  };
  const middle = (start + end) / 2;
  return {
    face, bevel,
    bevelNormal: direction(middle).map((value) => -value),
    walls: [...arcWall(outer, 0, 1), ...arcWall(inner, SOLID.bevelDepth, -1), ...cut(start, -1), ...cut(end, 1)],
    middle,
  };
}

// A straight bridge from one tangent point to the next, raised by lift(distance) along the way, ending in a point tip.
function bridge(from, to, width, lift) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]), along = unit([to[0] - from[0], to[1] - from[1]]);
  const count = Math.max(2, Math.ceil(length / BAND.sample) + 1);
  const distances = Array.from({ length: count }, (_, index) => (length * index) / (count - 1));
  const heights = distances.map(lift);
  const centerline = distances.map((distance, index) => lowered(add(from, along, distance), -heights[index]));
  const { left, right } = offsetBand(centerline, width / 2);
  const tip = lowered(add(to, along, width * BAND.tip), 0);
  const face = [...left, tip, ...[...right].reverse()];
  const raised = distances.map((distance, index) => [distance, heights[index]]).filter(([, height]) => height > 0);
  const shadow = raised.length >= 2
    ? offsetBand(raised.map(([distance, height]) => lowered(add(from, along, distance), 0).map((value, axis) => roundCoordinate(value + (axis ? 0 : CROSS.lean * height)))), width / 2).points
    : null;
  return { from, along, length, face, walls: hangingWalls(face, SOLID.thickness), shadow };
}

// The page corners of a width × height block centered at center and turned by angle degrees, grown by pad px.
function turnedBox(center, angle, width, height, pad) {
  const [cos, sin] = [Math.cos(radians(angle)), Math.sin(radians(angle))];
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => {
    const x = sx * (width / 2 + pad), y = sy * (height / 2 + pad);
    return [center[0] + x * cos - y * sin, center[1] + x * sin + y * cos];
  });
}

const insideAll = (corners, polygon) => corners.every((corner) => insidePolygon(corner, [polygon]));

export function layoutTwinLoopsBridged({ loops, stages, edges }, measureText, options) {
  const titleStyle = styleText(options).title;
  const handoffs = loops.map((loop) => edges.find((edge) => edge.from === loop.name))
    .map((edge) => wrapLines(edge.label, { style: TYPE_SCALE.bodyStrong, maxWidth: BAND.labelWidth, wordCap: BAND.wordCap, measureText }));
  const width = evenCeil(Math.max(BAND.minWidth, ...handoffs.map((text) => text.height + BAND.inset * 2)));
  const hubs = loops.map((loop) => {
    const name = wrapLines(loop.name, { style: titleStyle, maxWidth: HUB.nameWidth, wordCap: Infinity, measureText });
    const content = { width: Math.max(HUB.icon, name.width), height: HUB.icon + HUB.iconGap + name.height };
    return { name, content, radius: Math.ceil(Math.hypot(content.width / 2, content.height / 2)) + HUB.pad };
  });
  const hubRadius = Math.max(...hubs.map((hub) => hub.radius));
  // The opening runs from under the inner wall at the back of the hole to the foot of the bevel at its front; the coin
  // and the wall under it sit centered in that span.
  const hubDrop = (SOLID.thickness + SOLID.bevelDepth - HUB.thickness) / 2;
  const inner = Math.ceil(Math.max(hubRadius + HUB.gap + SOLID.thickness - hubDrop, hubRadius + HUB.gap + HUB.thickness + hubDrop - SOLID.bevelDepth));
  const radii = { inner, outer: inner + width, path: inner + width / 2 };

  let number = 0;
  const groups = loops.map((loop) => stages.filter((stage) => stage.loop === loop.name).map((stage) => {
    number += 1;
    return {
      number: measureLines([String(number).padStart(2, "0")], { style: NUMBER.style, measureText }),
      label: wrapLines(stage.label, { style: titleStyle, maxWidth: LABEL.width, wordCap: LABEL.wordCap, measureText }),
    };
  }));

  function place(separation) {
    const theta = degrees(Math.asin(radii.path / separation));
    const centers = [[-separation, 0], [separation, 0]];
    const gapAngle = degrees(BAND.gap / radii.inner);
    const entryReserve = degrees(Math.atan((width * BAND.tip) / radii.path)) + gapAngle;
    // Loop one runs counterclockwise from where the return bridge enters (upper right) to where the forward bridge
    // leaves (lower right); loop two clockwise from the forward bridge's entry (upper left) to the return's exit.
    const rings = [{ entry: theta, turn: -1 }, { entry: -theta, turn: 1 }].map(({ entry, turn }, ring) => {
      const group = groups[ring], span = 180 + 2 * theta - entryReserve - gapAngle;
      const each = (span - (group.length - 1) * gapAngle) / group.length;
      const segments = group.map((stage, index) => {
        const first = entry + turn * (entryReserve + index * (each + gapAngle)), last = first + turn * each;
        const piece = ringSegment(centers[ring], radii, Math.min(first, last), Math.max(first, last));
        const numberAt = polar(centers[ring], (radii.inner + SOLID.bevel + radii.outer) / 2, piece.middle);
        const box = turnedBox(numberAt, 0, stage.number.width, stage.number.height, NUMBER.pad);
        if (!insideAll(box, piece.face)) throw new TextFitError(`Stage ${stage.number.lines[0]}'s number does not fit its ring face`);
        return { ...piece, numberAt: [roundCoordinate(numberAt[0]), roundCoordinate(numberAt[1] - stage.number.height / 2)] };
      });
      const hubCenter = [centers[ring][0], centers[ring][1] + hubDrop];
      const coin = Array.from({ length: HUB.samples }, (_, index) => lowered(polar(hubCenter, hubs[ring].radius, (360 * index) / HUB.samples), 0));
      return { center: centers[ring], segments, hub: { center: hubCenter, face: coin, walls: hangingWalls(coin, HUB.thickness) } };
    });

    const crossing = Math.min(2 * theta, 180 - 2 * theta);
    const crossHalf = width / 2 / Math.sin(radians(crossing)) + width / 2 / Math.abs(Math.tan(radians(crossing))) + SOLID.thickness / Math.sin(radians(crossing));
    const deck = Math.max(handoffs[0].width / 2 + CROSS.labelPad, crossHalf);
    const forwardFrom = polar(centers[0], radii.path, 180 - theta), forwardTo = polar(centers[1], radii.path, -theta);
    const half = Math.hypot(forwardTo[0] - forwardFrom[0], forwardTo[1] - forwardFrom[1]) / 2;
    if (deck + CROSS.ramp + CROSS.endPad > half) throw new TextFitError("The forward handoff's deck does not fit between the loops");
    const forward = bridge(forwardFrom, forwardTo, width, (distance) => {
      const away = Math.abs(distance - half);
      if (away <= deck) return CROSS.lift;
      return away >= deck + CROSS.ramp ? 0 : CROSS.lift * smooth(1 - (away - deck) / CROSS.ramp);
    });
    const back = bridge(polar(centers[1], radii.path, 180 + theta), polar(centers[0], radii.path, theta), width, () => 0);

    const forwardLabel = { text: handoffs[0], angle: -theta, center: [0, -CROSS.lift] };
    if (!insideAll(turnedBox(forwardLabel.center, forwardLabel.angle, handoffs[0].width, handoffs[0].height, BAND.inset / 2), forward.face)) {
      throw new TextFitError("The forward handoff label does not fit its bridge's deck");
    }
    const covers = [forward.face, ...forward.walls.map((wall) => wall.points), ...(forward.shadow ? [forward.shadow] : [])];
    const covered = covers.flatMap((cover) => intersectParts(cover, back.face).flat(2));
    if (!covered.length) throw new Error("The forward bridge must cross over the return bridge");
    const reach = Math.min(...covered.map((point) => dot([point[0] - back.from[0], point[1] - back.from[1]], back.along)));
    if (reach - CROSS.endPad < handoffs[1].width + 2 * CROSS.labelPad) throw new TextFitError("The return handoff label does not fit before the crossing");
    const backCenter = add(back.from, back.along, (CROSS.endPad + reach) / 2);
    const backLabel = { text: handoffs[1], angle: theta, center: backCenter.map(roundCoordinate) };
    const backBox = turnedBox(backLabel.center, backLabel.angle, handoffs[1].width, handoffs[1].height, BAND.inset / 2);
    if (!insideAll(backBox, back.face) || covers.some((cover) => intersectParts(backBox, cover).length)) {
      throw new TextFitError("The return handoff label does not fit its bridge");
    }

    const obstacles = [forward, back].flatMap((part) => [part.face, ...part.walls.map((wall) => wall.points)]);
    const labels = rings.flatMap((ring, index) => {
      const discCenter = [ring.center[0], ring.center[1] + SOLID.thickness / 2];
      const discs = [{ x: discCenter[0], y: discCenter[1], radius: radii.outer + SOLID.thickness / 2 + LABEL.gap }];
      return ring.segments.map((segment, stage) => {
        const text = groups[index][stage].label;
        const [x, y] = polar(discCenter, radii.outer + SOLID.thickness / 2, segment.middle);
        return { text, box: placeRadialLabel({ x, y, angle: segment.middle, offset: LABEL.gap, width: text.width, height: text.height, discs }) };
      });
    });
    const boxes = labels.map((label) => label.box);
    const otherRing = (box) => rings.some((ring) => {
      const near = [Math.max(box.left, Math.min(ring.center[0], box.right)), Math.max(box.top, Math.min(ring.center[1] + SOLID.thickness / 2, box.bottom))];
      return Math.hypot(near[0] - ring.center[0], near[1] - ring.center[1] - SOLID.thickness / 2) < radii.outer + SOLID.thickness / 2 + LABEL.between;
    });
    if (anyBoxesOverlap(boxes, LABEL.between) || boxes.some((box) => otherRing(box) || obstacles.some((obstacle) => intersectParts(rectangle(box), obstacle).length))) {
      throw new TextFitError("Stage labels collide with each other, a ring or a bridge");
    }
    return { rings, forward, back, forwardLabel, backLabel, labels };
  }

  const smallest = radii.path / Math.sin(radians(SEPARATION.maxAngle)), widest = radii.path / Math.sin(radians(SEPARATION.minAngle));
  let placed, failure;
  for (let separation = smallest; separation <= widest && !placed; separation += SEPARATION.step) {
    try {
      placed = place(separation);
    } catch (error) {
      if (!(error instanceof TextFitError)) throw error;
      failure = error;
    }
  }
  if (!placed) throw failure;

  const ringPolygons = placed.rings.flatMap((ring) => [ring.hub.face, ...ring.hub.walls.map((wall) => wall.points),
    ...ring.segments.flatMap((segment) => [segment.face, segment.bevel, ...segment.walls.map((wall) => wall.points)])]);
  const bridgePolygons = [placed.forward, placed.back].flatMap((part) => [part.face, ...part.walls.map((wall) => wall.points)]);
  const ink = [...ringPolygons, ...bridgePolygons, ...placed.labels.map((label) => rectangle(label.box))].flat();
  const [left, top] = [0, 1].map((axis) => Math.min(...ink.map((point) => point[axis])));
  const [right, bottom] = [0, 1].map((axis) => Math.max(...ink.map((point) => point[axis])));
  // The forward bridge's walls pass behind the ring faces where they meet, so only what those faces leave shows.
  const ringTops = placed.rings.flatMap((ring) => ring.segments.flatMap((segment) => [segment.face, segment.bevel]));
  const forwardWalls = placed.forward.walls.map((wall) => ({ ...wall, parts: visibleParts(wall.points, ringTops).map((part) => part[0]) }));
  const backShadow = placed.forward.shadow ? intersectParts(placed.forward.shadow, placed.back.face).map((part) => part[0]) : [];
  return {
    ...placed,
    forward: { ...placed.forward, walls: forwardWalls },
    backShadow, hubs, groups,
    width: evenCeil(right - left + MARGIN * 2),
    height: evenCeil(bottom - top + MARGIN * 2),
    origin: [roundCoordinate(MARGIN - left), roundCoordinate(MARGIN - top)],
  };
}

// Text that reads its ink inside its face's own contrast context.
function FaceText({ textLines, x, y, transform }) {
  const { colors } = useTheme();
  return <g transform={transform}><TextLines textLines={textLines} x={x} y={y} anchor="middle" textColor={colors.strong} /></g>;
}

function HubContent({ hub, center, icon, color }) {
  const top = roundCoordinate(center[1] - hub.content.height / 2);
  return <g>
    <StableIcon icon={icon} x={roundCoordinate(center[0] - HUB.icon / 2)} y={top} size={HUB.icon} color={color} />
    <FaceText textLines={hub.name} x={roundCoordinate(center[0])} y={roundCoordinate(top + HUB.icon + HUB.iconGap)} />
  </g>;
}

function HandoffText({ label }) {
  const [x, y] = label.center;
  return <FaceText textLines={label.text} x={x} y={roundCoordinate(y - label.text.height / 2)} transform={`rotate(${roundCoordinate(label.angle)} ${x} ${y})`} />;
}

const wallTone = (normal) => (normal[0] > SOLID.shadedSide ? "right" : "left");

function Walls({ walls, fills, paint, points = (wall) => [wall.points] }) {
  return walls.flatMap((wall, index) => points(wall).map((shape, part) => (
    <StyleShape key={`${index}-${part}`} points={shape} color={fills[wallTone(wall.normal)]} treatment={paint} radius={SOLID_FACE_RADIUS} light="round" />
  )));
}

function Rims({ walls }) {
  const { colors, mode } = useTheme();
  if (mode === "dark") return null;
  return walls.map((wall, index) => (
    <polyline key={index} points={toPoints(wall.front)} fill="none" stroke={colors.surface} strokeOpacity={RIM.opacity} strokeWidth={RIM.width} strokeLinecap="round" strokeLinejoin="round" />
  ));
}

export function TwinLoopsBridgedBody({ layout, options, icons }) {
  const theme = useTheme(), { colors } = theme;
  const loopColors = options.accents ?? itemColors(2, { colors: "palette", palette: colors.palette });
  const ringFills = loopColors.map((color) => prismFaceFills(color, theme));
  const hubFills = loopColors.map((color) => prismFaceFills(accentTint(color, theme), theme));
  const bridgeFills = prismFaceFills(mixHex(colors.muted, colors.surface, 0.35), theme);
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const bevelColor = (fills, normal) => mixHex(fills.top, fills[wallTone(normal)], Math.max(0, 0.3 + 0.35 * normal[1]));
  const { rings, forward, back } = layout;
  return <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
    {rings.map((ring, index) => <g key={`walls-${index}`}>
      {ring.segments.map((segment, stage) => <Walls key={stage} walls={segment.walls} fills={ringFills[index]} paint={paint} />)}
      <Walls walls={ring.hub.walls} fills={hubFills[index]} paint={paint} />
    </g>)}
    <Walls walls={back.walls} fills={bridgeFills} paint={paint} />
    {rings.map((ring, index) => <g key={`faces-${index}`}>
      {ring.segments.map((segment, stage) => <g key={stage}>
        <StyleShape points={segment.bevel} color={bevelColor(ringFills[index], segment.bevelNormal)} treatment={paint} radius={SOLID_FACE_RADIUS} />
        <StyleShape points={segment.face} color={ringFills[index].top} treatment={paint} radius={SOLID_FACE_RADIUS}>
          <FaceText textLines={layout.groups[index][stage].number} x={segment.numberAt[0]} y={segment.numberAt[1]} />
        </StyleShape>
        <Rims walls={segment.walls} />
      </g>)}
      <StyleShape points={ring.hub.face} color={hubFills[index].top} treatment={paint} radius={SOLID_FACE_RADIUS}>
        <HubContent hub={layout.hubs[index]} center={ring.hub.center} icon={icons[index]} color={accentShade(loopColors[index], theme)} />
      </StyleShape>
      <Rims walls={ring.hub.walls} />
    </g>)}
    <StyleShape points={back.face} color={bridgeFills.top} treatment={paint} radius={SOLID_FACE_RADIUS}>
      <HandoffText label={layout.backLabel} />
    </StyleShape>
    <Rims walls={back.walls} />
    {layout.backShadow.map((points, index) => <SolidShadow key={index} points={points} kind="contact" />)}
    <Walls walls={forward.walls} fills={bridgeFills} paint={paint} points={(wall) => wall.parts} />
    <StyleShape points={forward.face} color={bridgeFills.top} treatment={paint} radius={SOLID_FACE_RADIUS}>
      <HandoffText label={layout.forwardLabel} />
    </StyleShape>
    <Rims walls={forward.walls} />
    {layout.labels.map((label, index) => (
      <TextLines key={index} textLines={label.text} x={label.box.textX} y={label.box.top} anchor={label.box.anchor} textColor={colors.strong} />
    ))}
  </g>;
}
