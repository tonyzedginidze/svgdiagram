import React from "react";
import {
  englishLabels,
  ColorScale, LegendItem, Surface, TYPE_SCALE, TextLines, amountFormatter, evenCeil, layoutHeaderGrid, measureColorScale, measureLegendItem, measureLines, mixHex, roundCoordinate, styleGeometry,
  styleText, sumAmounts, textOn, useTheme, valuePosition, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// Cells grow to hold their value with labelInset around it; gap separates cells and also the total bars from the grid,
// so each bar reads as one more cell of its own column or row.
const CELL = Object.freeze({ minWidth: 56, minHeight: 36, gap: 4, labelInset: 12 });
// Row names wrap at rowWidth and column names at columnWidth, widening to wordCap for one long word; headGap separates
// a name from the grid.
const HEAD = Object.freeze({ rowWidth: 150, columnWidth: 96, wordCap: 220, headGap: 10 });
// The longest total bar, shared by the row and the column totals, and the gap between a bar's end and its value.
const BAR = Object.freeze({ length: 104, labelGap: 5 });
// The faintest cell sits FADE of the way from the accent toward the card surface.
const FADE = 0.88;
// Total bars are a neutral, BAR_FADE of the way from the muted text color toward the card surface, so they never read as
// a cell shade.
const BAR_FADE = 0.45;
const SCALE_NOTE = "Total bars share one scale from 0";

export function layoutMarginalHeatmap({ rowAxis, columnAxis, rows, columns, cells, prefix, suffix }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), text = styleText(options);
  const { padding, gap, textScale } = treatment;
  const values = cells.map((cell) => cell.value);
  const valueAt = (row, column) => cells.find((cell) => cell.row === row && cell.column === column).value;
  const rowTotals = rows.map((_, row) => sumAmounts(columns.map((__, column) => valueAt(row, column))));
  const columnTotals = columns.map((_, column) => sumAmounts(rows.map((__, row) => valueAt(row, column))));
  const grandTotal = sumAmounts(values);
  const lowest = Math.min(...values), highest = Math.max(...values), highestTotal = Math.max(...rowTotals, ...columnTotals);
  const format = amountFormatter([...values, ...rowTotals, ...columnTotals, grandTotal], undefined, localize.language);
  const formatUnit = amountFormatter([...values, grandTotal], { prefix, suffix }, localize.language);
  const label = (value, style) => measureLines([format(value)], { style, measureText });

  const measured = cells.map((cell) => ({ ...cell, label: label(cell.value, text.title), intensity: valuePosition(cell.value, lowest, highest) }));
  const rowBars = rowTotals.map((total) => ({ total, label: label(total, TYPE_SCALE.smallStrong), length: roundCoordinate(valuePosition(total, 0, highestTotal) * BAR.length) }));
  const columnBars = columnTotals.map((total) => ({ total, label: label(total, TYPE_SCALE.smallStrong), length: roundCoordinate(valuePosition(total, 0, highestTotal) * BAR.length) }));
  const rowHeads = rows.map((name) => wrapLines(name, { style: TYPE_SCALE.bodyStrong, maxWidth: HEAD.rowWidth, wordCap: HEAD.wordCap * textScale, measureText }));
  const columnHeads = columns.map((name) => wrapLines(name, { style: text.description, maxWidth: HEAD.columnWidth, wordCap: HEAD.wordCap * textScale, measureText }));

  const columnWidths = columns.map((_, column) => Math.max(
    CELL.minWidth, columnHeads[column].width, columnBars[column].label.width,
    ...measured.filter((cell) => cell.column === column).map((cell) => cell.label.width + CELL.labelInset * 2),
  ));
  const rowHeights = rows.map((_, row) => Math.max(CELL.minHeight, ...measured.filter((cell) => cell.row === row).map((cell) => cell.label.height + CELL.labelInset)));
  const frame = layoutHeaderGrid({
    columnHeads: columnHeads.map((head) => ({ width: head.width, height: 0 })),
    rowHeads: rowHeads.map((head) => ({ width: head.width + HEAD.headGap, height: head.height })),
    columnWidths, rowHeights, gap: CELL.gap,
  });
  const rowHeadWidth = frame.rowHeadWidth - HEAD.headGap;
  const rowAxisText = wrapEyebrow(rowAxis, { maxWidth: rowHeadWidth, wordCap: HEAD.wordCap, measureText });
  const columnAxisText = wrapEyebrow(columnAxis, { maxWidth: rowHeadWidth, wordCap: HEAD.wordCap, measureText });

  const grand = { eyebrow: wrapEyebrow(localize("Total"), { maxWidth: HEAD.columnWidth, measureText }), value: measureLines([formatUnit(grandTotal)], { style: TYPE_SCALE.bodyStrong, measureText }) };
  const grandHeight = grand.eyebrow.height + grand.value.height;
  const columnLabelHeight = Math.max(...columnBars.map((bar) => bar.label.height));
  const columnZone = Math.max(BAR.length + BAR.labelGap + columnLabelHeight, rowAxisText.height, grandHeight);
  const rowZone = Math.max(BAR.length + BAR.labelGap + Math.max(...rowBars.map((bar) => bar.label.width)), grand.eyebrow.width, grand.value.width);

  const gridLeft = padding + frame.columns[0].left, gridTop = padding + columnZone + CELL.gap;
  const gridRight = padding + frame.width, gridBottom = gridTop + frame.height - frame.rows[0].top;
  const top = gridTop - frame.rows[0].top;
  const columnBoxes = frame.columns.map((column) => ({ left: padding + column.left, width: column.width, center: padding + column.center }));
  const rowBoxes = frame.rows.map((row) => ({ top: top + row.top, height: row.height, center: top + row.center }));
  const headsTop = gridBottom + HEAD.headGap;
  const headsHeight = Math.max(columnAxisText.height, ...columnHeads.map((head) => head.height));

  const constant = lowest === highest;
  const scale = constant ? null : measureColorScale({ low: formatUnit(lowest), high: formatUnit(highest) }, { measureText });
  const constantKey = constant ? measureLegendItem({ label: formatUnit(lowest), description: localize("Every cell") }, {
    size: "sm", maxWidth: HEAD.wordCap, measureText, style: { title: TYPE_SCALE.smallStrong, description: TYPE_SCALE.small },
  }) : null;
  const key = constantKey ?? scale;
  const note = measureLines([localize(SCALE_NOTE)], { style: TYPE_SCALE.small, measureText });
  const keyTop = headsTop + headsHeight + gap;
  const keyHeight = Math.max(key.height, note.height);
  const noteLeft = gridLeft + key.width + gap * 2;

  return {
    treatment, columnBoxes, rowBoxes, rowHeads, columnHeads, cells: measured, rowBars, columnBars, rowAxisText, columnAxisText, grand,
    gridLeft, gridTop, gridRight, gridBottom, headsTop, headsHeight, scale, constantKey, keyTop, keyHeight, note, noteLeft,
    width: evenCeil(Math.max(gridRight + CELL.gap + rowZone, noteLeft + note.width) + padding),
    height: evenCeil(keyTop + keyHeight + padding),
  };
}

