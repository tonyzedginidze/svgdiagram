import React from "react";
import {
  englishLabels,
  ColorScale, LegendItem, Surface, TYPE_SCALE, TextLines, amountFormatter, evenCeil, layoutHeaderGrid, measureColorScale, measureLegendItem, measureLines, mixHex, roundCoordinate, styleGeometry,
  styleText, textOn, useTheme, valuePosition, wrapLines, spaceSeparatedWords,
} from "svgdiagram-ai/kit";

// Cells share one pitch, sized from the widest share label. Period headings stay on one line when every one fits that
// width, or headWidth when wider, less headInset on each side (the cells widen to hold them); otherwise every heading wraps at the widest word's width, so they all break alike
// and neighbors never touch. Shading runs over the observed shares: the
// lowest takes the faintest tint of the accent (FADE is its share toward the card surface) and the highest the accent
// itself, so mid-range shares stay apart; the scale names both observed ends.
const CELL = Object.freeze({ minWidth: 52, minHeight: 34, gap: 4, labelInset: 12, headWidth: 72, headInset: 4, wordCap: 200 });
// The row heading holds the cohort name and, when counts are supplied, after a gap its right-aligned starting count under
// a heading wrapped within countWidth.
const HEAD = Object.freeze({ nameWidth: 220, countWidth: 96, countGap: 20, rowPad: 14, columnPad: 6 });
// The derived average row sits a wider gap below the cohorts.
const AVERAGE = Object.freeze({ gap: 12 });
// The footnote sits noteGap beside the scale when it fits on one line there, else lineGap below it; a constant grid's
// single-value key wraps within keyWidth.
const KEY = Object.freeze({ noteGap: 24, lineGap: 10, keyWidth: 160 });
const FADE = 0.9;

// A rounded whole percentage as drawn: a positive share that rounds to 0 reads "<1%" and an incomplete one that rounds to
// 100 reads ">99%", so rounding never shows a loss or retention that did not happen. The shade uses the unrounded share.
const shareText = (rounded, positive, incomplete, localize) => (positive && rounded === 0 ? localize.decimal("<1%") : incomplete && rounded === 100 ? localize.decimal(">99%") : localize.decimal(`${rounded}%`));

// The share of retained over count (BigInts), rounded exactly at any magnitude.
function countedCell(retained, count, localize) {
  const rounded = Number((200n * retained + count) / (2n * count));
  return { retained, count, share: Number(retained) / Number(count), text: shareText(rounded, retained > 0n, retained < count, localize) };
}

// A supplied percentage of the starting members.
const percentCell = (percent, localize) => ({ share: percent / 100, text: shareText(Math.round(percent), percent > 0, percent < 100, localize) });

// Orders counted cells by their exact ratios, so the observed ends never depend on floating-point division; supplied
// percentages order by their own values.
const compareCounted = (a, b) => {
  const difference = a.retained * b.count - b.retained * a.count;
  return difference < 0n ? -1 : difference > 0n ? 1 : 0;
};
const comparePercent = (a, b) => Math.sign(a.share - b.share);

// Each period's share over the cohorts observed in it: retained members summed over starting members summed, never an
// average of rounded percentages.
function averageCells(cohorts, periods, localize) {
  return periods.flatMap((_, column) => {
    const observed = cohorts.filter((cohort) => cohort.values.length > column);
    if (!observed.length) return [];
    const retained = observed.reduce((sum, cohort) => sum + BigInt(cohort.values[column]), 0n);
    const count = observed.reduce((sum, cohort) => sum + BigInt(cohort.count), 0n);
    return [{ column, ...countedCell(retained, count, localize) }];
  });
}

