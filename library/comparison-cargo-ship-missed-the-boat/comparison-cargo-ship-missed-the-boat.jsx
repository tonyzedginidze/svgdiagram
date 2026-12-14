import React from "react";
import {
  StyleSolid, TYPE_SCALE, TextLines, boxFaces, evenCeil, extrusionFaces, isometricPaintOrder, mixHex, paletteColor, roundCoordinate, seriesColors, styleGeometry,
  styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The view: page px per grid unit, turned azimuth degrees from the ship's length, seen from elevation degrees above.
const VIEW = Object.freeze({ scale: 24, azimuth: 32, elevation: 28 });
// A container in grid units (length, width, height), the pitch of the deck's bays and rows, rows across the deck and
// the fewest bays a ship has.
const BOX = Object.freeze({ size: [1.6, 0.98, 0.88], bay: 1.75, row: 1.08, rows: 3, minBays: 2 });
// The ship: hull freeboard, deck margins, stern house length and height, its window band and funnel, and the bow.
const SHIP = Object.freeze({ freeboard: 1.3, margin: 0.3, stern: 2.6, house: [0.3, 2.2], houseInset: 0.55, houseTop: 4, windows: [3.25, 3.65], funnel: [0.7, 0.9, 1], bow: 2.2, tail: 0.4 });
// The quay: gap of water to the stern, its height and margins around the containers left on it, the bollard and the
// cast-off mooring line's reach into the water.
const QUAY = Object.freeze({ gap: 2.4, top: 1, base: -0.3, margin: 0.8, spread: 1.6, bollard: [0.18, 0.4], rope: 1.4, ropeSag: 0.6 });
// Water around the scene and the wake rings behind the stern.
const WATER = Object.freeze({ reach: 2.6, wakes: 3, wakeStep: 0.55, steps: 12 });
// Colors: hull slate shaded toward the ink, house and quay slate pale, water cyan pale; corrugation shaded toward the ink.
const COLOR = Object.freeze({ hull: 0.25, house: 0.85, quay: 0.62, water: 0.68, corrugation: 0.35, windows: 0.55 });
// Text: caption gaps above the scene, key gaps and columns.
const LABEL = Object.freeze({ width: 160, wordCap: 300, captionGap: 16, lineGap: 2, keyGap: 26, rowGap: 6, columnGap: 22, swatch: 12, swatchGap: 8 });

const radians = (degrees) => (degrees * Math.PI) / 180;
const turn = [Math.cos(radians(VIEW.azimuth)), Math.sin(radians(VIEW.azimuth))];
const tilt = [Math.sin(radians(VIEW.elevation)), Math.cos(radians(VIEW.elevation))];
const project = ([u, v, z]) => [
  roundCoordinate(VIEW.scale * (u * turn[0] - v * turn[1])),
  roundCoordinate(VIEW.scale * ((u * turn[1] + v * turn[0]) * tilt[0] - z * tilt[1])),
];
const faceAt = (corners) => corners.map(project);
const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});
const pointsOf = (points) => points.map((point) => point.join(",")).join(" ");
const facesOf = (faces) => [...(faces.top ?? []), ...(faces.left ?? []), ...(faces.right ?? []), ...(faces.sides ?? []).flatMap((side) => side.points)];

// A container at [u, v, z] in its group's color index: its faces and the corrugation and door lines on its sides.
function container([u, v, z], group) {
  const [length, width, height] = BOX.size, front = v + width, end = u + length;
  const ribs = [0.15, 0.3, 0.45, 0.6, 0.75, 0.9].map((share) => faceAt([[u + length * share, front, z + 0.08], [u + length * share, front, z + height - 0.08]]));
  const door = [faceAt([[end, v + width / 2, z + 0.06], [end, v + width / 2, z + height - 0.06]]), ...[0.3, 0.7].map((share) => faceAt([[end, v + width * share, z + 0.1], [end, v + width * share, z + height - 0.1]]))];
  return { at: [u, v, z], size: BOX.size, group, faces: boxFaces(project, [u, v, z], BOX.size), lines: [...ribs, ...door] };
}

