import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TYPE_SCALE, TextLines, boxFaces, evenCeil, mixHex, paletteColor, roundCoordinate, seriesColors, spreadLabels, styleGeometry, useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// The view: page px per grid unit, turned azimuth degrees so the bridge runs across the page with the gorge wall of
// the left bank in view, seen from elevation degrees above.
const VIEW = Object.freeze({ scale: 30, azimuth: 14, elevation: 20 });
// The gorge in grid units: the gap between the banks (each side builds half), bank width, depth and height, and the
// rock toe and ledge stepping down each gorge wall.
const GORGE = Object.freeze({ gap: 14, bank: 4.5, depth: 3.4, height: 5, toe: [0.7, 1.8], ledge: [0.35, 3.4], river: 0.4 });
// The deck: its band across the bank depth, depth at the middle and extra depth at the bank (a cantilever deepens
// toward its support), the parapets' width and height, and the road surface on the banks.
const DECK = Object.freeze({ back: 0.6, front: 2.8, depth: 0.55, haunch: 0.85, parapet: 0.14, rail: 0.35, road: 0.06 });
// Colors: rock is slate mixed pale toward the surface, water cyan paler, decks their side's color mixed pale.
const COLOR = Object.freeze({ rock: 0.5, water: 0.62, deck: 0.3, road: 0.3 });
// Text: label wrap width, gaps from the deck to the first label row and between rows, padding between labels,
// header gaps and the outline dash.
const LABEL = Object.freeze({ width: 110, wordCap: 200, rise: 18, rowGap: 6, pad: 10, lineGap: 2, headerGap: 16, dash: "4 3" });

const radians = (degrees) => (degrees * Math.PI) / 180;
const turn = [Math.cos(radians(VIEW.azimuth)), Math.sin(radians(VIEW.azimuth))];
const tilt = [Math.sin(radians(VIEW.elevation)), Math.cos(radians(VIEW.elevation))];
const project = ([u, v, z]) => [
  roundCoordinate(VIEW.scale * (u * turn[0] - v * turn[1])),
  roundCoordinate(VIEW.scale * ((u * turn[1] + v * turn[0]) * tilt[0] - z * tilt[1])),
];
const faceAt = (corners) => corners.map(project);
const box = (from, to) => boxFaces(project, from, [to[0] - from[0], to[1] - from[1], to[2] - from[2]]);
const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});
const pointsOf = (points) => points.map((point) => point.join(",")).join(" ");
const facesOf = (faces) => Object.values(faces).flat();

// The deck's underside height at distance d from its bank: deepest at the bank, shallowest at the middle.
const underside = (distance) => GORGE.height - DECK.depth - DECK.haunch * (1 - distance / (GORGE.gap / 2));

// A deck segment from u0 to u1 whose bank lies at the given u: its top, front (sloped bottom edge) and, on the left
// side, the end face turned toward the viewer (a right segment's ends face away or against its bank), and its parapets.
function segment(u0, u1, bank) {
  const top = GORGE.height, { back, front } = DECK;
  const low = (u) => underside(Math.abs(u - bank));
  return {
    faces: {
      top: faceAt([[u0, back, top], [u1, back, top], [u1, front, top], [u0, front, top]]),
      left: faceAt([[u0, front, low(u0)], [u1, front, low(u1)], [u1, front, top], [u0, front, top]]),
      ...(bank === 0 ? { right: faceAt([[u1, back, low(u1)], [u1, front, low(u1)], [u1, front, top], [u1, back, top]]) } : {}),
    },
    rails: [back, front - DECK.parapet].map((v) => box([u0, v, top], [u1, v + DECK.parapet, top + DECK.rail])),
    anchor: project([(u0 + u1) / 2, (back + front) / 2, top + DECK.rail]),
  };
}

function gorgeParts() {
  const { gap, bank, depth, height, toe, ledge, river } = GORGE;
  return {
    river: box([-bank, -0.6, -river], [gap + bank, depth + 0.6, 0]),
    left: [box([-bank, 0, 0], [0, depth, height]), box([0, 0, 0], [toe[0], depth, toe[1]]), box([0, 0, toe[1]], [ledge[0], depth, ledge[1]])],
    right: [box([gap - toe[0], 0, 0], [gap, depth, toe[1]]), box([gap - ledge[0], 0, toe[1]], [gap, depth, ledge[1]]), box([gap, 0, 0], [gap + bank, depth, height])],
    roads: [box([-bank, DECK.back, height], [0, DECK.front, height + DECK.road]), box([gap, DECK.back, height], [gap + bank, DECK.front, height + DECK.road])],
    bankTops: [project([-bank / 2, depth, 0]), project([gap + bank / 2, depth, 0])],
  };
}

