import React from "react";
import {
  englishLabels,
  Connector, Marker, PlotAnnotation, SolidShadow, StyleSolid, TYPE_SCALE, TextFitError, TextLines, amountFormatter, boxFaces, castShadow, contactShadow, evenCeil,
  itemColors, markerExtent, measureLines, mixHex, placePointLabels, plotAnnotationCorners, roundCoordinate, styleGeometry, sumAmountProducts, sumAmounts, useTheme,
  wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// The plate is seen from its front, above: depth (v, toward the viewer) squashes by squash and each unit of depth
// toward the viewer moves shear px left, so the x axis runs straight across the page and the plate's right end shows.
const VIEW = Object.freeze({ squash: 0.55, shear: 0.36 });
// The plate's grid spans span floor units on each axis, with margin units past the largest possible disc on every side;
// its front face holds the x axis's texts padY px from its top and bottom edges, gap px apart; grid lines every step.
const PLATE = Object.freeze({ span: 420, margin: 14, padY: 8, gap: 16, step: 25, scale: 100 });
// A disc's radius at the largest amount is at most maxRadius floor units, shrunk together with every other disc until
// neighbours stand clearance units apart, and never below minRadius; every disc is height units tall, sampled at
// segments points round, its contact shadow spreading contact units.
const DISC = Object.freeze({ maxRadius: 42, minRadius: 16, clearance: 8, height: 16, segments: 48, contact: 2, pastel: 0.06 });
// The weighted centre's pole rises rise px above the discs' tops; its ring on the plate is ring floor units across.
const POLE = Object.freeze({ rise: 72, ring: 10, width: 2, marker: "lg" });
// The pin the plate balances on shows visible px below the plate, a cone from radius to tip floor units standing on a
// round foot footRadius wide and footHeight tall.
const PIN = Object.freeze({ visible: 64, radius: 16, tip: 2, footRadius: 34, footHeight: 8, contact: 3 });
// The drift arrow keeps gap floor units from both rings and is drawn only when at least min units remain.
const DRIFT = Object.freeze({ gap: 4, min: 18 });
// Weight labels wrap at width px; they clear marks and each other by gap px and may stand leader px further out.
const LABEL = Object.freeze({ width: 120, gap: 8, leader: 22, reach: 2, above: 90 });
// The y axis's texts stand gap px left of the plate's left edge; the key row stands rowGap px above everything else,
// its parts partGap px apart.
const AXIS = Object.freeze({ gap: 12 });
const KEY = Object.freeze({ rowGap: 18, partGap: 8 });

const viewAt = (x, y) => ([u, v, z]) => [roundCoordinate(x + u - v * VIEW.shear), roundCoordinate(y + v * VIEW.squash - z)];
const PROJECT = viewAt(0, 0);
// The floor angle whose outward normal points at the viewer (the view's floor direction is [shear, 1]).
const FRONT = Math.atan2(1, VIEW.shear);
const STEP = (2 * Math.PI) / DISC.segments;
const QUARTER = DISC.segments / 4;
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, index) => from + index);
const floorRing = ([u, v], radius, indices) => indices.map((index) => [u + radius * Math.cos(FRONT + index * STEP), v + radius * Math.sin(FRONT + index * STEP)]);

// An upright disc's top and the round wall spanning its silhouette, sampled on the top's own angles so both share the
// front rim.
function discFaces(center, radius, z, height) {
  const at = (level, indices) => floorRing(center, radius, indices).map(([u, v]) => PROJECT([u, v, level]));
  const front = range(-QUARTER, QUARTER);
  return {
    top: at(z + height, range(-2 * QUARTER, 2 * QUARTER - 1)),
    sides: [{ facing: "round", points: [...at(z, front), ...at(z + height, [...front].reverse())] }],
  };
}