export function layoutCohortTriangle({ periods, countLabel, averageLabel, cohorts }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), text = styleText(options);
  const { padding, gap, textScale } = treatment;
  const counted = cohorts[0].count !== undefined, compareShares = counted ? compareCounted : comparePercent;
  const measureValue = (label) => measureLines([label], { style: text.title, measureText });
  const shares = cohorts.flatMap((cohort, row) => (counted
    ? cohort.values.map((retained, column) => ({ row, column, ...countedCell(BigInt(retained), BigInt(cohort.count), localize) }))
    : cohort.values.map((percent, column) => ({ row, column, ...percentCell(percent, localize) }))));
  const sorted = shares.toSorted(compareShares), lowest = sorted[0], highest = sorted.at(-1);
  const shaded = (cell) => ({ ...cell, label: measureValue(cell.text), intensity: valuePosition(cell.share, lowest.share, highest.share) });
  const cells = shares.map(shaded);
  const average = averageLabel ? averageCells(cohorts, periods, localize).map(shaded) : [];
  const valueLabels = [...cells, ...average].map((cell) => cell.label);
  const valueWidth = Math.max(CELL.minWidth, ...valueLabels.map((label) => label.width + CELL.labelInset * 2));
  const measureHead = (label) => measureLines([label], { style: text.description, measureText });
  const headRoom = Math.max(valueWidth, CELL.headWidth) - CELL.headInset * 2, headLines = periods.map(measureHead);
  const headWrap = Math.max(...periods.flatMap((label) => spaceSeparatedWords(label)).map((word) => measureHead(word).width));
  const periodHeads = headLines.every((head) => head.width <= headRoom) ? headLines : periods.map((label) => wrapLines(label, { style: text.description, maxWidth: headWrap, measureText }));
  const countHead = counted ? wrapLines(countLabel, { style: text.description, maxWidth: HEAD.countWidth, wordCap: CELL.wordCap * textScale, measureText }) : null;
  const wrapName = (name) => wrapLines(name, { style: TYPE_SCALE.bodyStrong, maxWidth: HEAD.nameWidth, wordCap: CELL.wordCap * textScale, measureText });
  const names = cohorts.map((cohort) => wrapName(cohort.name));
  const averageName = averageLabel ? wrapName(averageLabel) : null;
  const formatCount = counted ? amountFormatter(cohorts.map((cohort) => cohort.count), undefined, localize.language) : null;
  const counts = counted ? cohorts.map((cohort) => measureLines([formatCount(cohort.count)], { style: TYPE_SCALE.body, measureText })) : [];
  const nameWidth = Math.max(...names.map((name) => name.width), averageName?.width ?? 0);
  const countWidth = counted ? Math.max(countHead.width, ...counts.map((count) => count.width)) : 0;
  const rowHeadWidth = nameWidth + (counted ? HEAD.countGap + countWidth : 0) + HEAD.rowPad;
  const cellWidth = Math.max(valueWidth, ...periodHeads.map((head) => head.width + CELL.headInset * 2));
  const cellHeight = Math.max(CELL.minHeight, ...valueLabels.map((label) => label.height + CELL.labelInset), ...[...names, averageName].filter(Boolean).map((name) => name.height));
  const headHeight = Math.max(countHead?.height ?? 0, ...periodHeads.map((head) => head.height)) + HEAD.columnPad;
  const frame = layoutHeaderGrid({
    columnHeads: periodHeads.map((head) => ({ width: head.width, height: headHeight })),
    rowHeads: names.map(() => ({ width: rowHeadWidth, height: cellHeight })),
    columnWidths: periods.map(() => cellWidth), rowHeights: cohorts.map(() => cellHeight), gap: CELL.gap,
  });
  const averageTop = frame.height + AVERAGE.gap;
  const gridHeight = averageLabel ? averageTop + cellHeight : frame.height;
  const constant = compareShares(lowest, highest) === 0;
  const scale = constant ? null : measureColorScale({ low: lowest.text, high: highest.text }, { measureText });
  const constantKey = constant ? measureLegendItem({ label: lowest.text, description: localize("All observed shares") }, {
    size: "sm", maxWidth: KEY.keyWidth, measureText, style: { title: TYPE_SCALE.smallStrong, description: TYPE_SCALE.small },
  }) : null;
  const scaleWidth = (scale ?? constantKey).width, scaleHeight = (scale ?? constantKey).height;
  const noteText = [counted ? localize("Share of starting count, rounded") : localize("Supplied share of starting members, rounded"), localize("Blank: not yet reached"), averageLabel && localize("Average weighted by cohort size")]
    .filter(Boolean).join(" · ");
  const noteLine = measureLines([noteText], { style: TYPE_SCALE.small, measureText });
  const noteBeside = scaleWidth + KEY.noteGap + noteLine.width <= frame.width;
  const note = noteBeside ? noteLine : wrapLines(noteText, { style: TYPE_SCALE.small, maxWidth: Math.max(frame.width, scaleWidth), measureText });
  const keyHeight = noteBeside ? Math.max(scaleHeight, note.height) : scaleHeight;
  const keyTop = padding + gridHeight + gap;
  const noteLeft = noteBeside ? scaleWidth + KEY.noteGap : 0, noteTop = noteBeside ? keyTop + (keyHeight - note.height) / 2 : keyTop + keyHeight + KEY.lineGap;
  return {
    treatment, frame, periodHeads, countHead, names, counts, averageName, cells, average, cellHeight, averageTop,
    nameWidth, countWidth, scale, constantKey, scaleTop: roundCoordinate(keyTop + (keyHeight - scaleHeight) / 2), note, noteLeft, noteTop: roundCoordinate(noteTop), keyTop, keyHeight,
    width: evenCeil(padding * 2 + Math.max(frame.width, scaleWidth, noteLeft + note.width)),
    height: evenCeil(Math.max(keyTop + keyHeight, noteTop + note.height) + padding),
  };
}

