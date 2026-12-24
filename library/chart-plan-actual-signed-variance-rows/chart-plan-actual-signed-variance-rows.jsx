import React from "react";
import { englishLabels, Connector, Marker, Surface, TextFitError, TextLines, TYPE_SCALE, accentTint, amountFormatter, evenCeil, markerExtent, measureLines, roundCoordinate, styleGeometry, styleText, sumAmounts, useTheme, valueScale, wrapEyebrow, wrapLines } from "svgdiagram-ai/kit";

// The source ledger stays beside one common signed-difference plot; a measured end label remains outside each bar.
const VARIANCE = Object.freeze({ labelWidth: 144, amountWidth: 120, columnGap: 22, plotGap: 32, minimumPlotWidth: 320, rowHeight: 64, headerGap: 18, tickGap: 18, endpointGap: 10, barHeight: 12, marker: "sm", wordCap: 400 });

export function layoutVarianceRows({ itemLabel, targetLabel, valueLabel, metrics, unit }, measureText, options, localize = englishLabels) {
  const { padding, gap, textScale } = styleGeometry(options), style = styleText(options);
  const amounts = metrics.flatMap(metric => [metric.target, metric.value]);
  const differences = metrics.map(metric => sumAmounts([metric.value, -metric.target]));
  const sourceFormat = amountFormatter(amounts, undefined, localize.language);
  const scale = valueScale([0, ...differences], { ticks: 5 });
  const differenceFormat = amountFormatter([...differences, ...scale.ticks], undefined, localize.language);
  const signed = amount => `${amount > 0 ? "+" : ""}${differenceFormat(amount)}`;
  const amountWidth = VARIANCE.amountWidth * textScale, wordCap = VARIANCE.wordCap * textScale;
  const headers = [itemLabel, targetLabel, valueLabel].map(label => wrapEyebrow(label, { maxWidth: VARIANCE.labelWidth * textScale, measureText }));
  const plotHeader = measureLines(`${valueLabel} - ${targetLabel} · ${unit}`.split("\n"), { style: TYPE_SCALE.smallStrong, measureText });
  const rows = metrics.map((metric, index) => ({ ...metric, difference: differences[index], name: wrapLines(metric.label, { maxWidth: VARIANCE.labelWidth * textScale, wordCap, style: style.title, measureText }), plan: wrapLines(sourceFormat(metric.target), { maxWidth: amountWidth, wordCap, style: TYPE_SCALE.body, measureText }), actual: wrapLines(sourceFormat(metric.value), { maxWidth: amountWidth, wordCap, style: TYPE_SCALE.bodyStrong, measureText }), endpoint: wrapLines(signed(differences[index]), { maxWidth: amountWidth, wordCap, style: TYPE_SCALE.bodyStrong, measureText }) }));
  const nameWidth = evenCeil(Math.max(VARIANCE.labelWidth, headers[0].width, ...rows.map(row => row.name.width)));
  const planWidth = evenCeil(Math.max(headers[1].width, ...rows.map(row => row.plan.width)));
  const actualWidth = evenCeil(Math.max(headers[2].width, ...rows.map(row => row.actual.width)));
  const planX = padding + nameWidth + VARIANCE.columnGap;
  const actualX = planX + planWidth + VARIANCE.columnGap;
  const endReach = Math.max(...rows.map(row => row.endpoint.width)) + markerExtent(VARIANCE.marker) + VARIANCE.endpointGap;
  const plotX = actualX + actualWidth + VARIANCE.plotGap + endReach;
  const tickBlocks = scale.ticks.map(amount => ({ amount, block: wrapLines(signed(amount), { maxWidth: amountWidth, wordCap, style: TYPE_SCALE.small, measureText }) }));
  const plotWidth = evenCeil(Math.max(VARIANCE.minimumPlotWidth, plotHeader.width, scale.minimumLength(tickBlocks.map(tick => tick.block.width), VARIANCE.tickGap)));
  const project = amount => roundCoordinate(plotX + scale.position(amount) * plotWidth);
  const represented = [{ field: "zero", amount: 0 }, ...differences.map((amount, index) => ({ field: `metrics[${index}].value - target`, amount })), { field: "displayed start", amount: scale.min }, { field: "displayed end", amount: scale.max }];
  represented.forEach((first, index) => represented.slice(index + 1).forEach(second => {
    if (first.amount !== second.amount && project(first.amount) === project(second.amount)) throw new TextFitError(`${first.field} (${first.amount}) and ${second.field} (${second.amount}) collapse at x=${project(first.amount)} on variance domain [${scale.min}, ${scale.max}]`);
  }));
  const rowHeight = evenCeil(Math.max(VARIANCE.rowHeight, ...rows.flatMap(row => [row.name.height, row.plan.height, row.actual.height, row.endpoint.height]).map(height => height + padding * 2)));
  const headerHeight = Math.max(plotHeader.height, ...headers.map(header => header.height));
  const rowTop = padding + headerHeight + VARIANCE.headerGap;
  rows.forEach((row, index) => { row.top = rowTop + index * (rowHeight + gap - 8); row.center = row.top + rowHeight / 2; row.endX = project(row.difference); });
  const rowBottom = rows.at(-1).top + rowHeight;
  const tickTop = rowBottom + VARIANCE.tickGap;
  tickBlocks.forEach(tick => { tick.x = project(tick.amount); });
  return { width: evenCeil(plotX + plotWidth + endReach + padding), height: tickTop + Math.max(...tickBlocks.map(tick => tick.block.height)) + padding, padding, headerHeight, headers, plotHeader, rows, nameWidth, planX, planWidth, actualX, actualWidth, plotX, plotWidth, rowTop, rowBottom, rowHeight, tickTop, tickBlocks, zeroX: project(0) };
}

