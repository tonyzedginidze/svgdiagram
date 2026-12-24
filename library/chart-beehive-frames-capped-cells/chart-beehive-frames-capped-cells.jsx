import React from "react";
import {
  englishLabels,
  SolidShadow, StyleSolid, TYPE_SCALE, TextLines, boxFaces, castShadow, contactShadow, evenCeil, measureLines, mixHex, paletteColor, prismFaceFills,
  roundCoordinate, scopedId, styleGeometry, styleText, sumAmounts, textOn, uprightFaceTransform, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// The view: page px per grid unit (one cell across), turned azimuth degrees so the frames face the reader with their
// right ends in view, seen from elevation degrees above the floor.
const VIEW = Object.freeze({ scale: 12, azimuth: 12, elevation: 22 });
// The comb: cells per row and rows (100 cells, one per percentage point), its margin inside the frame, the drawn share
// of each hexagon (the rest is wax wall), and the inner hexagon's share and drop that give a cell its depth or cap.
const COMB = Object.freeze({ columns: 20, rows: 5, margin: 0.15, cell: 0.86, inner: 0.58, drop: 0.08 });
// A frame in grid units: end bar width, bottom and top bar heights, thickness, how far the comb sits back from the
// bars, the lift of the lowest frame over the rim, and the page gap between stacked frames.
const FRAME = Object.freeze({ end: 0.6, bottom: 0.5, top: 1.8, thickness: 0.9, recess: 0.2, lift: 0.3, gap: 8 });
// The hive box: wall thickness, clearance from the frames, slot pitch between frames, room in front of the first and
// behind the last slot, floor thickness, and the least height in grid units.
const BOX = Object.freeze({ wall: 0.8, clearance: 0.2, pitch: 1.4, inset: 0.3, floor: 0.4, minHeight: 4 });
// Text in px: padding on the top bars and box front, the gap between a frame's name and its percentage, and between
// the average and its note.
const TEXT = Object.freeze({ pad: 8, gap: 10, lineGap: 2 });
// The key under the box: its gap below the box, swatch size, and the gaps after a swatch and between entries.
const KEY = Object.freeze({ gap: 18, swatch: 13, swatchGap: 6, entryGap: 18 });
// Colors as mixes of fixed amber: wood (toward slate, then the surface), wax walls, empty cells shaded toward the
// theme's dark role, honey and its lit cap.
const COLOR = Object.freeze({ woodSlate: 0.3, woodSurface: 0.32, wax: 0.8, cavity: 0.16, floor: 0.05, honey: 0.06, cap: 0.3 });
const SHADOW = Object.freeze({ contact: 0.15 });

const radians = (degrees) => (degrees * Math.PI) / 180;
const turn = [Math.cos(radians(VIEW.azimuth)), Math.sin(radians(VIEW.azimuth))];
const tilt = [Math.sin(radians(VIEW.elevation)), Math.cos(radians(VIEW.elevation))];
const project = ([u, v, z]) => [
  roundCoordinate(VIEW.scale * (u * turn[0] - v * turn[1])),
  roundCoordinate(VIEW.scale * ((u * turn[1] + v * turn[0]) * tilt[0] - z * tilt[1])),
];
// Page px per grid unit along a face's width (u) and height (z).
const ACROSS = VIEW.scale * turn[0], UP = VIEW.scale * tilt[1];
const RADIUS = 1 / Math.sqrt(3), ROW = 1.5 * RADIUS;
const PATTERN = Object.freeze({ width: COMB.columns + 0.5, height: (COMB.rows - 1) * ROW + 2 * RADIUS });
const COMB_SIZE = Object.freeze({ width: PATTERN.width + 2 * COMB.margin, height: PATTERN.height + 2 * COMB.margin });
const FRAME_HEIGHT = FRAME.bottom + COMB_SIZE.height + FRAME.top;
const LUG = BOX.clearance + BOX.wall;
const BASE_WIDTH = COMB_SIZE.width + 2 * (FRAME.end + LUG);

const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});
const box = (from, size) => boxFaces(project, from, size);
const facePoints = (faces) => Object.values(faces).flat();

