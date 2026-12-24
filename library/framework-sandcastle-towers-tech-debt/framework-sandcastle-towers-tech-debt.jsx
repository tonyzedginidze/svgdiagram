import React from "react";
import {
  englishLabels,
  Connector, Pill, SolidShadow, StyleShape, StyleSolid, TYPE_SCALE, TextLines, amountFormatter, contactShadow, cylinderFaces, diagonalFloorPoint, evenCeil, extrusionFaces,
  floorCirclePoint, isometricProjection, measurePill, mixHex, paletteColor, prismFaceFills, unionParts, SOLID_FACE_RADIUS, ringSectorFaces, ringSectorPaintOrder, roundCoordinate, scopedId, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The floor recedes unitX px across and unitY px down per grid unit; a tower rises unitZ px per unit of height.
const VIEW = Object.freeze({ unitX: 0.8, unitY: 0.4, unitZ: 1 });
// A bucket tower is radius units wide at the sand and tapers to topRadius under its crown; full px is its intact height
// (100%); its crown is crown px tall with merlons around the rim, each share of its slot, wall units thick; a tower
// standing less than a crown above its fan has none.
const TOWER = Object.freeze({ radius: 24, topRadius: 19, full: 190, crown: 14, merlons: 6, share: 0.56, wall: 7 });
// Broken crowns of towers below the threshold: stubs as [start, end] floor angles and their share of the crown height;
// every other broken tower turns them turn degrees, so neighbours do not collapse alike.
const RUBBLE = Object.freeze({ stubs: [[10, 52, 0.5], [70, 118, 1], [140, 196, 0.7], [214, 236, 0.25], [262, 318, 0.88]], turn: 36 });
// What a tower has lost lies around its base: the fan reaches spread units past the tower per whole tower lost and
// rises rise px, never more than cap of the standing height nor less than min px.
const FAN = Object.freeze({ spread: 30, rise: 34, cap: 0.55, min: 3, contact: 3 });
// The flagpole rises height px above the tower top; the flag is padded padX and padY around its text (at most text px
// wide), with gap px between name and percentage, and a swallowtail tail px long notched notch px deep.
const POLE = Object.freeze({ height: 44, width: 1.5 });
const FLAG = Object.freeze({ text: 104, padX: 8, padY: 5, gap: 1, tail: 12, notch: 7 });
// Towers stand at least gap px apart on the page wherever their parts share a height.
const ROW = Object.freeze({ gap: 16 });
// The beach reaches side units past the end towers and back units behind them; dry sand runs dry units in front of the
// widest fan to its bank; the sea runs sea units further, its last wave washing up to wave units onto the sea's
// surface every waveLength units, with foam along the wave's edge. The block is thickness px deep, the sea's surface
// lower px below the sand's.
const BEACH = Object.freeze({ side: 30, back: 40, dry: 30, sea: 62, wave: 7, waveLength: 46, thickness: 16, lower: 4 });
// The tide-mark pill stands gap px left of the first tower; the key sits gap px below the beach.
const TIDE = Object.freeze({ gap: 14, width: 1.5 });
const KEY = Object.freeze({ gap: 14 });
// Fixed sand and sea hues mixed toward the theme's surface by these shares; the fan's sand is deeper by slump.
const COLOR = Object.freeze({ sand: 0.52, slump: 0.18, water: 0.5, wash: 0.35, foam: 0.7, tide: 0.3 });

// The tower's radius at height z: tapering from the sand to its crown, upright above it.
const radiusAt = (tower, z) => TOWER.radius - (TOWER.radius - TOWER.topRadius) * Math.min(1, tower.crownBase > 0 ? z / tower.crownBase : 1);
const reach = (radius) => [Math.SQRT2 * radius * VIEW.unitX, Math.SQRT2 * radius * VIEW.unitY];
const circle = ([u, v], radius, count = 24) => Array.from({ length: count }, (_, index) => floorCirclePoint([u, v], radius, (index * 360) / count));

// The page boxes a tower occupies around its foot at [0, 0]: its fan, its full-height column and its flag.
function towerBoxes(tower) {
  const [fanX, fanY] = reach(tower.fan), [baseX, baseY] = reach(TOWER.radius), [, topY] = reach(TOWER.topRadius);
  const flagTop = -(tower.height + POLE.height);
  return [
    { left: -fanX, right: fanX, top: -(tower.mound + fanY), bottom: fanY },
    { left: -baseX, right: baseX, top: -(TOWER.full + topY), bottom: baseY },
    { left: -POLE.width, right: tower.flagWidth + FLAG.tail, top: flagTop, bottom: flagTop + tower.flagHeight },
  ];
}

// The page distance between neighbouring tower feet that keeps every pair of parts sharing a height gap px apart.
function rowPitch(towers) {
  const boxes = towers.map(towerBoxes);
  return Math.max(...boxes.slice(1).flatMap((right, index) => boxes[index].flatMap((a) => right
    .filter((b) => a.top < b.bottom && b.top < a.bottom)
    .map((b) => a.right - b.left + ROW.gap))));
}

function crownSectors(crown) {
  if (crown.kind === "merlons") {
    const slot = 360 / TOWER.merlons;
    return Array.from({ length: TOWER.merlons }, (_, index) => ({ startAngle: index * slot + slot / 4, endAngle: index * slot + slot / 4 + slot * TOWER.share, share: 1 }));
  }
  const turn = crown.variant * RUBBLE.turn;
  return RUBBLE.stubs.map(([start, end, share]) => ({ startAngle: start + turn, endAngle: end + turn, share }));
}

// One crown drawn once around a foot at the page origin, so every tower that wears it instances the same faces.
function crownFaces(crown) {
  const project = isometricProjection({ x: 0, y: 0, ...VIEW });
  return ringSectorPaintOrder(crownSectors(crown))
    .map((sector) => ringSectorFaces(project, [0, 0, 0], TOWER.topRadius - TOWER.wall, TOWER.topRadius, sector.startAngle, sector.endAngle, TOWER.crown * sector.share))
    .filter(Boolean);
}

// The fan of fallen sand as a shallow cone: its whole slope, lit like a top, seen around the tower, and its front
// flank shaded like a round side. Its top is the tower's foot, so the tower covers it.
function moundFaces(project, center, tower) {
  const { top, sides } = cylinderFaces(project, [...center, 0], tower.fan, tower.mound, radiusAt(tower, tower.mound));
  const base = circle(center, tower.fan, 48).map(([u, v]) => project([u, v, 0]));
  return { slope: unionParts([base, top])[0][0], flank: sides[0].points };
}

function towerGeometry(project, tower, along, tide) {
  const center = diagonalFloorPoint([along, 0]), [u, v] = center;
  const { crownBase } = tower, poleBase = Math.max(crownBase, tower.mound);
  const silhouette = (z, side) => {
    const [x, y] = project([u, v, z]);
    return [roundCoordinate(x + side * reach(radiusAt(tower, z))[0]), y];
  };
  const [poleX, poleTop] = project([u, v, tower.height + POLE.height]);
  const flagRight = poleX + tower.flagWidth + FLAG.tail;
  return {
    index: tower.index,
    shadow: contactShadow(project, circle(center, tower.fan), 0, FAN.contact),
    mound: tower.mound > 0 ? moundFaces(project, center, tower) : null,
    core: crownBase - tower.mound > 0.5 ? cylinderFaces(project, [u, v, tower.mound], radiusAt(tower, tower.mound), crownBase - tower.mound, TOWER.topRadius) : null,
    crown: tower.crown && { key: tower.crown.key, at: project([u, v, crownBase]) },
    tideArc: tide > tower.mound + 1 && tide < crownBase
      ? Array.from({ length: 25 }, (_, index) => project([...floorCirclePoint(center, radiusAt(tower, tide), 90 + index * 7.5), tide]))
      : null,
    ghost: tower.height < TOWER.full ? {
      sides: [-1, 1].map((side) => [silhouette(tower.height, side), silhouette(TOWER.full, side)]),
      top: circle(center, TOWER.topRadius).map(([pu, pv]) => project([pu, pv, TOWER.full])),
    } : null,
    pole: { x: poleX, from: project([u, v, poleBase])[1], to: poleTop },
    flag: {
      points: [[poleX, poleTop], [flagRight, poleTop], [flagRight - FLAG.notch, poleTop + tower.flagHeight / 2], [flagRight, poleTop + tower.flagHeight], [poleX, poleTop + tower.flagHeight]],
      x: poleX + FLAG.padX, y: poleTop + FLAG.padY,
    },
  };
}

// The beach as [along, depth] outlines: dry sand back to its bank, the sea in front of it, and the wash of the last
// wave over the sea's surface, its edge waving.
function beachOutlines({ left, right, back, shore, front }) {
  const step = BEACH.waveLength / 6, count = Math.ceil((right - left) / step);
  const wave = Array.from({ length: count + 1 }, (_, index) => {
    const along = Math.min(right, left + index * step);
    return [along, shore + (BEACH.wave * (1 + Math.sin((2 * Math.PI * (along - left)) / BEACH.waveLength))) / 2];
  });
  return {
    sand: [[left, back], [right, back], [right, shore], [left, shore]],
    sea: [[left, shore], [right, shore], [right, front], [left, front]],
    wash: [[left, shore], [right, shore], ...[...wave].reverse()],
    foam: wave,
  };
}

function scene(project, plan) {
  const { towers, pitch, tide, pill } = plan;
  const towerAt = (index) => index * pitch;
  const outlines = beachOutlines(plan.beach);
  const floor = (ring) => ring.map(diagonalFloorPoint);
  const [, ground] = project([0, 0, 0]);
  const tideY = ground - tide * VIEW.unitZ;
  const [firstX] = project([...diagonalFloorPoint([0, 0]), 0]);
  const pillX = roundCoordinate(firstX - plan.pillReach - TIDE.gap - pill.width);
  const [beachRight] = project([...diagonalFloorPoint([plan.beach.right, 0]), 0]);
  return {
    sand: extrusionFaces(project, [floor(outlines.sand)], -BEACH.thickness, BEACH.thickness),
    sea: extrusionFaces(project, [floor(outlines.sea)], -BEACH.thickness, BEACH.thickness - BEACH.lower),
    wash: floor(outlines.wash).map(([u, v]) => project([u, v, -BEACH.lower])),
    foam: floor(outlines.foam).map(([u, v]) => project([u, v, -BEACH.lower])),
    tide: { x1: pillX + pill.width, x2: beachRight, y: roundCoordinate(tideY) },
    pill: { x: pillX, y: roundCoordinate(tideY - pill.height / 2) },
    towers: towers.map((tower, index) => towerGeometry(project, tower, towerAt(index) / VIEW.unitX, tide)),
  };
}

function sceneExtent(geometry, plan) {
  const points = [
    ...geometry.sand.top, ...geometry.sand.sides.flatMap((side) => side.points), ...geometry.sea.top, ...geometry.sea.sides.flatMap((side) => side.points),
    ...geometry.towers.flatMap((tower) => [...(tower.mound?.slope ?? []), ...(tower.ghost?.top ?? []), ...tower.flag.points, ...tower.shadow]),
    [geometry.pill.x, geometry.pill.y], [geometry.pill.x + plan.pill.width, geometry.pill.y + plan.pill.height],
  ];
  return { minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)) };
}

