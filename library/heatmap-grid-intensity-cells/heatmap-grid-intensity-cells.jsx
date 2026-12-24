import React from "react";
import {
  englishLabels,
  ColorScale, LegendItem, Surface, TYPE_SCALE, TextLines, amountFormatter, evenCeil, layoutHeaderGrid, measureColorScale, measureLegendItem, measureLines, mixHex, roundCoordinate, styleGeometry, styleText, textOn, useTheme,
  valuePosition, wrapLines,
} from "svgdiagram-ai/kit";

// Cells are small rounded tiles that grow to hold their value; the lowest value takes the faintest tint of the accent
// (FADE is its share toward the card surface) and the highest the accent itself. The scale under the grid names the
// lowest and highest values.
const CELL = Object.freeze({ minWidth: 44, minHeight: 34, gap: 4, labelInset: 12, headWidth: 120, wordCap: 240 });
const HEAD_PAD = Object.freeze({ row: 10, column: 6 });
const FADE = 0.88;

export function layoutHeatmap({ columns, rows, cells, prefix, suffix }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), text = styleText(options);
  const { padding, gap, textScale } = treatment;
  const values = cells.map((cell) => cell.value);
  const lowest = Math.min(...values), highest = Math.max(...values);
  const format = amountFormatter(values, undefined, localize.language), formatUnit = amountFormatter(values, { prefix, suffix }, localize.language);
  const measured = cells.map((cell) => ({ ...cell, label: measureLines([format(cell.value)], { style: text.title, measureText }), intensity: valuePosition(cell.value, lowest, highest) }));
  const missing = measureLines(["—"], { style: text.title, measureText });
  const missingKey = cells.length < rows.length * columns.length ? measureLines([localize("— No data")], { style: TYPE_SCALE.smallStrong, measureText }) : null;
  const columnHeads = columns.map((label) => wrapLines(label, { style: text.description, maxWidth: CELL.headWidth, wordCap: CELL.wordCap * textScale, measureText }));
  const rowHeads = rows.map((label) => wrapLines(label, { style: TYPE_SCALE.bodyStrong, maxWidth: CELL.headWidth * 2, wordCap: CELL.wordCap * textScale, measureText }));
  const columnWidths = columns.map((_, column) => Math.max(CELL.minWidth, missing.width + CELL.labelInset * 2, ...measured.filter((cell) => cell.column === column).map((cell) => cell.label.width + CELL.labelInset * 2)));
  const rowHeights = rows.map((_, row) => Math.max(CELL.minHeight, missing.height + CELL.labelInset, ...measured.filter((cell) => cell.row === row).map((cell) => cell.label.height + CELL.labelInset)));
  const frame = layoutHeaderGrid({
    columnHeads: columnHeads.map((head) => ({ width: head.width, height: head.height + HEAD_PAD.column })),
    rowHeads: rowHeads.map((head) => ({ width: head.width + HEAD_PAD.row, height: head.height })),
    columnWidths, rowHeights, gap: CELL.gap,
  });
  const constant = lowest === highest;
  const constantLabel = constant ? measureLines([formatUnit(lowest)], { style: TYPE_SCALE.smallStrong, measureText }) : null;
  const constantKey = constant ? measureLegendItem({ label: formatUnit(lowest), description: localize("All observed values") }, {
    size: "sm", maxWidth: Math.max(CELL.headWidth, constantLabel.width), measureText, style: { title: TYPE_SCALE.smallStrong, description: TYPE_SCALE.small },
  }) : null;
  const scale = constant ? null : measureColorScale({ low: formatUnit(lowest), high: formatUnit(highest) }, { measureText });
  const scaleHeight = (constantKey ?? scale).height, scaleWidth = (constantKey ?? scale).width;
  const scaleTop = padding + frame.height + gap;
  return {
    treatment, frame, columnHeads, rowHeads, cells: measured, scale, scaleHeight, scaleTop, constantKey, missing, missingKey, missingKeyTop: scaleTop + scaleHeight + gap,
    width: evenCeil(padding * 2 + Math.max(frame.width, scaleWidth, missingKey?.width ?? 0)), height: evenCeil(scaleTop + scaleHeight + (missingKey ? gap + missingKey.height : 0) + padding),
  };
}

export function HeatmapBody({ layout, options }) {
  const theme = useTheme();
  const { treatment, frame, columnHeads, rowHeads, cells, scale, scaleTop, constantKey, missing, missingKey, missingKeyTop, width, height } = layout;
  const { padding } = treatment;
  const accent = options.accent ?? theme.colors.accent;
  const shade = (intensity) => mixHex(accent, theme.colors.surface, FADE * (1 - intensity));
  const radius = theme.radius / 2;
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {columnHeads.map((head, index) => <TextLines key={index} textLines={head} x={padding + frame.columns[index].center} y={roundCoordinate(padding + (frame.columnHeadHeight - head.height) / 2)} anchor="middle" textColor={theme.colors.muted} />)}
    {rowHeads.map((head, index) => <TextLines key={index} textLines={head} x={padding} y={roundCoordinate(padding + frame.rows[index].center - head.height / 2)} textColor={theme.colors.strong} />)}
    {frame.rows.flatMap((row, rowIndex) => frame.columns.map((column, columnIndex) => {
      const cell = cells.find((candidate) => candidate.row === rowIndex && candidate.column === columnIndex);
      const box = { x: padding + column.left, y: padding + row.top, width: column.width, height: row.height };
      if (!cell) return <g key={`${rowIndex}-${columnIndex}`}>
        <Surface {...box} fill={theme.colors.soft} dash="dashed" radius={radius} lift={false} finish="flat" />
        <TextLines textLines={missing} x={box.x + box.width / 2} y={roundCoordinate(box.y + (box.height - missing.height) / 2)} anchor="middle" textColor={theme.colors.muted} />
      </g>;
      const fill = shade(cell.intensity);
      return <g key={`${rowIndex}-${columnIndex}`}>
        <Surface {...box} fill={fill} border={false} radius={radius} lift={false} finish="flat" />
        <TextLines textLines={cell.label} x={box.x + box.width / 2} y={roundCoordinate(box.y + (box.height - cell.label.height) / 2)} anchor="middle" textColor={textOn(fill)} />
      </g>;
    }))}
    {constantKey
      ? <LegendItem legendItem={constantKey} x={padding} y={scaleTop} color={shade(0)} />
      : <ColorScale colorScale={scale} x={padding} y={scaleTop} lowColor={shade(0)} highColor={shade(1)} />}
    {missingKey && <TextLines textLines={missingKey} x={padding} y={missingKeyTop} textColor={theme.colors.muted} />}
  </g>;
}