export function CohortTriangleBody({ layout, options }) {
  const theme = useTheme();
  const { treatment, frame, periodHeads, countHead, names, counts, averageName, cells, average, cellHeight, averageTop, nameWidth, countWidth, scale, constantKey, scaleTop, note, noteLeft, noteTop, width, height } = layout;
  const { padding } = treatment;
  const accent = options.accent ?? theme.colors.accent;
  const shade = (intensity) => mixHex(accent, theme.colors.surface, FADE * (1 - intensity));
  const radius = theme.radius / 2;
  const countRight = padding + nameWidth + HEAD.countGap + countWidth;
  const headTop = (head) => roundCoordinate(padding + frame.columnHeadHeight - HEAD.columnPad - head.height);
  const middle = (top, block) => roundCoordinate(top + (cellHeight - block.height) / 2);
  const tile = (cell, top, key) => {
    const column = frame.columns[cell.column], fill = shade(cell.intensity);
    const box = { x: padding + column.left, y: top, width: column.width, height: cellHeight };
    return <g key={key}>
      <Surface {...box} fill={fill} border={false} radius={radius} lift={false} finish="flat" />
      <TextLines textLines={cell.label} x={box.x + box.width / 2} y={middle(top, cell.label)} anchor="middle" textColor={textOn(fill)} />
    </g>;
  };
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {countHead && <TextLines textLines={countHead} x={countRight} y={headTop(countHead)} anchor="end" textColor={theme.colors.muted} />}
    {periodHeads.map((head, index) => <TextLines key={index} textLines={head} x={padding + frame.columns[index].center} y={headTop(head)} anchor="middle" textColor={theme.colors.muted} />)}
    {frame.rows.map((row, index) => <g key={index}>
      <TextLines textLines={names[index]} x={padding} y={middle(padding + row.top, names[index])} textColor={theme.colors.strong} />
      {counts[index] && <TextLines textLines={counts[index]} x={countRight} y={middle(padding + row.top, counts[index])} anchor="end" textColor={theme.colors.body} />}
    </g>)}
    {cells.map((cell) => tile(cell, padding + frame.rows[cell.row].top, `${cell.row}-${cell.column}`))}
    {averageName && <g>
      <TextLines textLines={averageName} x={padding} y={middle(padding + averageTop, averageName)} textColor={theme.colors.strong} />
      {average.map((cell) => tile(cell, padding + averageTop, `average-${cell.column}`))}
    </g>}
    {constantKey
      ? <LegendItem legendItem={constantKey} x={padding} y={scaleTop} color={shade(0)} swatchBorder />
      : <ColorScale colorScale={scale} x={padding} y={scaleTop} lowColor={shade(0)} highColor={shade(1)} />}
    <TextLines textLines={note} x={padding + noteLeft} y={noteTop} textColor={theme.colors.muted} />
  </g>;
}
