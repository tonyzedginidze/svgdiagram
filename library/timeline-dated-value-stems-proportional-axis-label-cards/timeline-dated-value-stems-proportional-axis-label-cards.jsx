import React from "react";
import {
  englishLabels,
  Connector,
  Marker,
  KeyValue,
  KEY_VALUE,
  Surface,
  TextFitError,
  TextLines,
  TYPE_SCALE,
  amountFormatter,
  calendarDay,
  evenCeil,
  itemColors,
  markerExtent,
  measureLines,
  measureKeyValue,
  roundCoordinate,
  styleGeometry,
  styleText,
  boxesOverlap,
  sumAmounts,
  mixHex,
  useTheme,
  valuePosition,
  valueScale,
  wrapLines,
} from "svgdiagram-ai/kit";

// The value plot: the height of its tallest stem, the widths tried until every card is placed, and its value ticks.
const PLOT = Object.freeze({ height: 200, minWidth: 560, widthChoices: 4, ticks: 4, tickGap: 8, yearGap: 6 });
// One event's label card: its text column, inner padding, gap to its neighbours, how far inside its edges its stem must
// meet it, and its gap above its head.
const CARD = Object.freeze({ maxWidth: 120, wordCap: 220, padding: 8, lineGap: 1, gap: 8, inset: 12, headGap: 6 });
// Stems: the head marker, the tinted column that gives each amount its mass, and the clearance cards keep from stems.
const STEM = Object.freeze({ marker: "md", column: 20, columnMix: 0.72, clearance: 6 });

const yearStart = (year) => calendarDay(`${String(year).padStart(4, "0")}-01-01`, "year");

function measureCard(event, formatValue, style, measureText, scale) {
  const wrap = { maxWidth: CARD.maxWidth * scale, wordCap: CARD.wordCap * scale, measureText };
  const value = measureLines([formatValue(event.value)], { style: style.title, measureText });
  const label = wrapLines(event.label, { ...wrap, style: TYPE_SCALE.smallStrong });
  const description = event.description === undefined ? null : wrapLines(event.description, { ...wrap, style: TYPE_SCALE.small });
  const date = measureLines([event.date], { style: TYPE_SCALE.small, measureText });
  const parts = [value, label, description, date].filter(Boolean);
  return {
    value, label, description, date,
    width: Math.ceil(Math.max(...parts.map((part) => part.width)) + CARD.padding * 2),
    height: Math.ceil(parts.reduce((sum, part) => sum + part.height, 0) + CARD.lineGap * (parts.length - 1) + CARD.padding * 2),
  };
}

// Years labelled every step years, the smallest step whose labels clear each other at this plot width.
function yearAxis(firstYear, lastYear, xOfDay, measureText) {
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, index) => firstYear + index);
  const labels = years.map((year) => ({ year, text: measureLines([String(year)], { style: TYPE_SCALE.small, measureText }) }));
  const yearWidth = xOfDay(yearStart(firstYear + 1)) - xOfDay(yearStart(firstYear));
  const widest = Math.max(...labels.map(({ text }) => text.width));
  const step = [1, 2, 5, 10].find((candidate) => candidate * yearWidth >= widest + PLOT.yearGap * 2) ?? 20;
  return {
    boundaries: [...years, lastYear + 1].filter((year) => yearWidth >= 6 || year % step === 0).map((year) => xOfDay(yearStart(year))),
    labels: labels.filter(({ year }) => year % step === 0 || step === 1).map(({ year, text }) => ({
      text,
      x: (xOfDay(yearStart(year)) + xOfDay(yearStart(year + 1))) / 2,
    })),
  };
}

const boxOf = (x, y, width, height) => ({ left: x, top: y, right: x + width, bottom: y + height });

