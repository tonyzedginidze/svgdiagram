import React from "react";
import { englishLabels, Badge, Connector, Surface, TextLines, amountFormatter, badgeDimensions, evenCeil, itemColors, measureBadgeLabel, measureLines, styleGeometry, styleText, useTheme, wrapLines } from "svgdiagram-ai/kit";
const ROW = Object.freeze({ rankSize: "lg", barHeight: 16, plotWidth: 300, labelWidth: 240, wordCap: 560, valueGap: 10 });
export function layoutRankedList({ entries, prefix, suffix }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options), hasValues = entries[0].value !== undefined, hasIcons = entries[0].icon !== undefined;
  const rankSize = badgeDimensions(ROW.rankSize).badgeSize, iconSize = hasIcons ? badgeDimensions(treatment.icon).badgeSize : 0;
  const labels = entries.map(entry => wrapLines(entry.label, { style: style.title, maxWidth: ROW.labelWidth * treatment.textScale, wordCap: ROW.wordCap, measureText }));
  const format = hasValues ? amountFormatter(entries.map(entry => entry.value), { prefix, suffix }, localize.language) : undefined;
  const values = hasValues ? entries.map(entry => measureLines([format(entry.value)], { style: style.title, measureText })) : [];
  const ranks = entries.map(entry => measureBadgeLabel(String(entry.rank), { size: ROW.rankSize, measureText }));
  const iconX = treatment.padding + rankSize + treatment.gap, labelX = hasIcons ? iconX + iconSize + treatment.gap : iconX;
  const baseline = labelX + Math.max(...labels.map(label => label.width)) + treatment.gap;
  const peak = hasValues ? Math.max(...entries.map(entry => entry.value)) : 0;
  const rowHeight = Math.max(rankSize, iconSize, ...labels.map(label => label.height), ...values.map(value => value.height));
  const rows = entries.map((entry, index) => { const length = peak ? entry.value / peak * ROW.plotWidth : 0; return { rank: ranks[index], rankValue: entry.rank, icon: entry.icon, label: labels[index], value: values[index], amount: entry.value, length, valueX: baseline + length + ROW.valueGap, center: treatment.padding + rowHeight / 2 + index * (rowHeight + treatment.gap) }; });
  const bottom = treatment.padding + entries.length * (rowHeight + treatment.gap) - treatment.gap;
  const context = hasValues ? measureLines([peak ? localize("Common zero · lengths scaled to largest value") : localize("All values are zero · no bars")], { style: style.description, measureText }) : undefined;
  const zero = hasValues ? measureLines(["0"], { style: style.description, measureText }) : undefined;
  const zeroY = bottom + treatment.gap / 2, contextY = zeroY + (zero?.height || 0) + treatment.gap / 2;
  const right = hasValues ? Math.max(...rows.map(row => row.valueX + row.value.width), treatment.padding + context.width) : baseline - treatment.gap;
  return { rows, width: evenCeil(right + treatment.padding), height: evenCeil((hasValues ? contextY + context.height : bottom) + treatment.padding), rankSize, iconSize, iconX, labelX, baseline, bottom, zero, zeroY, context, contextY, hasValues, hasIcons, peak, rowHeight, treatment };
}
export function RankedListBody({ layout, options }) {
  const theme = useTheme(), { rows, width, height, rankSize, iconSize, iconX, labelX, baseline, bottom, zero, zeroY, context, contextY, hasValues, treatment } = layout;
  const colors = itemColors(rows.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={theme.colors.soft} border={false} finish="flat" />
    {rows.map((row, index) => <g key={index}>
      <Badge x={treatment.padding} y={row.center - rankSize / 2} size={ROW.rankSize} label={row.rank} radius="full" color={colors[index]} variant="tint" shell={false} borderStyle="none" finish="flat" depth="flat" />
      {row.icon && <Badge x={iconX} y={row.center - iconSize / 2} size={treatment.icon} icon={row.icon} color={colors[index]} shape={treatment.iconShape} radius={treatment.iconRadius} variant={options.iconPaint} shell={treatment.shell} finish="flat" depth="flat" />}
      <TextLines textLines={row.label} x={labelX} y={row.center - row.label.height / 2} />
      {row.length > 0 && <rect x={baseline} y={row.center - ROW.barHeight / 2} width={row.length} height={ROW.barHeight} fill={colors[index]} />}
      {hasValues && <TextLines textLines={row.value} x={row.valueX} y={row.center - row.value.height / 2} />}
    </g>)}
    {hasValues && <g><Connector x1={baseline} y1={treatment.padding} x2={baseline} y2={bottom} head={false} /><TextLines textLines={zero} x={baseline} y={zeroY} anchor="middle" /><TextLines textLines={context} x={treatment.padding} y={contextY} /></g>}
  </g>;
}