// A pointy-topped hexagon in face-local px, share of a full cell, its center dropped by drop grid units.
const hexagon = (share, drop = 0) => [[0, -1], [0.5, -0.5], [0.5, 0.5], [0, 1], [-0.5, 0.5], [-0.5, -0.5]].map(([x, y]) => [
  roundCoordinate(x * share * ACROSS), roundCoordinate((y * RADIUS * share + drop) * UP),
]);

// The comb's cells in face-local px from its top-left, row by row from the top, the first load cells capped.
function combCells(load) {
  return Array.from({ length: COMB.columns * COMB.rows }, (_, index) => {
    const row = Math.floor(index / COMB.columns), column = index % COMB.columns;
    return { capped: index < load, at: [roundCoordinate((column + (row % 2 ? 1 : 0.5)) * ACROSS), roundCoordinate((RADIUS + row * ROW) * UP)] };
  });
}

function averageText(loads, localize) {
  const sum = sumAmounts(loads), exact = sum % loads.length === 0;
  return { value: exact ? localize.decimal(`${sum / loads.length}%`) : localize.decimal(`${(Math.round((sum / loads.length) * 10) / 10).toFixed(1)}%`), note: localize(exact ? "Unweighted mean of {0} frames" : "Unweighted mean of {0} frames, rounded", [loads.length]) };
}