// Where a card may sit at height y: centred over its head, else slid to the plot's edge or just clear of a card already
// placed, as long as its own stem still meets it CARD.inset inside its edges; nearest the centre first.
function slides(stem, card, y, placed, left, right) {
  const centred = stem.x - card.width / 2;
  const xs = [centred, left, right - card.width, ...placed.flatMap(({ box }) => [box.right + CARD.gap, box.left - CARD.gap - card.width])];
  return xs
    .filter((x) => x >= left && x + card.width <= right && stem.x >= x + CARD.inset && stem.x <= x + card.width - CARD.inset)
    .sort((a, b) => Math.abs(a - centred) - Math.abs(b - centred))
    .map((x) => ({ x, y }));
}

// The heights a card may take: hugging its head, or, when stacked, just above the cards already placed, nearest first.
function heights(stem, card, stacked, placed) {
  const hug = stem.headY - markerExtent(STEM.marker) - CARD.headGap - card.height;
  if (!stacked) return [hug];
  return [hug - card.height - CARD.gap, ...placed.map(({ box }) => box.top - CARD.gap - card.height)].filter((y) => y < hug).sort((a, b) => b - a);
}

// Every choice of which cards stack one level higher, fewest stacked first.
function stackings(count) {
  const stacked = (mask) => mask.toString(2).replaceAll("0", "").length;
  return Array.from({ length: 2 ** count }, (_, mask) => mask).sort((a, b) => stacked(a) - stacked(b) || a - b);
}

// Each card hugs its own head, in date order: directly above it or slid sideways when an earlier card is in the way.
// Only when no such placement holds every card do the fewest cards stack just above their neighbours on a short leader.
function placeCards(stems, cards, left, right, axisY) {
  const extent = markerExtent(STEM.marker);
  const heads = stems.map((stem) => boxOf(stem.x - extent, stem.headY - extent, extent * 2, extent * 2));
  const stemBoxes = stems.map((stem) => boxOf(stem.x - STEM.clearance, stem.headY, STEM.clearance * 2, axisY - stem.headY));
  const attempt = (mask) => {
    const placed = [];
    const order = stems.map((_, index) => index).sort((a, b) => (mask >> a & 1) - (mask >> b & 1) || a - b);
    for (const index of order) {
      const stem = stems[index], card = cards[index];
      const level = mask >> index & 1;
      const clear = ({ x, y }) => {
        const box = boxOf(x, y, card.width, card.height);
        const leader = boxOf(stem.x - 1, box.bottom, 2, stem.headY - extent - box.bottom);
        return box.bottom <= axisY - CARD.gap
          && placed.every((other) => !boxesOverlap(box, other.box, CARD.gap / 2) && !(level && boxesOverlap(leader, other.box)) && !(other.leader && boxesOverlap(box, other.leader)))
          && heads.every((head, other) => other === index || !boxesOverlap(box, head, STEM.clearance))
          && stemBoxes.every((stemBox, other) => other === index || !boxesOverlap(box, stemBox));
      };
      const choice = heights(stem, card, level, placed).flatMap((y) => slides(stem, card, y, placed, left, right)).find(clear);
      if (!choice) return null;
      const box = boxOf(choice.x, choice.y, card.width, card.height);
      placed.push({ index, box, stacked: level > 0, leader: level ? boxOf(stem.x - 1, box.bottom, 2, stem.headY - extent - box.bottom) : null });
    }
    return placed.sort((a, b) => a.index - b.index);
  };
  for (const mask of stackings(stems.length)) {
    const placed = attempt(mask);
    if (placed) return placed;
  }
  return null;
}

