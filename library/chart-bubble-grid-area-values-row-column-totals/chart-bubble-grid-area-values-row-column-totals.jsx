import React from "react";
import {
  englishLabels,
  Connector, Divider, Surface, TYPE_SCALE, TextLines, amountFormatter, evenCeil, measureLines, mixHex, roundCoordinate, styleGeometry,
  styleText, sumAmounts, textOn, useTheme, valuePosition, valueScale, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// The largest value draws a circle of maxRadius; every other circle's area is its share of that one. A crossing is
// at least minSize square, and gap keeps neighboring circles and labels apart.
const BUBBLE = Object.freeze({ maxRadius: 28, minSize: 56, gap: 8, labelGap: 3, labelInset: 4 });
// Row names wrap at rowWidth and column names at columnWidth, widening to wordCap for one long word; headGap separates
// the names from the grid.
const HEAD = Object.freeze({ rowWidth: 140, columnWidth: 84, wordCap: 200, headGap: 12 });
// The zero mark is a small open ring; a crossing without a supplied value is a dashed ring of missingRadius.
const MARK = Object.freeze({ zeroRadius: 3, missingRadius: 7, dash: 2 });
// The totals sit gap past a divider at the grid's right and bottom edges.
const TOTAL = Object.freeze({ gap: 14 });
// Total bars: the largest total in each margin runs length; bars are thickness across and labelGap from their value.
const MARGIN = Object.freeze({ length: 56, thickness: 10, labelGap: 6 });
// The size key: up to three reference circles, keyGap apart, with their values below.
const KEY = Object.freeze({ circles: 3, ticks: 4, keyGap: 18 });
// Circle fill sits FILL of the way from the accent toward the card surface; its rim is the accent.
const FILL = 0.45;
// Total bars are a neutral BAR_FADE of the way from the muted text color toward the card surface, so they never read
// as circles of the grid.
const BAR_FADE = 0.45;
const AREA_NOTE = "Circle area is proportional to value";
const MARGIN_NOTE = "Total bars share one scale per margin";
const INCOMPLETE_NOTE = "Totals omitted where a crossing is not supplied";

const radiusFor = (value, highest) => (highest > 0 ? BUBBLE.maxRadius * Math.sqrt(value / highest) : 0);

// One radius above which every value sits inside its circle: the smallest circle whose chord at the label's top and
// bottom edges clears the widest value label, so the eye can follow a single rule.
function insideThreshold(labels) {
  const width = Math.max(...labels.map((label) => label.width)) + BUBBLE.labelInset * 2;
  const height = Math.max(...labels.map((label) => label.height));
  return Math.hypot(width / 2, height / 2);
}

function referenceValues(highest) {
  if (!(highest > 0)) return [];
  const ticks = valueScale([0, highest], { ticks: KEY.ticks }).ticks.filter((tick) => tick > 0 && tick <= highest);
  const picks = ticks.length <= KEY.circles ? ticks : [ticks[0], ticks[Math.floor(ticks.length / 2)], ticks.at(-1)];
  return [...new Set(picks.length ? picks : [highest])];
}

export function layoutBubbleGrid({ rowAxis, columnAxis, rows, columns, cells, prefix, suffix }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), text = styleText(options);
  const { padding, gap, textScale } = treatment;
  const byPlace = new Map(cells.map((cell) => [`${cell.row}:${cell.column}`, cell.value]));
  const valueAt = (row, column) => byPlace.get(`${row}:${column}`);
  const complete = (places) => places.every((value) => value !== undefined);
  const rowValues = rows.map((_, row) => columns.map((__, column) => valueAt(row, column)));
  const columnValues = columns.map((_, column) => rows.map((__, row) => valueAt(row, column)));
  const rowTotals = rowValues.map((values) => (complete(values) ? sumAmounts(values) : null));
  const columnTotals = columnValues.map((values) => (complete(values) ? sumAmounts(values) : null));
  const allComplete = cells.length === rows.length * columns.length;
  const grandTotal = allComplete ? sumAmounts(cells.map((cell) => cell.value)) : null;
  const values = cells.map((cell) => cell.value);
  const highest = Math.max(...values);
  const totals = [...rowTotals, ...columnTotals, grandTotal].filter((total) => total !== null);
  const format = amountFormatter([...values, ...totals], undefined, localize.language);
  const references = referenceValues(highest);
  const formatUnit = amountFormatter([...values, ...references, ...totals], { prefix, suffix }, localize.language);
  const label = (value, style) => measureLines([format(value)], { style, measureText });

  const measuredCrossings = rows.flatMap((_, row) => columns.map((__, column) => {
    const value = valueAt(row, column);
    if (value === undefined) return { row, column, missing: true };
    return { row, column, value, radius: radiusFor(value, highest), label: label(value, TYPE_SCALE.smallStrong) };
  }));
  const threshold = insideThreshold(measuredCrossings.filter((crossing) => !crossing.missing).map((crossing) => crossing.label));
  const crossings = measuredCrossings.map((crossing) => (crossing.missing ? crossing : { ...crossing, inside: crossing.value > 0 && crossing.radius >= threshold }));
  const reach = (crossing) => {
    if (crossing.missing) return { half: MARK.missingRadius, width: MARK.missingRadius * 2 };
    const mark = crossing.value > 0 ? crossing.radius : MARK.zeroRadius;
    if (crossing.inside) return { half: mark, width: mark * 2 };
    return { half: mark + BUBBLE.labelGap + crossing.label.height, width: Math.max(mark * 2, crossing.label.width) };
  };

  const rowHeads = rows.map((name) => wrapLines(name, { style: TYPE_SCALE.bodyStrong, maxWidth: HEAD.rowWidth, wordCap: HEAD.wordCap * textScale, measureText }));
  const columnHeads = columns.map((name) => wrapLines(name, { style: text.description, maxWidth: HEAD.columnWidth, wordCap: HEAD.wordCap * textScale, measureText }));
  const totalHead = wrapEyebrow(localize("Total"), { maxWidth: HEAD.columnWidth, measureText });
  const rowAxisText = wrapEyebrow(rowAxis, { maxWidth: HEAD.rowWidth, wordCap: HEAD.wordCap, measureText });
  const columnAxisText = wrapEyebrow(columnAxis, { maxWidth: HEAD.wordCap * 2, wordCap: HEAD.wordCap, measureText });
  const rowTotalLabels = rowTotals.map((total) => (total === null ? null : label(total, TYPE_SCALE.bodyStrong)));
  const columnTotalLabels = columnTotals.map((total) => (total === null ? null : label(total, TYPE_SCALE.bodyStrong)));
  const barLength = (total, totalsInMargin) => {
    const longest = Math.max(0, ...totalsInMargin.filter((value) => value !== null));
    return total === null || longest === 0 ? 0 : roundCoordinate(valuePosition(total, 0, longest) * MARGIN.length);
  };
  const rowBars = rowTotals.map((total) => barLength(total, rowTotals));
  const columnBars = columnTotals.map((total) => barLength(total, columnTotals));
  const grandLabel = grandTotal === null ? null : measureLines([formatUnit(grandTotal)], { style: TYPE_SCALE.bodyStrong, measureText });

  const columnWidths = columns.map((_, column) => evenCeil(Math.max(
    BUBBLE.minSize, columnHeads[column].width, columnTotalLabels[column]?.width ?? 0,
    ...crossings.filter((crossing) => crossing.column === column).map((crossing) => reach(crossing).width),
  ) + BUBBLE.gap));
  // A row centers its circles; a label below a circle needs the same reach above the center line for the row to stay
  // centered, so a row is twice its deepest reach.
  const rowHeights = rows.map((_, row) => evenCeil(Math.max(
    BUBBLE.minSize, rowHeads[row].height,
    ...crossings.filter((crossing) => crossing.row === row).map((crossing) => reach(crossing).half * 2),
  ) + BUBBLE.gap));

  const rowHeadWidth = Math.max(...rowHeads.map((head) => head.width), rowAxisText.width, totalHead.width);
  const gridLeft = padding + rowHeadWidth + HEAD.headGap;
  const columnHeadHeight = Math.max(...columnHeads.map((head) => head.height), totalHead.height);
  const headerTop = padding + columnAxisText.height + gap / 2;
  const gridTop = headerTop + columnHeadHeight + HEAD.headGap;
  const columnBoxes = columnWidths.reduce((boxes, width) => {
    const left = boxes.length ? boxes.at(-1).left + boxes.at(-1).width : gridLeft;
    return [...boxes, { left, width, center: roundCoordinate(left + width / 2) }];
  }, []);
  const rowBoxes = rowHeights.reduce((boxes, height) => {
    const top = boxes.length ? boxes.at(-1).top + boxes.at(-1).height : gridTop;
    return [...boxes, { top, height, center: roundCoordinate(top + height / 2) }];
  }, []);
  const gridRight = columnBoxes.at(-1).left + columnBoxes.at(-1).width;
  const gridBottom = rowBoxes.at(-1).top + rowBoxes.at(-1).height;
  const totalsLeft = gridRight + TOTAL.gap;
  const totalsWidth = Math.max(totalHead.width, grandLabel?.width ?? 0, Math.max(0, ...rowBars) + MARGIN.labelGap + Math.max(0, ...rowTotalLabels.map((total) => total?.width ?? 0)));
  const totalsRowHeight = Math.max(totalHead.height, grandLabel?.height ?? 0, Math.max(0, ...columnBars) + MARGIN.labelGap + Math.max(0, ...columnTotalLabels.map((total) => total?.height ?? 0)));
  const totalsTop = gridBottom + TOTAL.gap;

  const keyTop = totalsTop + totalsRowHeight + gap * 1.5;
  const keyCircles = references.map((value) => ({ value, radius: radiusFor(value, highest), label: measureLines([formatUnit(value)], { style: TYPE_SCALE.small, measureText }) }));
  const keyRadius = Math.max(MARK.missingRadius, ...keyCircles.map((circle) => circle.radius));
  const keyLabelHeight = measureLines(["0"], { style: TYPE_SCALE.small, measureText }).height;
  const hasZero = cells.some((cell) => cell.value === 0);
  const extraMarks = [
    hasZero && { kind: "zero", label: measureLines([localize("Zero")], { style: TYPE_SCALE.small, measureText }) },
    !allComplete && { kind: "missing", label: measureLines([localize("Not supplied")], { style: TYPE_SCALE.small, measureText }) },
  ].filter(Boolean);
  let keyX = gridLeft;
  const keyItems = [...keyCircles.map((circle) => ({ ...circle, kind: "size" })), ...extraMarks].map((item) => {
    const markWidth = item.kind === "size" ? item.radius * 2 : MARK.missingRadius * 2;
    const width = Math.max(markWidth, item.label.width);
    const placed = { ...item, center: roundCoordinate(keyX + width / 2) };
    keyX += width + KEY.keyGap;
    return placed;
  });
  const notes = [localize(AREA_NOTE), localize(MARGIN_NOTE), ...(allComplete ? [] : [localize(INCOMPLETE_NOTE)])].map((note) => measureLines([note], { style: TYPE_SCALE.small, measureText }));
  const notesLeft = keyX + KEY.keyGap;
  const keyHeight = Math.max(keyRadius * 2 + BUBBLE.labelGap + keyLabelHeight, notes.reduce((sum, note) => sum + note.height, 0));
  const keyBaseline = keyTop + keyRadius * 2;

  return {
    treatment, crossings, columnBoxes, rowBoxes, rowHeads, columnHeads, totalHead, rowAxisText, columnAxisText, rowTotalLabels,
    columnTotalLabels, rowBars, columnBars, grandLabel, gridLeft, gridTop, gridRight, gridBottom, headerTop, columnHeadHeight, totalsLeft,
    totalsTop, totalsWidth, totalsRowHeight, keyItems, keyBaseline, keyTop, keyHeight, notes, notesLeft,
    width: evenCeil(Math.max(totalsLeft + totalsWidth, notesLeft + Math.max(...notes.map((note) => note.width))) + padding),
    height: evenCeil(keyTop + keyHeight + padding),
  };
}