function pageHull(points) {
  const sorted = [...points].sort(([ax, ay], [bx, by]) => ax - bx || ay - by);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const chain = (list) => list.reduce((hull, point) => {
    while (hull.length >= 2 && cross(hull[hull.length - 2], hull[hull.length - 1], point) <= 0) hull.pop();
    return [...hull, point];
  }, []);
  return [...chain(sorted).slice(0, -1), ...chain([...sorted].reverse()).slice(0, -1)];
}

// The pin: a cone from its base radius to its tip, its round side the silhouette of both rims.
function coneFaces(center, z, height) {
  const all = range(0, DISC.segments - 1);
  const base = floorRing(center, PIN.radius, all).map(([u, v]) => PROJECT([u, v, z]));
  const top = floorRing(center, PIN.tip, all).map(([u, v]) => PROJECT([u, v, z + height]));
  return { top, sides: [{ facing: "round", points: pageHull([...base, ...top]) }] };
}

const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
  minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});
const facePoints = (faces) => [faces.top, ...(faces.sides ?? [faces.left, faces.right].map((points) => ({ points }))).map((side) => side.points)].flat();

// The common radius scale: the largest disc's radius, shrunk until every pair of discs stands clear.
function discScale(weights, floorAt, largest) {
  const share = (weight) => Math.sqrt(weight.value / largest);
  let radius = DISC.maxRadius, tight = null;
  weights.forEach((a, i) => weights.slice(i + 1).forEach((b) => {
    const [au, av] = floorAt(a), [bu, bv] = floorAt(b);
    const allowed = (Math.hypot(au - bu, av - bv) - DISC.clearance) / (share(a) + share(b));
    if (allowed < radius) [radius, tight] = [allowed, [a, b]];
  }));
  if (radius < DISC.minRadius) {
    throw new TextFitError(`Weights ${tight[0].label} and ${tight[1].label} sit too close to draw as separate discs; keep their supplied positions and use fewer or farther-apart weights`);
  }
  return (weight) => radius * share(weight);
}

// Where, on the page, the plate's lower outline crosses the vertical through x: its front edge, then its right end.
function plateBottomAt(x, width, depth, thickness) {
  const [a, b, c] = [[0, depth], [width, depth], [width, 0]].map(([u, v]) => PROJECT([u, v, -thickness]));
  const [from, to] = x <= b[0] ? [a, b] : [b, c];
  return from[1] + ((x - from[0]) / (to[0] - from[0])) * (to[1] - from[1]);
}

