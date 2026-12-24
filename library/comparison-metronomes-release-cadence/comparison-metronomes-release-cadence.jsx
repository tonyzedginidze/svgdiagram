import React from "react";
import {
  englishLabels,
  Connector, Pill, SolidShadow, StyleShape, StyleSolid, TYPE_SCALE, TextLines, amountFormatter, boxFaces, contactShadow, evenCeil, measurePill, mixHex, paletteColor,
  readableInk, roundCoordinate, styleGeometry, styleText, sumAmounts, useTheme, valueScale, wrapLines,
} from "svgdiagram-ai/kit";

// The oblique view: a step toward the viewer (+v) moves the page point slantX left and slantY down, so the front, the
// right side and the top of every metronome show.
const VIEW = Object.freeze({ slantX: 0.42, slantY: 0.3 });
// The pyramid case: its base depth, its top's width and depth, its height above the plinth, its narrowest base width,
// and the margin kept between a plate and the case's sloping edges.
const CASE = Object.freeze({ depth: 84, topWidth: 64, topDepth: 38, height: 340, minWidth: 136, margin: 10 });
// The plinth under the case: its height and how far it overhangs the case on every side.
const PLINTH = Object.freeze({ height: 14, overhang: 7 });
// The nameplate low on the front: how far up the face it starts, its inner padding, the widest text line, and the gap
// between the name and the rate.
const NAMEPLATE = Object.freeze({ inset: 16, padX: 10, padY: 7, text: 118, gap: 2 });
// The pendulum rod: the gap from the nameplate to its pivot, how far below the case top its tip stops, its swing to
// each side in degrees, its stroke width, and the radius of the pivot cap.
const ROD = Object.freeze({ pivotGap: 24, tipInset: 40, swing: 11, width: 3, pivot: 5 });
// The sliding weight, a trapezoid block on the rod: bottom and top widths, height along the rod, thickness off the
// face, and how far its center travels from just above the pivot (fastest) to just below the tip (slowest).
const WEIGHT = Object.freeze({ bottom: 30, top: 20, height: 22, thickness: 9, nearest: 30, farthest: 22 });
// The tempo scale plate behind the rod: tick length either side of the rod's clearance, the gap to the numbers, the
// plate's padding beyond them, how far it runs past the travel's ends, and the tick count asked of the value scale.
const SCALE = Object.freeze({ clearance: 3, tick: 7, gap: 4, pad: 6, overrun: 14, ticks: 5 });
// Gap between neighbouring metronomes, and between the case top or highest ghost and the target pill above it.
const ROW = Object.freeze({ gap: 30, pillGap: 12 });
// Mixes of the fixed amber wood and the plates toward the theme, the steel rod, and the ghost swing's opacity.
const MATERIAL = Object.freeze({ wood: 0.48, plinth: 0.62, plate: 0.84, steel: 0.35, ghost: 0.32 });

const project = (origin) => ([u, v, z]) => [roundCoordinate(origin[0] + u - v * VIEW.slantX), roundCoordinate(origin[1] + v * VIEW.slantY - z)];
const VIEWER = [VIEW.slantX, 1, VIEW.slantY];

// The front face's frame: a point s across and h up its slope, and its outward normal.
function frontFace(baseWidth) {
  const run = (CASE.depth - CASE.topDepth) / 2, length = Math.hypot(run, CASE.height);
  const up = [0, -run / length, CASE.height / length], normal = [0, CASE.height / length, run / length];
  const point = (s, h, out = 0) => [s + normal[0] * out, CASE.depth / 2 + up[1] * h + normal[1] * out, PLINTH.height + up[2] * h + normal[2] * out];
  const halfWidth = (h) => baseWidth / 2 - ((baseWidth - CASE.topWidth) / 2) * (h / length);
  return { length, point, halfWidth };
}

const subtract = (a, b) => a.map((value, index) => value - b[index]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0);

// The visible faces of a convex solid given as 3D polygons, each tagged with the lit role its outward normal takes.
function convexFaces(polygons, view) {
  const center = polygons.flat().reduce((sum, point) => sum.map((value, axis) => value + point[axis] / polygons.flat().length), [0, 0, 0]);
  const visible = polygons.flatMap((polygon) => {
    let normal = cross(subtract(polygon[1], polygon[0]), subtract(polygon[2], polygon[0]));
    if (dot(normal, subtract(polygon[0], center)) < 0) normal = normal.map((value) => -value);
    if (dot(normal, VIEWER) <= 1e-9) return [];
    const length = Math.hypot(...normal), [nu, nv, nz] = normal.map((value) => value / length);
    return [{ role: nz > Math.max(Math.abs(nu), Math.abs(nv)) ? "top" : nv >= nu ? "left" : "right", points: polygon.map(view) }];
  });
  const top = visible.find((face) => face.role === "top");
  return { top: top ? top.points : [], sides: visible.filter((face) => face !== top).map((face) => ({ facing: face.role === "top" ? "left" : face.role, points: face.points })) };
}

