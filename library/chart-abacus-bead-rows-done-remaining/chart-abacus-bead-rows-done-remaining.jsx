import React from "react";
import {
  englishLabels,
  LegendItem, Surface, TextLines, TYPE_SCALE, evenCeil, measureLegendItem, mixHex, roundCoordinate, roundedPolygonPath, scopedId, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

const BEAD = Object.freeze({ width: 20, height: 38, endHeight: 14, ridge: 4, radius: 3, pitch: 21, group: 5 });
const ROD = Object.freeze({ thickness: 4, pitch: 48, minGapBeads: 3 });
const FRAME = Object.freeze({ beam: 16, radius: 9, inset: 5, lip: 2 });
const SHADOW = Object.freeze({ x: 3, y: 5, rod: 6, recess: 5 });
const LABEL = Object.freeze({ maxWidth: 150, gap: 14 });
const KEY = Object.freeze({ top: 18, gap: 24, maxWidth: 220, noteWidth: 440 });
const PADDING = 24;

const BEAD_OUTLINE = (() => {
  const halfWidth = BEAD.width / 2, halfHeight = BEAD.height / 2, end = BEAD.endHeight / 2, ridge = BEAD.ridge / 2;
  return roundedPolygonPath([
    [-halfWidth, -end], [-ridge, -halfHeight], [ridge, -halfHeight], [halfWidth, -end],
    [halfWidth, end], [ridge, halfHeight], [-ridge, halfHeight], [-halfWidth, end],
  ], BEAD.radius);
})();

export function layoutAbacus({ rows, unit, valueLabel, remainingLabel }, measureText, localize = englishLabels) {
  const title = (text) => wrapLines(text, { style: TYPE_SCALE.title, maxWidth: LABEL.maxWidth, wordCap: Infinity, measureText });
  const labels = rows.map((row) => title(row.label));
  const counts = rows.map((row) => title(`${row.value} / ${row.denominator}`));
  const labelWidth = Math.max(...labels.map((block) => block.width));
  const countWidth = Math.max(...counts.map((block) => block.width));
  const rowPitch = evenCeil(Math.max(ROD.pitch, ...labels.map((block) => block.height + 8)));

  const largest = Math.max(...rows.map((row) => row.denominator));
  const rodLength = (largest + ROD.minGapBeads) * BEAD.pitch;
  const frame = { x: PADDING + labelWidth + LABEL.gap, y: PADDING, width: rodLength + 2 * FRAME.beam, height: rows.length * rowPitch + 2 * (FRAME.inset + FRAME.beam) };
  const opening = { x: frame.x + FRAME.beam, y: frame.y + FRAME.beam, width: rodLength, height: frame.height - 2 * FRAME.beam };

  const rods = rows.map((row, index) => {
    const y = opening.y + FRAME.inset + index * rowPitch + rowPitch / 2;
    const remaining = row.denominator - row.value;
    const done = Array.from({ length: row.value }, (_, bead) => ({ x: opening.x + bead * BEAD.pitch + BEAD.pitch / 2, done: true, fifth: (bead + 1) % BEAD.group === 0 }));
    const rest = Array.from({ length: remaining }, (_, bead) => ({
      x: opening.x + rodLength - (remaining - bead) * BEAD.pitch + BEAD.pitch / 2, done: false, fifth: (row.value + bead + 1) % BEAD.group === 0,
    }));
    return { y, beads: [...done, ...rest], label: labels[index], count: counts[index] };
  });

  const legend = [
    { tone: "done", item: measureLegendItem({ label: valueLabel }, { size: "sm", maxWidth: KEY.maxWidth, measureText }) },
    { tone: "rest", item: measureLegendItem({ label: remainingLabel }, { size: "sm", maxWidth: KEY.maxWidth, measureText }) },
  ];
  const note = wrapLines(localize("{0}. Every fifth bead on a rod is darker.", [unit ? localize("Counted in {0}, one bead each", [unit]) : localize("One bead per unit")]), { style: TYPE_SCALE.small, maxWidth: KEY.noteWidth, measureText });
  const keyHeight = Math.max(note.height, ...legend.map(({ item }) => item.height));
  const keyTop = frame.y + frame.height + KEY.top;
  let cursor = frame.x;
  const legendItems = legend.map(({ tone, item }) => {
    const x = cursor;
    cursor = x + item.width + KEY.gap;
    return { tone, item, x, y: roundCoordinate(keyTop + (keyHeight - item.height) / 2) };
  });
  const keyRight = cursor + note.width;

  return {
    width: evenCeil(Math.max(frame.x + frame.width + LABEL.gap + countWidth, keyRight) + PADDING),
    height: evenCeil(keyTop + keyHeight + PADDING),
    frame, opening, rods, legendItems,
    note: { textLines: note, x: cursor, y: roundCoordinate(keyTop + (keyHeight - note.height) / 2) },
  };
}

// A bead is two cones meeting at a ridge, round about the rod: each face runs from a lit band below its top edge to a
// shaded underside, and the face turned from the light is darker.
function beadFaces(base, light, dark) {
  const face = (tilt) => {
    const tone = tilt >= 0 ? mixHex(base, light, tilt) : mixHex(base, dark, -tilt);
    return [[0, mixHex(tone, light, 0.18)], [0.24, mixHex(tone, light, 0.62)], [0.56, tone], [1, mixHex(tone, dark, 0.38)]];
  };
  const halfWidth = BEAD.width / 2, ridge = BEAD.ridge / 2;
  return [
    { x: -halfWidth, width: halfWidth - ridge, stops: face(0.1) },
    { x: -ridge, width: BEAD.ridge, stops: face(0.34) },
    { x: ridge, width: halfWidth - ridge, stops: face(-0.2) },
  ];
}

const gradientId = (stops) => scopedId("abacus-shade", stops.map(([, color]) => color));

function VerticalGradient({ stops, from, to }) {
  return <linearGradient id={gradientId(stops)} gradientUnits="userSpaceOnUse" x1={0} y1={from} x2={0} y2={to}>
    {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
  </linearGradient>;
}

function Bead({ x, y, faces, clipId, glint }) {
  const halfHeight = BEAD.height / 2;
  return <g transform={`translate(${roundCoordinate(x)} ${roundCoordinate(y)})`}>
    <g clipPath={`url(#${clipId})`}>
      {faces.map(({ x: faceX, width, stops }) => <rect key={faceX} x={faceX} y={-halfHeight} width={width} height={BEAD.height} fill={`url(#${gradientId(stops)})`} />)}
      <rect x={-BEAD.ridge / 2} y={-halfHeight + 5} width={1} height={11} fill={glint} opacity={0.55} />
    </g>
  </g>;
}

function Frame({ frame, opening, tones, clipId }) {
  const { x, y, width, height } = frame, right = x + width, bottom = y + height;
  const inner = { left: opening.x, top: opening.y, right: opening.x + opening.width, bottom: opening.y + opening.height };
  const beam = (points, fill) => <polygon points={points.map((point) => point.join(",")).join(" ")} fill={fill} />;
  return <g>
    <g clipPath={`url(#${clipId})`}>
      {beam([[x, y], [right, y], [inner.right, inner.top], [inner.left, inner.top]], tones.top)}
      {beam([[x, y], [inner.left, inner.top], [inner.left, inner.bottom], [x, bottom]], tones.left)}
      {beam([[right, y], [right, bottom], [inner.right, inner.bottom], [inner.right, inner.top]], tones.right)}
      {beam([[x, bottom], [inner.left, inner.bottom], [inner.right, inner.bottom], [right, bottom]], tones.bottom)}
      <rect x={x} y={y} width={width} height={1.5} fill={tones.glint} opacity={0.6} />
    </g>
    <rect x={inner.left} y={inner.top - FRAME.lip} width={opening.width} height={FRAME.lip} fill={tones.bottom} />
    <rect x={inner.left - FRAME.lip} y={inner.top - FRAME.lip} width={FRAME.lip} height={opening.height + FRAME.lip} fill={tones.right} />
    <rect x={inner.right} y={inner.top} width={FRAME.lip} height={opening.height} fill={tones.top} />
    <rect x={inner.left} y={inner.bottom} width={opening.width + FRAME.lip} height={FRAME.lip} fill={tones.glint} opacity={0.7} />
  </g>;
}

export function AbacusBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const [light, dark] = theme.mode === "dark" ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const { frame, opening, rods } = layout;

  const panel = mixHex(colors.edge, colors.surface, 0.4);
  const shadow = mixHex(panel, dark, 0.13);
  const neutral = mixHex(colors.line, colors.muted, 0.08);
  const beadTones = {
    done: beadFaces(accent, light, dark),
    doneFifth: beadFaces(mixHex(accent, dark, 0.34), light, dark),
    rest: beadFaces(neutral, light, dark),
    restFifth: beadFaces(mixHex(neutral, colors.muted, 0.5), light, dark),
  };
  const toneOf = (bead) => beadTones[`${bead.done ? "done" : "rest"}${bead.fifth ? "Fifth" : ""}`];
  const frameBase = mixHex(colors.line, colors.muted, 0.42);
  const frameTones = {
    top: mixHex(frameBase, light, 0.42), left: mixHex(frameBase, light, 0.18), right: mixHex(frameBase, dark, 0.1), bottom: mixHex(frameBase, dark, 0.24), glint: light,
  };
  const rodStops = [[0, mixHex(colors.line, light, 0.6)], [0.45, colors.line], [1, mixHex(colors.muted, colors.line, 0.25)]];
  const half = ROD.thickness / 2;
  const beadClip = scopedId("abacus-bead", [BEAD.width, BEAD.height]);
  const frameClip = scopedId("abacus-frame", [frame.x, frame.y, frame.width, frame.height]);
  const faceSets = Object.values(beadTones).flat();

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <defs>
      <clipPath id={beadClip}><path d={BEAD_OUTLINE} /></clipPath>
      <clipPath id={frameClip}><rect x={frame.x} y={frame.y} width={frame.width} height={frame.height} rx={FRAME.radius} /></clipPath>
      {[...new Map(faceSets.map(({ stops }) => [gradientId(stops), stops])).values()].map((stops) => <VerticalGradient key={gradientId(stops)} stops={stops} from={-BEAD.height / 2} to={BEAD.height / 2} />)}
      <VerticalGradient stops={rodStops} from={-half} to={half} />
    </defs>
    <rect x={opening.x} y={opening.y} width={opening.width} height={opening.height} fill={panel} />
    <rect x={opening.x} y={opening.y} width={opening.width} height={SHADOW.recess} fill={shadow} />
    <rect x={opening.x} y={opening.y} width={SHADOW.recess - 1} height={opening.height} fill={shadow} />
    {rods.map(({ y, beads }) => <g key={y}>
      <rect x={opening.x} y={y + SHADOW.rod} width={opening.width} height={ROD.thickness - 1} fill={shadow} />
      {beads.map((bead) => <path key={bead.x} d={BEAD_OUTLINE} transform={`translate(${roundCoordinate(bead.x + SHADOW.x)} ${roundCoordinate(y + SHADOW.y)})`} fill={shadow} />)}
    </g>)}
    {rods.map(({ y, beads, label, count }) => <g key={y}>
      <rect x={0} y={-half} width={opening.width} height={ROD.thickness} transform={`translate(${opening.x} ${roundCoordinate(y)})`} fill={`url(#${gradientId(rodStops)})`} />
      {beads.map((bead) => <Bead key={bead.x} x={bead.x} y={y} faces={toneOf(bead)} clipId={beadClip} glint={light} />)}
      <TextLines textLines={label} x={frame.x - LABEL.gap} y={roundCoordinate(y - label.height / 2)} anchor="end" textColor={colors.strong} />
      <TextLines textLines={count} x={frame.x + frame.width + LABEL.gap} y={roundCoordinate(y - count.height / 2)} textColor={colors.strong} />
    </g>)}
    <Frame frame={frame} opening={opening} tones={frameTones} clipId={frameClip} />
    {layout.legendItems.map(({ tone, item, x, y }) => <LegendItem key={tone} legendItem={item} x={x} y={y} color={tone === "done" ? accent : neutral} swatchBorder={tone === "rest"} />)}
    <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} />
  </g>;
}
