import React from "react";
import {
  englishLabels,
  Pill, STATUS_TONES, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, boxFaces, evenCeil, isometricPaintOrder, measurePill,
  roundCoordinate, scopedId, styleGeometry, styleText, unionParts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Page px per grid cell along a terrace (right and slightly down), toward the viewer (left and down) and up.
const VIEW = Object.freeze({ u: [21, 6], v: [-13, 10], z: 19 });
// Every terrace is depth cells deep and at least minLength cells long; the front terrace stands base cells high and each
// one behind it a step higher, at least minStep, more when the labels beside the steps need the room.
const TERRACE = Object.freeze({ depth: 4, minLength: 2, base: 0.7, minStep: 1.15 });
// A cube is inset this much of its cell on every side and stands height cells tall; a bare invite tile is inset tileInset.
const CUBE = Object.freeze({ inset: 0.09, height: 0.82, tileInset: 0.13 });
// The contact shadow spreads this many cells around the terraces' footprint.
const SHADOW = Object.freeze({ contact: 0.14 });
// Labels end gap px left of their terrace and keep rowGap px apart; lines keep lineGap, the k pill pillGap from the name and
// a number unitGap from its unit.
const LABEL = Object.freeze({ gap: 14, rowGap: 10, lineGap: 3, pillGap: 6, unitGap: 4, maxWidth: 240 });
// The key row sits gap px below the scene, its entries itemGap apart and a swatch swatchGap before its text.
const KEY = Object.freeze({ gap: 22, itemGap: 22, rowGap: 8, swatchGap: 8 });
const GROUPS = Object.freeze(["grow", "fade"]);

const viewProjection = (x, y) => ([u, v, z]) => [
  roundCoordinate(x + u * VIEW.u[0] + v * VIEW.v[0]), roundCoordinate(y + u * VIEW.u[1] + v * VIEW.v[1] - z * VIEW.z),
];
const CUBE_SIZE = Object.freeze([1 - 2 * CUBE.inset, 1 - 2 * CUBE.inset, CUBE.height]);
const CUBE_PROTOTYPE = boxFaces(viewProjection(0, 0), [CUBE.inset, CUBE.inset, 0], CUBE_SIZE);
const TILE_PROTOTYPE = [[0, 0], [1, 0], [1, 1], [0, 1]]
  .map(([u, v]) => [u ? 1 - CUBE.tileInset : CUBE.tileInset, v ? 1 - CUBE.tileInset : CUBE.tileInset, 0]).map(viewProjection(0, 0));
const offsetOf = ([u, v, z]) => viewProjection(0, 0)([u, v, z]);

const facePoints = (faces) => [faces.top, faces.left, faces.right].flat();
const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});
const percentText = (part, whole, localize) => localize.decimal(`${Math.round((part / whole) * 100)}%`);

// The seed and each generation as one terrace row: its count, the cubes and tiles it holds, and the k against the row before.
function terraceRows({ markValue, total, rounds }, localize) {
  return [
    { name: localize("Seed"), count: total, cubes: total / markValue, tiles: total / markValue, group: "grow" },
    ...rounds.map((round, index) => {
      const k = round.value / (index ? rounds[index - 1].value : total);
      return {
        name: localize("Generation {0}", [index + 1]), count: round.value, invites: round.inviteCount, k, cubes: round.value / markValue, tiles: round.inviteCount / markValue,
        group: k >= 1 ? "grow" : "fade",
      };
    }),
  ];
}