// The weight block at distance reach along a rod turned by angle (radians, clockwise from upright) about the pivot.
function weightPolygons(face, pivot, reach, angle) {
  const along = [Math.sin(angle), Math.cos(angle)], across = [Math.cos(angle), -Math.sin(angle)];
  const outline = [[-WEIGHT.bottom / 2, -WEIGHT.height / 2], [WEIGHT.bottom / 2, -WEIGHT.height / 2], [WEIGHT.top / 2, WEIGHT.height / 2], [-WEIGHT.top / 2, WEIGHT.height / 2]];
  const at = ([p, q], out) => face.point(p * across[0] + (reach + q) * along[0], pivot + p * across[1] + (reach + q) * along[1], out);
  const back = outline.map((corner) => at(corner, 0)), front = outline.map((corner) => at(corner, WEIGHT.thickness));
  return [front, back, ...outline.map((_, index) => {
    const next = (index + 1) % outline.length;
    return [back[index], back[next], front[next], front[index]];
  })];
}

function caseFaces(view, baseWidth) {
  const zTop = PLINTH.height + CASE.height, b = baseWidth / 2, d = CASE.depth / 2, t = CASE.topWidth / 2, td = CASE.topDepth / 2;
  return {
    top: [[-t, -td, zTop], [t, -td, zTop], [t, td, zTop], [-t, td, zTop]].map(view),
    sides: [
      { facing: "right", points: [[b, d, PLINTH.height], [b, -d, PLINTH.height], [t, -td, zTop], [t, td, zTop]].map(view) },
      { facing: "left", points: [[-b, d, PLINTH.height], [b, d, PLINTH.height], [t, td, zTop], [-t, td, zTop]].map(view) },
    ],
  };
}

// The rod as a thin steel strip between two page points.
function rodStrip(from, to) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]), half = ROD.width / 2;
  const [nx, ny] = [((from[1] - to[1]) / length) * half, ((to[0] - from[0]) / length) * half];
  return [[from[0] + nx, from[1] + ny], [to[0] + nx, to[1] + ny], [to[0] - nx, to[1] - ny], [from[0] - nx, from[1] - ny]].map((point) => point.map(roundCoordinate));
}

const bounds = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

// One metronome drawn at origin: every face, plate, rod pose and label position.
function metronomeAt(origin, item, shared) {
  const view = project(origin), face = shared.face;
  const plinthAt = [-shared.baseWidth / 2 - PLINTH.overhang, -CASE.depth / 2 - PLINTH.overhang, 0];
  const plinthSize = [shared.baseWidth + PLINTH.overhang * 2, CASE.depth + PLINTH.overhang * 2, PLINTH.height];
  const footprint = [[plinthAt[0], plinthAt[1]], [plinthAt[0] + plinthSize[0], plinthAt[1]], [plinthAt[0] + plinthSize[0], plinthAt[1] + plinthSize[1]], [plinthAt[0], plinthAt[1] + plinthSize[1]]];
  const onFace = (s, h, out = 0) => view(face.point(s, h, out));
  const plate = (left, right, bottom, top) => [onFace(left, bottom), onFace(right, bottom), onFace(right, top), onFace(left, top)];
  const swing = (ROD.swing * Math.PI) / 180, pivot = shared.pivot;
  const rodPoint = (reach, angle) => onFace(reach * Math.sin(angle), pivot + reach * Math.cos(angle), WEIGHT.thickness / 2);
  const poses = [-swing, swing].map((angle) => ({
    rod: [rodPoint(0, angle), rodPoint(shared.rod, angle)],
    weight: weightPolygons(face, pivot, item.reach, angle)[0].map(view),
  }));
  const nameBottom = NAMEPLATE.inset, nameTop = NAMEPLATE.inset + shared.nameplate.height;
  const nameplate = plate(-shared.nameplate.width / 2, shared.nameplate.width / 2, nameBottom, nameTop);
  const nameBox = bounds(nameplate);
  const scaleBottom = pivot + WEIGHT.nearest - SCALE.overrun, scaleTop = pivot + shared.rod - WEIGHT.farthest + SCALE.overrun;
  const ticks = shared.ticks.map((tick) => ({
    ...tick,
    line: [onFace(-SCALE.clearance - SCALE.tick, pivot + tick.reach), onFace(SCALE.clearance + SCALE.tick, pivot + tick.reach)],
    labelAt: onFace(-SCALE.clearance - SCALE.tick - SCALE.gap, pivot + tick.reach),
  }));
  const target = item.targetReach === undefined ? undefined : {
    line: [onFace(-shared.scaleHalf, pivot + item.targetReach), onFace(shared.scaleHalf, pivot + item.targetReach)],
    gap: item.targetReach === item.reach ? undefined : [onFace(shared.scaleHalf - SCALE.pad / 2 - 2, pivot + item.reach), onFace(shared.scaleHalf - SCALE.pad / 2 - 2, pivot + item.targetReach)],
  };
  const solids = { case: caseFaces(view, shared.baseWidth), plinth: boxFaces(view, plinthAt, plinthSize), weight: convexFaces(weightPolygons(face, pivot, item.reach, 0), view) };
  const drawn = [
    ...solids.case.top, ...solids.case.sides.flatMap((side) => side.points), ...Object.values(solids.plinth).flat(),
    ...poses.flatMap((pose) => [...pose.rod, ...pose.weight]),
  ];
  const extent = bounds(drawn);
  const pill = item.pill && { pill: item.pill, x: roundCoordinate(view([0, 0, 0])[0] - item.pill.width / 2), y: roundCoordinate(extent.minY - ROW.pillGap - item.pill.height) };
  return {
    solids, footprint: contactShadow(view, footprint, 0, 3), poses,
    rod: rodStrip(rodPoint(0, 0), rodPoint(shared.rod, 0)), pivot: rodPoint(0, 0),
    nameplate, name: { x: roundCoordinate((nameBox.minX + nameBox.maxX) / 2), y: roundCoordinate((nameBox.minY + nameBox.maxY) / 2 - item.text.height / 2) },
    scalePlate: plate(-shared.scaleHalf, shared.scaleHalf, scaleBottom, scaleTop), ticks, target, pill,
    extent: { ...extent, minY: pill ? pill.y : extent.minY },
  };
}

