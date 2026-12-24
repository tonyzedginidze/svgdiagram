import React from "react";
import {
  englishLabels,
  Surface, TYPE_SCALE, TextLines, amountFormatter, centeredBaseline, evenCeil, measureLines, mixHex, roundCoordinate, scopedId, seriesColors, styleGeometry, styleText, sumAmounts,
  useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Marbles pack in staggered rows a row pitch of a diameter apart, columns per row chosen so the packed body comes
// closest to aspect (height over width), preferring full rows; the diameter spreads a row over span px, within min and max.
const MARBLE = Object.freeze({ span: 116, min: 14, max: 24, row: Math.sqrt(3) / 2, aspect: 1.3, columns: [3, 8], unevenPenalty: 0.2 });
// The jar: the gap between marbles and glass, room above a full jar's top row, glass wall and floor thickness, tilt (the
// depth of every ellipse as a share of its half-width), the shoulder's height, the neck's half-width as a share of the
// body's and its height, and the lip's overhang and height.
const JAR = Object.freeze({ inset: 3, headroom: 6, wall: 4, floor: 8, tilt: 0.16, shoulder: 30, neck: 0.74, neckHeight: 6, lipOverhang: 4, lipHeight: 8 });
// Glass highlights as shares of the inner half-width from the left wall, each a strip width wide at an opacity.
const HIGHLIGHTS = Object.freeze([{ at: 0.14, width: 6, opacity: 0.5 }, { at: 0.3, width: 2, opacity: 0.4 }, { at: 1.8, width: 3, opacity: 0.3 }]);
const SHADOW = Object.freeze({ spread: 8, depth: 4, drop: 2, opacity: 0.1 });
// A jar's column: its least text width and the gap between columns.
const COLUMN = Object.freeze({ width: 150, gap: 26 });
// Text under a jar: its gap below the shadow, the gaps between lines, the gap between count and capacity, and the
// category counts as small marbles of diameter chip, chipGap from their number, entryGap apart.
const TEXT = Object.freeze({ gap: 12, lineGap: 3, countGap: 4, chip: 10, chipGap: 4, entryGap: 10 });
// The key under every column: its gap below the tallest text, a marble's diameter, its gap to the name, the gap between
// entries and rows.
const KEY = Object.freeze({ gap: 18, marble: 12, textGap: 6, entryGap: 18, rowGap: 6 });

const point = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

// Columns per row and the diameter: every row of a multi-row packing staggers half a diameter, so it spans half a
// marble more than its columns.
function packing(marbles) {
  const [fewest, most] = MARBLE.columns;
  const best = Array.from({ length: most - fewest + 1 }, (_, index) => fewest + index).map((columns) => {
    const rows = Math.ceil(marbles / columns), across = rows > 1 ? columns + 0.5 : columns, high = (rows - 1) * MARBLE.row + 1;
    return { columns, rows, across, high, score: Math.abs(Math.log(high / across / MARBLE.aspect)) + (marbles % columns ? MARBLE.unevenPenalty : 0) };
  }).reduce((winner, entry) => (entry.score < winner.score ? entry : winner));
  const diameter = Math.min(MARBLE.max, Math.max(MARBLE.min, 2 * Math.round(MARBLE.span / best.across / 2)));
  return { ...best, diameter };
}

// Each socket's center from the inner floor's left wall, filled from the bottom row left to right.
function sockets(marbles, { columns, rows, diameter }) {
  return Array.from({ length: marbles }, (_, index) => {
    const row = Math.floor(index / columns), column = index % columns;
    return { x: diameter / 2 + column * diameter + (rows > 1 && row % 2 ? diameter / 2 : 0), y: -(diameter / 2 + row * diameter * MARBLE.row) };
  });
}

function jarShape({ inner, rows, high, diameter }) {
  const half = inner / 2 + JAR.inset, glass = half + JAR.wall, neck = Math.round(glass * JAR.neck), lip = neck + JAR.lipOverhang;
  const body = Math.ceil(high * diameter + JAR.headroom);
  return { half, glass, neck, lip, body, rows, ry: roundCoordinate(half * JAR.tilt), glassRy: roundCoordinate(glass * JAR.tilt), lipRy: roundCoordinate(lip * JAR.tilt) };
}

// The glass silhouette: rounded floor, straight walls up to the body's top, a curved shoulder into the neck.
function glassOutline(cx, shape, { bodyTop, neckTop, shoulderTop, glassBottom }) {
  const left = cx - shape.glass, right = cx + shape.glass;
  return `M${point(left, glassBottom)}A${shape.glass} ${shape.glassRy} 0 0 0 ${point(right, glassBottom)}L${point(right, bodyTop)}`
    + `C${point(right, bodyTop - JAR.shoulder * 0.62)} ${point(cx + shape.neck, bodyTop - JAR.shoulder * 0.5)} ${point(cx + shape.neck, shoulderTop)}`
    + `L${point(cx + shape.neck, neckTop)}L${point(cx - shape.neck, neckTop)}L${point(cx - shape.neck, shoulderTop)}`
    + `C${point(cx - shape.neck, bodyTop - JAR.shoulder * 0.5)} ${point(left, bodyTop - JAR.shoulder * 0.62)} ${point(left, bodyTop)}Z`;
}

function lipSide(cx, shape, top) {
  const { lip, lipRy } = shape;
  return `M${point(cx - lip, top)}L${point(cx - lip, top + JAR.lipHeight)}A${lip} ${lipRy} 0 0 0 ${point(cx + lip, top + JAR.lipHeight)}L${point(cx + lip, top)}A${lip} ${lipRy} 0 0 1 ${point(cx - lip, top)}Z`;
}

// Entries of width w laid in centered rows no wider than maxWidth, gap apart.
function flowCentered(widths, { maxWidth, gap }) {
  const rows = [];
  widths.forEach((width, index) => {
    const row = rows.at(-1);
    if (row && row.width + gap + width <= maxWidth) {
      row.items.push({ index, offset: row.width + gap });
      row.width += gap + width;
    } else rows.push({ width, items: [{ index, offset: 0 }] });
  });
  return rows;
}

export function layoutMarbleJars({ unit, capacity, markValue, series, groups }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const totals = groups.map((group) => sumAmounts(group.values));
  const format = amountFormatter([capacity, markValue, ...totals, ...groups.flatMap((group) => group.values)], undefined, localize.language);
  const marbles = capacity / markValue;
  const pack = packing(marbles);
  const inner = pack.across * pack.diameter;
  const shape = jarShape({ inner, rows: pack.rows, high: pack.high, diameter: pack.diameter });
  const slots = sockets(marbles, pack);

  const lipTop = padding + shape.lipRy, neckTop = lipTop + JAR.lipHeight, shoulderTop = neckTop + JAR.neckHeight, bodyTop = shoulderTop + JAR.shoulder;
  const baseY = bodyTop + shape.body, glassBottom = baseY + JAR.floor;
  const levels = { lipTop, neckTop, shoulderTop, bodyTop, baseY, glassBottom };
  const textTop = roundCoordinate(glassBottom + shape.glassRy + SHADOW.depth + TEXT.gap);

  const widthFor = (text, textStyle) => wordFitWidth(text, textStyle, { maxWidth: COLUMN.width, wordCap: Infinity, measureText });
  const line = (text, textStyle) => measureLines([text], { style: textStyle, measureText });
  const capacityText = localize("of {0} {1}", [format(capacity), unit]);
  const countWidths = totals.map((total) => line(format(total), TYPE_SCALE.bodyStrong).width + TEXT.countGap);
  const captionWidths = groups.flatMap(({ name, description }) => [widthFor(name, style.title), description ? widthFor(description, TYPE_SCALE.small) : 0]);
  const capacityWord = wordFitWidth(capacityText, TYPE_SCALE.small, { maxWidth: 1, wordCap: Infinity, measureText });
  const columnWidth = evenCeil(Math.max(COLUMN.width, 2 * (shape.glass + SHADOW.spread), ...captionWidths, Math.max(...countWidths) + capacityWord));
  const columns = groups.map((group, index) => {
    const left = padding + index * (columnWidth + COLUMN.gap), cx = roundCoordinate(left + columnWidth / 2);
    const floorLeft = cx - inner / 2;
    const kinds = group.values.flatMap((value, seriesIndex) => Array.from({ length: value / markValue }, () => seriesIndex));
    const marbleSlots = slots.map((slot, slotIndex) => {
      return { x: roundCoordinate(floorLeft + slot.x), y: roundCoordinate(baseY + slot.y), seriesIndex: slotIndex < kinds.length ? kinds[slotIndex] : null };
    });

    const name = wrapLines(group.name, { style: style.title, maxWidth: columnWidth, measureText });
    const count = line(format(totals[index]), TYPE_SCALE.bodyStrong);
    const of = wrapLines(capacityText, { style: TYPE_SCALE.small, maxWidth: columnWidth - count.width - TEXT.countGap, measureText });
    const countWidth = count.width + TEXT.countGap + of.width;
    const nameBottom = textTop + name.height + TEXT.lineGap;
    const countHeight = Math.max(count.height, of.height);
    const countLeft = roundCoordinate(cx - countWidth / 2);
    // The capacity text's first baseline sits on the count's baseline.
    const ofTop = roundCoordinate(nameBottom + centeredBaseline(0, count.style) - centeredBaseline(0, of.style));

    let cursor = nameBottom + countHeight + TEXT.lineGap;
    const chips = [];
    if (series.length > 1) {
      const texts = group.values.map((value) => line(format(value), TYPE_SCALE.small));
      const rows = flowCentered(texts.map((text) => TEXT.chip + TEXT.chipGap + text.width), { maxWidth: columnWidth, gap: TEXT.entryGap });
      rows.forEach((row) => {
        row.items.forEach((item) => chips.push({ seriesIndex: item.index, text: texts[item.index], x: roundCoordinate(cx - row.width / 2 + item.offset), top: cursor }));
        cursor += TYPE_SCALE.small.lineSpacing;
      });
      cursor += TEXT.lineGap;
    }
    const description = group.description === undefined ? null : wrapLines(group.description, { style: TYPE_SCALE.small, maxWidth: columnWidth, measureText });
    const descriptionTop = cursor;
    if (description) cursor += description.height;
    return {
      index, cx, slots: marbleSlots, name, nameTop: textTop, count, of, countLeft, countTop: nameBottom, ofTop, chips, description, descriptionTop, bottom: cursor,
      outline: glassOutline(cx, shape, levels), lip: lipSide(cx, shape, lipTop),
    };
  });

  const contentWidth = groups.length * columnWidth + (groups.length - 1) * COLUMN.gap;
  const keyTop = roundCoordinate(Math.max(...columns.map((column) => column.bottom)) + KEY.gap);
  const keyNames = series.map((entry) => line(entry.name, TYPE_SCALE.smallStrong));
  const keyRows = flowCentered(keyNames.map((text) => KEY.marble + KEY.textGap + text.width), { maxWidth: contentWidth, gap: KEY.entryGap });
  const keyEntries = keyRows.flatMap((row, rowIndex) => row.items.map((item) => ({
    seriesIndex: item.index, text: keyNames[item.index], x: roundCoordinate(padding + contentWidth / 2 - row.width / 2 + item.offset),
    top: keyTop + rowIndex * (TYPE_SCALE.smallStrong.lineSpacing + KEY.rowGap),
  })));
  const noteTop = keyTop + keyRows.length * (TYPE_SCALE.smallStrong.lineSpacing + KEY.rowGap);
  const note = wrapLines(localize("Each marble = {0} of the {1} {2} a jar holds", [format(markValue), format(capacity), unit]), { style: TYPE_SCALE.small, maxWidth: contentWidth, measureText });

  return {
    width: evenCeil(contentWidth + padding * 2),
    height: evenCeil(noteTop + note.height + padding),
    radius: roundCoordinate(pack.diameter / 2), seriesCount: series.length, shape, levels, columns, keyEntries, note, noteTop, noteX: roundCoordinate(padding + contentWidth / 2),
  };
}

// Light from the upper left: a lit crown falling off to a shaded rim, so each marble reads as a glossy sphere.
function MarbleGradient({ id, stops }) {
  return <radialGradient id={id} cx="0.4" cy="0.36" r="0.68" fx="0.32" fy="0.26">
    {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
  </radialGradient>;
}

function Marble({ x, y, r, gradient, outline, shine }) {
  return <g>
    <circle cx={x} cy={y} r={roundCoordinate(r - 0.4)} fill={`url(#${gradient})`} stroke={outline} strokeWidth={0.8} />
    <ellipse cx={roundCoordinate(x - r * 0.34)} cy={roundCoordinate(y - r * 0.42)} rx={roundCoordinate(r * 0.3)} ry={roundCoordinate(r * 0.17)}
      transform={`rotate(-30 ${roundCoordinate(x - r * 0.34)} ${roundCoordinate(y - r * 0.42)})`} fill={shine} fillOpacity={0.7} />
  </g>;
}

function Jar({ column, layout, gradients, outlines, ink, dark }) {
  const { colors } = useTheme();
  const { shape, levels, radius } = layout;
  const { cx } = column;
  const glassEdge = mixHex(colors.edge, colors.muted, 0.4);
  const top = levels.bodyTop - JAR.shoulder * 0.2;
  return <g>
    {!dark && <ellipse cx={cx} cy={levels.glassBottom + SHADOW.drop} rx={shape.glass + SHADOW.spread} ry={shape.glassRy + SHADOW.depth} fill={colors.strong} fillOpacity={SHADOW.opacity} />}
    <path d={column.outline} fill={colors.surface} fillOpacity={0.6} />
    <ellipse cx={cx} cy={levels.baseY} rx={shape.half} ry={shape.ry} fill={mixHex(colors.surface, colors.edge, 0.5)} />
    <ellipse cx={cx} cy={levels.neckTop} rx={shape.neck - 1} ry={roundCoordinate((shape.neck - 1) * JAR.tilt)} fill={mixHex(colors.soft, colors.edge, 0.6)} />

    {column.slots.map((slot, index) => (slot.seriesIndex === null
      ? <circle key={index} cx={slot.x} cy={slot.y} r={roundCoordinate(radius - 2)} fill="none" stroke={colors.line} strokeWidth={1} strokeDasharray="2 2.5" />
      : <Marble key={index} x={slot.x} y={slot.y} r={radius} gradient={gradients[slot.seriesIndex]} outline={outlines[slot.seriesIndex]} shine={colors.surface} />))}

    {HIGHLIGHTS.map((strip, index) => <rect key={index} x={roundCoordinate(cx - shape.half + shape.half * strip.at - strip.width / 2)} y={roundCoordinate(top)} width={strip.width}
      height={roundCoordinate(levels.baseY - top - shape.ry)} rx={strip.width / 2} fill={colors.surface} fillOpacity={dark ? strip.opacity / 2 : strip.opacity} />)}
    <path d={`M${point(cx - shape.half, levels.bodyTop)}L${point(cx - shape.half, levels.baseY)}A${shape.half} ${shape.ry} 0 0 0 ${point(cx + shape.half, levels.baseY)}L${point(cx + shape.half, levels.bodyTop)}`}
      fill="none" stroke={glassEdge} strokeOpacity={0.5} strokeWidth={1} />
    <path d={column.outline} fill="none" stroke={glassEdge} strokeWidth={1.6} strokeLinejoin="round" />

    <path d={column.lip} fill={mixHex(colors.surface, colors.edge, 0.35)} stroke={glassEdge} strokeWidth={1.2} />
    <ellipse cx={cx} cy={levels.lipTop} rx={shape.lip} ry={shape.lipRy} fill={colors.surface} stroke={glassEdge} strokeWidth={1.2} />
    <ellipse cx={cx} cy={levels.lipTop} rx={shape.neck - 1} ry={roundCoordinate((shape.neck - 1) * JAR.tilt)} fill={mixHex(colors.soft, ink, 0.12)} stroke={glassEdge} strokeWidth={1} />
  </g>;
}

export function MarbleJarsBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.soft : colors.strong;
  const tones = seriesColors(layout.seriesCount, { palette: options.palette || colors.palette, theme });
  const stops = tones.map((tone) => [[0, mixHex(tone, colors.surface, 0.62)], [0.45, tone], [0.85, mixHex(tone, ink, 0.22)], [1, mixHex(tone, ink, 0.38)]]);
  const gradients = stops.map((entry) => scopedId("marble", entry.flat()));
  const outlines = tones.map((tone) => mixHex(tone, ink, 0.45));
  const chipRadius = TEXT.chip / 2, keyRadius = KEY.marble / 2;
  const marbleLine = (top, textStyle) => centeredBaseline(top, textStyle) - (textStyle.size * 0.72) / 2;

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <defs>{stops.map((entry, index) => <MarbleGradient key={index} id={gradients[index]} stops={entry} />)}</defs>
    {layout.columns.map((column) => <g key={column.index}>
      <Jar column={column} layout={layout} gradients={gradients} outlines={outlines} ink={ink} dark={dark} />
      <TextLines textLines={column.name} x={column.cx} y={column.nameTop} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={column.count} x={column.countLeft} y={column.countTop} textColor={colors.strong} />
      <TextLines textLines={column.of} x={column.countLeft + column.count.width + TEXT.countGap} y={column.ofTop} textColor={colors.muted} />
      {column.chips.map((chip) => <g key={chip.seriesIndex}>
        <Marble x={roundCoordinate(chip.x + chipRadius)} y={roundCoordinate(marbleLine(chip.top, chip.text.style))} r={chipRadius} gradient={gradients[chip.seriesIndex]} outline={outlines[chip.seriesIndex]} shine={colors.surface} />
        <TextLines textLines={chip.text} x={chip.x + TEXT.chip + TEXT.chipGap} y={chip.top} textColor={colors.body} />
      </g>)}
      {column.description && <TextLines textLines={column.description} x={column.cx} y={column.descriptionTop} anchor="middle" textColor={colors.muted} />}
    </g>)}
    {layout.keyEntries.map((entry) => <g key={entry.seriesIndex}>
      <Marble x={roundCoordinate(entry.x + keyRadius)} y={roundCoordinate(marbleLine(entry.top, entry.text.style))} r={keyRadius} gradient={gradients[entry.seriesIndex]} outline={outlines[entry.seriesIndex]} shine={colors.surface} />
      <TextLines textLines={entry.text} x={entry.x + KEY.marble + KEY.textGap} y={entry.top} textColor={colors.strong} />
    </g>)}
    <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteTop} anchor="middle" textColor={colors.muted} />
  </g>;
}
