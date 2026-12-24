import React from "react";
import { englishLabels, TextLines, evenCeil, itemColors, measureLines, styleGeometry, styleText, useTheme, wrapLines } from "svgdiagram-ai/kit";

export const percentText = value => `${value}%`;
export function layoutRings(metrics, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), text = styleText(options), stroke = 8 * treatment.textScale;
  const columns = metrics.map(metric => ({
    percent: measureLines([localize.decimal(percentText(metric.value))], { style: text.title, measureText }),
    title: wrapLines(metric.title, { style: text.title, maxWidth: 176 * treatment.textScale, wordCap: 320 * treatment.textScale, measureText }),
    description: metric.description === undefined ? null : wrapLines(metric.description, { style: text.description, maxWidth: 176 * treatment.textScale, wordCap: 440 * treatment.textScale, measureText }),
  }));
  const radius = evenCeil(Math.max(42 * treatment.textScale, ...columns.map(c => Math.hypot(c.percent.width / 2, c.percent.height / 2) + treatment.padding / 2 + stroke / 2)));
  const ringSize = 2 * radius + stroke;
  const columnWidth = evenCeil(Math.max(ringSize, ...columns.map(c => Math.max(c.title.width, c.description?.width ?? 0))));
  const titleTop = ringSize + treatment.gap, descriptionTop = titleTop + Math.max(...columns.map(c => c.title.height)) + text.gap;
  const descriptionHeight = Math.max(0, ...columns.map(c => c.description?.height ?? 0));
  return { radius, stroke, ringSize, columnWidth, titleTop, descriptionTop, treatment, width: metrics.length * columnWidth + (metrics.length - 1) * treatment.gap, height: descriptionHeight ? descriptionTop + descriptionHeight : descriptionTop - text.gap, columns: columns.map((c, index) => ({ ...c, center: index * (columnWidth + treatment.gap) + columnWidth / 2 })) };
}
export function RingsBody({ metrics, layout, options }) {
  const theme = useTheme(), colors = itemColors(metrics.length, options), cy = layout.ringSize / 2;
  return <g>{metrics.map((metric, index) => {
    const column = layout.columns[index], circle = { cx: column.center, cy, r: layout.radius, fill: "none", strokeWidth: layout.stroke };
    return <g key={index}>
      <circle {...circle} stroke={theme.colors.edge} />
      {metric.value > 0 ? <circle {...circle} stroke={colors[index]} pathLength={100} strokeLinecap="butt" strokeDasharray={metric.value === 100 ? undefined : `${metric.value} ${100 - metric.value}`} transform={`rotate(-90 ${column.center} ${cy})`} /> : null}
      <TextLines textLines={column.percent} x={column.center} y={cy - column.percent.height / 2} anchor="middle" textColor={theme.colors.strong} />
      <TextLines textLines={column.title} x={column.center} y={layout.titleTop} anchor="middle" textColor={theme.colors.strong} />
      {column.description ? <TextLines textLines={column.description} x={column.center} y={layout.descriptionTop} anchor="middle" textColor={theme.colors.muted} /> : null}
    </g>;
  })}</g>;
}