export function layoutCantileverBridge({ milestones, leftLabel, rightLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const wrap = (text, textStyle) => wrapLines(text, { style: textStyle, maxWidth: LABEL.width, wordCap: LABEL.wordCap, measureText });
  const half = GORGE.gap / 2, gorge = gorgeParts();
  const sides = ["left", "right"].map((side) => {
    const own = milestones.filter((milestone) => milestone.side === side), step = half / own.length;
    const segments = own.map((milestone, index) => {
      const near = index * step, far = (index + 1) * step;
      const piece = side === "left" ? segment(near, far, 0) : segment(GORGE.gap - far, GORGE.gap - near, GORGE.gap);
      return { ...milestone, ...piece, index, name: wrap(milestone.label, milestone.kind === "done" ? TYPE_SCALE.smallStrong : TYPE_SCALE.small) };
    });
    return { side, segments, done: own.filter((milestone) => milestone.kind === "done").length, total: own.length };
  });
  const solidPoints = [...facesOf(gorge.river), ...gorge.left.flatMap(facesOf), ...gorge.right.flatMap(facesOf), ...sides.flatMap((side) => side.segments.flatMap((piece) => [...facesOf(piece.faces), ...piece.rails.flatMap(facesOf)]))];
  const solids = extentOf(solidPoints);
  const deckTop = Math.min(...sides.flatMap((side) => side.segments.map((piece) => piece.anchor[1])));
  const all = sides.flatMap((side) => side.segments);
  const rowHeight = Math.max(...all.map((piece) => piece.name.height)) + LABEL.rowGap;
  [0, 1].forEach((row) => {
    const members = all.filter((piece) => piece.index % 2 === row);
    const widths = members.map((piece) => Math.ceil(piece.name.width) + LABEL.pad);
    const lefts = spreadLabels(members.map((piece, index) => ({ center: piece.anchor[0], height: widths[index] })), { top: -Infinity, gap: 0 });
    members.forEach((piece, index) => {
      piece.labelX = roundCoordinate(lefts[index] + widths[index] / 2);
      piece.labelY = Math.floor(deckTop - LABEL.rise - (row + 1) * rowHeight + LABEL.rowGap);
      piece.labelLeft = lefts[index];
      piece.labelWidth = widths[index];
    });
  });
  const headers = sides.map((side, index) => {
    const lines = [wrap(index === 0 ? leftLabel : rightLabel, TYPE_SCALE.bodyStrong), wrap(localize("{0} of {1} done", [side.done, side.total]), TYPE_SCALE.small)];
    return { lines, x: gorge.bankTops[index][0], y: Math.ceil(solids.maxY + LABEL.headerGap), width: Math.ceil(Math.max(...lines.map((line) => line.width))) };
  });
  const bounds = extentOf([
    ...solidPoints, ...all.flatMap((piece) => [[piece.labelLeft, piece.labelY], [piece.labelLeft + piece.labelWidth, piece.labelY + piece.name.height]]),
    ...headers.flatMap((header) => [[header.x - header.width / 2, header.y], [header.x + header.width / 2, header.y + header.lines[0].height + LABEL.lineGap + header.lines[1].height]]),
  ]);
  const shift = [Math.ceil(padding - bounds.minX), Math.ceil(padding - bounds.minY)];
  return { width: evenCeil(bounds.maxX + shift[0] + padding), height: evenCeil(bounds.maxY + shift[1] + padding), shift, gorge, sides, headers };
}

function Ghost({ faces, color }) {
  return <g fill="none" stroke={color} strokeWidth={1} strokeDasharray={LABEL.dash} strokeLinejoin="round">
    {Object.values(faces).map((points, index) => <polygon key={index} points={pointsOf(points)} />)}
  </g>;
}

export function CantileverBridgeBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const tones = seriesColors(2, { palette: options.palette || colors.palette, theme });
  const sideColor = [options.accent ?? colors.accent, tones[1]];
  const rock = mixHex(paletteColor("slate"), colors.surface, COLOR.rock), water = mixHex(paletteColor("cyan"), colors.surface, COLOR.water);
  const road = mixHex(rock, colors.strong, COLOR.road);
  const { gorge } = layout;
  const pieces = layout.sides.flatMap((side, index) => side.segments.map((piece) => ({ ...piece, color: mixHex(sideColor[index], colors.surface, COLOR.deck) })));
  const ordered = [...pieces].sort((a, b) => a.anchor[0] - b.anchor[0]);
  return <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
    <StyleSolid faces={gorge.river} color={water} treatment={paint} />
    {gorge.left.map((faces, index) => <StyleSolid key={`l${index}`} faces={faces} color={rock} treatment={paint} />)}
    {gorge.right.map((faces, index) => <StyleSolid key={`r${index}`} faces={faces} color={rock} treatment={paint} />)}
    {gorge.roads.map((faces, index) => <StyleSolid key={`road${index}`} faces={faces} color={road} treatment={paint} />)}
    {ordered.map((piece, index) => (piece.kind === "done" ? <g key={index}>
      <StyleSolid faces={piece.faces} color={piece.color} treatment={paint} />
      {piece.rails.map((rail, at) => <StyleSolid key={at} faces={rail} color={piece.color} treatment={paint} />)}
    </g> : <Ghost key={index} faces={piece.faces} color={colors.muted} />))}
    {pieces.map((piece, index) => <g key={index}>
      <Connector x1={piece.anchor[0]} y1={piece.anchor[1] - 3} x2={piece.labelX} y2={piece.labelY + piece.name.height + 2} color={colors.muted} lineWidth={1} />
      <TextLines textLines={piece.name} x={piece.labelX} y={piece.labelY} anchor="middle" textColor={piece.kind === "done" ? colors.strong : colors.muted} />
    </g>)}
    {layout.headers.map((header, index) => <g key={index}>
      <rect x={header.x - header.width / 2 - 14} y={header.y + 4} width={9} height={9} rx={2} fill={sideColor[index]} />
      <TextLines textLines={header.lines[0]} x={header.x} y={header.y} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={header.lines[1]} x={header.x} y={header.y + header.lines[0].height + LABEL.lineGap} anchor="middle" textColor={colors.muted} />
    </g>)}
  </g>;
}
