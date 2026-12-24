import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Divider, MARKER_SIZES, Marker, Pill, STATUS_TONES, StyleCard, TextLines, TitleBlock, TYPE_SCALE,
  amountFormatter, evenCeil, itemColors, measurePill, roundCoordinate, styleGeometry, styleText, sumAmounts, useTheme,
  valuePosition, wrapEyebrow, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

export const BETTER_DIRECTIONS = Object.freeze(["higher", "lower"]);
const CHANGE_ICONS = Object.freeze({ up: "tabler:arrow-up-right", down: "tabler:arrow-down-right", unchanged: "tabler:minus" });
const TARGET_ICONS = Object.freeze({ met: "tabler:circle-check", missed: "tabler:circle-x" });
// The metric column's wrap width and the widest a whole word may push it; headers wrap at the column width.
const COLUMN = Object.freeze({ itemMin: 140, itemMax: 220, headerMax: 140 });
// The inline trend: its plot height, its narrowest width, and the gap between its right end and its high and low labels.
const SPARK = Object.freeze({ height: 30, minWidth: 128, scaleGap: 8, lineWidth: 2, marker: "sm" });

function plain(text, style, measureText) {
  return wrapLines(text, { style, maxWidth: 10000, measureText });
}

function changeOf(values) {
  return sumAmounts([values.at(-1), -values.at(-2)]);
}

function changeTone(change, better) {
  if (!better || change === 0) return "neutral";
  return (change > 0) === (better === "higher") ? "positive" : "negative";
}

// Met means the final value reaches the target in the supplied favorable direction, equality included.
function targetMet(value, target, better) {
  return better === "higher" ? value >= target : value <= target;
}

function measureRow(metric, { measureText, text, maxWidth }, localize) {
  const change = changeOf(metric.values);
  const low = Math.min(...metric.values), high = Math.max(...metric.values);
  const current = metric.values.at(-1);
  const format = amountFormatter([...metric.values, Math.abs(change), ...(metric.target === undefined ? [] : [metric.target])], { prefix: metric.prefix, suffix: metric.suffix }, localize.language);
  const direction = change > 0 ? "up" : change < 0 ? "down" : "unchanged";
  const item = wrapTitleBlock({ title: metric.label, description: metric.description }, { style: text, maxWidth, wordCap: Infinity, measureText });
  const value = plain(format(current), TYPE_SCALE.title, measureText);
  const pill = measurePill(`${change > 0 ? "+" : ""}${format(change)}`, { icon: CHANGE_ICONS[direction], measureText });
  const highLabel = plain(format(high), TYPE_SCALE.small, measureText);
  const lowLabel = low === high ? null : plain(format(low), TYPE_SCALE.small, measureText);
  const target = metric.target === undefined ? null : {
    met: targetMet(current, metric.target, metric.better),
    pill: measurePill(format(metric.target), { icon: TARGET_ICONS[targetMet(current, metric.target, metric.better) ? "met" : "missed"], measureText }),
  };
  return { item, value, pill, tone: changeTone(change, metric.better), low, high, highLabel, lowLabel, target };
}

function sparkPoints(values, low, high, plotWidth) {
  return values.map((value, index) => ({
    x: roundCoordinate((index * plotWidth) / (values.length - 1)),
    y: roundCoordinate(low === high ? SPARK.height / 2 : SPARK.height * (1 - valuePosition(value, low, high))),
  }));
}

export function layoutSparklineTable({ itemLabel, valueLabel, changeLabel, targetLabel, categories, metrics }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), text = styleText(options);
  const { padding, gap } = treatment;
  const hasIcons = metrics[0].icon !== undefined;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const hasTargets = metrics.some((metric) => metric.target !== undefined);
  const header = (label) => {
    const cap = Math.max(COLUMN.headerMax, ...label.toUpperCase().split(/\s+/).map((word) => Math.ceil(measureText(word, TYPE_SCALE.eyebrow))));
    return wrapEyebrow(label, { maxWidth: COLUMN.headerMax, wordCap: cap, measureText });
  };
  const span = `${categories[0]} – ${categories.at(-1)}`;
  const headers = { item: header(itemLabel), trend: header(span), value: header(valueLabel), change: header(changeLabel), ...(hasTargets && { target: header(targetLabel) }) };
  const rows = metrics.map((metric) => measureRow(metric, { measureText, text, maxWidth: COLUMN.itemMax * treatment.textScale }, localize));
  const scaleWidth = Math.max(...rows.flatMap((row) => [row.highLabel.width, row.lowLabel?.width ?? 0]));
  const plotWidth = evenCeil(Math.max(SPARK.minWidth, headers.trend.width - SPARK.scaleGap - scaleWidth));
  const lead = hasIcons ? iconSize + gap : 0;
  const widths = {
    item: evenCeil(Math.max(COLUMN.itemMin, headers.item.width, ...rows.map((row) => lead + row.item.width))),
    trend: evenCeil(Math.max(headers.trend.width, plotWidth + SPARK.scaleGap + scaleWidth)),
    value: evenCeil(Math.max(headers.value.width, ...rows.map((row) => row.value.width))),
    change: evenCeil(Math.max(headers.change.width, ...rows.map((row) => row.pill.width))),
    ...(hasTargets && { target: evenCeil(Math.max(headers.target.width, ...rows.map((row) => row.target?.pill.width ?? 0))) }),
  };
  const columnGap = gap * 2;
  const lefts = {};
  let cursor = padding;
  for (const key of Object.keys(widths)) { lefts[key] = cursor; cursor += widths[key] + columnGap; }
  const width = cursor - columnGap + padding;
  const labelHeight = Math.max(...rows.map((row) => row.highLabel.height));
  const markerReach = MARKER_SIZES[SPARK.marker].discRadius;
  const trendHeight = SPARK.height + Math.max(labelHeight, markerReach * 2);
  const headerHeight = evenCeil(Math.max(...Object.values(headers).map((block) => block.height)) + padding * 2);
  const rowHeight = evenCeil(Math.max(hasIcons ? iconSize : 0, trendHeight, ...rows.map((row) => Math.max(row.item.height, row.value.height, row.pill.height, row.target?.pill.height ?? 0))) + padding * 2);
  return {
    treatment, width, height: headerHeight + rowHeight * metrics.length + padding, headerHeight, rowHeight, hasIcons, iconSize,
    headers, widths, lefts, plotWidth,
    rows: rows.map((row, index) => ({
      ...row, center: headerHeight + index * rowHeight + rowHeight / 2, bottom: headerHeight + (index + 1) * rowHeight,
      points: sparkPoints(metrics[index].values, row.low, row.high, plotWidth),
    })),
  };
}

