import React from "react";
import {
  englishLabels,
  Connector, Surface, TextLines, TYPE_SCALE, evenCeil, mixHex, roundCoordinate, useTheme, wrapLines, wrapTitleBlock, TitleBlock,
} from "svgdiagram-ai/kit";

// A slice standing across the hazard's path: the width and rise of its slanted face, its height, its thickness along
// the path, and the pitch from one slice to the next.
const SLICE = Object.freeze({ width: 78, rise: 44, height: 156, thickness: 13, pitch: 158 });
// The hole the hazard passes, at the middle of every face, and the depth its rim shows.
const PATH_HOLE = Object.freeze({ across: 0.5, up: 0.5, radiusX: 11, radiusY: 15, rim: 4 });
// Decorative holes off the illustrated path, as (across, up, radiusX, radiusY).
const HOLES = Object.freeze([
  [[0.25, 0.82, 9, 12], [0.76, 0.2, 8, 11], [0.74, 0.8, 6, 8], [0.24, 0.24, 7, 9]],
  [[0.3, 0.18, 9, 11], [0.72, 0.86, 8, 10], [0.2, 0.62, 6, 8], [0.8, 0.44, 5, 7]],
  [[0.22, 0.84, 7, 9], [0.78, 0.74, 9, 12], [0.28, 0.3, 6, 8], [0.74, 0.18, 7, 9]],
  [[0.2, 0.4, 8, 10], [0.72, 0.86, 6, 8], [0.3, 0.86, 7, 9], [0.8, 0.28, 8, 11]],
  [[0.26, 0.2, 7, 9], [0.76, 0.6, 6, 8], [0.22, 0.72, 9, 12], [0.7, 0.14, 5, 7]],
]);
const END = Object.freeze({ maxWidth: 124, paddingX: 14, paddingY: 10, gap: 30 });
const NOTE = Object.freeze({ top: 14, maxWidth: SLICE.pitch - 18, wordCap: SLICE.pitch });
const KEY = Object.freeze({ top: 16, maxWidth: 520 });
const PADDING = 24;

export function layoutCheese({ threat, loss, layers }, measureText, localize = englishLabels) {
  const endCard = (text) => {
    const lines = wrapLines(text, { style: TYPE_SCALE.title, maxWidth: END.maxWidth, wordCap: END.maxWidth + 40, measureText });
    return { lines, width: evenCeil(lines.width + 2 * END.paddingX), height: evenCeil(lines.height + 2 * END.paddingY) };
  };
  const threatCard = endCard(threat), lossCard = endCard(loss);
  const notes = layers.map((layer) => wrapTitleBlock({ title: layer.name, description: layer.description }, { maxWidth: NOTE.maxWidth, wordCap: NOTE.wordCap, measureText }));

  const baseY = PADDING + SLICE.rise + SLICE.height;
  const pathY = roundCoordinate(baseY - SLICE.rise * PATH_HOLE.across - SLICE.height * PATH_HOLE.up);
  const firstX = PADDING + threatCard.width + END.gap + SLICE.thickness;
  const slices = layers.map((_, index) => {
    const x = firstX + index * SLICE.pitch;
    return { index, x, holeX: roundCoordinate(x + SLICE.width * PATH_HOLE.across), right: x + SLICE.width, note: notes[index], noteX: roundCoordinate(x + (SLICE.width - SLICE.thickness) / 2) };
  });
  const last = slices[slices.length - 1];
  const lossX = last.right + END.gap + 8;
  const notesTop = baseY + NOTE.top;
  const notesBottom = notesTop + Math.max(...notes.map((note) => note.height));
  const key = wrapLines(localize("Each slice is a safeguard. The aligned path shows a route past them; the holes are schematic, not a count of weaknesses."), { style: TYPE_SCALE.small, maxWidth: KEY.maxWidth, measureText });
  const keyY = notesBottom + KEY.top;

  return {
    width: evenCeil(Math.max(lossX + lossCard.width, last.noteX + last.note.width / 2) + PADDING),
    height: evenCeil(keyY + key.height + PADDING),
    baseY, pathY, slices, notesTop,
    threat: { ...threatCard, x: PADDING, y: roundCoordinate(pathY - threatCard.height / 2) },
    loss: { ...lossCard, x: lossX, y: roundCoordinate(pathY - lossCard.height / 2) },
    key: { textLines: key, x: PADDING, y: keyY },
  };
}

