import React from "react";
import {
  englishLabels,
  SolidShadow, StyleSolid, TYPE_SCALE, TextFitError, TextLines, accentShade, amountFormatter, boxFaces, contactShadow, evenCeil, isometricPaintOrder, itemColors, mixHex,
  paletteColor, roundCoordinate, styleGeometry, sumAmounts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Page px per unit cell along a shelf (u), per shelf height (z), and the page offset of one cell of depth (v, receding
// up and right), so the front of every block is an upright rectangle and the top and right side show its volume.
const VIEW = Object.freeze({ u: 48, z: 50, depth: [22, 16] });
// The crate in cell units: side walls wall thick, the back panel back thick, shelves shelf thick, a floor board floor
// thick on skids skid tall and skidWidth deep, the walls rising lip above the top shelf. Side posts are post deep, the
// right wall's slats slat of the wall thick, and each shelf's back and side are two boards with slatGap between.
const CRATE = Object.freeze({ wall: 0.28, back: 0.12, shelf: 0.12, floor: 0.16, skid: 0.14, skidWidth: 0.24, lip: 0.12, post: 0.2, slat: 0.55, slatGap: 0.06 });
// Blocks and ghost cells stand inset this much of a cell from their neighbours along the shelf, from the front and back,
// and below the shelf above; empty cells are outlined on the back panel inset by cell.
const BLOCK = Object.freeze({ gap: 0.05, depth: 0.05, top: 0.06, cell: 0.1 });
// Text on a block's front face keeps pad px from its sides and fits in lines lines; day ticks are tick px long, in the
// face's ink at tickOpacity so they stay quieter than its label.
const FACE = Object.freeze({ pad: 5, lines: 2, tick: 9, tickOpacity: 0.8 });
// Member names sit gap px left of the crate and wrap at width px; the header and the left-out stack's heading sit gap px
// above what they head; pieces of one line keep space px apart.
const LABEL = Object.freeze({ width: 150, gap: 12, space: 6 });
// Left-out items stand gap cells right of the crate, each with its owner and estimate textGap px right of its side.
const MISSED = Object.freeze({ gap: 1.1, textGap: 10 });
// The key sits gap px below the crate; swatches are drawn at scale of the crate's cells, swatchGap px before their text,
// entries itemGap px apart. Ghost and empty-cell outlines are dashed with dash.
const KEY = Object.freeze({ gap: 18, scale: 0.36, swatchGap: 8, itemGap: 24 });
const DASH = "3 2";
// Contact shadows spread this many cells around what stands on the floor.
const SHADOW = Object.freeze({ contact: 0.06 });
// How far the crate's wood is mixed from amber toward the card surface, and how much deeper the back boards are.
const WOOD = Object.freeze({ pale: 0.5, back: 0.1, skid: 0.18 });
// Left-out blocks are the item's color mixed this far toward the card surface.
const MISSED_FADE = 0.45;

function projection(x, y, scale = 1) {
  return ([u, v, z]) => [roundCoordinate(x + (u * VIEW.u - v * VIEW.depth[0]) * scale), roundCoordinate(y + (-z * VIEW.z + v * VIEW.depth[1]) * scale)];
}

// Box corners snap to 1/64 of a cell, a binary fraction, so touching boxes share exact faces and paint in a defined order.
const snap = (value) => Math.round(value * 64) / 64;
const box = (u, v, z, part) => {
  const [[u0, u1], [v0, v1], [z0, z1]] = [u, v, z].map((range) => range.map(snap));
  return { at: [u0, v0, z0], size: [u1 - u0, v1 - v0, z1 - z0], ...part };
};

// Every box of the crate, its shelves' contents and the stack of left-out items, in cell units, with what each is.
function buildScene({ capacity, members, commitments, starts }) {
  const count = members.length, D = capacity;
  const floorTop = CRATE.skid + CRATE.floor;
  const rowBottom = (row) => floorTop + (count - 1 - row) * (1 + CRATE.shelf);
  const top = rowBottom(0) + 1, wallTop = top + CRATE.lip;
  const backV = [-1 - CRATE.back, -1], inner = [-1 + BLOCK.depth, -BLOCK.depth];
  const boards = (row) => {
    const bottom = row === count - 1 ? floorTop : rowBottom(row) - CRATE.shelf, upper = row === 0 ? wallTop : rowBottom(row) + 1;
    const middle = rowBottom(row) + 0.5;
    return [[bottom, middle - CRATE.slatGap / 2], [middle + CRATE.slatGap / 2, upper]];
  };
  const parts = [
    ...[[-CRATE.skidWidth, 0], [backV[0], backV[0] + CRATE.skidWidth]].map((v) => box([-CRATE.wall, D + CRATE.wall], v, [0, CRATE.skid], { kind: "skid" })),
    box([-CRATE.wall, D + CRATE.wall], [backV[0], 0], [CRATE.skid, floorTop], { kind: "wood" }),
    box([-CRATE.wall, 0], [backV[0], 0], [floorTop, wallTop], { kind: "wood" }),
    ...[[-CRATE.post, 0], [backV[0], backV[0] + CRATE.post]].map((v) => box([D, D + CRATE.wall], v, [floorTop, wallTop], { kind: "wood" })),
  ];
  const blocks = [], ghosts = [], empty = [];
  members.forEach((member, row) => {
    const z = rowBottom(row);
    boards(row).forEach((range, index) => {
      parts.push(box([0, D], backV, range, { kind: "back", row, upper: index === 1 }));
      parts.push(box([D, D + CRATE.wall * CRATE.slat], [backV[0] + CRATE.post, -CRATE.post], range, { kind: "wood" }));
    });
    if (row > 0) parts.push(box([0, D], [-1, 0], [z + 1, z + 1 + CRATE.shelf], { kind: "wood" }));
    const available = D - member.unavailable;
    for (let cell = available; cell < D; cell++) ghosts.push(box([cell + BLOCK.gap, cell + 1 - BLOCK.gap], inner, [z, z + 1 - BLOCK.top], { kind: "ghost" }));
    const used = sumAmounts([0, ...commitments.filter((item, index) => item.owner === member.name && starts[index] !== null).map((item) => item.value)]);
    for (let cell = used; cell < available; cell++) empty.push({ row, cell, z });
  });
  commitments.forEach((item, index) => {
    if (starts[index] === null) return;
    const row = members.findIndex((member) => member.name === item.owner), z = rowBottom(row), start = starts[index];
    blocks.push(box([start + BLOCK.gap, start + item.value - BLOCK.gap], inner, [z, z + 1 - BLOCK.top], { kind: "block", index, value: item.value, start }));
  });
  const stackU = D + CRATE.wall + MISSED.gap;
  const missed = commitments.map((item, index) => ({ item, index })).filter(({ index }) => starts[index] === null)
    .map(({ item, index }, level) => box([stackU, stackU + item.value], [-1, 0], [level, level + 1], { kind: "block", index, value: item.value, start: stackU, missed: true }));
  return { D, count, rowBottom, wallTop, backV, parts, blocks, ghosts, empty, missed, stackU };
}

const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});
const facePoints = (faces) => [faces.top, faces.left, faces.right].flat();

