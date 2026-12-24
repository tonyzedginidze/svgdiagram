import React from "react";
import {
  englishLabels,
  Surface,
  Connector,
  Marker,
  TextLines,
  wrapLines,
  wrapEyebrow,
  measureLines,
  styleGeometry,
  styleText,
  valueScale,
  amountFormatter,
  spreadLabels,
  placePointLabels,
  markerExtent,
  accentTint,
  accentShade,
  useTheme,
  evenCeil,
  roundCoordinate,
} from "svgdiagram-ai/kit";

// Plot area: the smallest drawn height and the narrowest column pitch for one period.
const PLOT = Object.freeze({ minHeight: 250, minPitch: 64, periodWidth: 88 });
// Header tabs above the plot that name the actual and forecast spans.
const TAB = Object.freeze({ padX: 10, padY: 7 });
// Scenario labels right of the plot: their width limit, the leader run from the last point, and the gap between stacked labels.
const END_LABEL = Object.freeze({ maxWidth: 150, wordCap: 300, leader: 26, gap: 8, valueGap: 2 });
// Forecast paint: the tinted forecast span behind the plot, the scenario band over it, and the band's low and high edges.
const BAND = Object.freeze({ spanOpacity: 0.45, fillOpacity: 0.24, edgeOpacity: 0.8 });
// Marker size on observations and scenario end points, and the clearance around the last observation's value label.
const POINT = Object.freeze({ size: "sm", labelGap: 6 });

const segments = (points) => points.slice(1).map((point, index) => [points[index], point]);

export function layoutForecast({ categories, values, valueLabel, forecastLabel, scenarios, prefix, suffix }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment;
  const actualCount = values.length,
    forecastCount = categories.length - actualCount;
  const amounts = [...values, ...scenarios.flatMap((scenario) => scenario.values)];
  const scale = valueScale(amounts, { ticks: 5 });
  const tickFormat = amountFormatter(scale.ticks, { prefix, suffix }, localize.language),
    format = amountFormatter(amounts, { prefix, suffix }, localize.language);
  const ticks = scale.ticks.map((value) => ({ value, text: measureLines([tickFormat(value)], { style: style.description, measureText }) }));
  const periods = categories.map((label) =>
    wrapLines(label, { style: style.description, maxWidth: PLOT.periodWidth * textScale, wordCap: 200 * textScale, measureText }),
  );
  const tabs = [valueLabel, forecastLabel].map((label) => wrapEyebrow(label, { maxWidth: 240 * textScale, measureText }));
  const pitch = Math.max(
    PLOT.minPitch * textScale,
    ...periods.map((block) => block.width + gap),
    (tabs[0].width + 2 * TAB.padX) / actualCount,
    (tabs[1].width + 2 * TAB.padX) / forecastCount,
  );
  const tabHeight = Math.max(...tabs.map((block) => block.height)) + 2 * TAB.padY;
  const tickWidth = Math.max(...ticks.map((tick) => tick.text.width)),
    tickHeight = Math.max(...ticks.map((tick) => tick.text.height));
  const left = padding + tickWidth + gap,
    right = left + pitch * categories.length,
    split = left + pitch * actualCount,
    top = padding + tabHeight;
  const endLabels = scenarios.map((scenario, index) => {
    const name = wrapLines(scenario.name, { style: style.title, maxWidth: END_LABEL.maxWidth * textScale, wordCap: END_LABEL.wordCap * textScale, measureText });
    const value = measureLines([format(scenario.values.at(-1))], { style: style.description, measureText });
    return { index, name, value, width: Math.max(name.width, value.width), height: name.height + END_LABEL.valueGap + value.height };
  });
  const lastValue = measureLines([format(values.at(-1))], { style: style.title, measureText });
  const plotHeight = Math.max(
    PLOT.minHeight * textScale,
    scale.minimumLength(ticks.map((tick) => tick.text.height), gap),
    endLabels.reduce((sum, label) => sum + label.height + END_LABEL.gap, 0),
  );
  const bottom = top + plotHeight;
  const xAt = (index) => roundCoordinate(left + (index + 0.5) * pitch);
  const yAt = (value) => roundCoordinate(bottom - scale.position(value) * plotHeight);
  const actual = values.map((value, index) => ({ x: xAt(index), y: yAt(value) }));
  const anchor = actual.at(-1);
  const lines = scenarios.map((scenario) => [anchor, ...scenario.values.map((value, index) => ({ x: xAt(actualCount + index), y: yAt(value) }))]);
  const ends = lines.map((points) => points.at(-1));
  // Spread from high to low, so scenarios ending at the same value keep high above low.
  const tops = spreadLabels(
    endLabels.map((label, index) => ({ height: label.height, center: ends[index].y })).reverse(),
    { top, gap: END_LABEL.gap },
  ).reverse();
  const labelX = right + END_LABEL.leader;
  const segmentsOf = (points) => segments(points).map(([from, to]) => ({ first: [from.x, from.y], last: [to.x, to.y] }));
  const [lastLabel] = placePointLabels(
    [
      ...actual.map((point, index) => ({ ...point, key: categories[index], text: index === actualCount - 1 ? lastValue : undefined })),
      ...ends.map((point, index) => ({ ...point, key: scenarios[index].name })),
    ],
    {
      bounds: { x: left, y: top, width: right - left, height: plotHeight },
      reach: markerExtent(POINT.size),
      gap: POINT.labelGap,
      obstacles: [...segmentsOf(actual), ...lines.flatMap(segmentsOf), { first: [split, top], last: [split, bottom] }],
      round: true,
    },
  );
  const periodY = bottom + gap / 2,
    labelBottom = Math.max(...endLabels.map((label, index) => tops[index] + label.height));
  const contentBottom = Math.max(periodY + Math.max(...periods.map((block) => block.height)), bottom + tickHeight / 2, labelBottom);
  return {
    width: evenCeil(labelX + Math.max(...endLabels.map((label) => label.width)) + padding),
    height: evenCeil(contentBottom + padding),
    treatment,
    left,
    right,
    split,
    top,
    bottom,
    pitch,
    tabs,
    tabHeight,
    ticks: ticks.map((tick) => ({ ...tick, y: yAt(tick.value) })),
    periods: periods.map((block, index) => ({ block, x: xAt(index), y: periodY })),
    actual,
    lines,
    endLabels: endLabels.map((label, index) => ({ ...label, end: ends[index], top: tops[index], x: labelX })),
    lastValue: { block: lastValue, x: roundCoordinate(lastLabel.label.x), y: roundCoordinate(lastLabel.label.y) },
  };
}