export function layoutMetronomes({ metronomes, unit, targetLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const amounts = metronomes.flatMap((item) => [item.value, ...(item.target === undefined ? [] : [item.target])]);
  const scale = valueScale([0, ...amounts], { ticks: SCALE.ticks });
  const differences = metronomes.map((item) => (item.target === undefined ? undefined : sumAmounts([item.value, -item.target])));
  const format = amountFormatter([...amounts, ...scale.ticks, ...differences.filter((value) => value !== undefined).map(Math.abs)], undefined, localize.language);
  const tickLabels = scale.ticks.map((tick) => wrapLines(format(tick), { style: TYPE_SCALE.small, maxWidth: NAMEPLATE.text, wordCap: Infinity, measureText }));
  const texts = metronomes.map((item) => {
    const name = wrapLines(item.label, { style: style.title, maxWidth: NAMEPLATE.text, wordCap: Infinity, measureText });
    const rate = wrapLines(`${format(item.value)} ${unit}`, { style: TYPE_SCALE.small, maxWidth: NAMEPLATE.text, wordCap: Infinity, measureText });
    return { name, rate, width: Math.max(name.width, rate.width), height: name.height + NAMEPLATE.gap + rate.height };
  });
  const nameplate = {
    width: evenCeil(Math.max(...texts.map((text) => text.width)) + NAMEPLATE.padX * 2),
    height: evenCeil(Math.max(...texts.map((text) => text.height)) + NAMEPLATE.padY * 2),
  };
  const scaleHalf = SCALE.clearance + SCALE.tick + SCALE.gap + Math.max(...tickLabels.map((label) => label.width)) + SCALE.pad;
  const draftFace = frontFace(CASE.minWidth);
  const pivot = NAMEPLATE.inset + nameplate.height + ROD.pivotGap;
  const rod = draftFace.length - ROD.tipInset - pivot;
  const scaleTop = pivot + rod - WEIGHT.farthest + SCALE.overrun;
  // The base widens until both plates clear the sloping edges at their top corners.
  const widthFor = (half, h) => {
    const share = h / draftFace.length;
    return (2 * (half + CASE.margin) - CASE.topWidth * share) / (1 - share);
  };
  const baseWidth = evenCeil(Math.max(CASE.minWidth, widthFor(nameplate.width / 2, NAMEPLATE.inset + nameplate.height), widthFor(scaleHalf, scaleTop)));
  const face = frontFace(baseWidth);
  const travel = [WEIGHT.nearest, rod - WEIGHT.farthest];
  const reachOf = (value) => travel[1] - scale.position(value) * (travel[1] - travel[0]);
  const shared = {
    face, baseWidth, pivot, rod, scaleHalf, nameplate,
    ticks: scale.ticks.map((tick, index) => ({ value: tick, reach: reachOf(tick), label: tickLabels[index] })),
  };
  const items = metronomes.map((item, index) => {
    const difference = differences[index];
    const pillLabel = item.target === undefined ? undefined
      : `${targetLabel} ${format(item.target)}${difference === 0 ? "" : ` (${difference > 0 ? "+" : "-"}${format(Math.abs(difference))})`}`;
    return {
      index, text: texts[index], reach: reachOf(item.value), targetReach: item.target === undefined ? undefined : reachOf(item.target), off: difference !== undefined && difference !== 0,
      pill: pillLabel && measurePill(pillLabel, { size: "sm", measureText }),
    };
  });
  const draft = items.map((item) => metronomeAt([0, 0], item, shared));
  const top = Math.min(...draft.map((each) => each.extent.minY));
  const placed = [];
  let left = padding;
  items.forEach((item, index) => {
    const extent = draft[index].extent;
    placed.push({ ...item, ...metronomeAt([left - extent.minX, padding - top], item, shared) });
    left += extent.maxX - extent.minX + ROW.gap;
  });
  const all = placed.map((each) => each.extent);
  return {
    width: evenCeil(Math.max(...all.map((extent) => extent.maxX)) + padding),
    height: evenCeil(Math.max(...all.map((extent) => extent.maxY)) + padding),
    metronomes: placed,
  };
}

const pointsAttribute = (points) => points.map((point) => point.join(",")).join(" ");

export function MetronomesBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const amber = paletteColor("amber"), slate = paletteColor("slate");
  const wood = mixHex(amber, colors.strong, MATERIAL.wood), plinth = mixHex(wood, colors.strong, MATERIAL.plinth - MATERIAL.wood);
  const plate = mixHex(amber, colors.surface, MATERIAL.plate), steel = mixHex(slate, colors.strong, MATERIAL.steel);
  const plateInk = readableInk(colors.strong, colors.contrast, plate), scaleInk = readableInk(colors.muted, colors.strong, plate);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    {layout.metronomes.map((item) => <SolidShadow key={item.index} points={item.footprint} kind="contact" />)}
    {layout.metronomes.map((item) => <g key={item.index}>
      <StyleSolid faces={item.solids.plinth} color={plinth} treatment={paint} />
      <StyleSolid faces={item.solids.case} color={wood} treatment={paint} />
      <StyleShape points={item.nameplate} color={plate} treatment={paint} radius={3} />
      <TextLines textLines={item.text.name} x={item.name.x} y={item.name.y} anchor="middle" textColor={plateInk} />
      <TextLines textLines={item.text.rate} x={item.name.x} y={item.name.y + item.text.name.height + NAMEPLATE.gap} anchor="middle" textColor={scaleInk} />
      <StyleShape points={item.scalePlate} color={plate} treatment={paint} radius={3} />
      {item.ticks.map((tick) => <g key={tick.value}>
        <Connector x1={tick.line[0][0]} y1={tick.line[0][1]} x2={tick.line[1][0]} y2={tick.line[1][1]} color={scaleInk} lineWidth={1} />
        <TextLines textLines={tick.label} x={tick.labelAt[0]} y={roundCoordinate(tick.labelAt[1] - tick.label.height / 2)} anchor="end" textColor={scaleInk} />
      </g>)}
      {item.target && <g>
        <Connector x1={item.target.line[0][0]} y1={item.target.line[0][1]} x2={item.target.line[1][0]} y2={item.target.line[1][1]} color={accent} lineWidth={2} />
        {item.target.gap && <Connector x1={item.target.gap[0][0]} y1={item.target.gap[0][1]} x2={item.target.gap[1][0]} y2={item.target.gap[1][1]} color={accent} lineWidth={2} dash="dashed" />}
      </g>}
      {item.poses.map((pose, index) => <g key={index} opacity={MATERIAL.ghost}>
        <Connector x1={pose.rod[0][0]} y1={pose.rod[0][1]} x2={pose.rod[1][0]} y2={pose.rod[1][1]} color={steel} lineWidth={1.5} cap="round" />
        <polygon points={pointsAttribute(pose.weight)} fill={accent} fillOpacity={0.35} stroke={accent} strokeWidth={1} strokeLinejoin="round" />
      </g>)}
      <polygon points={pointsAttribute(item.rod)} fill={steel} />
      <StyleSolid faces={item.solids.weight} color={accent} treatment={paint} />
      <circle cx={item.pivot[0]} cy={item.pivot[1]} r={ROD.pivot} fill={plate} stroke={steel} strokeWidth={2} />
      {item.pill && <Pill pill={item.pill.pill} x={item.pill.x} y={item.pill.y} color={accent} variant={item.off ? "solid" : "tint"} />}
    </g>)}
  </g>;
}