export function layoutPlateWeights({ xAxis, yAxis, valueLabel, prefix, suffix, weights, before }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const reachFor = (text) => wordFitWidth(text, TYPE_SCALE.smallStrong, { maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const labelReach = Math.max(...weights.map(({ label }) => reachFor(label)));
  const span = PLATE.span + (labelReach - LABEL.width) * 4;
  const inset = DISC.maxRadius + PLATE.margin, size = span + 2 * inset;
  const floorAt = ({ x, y }) => [inset + (x / PLATE.scale) * span, inset + ((PLATE.scale - y) / PLATE.scale) * span];
  const format = amountFormatter(weights.map((weight) => weight.value), { prefix, suffix }, localize.language);
  const radiusOf = discScale(weights, floorAt, Math.max(...weights.map((weight) => weight.value)));

  const total = sumAmounts(weights.map((weight) => weight.value));
  const centre = floorAt({
    x: sumAmountProducts(weights.map((weight) => [weight.value, weight.x])) / total,
    y: sumAmountProducts(weights.map((weight) => [weight.value, weight.y])) / total,
  });

  // The x axis on the plate's front face: low under the grid's left end, high under its right end, its name between.
  const xTexts = {
    low: measureLines([xAxis.low], { style: TYPE_SCALE.small, measureText }),
    label: measureLines([xAxis.label], { style: TYPE_SCALE.smallStrong, measureText }),
    high: measureLines([xAxis.high], { style: TYPE_SCALE.small, measureText }),
  };
  const endpointsWidth = Math.max(xTexts.low.width, xTexts.high.width);
  const available = span / 2 - PLATE.gap;
  const separateName = endpointsWidth + xTexts.label.width / 2 > available;
  const endHeight = Math.max(xTexts.low.height, xTexts.high.height);
  const textHeight = separateName ? xTexts.label.height + LABEL.gap + endHeight : Math.max(endHeight, xTexts.label.height);
  const thickness = evenCeil(textHeight + 2 * PLATE.padY);
  const plate = boxFaces(PROJECT, [0, 0, -thickness], [size, size, thickness]);
  const faceTop = PROJECT([0, size, 0])[1];
  const xAxisText = [
    { key: "low", text: xTexts.low, x: PROJECT([inset, size, 0])[0], anchor: "start" },
    { key: "label", text: xTexts.label, x: PROJECT([inset + span / 2, size, 0])[0], anchor: "middle" },
    { key: "high", text: xTexts.high, x: PROJECT([inset + span, size, 0])[0], anchor: "end" },
  ].map((part) => ({
    ...part,
    y: roundCoordinate(separateName
      ? faceTop + PLATE.padY + (part.key === "label" ? 0 : xTexts.label.height + LABEL.gap)
      : faceTop + (thickness - part.text.height) / 2),
  }));

  const grid = range(0, PLATE.scale / PLATE.step).map((index) => {
    const at = inset + (index * PLATE.step * span) / PLATE.scale, middle = index * PLATE.step === PLATE.scale / 2;
    const edge = index === 0 || index * PLATE.step === PLATE.scale;
    return {
      index, strong: middle || edge,
      across: [PROJECT([inset, at, 0]), PROJECT([inset + span, at, 0])],
      along: [PROJECT([at, inset, 0]), PROJECT([at, inset + span, 0])],
    };
  });

  const discs = weights.map((weight, index) => {
    const center = floorAt(weight), radius = radiusOf(weight), footprint = floorRing(center, radius, range(0, DISC.segments - 1));
    const [x, top] = PROJECT([...center, DISC.height]);
    return {
      index, weight, center, radius, depth: center[0] * VIEW.shear + center[1],
      faces: discFaces(center, radius, 0, DISC.height),
      cast: castShadow(PROJECT, footprint, 0, DISC.height), contact: contactShadow(PROJECT, footprint, 0, DISC.contact),
      mark: { x, y: top + DISC.height / 2, reach: Math.max(radius, radius * VIEW.squash + DISC.height / 2) + LABEL.reach },
    };
  });

  const holder = discs.find((disc) => Math.hypot(disc.center[0] - centre[0], disc.center[1] - centre[1]) < disc.radius);
  const baseZ = holder ? DISC.height : 0;
  const [poleX, baseY] = PROJECT([...centre, baseZ]);
  const markerY = PROJECT([...centre, DISC.height + POLE.rise])[1];
  const ringFloor = (center, z) => floorRing(center, POLE.ring, range(0, DISC.segments - 1)).map(([u, v]) => PROJECT([u, v, z]));
  const pole = {
    x: poleX, baseY, markerY, lineTop: roundCoordinate(markerY + markerExtent(POLE.marker)), ring: ringFloor(centre, baseZ),
    depth: Math.max(centre[0] * VIEW.shear + centre[1], holder ? holder.depth : -Infinity),
  };

  const pinBottom = plateBottomAt(poleX, size, size, thickness);
  const pinBaseZ = PROJECT([...centre, 0])[1] - (pinBottom + PIN.visible);
  const foot = discFaces(centre, PIN.footRadius, pinBaseZ - PIN.footHeight, PIN.footHeight);
  const pin = {
    cone: coneFaces(centre, pinBaseZ, -thickness - pinBaseZ), foot,
    contact: contactShadow(PROJECT, floorRing(centre, PIN.footRadius, range(0, DISC.segments - 1)), pinBaseZ - PIN.footHeight, PIN.contact),
  };

  const ghost = before && (() => {
    const at = floorAt(before);
    const [du, dv] = [centre[0] - at[0], centre[1] - at[1]], length = Math.hypot(du, dv), trim = POLE.ring + DRIFT.gap;
    const arrow = length - 2 * trim >= DRIFT.min
      ? [PROJECT([at[0] + (du * trim) / length, at[1] + (dv * trim) / length, 0]), PROJECT([centre[0] - (du * trim) / length, centre[1] - (dv * trim) / length, 0])]
      : null;
    const [x, y] = PROJECT([...at, 0]);
    return { ring: ringFloor(at, 0), arrow, x, y, text: measureLines([before.label], { style: TYPE_SCALE.small, measureText }) };
  })();

  // The y axis beside the plate's left edge: low at the grid's front, high at its back, its name halfway.
  const yAxisText = [
    { key: "high", text: measureLines([yAxis.high], { style: TYPE_SCALE.small, measureText }), v: inset },
    { key: "label", text: wrapLines(yAxis.label, { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.width, wordCap: Infinity, measureText }), v: inset + span / 2 },
    { key: "low", text: measureLines([yAxis.low], { style: TYPE_SCALE.small, measureText }), v: inset + span },
  ].map((part) => {
    const [edgeX, edgeY] = PROJECT([0, part.v, 0]);
    return { ...part, x: roundCoordinate(edgeX - AXIS.gap - part.text.width), y: roundCoordinate(edgeY - part.text.height / 2) };
  });

  const centreText = measureLines([localize("Weighted centre")], { style: TYPE_SCALE.smallStrong, measureText });
  const weightTexts = discs.map((disc) => {
    const name = wrapLines(disc.weight.label, { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const amount = measureLines([format(disc.weight.value)], { style: TYPE_SCALE.small, measureText });
    return { name, amount, width: Math.ceil(Math.max(name.width, amount.width)), height: name.height + amount.height };
  });
  const plateBox = extentOf(facePoints(plate));
  const fixedBoxes = yAxisText.map((part) => {
    const [[left, top], [right, bottom]] = plotAnnotationCorners({ x: part.x, y: part.y, width: part.text.width, height: part.text.height });
    return { key: `axis-${part.key}`, x: (left + right) / 2, y: (top + bottom) / 2, reach: Math.hypot(right - left, bottom - top) / 2 };
  });
  const points = [
    { key: "centre", x: pole.x, y: markerY, reach: markerExtent(POLE.marker), text: { width: Math.ceil(centreText.width), height: centreText.height } },
    ...(ghost ? [{ key: "before", x: ghost.x, y: ghost.y, reach: POLE.ring, text: { width: Math.ceil(ghost.text.width), height: ghost.text.height } }] : []),
    ...discs.map((disc) => ({ key: disc.index, ...disc.mark, text: weightTexts[disc.index] })),
    ...fixedBoxes,
  ];
  const top = Math.min(plateBox.minY, markerY) - LABEL.above;
  const bounds = { x: plateBox.minX, y: top, width: plateBox.maxX - plateBox.minX, height: faceTop - top };
  const collisionRules = {
    gap: LABEL.gap, round: true, leader: LABEL.leader, acceptLayout: () => true,
    obstacles: ghost?.arrow ? [{ first: ghost.arrow[0], last: ghost.arrow[1] }] : [],
    avoid: [{ first: [pole.x, pole.lineTop], last: [pole.x, pole.baseY] }],
  };
  let placed;
  try {
    placed = placePointLabels(points, { ...collisionRules, bounds });
  } catch (error) {
    if (!(error instanceof TextFitError)) throw error;
    const side = Math.max(...points.flatMap(({ text }) => text ? [text.width] : [])) + LABEL.gap;
    const outside = { x: bounds.x - 2 * side, y: bounds.y - side, width: bounds.width + 4 * side, height: bounds.height + 2 * side };
    const frontText = xAxisText.map(({ key, text, x, y, anchor }) => ({
      key: `front-axis-${key}`,
      x: x + (anchor === "start" ? text.width / 2 : anchor === "end" ? -text.width / 2 : 0),
      y: y + text.height / 2,
      reach: Math.hypot(text.width, text.height) / 2,
    }));
    placed = placePointLabels([...points, ...frontText], { ...collisionRules, bounds: outside, leader: side });
  }
  const labelOf = (key) => placed.find((point) => point.key === key);
  const labels = discs.map((disc) => ({ index: disc.index, ...labelOf(disc.index), texts: weightTexts[disc.index] }));

  const valueText = measureLines([valueLabel], { style: TYPE_SCALE.smallStrong, measureText });
  const scaleText = measureLines([localize("Disc area to scale")], { style: TYPE_SCALE.small, measureText });
  const annotationCorners = [
    ...labels.map((label) => label.label), labelOf("centre").label, ...(ghost ? [labelOf("before").label] : []),
    ...yAxisText.map((part) => ({ x: part.x, y: part.y, width: part.text.width, height: part.text.height })),
  ].flatMap(plotAnnotationCorners);
  const drawn = [
    ...facePoints(plate), ...facePoints(pin.foot), ...pin.contact, ...discs.flatMap((disc) => facePoints(disc.faces)), ...annotationCorners,
    [pole.x - markerExtent(POLE.marker), markerY - markerExtent(POLE.marker)], [pole.x + markerExtent(POLE.marker), markerY + markerExtent(POLE.marker)],
  ];
  const body = extentOf(drawn);
  const key = { value: valueText, scale: scaleText, x: body.minX, y: body.minY - KEY.rowGap - valueText.height, scaleX: body.minX + Math.ceil(valueText.width) + KEY.partGap };
  const keyRight = key.scaleX + scaleText.width;
  // Annotation panels reach a couple of px past their text, which the key's own panel adds above and left.
  const shiftX = Math.ceil(padding - Math.min(body.minX, key.x) + 2);
  const shiftY = Math.ceil(padding - key.y + 2);
  return {
    width: evenCeil(Math.max(body.maxX, keyRight) + shiftX + padding + 2), height: evenCeil(body.maxY + shiftY + padding),
    shift: [shiftX, shiftY], plate, thickness, xAxisText, yAxisText, grid, discs, pole, pin, ghost, labels,
    centreLabel: { ...labelOf("centre").label, text: centreText, leader: labelOf("centre").leader },
    beforeLabel: ghost ? { ...labelOf("before").label, text: ghost.text, leader: labelOf("before").leader } : null,
    key: { ...key, x: roundCoordinate(key.x), y: roundCoordinate(key.y) },
  };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

// The grid, the earlier centre's ring and the drift arrow, drawn inside the plate's top so their lines take its contrast.
function PlateTop({ grid, ghost }) {
  const { colors } = useTheme();
  return <g>
    {grid.map((line) => <g key={line.index}>
      <Connector x1={line.across[0][0]} y1={line.across[0][1]} x2={line.across[1][0]} y2={line.across[1][1]} lineWidth={line.strong ? 1.5 : 1} />
      <Connector x1={line.along[0][0]} y1={line.along[0][1]} x2={line.along[1][0]} y2={line.along[1][1]} lineWidth={line.strong ? 1.5 : 1} />
    </g>)}
    {ghost && <polygon points={pointList(ghost.ring)} fill="none" stroke={colors.muted} strokeWidth={1.5} strokeDasharray="4 3" />}
    {ghost?.arrow && <Connector x1={ghost.arrow[0][0]} y1={ghost.arrow[0][1]} x2={ghost.arrow[1][0]} y2={ghost.arrow[1][1]} color={colors.muted} lineWidth={2} dash="dashed" head />}
  </g>;
}

function FrontAxis({ parts }) {
  const { colors } = useTheme();
  return <g>{parts.map((part) => <TextLines key={part.key} textLines={part.text} x={part.x} y={part.y} anchor={part.anchor} textColor={part.key === "label" ? colors.strong : colors.body} />)}</g>;
}

function Annotation({ box, children }) {
  return <PlotAnnotation x={box.x} y={box.y} width={box.width} height={box.height}>{children}</PlotAnnotation>;
}

export function PlateWeightsBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const tones = itemColors(layout.discs.length, { accent: options.accent ?? colors.accent, colors: options.colors, palette: options.palette || colors.palette })
    .map((tone) => mixHex(tone, colors.surface, DISC.pastel));
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { pole, pin } = layout;
  const solids = [
    ...layout.discs.map((disc) => ({ depth: disc.depth, order: 0, node: <StyleSolid key={`d${disc.index}`} faces={disc.faces} color={tones[disc.index]} treatment={treatment} /> })),
    {
      depth: pole.depth, order: 1, node: <g key="pole">
        <polygon points={pointList(pole.ring)} fill={colors.surface} stroke={colors.strong} strokeWidth={2} />
        <Connector x1={pole.x} y1={pole.baseY} x2={pole.x} y2={pole.lineTop} color={colors.strong} lineWidth={POLE.width} />
      </g>,
    },
  ].sort((a, b) => a.depth - b.depth || a.order - b.order);
  return <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
    <SolidShadow kind="contact" points={pin.contact} />
    <StyleSolid faces={pin.foot} color={colors.line} treatment={treatment} />
    <StyleSolid faces={pin.cone} color={colors.line} treatment={treatment} />
    <StyleSolid faces={layout.plate} color={colors.edge} treatment={treatment} labels={{ top: <PlateTop grid={layout.grid} ghost={layout.ghost} />, left: <FrontAxis parts={layout.xAxisText} /> }} />
    {layout.discs.map((disc) => <SolidShadow key={`c${disc.index}`} kind="cast" points={disc.cast} />)}
    {layout.discs.map((disc) => <SolidShadow key={`k${disc.index}`} kind="contact" points={disc.contact} />)}
    {solids.map((solid) => solid.node)}
    <Marker x={pole.x} y={pole.markerY} size={POLE.marker} kind="double" color={colors.strong} />
    {[...layout.labels, layout.centreLabel, layout.beforeLabel].filter((label) => label?.leader).map(({ leader, index }, leaderIndex) =>
      <Connector key={index ?? `centre-${leaderIndex}`} x1={leader.first[0]} y1={leader.first[1]} x2={leader.last[0]} y2={leader.last[1]} color={colors.muted} lineWidth={1} />)}
    {layout.labels.map((label) => <Annotation key={label.index} box={label.label}>
      <TextLines textLines={label.texts.name} x={label.label.x} y={label.label.y} textColor={colors.strong} />
      <TextLines textLines={label.texts.amount} x={label.label.x} y={label.label.y + label.texts.name.height} textColor={colors.body} />
    </Annotation>)}
    <Annotation box={layout.centreLabel}><TextLines textLines={layout.centreLabel.text} x={layout.centreLabel.x} y={layout.centreLabel.y} textColor={colors.strong} /></Annotation>
    {layout.beforeLabel && <Annotation box={layout.beforeLabel}><TextLines textLines={layout.beforeLabel.text} x={layout.beforeLabel.x} y={layout.beforeLabel.y} textColor={colors.muted} /></Annotation>}
    {layout.yAxisText.map((part) => <Annotation key={part.key} box={{ x: part.x, y: part.y, width: part.text.width, height: part.text.height }}>
      <TextLines textLines={part.text} x={part.x} y={part.y} textColor={part.key === "label" ? colors.strong : colors.body} />
    </Annotation>)}
    <Annotation box={{ x: layout.key.x, y: layout.key.y, width: layout.key.scaleX + layout.key.scale.width - layout.key.x, height: layout.key.value.height }}>
      <TextLines textLines={layout.key.value} x={layout.key.x} y={layout.key.y} textColor={colors.strong} />
      <TextLines textLines={layout.key.scale} x={layout.key.scaleX} y={layout.key.y} textColor={colors.muted} />
    </Annotation>
  </g>;
}