export function layoutValueStems({ events, valueLabel, prefix, suffix, totalLabel }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options), scale = treatment.textScale, { padding, gap } = treatment;
  const values = events.map(({ value }) => value);
  const total = totalLabel === undefined ? undefined : sumAmounts(values);
  const formatValue = amountFormatter(total === undefined ? values : [...values, total], { prefix, suffix }, localize.language);
  const peak = Math.max(...values);
  // Gridlines stop at the tallest stem, which sets the plot's height; an all-zero chart keeps the scale's own ticks.
  const scaleValues = valueScale([0, ...values, peak === 0 ? 1 : 0], { ticks: PLOT.ticks });
  const tickValues = peak > 0 ? scaleValues.ticks.filter((tick) => tick <= peak) : scaleValues.ticks;
  const position = (value) => (peak > 0 ? valuePosition(value, 0, peak) : scaleValues.position(value));
  const formatTick = amountFormatter(tickValues, { prefix, suffix }, localize.language);
  const tickTexts = tickValues.map((tick) => measureLines([formatTick(tick)], { style: TYPE_SCALE.small, measureText }));
  const cards = events.map((event) => measureCard(event, formatValue, style, measureText, scale));
  const days = events.map(({ date }, index) => calendarDay(date, `events[${index}].date`));
  const years = days.map((day) => Number(new Date(day * 86400000).toISOString().slice(0, 4)));
  const firstYear = Math.min(...years), lastYear = Math.max(...years);
  const domainStart = yearStart(firstYear), domainEnd = yearStart(lastYear + 1);
  const cardGutter = Math.max(...cards.map(card => card.width)) / 2;
  const tickX = padding + Math.max(...tickTexts.map(({ width }) => width));
  const plotLeft = tickX + PLOT.tickGap + cardGutter;
  const plotHeight = PLOT.height * scale;
  const axisY = 0;
  const yOf = (value) => roundCoordinate(axisY - position(value) * plotHeight);
  const header = measureLines([valueLabel], { style: TYPE_SCALE.smallStrong, measureText });
  const totalValue = total === undefined ? null : formatValue(total);
  const totalRow = totalValue === null ? null : measureKeyValue({ label: totalLabel, value: totalValue }, {
    width: Math.ceil(Math.max(KEY_VALUE.minLabel, measureLines([totalLabel], { style: TYPE_SCALE.body, measureText }).width)) + Math.ceil(measureLines([totalValue], { style: TYPE_SCALE.bodyStrong, measureText }).width) + KEY_VALUE.gap, measureText,
  });
  const minimumWidth = Math.max(PLOT.minWidth * scale, header.width + (totalRow ? gap + totalRow.width : 0));
  const separations = days.slice(1).flatMap((day, index) => day === days[index] ? [] : [((cards[index].width + cards[index + 1].width) / 2 + CARD.gap) * (domainEnd - domainStart) / (day - days[index])]);
  const separatedWidth = Math.max(minimumWidth, ...separations);
  const widths = Array.from({ length: PLOT.widthChoices }, (_, index) => minimumWidth + (separatedWidth - minimumWidth) * index / (PLOT.widthChoices - 1));
  for (const width of widths) {
    const plotRight = plotLeft + width;
    const xOfDay = (day) => roundCoordinate(plotLeft + valuePosition(day, domainStart, domainEnd) * width);
    const stems = events.map((event, index) => ({ x: xOfDay(days[index]), headY: yOf(event.value) }));
    const plotTop = axisY - plotHeight;
    const placed = placeCards(stems, cards, plotLeft - cardGutter, plotRight + cardGutter, axisY);
    if (!placed) continue;
    const axis = yearAxis(firstYear, lastYear, xOfDay, measureText);
    const headerHeight = Math.max(header.height, totalRow?.height ?? 0);
    const contentTop = Math.min(plotTop - tickTexts.at(-1).height / 2, ...placed.map(({ box }) => box.top));
    const headerY = contentTop - gap - headerHeight;
    const shift = padding - headerY;
    const yearLabelY = axisY + PLOT.yearGap;
    const bottom = yearLabelY + Math.max(...axis.labels.map(({ text }) => text.height), 0);
    const contentRight = Math.max(plotRight, ...placed.map(({ box }) => box.right));
    return {
      width: evenCeil(contentRight + padding),
      height: evenCeil(bottom + shift + padding),
      shift, tickX, plotLeft, plotRight, axisY, plotTop,
      header, headerY: headerY + (headerHeight - header.height) / 2,
      totalRow, totalY: headerY + (headerHeight - (totalRow?.height ?? 0)) / 2,
      ticks: tickValues.map((tick, index) => ({ y: yOf(tick), text: tickTexts[index] })),
      axis, yearLabelY,
      stems: stems.map((stem, index) => ({ ...stem, card: cards[index], box: placed[index].box, stacked: placed[index].stacked })),
    };
  }
  throw new TextFitError("Event cards cannot each sit over their own stem, even stacked one level, at any supported plot width; shorten labels or descriptions, or space the dates further apart");
}