function BubbleMark({ crossing, x, y, fill, accent, textColor }) {
  const theme = useTheme();
  if (crossing.missing) return <circle cx={x} cy={y} r={MARK.missingRadius} fill="none" stroke={theme.colors.muted} strokeWidth={1} strokeDasharray={MARK.dash} />;
  const mark = crossing.value > 0
    ? <circle cx={x} cy={y} r={roundCoordinate(crossing.radius)} fill={fill} stroke={accent} strokeWidth={1.25} />
    : <circle cx={x} cy={y} r={MARK.zeroRadius} fill={theme.colors.surface} stroke={theme.colors.muted} strokeWidth={1} />;
  const reach = crossing.value > 0 ? crossing.radius : MARK.zeroRadius;
  return <g>
    {mark}
    {crossing.inside
      ? <TextLines textLines={crossing.label} x={x} y={roundCoordinate(y - crossing.label.height / 2)} anchor="middle" textColor={textOn(fill)} />
      : <TextLines textLines={crossing.label} x={x} y={roundCoordinate(y + reach + BUBBLE.labelGap)} anchor="middle" textColor={textColor} />}
  </g>;
}

export function BubbleGridBody({ layout, options }) {
  const theme = useTheme();
  const {
    treatment, crossings, columnBoxes, rowBoxes, rowHeads, columnHeads, totalHead, rowAxisText, columnAxisText, rowTotalLabels,
    columnTotalLabels, rowBars, columnBars, grandLabel, gridLeft, gridTop, gridRight, gridBottom, headerTop, columnHeadHeight, totalsLeft,
    totalsTop, totalsWidth, totalsRowHeight, keyItems, keyBaseline, keyTop, keyHeight, notes, notesLeft, width, height,
  } = layout;
  const barFill = mixHex(theme.colors.muted, theme.colors.surface, BAR_FADE);
  const baseline = totalsTop + totalsRowHeight;
  const { padding } = treatment;
  const accent = options.accent ?? theme.colors.accent;
  const fill = mixHex(accent, theme.colors.surface, FILL);
  const middle = (center, block) => roundCoordinate(center - block.height / 2);
  const headsBottom = headerTop + columnHeadHeight;
  let noteY = middle(keyTop + keyHeight / 2, { height: notes.reduce((sum, note) => sum + note.height, 0) });
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <TextLines textLines={columnAxisText} x={gridLeft} y={padding} textColor={theme.colors.muted} />
    <TextLines textLines={rowAxisText} x={padding} y={headsBottom - rowAxisText.height} textColor={theme.colors.muted} />
    {columnHeads.map((head, index) => <TextLines key={index} textLines={head} x={columnBoxes[index].center} y={headsBottom - head.height} anchor="middle" textColor={theme.colors.body} />)}
    <TextLines textLines={totalHead} x={totalsLeft} y={headsBottom - totalHead.height} textColor={theme.colors.muted} />
    {rowBoxes.map((row, index) => <Connector key={`row-${index}`} x1={gridLeft} y1={row.center} x2={gridRight} y2={row.center} lineWidth={1} />)}
    <Divider x={gridRight + TOTAL.gap / 2} y={gridTop} length={totalsTop + totalsRowHeight - gridTop} orientation="vertical" />
    <Divider x={padding} y={gridBottom + TOTAL.gap / 2} length={totalsLeft + totalsWidth - padding} />
    {rowHeads.map((head, index) => <TextLines key={index} textLines={head} x={padding} y={middle(rowBoxes[index].center, head)} textColor={theme.colors.strong} />)}
    {crossings.map((crossing) => <BubbleMark key={`${crossing.row}-${crossing.column}`} crossing={crossing} x={columnBoxes[crossing.column].center} y={rowBoxes[crossing.row].center} fill={fill} accent={accent} textColor={theme.colors.body} />)}
    {rowTotalLabels.map((total, index) => total && <g key={index}>
      {rowBars[index] > 0 && <rect x={totalsLeft} y={roundCoordinate(rowBoxes[index].center - MARGIN.thickness / 2)} width={rowBars[index]} height={MARGIN.thickness} fill={barFill} />}
      <TextLines textLines={total} x={totalsLeft + rowBars[index] + MARGIN.labelGap} y={middle(rowBoxes[index].center, total)} textColor={theme.colors.strong} />
    </g>)}
    <TextLines textLines={totalHead} x={padding} y={baseline - totalHead.height} textColor={theme.colors.muted} />
    {columnTotalLabels.map((total, index) => total && <g key={index}>
      {columnBars[index] > 0 && <rect x={roundCoordinate(columnBoxes[index].center - MARGIN.thickness / 2)} y={baseline - columnBars[index]} width={MARGIN.thickness} height={columnBars[index]} fill={barFill} />}
      <TextLines textLines={total} x={columnBoxes[index].center} y={baseline - columnBars[index] - MARGIN.labelGap - total.height} anchor="middle" textColor={theme.colors.strong} />
    </g>)}
    {grandLabel && <TextLines textLines={grandLabel} x={totalsLeft} y={baseline - grandLabel.height} textColor={theme.colors.strong} />}
    {keyItems.map((item, index) => {
      const markY = item.kind === "size" ? keyBaseline - item.radius : keyBaseline - MARK.missingRadius;
      const crossing = item.kind === "missing" ? { missing: true } : { value: item.kind === "zero" ? 0 : item.value, radius: item.radius ?? 0, label: item.label, inside: false };
      return <g key={index}>
        {item.kind === "missing"
          ? <BubbleMark crossing={crossing} x={item.center} y={markY} fill={fill} accent={accent} textColor={theme.colors.muted} />
          : item.kind === "zero"
            ? <circle cx={item.center} cy={markY} r={MARK.zeroRadius} fill={theme.colors.surface} stroke={theme.colors.muted} strokeWidth={1} />
            : <circle cx={item.center} cy={roundCoordinate(markY)} r={roundCoordinate(item.radius)} fill={fill} stroke={accent} strokeWidth={1.25} />}
        <TextLines textLines={item.label} x={item.center} y={keyBaseline + BUBBLE.labelGap} anchor="middle" textColor={theme.colors.muted} />
      </g>;
    })}
    {notes.map((note, index) => {
      const y = noteY;
      noteY += note.height;
      return <TextLines key={index} textLines={note} x={notesLeft} y={y} textColor={theme.colors.muted} />;
    })}
  </g>;
}