function measureRowLabel(row, { unit, format, titleStyle, measureText }, localize) {
  const wrap = (text, style) => wrapLines(text, { style, maxWidth: LABEL.maxWidth, wordCap: Infinity, measureText });
  const name = wrap(row.name, titleStyle);
  const pill = row.k === undefined ? null : measurePill(`k ${localize.decimal(row.k.toFixed(2))}`, { size: "sm", measureText });
  const value = wrap(format(row.count), TYPE_SCALE.bodyStrong);
  const units = wrap(row.k === undefined ? unit : localize("{0} joined", [unit]), TYPE_SCALE.body);
  const detail = row.invites === undefined ? null : wrap(localize("of {0} invites, {1} accepted", [format(row.invites), percentText(row.count, row.invites, localize)]), TYPE_SCALE.small);
  const headHeight = Math.max(name.height, pill?.height ?? 0), countHeight = Math.max(value.height, units.height);
  const headWidth = name.width + (pill ? LABEL.pillGap + pill.width : 0), countWidth = value.width + LABEL.unitGap + units.width;
  return {
    group: row.group, name, pill, value, units, detail, headHeight, countHeight, headWidth, countWidth,
    width: Math.ceil(Math.max(headWidth, countWidth, detail?.width ?? 0)),
    height: headHeight + LABEL.lineGap + countHeight + (detail ? LABEL.lineGap + detail.height : 0),
  };
}

// Cell index i of a terrace, filled column by column from the shared left edge and each column from the back.
const cellOf = (index, row) => [Math.floor(index / TERRACE.depth), row * TERRACE.depth + (index % TERRACE.depth)];

function buildScene(rows, step) {
  const last = rows.length - 1;
  return rows.map((row, index) => {
    const length = Math.max(TERRACE.minLength, Math.ceil(row.tiles / TERRACE.depth)), height = TERRACE.base + (last - index) * step;
    const block = { at: [0, index * TERRACE.depth, 0], size: [length, TERRACE.depth, height], kind: "block", row: index };
    const cubes = Array.from({ length: row.cubes }, (_, cell) => {
      const [u, v] = cellOf(cell, index);
      return { at: [u + CUBE.inset, v + CUBE.inset, height], size: [...CUBE_SIZE], kind: "cube", group: row.group, cell: [u, v, height] };
    });
    const tiles = Array.from({ length: row.tiles - row.cubes }, (_, offset) => [...cellOf(row.cubes + offset, index), height]);
    return { length, height, block, cubes, tiles };
  });
}

function projectScene(scene, rowLabels, project) {
  const [originX, originY] = project([0, 0, 0]);
  const at = (point) => { const [x, y] = offsetOf(point); return [roundCoordinate(originX + x), roundCoordinate(originY + y)]; };
  const footprints = scene.map((terrace, index) => {
    const v0 = index * TERRACE.depth - SHADOW.contact, v1 = (index + 1) * TERRACE.depth + SHADOW.contact, u1 = terrace.length + SHADOW.contact;
    return [[-SHADOW.contact, v0], [u1, v0], [u1, v1], [-SHADOW.contact, v1]];
  });
  const shadows = unionParts(footprints).map((rings) => rings[0].map(([u, v]) => project([u, v, 0])));
  const painted = isometricPaintOrder([...scene.map((terrace) => terrace.block), ...scene.flatMap((terrace) => terrace.cubes)]).map((box) => {
    if (box.kind === "cube") return { kind: "cube", group: box.group, offset: at(box.cell) };
    const terrace = scene[box.row];
    return { kind: "block", faces: boxFaces(project, box.at, box.size), tiles: terrace.tiles.map(at) };
  });
  const labels = rowLabels.map((label, index) => {
    const terrace = scene[index], [right] = project([0, (index + 1) * TERRACE.depth, terrace.height]);
    const [, middle] = project([0, (index + 0.5) * TERRACE.depth, terrace.height]);
    return { ...label, right: roundCoordinate(right - LABEL.gap), top: roundCoordinate(middle - label.height / 2) };
  });
  const cubePoints = painted.filter((item) => item.kind === "cube").flatMap((item) => facePoints(CUBE_PROTOTYPE).map(([x, y]) => [x + item.offset[0], y + item.offset[1]]));
  const extent = extentOf([
    ...painted.filter((item) => item.kind === "block").flatMap((item) => facePoints(item.faces)), ...cubePoints, ...shadows.flat(),
    ...labels.flatMap((label) => [[label.right - label.width, label.top], [label.right, label.top + label.height]]),
  ]);
  return { shadows, painted, labels, extent };
}