function singleLine(text, style, measureText) {
  return wrapLines(text, { style, maxWidth: 1000, wordCap: Infinity, measureText });
}

// Pieces of one line, each in its own style, laid left to right.
function measureRun(pieces, measureText) {
  let x = 0;
  const laid = pieces.map(({ text, style, role }) => {
    const lines = singleLine(text, style, measureText), piece = { lines, role, x };
    x += lines.width + LABEL.space;
    return piece;
  });
  return { pieces: laid, width: x - LABEL.space, height: Math.max(...laid.map((piece) => piece.lines.height)) };
}

function faceText(label, value, measureText) {
  const maxWidth = (value - 2 * BLOCK.gap) * VIEW.u - 2 * FACE.pad;
  const lines = wrapLines(label, { style: TYPE_SCALE.smallStrong, maxWidth, wordCap: maxWidth, measureText });
  if (lines.lines.length > FACE.lines) throw new TextFitError(`"${label}" needs ${lines.lines.length} lines on its ${value}-unit block; shorten it to fit ${FACE.lines}`);
  return lines;
}

export function layoutCapacityCrate(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const { unit, capacity, members, commitments, starts, capacityLabel, unavailableLabel, remainingLabel, missedLabel } = parameters;
  const scene = buildScene(parameters);
  const unavailable = sumAmounts(members.map((member) => member.unavailable));
  const net = members.length * capacity - unavailable;
  const committed = sumAmounts([0, ...commitments.filter((_, index) => starts[index] !== null).map((item) => item.value)]);
  const left = sumAmounts([0, ...commitments.filter((_, index) => starts[index] === null).map((item) => item.value)]);
  const format = amountFormatter([capacity, net, unavailable, committed, ...commitments.map((item) => item.value)], undefined, localize.language);

  const names = members.map((member) => ({
    name: wrapLines(member.name, { style: TYPE_SCALE.bodyStrong, maxWidth: LABEL.width, wordCap: LABEL.width, measureText }),
    detail: singleLine(localize("{0} of {1} {2}", [format(capacity - member.unavailable), format(capacity), unit]), TYPE_SCALE.small, measureText),
  }));
  const nameWidth = Math.ceil(Math.max(...names.flatMap(({ name, detail }) => [name.width, detail.width])));
  const header = measureRun([
    { text: capacityLabel, style: TYPE_SCALE.bodyStrong, role: "strong" },
    { text: `${format(net)} ${unit}`, style: TYPE_SCALE.bodyStrong, role: "accent" },
    { text: `${format(members.length)} × ${format(capacity)}${unavailable > 0 ? ` − ${format(unavailable)}` : ""}`, style: TYPE_SCALE.small, role: "muted" },
  ], measureText);
  const missedHeader = scene.missed.length ? measureRun([
    { text: missedLabel, style: TYPE_SCALE.bodyStrong, role: "strong" },
    { text: `${format(left)} ${unit}`, style: TYPE_SCALE.bodyStrong, role: "accent" },
  ], measureText) : null;
  const faces = new Map([...scene.blocks, ...scene.missed].map((block) => [block.index, faceText(commitments[block.index].label, block.value, measureText)]));
  const owners = new Map(scene.missed.map((block) => [block.index, measureRun([
    { text: commitments[block.index].owner, style: TYPE_SCALE.smallStrong, role: "strong" },
    { text: `${format(commitments[block.index].value)} ${unit}`, style: TYPE_SCALE.small, role: "muted" },
  ], measureText)]));

  // Place the crate: its left wall LABEL.gap right of the names, its back top corner below the header.
  const crateLeft = padding + nameWidth + LABEL.gap;
  const x0 = crateLeft + CRATE.wall * VIEW.u;
  const headerTop = padding, crateTopY = headerTop + header.height + LABEL.gap;
  const y0 = crateTopY + scene.wallTop * VIEW.z + (1 + CRATE.back) * VIEW.depth[1];
  const project = projection(x0, y0);

  const solids = isometricPaintOrder([...scene.parts, ...scene.ghosts, ...scene.blocks, ...scene.missed])
    .map((part) => ({ ...part, faces: boxFaces(project, part.at, part.size) }));
  const cellOutline = ({ cell, z }) => [[cell + BLOCK.cell, z + BLOCK.cell], [cell + 1 - BLOCK.cell, z + BLOCK.cell], [cell + 1 - BLOCK.cell, z + 1 - BLOCK.cell], [cell + BLOCK.cell, z + 1 - BLOCK.cell]]
    .map(([u, zz]) => project([u, scene.backV[1], zz]));
  const empty = scene.empty.map((slot) => ({ row: slot.row, points: cellOutline(slot) }));
  const shadows = [
    [[-CRATE.wall, scene.backV[0]], [scene.D + CRATE.wall, scene.backV[0]], [scene.D + CRATE.wall, 0], [-CRATE.wall, 0]],
    ...(scene.missed.length ? [[[scene.stackU, -1], [scene.stackU + scene.missed[0].value, -1], [scene.stackU + scene.missed[0].value, 0], [scene.stackU, 0]]] : []),
  ].map((footprint) => contactShadow(project, footprint, 0, SHADOW.contact));

  const rows = names.map(({ name, detail }, row) => {
    const middle = project([0, 0, scene.rowBottom(row) + 0.5])[1], height = name.height + detail.height;
    return { name, detail, right: crateLeft - LABEL.gap, top: roundCoordinate(middle - height / 2) };
  });
  const faceLabels = solids.filter((solid) => solid.kind === "block").map((solid) => {
    const [x1, yBottom] = project([solid.at[0], solid.at[1] + solid.size[1], solid.at[2]]);
    const [x2, yTop] = project([solid.at[0] + solid.size[0], solid.at[1] + solid.size[1], solid.at[2] + solid.size[2]]);
    const ticks = Array.from({ length: solid.value - 1 }, (_, step) => project([solid.start + step + 1, solid.at[1] + solid.size[1], 0])[0]);
    return { index: solid.index, lines: faces.get(solid.index), center: roundCoordinate((x1 + x2) / 2), top: roundCoordinate((yTop + yBottom - faces.get(solid.index).height) / 2), ticks, yTop, yBottom };
  });
  const ownerLabels = scene.missed.map((block) => {
    const [x, y] = project([block.at[0] + block.size[0], 0, block.at[2] + 0.5]);
    const run = owners.get(block.index);
    return { run, x: roundCoordinate(x + VIEW.depth[0] + MISSED.textGap), y: roundCoordinate(y - run.height / 2) };
  });
  const stackTopY = scene.missed.length ? project([scene.stackU, -1, scene.missed.length])[1] : 0;
  const missedHead = missedHeader && { run: missedHeader, x: project([scene.stackU, 0, 0])[0], y: roundCoordinate(stackTopY - LABEL.gap - missedHeader.height) };

  const crateExtent = extentOf([...solids.flatMap((solid) => facePoints(solid.faces)), ...shadows.flat()]);
  const keyTop = crateExtent.maxY + KEY.gap;
  const swatchProject = (x, y) => projection(x, y, KEY.scale);
  const swatchBox = box([0, 1], [-1, 0], [0, 1]);
  const swatchExtent = extentOf(facePoints(boxFaces(swatchProject(0, 0), swatchBox.at, swatchBox.size)));
  const keyStyle = TYPE_SCALE.small, rowHeight = Math.max(swatchExtent.maxY - swatchExtent.minY, keyStyle.lineSpacing);
  let keyX = crateLeft;
  const swatchY = keyTop + (rowHeight - (swatchExtent.maxY - swatchExtent.minY)) / 2 - swatchExtent.minY;
  const ghostSwatch = boxFaces(swatchProject(keyX - swatchExtent.minX, swatchY), swatchBox.at, swatchBox.size);
  keyX += swatchExtent.maxX - swatchExtent.minX + KEY.swatchGap;
  const entry = (text) => {
    const lines = singleLine(text, keyStyle, measureText), placed = { lines, x: roundCoordinate(keyX), y: roundCoordinate(keyTop + (rowHeight - lines.height) / 2) };
    keyX += lines.width + KEY.itemGap;
    return placed;
  };
  const ghostText = entry(`${unavailableLabel} ${format(unavailable)} ${unit}`);
  const slotSize = [VIEW.u * KEY.scale, VIEW.z * KEY.scale];
  const slotSwatch = { x: roundCoordinate(keyX), y: roundCoordinate(keyTop + (rowHeight - slotSize[1]) / 2), width: roundCoordinate(slotSize[0]), height: roundCoordinate(slotSize[1]) };
  keyX += slotSize[0] + KEY.swatchGap;
  const slotText = entry(`${remainingLabel} ${format(net - committed)} ${unit}`);
  const note = entry(localize("Packed in priority order, not a schedule"));

  const right = Math.max(crateExtent.maxX, crateLeft + header.width, keyX - KEY.itemGap, ...ownerLabels.map((label) => label.x + label.run.width), missedHead ? missedHead.x + missedHead.run.width : 0);
  const topY = Math.min(headerTop, crateExtent.minY, missedHead ? missedHead.y : Infinity);
  if (topY < padding) throw new Error("The crate's layout reaches above its padding");
  return {
    width: evenCeil(right + padding), height: evenCeil(keyTop + rowHeight + padding),
    solids, empty, shadows, rows, faceLabels, ownerLabels, missedHead,
    header: { run: header, x: crateLeft, y: headerTop },
    key: { ghostSwatch, ghostText, slotSwatch, slotText, note },
    count: commitments.length,
  };
}