export function layoutBeehiveFrames({ frames, averageLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const headline = styleText(options).title;
  const average = averageText(frames.map((frame) => frame.loadPercent), localize);
  const title = `${averageLabel} ${average.value}`;
  const frameLabels = frames.map(({ label, loadPercent }) => ({
    label: measureLines([label], { style: TYPE_SCALE.bodyStrong, measureText }),
    percent: measureLines([localize.decimal(`${loadPercent}%`)], { style: TYPE_SCALE.bodyStrong, measureText }),
  }));
  const titleWidth = wordFitWidth(title, headline, { maxWidth: BASE_WIDTH * ACROSS - 2 * TEXT.pad, wordCap: Infinity, measureText });
  const requiredWidth = Math.max(titleWidth, ...frameLabels.map(({ label, percent }) => label.width + TEXT.gap + percent.width)) + 2 * TEXT.pad;
  const boxWidth = Math.max(BASE_WIDTH, requiredWidth / ACROSS);
  const endWidth = (boxWidth - 2 * LUG - COMB_SIZE.width) / 2;
  const faceWidth = boxWidth * ACROSS;
  const front = {
    title: wrapLines(title, { style: headline, maxWidth: faceWidth - 2 * TEXT.pad, wordCap: Infinity, measureText }),
    note: measureLines([average.note], { style: TYPE_SCALE.small, measureText }),
  };
  const frontHeight = front.title.height + TEXT.lineGap + front.note.height;
  const boxHeight = Math.max(BOX.minHeight, (frontHeight + 2 * TEXT.pad) / UP);
  front.top = roundCoordinate((boxHeight * UP - frontHeight) / 2);
  const depth = 2 * (BOX.wall + BOX.inset) + (frames.length - 1) * BOX.pitch + FRAME.thickness;
  const rise = FRAME_HEIGHT + (tilt[0] / tilt[1]) * turn[0] * (FRAME.thickness - BOX.pitch) + FRAME.gap / UP;
  const barHeight = FRAME.top * UP;
  const placed = frames.map((frame, index) => {
    const back = frames.length - 1 - index;
    const v = depth - BOX.wall - BOX.inset - FRAME.thickness - back * BOX.pitch, z = boxHeight + FRAME.lift + back * rise;
    const { percent, label } = frameLabels[index];
    const combLeft = LUG + endWidth, combFront = v + FRAME.thickness - FRAME.recess, topBar = z + FRAME_HEIGHT - FRAME.top;
    return {
      comb: box([combLeft, v + FRAME.recess, z + FRAME.bottom], [COMB_SIZE.width, FRAME.thickness - 2 * FRAME.recess, COMB_SIZE.height]),
      leftBar: box([LUG, v, z], [endWidth, FRAME.thickness, FRAME_HEIGHT - FRAME.top]),
      rightBar: box([combLeft + COMB_SIZE.width, v, z], [endWidth, FRAME.thickness, FRAME_HEIGHT - FRAME.top]),
      bottomBar: box([combLeft, v, z], [COMB_SIZE.width, FRAME.thickness, FRAME.bottom]),
      topBar: box([0, v, topBar], [boxWidth, FRAME.thickness, FRAME.top]),
      cellsAt: uprightFaceTransform(project, [combLeft + COMB.margin, combFront, topBar - COMB.margin], [1, 0]),
      cells: combCells(frame.loadPercent),
      barAt: uprightFaceTransform(project, [0, v + FRAME.thickness, z + FRAME_HEIGHT], [1, 0]),
      label: { lines: label, x: TEXT.pad, y: roundCoordinate((barHeight - label.height) / 2) },
      percent: { lines: percent, x: roundCoordinate(faceWidth - TEXT.pad), y: roundCoordinate((barHeight - percent.height) / 2) },
    };
  }).reverse();
  const inside = depth - 2 * BOX.wall;
  const hive = {
    back: box([0, 0, 0], [boxWidth, BOX.wall, boxHeight]),
    left: box([0, BOX.wall, 0], [BOX.wall, inside, boxHeight]),
    floor: box([BOX.wall, BOX.wall, 0], [boxWidth - 2 * BOX.wall, inside, BOX.floor]),
    right: box([boxWidth - BOX.wall, BOX.wall, 0], [BOX.wall, inside, boxHeight]),
    front: box([0, depth - BOX.wall, 0], [boxWidth, BOX.wall, boxHeight]),
  };
  const footprint = [[0, 0], [boxWidth, 0], [boxWidth, depth], [0, depth]];
  const shadows = { cast: castShadow(project, footprint, 0, boxHeight), contact: contactShadow(project, footprint, 0, SHADOW.contact) };
  front.at = uprightFaceTransform(project, [0, depth, boxHeight], [1, 0]);
  front.x = roundCoordinate(faceWidth / 2);
  const solidPoints = [
    ...Object.values(hive).flatMap(facePoints), ...shadows.cast, ...shadows.contact,
    ...placed.flatMap((frame) => ["comb", "leftBar", "rightBar", "bottomBar", "topBar"].flatMap((part) => facePoints(frame[part]))),
  ];
  const solids = extentOf(solidPoints);
  const entries = [localize("In use"), localize("Free"), localize("1 cell = 1% of capacity")].map((text) => measureLines([text], { style: TYPE_SCALE.small, measureText }));
  const entryWidths = entries.map((lines, index) => (index < 2 ? KEY.swatch + KEY.swatchGap : 0) + lines.width);
  const keyWidth = entryWidths.reduce((sum, width) => sum + width, 0) + KEY.entryGap * (entries.length - 1);
  const keyY = Math.ceil(solids.maxY + KEY.gap);
  let cursor = Math.round((solids.minX + solids.maxX) / 2 - keyWidth / 2);
  const key = entries.map((lines, index) => {
    const swatch = index < 2 ? [cursor + KEY.swatch / 2, roundCoordinate(keyY + TYPE_SCALE.small.lineSpacing / 2)] : null;
    const entry = { lines, swatch, capped: index === 0, x: Math.ceil(cursor + (swatch ? KEY.swatch + KEY.swatchGap : 0)), y: keyY };
    cursor += entryWidths[index] + KEY.entryGap;
    return entry;
  });
  const bounds = extentOf([...solidPoints, [key[0].x - KEY.swatch - KEY.swatchGap, keyY], [cursor - KEY.entryGap, keyY + TYPE_SCALE.small.lineSpacing]]);
  const shift = [Math.ceil(padding - bounds.minX), Math.ceil(padding - bounds.minY)];
  return { width: evenCeil(bounds.maxX + shift[0] + padding), height: evenCeil(bounds.maxY + shift[1] + padding), shift, hive, shadows, frames: placed, front, key };
}

const pointsOf = (points) => points.map((point) => point.join(",")).join(" ");

function cellTones(theme) {
  const { colors } = theme, amber = paletteColor("amber");
  const dark = theme.mode === "dark" ? colors.surface : colors.strong, light = theme.mode === "dark" ? colors.strong : colors.surface;
  const wax = mixHex(amber, colors.surface, COLOR.wax), honey = mixHex(amber, dark, COLOR.honey);
  return {
    wood: mixHex(mixHex(amber, paletteColor("slate"), COLOR.woodSlate), colors.surface, COLOR.woodSurface),
    wax,
    cavity: mixHex(wax, dark, COLOR.cavity),
    base: mixHex(wax, dark, COLOR.floor),
    honey,
    cap: mixHex(honey, light, COLOR.cap),
  };
}

function CellShape({ capped, tones, scale = 1 }) {
  const scaled = (points) => pointsOf(points.map(([x, y]) => [roundCoordinate(x * scale), roundCoordinate(y * scale)]));
  return capped
    ? <g><polygon points={scaled(hexagon(COMB.cell))} fill={tones.honey} /><polygon points={scaled(hexagon(COMB.inner, -COMB.drop))} fill={tones.cap} /></g>
    : <g><polygon points={scaled(hexagon(COMB.cell))} fill={tones.cavity} /><polygon points={scaled(hexagon(COMB.inner, COMB.drop))} fill={tones.base} /></g>;
}

function Frame({ frame, tones, ids, paint, ink }) {
  return <g>
    <StyleSolid faces={frame.comb} color={tones.wax} treatment={paint} />
    <g transform={frame.cellsAt}>
      {frame.cells.map((cell, index) => <use key={index} href={`#${cell.capped ? ids.capped : ids.empty}`} x={cell.at[0]} y={cell.at[1]} />)}
    </g>
    <StyleSolid faces={frame.leftBar} color={tones.wood} treatment={paint} />
    <StyleSolid faces={frame.bottomBar} color={tones.wood} treatment={paint} />
    <StyleSolid faces={frame.rightBar} color={tones.wood} treatment={paint} />
    <StyleSolid faces={frame.topBar} color={tones.wood} treatment={paint} />
    <g transform={frame.barAt}>
      <TextLines textLines={frame.label.lines} x={frame.label.x} y={frame.label.y} textColor={ink} />
      <TextLines textLines={frame.percent.lines} x={frame.percent.x} y={frame.percent.y} anchor="end" textColor={ink} />
    </g>
  </g>;
}

export function BeehiveFramesBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme, tones = cellTones(theme);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const ink = textOn(prismFaceFills(tones.wood, theme).left);
  const ids = {
    capped: scopedId("beehive-cell-capped", [tones.honey, tones.cap, ACROSS, UP]),
    empty: scopedId("beehive-cell-empty", [tones.cavity, tones.base, ACROSS, UP]),
  };
  const { hive, front } = layout;
  return <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
    <defs>
      <g id={ids.capped}><CellShape capped tones={tones} /></g>
      <g id={ids.empty}><CellShape capped={false} tones={tones} /></g>
    </defs>
    <SolidShadow points={layout.shadows.cast} kind="cast" />
    <SolidShadow points={layout.shadows.contact} kind="contact" />
    {["back", "left", "floor"].map((part) => <StyleSolid key={part} faces={hive[part]} color={tones.wood} treatment={paint} />)}
    {layout.frames.map((frame, index) => <Frame key={index} frame={frame} tones={tones} ids={ids} paint={paint} ink={ink} />)}
    <StyleSolid faces={hive.right} color={tones.wood} treatment={paint} />
    <StyleSolid faces={hive.front} color={tones.wood} treatment={paint} />
    <g transform={front.at}>
      <TextLines textLines={front.title} x={front.x} y={front.top} anchor="middle" textColor={ink} />
      <TextLines textLines={front.note} x={front.x} y={front.top + front.title.height + TEXT.lineGap} anchor="middle" textColor={ink} />
    </g>
    {layout.key.map((entry, index) => <g key={index}>
      {entry.swatch && <g transform={`translate(${entry.swatch[0]} ${entry.swatch[1]})`}><CellShape capped={entry.capped} tones={tones} scale={KEY.swatch / (COMB.cell * ACROSS)} /></g>}
      <TextLines textLines={entry.lines} x={entry.x} y={entry.y} textColor={index < 2 ? colors.strong : colors.muted} />
    </g>)}
  </g>;
}