function measureKey(rows, { unit, markValue, format, measureText }, localize) {
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const wrap = (text, style) => wrapLines(text, { style, maxWidth: 400, wordCap: Infinity, measureText });
  const swatch = extentOf(facePoints(CUBE_PROTOTYPE));
  const tile = extentOf(TILE_PROTOTYPE);
  const shrank = rows.some((row) => row.group === "fade");
  const entries = [
    { kind: "total", value: wrap(format(total), TYPE_SCALE.title), lines: wrap(localize("{0} in total", [unit]), TYPE_SCALE.body) },
    { kind: "cube", group: "grow", swatch, lines: wrap(localize("= {0} {1}, generation grew or held", [format(markValue), unit]), TYPE_SCALE.small) },
    ...(shrank ? [{ kind: "cube", group: "fade", swatch, lines: wrap(localize("= {0} {1}, generation shrank", [format(markValue), unit]), TYPE_SCALE.small) }] : []),
    { kind: "tile", swatch: tile, lines: wrap(localize("= {0} invites not accepted", [format(markValue)]), TYPE_SCALE.small) },
    { kind: "note", lines: wrap(localize("k = joined / previous generation"), TYPE_SCALE.small) },
  ];
  return entries.map((entry) => {
    const lead = entry.kind === "total" ? entry.value.width + LABEL.unitGap : entry.swatch ? entry.swatch.maxX - entry.swatch.minX + KEY.swatchGap : 0;
    const height = Math.max(entry.lines.height, entry.value?.height ?? 0, entry.swatch ? entry.swatch.maxY - entry.swatch.minY : 0);
    return { ...entry, lead, width: Math.ceil(lead + entry.lines.width), height };
  });
}

// Key entries flow left to right from left, wrapping before right.
function placeKey(entries, left, right, top) {
  let x = left, y = top, rowHeight = 0;
  const rows = [];
  entries.forEach((entry) => {
    if (x > left && x + entry.width > right) {
      y += rowHeight + KEY.rowGap;
      x = left;
      rowHeight = 0;
    }
    rows.push({ entry, x, y });
    x += entry.width + KEY.itemGap;
    rowHeight = Math.max(rowHeight, entry.height);
  });
  const heights = new Map();
  rows.forEach(({ entry, y: rowTop }) => heights.set(rowTop, Math.max(heights.get(rowTop) ?? 0, entry.height)));
  const placed = rows.map(({ entry, x: entryX, y: rowTop }) => {
    const middle = rowTop + heights.get(rowTop) / 2;
    const swatchOffset = entry.swatch && [roundCoordinate(entryX - entry.swatch.minX), roundCoordinate(middle - (entry.swatch.maxY + entry.swatch.minY) / 2)];
    return {
      ...entry, swatchOffset,
      valueAt: entry.value && [roundCoordinate(entryX), roundCoordinate(middle - entry.value.height / 2)],
      linesAt: [roundCoordinate(entryX + entry.lead), roundCoordinate(middle - entry.lines.height / 2)],
    };
  });
  return { entries: placed, bottom: y + rowHeight };
}

export function layoutInviteTerraces(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), titleStyle = styleText(options).title;
  const { unit, markValue, total, rounds } = parameters;
  const format = amountFormatter([markValue, total, ...rounds.flatMap((round) => [round.value, round.inviteCount])], undefined, localize.language);
  const rows = terraceRows(parameters, localize);
  const rowLabels = rows.map((row) => measureRowLabel(row, { unit, format, titleStyle, measureText }, localize));
  const pitch = Math.max(...rowLabels.map((label) => label.height)) + LABEL.rowGap;
  const step = Math.max(TERRACE.minStep, (pitch - TERRACE.depth * VIEW.v[1]) / VIEW.z);
  const scene = buildScene(rows, step);

  const draft = projectScene(scene, rowLabels, viewProjection(0, 0));
  const project = viewProjection(padding - draft.extent.minX, padding - draft.extent.minY);
  const solids = projectScene(scene, rowLabels, project);
  const key = placeKey(measureKey(rows, { unit, markValue, format, measureText }, localize), solids.extent.minX, solids.extent.maxX, roundCoordinate(solids.extent.maxY + KEY.gap));
  const right = Math.max(solids.extent.maxX, ...key.entries.map((entry) => entry.linesAt[0] + entry.lines.width));
  return { width: evenCeil(right + padding), height: evenCeil(key.bottom + padding), solids, key: key.entries };
}