export function layoutSandcastle({ valueLabel, referenceLine, components }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const format = amountFormatter([...components.map((component) => component.standingPercent), referenceLine.value], { suffix: "%" }, localize.language);
  let broken = 0;
  const towers = components.map((component, index) => {
    const share = component.standingPercent / 100, lost = 1 - share, height = share * TOWER.full;
    const collapsed = component.standingPercent < referenceLine.value;
    const mound = lost > 0 ? Math.max(FAN.min, Math.min(lost * FAN.rise, height * FAN.cap)) : 0;
    const crown = height - mound >= TOWER.crown ? { kind: collapsed ? "rubble" : "merlons", variant: collapsed ? broken++ % 2 : 0 } : null;
    if (crown) crown.key = scopedId("sandcastle-crown", [crown.kind, crown.variant]);
    const title = wrapLines(component.label, { style: style.title, maxWidth: FLAG.text, wordCap: Infinity, measureText });
    const detail = wrapLines(format(component.standingPercent), { style: TYPE_SCALE.smallStrong, maxWidth: FLAG.text, wordCap: Infinity, measureText });
    return {
      index, height, mound, crown, crownBase: height - (crown ? TOWER.crown : 0),
      fan: TOWER.radius + lost * FAN.spread,
      title, detail,
      flagWidth: Math.ceil(Math.max(title.width, detail.width)) + FLAG.padX * 2,
      flagHeight: title.height + FLAG.gap + detail.height + FLAG.padY * 2,
    };
  });
  const pitch = rowPitch(towers);
  const tide = (referenceLine.value / 100) * TOWER.full;
  const pill = measurePill(`${referenceLine.label} ${format(referenceLine.value)}`, { measureText });
  const pillReach = Math.max(...towerBoxes(towers[0]).filter((box) => box.top < -tide + pill.height / 2 && -tide - pill.height / 2 < box.bottom).map((box) => -box.left), 0);
  const widestFan = Math.SQRT2 * Math.max(...towers.map((tower) => tower.fan));
  const lastAlong = ((towers.length - 1) * pitch) / VIEW.unitX;
  const pillAlong = -(pillReach + TIDE.gap + pill.width) / VIEW.unitX;
  const beach = {
    left: Math.min(-Math.SQRT2 * towers[0].fan - BEACH.side, pillAlong), right: lastAlong + Math.SQRT2 * towers.at(-1).fan + BEACH.side,
    back: -(widestFan + BEACH.back), shore: widestFan + BEACH.dry, front: widestFan + BEACH.dry + BEACH.sea,
  };
  const plan = { towers, pitch, tide, pill, pillReach, beach };
  const draft = sceneExtent(scene(isometricProjection({ x: 0, y: 0, ...VIEW }), plan), plan);
  const geometry = scene(isometricProjection({ x: padding - draft.minX, y: padding - draft.minY, ...VIEW }), plan);
  const extent = sceneExtent(geometry, plan);
  const key = wrapLines(
    localize("Height: {0} (dashed = 100%) · Sand fan: what has eroded · Below {1}: broken crown · Order as listed", [valueLabel, referenceLine.label]),
    { style: TYPE_SCALE.small, maxWidth: extent.maxX - extent.minX, measureText },
  );
  return {
    width: evenCeil(extent.maxX + padding),
    height: evenCeil(extent.maxY + KEY.gap + key.height + padding),
    geometry, towers, pill,
    crowns: [...new Map(towers.filter((tower) => tower.crown).map((tower) => [tower.crown.key, tower.crown])).values()].map((crown) => ({ key: crown.key, faces: crownFaces(crown) })),
    key: { text: key, x: roundCoordinate((extent.minX + extent.maxX) / 2), y: roundCoordinate(extent.maxY + KEY.gap) },
  };
}