function Sparkline({ row, x, top, layout, color }) {
  const theme = useTheme();
  const points = row.points.map((point) => ({ x: x + point.x, y: top + point.y }));
  const path = points.map((point, index) => `${index ? "L" : "M"}${point.x} ${point.y}`).join(" ");
  const highIndex = row.points.findIndex((_, index) => layout.values[index] === row.high);
  const lowIndex = row.low === row.high ? -1 : row.points.findIndex((_, index) => layout.values[index] === row.low);
  const labelX = x + layout.plotWidth + SPARK.scaleGap;
  return <g>
    {(row.lowLabel ? [top, top + SPARK.height] : [top + SPARK.height / 2]).map((y) =>
      <line key={y} x1={x} y1={y} x2={x + layout.plotWidth} y2={y} stroke={theme.colors.rule} strokeWidth={1} strokeDasharray="2 3" />)}
    <path d={path} fill="none" stroke={color} strokeWidth={SPARK.lineWidth} strokeLinejoin="round" strokeLinecap="round" />
    {lowIndex >= 0 ? <Marker x={points[lowIndex].x} y={points[lowIndex].y} size={SPARK.marker} kind="hollow" color={color} /> : null}
    <Marker x={points[highIndex].x} y={points[highIndex].y} size={SPARK.marker} kind="solid" color={color} />
    <TextLines textLines={row.highLabel} x={labelX} y={(row.lowLabel ? top : top + SPARK.height / 2) - row.highLabel.height / 2} textColor={theme.colors.muted} />
    {row.lowLabel ? <TextLines textLines={row.lowLabel} x={labelX} y={top + SPARK.height - row.lowLabel.height / 2} textColor={theme.colors.muted} /> : null}
  </g>;
}

function TableContents({ metrics, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(metrics.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette || theme.colors.palette });
  const { treatment, headerHeight, iconSize, lefts, widths, headers } = layout;
  const { padding, gap } = treatment;
  const endX = (key) => lefts[key] + widths[key];
  return <g>
    <TextLines textLines={headers.item} x={lefts.item} y={(headerHeight - headers.item.height) / 2} />
    <TextLines textLines={headers.trend} x={lefts.trend} y={(headerHeight - headers.trend.height) / 2} />
    <TextLines textLines={headers.value} x={endX("value")} anchor="end" y={(headerHeight - headers.value.height) / 2} />
    <TextLines textLines={headers.change} x={endX("change")} anchor="end" y={(headerHeight - headers.change.height) / 2} />
    {headers.target ? <TextLines textLines={headers.target} x={endX("target")} anchor="end" y={(headerHeight - headers.target.height) / 2} /> : null}
    <Divider x={padding} y={headerHeight} length={layout.width - padding * 2} />
    {metrics.map((metric, index) => {
      const row = layout.rows[index];
      const color = options.cardFill === "solid" ? theme.colors.strong : colors[index];
      const itemX = lefts.item + (layout.hasIcons ? iconSize + gap : 0);
      return <g key={index}>
        {layout.hasIcons ? <Badge icon={metric.icon} size={treatment.icon} x={lefts.item} y={row.center - iconSize / 2}
          radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={colors[index]} /> : null}
        <TitleBlock titleBlock={row.item} x={itemX} y={row.center - row.item.height / 2} />
        <Sparkline row={row} x={lefts.trend} top={row.center - SPARK.height / 2} layout={{ ...layout, values: metric.values }} color={color} />
        <TextLines textLines={row.value} x={endX("value")} anchor="end" y={row.center - row.value.height / 2} textColor={theme.colors.strong} />
        <Pill pill={row.pill} x={endX("change") - row.pill.width} y={row.center - row.pill.height / 2} color={STATUS_TONES[row.tone]} variant="tint" />
        {row.target ? <Pill pill={row.target.pill} x={endX("target") - row.target.pill.width} y={row.center - row.target.pill.height / 2}
          color={STATUS_TONES[row.target.met ? "positive" : "negative"]} variant="tint" /> : null}
        {index < metrics.length - 1 ? <Divider x={padding} y={row.bottom} length={layout.width - padding * 2} /> : null}
      </g>;
    })}
  </g>;
}

export function SparklineTableBody({ metrics, layout, options }) {
  return <StyleCard x={0} y={0} width={layout.width} height={layout.height} color={options.accent} treatment={layout.treatment}>
    <TableContents metrics={metrics} layout={layout} options={options} />
  </StyleCard>;
}
