import React from "react";
import {
  englishLabels,
  Connector, LegendItem, PILL, Pill, STATUS_TONES, SolidShadow, StyleShape, StyleSolid, Surface, TITLE_BLOCK_STYLE, TYPE_SCALE, TextLines, amountFormatter, boxFaces, contactShadow,
  evenCeil, extrusionFaces, legendColumns, measureLegendItem, measureLines, measurePill, mixHex, prismFaceFills, roundCoordinate, styleGeometry, styleText, sumAmounts, useTheme,
  valueScale, wrapLines,
} from "svgdiagram-ai/kit";

// A near-frontal view: the cut face of the lake faces the page and the sheet recedes up and to the right, depthX and
// depthY page px per grid unit of depth.
const VIEW = Object.freeze({ depthX: 0.5, depthY: 0.36 });
// The sheet: how far it runs back from the cut face, the page px the largest value spans, and the open water below the
// thickest ice.
const SHEET = Object.freeze({ depth: 84, length: 118, water: 34 });
// One segment per buffer: its least width, the side room around its label, and the label's wrap width.
const SEGMENT = Object.freeze({ minWidth: 124, gutter: 18, text: 118 });
// The load block's footprint (width along the sheet, depth into it) and its contact shadow's spread.
const LOAD = Object.freeze({ width: 40, depth: 34, contact: 2 });
// A cracked segment breaks at its middle into two plates whose inner ends drop sink px, gap px apart; the water stands
// waterline px below their top in the crack. Ray cracks run reach of the plate's half width.
const CRACK = Object.freeze({ sink: 7, gap: 4, waterline: 3, reach: 0.78, jag: 2.4, frontDepth: 0.6, width: 1.2 });
// Labels over each segment: gaps between title, values and status, and the shortest leader down to the load.
const LABEL = Object.freeze({ titleGap: 4, valueGap: 2, pillGap: 6, leader: 18, leaderGap: 4 });
// The ruler left of the cut face: its gap to the sheet, tick length, and tick-label gap.
const RULER = Object.freeze({ gap: 20, tick: 5, labelGap: 6, unitGap: 6 });
// The key under the lake: its gap below the water and between entries.
const KEY = Object.freeze({ gap: 22, spacing: 26, width: 170 });
// Material mixes from the theme's roles: pale ice, deep water, the load's slate and the crack lines.
const TONE = Object.freeze({ ice: 0.78, water: 0.5, load: 0.35, crack: 0.45 });

const VALUE_STYLE = Object.freeze({ ...TITLE_BLOCK_STYLE, title: TYPE_SCALE.small });

// Kit floor coordinates: u runs along the sheet, v toward the viewer (the cut face is v = 0, the far edge v = -depth).
const sheetProjection = (x, y) => ([u, v, z]) => [roundCoordinate(x + u - v * VIEW.depthX), roundCoordinate(y - z + v * VIEW.depthY)];
// Profiles are drawn in [u, z] and extruded along v, so the extrusion's cap is the cut face.
const profileView = (project) => ([u, z, v]) => project([u, v, z]);

// The ice pieces of one segment from a to b: one level slab, or for a cracked segment two plates tilted down toward the
// break, each with a vertical thickness of exactly the margin.
function segmentPieces(a, b, thickness, cracked) {
  if (!cracked) return [{ left: a, right: b, topLeft: 0, topRight: 0, thickness }];
  const middle = (a + b) / 2;
  return [
    { left: a, right: middle - CRACK.gap / 2, topLeft: 0, topRight: -CRACK.sink, thickness, inner: "right" },
    { left: middle + CRACK.gap / 2, right: b, topLeft: -CRACK.sink, topRight: 0, thickness, inner: "left" },
  ];
}

const topAt = (piece, u) => piece.topLeft + ((piece.topRight - piece.topLeft) * (u - piece.left)) / (piece.right - piece.left);