const points = (list) => list.map(([x, y]) => `${x},${y}`).join(" ");

function FlagText({ tower, flag }) {
  const { colors } = useTheme();
  return <g>
    <TextLines textLines={tower.title} x={flag.x} y={flag.y} textColor={colors.strong} />
    <TextLines textLines={tower.detail} x={flag.x} y={flag.y + tower.title.height + FLAG.gap} textColor={colors.strong} />
  </g>;
}

export function SandcastleBody({ layout, options }) {
  const theme = useTheme(), { geometry } = layout, { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const sand = mixHex(paletteColor("amber"), colors.surface, COLOR.sand), slump = mixHex(sand, paletteColor("amber"), COLOR.slump);
  const slumpFaces = prismFaceFills(slump, theme);
  const water = mixHex(paletteColor("cyan"), colors.surface, COLOR.water), foam = mixHex(water, colors.surface, COLOR.foam);
  const wash = mixHex(water, colors.surface, COLOR.wash);
  const tide = mixHex(paletteColor("cyan"), colors.strong, COLOR.tide);
  const flat = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <defs>
      {layout.crowns.map((crown) => <g key={crown.key} id={crown.key}>
        {crown.faces.map((faces, index) => <StyleSolid key={index} faces={faces} color={sand} treatment={flat} />)}
      </g>)}
    </defs>
    <StyleSolid faces={geometry.sand} color={sand} treatment={flat} />
    <StyleSolid faces={geometry.sea} color={water} treatment={flat} />
    <polygon points={points(geometry.wash)} fill={wash} />
    <polyline points={points(geometry.foam)} fill="none" stroke={foam} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    <Connector x1={geometry.tide.x1} y1={geometry.tide.y} x2={geometry.tide.x2} y2={geometry.tide.y} color={tide} lineWidth={TIDE.width} dash="dashed" />
    {geometry.towers.map((tower) => <g key={tower.index}>
      <SolidShadow points={tower.shadow} kind="contact" />
      {tower.mound && <g>
        <StyleShape points={tower.mound.slope} color={slumpFaces.top} treatment={flat} radius={SOLID_FACE_RADIUS} />
        <StyleShape points={tower.mound.flank} color={slumpFaces.left} treatment={flat} radius={SOLID_FACE_RADIUS} light="round" />
      </g>}
      {tower.core && <StyleSolid faces={tower.core} color={sand} treatment={flat} />}
      {tower.crown && <use href={`#${tower.crown.key}`} transform={`translate(${tower.crown.at[0]} ${tower.crown.at[1]})`} />}
      {tower.tideArc && <polyline points={points(tower.tideArc)} fill="none" stroke={tide} strokeWidth={TIDE.width} strokeDasharray="6 4" />}
      {tower.ghost && <g fill="none" stroke={colors.muted} strokeWidth={1} strokeDasharray="3 3">
        {tower.ghost.sides.map(([from, to], index) => <line key={index} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} />)}
        <polygon points={points(tower.ghost.top)} />
      </g>}
      <Connector x1={tower.pole.x} y1={tower.pole.from} x2={tower.pole.x} y2={tower.pole.to} color={colors.strong} lineWidth={POLE.width} />
      <StyleShape points={tower.flag.points} color={accent} treatment={flat} radius={2}>
        <FlagText tower={layout.towers[tower.index]} flag={tower.flag} />
      </StyleShape>
    </g>)}
    <Pill pill={layout.pill} x={geometry.pill.x} y={geometry.pill.y} color={paletteColor("cyan")} />
    <TextLines textLines={layout.key.text} x={layout.key.x} y={layout.key.y} anchor="middle" textColor={colors.muted} />
  </g>;
}