const polygon = (points) => points.map(([x, y]) => `${roundCoordinate(x)},${roundCoordinate(y)}`).join(" ");

function Slice({ slice, baseY, tones, ground }) {
  const { x } = slice, top = baseY - SLICE.height, right = x + SLICE.width, slope = SLICE.rise / SLICE.width;
  // Face coordinates run across the slanted face and up it; the matrix lays ellipses onto that slant.
  const onFace = `matrix(1 ${roundCoordinate(-slope * 10000) / 10000} 0 -1 ${x} ${baseY})`;
  const holes = [...HOLES[slice.index % HOLES.length], [PATH_HOLE.across, PATH_HOLE.up, PATH_HOLE.radiusX, PATH_HOLE.radiusY]];
  return <g>
    <polygon points={polygon([[x - SLICE.thickness, baseY], [x, baseY], [x, top], [x - SLICE.thickness, top]])} fill={tones.edge} />
    <polygon points={polygon([[x - SLICE.thickness, top], [x, top], [right, top - SLICE.rise], [right - SLICE.thickness, top - SLICE.rise]])} fill={tones.top} />
    <polygon points={polygon([[x, baseY], [right, baseY - SLICE.rise], [right, top - SLICE.rise], [x, top]])} fill={tones.face} stroke={tones.outline} strokeWidth={1} strokeLinejoin="round" />
    <g transform={onFace}>
      {holes.map(([across, up, radiusX, radiusY], index) => <g key={index}>
        <ellipse cx={roundCoordinate(across * SLICE.width)} cy={roundCoordinate(up * SLICE.height)} rx={radiusX} ry={radiusY} fill={tones.rim} />
        <ellipse cx={roundCoordinate(across * SLICE.width + PATH_HOLE.rim * 0.6)} cy={roundCoordinate(up * SLICE.height)} rx={radiusX - PATH_HOLE.rim * 0.5} ry={radiusY - 1} fill={ground} />
      </g>)}
    </g>
  </g>;
}

export function CheeseBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const [light, dark] = theme.mode === "dark" ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const { baseY, pathY, slices, threat, loss } = layout;
  const face = mixHex(accent, colors.surface, 0.58);
  const tones = { face, top: mixHex(face, light, 0.45), edge: mixHex(face, dark, 0.2), rim: mixHex(accent, dark, 0.18), outline: mixHex(face, dark, 0.14) };
  const ground = colors.surface;
  const path = colors.strong;
  const last = slices[slices.length - 1];

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    {slices.map((slice) => <polygon key={slice.index} points={polygon([[slice.x - SLICE.thickness, baseY], [slice.x, baseY], [slice.right, baseY - SLICE.rise], [slice.right + 26, baseY - SLICE.rise + 4], [slice.x + 22, baseY + 7]])} fill={dark} opacity={theme.mode === "dark" ? 0 : 0.06} />)}

    <Connector x1={threat.x + threat.width} y1={pathY} x2={slices[0].holeX} y2={pathY} color={path} lineWidth={2} />
    {slices.map((slice, index) => <g key={slice.index}>
      <Slice slice={slice} baseY={baseY} tones={tones} ground={ground} />
      <Connector x1={index === 0 ? slice.x - SLICE.thickness - 2 : slices[index - 1].right + 1} y1={pathY} x2={slice.holeX} y2={pathY} color={path} lineWidth={2} />
      <circle cx={slice.holeX} cy={pathY} r={2.5} fill={path} />
      <TitleBlock titleBlock={slice.note} x={slice.noteX} y={layout.notesTop} anchor="middle" />
    </g>)}
    <Connector x1={last.right + 1} y1={pathY} x2={loss.x - 3} y2={pathY} color={path} lineWidth={2} head />

    <Surface x={threat.x} y={threat.y} width={threat.width} height={threat.height} />
    <TextLines textLines={threat.lines} x={roundCoordinate(threat.x + threat.width / 2)} y={threat.y + END.paddingY} anchor="middle" textColor={colors.strong} />
    <Surface x={loss.x} y={loss.y} width={loss.width} height={loss.height} />
    <TextLines textLines={loss.lines} x={roundCoordinate(loss.x + loss.width / 2)} y={loss.y + END.paddingY} anchor="middle" textColor={colors.strong} />
    <TextLines textLines={layout.key.textLines} x={layout.key.x} y={layout.key.y} textColor={colors.muted} />
  </g>;
}