// A piece's lit faces: the extrusion's cap is its cut face, its upward side its top, its +u side its end, shown only at
// the lake's far end or inside a break.
function pieceFaces(project, piece, showEnd) {
  const profile = [[piece.left, piece.topLeft - piece.thickness], [piece.right, piece.topRight - piece.thickness], [piece.right, piece.topRight], [piece.left, piece.topLeft]];
  const faces = extrusionFaces(profileView(project), [profile], -SHEET.depth, SHEET.depth);
  const top = faces.sides.find((side) => side.facing === "left");
  const end = faces.sides.find((side) => side.facing === "right");
  return { top: top.points, sides: [{ facing: "left", points: faces.top }, ...(showEnd && end ? [end] : [])] };
}

// A jagged crack across the ice top from a start point along a floor direction, every point lifted onto the plate.
function rayCrack(project, piece, [u, v], [du, dv], length, phase) {
  const steps = 5, normal = [-dv, du];
  return Array.from({ length: steps + 1 }, (_, step) => {
    const t = (length * step) / steps, jag = step && step < steps ? CRACK.jag * (step % 2 ? 1 : -1) * phase : 0;
    const pu = u + du * t + normal[0] * jag, pv = v + dv * t + normal[1] * jag;
    return project([pu, pv, topAt(piece, pu)]);
  });
}

// The crack pattern of a cracked segment: rays from the load's footprint over both plates, the front ones running on
// down the cut face, and the water standing in the break.
function crackScene(project, pieces, footprint) {
  const [leftPiece, rightPiece] = pieces;
  const half = (leftPiece.right - leftPiece.left);
  const back = -SHEET.depth / 2 - LOAD.depth / 2, front = -SHEET.depth / 2 + LOAD.depth / 2;
  const rays = [leftPiece, rightPiece].flatMap((piece, side) => {
    const sign = side ? 1 : -1, edge = side ? footprint.right : footprint.left;
    const toFront = { start: [edge, front], direction: [sign * 0.55, 1] };
    const length = (direction, start) => {
      const norm = Math.hypot(...direction), unit = direction.map((part) => part / norm);
      const limits = [
        unit[1] > 0 ? -start[1] / unit[1] : Infinity,
        unit[1] < 0 ? (-SHEET.depth - start[1]) / unit[1] - 4 : Infinity,
        (half * CRACK.reach) / Math.abs(unit[0]),
      ];
      return { unit, length: Math.min(...limits) };
    };
    const along = [
      toFront,
      { start: [edge, -SHEET.depth / 2], direction: [sign, 0.12] },
      { start: [edge, back], direction: [sign * 0.7, -1] },
    ];
    return along.map((ray, index) => {
      const { unit, length: reach } = length(ray.direction, ray.start);
      const points = rayCrack(project, piece, ray.start, unit, index === 0 ? reach : Math.min(reach, half * CRACK.reach - 4), index % 2 ? 1 : -1);
      if (index !== 0) return points;
      const endU = ray.start[0] + unit[0] * reach, top = topAt(piece, endU);
      const down = Array.from({ length: 4 }, (_, step) => project([endU + (step % 2 ? 1.8 : -1.8) * sign, 0, top - (piece.thickness * CRACK.frontDepth * (step + 1)) / 4]));
      return [...points, ...down];
    });
  });
  const water = [
    [leftPiece.right, leftPiece.topRight - leftPiece.thickness], [rightPiece.left, rightPiece.topLeft - rightPiece.thickness],
    [rightPiece.left, rightPiece.topLeft - CRACK.waterline], [leftPiece.right, leftPiece.topRight - CRACK.waterline],
  ].map(([u, z]) => project([u, 0, z]));
  return { rays, water };
}