export function MarginalHeatmapBody({ layout, options }) {
  const theme = useTheme();
  const {
    treatment, columnBoxes, rowBoxes, rowHeads, columnHeads, cells, rowBars, columnBars, rowAxisText, columnAxisText, grand,
    gridLeft, gridTop, gridRight, headsTop, scale, constantKey, keyTop, keyHeight, note, noteLeft, width, height,
  } = layout;
  const { padding } = treatment;
  const accent = options.accent ?? theme.colors.accent;
  const shade = (intensity) => mixHex(accent, theme.colors.surface, FADE * (1 - intensity));
  const radius = theme.radius / 2;
  const barFill = mixHex(theme.colors.muted, theme.colors.surface, BAR_FADE);
  const middle = (center, block) => roundCoordinate(center - block.height / 2);
  const rowBarLeft = gridRight + CELL.gap, columnBarBottom = gridTop - CELL.gap;
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <TextLines textLines={rowAxisText} x={padding} y={columnBarBottom - rowAxisText.height} textColor={theme.colors.muted} />
    <TextLines textLines={columnAxisText} x={padding} y={headsTop} textColor={theme.colors.muted} />
    {rowHeads.map((head, index) => <TextLines key={index} textLines={head} x={padding} y={middle(rowBoxes[index].center, head)} textColor={theme.colors.strong} />)}
    {columnHeads.map((head, index) => <TextLines key={index} textLines={head} x={columnBoxes[index].center} y={headsTop} anchor="middle" textColor={theme.colors.body} />)}
    {cells.map((cell) => {
      const column = columnBoxes[cell.column], row = rowBoxes[cell.row];
      const fill = shade(cell.intensity);
      return <g key={`${cell.row}-${cell.column}`}>
        <Surface x={column.left} y={row.top} width={column.width} height={row.height} fill={fill} border={false} radius={radius} lift={false} finish="flat" />
        <TextLines textLines={cell.label} x={column.center} y={middle(row.center, cell.label)} anchor="middle" textColor={textOn(fill)} />
      </g>;
    })}
    {columnBars.map((bar, index) => {
      const column = columnBoxes[index];
      return <g key={index}>
        {bar.length > 0 && <rect x={column.left} y={columnBarBottom - bar.length} width={column.width} height={bar.length} fill={barFill} />}
        <TextLines textLines={bar.label} x={column.center} y={columnBarBottom - bar.length - BAR.labelGap - bar.label.height} anchor="middle" textColor={theme.colors.strong} />
      </g>;
    })}
    {rowBars.map((bar, index) => {
      const row = rowBoxes[index];
      return <g key={index}>
        {bar.length > 0 && <rect x={rowBarLeft} y={row.top} width={bar.length} height={row.height} fill={barFill} />}
        <TextLines textLines={bar.label} x={rowBarLeft + bar.length + BAR.labelGap} y={middle(row.center, bar.label)} textColor={theme.colors.strong} />
      </g>;
    })}
    <TextLines textLines={grand.eyebrow} x={rowBarLeft} y={columnBarBottom - grand.value.height - grand.eyebrow.height} textColor={theme.colors.muted} />
    <TextLines textLines={grand.value} x={rowBarLeft} y={columnBarBottom - grand.value.height} textColor={theme.colors.strong} />
    {constantKey
      ? <LegendItem legendItem={constantKey} x={gridLeft} y={middle(keyTop + keyHeight / 2, constantKey)} color={shade(0)} />
      : <ColorScale colorScale={scale} x={gridLeft} y={middle(keyTop + keyHeight / 2, scale)} lowColor={shade(0)} highColor={shade(1)} />}
    <TextLines textLines={note} x={noteLeft} y={middle(keyTop + keyHeight / 2, note)} textColor={theme.colors.muted} />
  </g>;
}