function EventCard({ card, x, y }) {
  const theme = useTheme();
  let top = y + CARD.padding;
  const line = (block, color) => {
    const node = <TextLines textLines={block} x={x + CARD.padding} y={top} textColor={color} />;
    top += block.height + CARD.lineGap;
    return node;
  };
  return (
    <g>
      <Surface x={x} y={y} width={card.width} height={card.height} />
      {line(card.value, theme.colors.strong)}
      {line(card.label, theme.colors.strong)}
      {card.description ? line(card.description, theme.colors.muted) : null}
      {line(card.date, theme.colors.muted)}
    </g>
  );
}

export function ValueStemsBody({ layout: l, options }) {
  const theme = useTheme();
  const colors = itemColors(l.stems.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette || theme.colors.palette });
  const extent = markerExtent(STEM.marker);
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" />
      <g transform={`translate(0 ${l.shift})`}>
        <TextLines textLines={l.header} x={l.plotLeft} y={l.headerY} textColor={theme.colors.body} />
        {l.totalRow ? <KeyValue keyValue={l.totalRow} x={l.plotRight - l.totalRow.width} y={l.totalY} /> : null}
        {l.ticks.map((tick, index) => (
          <g key={index}>
            {index > 0 ? <Connector x1={l.plotLeft} y1={tick.y} x2={l.plotRight} y2={tick.y} lineWidth={1} color={theme.colors.edge} /> : null}
            <TextLines textLines={tick.text} x={l.tickX} y={tick.y - tick.text.height / 2} anchor="end" textColor={theme.colors.muted} />
          </g>
        ))}
        {l.axis.boundaries.slice(1, -1).map((x, index) => (
          <Connector key={index} x1={x} y1={l.axisY} x2={x} y2={l.axisY + PLOT.yearGap - 2} lineWidth={1} />
        ))}
        {l.axis.labels.map(({ text, x }, index) => (
          <TextLines key={index} textLines={text} x={x} y={l.yearLabelY} anchor="middle" textColor={theme.colors.muted} />
        ))}
        <Connector x1={l.plotLeft} y1={l.axisY} x2={l.plotRight} y2={l.axisY} />
        {l.stems.map((stem, index) => (
          <g key={index}>
            {l.axisY - stem.headY > 0 ? <Surface x={stem.x - STEM.column / 2} y={stem.headY} width={STEM.column} height={l.axisY - stem.headY} radius={0} fill={mixHex(colors[index], theme.colors.surface, STEM.columnMix)} border={false} finish="flat" lift={false} /> : null}
            {l.axisY - stem.headY > extent ? <Connector x1={stem.x} y1={l.axisY} x2={stem.x} y2={stem.headY + extent} color={colors[index]} /> : null}
            {stem.stacked ? <Connector x1={stem.x} y1={stem.box.bottom} x2={stem.x} y2={stem.headY - extent} lineWidth={1} /> : null}
            <Marker x={stem.x} y={stem.headY} size={STEM.marker} color={colors[index]} backdrop={theme.colors.soft} />
            <EventCard card={stem.card} x={stem.box.left} y={stem.box.top} />
          </g>
        ))}
      </g>
    </g>
  );
}
