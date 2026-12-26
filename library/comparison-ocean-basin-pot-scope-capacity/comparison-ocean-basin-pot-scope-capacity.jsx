import React from "react";
import {
  englishLabels,
  Connector, Marker, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, contactShadow, cylinderFaces, decimalIntegerGrid, evenCeil, extrusionFaces,
  floorCirclePoint, isometricProjection, markerExtent, measureLines, mixHex, rampColors, ringSectorFaces, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The view: page pixels per floor unit down the page (across is one per unit) and per unit of height.
const VIEW = Object.freeze({ unitY: 0.55, unitZ: 1 });
// Basin: inner radius, wall thickness, floor thickness, water depth, and wall height above the water.
const BASIN = Object.freeze({ radius: 120, wall: 7, floor: 6, depth: 14, freeboard: 7 });
// Pot: water height per inner radius, wall and floor thickness, and the rim's height above the water (fixed plus per
// inner radius).
const POT = Object.freeze({ aspect: 2, wall: 3, floor: 4, freeboard: 5, freeboardPerRadius: 0.2 });
// Handles: reach beyond the pot wall, half width, thickness, the hole's span from the wall and half width, and the
// drop below the rim.
const HANDLE = Object.freeze({ reach: 9, half: 6, thick: 3, holeFrom: 2.5, holeTo: 6.5, holeHalf: 3.2, drop: 6 });
// Burner: radius beyond the pot wall, height, grate bar height and half width, and where bars start (share of radius).
const BURNER = Object.freeze({ margin: 8, height: 8, grate: 4, barHalf: 1.5, barFrom: 0.3, bars: [0, 90, 180, 270] });
// Flames: how many ring the burner, their inset from its edge, height and half width.
const FLAME = Object.freeze({ count: 16, inset: 3, height: 8, half: 2.4 });
// The cutaway keeps both vessels from floor angle 225 clockwise to 495, removing the front quarter; the wall splits at
// 270 and 450 so the back wall paints before the water and the side walls after it.
const CUT = Object.freeze({ start: 225, end: 495, backStart: 270, backEnd: 450 });
// Which shade each cut face takes: the left cut faces +u, the right one +v.
const CUT_FACING = Object.freeze({ [CUT.start]: "right", [CUT.end]: "left" });
// Part labels: wrap width and word cap, gap between labels and between their lines, clearance from the basin to the
// label column, and the floor angle along which leaders meet the rings.
const LABEL = Object.freeze({ width: 150, wordCap: 220, gap: 12, lineGap: 2, clear: 26, angle: 270 });
// Gaps: between the basin and the pot, the vessels and the captions under them, and the captions and the note.
const GAP = Object.freeze({ vessels: 30, caption: 18, note: 14 });
// Material mixes from the theme's roles.
const TONE = Object.freeze({ stone: 0.35, metal: 0.45, burner: 0.3, grate: 0.6, water: 0.62, potWater: 0.3, flameCore: 0.55, partDeepest: 0.05, partFaintest: 0.42 });
// Contact shadow spread under each vessel, in floor units.
const SHADOW = 2;

const unitVector = (angle) => floorCirclePoint([0, 0], 1, angle);
const at = (center, radius, angle) => floorCirclePoint(center, radius, angle);

// Cut faces of a water ring from inner to outer radius, z to z + height, in each cut plane.
function cutFaces(project, center, inner, outer, z, height) {
  return [CUT.start, CUT.end].map((angle) => ({
    facing: CUT_FACING[angle],
    points: [[...at(center, inner, angle), z], [...at(center, outer, angle), z], [...at(center, outer, angle), z + height], [...at(center, inner, angle), z + height]]
      .map(project).filter((point, index, points) => index === 0 || point.join() !== points[index - 1].join()),
  }));
}

// A vessel cut away at the front: floor slab, back wall, water rings and side walls, each ring [inner, outer, color key].
function vessel(project, center, { radius, wall, floor, top, waterZ, depth, rings }) {
  const sector = (inner, outer, start, end, z, height) => ringSectorFaces(project, [...center, z], inner, outer, start, end, height);
  return {
    floor: sector(0, radius, CUT.start, CUT.end, 0, floor),
    back: sector(radius, radius + wall, CUT.backStart, CUT.backEnd, 0, top),
    water: rings.map(({ inner, outer, key }) => ({
      key, faces: { top: sector(inner, outer, CUT.start, CUT.end, waterZ, depth).top, sides: cutFaces(project, center, inner, outer, waterZ, depth) },
    })),
    sides: [sector(radius, radius + wall, CUT.start, CUT.backStart, 0, top), sector(radius, radius + wall, CUT.backEnd, CUT.end, 0, top)],
  };
}

// The floor outline of a cut-away vessel grown by the shadow spread: the kept arc and the cut's apex.
function cutFootprint(center, radius) {
  const arc = Array.from({ length: 37 }, (_, step) => at(center, radius + SHADOW, CUT.start + ((CUT.end - CUT.start) * step) / 36));
  return [at(center, SHADOW, 180), ...arc];
}

// A rectangle across a radius at a floor angle: from radial distance from to to, half wide on either side.
function radialRect(center, angle, from, to, half) {
  const [eu, ev] = unitVector(angle), [tu, tv] = [-ev, eu];
  return [[from, -half], [to, -half], [to, half], [from, half]].map(([r, t]) => [center[0] + eu * r + tu * t, center[1] + ev * r + tv * t]);
}

function flamePath(project, center, radius, angle, z) {
  const [x, y] = project([...at(center, radius, angle), z]);
  const tip = y - FLAME.height, side = y - FLAME.height * 0.45;
  const point = (px, py) => `${roundCoordinate(px)},${roundCoordinate(py)}`;
  return {
    outer: `M${point(x - FLAME.half, y)}Q${point(x - FLAME.half, side)} ${point(x, tip)}Q${point(x + FLAME.half, side)} ${point(x + FLAME.half, y)}Z`,
    core: `M${point(x - FLAME.half / 2, y)}Q${point(x - FLAME.half / 2, y - FLAME.height * 0.25)} ${point(x, y - FLAME.height * 0.55)}Q${point(x + FLAME.half / 2, y - FLAME.height * 0.25)} ${point(x + FLAME.half / 2, y)}Z`,
  };
}

const isFront = (angle) => angle % 360 > 90 && angle % 360 < 270;

function scene(project, plan) {
  const basinCenter = [0, 0], potCenter = plan.potCenter;
  const basinTop = BASIN.floor + BASIN.depth + BASIN.freeboard;
  const basin = vessel(project, basinCenter, {
    radius: BASIN.radius, wall: BASIN.wall, floor: BASIN.floor, top: basinTop, waterZ: BASIN.floor, depth: BASIN.depth, rings: plan.basinRings,
  });
  const potBase = BURNER.height + BURNER.grate, potOuter = plan.potRadius + POT.wall;
  const rimZ = POT.floor + plan.potDepth + plan.potFreeboard;
  const potProject = ([u, v, z]) => project([u, v, z + potBase]);
  const pot = vessel(potProject, potCenter, {
    radius: plan.potRadius, wall: POT.wall, floor: POT.floor, top: rimZ, waterZ: POT.floor, depth: plan.potDepth, rings: [{ inner: 0, outer: plan.potRadius, key: "pot" }],
  });
  const burnerRadius = potOuter + BURNER.margin;
  const bars = BURNER.bars.map((angle) => ({
    angle, faces: extrusionFaces(project, [radialRect(potCenter, angle, burnerRadius * BURNER.barFrom, burnerRadius + 1, BURNER.barHalf)], BURNER.height, BURNER.grate),
  }));
  const flames = Array.from({ length: FLAME.count }, (_, index) => {
    const angle = (index * 360) / FLAME.count + 180 / FLAME.count;
    return { angle, ...flamePath(project, potCenter, burnerRadius - FLAME.inset, angle, BURNER.height) };
  });
  const handles = [270, 90].map((angle) => extrusionFaces(potProject, [
    radialRect(potCenter, angle, potOuter - 1, potOuter + HANDLE.reach, HANDLE.half),
    radialRect(potCenter, angle, potOuter + HANDLE.holeFrom, potOuter + HANDLE.holeTo, HANDLE.holeHalf),
  ], rimZ - HANDLE.drop, HANDLE.thick));
  const anchors = plan.anchors.map((radius) => project([...at(basinCenter, radius, LABEL.angle), BASIN.floor + BASIN.depth]));
  return {
    shadows: [
      cutFootprint(basinCenter, BASIN.radius + BASIN.wall).map(([u, v]) => project([u, v, 0])),
      contactShadow(project, Array.from({ length: 24 }, (_, step) => at(potCenter, burnerRadius, step * 15)), 0, SHADOW),
    ],
    basin, pot, handles, anchors,
    burner: cylinderFaces(project, [...potCenter, 0], burnerRadius, BURNER.height),
    backBars: bars.filter((bar) => !isFront(bar.angle)).map((bar) => bar.faces),
    frontBars: bars.filter((bar) => isFront(bar.angle)).map((bar) => bar.faces),
    backFlames: flames.filter((flame) => !isFront(flame.angle)),
    frontFlames: flames.filter((flame) => isFront(flame.angle)),
  };
}

const facePoints = (faces) => (faces ? [...faces.top, ...(faces.sides ?? []).flatMap((side) => side.points)] : []);
const vesselPoints = (built) => [built.floor, built.back, ...built.sides].flatMap(facePoints).concat(built.water.flatMap((ring) => facePoints(ring.faces)));
const scenePoints = (built) => [
  ...vesselPoints(built.basin), ...vesselPoints(built.pot), ...built.handles.flatMap(facePoints), ...facePoints(built.burner), ...built.shadows.flat(),
];

// Total over capacity: exact when it divides, otherwise to one decimal, marked as rounded.
function ratioText(whole, delivered) {
  if (whole % delivered === 0n) return { text: `${whole / delivered}×`, rounded: false };
  const tenths = (whole * 20n + delivered) / (2n * delivered);
  return { text: `${tenths / 10n}.${tenths % 10n}×`, rounded: true };
}

function captionBlock(lines, measureText) {
  const blocks = lines.map(([text, style]) => wrapLines(text, { style, maxWidth: LABEL.width + 60, wordCap: LABEL.wordCap + 60, measureText }));
  return { blocks, width: Math.max(...blocks.map((block) => block.width)), height: blocks.reduce((sum, block) => sum + block.height, 0) + LABEL.lineGap * (blocks.length - 1) };
}

export function layoutOceanBasin({ wholeLabel, total, capacityLabel, capacity, periodLabel, unit, parts = [] }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const format = amountFormatter([total, capacity, ...parts.map((part) => part.value)], undefined, localize.language);
  const [whole, delivered] = decimalIntegerGrid([total, capacity]).values;
  const periods = (whole + delivered - 1n) / delivered;
  const ratio = ratioText(whole, delivered);

  // Volume scale: the basin's water fixes floor-units-squared-by-height per unit; the pot holds capacity on it.
  const perUnit = (Math.PI * BASIN.radius ** 2 * BASIN.depth) / total;
  const potRadius = Math.cbrt((perUnit * capacity) / (Math.PI * POT.aspect));
  const potDepth = POT.aspect * potRadius;
  const potFreeboard = POT.freeboard + POT.freeboardPerRadius * potRadius;

  let running = 0;
  const radii = parts.map((part) => {
    running += part.value;
    return BASIN.radius * Math.sqrt(Math.min(1, running / total));
  });
  const edges = [0, ...radii];
  const basinRings = parts.map((_, index) => ({ inner: edges[index], outer: radii[index], key: index }));
  if (!radii.length || radii.at(-1) < BASIN.radius) basinRings.push({ inner: edges.at(-1), outer: BASIN.radius, key: "rest" });
  const anchors = parts.map((_, index) => (index === 0 ? radii[0] * 0.55 : (edges[index] + radii[index]) / 2));

  const potOuter = potRadius + POT.wall, burnerRadius = potOuter + BURNER.margin;
  const potReach = Math.max(burnerRadius, potOuter + HANDLE.reach) * Math.SQRT2;
  const basinReach = (BASIN.radius + BASIN.wall) * Math.SQRT2;

  const basinCaption = captionBlock([[wholeLabel, style.title], [localize.withUnit(format(total), unit), TYPE_SCALE.small]], measureText);
  const potCaption = captionBlock([
    [capacityLabel, style.title], [localize.withUnit(format(capacity), unit), TYPE_SCALE.small],
    [localize(ratio.rounded ? "{0} ÷ {1} = {2} (rounded)" : "{0} ÷ {1} = {2}", [format(total), format(capacity), localize.decimal(ratio.text)]), TYPE_SCALE.smallStrong], [`${periodLabel}: ${periods}`, TYPE_SCALE.smallStrong],
  ], measureText);
  const along = Math.max(basinReach + GAP.vessels + potReach, (basinCaption.width + potCaption.width) / 2 + GAP.vessels);
  const plan = { potCenter: [along / 2, -along / 2], potRadius, potDepth, potFreeboard, basinRings, anchors };

  const labels = parts.map((part) => {
    const title = wrapLines(part.label, { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.width, wordCap: LABEL.wordCap, measureText });
    const value = measureLines([localize.withUnit(format(part.value), unit)], { style: TYPE_SCALE.small, measureText });
    return { title, value, width: Math.max(title.width, value.width), height: title.height + LABEL.lineGap + value.height };
  });
  const labelWidth = Math.max(0, ...labels.map((label) => label.width));
  const stackHeight = labels.reduce((sum, label) => sum + label.height, 0) + LABEL.gap * Math.max(0, labels.length - 1);

  const draft = scene(isometricProjection({ x: 0, y: 0, unitX: 1, unitY: VIEW.unitY, unitZ: VIEW.unitZ }), plan);
  const points = scenePoints(draft);
  const sceneBottom = Math.max(...points.map(([, y]) => y));
  const waterY = draft.anchors.length ? draft.anchors[0][1] : 0;
  const columnRight = -basinReach - LABEL.clear;
  let top = waterY - stackHeight / 2;
  const placed = labels.map((label) => {
    const entry = { ...label, x: columnRight - labelWidth, y: top };
    top += label.height + LABEL.gap;
    return entry;
  });
  const captionTop = sceneBottom + GAP.caption;
  const captions = [{ block: basinCaption, x: 0 }, { block: potCaption, x: along }];
  const captionBottom = captionTop + Math.max(basinCaption.height, potCaption.height);

  const left = Math.min(...points.map(([x]) => x), ...placed.map((entry) => entry.x), ...captions.map(({ block, x }) => x - block.width / 2));
  const right = Math.max(...points.map(([x]) => x), ...captions.map(({ block, x }) => x + block.width / 2));
  const note = wrapLines(localize("Water volumes are drawn to one scale · the front quarter of both vessels is cut away"), {
    style: TYPE_SCALE.small, maxWidth: Math.max(260, right - left), measureText,
  });
  const upper = Math.min(...points.map(([, y]) => y), ...placed.map((entry) => entry.y));
  const dx = roundCoordinate(padding - left), dy = roundCoordinate(padding - upper);
  const built = scene(isometricProjection({ x: dx, y: dy, unitX: 1, unitY: VIEW.unitY, unitZ: VIEW.unitZ }), plan);
  const noteY = captionBottom + GAP.note;
  const width = evenCeil(Math.max(right - left, note.width) + 2 * padding);

  return {
    width,
    height: evenCeil(noteY + note.height - upper + 2 * padding),
    ...built,
    labels: placed.map((entry, index) => ({
      ...entry, x: roundCoordinate(entry.x + dx), y: roundCoordinate(entry.y + dy), right: roundCoordinate(columnRight + dx), anchor: built.anchors[index],
    })),
    captions: captions.map(({ block, x }) => ({ block, x: roundCoordinate(x + dx), y: roundCoordinate(captionTop + dy) })),
    note: { lines: note, x: roundCoordinate(width / 2), y: roundCoordinate(noteY + dy) },
    partCount: parts.length,
  };
}

function Vessel({ built, colorOf, treatment, children }) {
  return <g>
    {built.floor && <StyleSolid faces={built.floor} color={colorOf("wall")} treatment={treatment} />}
    {built.back && <StyleSolid faces={built.back} color={colorOf("wall")} treatment={treatment} />}
    {built.water.map((ring, index) => <StyleSolid key={index} faces={ring.faces} color={colorOf(ring.key)} treatment={treatment} />)}
    {built.sides.filter(Boolean).map((faces, index) => <StyleSolid key={index} faces={faces} color={colorOf("wall")} treatment={treatment} />)}
    {children}
  </g>;
}

export function OceanBasinBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const stone = mixHex(colors.line, colors.muted, TONE.stone);
  const metal = mixHex(colors.line, colors.muted, TONE.metal);
  const burner = mixHex(colors.muted, colors.strong, TONE.burner);
  const grate = mixHex(colors.muted, colors.strong, TONE.grate);
  const water = mixHex(accent, colors.surface, TONE.water);
  const potWater = mixHex(accent, colors.surface, TONE.potWater);
  const partColors = layout.partCount > 1 ? rampColors(accent, layout.partCount, { faintest: TONE.partFaintest, deepest: TONE.partDeepest, theme }).reverse() : [];
  const basinColor = (key) => (key === "wall" ? stone : key === "rest" ? water : partColors[key]);
  const potColor = (key) => (key === "wall" ? metal : potWater);
  const flame = (item, index) => <g key={index}>
    <path d={item.outer} fill={accent} fillOpacity={0.9} />
    <path d={item.core} fill={mixHex(accent, colors.surface, TONE.flameCore)} />
  </g>;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    {layout.shadows.map((points, index) => <SolidShadow key={index} points={points} kind="contact" />)}
    <Vessel built={layout.basin} colorOf={basinColor} treatment={treatment} />
    <StyleSolid faces={layout.burner} color={burner} treatment={treatment} />
    {layout.backBars.map((faces, index) => <StyleSolid key={index} faces={faces} color={grate} treatment={treatment} />)}
    {layout.backFlames.map(flame)}
    <Vessel built={layout.pot} colorOf={potColor} treatment={treatment} />
    {layout.frontBars.map((faces, index) => <StyleSolid key={index} faces={faces} color={grate} treatment={treatment} />)}
    {layout.frontFlames.map(flame)}
    {layout.handles.map((faces, index) => <StyleSolid key={index} faces={faces} color={metal} treatment={treatment} />)}
    {layout.labels.map((label, index) => {
      const lineY = label.y + label.title.style.lineSpacing / 2;
      const [ax, ay] = label.anchor, reach = markerExtent("sm");
      const length = Math.hypot(ax - label.right, ay - lineY);
      return <g key={index}>
        <Connector x1={label.right + 6} y1={lineY} x2={roundCoordinate(ax - ((ax - label.right) * reach) / length)} y2={roundCoordinate(ay - ((ay - lineY) * reach) / length)} color={colors.muted} lineWidth={1} />
        <Marker x={ax} y={ay} size="sm" color={partColors[index]} />
        <TextLines textLines={label.title} x={label.x} y={label.y} textColor={colors.strong} />
        <TextLines textLines={label.value} x={label.x} y={label.y + label.title.height + LABEL.lineGap} textColor={colors.muted} />
      </g>;
    })}
    {layout.captions.map(({ block, x, y }, index) => {
      let top = y;
      return <g key={index}>
        {block.blocks.map((lines, line) => {
          const lineTop = top;
          top += lines.height + LABEL.lineGap;
          return <TextLines key={line} textLines={lines} x={x} y={lineTop} anchor="middle" textColor={line === 0 ? colors.strong : line === 1 ? colors.muted : accentShade(accent, theme)} />;
        })}
      </g>;
    })}
    <TextLines textLines={layout.note.lines} x={layout.note.x} y={layout.note.y} anchor="middle" textColor={colors.muted} />
  </g>;
}
