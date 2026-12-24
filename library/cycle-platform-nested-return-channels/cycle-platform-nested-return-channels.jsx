import React from "react";
import {
  englishLabels,
  Connector, SolidShadow, TYPE_SCALE, TextLines, accentShade, amountFormatter, contactShadow, evenCeil, extrusionFaces, insidePolygon, isometricProjection,
  itemColors, mixHex, prismFaceFills, roundCoordinate, spreadLabels, styleGeometry, styleText, unionParts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A raised view of the floor: a circle reads as an ellipse unitY / unitX tall, heights rise unitZ per unit.
const VIEW = Object.freeze({ unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * 0.6, unitZ: 0.85 });
// Channel widths in floor units: the loops together span at most loopSpan, one loop at most loopMax, the straight
// channel at most channelMax wide.
const SCALE = Object.freeze({ loopSpan: 112, loopMax: 40, channelMax: 70 });
// The platform: the solid core at least core in radius and margin wider than the straight channel's half, lands
// between loops land wide, the outer rim rim wide, arms reaching arm past the rim with walls wall thick each side;
// channel floors sit at floor, the platform's top depth above them.
const PLATFORM = Object.freeze({ core: 30, margin: 12, land: 12, rim: 18, arm: 58, wall: 12, floor: 30, depth: 9 });
// Arcs are sampled every arcStep radians; floor bands under the loops are sampled every bandStep.
const ARC = Object.freeze({ arcStep: Math.PI / 45, bandStep: Math.PI / 60 });
// Flow chevrons on each loop's floor at these angles in the floor's [along, across] frame (degrees, 0 to the right,
// 90 toward the viewer), at most length long and width wide and at most fill of the loop's width; on the straight
// channel at armAt of each arm's reach.
const ARROW = Object.freeze({ angles: [40, 140, 250, 290], length: 13, width: 10, fill: 0.62, notch: 0.32, armAt: 0.5, floorMix: 0.12 });
// Labels stand gap px beyond the platform in columns text px wide, spread apart; each loop's leader starts on its
// floor near anchorAngle and searches anchorSteps steps toward the back for a point clearance px clear of land.
const LABEL = Object.freeze({ gap: 34, text: 196, titleGap: 2, valueGap: 1, spread: 14, dot: 3, inset: 6, anchorAngle: 205, anchorSweep: 60, anchorSteps: 30, clearance: 3, note: 18, noteWidth: 440 });
// Floor fills: loops mix floorMix of the way to the surface; the straight channel is neutral, linear mix of muted.
const TONE = Object.freeze({ land: 0.28, linear: 0.45 });

const toFloor = ([s, t]) => [(s + t) / Math.SQRT2, (t - s) / Math.SQRT2];
const polar = (radius, angle) => [radius * Math.cos(angle), radius * Math.sin(angle)];
const radians = (degrees) => (degrees * Math.PI) / 180;

function arc(radius, from, to) {
  const steps = Math.max(2, Math.ceil(Math.abs(to - from) / ARC.arcStep));
  return Array.from({ length: steps + 1 }, (_, index) => polar(radius, from + ((to - from) * index) / steps));
}

// Where the straight channel's cut at across = side * half meets a circle, on the inlet (-1) or outlet (+1) end.
const cutPoint = (radius, half, end, side) => [end * Math.sqrt(radius * radius - half * half), side * half];
const angleOf = ([s, t]) => Math.atan2(t, s);

// One half of a land ring between inner and outer, behind (side -1) or in front of (side +1) the straight channel,
// as [along, across] floor points: the channel cuts it at its inlet and outlet half-widths. A core (inner 0) is a
// half disc whose cut steps at the center from the inlet's width to the outlet's.
function landHalf(inner, outer, side, halves) {
  const outerLeft = cutPoint(outer, halves.inlet, -1, side), outerRight = cutPoint(outer, halves.outlet, 1, side);
  const outerArc = arc(outer, angleOf(outerLeft), angleOf(outerRight));
  if (!inner) return [...outerArc, [0, side * halves.outlet], [0, side * halves.inlet]];
  const innerLeft = cutPoint(inner, halves.inlet, -1, side), innerRight = cutPoint(inner, halves.outlet, 1, side);
  return [...outerArc, ...arc(inner, angleOf(innerRight), angleOf(innerLeft))];
}

// The rim's half: the outer ring past the last loop, carrying the arm walls out along the straight channel.
function rimHalf(inner, outer, side, halves, reach) {
  const wallLeft = halves.inlet + PLATFORM.wall, wallRight = halves.outlet + PLATFORM.wall;
  const outerArc = arc(outer, angleOf(cutPoint(outer, wallLeft, -1, side)), angleOf(cutPoint(outer, wallRight, 1, side)));
  const innerArc = arc(inner, angleOf(cutPoint(inner, halves.outlet, 1, side)), angleOf(cutPoint(inner, halves.inlet, -1, side)));
  return [[-reach, side * halves.inlet], [-reach, side * wallLeft], ...outerArc, [reach, side * wallRight], [reach, side * halves.outlet], ...innerArc];
}

function chevron([s, t], direction, length, width) {
  const normal = [-direction[1], direction[0]];
  const at = (along, across) => [s + direction[0] * along + normal[0] * across, t + direction[1] * along + normal[1] * across];
  return [at(length / 2, 0), at(-length / 2, width / 2), at(-length / 2 + length * ARROW.notch, 0), at(-length / 2, -width / 2)];
}

const facePolygons = (faces) => [faces.top, ...faces.sides.map((side) => side.points)];
const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
  minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

// Everything on the floor plan, in [along, across] units: channel widths to scale, loop radii, land halves.
function platformPlan({ inlet, loops, outlet }) {
  const loopSum = loops.reduce((sum, loop) => sum + loop.value, 0);
  const scale = Math.min(SCALE.loopSpan / loopSum, SCALE.loopMax / Math.max(...loops.map((loop) => loop.value)), SCALE.channelMax / Math.max(inlet.value, outlet.value));
  const halves = { inlet: (inlet.value * scale) / 2, outlet: (outlet.value * scale) / 2 };
  const core = Math.max(PLATFORM.core, Math.max(halves.inlet, halves.outlet) + PLATFORM.margin);
  let reach = core;
  const grooves = loops.map((loop, index) => {
    const inner = reach + (index ? PLATFORM.land : 0), outer = inner + loop.value * scale;
    reach = outer;
    return { inner, outer, middle: (inner + outer) / 2, width: outer - inner };
  });
  const radius = reach + PLATFORM.rim, armReach = radius + PLATFORM.arm;
  const rings = [[0, core], ...grooves.slice(1).map((groove, index) => [grooves[index].outer, groove.inner])];
  const back = [rimHalf(reach, radius, -1, halves, armReach), ...rings.map(([inner, outer]) => landHalf(inner, outer, -1, halves)).reverse()];
  const front = [...rings.map(([inner, outer]) => landHalf(inner, outer, 1, halves)), rimHalf(reach, radius, 1, halves, armReach)];
  const circle = arc(radius, 0, 2 * Math.PI).slice(0, -1);
  const armWall = (end, half) => [[end * armReach, -half - PLATFORM.wall], [end * armReach, half + PLATFORM.wall], [0, half + PLATFORM.wall], [0, -half - PLATFORM.wall]];
  const outline = unionParts([circle, armWall(-1, halves.inlet), armWall(1, halves.outlet)].map((ring) => ring.map(toFloor)));
  if (outline.length !== 1) throw new Error("The platform's outline must be one piece");
  return { halves, grooves, radius, armReach, lands: [...back, ...front], outline: outline[0] };
}

function floorPieces(project, plan) {
  const top = PLATFORM.floor + PLATFORM.depth;
  const at = (z) => ([s, t]) => project([...toFloor([s, t]), z]);
  const base = extrusionFaces(project, plan.outline, 0, PLATFORM.floor);
  const lands = plan.lands.map((half) => extrusionFaces(project, [half.map(toFloor)], PLATFORM.floor, PLATFORM.depth));
  const band = (inner, outer) => {
    const ring = (radius) => Array.from({ length: Math.round((2 * Math.PI) / ARC.bandStep) }, (_, index) => at(PLATFORM.floor)(polar(radius, index * ARC.bandStep)));
    return [ring(outer), ring(inner)];
  };
  const grooves = plan.grooves.map((groove) => ({
    band: band(groove.inner, groove.outer),
    arrows: ARROW.angles.map((degrees) => {
      const angle = radians(degrees), front = Math.sin(angle) > 0;
      const direction = front ? [-Math.sin(angle), Math.cos(angle)] : [Math.sin(angle), -Math.cos(angle)];
      const length = Math.min(ARROW.length, groove.width * ARROW.fill * 1.3), width = Math.min(ARROW.width, groove.width * ARROW.fill);
      return chevron(polar(groove.middle, angle), direction, length, width).map(at(PLATFORM.floor));
    }),
  }));
  const strip = (from, to, half) => [[from, -half], [to, -half], [to, half], [from, half]].map(at(PLATFORM.floor));
  const channel = [strip(-plan.armReach, 0, plan.halves.inlet), strip(0, plan.armReach, plan.halves.outlet)];
  const channelArrows = [[-1, plan.halves.inlet], [1, plan.halves.outlet]].map(([end, half]) => (
    chevron([end * plan.armReach * ARROW.armAt, 0], [1, 0], Math.min(ARROW.length * 1.3, half * 2 * ARROW.fill * 1.3), Math.min(ARROW.width * 1.3, half * 2 * ARROW.fill)).map(at(PLATFORM.floor))
  ));
  return { top, base, lands, grooves, channel, channelArrows, at };
}

// Where a loop's leader starts: the first point of its floor's centerline, from anchorAngle toward the back on the
// label's side, that no land covers with clearance to spare.
function loopAnchor(pieces, groove, end) {
  const covers = pieces.lands.flatMap(facePolygons);
  const offsets = [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [x * LABEL.clearance, y * LABEL.clearance]);
  for (let step = 0; step <= LABEL.anchorSteps; step++) {
    const degrees = LABEL.anchorAngle + (LABEL.anchorSweep * step) / LABEL.anchorSteps;
    const angle = radians(end < 0 ? degrees : 540 - degrees);
    const [x, y] = pieces.at(PLATFORM.floor)(polar(groove.middle, angle));
    if (offsets.every(([dx, dy]) => !covers.some((cover) => insidePolygon([x + dx, y + dy], [cover])))) return [roundCoordinate(x), roundCoordinate(y)];
  }
  throw new Error("A loop shows no floor for its leader");
}

export function layoutNestedReturnChannels(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const { inlet, loops, outlet, prefix, suffix } = parameters;
  const format = amountFormatter([inlet, ...loops, outlet].map((flow) => flow.value), { prefix, suffix }, localize.language);
  const block = (flow) => {
    const title = wrapLines(flow.label, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const value = wrapLines(format(flow.value), { style: TYPE_SCALE.bodyStrong, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const description = wrapLines(flow.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    return { title, value, description, width: Math.ceil(Math.max(title.width, value.width, description.width)), height: title.height + LABEL.titleGap + value.height + LABEL.valueGap + description.height };
  };
  const plan = platformPlan(parameters);
  const flows = [
    { key: "inlet", end: -1, text: block(inlet) },
    ...loops.map((loop, index) => ({ key: `loop-${index}`, loop: index, end: index % 2 ? 1 : -1, text: block(loop) })),
    { key: "outlet", end: 1, text: block(outlet) },
  ];
  const columnWidth = (end) => Math.max(...flows.filter((flow) => flow.end === end).map((flow) => flow.text.width));
  const note = wrapLines(localize("Channel widths drawn to scale with each amount"), { style: TYPE_SCALE.small, maxWidth: LABEL.noteWidth, measureText });

  const draftPieces = floorPieces(isometricProjection({ x: 0, y: 0, ...VIEW }), plan);
  const drawn = extentOf([...facePolygons(draftPieces.base), ...draftPieces.lands.flatMap(facePolygons)].flat());
  const leftWidth = columnWidth(-1) + LABEL.gap, rightWidth = columnWidth(1) + LABEL.gap;
  const originX = padding + leftWidth - drawn.minX, originY = padding - drawn.minY;
  const project = isometricProjection({ x: originX, y: originY, ...VIEW });
  const pieces = floorPieces(project, plan);
  const platform = { left: originX + drawn.minX, right: originX + drawn.maxX, top: originY + drawn.minY, bottom: originY + drawn.maxY };

  const anchors = flows.map((flow) => (flow.loop === undefined
    ? pieces.at(PLATFORM.floor)([flow.end * plan.armReach, 0]).map(roundCoordinate)
    : loopAnchor(pieces, plan.grooves[flow.loop], flow.end)));
  const labels = [-1, 1].flatMap((end) => {
    const members = flows.map((flow, index) => index).filter((index) => flows[index].end === end);
    const tops = spreadLabels(members.map((index) => ({ center: anchors[index][1], height: flows[index].text.height })), { top: padding, gap: LABEL.spread });
    return members.map((index, order) => {
      const { text } = flows[index], top = roundCoordinate(tops[order]);
      const x = roundCoordinate(end < 0 ? platform.left - LABEL.gap : platform.right + LABEL.gap);
      return {
        ...flows[index], anchor: end < 0 ? "end" : "start", x, titleY: top,
        valueY: top + text.title.height + LABEL.titleGap, descriptionY: top + text.title.height + LABEL.titleGap + text.value.height + LABEL.valueGap, bottom: top + text.height,
        leader: { from: anchors[index], to: [roundCoordinate(x + (end < 0 ? LABEL.inset : -LABEL.inset)), roundCoordinate(top + text.title.height / 2)] },
      };
    });
  });
  const noteY = roundCoordinate(platform.bottom + LABEL.note);
  const footprint = arc(plan.radius, 0, 2 * Math.PI).map(toFloor);
  return {
    width: evenCeil(platform.right + rightWidth + padding),
    height: evenCeil(Math.max(noteY + note.height, ...labels.map((label) => label.bottom)) + padding),
    shadow: contactShadow(project, footprint, 0, 3),
    pieces, labels, note: { textLines: note, x: roundCoordinate((platform.left + platform.right) / 2), y: noteY },
  };
}

const pathOf = (rings) => rings.map((ring) => `M${ring.map((point) => point.join(",")).join("L")}Z`).join("");

function PlatformSolid({ faces, fills }) {
  return <g>
    {faces.sides.map((side, index) => <path key={index} d={pathOf([side.points])} fill={side.facing === "right" ? fills.right : fills.left} />)}
    <path d={pathOf([faces.top, ...(faces.holes ?? [])])} fill={fills.top} fillRule="evenodd" />
  </g>;
}

export function NestedReturnChannelsBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme, { pieces } = layout;
  const tones = itemColors(pieces.grooves.length, { ...options, accent: options.accent ?? colors.accent, palette: options.palette || colors.palette });
  const land = mixHex(colors.rule, colors.surface, TONE.land), linear = mixHex(colors.muted, colors.surface, TONE.linear);
  const fills = prismFaceFills(land, theme);
  const toneOf = (label) => (label.loop === undefined ? linear : tones[label.loop]);
  return <g>
    <SolidShadow points={layout.shadow} kind="contact" />
    <PlatformSolid faces={pieces.base} fills={fills} />
    {pieces.grooves.map((groove, index) => <path key={index} d={pathOf(groove.band)} fillRule="evenodd" fill={mixHex(tones[index], colors.surface, ARROW.floorMix)} />)}
    {pieces.channel.map((strip, index) => <path key={index} d={pathOf([strip])} fill={linear} />)}
    {pieces.grooves.flatMap((groove, index) => groove.arrows.map((points, at) => <path key={`${index}-${at}`} d={pathOf([points])} fill={colors.surface} />))}
    {pieces.channelArrows.map((points, index) => <path key={index} d={pathOf([points])} fill={colors.surface} />)}
    {pieces.lands.map((faces, index) => <PlatformSolid key={index} faces={faces} fills={fills} />)}
    {layout.labels.map((label) => <g key={label.key}>
      <Connector x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={colors.muted} lineWidth={1} />
      <circle cx={label.leader.from[0]} cy={label.leader.from[1]} r={LABEL.dot} fill={colors.surface} stroke={accentShade(toneOf(label), theme)} strokeWidth={1.5} />
    </g>)}
    {layout.labels.map((label) => <g key={label.key}>
      <TextLines textLines={label.text.title} x={label.x} y={label.titleY} anchor={label.anchor} textColor={colors.strong} />
      <TextLines textLines={label.text.value} x={label.x} y={label.valueY} anchor={label.anchor} textColor={accentShade(toneOf(label), theme)} />
      <TextLines textLines={label.text.description} x={label.x} y={label.descriptionY} anchor={label.anchor} textColor={colors.muted} />
    </g>)}
    <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} anchor="middle" textColor={colors.muted} />
  </g>;
}