// Container slots filled tier by tier from the first bay: bays along u from start, rows across v from side.
function stackSlots(count, bays, start, side, base, direction) {
  return Array.from({ length: count }, (_, index) => {
    const perTier = bays * BOX.rows, tier = Math.floor(index / perTier), within = index % perTier;
    const bay = Math.floor(within / BOX.rows), row = within % BOX.rows;
    return [start + direction * bay * BOX.bay - (direction < 0 ? BOX.size[0] : 0), side + row * BOX.row, base + tier * BOX.size[2]];
  });
}

export function layoutCargoShip({ groups, shippedLabel, missedLabel }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const wrap = (text, textStyle, maxWidth = LABEL.width) => wrapLines(text, { style: textStyle, maxWidth, wordCap: LABEL.wordCap, measureText });
  const colorsOf = (key) => groups.flatMap((group, index) => Array(group[key]).fill(index));
  const shipped = colorsOf("shipped"), missed = colorsOf("missed");
  const bays = Math.max(BOX.minBays, Math.ceil(shipped.length / (BOX.rows * 2)));
  const beam = BOX.rows * BOX.row + SHIP.margin * 2, body = SHIP.stern + bays * BOX.bay + SHIP.tail;
  const hull = [[0, 0], [body, 0], [body + SHIP.bow, beam / 2], [body, beam], [0, beam]];
  const deck = SHIP.freeboard;
  const cargo = stackSlots(shipped.length, bays, SHIP.stern, SHIP.margin, deck, 1).map((at, index) => container(at, shipped[index]));
  const house = { at: [SHIP.house[0], SHIP.houseInset, deck], size: [SHIP.house[1] - SHIP.house[0], beam - SHIP.houseInset * 2, SHIP.houseTop - deck] };
  const funnel = { at: [SHIP.house[0] + 0.3, beam / 2 - SHIP.funnel[1] / 2, SHIP.houseTop], size: SHIP.funnel };
  const onDeck = isometricPaintOrder([...cargo, { ...house, kind: "house" }, { ...funnel, kind: "funnel" }]);
  const windows = [
    faceAt([[SHIP.house[1], SHIP.houseInset + 0.25, SHIP.windows[0]], [SHIP.house[1], beam - SHIP.houseInset - 0.25, SHIP.windows[0]], [SHIP.house[1], beam - SHIP.houseInset - 0.25, SHIP.windows[1]], [SHIP.house[1], SHIP.houseInset + 0.25, SHIP.windows[1]]]),
    faceAt([[SHIP.house[0] + 0.2, beam - SHIP.houseInset, SHIP.windows[0]], [SHIP.house[1] - 0.2, beam - SHIP.houseInset, SHIP.windows[0]], [SHIP.house[1] - 0.2, beam - SHIP.houseInset, SHIP.windows[1]], [SHIP.house[0] + 0.2, beam - SHIP.houseInset, SHIP.windows[1]]]),
  ];

  const quayBays = Math.ceil(missed.length / BOX.rows), quayRight = -QUAY.gap;
  const quayLeft = quayRight - QUAY.margin * 2 - quayBays * BOX.bay;
  const quay = boxFaces(project, [quayLeft, -QUAY.spread, QUAY.base], [quayRight - quayLeft, beam + QUAY.spread * 2, QUAY.top - QUAY.base]);
  const left = isometricPaintOrder(stackSlots(missed.length, quayBays, quayRight - QUAY.margin, SHIP.margin, QUAY.top, -1).map((at, index) => container(at, missed[index])));
  const bollardAt = [quayRight - 0.4, beam + QUAY.spread / 2];
  const octagon = Array.from({ length: 8 }, (_, index) => [bollardAt[0] + QUAY.bollard[0] * Math.cos(((index + 0.5) * Math.PI) / 4), bollardAt[1] + QUAY.bollard[0] * Math.sin(((index + 0.5) * Math.PI) / 4)]);
  const bollard = extrusionFaces(project, [octagon], QUAY.top, QUAY.bollard[1]);
  const rope = Array.from({ length: WATER.steps + 1 }, (_, step) => {
    const t = step / WATER.steps;
    return project([bollardAt[0] + t * QUAY.rope, bollardAt[1], QUAY.top + QUAY.bollard[1] * 0.8 * (1 - t) - QUAY.ropeSag * Math.sin(Math.PI * t * 0.5) * t]);
  });
  const water = faceAt([[quayLeft - WATER.reach, -QUAY.spread - WATER.reach, 0], [body + SHIP.bow + WATER.reach, -QUAY.spread - WATER.reach, 0], [body + SHIP.bow + WATER.reach, beam + QUAY.spread + WATER.reach, 0], [quayLeft - WATER.reach, beam + QUAY.spread + WATER.reach, 0]]);
  const wakes = Array.from({ length: WATER.wakes }, (_, ring) => Array.from({ length: WATER.steps + 1 }, (_, step) => {
    const t = step / WATER.steps, reach = (ring + 1) * WATER.wakeStep;
    return project([-reach * Math.sin(Math.PI * t) * 0.9, -reach + t * (beam + reach * 2), 0]);
  }));

  const hullFaces = extrusionFaces(project, [hull], 0, deck);
  const solidPoints = [...water, ...facesOf(quay), ...facesOf(hullFaces), ...onDeck.flatMap((item) => (item.faces ? facesOf(item.faces) : facesOf(boxFaces(project, item.at, item.size))))];
  const solids = extentOf(solidPoints);
  const caption = (count, label, items) => {
    const points = items.flatMap((item) => facesOf(item.faces)), extent = extentOf(points);
    const lines = [wrap(String(count), style.title), wrap(label, TYPE_SCALE.small)];
    return { lines, x: roundCoordinate((extent.minX + extent.maxX) / 2), bottom: extent.minY - LABEL.captionGap };
  };
  const captions = [caption(shipped.length, shippedLabel, cargo), caption(missed.length, missedLabel, left)];
  const captionTop = Math.floor(Math.min(...captions.map((item) => item.bottom - item.lines[0].height - LABEL.lineGap - item.lines[1].height)));
  captions.forEach((item) => {
    item.y = captionTop;
  });

  const header = [wrap(shippedLabel, TYPE_SCALE.small), wrap(missedLabel, TYPE_SCALE.small)];
  const rows = groups.map((group) => ({ name: wrap(group.label, TYPE_SCALE.bodyStrong), counts: [wrap(String(group.shipped), TYPE_SCALE.body), wrap(String(group.missed), TYPE_SCALE.body)] }));
  const nameWidth = LABEL.swatch + LABEL.swatchGap + Math.ceil(Math.max(...rows.map((row) => row.name.width)));
  const columnWidths = [0, 1].map((column) => Math.ceil(Math.max(header[column].width, ...rows.map((row) => row.counts[column].width))));
  const keyWidth = nameWidth + LABEL.columnGap * 2 + columnWidths[0] + columnWidths[1];
  const keyLeft = Math.round((solids.minX + solids.maxX) / 2 - keyWidth / 2), keyTop = Math.ceil(solids.maxY + LABEL.keyGap);
  const columnRights = [keyLeft + nameWidth + LABEL.columnGap + columnWidths[0], keyLeft + keyWidth];
  let y = keyTop + Math.max(header[0].height, header[1].height) + LABEL.rowGap;
  const keyRows = rows.map((row, index) => {
    const placed = { ...row, index, y };
    y += row.name.height + LABEL.rowGap;
    return placed;
  });
  const bounds = extentOf([...solidPoints, ...captions.flatMap((item) => [[item.x - LABEL.width / 2, item.y], [item.x + LABEL.width / 2, item.bottom]]), [keyLeft, keyTop], [keyLeft + keyWidth, y - LABEL.rowGap]]);
  const shift = [Math.ceil(padding - bounds.minX), Math.ceil(padding - bounds.minY)];
  return {
    width: evenCeil(bounds.maxX + shift[0] + padding), height: evenCeil(bounds.maxY + shift[1] + padding), shift,
    water, wakes, quay, left, bollard, rope, hull: hullFaces, onDeck, windows, captions, key: { header, rows: keyRows, keyLeft, keyTop, columnRights },
  };
}