export function layoutIceSheet({ buffers, unit, marginLabel, exposureLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const values = buffers.flatMap((buffer) => [buffer.margin, buffer.exposure]);
  const format = amountFormatter(values, { suffix: unit ?? "" }, localize.language);
  const scale = valueScale([0, ...values], { ticks: 5 });
  const perUnit = SHEET.length / scale.max;

  const labels = buffers.map((buffer) => {
    const cracked = buffer.exposure > buffer.margin;
    const difference = cracked ? sumAmounts([buffer.exposure, -buffer.margin]) : sumAmounts([buffer.margin, -buffer.exposure]);
    const title = wrapLines(buffer.label, { style: style.title, maxWidth: SEGMENT.text, wordCap: Infinity, measureText });
    const margin = measureLegendItem({ label: format(buffer.margin) }, { size: "sm", maxWidth: SEGMENT.text, wordCap: Infinity, measureText, style: VALUE_STYLE });
    const exposure = measureLegendItem({ label: format(buffer.exposure) }, { size: "sm", maxWidth: SEGMENT.text, wordCap: Infinity, measureText, style: VALUE_STYLE });
    const amount = amountFormatter([difference], { suffix: unit ?? "" }, localize.language)(difference);
    const verb = cracked ? localize("Cracks") : localize("Holds");
    const detail = localize(cracked ? "{0} over" : "{0} spare", [amount]);
    const statusText = `${verb} · ${detail}`;
    const longStatus = statusText.length > PILL.maxLength;
    const status = measurePill(longStatus ? verb : statusText, { size: "sm", measureText });
    const statusDetail = longStatus ? wrapLines(detail, { style: TYPE_SCALE.small, maxWidth: SEGMENT.text, wordCap: Infinity, measureText }) : null;
    const columns = legendColumns([margin, exposure]);
    const height = title.height + LABEL.titleGap + margin.height + LABEL.valueGap + exposure.height + LABEL.pillGap + status.height
      + (statusDetail ? LABEL.valueGap + statusDetail.height : 0);
    return { cracked, title, margin, exposure, status, statusDetail, columns, height, width: Math.ceil(Math.max(title.width, columns.width, status.width, statusDetail?.width ?? 0)) };
  });
  const segmentWidth = evenCeil(Math.max(SEGMENT.minWidth, ...labels.map((label) => label.width + SEGMENT.gutter)));
  const lakeLength = segmentWidth * buffers.length;

  // The ruler reads up from the ice surface to the tallest load and down to the thickest ice, on the scale's ticks.
  const maxExposure = Math.max(...buffers.map((buffer) => buffer.exposure)), maxMargin = Math.max(...buffers.map((buffer) => buffer.margin));
  const reachTick = (limit) => scale.ticks.find((tick) => tick >= limit) ?? scale.max;
  const upTo = reachTick(maxExposure), downTo = reachTick(maxMargin);
  const tickFormat = amountFormatter(scale.ticks, undefined, localize.language);
  const ticks = [
    ...scale.ticks.filter((tick) => tick > 0 && tick <= upTo).map((tick) => ({ value: tick, z: tick * perUnit })),
    { value: 0, z: 0 },
    ...scale.ticks.filter((tick) => tick > 0 && tick <= downTo).map((tick) => ({ value: tick, z: -tick * perUnit })),
  ].map((tick) => ({ ...tick, text: measureLines([tickFormat(tick.value)], { style: TYPE_SCALE.small, measureText }) }));
  const unitText = unit ? measureLines([unit], { style: TYPE_SCALE.smallStrong, measureText }) : null;
  const rulerWidth = Math.ceil(Math.max(...ticks.map((tick) => tick.text.width), unitText?.width ?? 0)) + RULER.labelGap + RULER.tick;

  const lakeLeft = padding + rulerWidth + RULER.gap;
  const labelTop = padding;
  const labelHeight = Math.max(...labels.map((label) => label.height));
  const loadTops = buffers.map((buffer) => buffer.exposure * perUnit + (SHEET.depth / 2 + LOAD.depth / 2) * VIEW.depthY);
  const surface = roundCoordinate(Math.max(
    labelTop + labelHeight + LABEL.leader + Math.max(...loadTops),
    padding + (unitText ? unitText.height + RULER.unitGap : 0) + upTo * perUnit + ticks[0].text.height / 2,
  ));
  const project = sheetProjection(lakeLeft, surface);
  const waterBottom = -(Math.max(downTo, maxMargin) * perUnit + SHEET.water);

  const segments = buffers.map((buffer, index) => {
    const a = index * segmentWidth, b = a + segmentWidth, label = labels[index];
    const thickness = buffer.margin * perUnit, height = buffer.exposure * perUnit;
    const pieces = segmentPieces(a, b, thickness, label.cracked);
    const middle = (a + b) / 2;
    const footprint = { left: middle - LOAD.width / 2, right: middle + LOAD.width / 2 };
    // A cracked segment's load settles onto the tilted plates where they meet its footprint edges.
    const base = label.cracked ? topAt(pieces[0], footprint.left) : 0;
    const back = -SHEET.depth / 2 - LOAD.depth / 2;
    const load = boxFaces(project, [footprint.left, back, base], [LOAD.width, LOAD.depth, height]);
    const shadow = contactShadow(project, [[footprint.left, back], [footprint.right, back], [footprint.right, back + LOAD.depth], [footprint.left, back + LOAD.depth]], base, LOAD.contact);
    const loadTop = project([middle, -SHEET.depth / 2, base + height]);
    const centerX = loadTop[0];
    const isLast = index === buffers.length - 1;
    const faces = pieces.map((piece, at) => pieceFaces(project, piece, (isLast && at === pieces.length - 1) || piece.inner === "right"));
    const cracks = label.cracked ? crackScene(project, pieces, footprint) : null;
    const x = roundCoordinate(centerX - label.width / 2);
    const titleY = labelTop, marginY = titleY + label.title.height + LABEL.titleGap;
    const exposureY = marginY + label.margin.height + LABEL.valueGap;
    const statusY = exposureY + label.exposure.height + LABEL.pillGap;
    return {
      ...label, pieces, faces, load, shadow, cracks, centerX,
      titleY, marginY, exposureY, statusY,
      valuesX: roundCoordinate(centerX - label.columns.width / 2), statusX: roundCoordinate(centerX - label.status.width / 2),
      leader: { x: centerX, y1: roundCoordinate(labelTop + labelHeight + LABEL.leaderGap), y2: roundCoordinate(loadTop[1] - LABEL.leaderGap) },
      bottomEdge: pieces.map((piece) => [[piece.left, piece.topLeft - piece.thickness], [piece.right, piece.topRight - piece.thickness]]),
    };
  });

  const lastPiece = segments.at(-1).pieces.at(-1);
  const waterFront = [
    [0, waterBottom], [lakeLength, waterBottom],
    ...segments.flatMap((segment) => segment.bottomEdge.flat()).reverse(),
  ].map(([u, z]) => project([u, 0, z]));
  const waterEnd = [[lakeLength, 0, waterBottom], [lakeLength, -SHEET.depth, waterBottom], [lakeLength, -SHEET.depth, lastPiece.topRight - lastPiece.thickness], [lakeLength, 0, lastPiece.topRight - lastPiece.thickness]].map(project);

  const rulerX = roundCoordinate(lakeLeft - RULER.gap);
  const ruler = {
    x: rulerX, top: roundCoordinate(surface - upTo * perUnit), bottom: roundCoordinate(surface + downTo * perUnit),
    ticks: ticks.map((tick) => ({ ...tick, y: roundCoordinate(surface - tick.z) })),
    unit: unitText && { text: unitText, y: roundCoordinate(surface - upTo * perUnit - ticks[0].text.height / 2 - RULER.unitGap - unitText.height) },
  };

  const keyTop = roundCoordinate(surface - waterBottom + KEY.gap);
  const keyItems = [
    { kind: "ice", item: measureLegendItem({ label: marginLabel, description: localize("Ice thickness") }, { maxWidth: KEY.width, wordCap: Infinity, measureText }) },
    { kind: "load", item: measureLegendItem({ label: exposureLabel, description: localize("Load height, same scale") }, { maxWidth: KEY.width, wordCap: Infinity, measureText }) },
    { kind: "crack", item: measureLegendItem({ label: localize("Cracked ice"), description: localize("Load taller than the ice is thick") }, { shape: "line", maxWidth: KEY.width, wordCap: Infinity, measureText }) },
  ];
  let keyX = lakeLeft;
  const key = keyItems.map((entry) => {
    const placed = { ...entry, x: keyX, y: keyTop };
    keyX += entry.item.width + KEY.spacing;
    return placed;
  });

  const right = Math.max(lakeLeft + lakeLength + SHEET.depth * VIEW.depthX, ...segments.map((segment) => segment.centerX + segment.width / 2), keyX - KEY.spacing);
  const bottom = keyTop + Math.max(...key.map((entry) => entry.item.height));
  return {
    width: evenCeil(right + padding), height: evenCeil(bottom + padding),
    segments, waterFront, waterEnd, ruler, key,
  };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

export function IceSheetBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const materials = {
    ice: mixHex(accent, colors.surface, TONE.ice),
    water: mixHex(accent, colors.strong, TONE.water),
    load: mixHex(colors.muted, colors.strong, TONE.load),
    crack: mixHex(accent, colors.strong, TONE.crack),
  };
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const waterFills = prismFaceFills(materials.water, theme);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <StyleShape points={layout.waterEnd} color={waterFills.right} treatment={paint} radius={0} light="upright" />
    <StyleShape points={layout.waterFront} color={materials.water} treatment={paint} radius={0} light="upright" />
    {layout.segments.flatMap((segment, index) => segment.faces.map((faces, at) => (
      <StyleSolid key={`${index}-${at}`} faces={faces} color={materials.ice} treatment={paint} />
    )))}
    {layout.segments.map((segment, index) => segment.cracks && <g key={index}>
      <polygon points={pointList(segment.cracks.water)} fill={materials.water} />
      {segment.cracks.rays.map((points, ray) => (
        <polyline key={ray} points={pointList(points)} fill="none" stroke={materials.crack} strokeWidth={CRACK.width} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </g>)}
    {layout.segments.map((segment, index) => <g key={index}>
      <SolidShadow points={segment.shadow} kind="contact" />
      <StyleSolid faces={segment.load} color={materials.load} treatment={paint} />
    </g>)}

    <Connector x1={layout.ruler.x} y1={layout.ruler.top} x2={layout.ruler.x} y2={layout.ruler.bottom} color={colors.muted} lineWidth={1} />
    {layout.ruler.ticks.map((tick, index) => <g key={index}>
      <Connector x1={layout.ruler.x - RULER.tick} y1={tick.y} x2={tick.value === 0 ? layout.ruler.x + RULER.gap : layout.ruler.x} y2={tick.y} color={colors.muted} lineWidth={1} />
      <TextLines textLines={tick.text} x={layout.ruler.x - RULER.tick - RULER.labelGap} y={tick.y - tick.text.height / 2} anchor="end" textColor={colors.muted} />
    </g>)}
    {layout.ruler.unit && <TextLines textLines={layout.ruler.unit.text} x={layout.ruler.x - RULER.tick - RULER.labelGap} y={layout.ruler.unit.y} anchor="end" textColor={colors.body} />}

    {layout.segments.map((segment, index) => <g key={index}>
      <Connector x1={segment.leader.x} y1={segment.leader.y1} x2={segment.leader.x} y2={segment.leader.y2} color={colors.muted} lineWidth={1} />
      <TextLines textLines={segment.title} x={segment.centerX} y={segment.titleY} anchor="middle" textColor={colors.strong} />
      <LegendItem legendItem={segment.margin} x={segment.valuesX} y={segment.marginY} color={materials.ice} swatchBorder columns={segment.columns} textColor={colors.body} />
      <LegendItem legendItem={segment.exposure} x={segment.valuesX} y={segment.exposureY} color={materials.load} columns={segment.columns} textColor={colors.body} />
      <Pill pill={segment.status} x={segment.statusX} y={segment.statusY} color={segment.cracked ? STATUS_TONES.negative : STATUS_TONES.neutral} />
      {segment.statusDetail && <TextLines textLines={segment.statusDetail} x={segment.centerX} y={segment.statusY + segment.status.height + LABEL.valueGap} anchor="middle" textColor={colors.body} />}
    </g>)}

    {layout.key.map((entry) => (
      <LegendItem key={entry.kind} legendItem={entry.item} x={entry.x} y={entry.y} color={materials[entry.kind]} swatchBorder={entry.kind === "ice"} />
    ))}
  </g>;
}