export function VarianceRowsBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent || theme.colors.accent;
  const { padding } = layout;
  const headerY = header => padding + layout.headerHeight - header.height;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <TextLines textLines={layout.headers[0]} x={padding} y={headerY(layout.headers[0])} textColor={theme.colors.muted} />
    <TextLines textLines={layout.headers[1]} x={layout.planX + layout.planWidth} y={headerY(layout.headers[1])} anchor="end" textColor={theme.colors.muted} />
    <TextLines textLines={layout.headers[2]} x={layout.actualX + layout.actualWidth} y={headerY(layout.headers[2])} anchor="end" textColor={theme.colors.muted} />
    <TextLines textLines={layout.plotHeader} x={layout.plotX + layout.plotWidth / 2} y={headerY(layout.plotHeader)} anchor="middle" textColor={theme.colors.muted} />
    {layout.tickBlocks.map(tick => <g key={tick.amount}>
      <Connector x1={tick.x} y1={layout.rowTop} x2={tick.x} y2={layout.rowBottom} lineWidth={tick.amount === 0 ? 1.5 : 1} {...(tick.amount !== 0 && { dash: "dashed", color: theme.colors.edge })} />
      <TextLines textLines={tick.block} x={tick.x} y={layout.tickTop} anchor="middle" textColor={theme.colors.muted} />
    </g>)}
    {!layout.tickBlocks.some(tick => tick.amount === 0) && <Connector x1={layout.zeroX} y1={layout.rowTop} x2={layout.zeroX} y2={layout.rowBottom} lineWidth={1.5} />}
    {layout.rows.map((row, index) => <g key={index} data-metric-index={index} data-difference={row.difference}>
      <TextLines textLines={row.name} x={padding} y={row.center - row.name.height / 2} />
      <TextLines textLines={row.plan} x={layout.planX + layout.planWidth} y={row.center - row.plan.height / 2} anchor="end" />
      <TextLines textLines={row.actual} x={layout.actualX + layout.actualWidth} y={row.center - row.actual.height / 2} anchor="end" />
      {row.difference !== 0 && <Surface x={Math.min(layout.zeroX, row.endX)} y={row.center - VARIANCE.barHeight / 2} width={Math.abs(row.endX - layout.zeroX)} height={VARIANCE.barHeight} fill={accentTint(accent, theme)} border={false} radius={0} finish="flat" lift={false} />}
      <Marker x={row.endX} y={row.center} size={VARIANCE.marker} color={accent} />
      <TextLines textLines={row.endpoint} x={row.endX + (row.difference < 0 ? -1 : 1) * (markerExtent(VARIANCE.marker) + VARIANCE.endpointGap)} y={row.center - row.endpoint.height / 2} anchor={row.difference < 0 ? "end" : "start"} />
    </g>)}
  </g>;
}