export function ForecastBody({ layout: l, options }) {
  const theme = useTheme(),
    accent = options.accent ?? theme.colors.accent,
    tint = accentTint(accent, theme),
    shade = accentShade(accent, theme);
  const [low, base, high] = l.lines;
  const band = `M${high.map((point) => `${point.x} ${point.y}`).join(" L")} L${[...low].reverse().map((point) => `${point.x} ${point.y}`).join(" L")} Z`;
  const tabSpans = [
    { x: l.left, width: l.split - l.left, fill: theme.colors.surface, ink: theme.colors.muted },
    { x: l.split, width: l.right - l.split, fill: tint, ink: shade },
  ];
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" />
      <Surface x={l.left} y={l.top} width={l.right - l.left} height={l.bottom - l.top} fill={theme.colors.surface} border={false} finish="flat" radius={0} />
      <rect x={l.split} y={l.top} width={l.right - l.split} height={l.bottom - l.top} fill={tint} fillOpacity={BAND.spanOpacity} />
      {tabSpans.map((span, index) => (
        <g key={index}>
          <rect x={span.x} y={l.top - l.tabHeight} width={span.width} height={l.tabHeight} fill={span.fill} />
          <TextLines textLines={l.tabs[index]} x={span.x + TAB.padX} y={l.top - l.tabHeight + TAB.padY} textColor={span.ink} />
        </g>
      ))}
      {l.ticks.map((tick, index) => (
        <g key={index}>
          <Connector x1={l.left} y1={tick.y} x2={l.right} y2={tick.y} color={tick.value === 0 ? theme.colors.line : theme.colors.edge} lineWidth={1} />
          <TextLines textLines={tick.text} x={l.left - l.treatment.gap} y={tick.y - tick.text.height / 2} anchor="end" textColor={theme.colors.muted} />
        </g>
      ))}
      <Connector x1={l.split} y1={l.top - l.tabHeight} x2={l.split} y2={l.bottom} color={theme.colors.line} lineWidth={1.5} dash="dashed" />
      <path d={band} fill={accent} fillOpacity={BAND.fillOpacity} />
      {[low, high].map((points, index) =>
        segments(points).map(([from, to], j) => (
          <Connector key={`${index}-${j}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} color={accent} lineWidth={1} lineOpacity={BAND.edgeOpacity} cap="round" />
        )),
      )}
      {segments(base).map(([from, to], index) => (
        <Connector key={index} x1={from.x} y1={from.y} x2={to.x} y2={to.y} color={accent} lineWidth={2} dash="dashed" cap="round" />
      ))}
      {segments(l.actual).map(([from, to], index) => (
        <Connector key={index} x1={from.x} y1={from.y} x2={to.x} y2={to.y} color={accent} lineWidth={2} cap="round" />
      ))}
      {l.actual.map((point, index) => (
        <Marker key={index} x={point.x} y={point.y} size={POINT.size} color={accent} backdrop={theme.colors.surface} />
      ))}
      <TextLines textLines={l.lastValue.block} x={l.lastValue.x} y={l.lastValue.y} textColor={theme.colors.strong} />
      {l.endLabels.map((label) => {
        const center = label.top + label.name.height / 2;
        return (
          <g key={label.index}>
            <Connector x1={label.end.x + markerExtent(POINT.size) + 2} y1={label.end.y} x2={label.x - 4} y2={center} color={theme.colors.line} lineWidth={1} />
            <Marker x={label.end.x} y={label.end.y} size={POINT.size} kind={label.index === 1 ? "solid" : "ring"} color={accent} backdrop={theme.colors.surface} />
            <TextLines textLines={label.name} x={label.x} y={label.top} textColor={theme.colors.strong} />
            <TextLines textLines={label.value} x={label.x} y={label.top + label.name.height + END_LABEL.valueGap} textColor={theme.colors.muted} />
          </g>
        );
      })}
      {l.periods.map((period, index) => (
        <TextLines key={index} textLines={period.block} x={period.x} y={period.y} anchor="middle" textColor={theme.colors.muted} />
      ))}
    </g>
  );
}