function Run({ run, x, y, accent }) {
  const theme = useTheme(), { colors } = theme;
  const ink = { strong: colors.strong, muted: colors.muted, accent: accentShade(accent, theme) };
  return <g>{run.pieces.map((piece, index) => (
    <TextLines key={index} textLines={piece.lines} x={roundCoordinate(x + piece.x)} y={roundCoordinate(y + (run.height - piece.lines.height) / 2)} textColor={ink[piece.role]} />
  ))}</g>;
}

// The label and day ticks on a block's front face, in the face's own ink.
function FaceLabel({ label }) {
  const { colors } = useTheme();
  return <g>
    {label.ticks.flatMap((x) => [[label.yBottom, label.yBottom - FACE.tick], [label.yTop, label.yTop + FACE.tick]].map(([y1, y2], end) => (
      <line key={`${x}-${end}`} x1={x} y1={y1} x2={x} y2={y2} stroke={colors.strong} strokeOpacity={FACE.tickOpacity} strokeWidth={1.5} strokeLinecap="round" />
    )))}
    <TextLines textLines={label.lines} x={label.center} y={label.top} anchor="middle" textColor={colors.strong} />
  </g>;
}

function GhostCube({ faces }) {
  const { colors } = useTheme();
  return <g>{[faces.left, faces.right, faces.top].map((points, index) => (
    <polygon key={index} points={points.map((point) => point.join(",")).join(" ")} fill={colors.surface} fillOpacity={0.55} stroke={colors.muted} strokeWidth={1} strokeDasharray={DASH} strokeLinejoin="round" />
  ))}</g>;
}

