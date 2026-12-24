import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Marker, Pill, STATUS_TONES, StyleCard, Surface, TextLines, TitleBlock, TYPE_SCALE,
  accentTint, amountFormatter, cardShadowReach, evenCeil, gridCells, itemColors, measurePill, roundCoordinate,
  styleGeometry, styleText, sumAmounts, useTheme, valuePosition, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

export const BETTER_DIRECTIONS = Object.freeze(["higher", "lower"]);
const CHANGE_ICONS = Object.freeze({ up: "tabler:arrow-up-right", down: "tabler:arrow-down-right", unchanged: "tabler:minus" });
// Card content: the label column's wrap width, the room between the headline and its change, and the gap between the
// change pill and its comparison caption.
const CARD = Object.freeze({ labelWidth: 180, valueGap: 16, captionGap: 2 });
// The sparkline: its plot height, the narrowest plot, the gap between the plot's right end and its peak and zero
// labels, the least room between the first and last period labels, and the gap above them.
const SPARK = Object.freeze({ height: 52, minWidth: 168, scaleGap: 10, periodGap: 12, periodTop: 6, lineWidth: 2 });
// The body: at most this wide and this many cards per row; the footnote's gap below the grid.
const BODY = Object.freeze({ maxWidth: 1000, maxColumns: 4, noteGap: 10 });
const NOTE = "Each sparkline has its own scale, from 0 to its peak · Change: final period minus the one before";

function changeOf(values) {
  return sumAmounts([values.at(-1), -values.at(-2)]);
}

export function changeTone(change, better) {
  if (!better || change === 0) return "neutral";
  return (change > 0) === (better === "higher") ? "positive" : "negative";
}

function wrapped(text, style, maxWidth, measureText) {
  const wordCap = Math.max(maxWidth, ...text.split(/\s+/).map(word => Math.ceil(measureText(word, style))));
  return wrapLines(text, { style, maxWidth, wordCap, measureText });
}

function measureMetric(metric, categories, { measureText, style, treatment, badgeSize, hasIcons }, localize) {
  const change = changeOf(metric.values);
  const peak = Math.max(0, ...metric.values);
  const format = amountFormatter([...metric.values, Math.abs(change)], { prefix: metric.prefix, suffix: metric.suffix }, localize.language);
  const direction = change > 0 ? "up" : change < 0 ? "down" : "unchanged";
  const labelWidth = CARD.labelWidth * treatment.textScale;
  const labelCap = Math.max(labelWidth, ...metric.label.split(/\s+/).map(word => Math.ceil(measureText(word, style.title))));
  const label = wrapTitleBlock({ title: metric.label }, { style, maxWidth: labelWidth, wordCap: labelCap, measureText });
  const value = wrapped(format(metric.values.at(-1)), TYPE_SCALE.display, 10000, measureText);
  const pill = measurePill(`${change > 0 ? "+" : ""}${format(change)}`, { icon: CHANGE_ICONS[direction], measureText });
  const caption = wrapped(localize("vs {0}", [categories.at(-2)]), TYPE_SCALE.small, 10000, measureText);
  const top = wrapped(format(peak), TYPE_SCALE.small, 10000, measureText);
  const zero = wrapped(format(0), TYPE_SCALE.small, 10000, measureText);
  const changeWidth = Math.max(pill.width, caption.width);
  return {
    label, value, pill, caption, top, zero, peak, tone: changeTone(change, metric.better),
    headerWidth: (hasIcons ? badgeSize + treatment.gap : 0) + label.width,
    rowWidth: value.width + CARD.valueGap + changeWidth, changeWidth,
    changeHeight: pill.height + CARD.captionGap + caption.height,
    scaleWidth: Math.max(top.width, zero.width),
  };
}

