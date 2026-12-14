import React from "react";
import { Connector, TYPE_SCALE, TextLines, evenCeil, itemColors, measureLines, styleGeometry, styleText, useTheme, wrapLines } from "svgdiagram-ai/kit";

export function layoutBigNumbers(metrics, measureText, options) {
  const treatment = styleGeometry(options), text = styleText(options);
  const columns = metrics.map(metric => ({
    value: measureLines([metric.value], { style: TYPE_SCALE.display, measureText }),
    title: wrapLines(metric.title, { style: text.title, maxWidth: 220 * treatment.textScale, wordCap: 480 * treatment.textScale, measureText }),
    description: metric.description === undefined ? null : wrapLines(metric.description, { style: text.description, maxWidth: 220 * treatment.textScale, wordCap: 480 * treatment.textScale, measureText }),
  }));
  const columnWidth = evenCeil(Math.max(...columns.map(column => Math.max(column.value.width, column.title.width, column.description?.width ?? 0))));
  const titleTop = TYPE_SCALE.display.lineSpacing + text.gap, descriptionTop = titleTop + Math.max(...columns.map(column => column.title.height)) + text.gap;
  const descriptionHeight = Math.max(0, ...columns.map(column => column.description?.height ?? 0));
  const height = descriptionHeight ? descriptionTop + descriptionHeight : descriptionTop - text.gap;
  const gutter = treatment.gap * 2 + treatment.lineWidth;
  return { treatment, columnWidth, titleTop, descriptionTop, height, width: metrics.length * columnWidth + (metrics.length - 1) * gutter, columns: columns.map((column, index) => ({ ...column, left: index * (columnWidth + gutter), center: index * (columnWidth + gutter) + columnWidth / 2 })), dividers: metrics.slice(1).map((_, index) => (index + 1) * columnWidth + index * gutter + gutter / 2) };
}
export function BigNumbersBody({ layout, options }) {
  const theme = useTheme(), colors = itemColors(layout.columns.length, options), anchor = layout.treatment.centered ? "middle" : "start";
  return <g>
    {layout.dividers.map(x => <Connector key={x} x1={x} y1={layout.treatment.lineWidth / 2} x2={x} y2={layout.height - layout.treatment.lineWidth / 2} lineWidth={layout.treatment.lineWidth} dash={layout.treatment.dash} />)}
    {layout.columns.map((column, index) => {
      const x = layout.treatment.centered ? column.center : column.left;
      return <g key={index}>
        <TextLines textLines={column.value} x={x} y={0} anchor={anchor} textColor={colors[index]} />
        <TextLines textLines={column.title} x={x} y={layout.titleTop} anchor={anchor} textColor={theme.colors.strong} />
        {column.description ? <TextLines textLines={column.description} x={x} y={layout.descriptionTop} anchor={anchor} textColor={theme.colors.muted} /> : null}
      </g>;
    })}
  </g>;
}