export function CapacityCrateBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const blockColors = itemColors(layout.count, { ...options, accent, palette: options.palette || colors.palette });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const wood = mixHex(paletteColor("amber"), colors.surface, WOOD.pale);
  const woodColors = { wood, back: mixHex(wood, colors.strong, WOOD.back), skid: mixHex(wood, colors.strong, WOOD.skid) };
  const labels = new Map(layout.faceLabels.map((label) => [label.index, label]));
  const emptyByRow = (row) => layout.empty.filter((slot) => slot.row === row);
  const outline = (points, key) => <polygon key={key} points={points.map((point) => point.join(",")).join(" ")} fill="none" stroke={accent} strokeWidth={1} strokeDasharray={DASH} strokeLinejoin="round" />;
  return <g>
    {layout.shadows.map((points, index) => <SolidShadow key={index} points={points} kind="contact" />)}
    {layout.solids.map((solid, index) => {
      if (solid.kind === "ghost") return <GhostCube key={index} faces={solid.faces} />;
      if (solid.kind === "block") {
        const base = blockColors[solid.index], color = solid.missed ? mixHex(base, colors.surface, MISSED_FADE) : base;
        return <StyleSolid key={index} faces={solid.faces} color={color} treatment={paint} labels={{ left: <FaceLabel label={labels.get(solid.index)} /> }} />;
      }
      return <g key={index}>
        <StyleSolid faces={solid.faces} color={woodColors[solid.kind] ?? woodColors.wood} treatment={paint} />
        {solid.kind === "back" && solid.upper && emptyByRow(solid.row).map((slot, slotIndex) => outline(slot.points, slotIndex))}
      </g>;
    })}
    {layout.rows.map((row, index) => <g key={index}>
      <TextLines textLines={row.name} x={row.right} y={row.top} anchor="end" textColor={colors.strong} />
      <TextLines textLines={row.detail} x={row.right} y={row.top + row.name.height} anchor="end" textColor={colors.muted} />
    </g>)}
    <Run run={layout.header.run} x={layout.header.x} y={layout.header.y} accent={accent} />
    {layout.missedHead && <Run run={layout.missedHead.run} x={layout.missedHead.x} y={layout.missedHead.y} accent={accent} />}
    {layout.ownerLabels.map((label, index) => <Run key={index} run={label.run} x={label.x} y={label.y} accent={accent} />)}
    <GhostCube faces={layout.key.ghostSwatch} />
    {[layout.key.ghostText, layout.key.slotText, layout.key.note].map((entry, index) => <TextLines key={index} textLines={entry.lines} x={entry.x} y={entry.y} textColor={colors.muted} />)}
    {outline([[layout.key.slotSwatch.x, layout.key.slotSwatch.y], [layout.key.slotSwatch.x + layout.key.slotSwatch.width, layout.key.slotSwatch.y], [layout.key.slotSwatch.x + layout.key.slotSwatch.width, layout.key.slotSwatch.y + layout.key.slotSwatch.height], [layout.key.slotSwatch.x, layout.key.slotSwatch.y + layout.key.slotSwatch.height]], "slot")}
  </g>;
}