export function layoutTrendCards({ categories, metrics }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options), shadow = cardShadowReach(options);
  const hasIcons = metrics[0].icon !== undefined;
  const badgeSize = BADGE_SIZES[treatment.icon].badgeSize;
  const measured = metrics.map(metric => measureMetric(metric, categories, { measureText, style, treatment, badgeSize, hasIcons }, localize));
  const periods = [categories[0], categories.at(-1)].map(category => wrapped(category, TYPE_SCALE.small, 10000, measureText));
  const scaleWidth = evenCeil(Math.max(...measured.map(card => card.scaleWidth)));
  const plotWidth = evenCeil(Math.max(SPARK.minWidth, periods[0].width + SPARK.periodGap + periods[1].width));
  const inner = evenCeil(Math.max(
    plotWidth + SPARK.scaleGap + scaleWidth,
    ...measured.flatMap(card => [card.headerWidth, card.rowWidth]),
  ));
  const headerHeight = Math.max(hasIcons ? badgeSize : 0, ...measured.map(card => card.label.height));
  const valueHeight = Math.max(...measured.map(card => Math.max(card.value.height, card.changeHeight)));
  const periodHeight = Math.max(...periods.map(period => period.height));
  const halfLabel = Math.max(...measured.map(card => card.top.height)) / 2;
  const rows = { header: treatment.padding, value: treatment.padding + headerHeight + treatment.gap };
  rows.plot = rows.value + valueHeight + treatment.gap + halfLabel;
  rows.periods = rows.plot + SPARK.height + SPARK.periodTop;
  const cardWidth = inner + treatment.padding * 2 + shadow;
  const cardHeight = rows.periods + periodHeight + treatment.padding + shadow;
  const fitColumns = Math.floor((BODY.maxWidth - treatment.padding * 2 + treatment.gap) / (cardWidth + treatment.gap));
  const grid = gridCells(metrics.length, Math.max(1, Math.min(BODY.maxColumns, fitColumns)));
  const gridWidth = grid.columns * cardWidth + (grid.columns - 1) * treatment.gap;
  const gridHeight = grid.rows * cardHeight + (grid.rows - 1) * treatment.gap;
  const width = treatment.padding * 2 + gridWidth;
  const note = wrapLines(localize(NOTE), { style: TYPE_SCALE.small, maxWidth: gridWidth, measureText });
  const noteY = treatment.padding + gridHeight + BODY.noteGap;
  const height = noteY + note.height + treatment.padding;
  const cards = measured.map((card, index) => {
    const cell = grid.cells[index];
    const values = metrics[index].values;
    const points = values.map((value, at) => ({
      x: roundCoordinate((at * plotWidth) / (values.length - 1)),
      y: roundCoordinate(SPARK.height * (1 - valuePosition(value, 0, card.peak))),
    }));
    return { ...card, points, x: treatment.padding + cell.column * (cardWidth + treatment.gap), y: treatment.padding + cell.row * (cardHeight + treatment.gap) };
  });
  return {
    width, height, inner, cardWidth, cardHeight, headerHeight, valueHeight, badgeSize, hasIcons, treatment, rows,
    plotWidth, periods, cards, note, noteY,
  };
}

function Sparkline({ card, layout, x, y, color }) {
  const theme = useTheme();
  const left = x, right = left + layout.plotWidth, base = y + SPARK.height;
  const points = card.points.map(point => ({ x: x + point.x, y: y + point.y }));
  const line = points.map((point, index) => `${index ? "L" : "M"}${point.x} ${point.y}`).join(" ");
  const last = points.at(-1);
  return <g>
    {card.peak > 0 ? <line x1={left} y1={y} x2={right} y2={y} stroke={theme.colors.rule} strokeWidth={1} strokeDasharray="2 3" /> : null}
    <line x1={left} y1={base} x2={right} y2={base} stroke={theme.colors.line} strokeWidth={1} />
    {card.peak > 0 ? <TextLines textLines={card.top} x={right + SPARK.scaleGap} y={y - card.top.height / 2} textColor={theme.colors.muted} /> : null}
    <TextLines textLines={card.zero} x={right + SPARK.scaleGap} y={base - card.zero.height / 2} textColor={theme.colors.muted} />
    <path d={`M${points[0].x} ${base} ${points.map(point => `L${point.x} ${point.y}`).join(" ")} L${last.x} ${base} Z`} fill={accentTint(color, theme)} />
    <path d={line} fill="none" stroke={color} strokeWidth={SPARK.lineWidth} strokeLinejoin="round" strokeLinecap="round" />
    <Marker x={last.x} y={last.y} size="sm" color={color} />
  </g>;
}

function TrendContent({ metric, card, layout, color }) {
  const theme = useTheme();
  const { treatment, rows, inner, headerHeight, valueHeight, badgeSize, hasIcons } = layout;
  const left = card.x + treatment.padding, top = card.y;
  const labelX = hasIcons ? left + badgeSize + treatment.gap : left;
  const changeX = left + inner - card.changeWidth;
  const changeY = top + rows.value + (valueHeight - card.changeHeight) / 2;
  return <g>
    {hasIcons ? <Badge icon={metric.icon} size={treatment.icon} x={left} y={top + rows.header + (headerHeight - badgeSize) / 2} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} /> : null}
    <TitleBlock titleBlock={card.label} x={labelX} y={top + rows.header + (headerHeight - card.label.height) / 2} />
    <TextLines textLines={card.value} x={left} y={top + rows.value + (valueHeight - card.value.height) / 2} textColor={theme.colors.strong} />
    <Pill pill={card.pill} x={changeX + card.changeWidth - card.pill.width} y={changeY} color={STATUS_TONES[card.tone]} variant="tint" />
    <TextLines textLines={card.caption} x={changeX + card.changeWidth} y={changeY + card.pill.height + CARD.captionGap} anchor="end" textColor={theme.colors.muted} />
    <Sparkline card={card} layout={layout} x={left} y={top + rows.plot} color={color} />
    <TextLines textLines={layout.periods[0]} x={left} y={top + rows.periods} textColor={theme.colors.muted} />
    <TextLines textLines={layout.periods[1]} x={left + layout.plotWidth} y={top + rows.periods} anchor="end" textColor={theme.colors.muted} />
  </g>;
}

export function TrendCardsBody({ metrics, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(metrics.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette || theme.colors.palette });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {metrics.map((metric, index) => {
      const card = layout.cards[index];
      return <StyleCard key={index} x={card.x} y={card.y} width={layout.cardWidth} height={layout.cardHeight} color={colors[index]} treatment={layout.treatment}>
        <TrendContent metric={metric} card={card} layout={layout} color={colors[index]} />
      </StyleCard>;
    })}
    <TextLines textLines={layout.note} x={layout.treatment.padding} y={layout.noteY} textColor={theme.colors.muted} />
  </g>;
}