function Container({ item, color, treatment }) {
  const { colors } = useTheme();
  return <g>
    <StyleSolid faces={item.faces} color={color} treatment={treatment} />
    <g stroke={mixHex(color, colors.strong, COLOR.corrugation)} strokeOpacity={0.5} strokeWidth={0.8}>
      {item.lines.map((line, index) => <polyline key={index} points={pointsOf(line)} fill="none" />)}
    </g>
  </g>;
}

export function CargoShipBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const tones = seriesColors(layout.key.rows.length, { palette: options.palette || colors.palette, theme });
  const slate = paletteColor("slate"), hull = mixHex(slate, colors.strong, COLOR.hull), house = mixHex(slate, colors.surface, COLOR.house);
  const quay = mixHex(slate, colors.surface, COLOR.quay), water = mixHex(paletteColor("cyan"), colors.surface, COLOR.water), windows = mixHex(slate, colors.strong, COLOR.windows);
  const { key } = layout;
  return <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
    <polygon points={pointsOf(layout.water)} fill={water} />
    {layout.wakes.map((wake, index) => <polyline key={index} points={pointsOf(wake)} fill="none" stroke={colors.surface} strokeWidth={1.5} strokeOpacity={0.8} strokeLinecap="round" />)}
    <StyleSolid faces={layout.quay} color={quay} treatment={paint} />
    {layout.left.map((item, index) => <Container key={index} item={item} color={tones[item.group]} treatment={paint} />)}
    <StyleSolid faces={layout.bollard} color={hull} treatment={paint} />
    <polyline points={pointsOf(layout.rope)} fill="none" stroke={colors.muted} strokeWidth={1.5} strokeLinecap="round" />
    <StyleSolid faces={layout.hull} color={hull} treatment={paint} />
    {layout.onDeck.map((item, index) => {
      if (item.kind === "house") return <g key={index}>
        <StyleSolid faces={boxFaces(project, item.at, item.size)} color={house} treatment={paint} />
        {layout.windows.map((band, at) => <polygon key={at} points={pointsOf(band)} fill={windows} />)}
      </g>;
      if (item.kind === "funnel") return <StyleSolid key={index} faces={boxFaces(project, item.at, item.size)} color={hull} treatment={paint} />;
      return <Container key={index} item={item} color={tones[item.group]} treatment={paint} />;
    })}
    {layout.captions.map((item, index) => <g key={index}>
      <TextLines textLines={item.lines[0]} x={item.x} y={item.y} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={item.lines[1]} x={item.x} y={item.y + item.lines[0].height + LABEL.lineGap} anchor="middle" textColor={colors.muted} />
    </g>)}
    {key.header.map((lines, column) => <TextLines key={column} textLines={lines} x={key.columnRights[column]} y={key.keyTop} anchor="end" textColor={colors.muted} />)}
    {key.rows.map((row) => <g key={row.index}>
      <rect x={key.keyLeft} y={row.y + (TYPE_SCALE.bodyStrong.lineSpacing - LABEL.swatch) / 2} width={LABEL.swatch} height={LABEL.swatch} rx={2} fill={tones[row.index]} />
      <TextLines textLines={row.name} x={key.keyLeft + LABEL.swatch + LABEL.swatchGap} y={row.y} textColor={colors.strong} />
      {row.counts.map((lines, column) => <TextLines key={column} textLines={lines} x={key.columnRights[column]} y={row.y} anchor="end" textColor={colors.body} />)}
    </g>)}
  </g>;
}
