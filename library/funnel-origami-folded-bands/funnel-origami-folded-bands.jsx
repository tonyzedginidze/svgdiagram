import React from "react";
import {
  englishLabels,
  SOLID_FACE_RADIUS, StableIcon, StyleShape, Surface, TYPE_SCALE, TextLines, amountFormatter, countShareText, evenCeil, interiorLabelPoint, itemColors,
  mixHex, rampColors, roundCoordinate, styleGeometry, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Each band is a paper strip lying on a floor seen from above and the front: its depth recedes up and to the left, lean
// px left for every px up, so every crease runs from the front edge up-left to the back edge. thickness is the paper's
// cut edge under its front edge, gap the quiet floor left between one band's edge and the next band's back edge.
const PAPER = Object.freeze({ lean: 0.45, thickness: 6, gap: 8 });
// The mountain fold: the strip climbs at rise px up per px across over a crease, turns at the peak and drops at fall back
// to the floor. Fall stays below 1 / lean, so the shaded face still turns toward the viewer. Heights are schematic: the
// front band folds front px high and every band behind it step px higher, so the peaks nest inside one another.
const FOLD = Object.freeze({ rise: 0.8, fall: 1.05, front: 64, step: 30 });
// The faces under the shared light from the upper left: the climbing face lit toward the theme's light role, the
// dropping face shaded toward its dark role, the cut edge deeper, and the hollow under the fold deepest.
const SHADE = Object.freeze({ lit: 0.36, shaded: 0.24, edge: 0.4, hollow: 0.58, faintest: 0.5 });
// Text inside an exit strip: pad px from its edges, gap px between the title column and the count.
const STRIP = Object.freeze({ padX: 14, padY: 8, gap: 18, titleWidth: 168, rateGap: 1 });
// The flat run of every band before its first crease: at least entry px, and long enough for the key above it.
const ENTRY = Object.freeze({ length: 96 });
// The bare stage icon printed on the lit face, size px square, with pad px of face kept clear around it.
const ICON = Object.freeze({ size: 28, pad: 3 });
// The key above the back band's entry run: its inner pad, the token column, row gaps, the wrap width of its text, its
// gap above the strip and the clearance it keeps from the lit face.
const KEY = Object.freeze({ pad: 10, tokenGap: 8, rowGap: 6, textWidth: 176, gap: 14, clearance: 16, note: "Schematic shape" });
// The lit rim along each front edge and peak crease.
const RIM = Object.freeze({ width: 1, opacity: 0.7 });

const add = ([x, y], [dx, dy], scale = 1) => [x + dx * scale, y + dy * scale];
const rounded = (points) => points.map((point) => point.map(roundCoordinate));
const toPoints = (points) => points.map((point) => point.join(",")).join(" ");

// The polyline's edge pushed distance px to the side under it (down for a rightward run), each corner mitred.
function underEdge(points, distance) {
  const normals = points.slice(1).map((point, index) => {
    const [dx, dy] = [point[0] - points[index][0], point[1] - points[index][1]], length = Math.hypot(dx, dy);
    return [-dy / length, dx / length];
  });
  return points.map((point, index) => {
    const before = normals[Math.max(0, index - 1)], after = normals[Math.min(normals.length - 1, index)];
    const scale = distance / (1 + before[0] * after[0] + before[1] * after[1]);
    return add(point, [before[0] + after[0], before[1] + after[1]], scale);
  });
}

// One band's visible paper: the front-edge profile (in, foot, peak, foot, out), the four top faces between it and the
// back edge, the cut edge under the profile, the exit end's cut, and the hollow the fold leaves over the floor.
function foldedBand({ start, foot, height, end, floor, shift, depth }) {
  const page = ([x, y]) => [x + shift, y + floor];
  const peak = foot + height / FOLD.rise, drop = peak + height / FOLD.fall;
  const front = [[start, 0], [foot, 0], [peak, -height], [drop, 0], [end, 0]].map(page);
  const back = front.map((point) => add(point, depth));
  const face = (index) => rounded([front[index], front[index + 1], back[index + 1], back[index]]);
  const under = underEdge(front, PAPER.thickness);
  return {
    front: rounded(front),
    entry: face(0), lit: face(1), shaded: face(2), exit: face(3),
    edge: rounded([...front, ...[...under].reverse()]),
    end: rounded([front[4], back[4], add(back[4], [0, PAPER.thickness]), under[4]]),
    hollow: rounded(under.slice(1, 4)),
    crease: rounded([front[2], back[2]]),
  };
}

export function layoutOrigamiFunnel({ stages, countLabel, rateLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const counts = stages.map((stage) => stage.count), format = amountFormatter(counts, undefined, localize.language);
  const texts = stages.map((stage, index) => {
    const title = wrapLines(stage.title, { style: TYPE_SCALE.bodyStrong, maxWidth: STRIP.titleWidth, measureText });
    const rate = index ? wrapLines(countShareText(stage.count, stages[index - 1].count, localize.language), { style: TYPE_SCALE.small, maxWidth: STRIP.titleWidth, measureText }) : undefined;
    const count = wrapLines(format(stage.count), { style: TYPE_SCALE.title, maxWidth: STRIP.titleWidth, measureText });
    const height = title.height + (rate ? STRIP.rateGap + rate.height : 0);
    return { title, rate, count, height };
  });
  const titleColumn = Math.max(...texts.map((text) => Math.max(text.title.width, text.rate?.width ?? 0)));
  const countColumn = Math.max(...texts.map((text) => text.count.width));
  const content = titleColumn + STRIP.gap + countColumn;
  const height = evenCeil(Math.max(...texts.map((text) => Math.max(text.height, text.count.height))) + STRIP.padY * 2);
  const depth = [-PAPER.lean * height, -height];
  const pitch = height + PAPER.thickness + PAPER.gap, shift = PAPER.lean * pitch;
  // Every band's climbing face lies parallel to the one behind it, its back edge the same quiet gap under that band's cut
  // edge as on the flat runs: feet step by footStep while the band drops by one pitch and moves right by one shift.
  const slant = Math.hypot(1, FOLD.rise);
  const footStep = (PAPER.thickness + PAPER.gap) * (slant - 1 - FOLD.rise * PAPER.lean) / FOLD.rise;

  const key = [
    { token: wrapLines("#", { style: TYPE_SCALE.title, maxWidth: STRIP.titleWidth, measureText }), text: countLabel },
    { token: wrapLines("%", { style: TYPE_SCALE.smallStrong, maxWidth: STRIP.titleWidth, measureText }), text: rateLabel },
  ];
  const tokenWidth = Math.max(...key.map((row) => row.token.width));
  const keyRows = key.map((row) => {
    const text = wrapLines(row.text, { style: TYPE_SCALE.small, maxWidth: KEY.textWidth, measureText });
    return { ...row, label: text, height: Math.max(row.token.height, text.height) };
  });
  const note = wrapLines(localize(KEY.note), { style: TYPE_SCALE.small, maxWidth: KEY.textWidth, measureText });
  const keyWidth = KEY.pad * 2 + tokenWidth + KEY.tokenGap + Math.max(note.width, ...keyRows.map((row) => row.label.width));
  const keyHeight = KEY.pad * 2 + keyRows.reduce((sum, row) => sum + row.height + KEY.rowGap, 0) + note.height;
  const foot = Math.max(ENTRY.length, keyWidth + KEY.clearance - KEY.gap / FOLD.rise);

  const n = stages.length;
  const shapes = stages.map((_, index) => ({ foot: foot + index * footStep, height: FOLD.front + FOLD.step * (n - 1 - index) }));
  // Every exit strip runs to one shared world end, far enough that each holds its text clear of its slanted ends.
  const reach = PAPER.lean * (height - STRIP.padY);
  const end = Math.max(...shapes.map(({ foot: at, height: fold }) => at + fold / FOLD.rise + fold / FOLD.fall + STRIP.padX * 2 + content + reach)) + 2;
  const bands = shapes.map(({ foot: at, height: fold }, index) => foldedBand({ start: 0, foot: at, height: fold, end, floor: index * pitch, shift: index * shift, depth }));

  const placed = bands.map((band, index) => {
    const pole = interiorLabelPoint([[band.lit]]);
    if (pole.clearance < ICON.size / Math.SQRT2 + ICON.pad) throw new Error(`Stage ${index + 1}'s lit face is too small for its icon`);
    const [right, floor] = band.front[4];
    const textRight = roundCoordinate(right - reach - STRIP.padX), textLeft = roundCoordinate(textRight - content);
    if (textLeft < band.front[3][0] + STRIP.padX) throw new Error(`Stage ${index + 1}'s exit strip is too short for its text`);
    const middle = floor - height / 2, text = texts[index];
    return {
      icon: [roundCoordinate(pole.x - ICON.size / 2), roundCoordinate(pole.y - ICON.size / 2)],
      title: [textLeft, roundCoordinate(middle - text.height / 2)],
      rate: text.rate && [textLeft, roundCoordinate(middle - text.height / 2 + text.title.height + STRIP.rateGap)],
      count: [textRight, roundCoordinate(middle - text.count.height / 2)],
    };
  });

  const keyBox = { x: roundCoordinate(depth[0]), y: roundCoordinate(depth[1] - KEY.gap - keyHeight), width: evenCeil(keyWidth), height: evenCeil(keyHeight) };
  let rowTop = keyBox.y + KEY.pad;
  const keyPlaced = keyRows.map((row) => {
    const top = rowTop;
    rowTop += row.height + KEY.rowGap;
    return { ...row, tokenAt: [keyBox.x + KEY.pad + tokenWidth / 2, roundCoordinate(top + (row.height - row.token.height) / 2)], labelAt: [keyBox.x + KEY.pad + tokenWidth + KEY.tokenGap, roundCoordinate(top + (row.height - row.label.height) / 2)] };
  });
  const noteAt = [keyBox.x + KEY.pad + tokenWidth + KEY.tokenGap, roundCoordinate(rowTop)];

  const ink = [...bands.flatMap((band) => [...band.edge, ...band.entry, ...band.lit, ...band.shaded, ...band.exit, ...band.end]), [keyBox.x, keyBox.y], [keyBox.x + keyBox.width, keyBox.y + keyBox.height]];
  const [left, top] = [0, 1].map((axis) => Math.min(...ink.map((point) => point[axis])));
  const [right, bottom] = [0, 1].map((axis) => Math.max(...ink.map((point) => point[axis])));
  return {
    width: evenCeil(right - left + padding * 2),
    height: evenCeil(bottom - top + padding * 2),
    origin: [roundCoordinate(padding - left), roundCoordinate(padding - top)],
    bands, placed, texts,
    key: { box: keyBox, rows: keyPlaced, note, noteAt },
  };
}

function StripText({ text, at }) {
  const { colors } = useTheme();
  return <g>
    <TextLines textLines={text.title} x={at.title[0]} y={at.title[1]} textColor={colors.strong} />
    {text.rate && <TextLines textLines={text.rate} x={at.rate[0]} y={at.rate[1]} textColor={colors.body} />}
    <TextLines textLines={text.count} x={at.count[0]} y={at.count[1]} anchor="end" textColor={colors.strong} />
  </g>;
}

function FaceIcon({ icon, at }) {
  const { colors } = useTheme();
  return <StableIcon icon={icon} x={at[0]} y={at[1]} size={ICON.size} color={colors.strong} />;
}

export function OrigamiFunnelBody({ layout, options, icons }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent, count = layout.bands.length;
  const bases = options.colors === "palette"
    ? itemColors(count, { accent, colors: "palette", palette: options.palette || colors.palette })
    : rampColors(accent, count, { faintest: SHADE.faintest, theme });
  const [light, dark] = theme.mode === "dark" ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const lit = theme.mode !== "dark";
  const { key } = layout;
  return <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
    {layout.bands.map((band, index) => {
      const base = bases[index], at = layout.placed[index];
      const fills = { lit: mixHex(base, light, SHADE.lit), shaded: mixHex(base, dark, SHADE.shaded), edge: mixHex(base, dark, SHADE.edge), hollow: mixHex(base, dark, SHADE.hollow) };
      return <g key={index}>
        <polygon points={toPoints(band.hollow)} fill={fills.hollow} />
        <StyleShape points={band.entry} color={base} treatment={paint} radius={SOLID_FACE_RADIUS} />
        <StyleShape points={band.lit} color={fills.lit} treatment={paint} radius={SOLID_FACE_RADIUS}>
          <FaceIcon icon={icons[index]} at={at.icon} />
        </StyleShape>
        <StyleShape points={band.shaded} color={fills.shaded} treatment={paint} radius={SOLID_FACE_RADIUS} />
        <StyleShape points={band.exit} color={base} treatment={paint} radius={SOLID_FACE_RADIUS}>
          <StripText text={layout.texts[index]} at={at} />
        </StyleShape>
        <polygon points={toPoints(band.edge)} fill={fills.edge} />
        <polygon points={toPoints(band.end)} fill={fills.edge} />
        {lit && [band.front, band.crease].map((run, rim) => (
          <polyline key={rim} points={toPoints(run)} fill="none" stroke={colors.surface} strokeOpacity={RIM.opacity} strokeWidth={RIM.width} strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </g>;
    })}
    <Surface x={key.box.x} y={key.box.y} width={key.box.width} height={key.box.height} />
    {key.rows.map((row, index) => <g key={index}>
      <TextLines textLines={row.token} x={row.tokenAt[0]} y={row.tokenAt[1]} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={row.label} x={row.labelAt[0]} y={row.labelAt[1]} textColor={colors.body} />
    </g>)}
    <TextLines textLines={key.note} x={key.noteAt[0]} y={key.noteAt[1]} textColor={colors.muted} />
  </g>;
}
