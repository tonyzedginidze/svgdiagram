import React from 'react';
import { englishLabels, wrapTitleBlock, TitleBlock, styleText, styleGeometry, amountFormatter, sectorPath, pointOnCircle, valuePosition, Connector, useTheme } from 'svgdiagram-ai/kit';

export function layoutGauge(parameters, measureText, options, localize = englishLabels) {
  const { padding, gap, textScale } = styleGeometry(options), style = styleText(options);
  const values = [parameters.start, parameters.end, parameters.value, ...(parameters.target === undefined ? [] : [parameters.target])];
  const format = amountFormatter(values, parameters, localize.language);
  const block = title => wrapTitleBlock({ title }, { maxWidth: 220 * textScale, wordCap: 600, measureText, style });
  const value = wrapTitleBlock({ title: format(parameters.value), description: parameters.label }, { maxWidth: 240 * textScale, wordCap: 600, measureText, style });
  const start = block(format(parameters.start)), end = block(format(parameters.end));
  const target = parameters.target === undefined ? undefined : block(`${parameters.targetLabel}: ${format(parameters.target)}`);
  const radius = Math.max(146 * textScale, Math.hypot(value.width / 2, value.height + gap) + 22 + gap / 2);
  const halfWidth = Math.max(radius + Math.max(start.width, end.width) / 2 + gap, (target?.width ?? 0) / 2);
  const cx = padding + halfWidth, cy = padding + radius + 10;
  const labelsY = cy + gap;
  const targetY = labelsY + Math.max(start.height, end.height) + gap;
  return { options, padding, gap, radius, cx, cy, value, start, end, target, labelsY, targetY,
    fraction: valuePosition(parameters.value, parameters.start, parameters.end),
    targetFraction: parameters.target === undefined ? undefined : valuePosition(parameters.target, parameters.start, parameters.end),
    width: (halfWidth + padding) * 2, height: (target ? targetY + target.height : labelsY + Math.max(start.height, end.height)) + padding };
}
function GaugeBody({ layout: l }) {
  const theme = useTheme(), accent = l.options.accent ?? theme.colors.accent, inner = l.radius - 22;
  const targetInside = l.targetFraction === undefined ? undefined : pointOnCircle({ cx: l.cx, cy: l.cy, radius: inner - 4, angle: 270 + l.targetFraction * 180 });
  const targetOutside = l.targetFraction === undefined ? undefined : pointOnCircle({ cx: l.cx, cy: l.cy, radius: l.radius + 8, angle: 270 + l.targetFraction * 180 });
  return <g>
    <path d={sectorPath({ cx: l.cx, cy: l.cy, inner, outer: l.radius, start: 270, end: 450 })} fill={theme.colors.edge} />
    {270 + l.fraction * 180 > 270 && <path d={sectorPath({ cx: l.cx, cy: l.cy, inner, outer: l.radius, start: 270, end: 270 + l.fraction * 180 })} fill={accent} />}
    {targetInside && <Connector x1={targetInside[0]} y1={targetInside[1]} x2={targetOutside[0]} y2={targetOutside[1]} color={theme.colors.strong} lineWidth={2} />}
    <TitleBlock titleBlock={l.value} x={l.cx} y={l.cy - l.value.height - l.gap} anchor="middle" />
    <TitleBlock titleBlock={l.start} x={l.cx - l.radius} y={l.labelsY} anchor="middle" />
    <TitleBlock titleBlock={l.end} x={l.cx + l.radius} y={l.labelsY} anchor="middle" />
    {l.target && <TitleBlock titleBlock={l.target} x={l.cx} y={l.targetY} anchor="middle" />}
  </g>;
}
export function renderBody(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutGauge(parameters, measureText, options, localize);
  return { body: <GaugeBody layout={layout} />, width: layout.width, height: layout.height };
}