function RowLabel({ label, valueColor, pillColor }) {
  const { colors } = useTheme();
  const headTop = label.top, countTop = headTop + label.headHeight + LABEL.lineGap, detailTop = countTop + label.countHeight + LABEL.lineGap;
  const nameLeft = roundCoordinate(label.right - label.headWidth), countLeft = roundCoordinate(label.right - label.countWidth);
  return <g>
    <TextLines textLines={label.name} x={nameLeft} y={roundCoordinate(headTop + (label.headHeight - label.name.height) / 2)} textColor={colors.strong} />
    {label.pill && <Pill pill={label.pill} x={roundCoordinate(label.right - label.pill.width)} y={roundCoordinate(headTop + (label.headHeight - label.pill.height) / 2)} color={pillColor} variant="tint" />}
    <TextLines textLines={label.value} x={countLeft} y={countTop} textColor={valueColor} />
    <TextLines textLines={label.units} x={roundCoordinate(countLeft + label.value.width + LABEL.unitGap)} y={countTop} textColor={colors.muted} />
    {label.detail && <TextLines textLines={label.detail} x={roundCoordinate(label.right - label.detail.width)} y={detailTop} textColor={colors.muted} />}
  </g>;
}

const pointsText = (points) => points.map((point) => point.join(",")).join(" ");

export function InviteTerracesBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const cubeColors = { grow: options.accent ?? colors.accent, fade: STATUS_TONES.warning };
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const cubeId = (group) => scopedId(`invite-cube-${group}`, [cubeColors[group], ...CUBE_PROTOTYPE.top.flat(), ...CUBE_PROTOTYPE.right.flat()]);
  const tileId = scopedId("invite-tile", [colors.soft, colors.line, ...TILE_PROTOTYPE.flat()]);
  const { solids, key } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <defs>
      {GROUPS.map((group) => <g key={group} id={cubeId(group)}><StyleSolid faces={CUBE_PROTOTYPE} color={cubeColors[group]} treatment={paint} /></g>)}
      <polygon id={tileId} points={pointsText(TILE_PROTOTYPE)} fill={colors.soft} stroke={colors.line} strokeWidth={1} strokeLinejoin="round" />
    </defs>
    {solids.shadows.map((points, index) => <SolidShadow key={`shadow-${index}`} points={points} kind="contact" />)}
    {solids.painted.map((item, index) => (item.kind === "cube"
      ? <use key={index} href={`#${cubeId(item.group)}`} x={item.offset[0]} y={item.offset[1]} />
      : <g key={index}>
        <StyleSolid faces={item.faces} color={colors.surface} treatment={paint} />
        {item.tiles.map((offset, tile) => <use key={tile} href={`#${tileId}`} x={offset[0]} y={offset[1]} />)}
      </g>))}
    {solids.labels.map((label, index) => (
      <RowLabel key={index} label={label} valueColor={accentShade(cubeColors[label.group], theme)} pillColor={cubeColors[label.group]} />
    ))}
    {key.map((entry, index) => <g key={index}>
      {entry.kind === "cube" && <use href={`#${cubeId(entry.group)}`} x={entry.swatchOffset[0]} y={entry.swatchOffset[1]} />}
      {entry.kind === "tile" && <use href={`#${tileId}`} x={entry.swatchOffset[0]} y={entry.swatchOffset[1]} />}
      {entry.value && <TextLines textLines={entry.value} x={entry.valueAt[0]} y={entry.valueAt[1]} textColor={colors.strong} />}
      <TextLines textLines={entry.lines} x={entry.linesAt[0]} y={entry.linesAt[1]} textColor={entry.kind === "total" ? colors.body : colors.muted} />
    </g>)}
  </g>;
}
