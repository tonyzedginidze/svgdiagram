import React from "react";
import {
  englishLabels,
  Badge, Pill, StyleShape, TYPE_SCALE, TextFitError, TextLines, amountFormatter, badgeDimensions, evenCeil, insidePolygon, itemColors, measureLines, measurePill,
  mixHex, rampColors, roundCoordinate, scopedId, sharesOf, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The pyramid is an equilateral triangle, so a strip cut parallel to its right edge and folded over its left edge turns
// exactly horizontal and keeps its width: a strip cut from base span X to X + w meets the left edge between heights
// X·sin60 and (X + w)·sin60 and becomes a row exactly w·sin60 tall. Slices and rows are one band per level.
const SIN = Math.sqrt(3) / 2;
const COT = 1 / Math.sqrt(3);
// Each row holds its text padY px clear of its upper and lower edges.
const ROW = Object.freeze({ padY: 9 });
// The text column starts inset px right of the triangle's base corner, clear of the shadow where rows leave the triangle;
// titles and descriptions wrap to maxWidth (widened up to wordCap for one long word), gap px apart, and keep right px
// clear of the value or the index block.
const TEXT = Object.freeze({ inset: 26, maxWidth: 400, wordCap: 440, gap: 2, right: 16 });
// A supplied value sits gap px right of the widest text block, right-aligned before the index block.
const VALUE = Object.freeze({ gap: 18 });
// The index number fills a darker end block padX px either side of the widest number; the block is the row's end turned
// under, shaded mix toward the theme's dark ink (lighter ground on Dark).
const INDEX = Object.freeze({ style: TYPE_SCALE.display, padX: 14, mix: 0.22, darkMix: 0.3 });
// Slice faces are the paper's front, mixed front toward the theme's surface so they read apart from the folded rows.
const FACE = Object.freeze({ front: 0.3 });
// The crease where each strip turns over the left edge is a rolled lip width px proud of the edge, shaded like a cylinder.
const LIP = Object.freeze({ width: 6 });
// Shadows: a folded flap's free edge darkens the slice face flap px below it; rows darken exit px (measured square to the
// edge) where they leave the triangle; the flap face darkens toward its crease over crease of its height. Peak opacities.
const SHADOW = Object.freeze({ flap: 7, exit: 12, crease: 0.8, flapOpacity: 0.16, exitOpacity: 0.18, creaseOpacity: 0.12 });
// Icon badges sit baseGap px above the base, margin px clear of every edge of the face that carries them.
const ICON = Object.freeze({ size: "sm", baseGap: 8, margin: 3 });
// The width note sits gap px under the base, its pills between px apart.
const NOTE = Object.freeze({ gap: 14, between: 8, scaled: "Widths to scale", schematic: "Schematic widths · order only" });
// With one accent, the base level is mixed this far toward the card surface and the apex keeps the full accent.
const RAMP = Object.freeze({ faintest: 0.55 });
// Seams between neighbouring strips.
const SEAM = Object.freeze({ width: 1.5, opacity: 0.85 });

function pointSegmentDistance([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function circleInside(center, radius, polygon) {
  return insidePolygon(center, [polygon])
    && polygon.every((point, index) => pointSegmentDistance(center, point, polygon[(index + 1) % polygon.length]) >= radius);
}

export function layoutFoldedSliceRows({ levels, unit: valueUnit, valueLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const titleStyle = styleText(options).title;
  const count = levels.length;
  const scaled = levels[0].value !== undefined;
  const icons = levels[0].icon !== undefined;
  const format = scaled ? amountFormatter(levels.map((level) => level.value), { suffix: valueUnit }, localize.language) : undefined;

  const texts = levels.map((level) => {
    const title = wrapLines(level.title, { style: titleStyle, maxWidth: TEXT.maxWidth, wordCap: TEXT.wordCap, measureText });
    const description = wrapLines(level.description, { style: TYPE_SCALE.small, maxWidth: TEXT.maxWidth, wordCap: TEXT.wordCap, measureText });
    return { title, description, width: Math.max(title.width, description.width), height: title.height + TEXT.gap + description.height };
  });
  const values = levels.map((level) => (scaled ? measureLines([format(level.value)], { style: titleStyle, measureText }) : undefined));
  const numbers = levels.map((_, index) => measureLines([String(index + 1).padStart(2, "0")], { style: INDEX.style, measureText }));
  const columnWidth = Math.max(...texts.map((text) => text.width));
  const valueWidth = scaled ? Math.max(...values.map((value) => value.width)) : 0;
  const indexWidth = evenCeil(Math.max(...numbers.map((number) => number.width)) + INDEX.padX * 2);

  // Each row's own height need; the base row also holds the first icon inside its corner triangle, whose inscribed
  // clearance at the icon's height is half the row height left above it.
  const badge = badgeDimensions(ICON.size).badgeSize, radius = badge / 2;
  const iconHeight = radius + ICON.baseGap;
  const needs = levels.map((_, index) => Math.max(texts[index].height, numbers[index].height, scaled ? values[index].height : 0) + ROW.padY * 2);
  if (icons) needs[0] = Math.max(needs[0], iconHeight + (radius + ICON.margin) * 2);
  const shares = scaled ? sharesOf(levels.map((level) => level.value)) : levels.map(() => 1 / count);
  const height = evenCeil(Math.max(...needs.map((need, index) => need / shares[index])));
  const base = height / SIN;

  let running = 0;
  const heights = [0, ...shares.map((share, index) => {
    running += share;
    return index === count - 1 ? height : roundCoordinate(height * running);
  })];
  const spans = heights.map((y) => y / SIN);
  const crease = (k) => [spans[k] / 2, heights[k]];
  const rightEdge = (y) => base - y * COT;

  const textX = base + TEXT.inset;
  const valueRight = textX + columnWidth + (scaled ? VALUE.gap + valueWidth : 0);
  const right = roundCoordinate(valueRight + TEXT.right + indexWidth);
  const indexLeft = right - indexWidth;

  const lipOffset = [-SIN * LIP.width, 0.5 * LIP.width];
  const top = Math.ceil(lipOffset[1]);
  const left = Math.ceil(-lipOffset[0]);
  const originX = padding + left, originY = padding + top;
  const at = ([x, y]) => [roundCoordinate(originX + x), roundCoordinate(originY + height - y)];
  const shift = ([x, y], [dx, dy], scale = 1) => [x + dx * scale, y + dy * scale];

  const bands = levels.map((level, index) => {
    const low = heights[index], high = heights[index + 1];
    const lower = crease(index), upper = crease(index + 1);
    const corner = [spans[index + 1] - low * COT, low];
    const face = index === 0 ? null : [[spans[index], 0], [spans[index + 1], 0], corner, lower];
    const flap = [lower, corner, upper];
    const down = [COT, -1];
    const rowHeight = high - low;
    const middle = (low + high) / 2;
    const text = texts[index];

    let iconAt;
    if (icons) {
      const center = index === 0 ? [spans[1] / 2, iconHeight] : [(spans[index] + spans[index + 1]) / 2 - iconHeight * COT, iconHeight];
      const owner = index === 0 ? flap : [face[0], face[1], shift(face[2], down, SHADOW.flap), shift(face[3], down, SHADOW.flap)];
      if (!circleInside(center, radius + ICON.margin, owner)) throw new TextFitError(`Level ${index + 1}'s icon does not fit the base of its slice`);
      iconAt = at(center).map((value) => roundCoordinate(value - radius));
    }

    const creaseMid = [(lower[0] + upper[0]) / 2, middle];
    return {
      index,
      icon: level.icon,
      face: face && face.map(at),
      flapShadow: face && [lower, corner, shift(corner, down, SHADOW.flap), shift(lower, down, SHADOW.flap)].map(at),
      flapShadowFrom: at(lower),
      flapShadowTo: at(shift(lower, [0, -1], SHADOW.flap)),
      row: [lower, [right, low], [right, high], upper].map(at),
      flap: flap.map(at),
      creaseFrom: at(creaseMid),
      creaseTo: at(shift(creaseMid, [SIN, -0.5], rowHeight * SHADOW.crease)),
      lip: [lower, upper, shift(upper, lipOffset), shift(lower, lipOffset)].map(at),
      lipFrom: at(lower),
      lipTo: at(shift(lower, lipOffset)),
      block: [[indexLeft, low], [right, low], [right, high], [indexLeft, high]].map(at),
      title: text.title,
      description: text.description,
      textAt: [roundCoordinate(originX + textX), roundCoordinate(originY + height - middle - text.height / 2)],
      descriptionY: roundCoordinate(originY + height - middle - text.height / 2 + text.title.height + TEXT.gap),
      value: values[index],
      valueAt: scaled ? [roundCoordinate(originX + valueRight), roundCoordinate(originY + height - middle - values[index].height / 2)] : undefined,
      number: numbers[index],
      numberAt: [roundCoordinate(originX + indexLeft + indexWidth / 2), roundCoordinate(originY + height - middle - numbers[index].height / 2)],
      iconAt,
    };
  });

  const sliceSeams = Array.from({ length: count - 1 }, (_, k) => [[spans[k + 1], 0], crease(k + 1)].map(at));
  const rowSeams = Array.from({ length: count - 1 }, (_, k) => [[rightEdge(heights[k + 1]), heights[k + 1]], [right, heights[k + 1]]].map(at));
  const lipSeams = Array.from({ length: count - 1 }, (_, k) => [crease(k + 1), shift(crease(k + 1), lipOffset)].map(at));
  const exitTop = heights[count - 1];
  const exitWidth = SHADOW.exit / SIN;
  const exit = {
    points: [[base, 0], [rightEdge(exitTop), exitTop], [rightEdge(exitTop) + exitWidth, exitTop], [base + exitWidth, 0]].map(at),
    from: at([base, 0]),
    to: at(shift([base, 0], [SIN, 0.5], SHADOW.exit)),
  };

  const notes = (scaled ? [localize(NOTE.scaled), valueLabel] : [localize(NOTE.schematic)]).map((label) => measurePill(label, { measureText }));
  const noteY = roundCoordinate(originY + height + NOTE.gap);
  let noteX = originX;
  const pills = notes.map((pill) => {
    const placed = { pill, x: roundCoordinate(noteX) };
    noteX += pill.width + NOTE.between;
    return placed;
  });
  const notesRight = noteX - NOTE.between;

  return {
    width: evenCeil(Math.max(originX + right, notesRight) + padding),
    height: evenCeil(noteY + Math.max(...notes.map((pill) => pill.height)) + padding),
    count,
    bands,
    sliceSeams,
    rowSeams,
    lipSeams,
    exit,
    pills,
    noteY,
  };
}

const toPoints = (points) => points.map((point) => point.join(",")).join(" ");

function Gradient({ id, from, to, stops }) {
  return <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]}>
    {stops.map(([offset, color, opacity]) => <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />)}
  </linearGradient>;
}

function RowText({ band }) {
  const { colors } = useTheme();
  return <g>
    <TextLines textLines={band.title} x={band.textAt[0]} y={band.textAt[1]} textColor={colors.strong} />
    <TextLines textLines={band.description} x={band.textAt[0]} y={band.descriptionY} textColor={colors.body} />
    {band.value && <TextLines textLines={band.value} x={band.valueAt[0]} y={band.valueAt[1]} anchor="end" textColor={colors.strong} />}
  </g>;
}

function IndexNumber({ band }) {
  const { colors } = useTheme();
  return <TextLines textLines={band.number} x={band.numberAt[0]} y={band.numberAt[1]} anchor="middle" textColor={colors.strong} />;
}

function Band({ band, color, theme, geometry }) {
  const { colors } = theme;
  const light = theme.mode !== "dark";
  const paper = { ...geometry, options: { ...geometry.options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const front = mixHex(color, colors.surface, FACE.front);
  const ink = colors.strong;
  const flapShadowId = scopedId("slice-flap-shadow", [band.index, ...band.flapShadowFrom, ...band.flapShadowTo, ink]);
  const creaseId = scopedId("slice-crease", [band.index, ...band.creaseFrom, ...band.creaseTo, ink]);
  const lipId = scopedId("slice-lip", [band.index, ...band.lipFrom, ...band.lipTo, color, ink, colors.surface]);
  return <g>
    <defs>
      {light && band.face && <Gradient id={flapShadowId} from={band.flapShadowFrom} to={band.flapShadowTo} stops={[[0, ink, SHADOW.flapOpacity], [1, ink, 0]]} />}
      {light && <Gradient id={creaseId} from={band.creaseFrom} to={band.creaseTo} stops={[[0, ink, SHADOW.creaseOpacity], [1, ink, 0]]} />}
      <Gradient id={lipId} from={band.lipFrom} to={band.lipTo} stops={light
        ? [[0, mixHex(color, ink, 0.14), 1], [0.45, mixHex(color, colors.surface, 0.55), 1], [1, mixHex(color, ink, 0.06), 1]]
        : [[0, mixHex(color, colors.surface, 0.2), 1], [1, mixHex(color, colors.surface, 0.2), 1]]} />
    </defs>
    {band.face && <StyleShape points={band.face} color={front} treatment={paper} radius={0} light="upright" />}
    {light && band.face && <polygon points={toPoints(band.flapShadow)} fill={`url(#${flapShadowId})`} />}
    <StyleShape points={band.row} color={color} treatment={paper} radius={0}>
      <RowText band={band} />
    </StyleShape>
    {light && <polygon points={toPoints(band.flap)} fill={`url(#${creaseId})`} />}
    <polygon points={toPoints(band.lip)} fill={`url(#${lipId})`} />
  </g>;
}

export function FoldedSliceRowsBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const light = theme.mode !== "dark";
  const accent = options.accent ?? colors.accent;
  const palette = options.colors === "palette";
  const fills = palette
    ? itemColors(layout.count, { colors: "palette", accent, palette: options.palette || colors.palette })
    : rampColors(accent, layout.count, { faintest: RAMP.faintest, theme });
  const badgeColors = palette ? fills : fills.map(() => accent);
  const geometry = styleGeometry(options);
  const paper = { ...geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const exitId = scopedId("slice-exit-shadow", [...layout.exit.from, ...layout.exit.to, colors.strong]);
  const seam = (points, key) => <line key={key} x1={points[0][0]} y1={points[0][1]} x2={points[1][0]} y2={points[1][1]} stroke={colors.surface} strokeWidth={SEAM.width} strokeOpacity={SEAM.opacity} />;

  return <g>
    {layout.bands.map((band) => <Band key={`band-${band.index}`} band={band} color={fills[band.index]} theme={theme} geometry={geometry} />)}
    {light && <g>
      <defs><Gradient id={exitId} from={layout.exit.from} to={layout.exit.to} stops={[[0, colors.strong, SHADOW.exitOpacity], [1, colors.strong, 0]]} /></defs>
      <polygon points={toPoints(layout.exit.points)} fill={`url(#${exitId})`} />
    </g>}
    {layout.bands.map((band) => (
      <StyleShape key={`index-${band.index}`} points={band.block} color={light ? mixHex(fills[band.index], colors.strong, INDEX.mix) : mixHex(fills[band.index], colors.surface, INDEX.darkMix)} treatment={paper} radius={0}>
        <IndexNumber band={band} />
      </StyleShape>
    ))}
    {layout.sliceSeams.map((points, index) => seam(points, `slice-seam-${index}`))}
    {layout.rowSeams.map((points, index) => seam(points, `row-seam-${index}`))}
    {layout.lipSeams.map((points, index) => seam(points, `lip-seam-${index}`))}
    {layout.bands.filter((band) => band.iconAt).map((band) => (
      <Badge key={`icon-${band.index}`} icon={band.icon} size={ICON.size} x={band.iconAt[0]} y={band.iconAt[1]} color={badgeColors[band.index]} />
    ))}
    {layout.pills.map(({ pill, x }, index) => <Pill key={`note-${index}`} pill={pill} x={x} y={layout.noteY} color={colors.muted} variant="outline" />)}
  </g>;
}
