import React from "react";
import {
  englishLabels,
  Connector, LegendItem, Marker, TextFitError, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, calendarDay, contrastRatio, decimalIntegerGrid, evenCeil,
  measureLegendItem, mixHex, rationalNumber, readableInk, roundCoordinate, seriesColors, styleText,
  useTheme, valuePosition, valueScale, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const PLOT = Object.freeze({ width: 543, maximum: 1060, height: 171, strip: 39, pad: 14, legendGap: 18 });
const GAP_DIGITS = 8;

const gapCaption = (value) => Number(value.toPrecision(GAP_DIGITS));

function gapShapes(observations) {
  return observations.slice(1).flatMap((item, i) => {
    const prior = observations[i];
    const pair = (p, q, positive) => ({
      positive, points: [[p.x, p.y], [q.x, q.y], [q.x, q.adjustedY], [p.x, p.adjustedY]],
    });
    if (prior.gap === 0 || item.gap === 0 || Math.sign(prior.gap) === Math.sign(item.gap)) {
      return [pair(prior, item, prior.gap > 0 || item.gap > 0)];
    }
    const t = prior.gap / (prior.gap - item.gap);
    const cx = roundCoordinate(prior.x + (item.x - prior.x) * t);
    const cy = roundCoordinate(prior.y + (item.y - prior.y) * t);
    const cut = { x: cx, y: cy, adjustedY: cy };
    return [pair(prior, cut, prior.gap > 0), pair(cut, item, item.gap > 0)];
  });
}

export function layoutInterventionGap({ targetLabel, comparisonLabel, eventLabel, eventDate, unit, observations }, measureText, options, localize = englishLabels) {
  const event = calendarDay(eventDate, "eventDate");
  const records = observations.map((entry) => ({ ...entry, day: calendarDay(entry.date, "observation date") }));
  const earlyCount = records.filter(({ day }) => day < event).length;
  const grid = decimalIntegerGrid(records.flatMap(({ value, comparisonValue }) => [value, comparisonValue]));
  const numerator = grid.values.slice(0, earlyCount * 2).reduce((total, coefficient, i) => total + (i % 2 ? -coefficient : coefficient), 0n);
  const denominator = BigInt(earlyCount);
  const values = records.map(({ day, value, comparisonValue }, i) => {
    const active = day >= event;
    const adjustedNumerator = grid.values[i * 2 + 1] * denominator + numerator;
    const gap = rationalNumber(grid.values[i * 2] * denominator - adjustedNumerator, denominator, grid.exponent);
    const adjusted = rationalNumber(adjustedNumerator, denominator, grid.exponent);
    return { day, value, comparisonValue, adjusted, active, gap };
  });
  const latest = values.at(-1);
  const gapFormat = amountFormatter(values.map(({ gap }) => gapCaption(gap)), undefined, localize.language);
  const signed = (gap) => (gap > 0 ? "+" : "") + gapFormat(gapCaption(gap));
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 177) => wrapLines(text, { style, measureText, maxWidth, wordCap: Math.max(320, maxWidth) });
  const deltaUnit = unit === "%" ? localize("pp") : unit;
  const summary = wrapTitleBlock({
    eyebrow: localize("Latest adjusted gap"), title: signed(latest.gap) + " " + deltaUnit,
    description: localize("Against the comparator with its mean pre-change gap held fixed"),
  }, { measureText, style: styleText(options), maxWidth: 273, wordCap: 450 });
  const history = valueScale(values.flatMap(({ value, comparisonValue, active, adjusted }) => active ? [value, comparisonValue, adjusted] : [value, comparisonValue]), { ticks: 5 });
  const tickFormat = amountFormatter(history.ticks, undefined, localize.language);
  const tickText = history.ticks.map((value) => fit(tickFormat(value)));
  const days = records.map(({ day }) => day);
  const minDay = days[0], maxDay = days.at(-1);
  const dates = records.map(({ date }) => fit(date));
  const captions = values.map(({ active, gap }) => active ? fit(signed(gap), TYPE_SCALE.smallStrong) : null);
  const widths = dates.map((date, i) => Math.max(date.width, captions[i]?.width ?? 0));
  const minimum = Math.max(...days.slice(1).map((day, i) =>
    (widths[i] / 2 + widths[i + 1] / 2 + 12) * (maxDay - minDay) / (day - days[i])));
  const xSpan = evenCeil(Math.max(PLOT.width, minimum));
  if (xSpan > PLOT.maximum) throw new TextFitError("Adjacent dates and gap values are too close to label on the shared date axis");
  const left = evenCeil(Math.max(widths[0] / 2 + 16, ...tickText.map(({ width }) => width + 19)));
  const right = left + xSpan;
  const roll = fit(eventLabel + " · " + eventDate, TYPE_SCALE.smallStrong, 208);
  const plot = fit(localize("Observed measure ({0})", [unit]), TYPE_SCALE.smallStrong, 195);
  const key = [targetLabel, comparisonLabel, localize("Adjusted comparator")].map((label) => measureLegendItem({ label },
    { measureText, shape: "line", size: "sm", maxWidth: 165, wordCap: 320, style: { title: TYPE_SCALE.small } }));
  const keyWidth = key.reduce((sum, { width }) => sum + width, 0) + (key.length - 1) * PLOT.legendGap;
  const headingY = summary.height + 19 + Math.max(...key.map(({ height }) => height)) + 19;
  const top = headingY + Math.max(roll.height, plot.height) + 10;
  const bottom = top + PLOT.height;
  const stripTitle = fit(localize("Gap vs adjusted comparator ({0})", [deltaUnit]), TYPE_SCALE.smallStrong, 250);
  const stripTitleY = bottom + 16;
  const captionHeight = Math.max(...captions.filter(Boolean).map(({ height }) => height));
  const deltaY = stripTitleY + stripTitle.height + 11 + captionHeight + PLOT.strip;
  const datesY = deltaY + PLOT.strip + captionHeight + 15;
  const footY = datesY + Math.max(...dates.map(({ height }) => height)) + 14;
  const x = (day) => roundCoordinate(left + xSpan * valuePosition(day, minDay, maxDay));
  const y = (value) => roundCoordinate(bottom - PLOT.height * history.position(value));
  const points = values.map(({ day, value, comparisonValue, adjusted, active, gap }) => ({
    x: x(day), y: y(value), compY: y(comparisonValue), adjustedY: y(adjusted), active, gap,
  }));
  const after = points.filter(({ active }) => active);
  const maxDelta = Math.max(...after.map(({ gap }) => Math.abs(gap)));
  const stripPitch = Math.min(38, ...after.slice(1).map(({ x }, i) => (x - after[i].x) * 0.56));
  const eventX = x(event);
  const rounding = values.some(({ active, gap }) => active && gap !== gapCaption(gap)) ? localize(" · gaps rounded to eight significant digits") : "";
  const overlap = values.every(({ value, comparisonValue }) => value === comparisonValue) ? localize(" · all three lines coincide where shown") : "";
  const foot = fit(localize("Scenario holds the pre-change mean difference constant{0}{1}", [rounding, overlap]), TYPE_SCALE.small, 480);
  return {
    summary, left, right, top, bottom, headingY, deltaY, points, after, roll, eventX, plot, stripTitle, key, foot, stripPitch, stripTitleY, datesY, footY,
    tickText: tickText.map((text, i) => ({ text, y: y(history.ticks[i]) })),
    dayLabels: dates.map((text, i) => ({ text, x: x(days[i]) })),
    patches: gapShapes(after),
    residual: after.map(({ x, gap }, i) => ({ x, height: maxDelta ? roundCoordinate(PLOT.strip * (gap / maxDelta)) : 0, text: captions[i + earlyCount] })),
    width: evenCeil(Math.max(right + widths.at(-1) / 2, right + stripPitch / 2, left + keyWidth, left + summary.width, left + foot.width) + PLOT.pad),
    height: evenCeil(footY + foot.height + PLOT.pad),
  };
}

function series(points, field) {
  return points.map((point, index) => `${index ? "L" : "M"}${point.x} ${point[field]}`).join("");
}

export function InterventionGapBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const background = theme.grounds[0].background;
  const {
    summary, left, right, top, bottom, headingY, deltaY, points, after, roll, eventX, plot, stripTitle,
    key, foot, stripPitch, tickText, dayLabels, patches, residual, stripTitleY, datesY, footY,
  } = layout;
  const [highlight, compare] = seriesColors(2, { palette: colors.palette, theme });
  const positiveBand = mixHex(highlight, colors.surface, 0.76);
  const negativeBand = mixHex(compare, colors.surface, 0.72);
  const hardestBackdrop = [positiveBand, negativeBand].reduce((backdrop, band) =>
    contrastRatio(colors.contrast, band) < contrastRatio(colors.contrast, backdrop) ? band : backdrop, background);
  const [targetInk, comparisonInk, adjustedInk] = [highlight, compare, colors.muted]
    .map((color) => readableInk(color, colors.contrast, hardestBackdrop, 3.5));
  const [positiveBar, negativeBar] = [highlight, compare]
    .map((color) => readableInk(mixHex(color, colors.surface, 0.35), colors.contrast, background, 3.2));
  let keyX = left;
  return <g>
    <TitleBlock x={left} y={0} titleBlock={summary} />
    {key.map((legendItem, i) => {
      const x = keyX;
      keyX += legendItem.width + PLOT.legendGap;
      return <LegendItem key={i} legendItem={legendItem} x={x} y={summary.height + 19}
        color={[targetInk, comparisonInk, adjustedInk][i]} dash={i === 2 ? "dotted" : undefined} textColor={colors.muted} />;
    })}
    <TextLines x={left} y={headingY} textLines={plot} textColor={colors.strong} />
    <TextLines x={Math.min(right - roll.width, Math.max(left + plot.width + 12, eventX + 6))} y={headingY} textLines={roll} textColor={colors.strong} />
    {tickText.map(({ y, text }) => <g key={y}>
      <Connector x1={left} x2={right} y1={y} y2={y} lineWidth={1} lineOpacity={0.62} />
      <TextLines x={left - 7} y={y - text.height / 2} anchor="end" textLines={text} textColor={colors.muted} />
    </g>)}
    {dayLabels.map(({ x, text }) => <g key={x}>
      <Connector x1={x} x2={x} y1={top} y2={bottom} lineWidth={1} lineOpacity={0.52} />
      <TextLines x={x} y={datesY} textLines={text} textColor={colors.muted} anchor="middle" />
    </g>)}
    {patches.map(({ points, positive }, i) => <polygon key={i} points={points.map((point) => point.join(",")).join(" ")} fill={positive ? positiveBand : negativeBand} />)}
    <path d={series(points, "compY")} fill="none" stroke={comparisonInk} strokeWidth={1.6} />
    <path d={series(after, "adjustedY")} fill="none" stroke={adjustedInk} strokeWidth={1.6} strokeDasharray="3 4" />
    <path d={series(points, "y")} fill="none" stroke={targetInk} strokeWidth={2.3} />
    <Connector x1={eventX} x2={eventX} y1={top} y2={bottom} lineWidth={1} dash="dashed" color={colors.muted} />
    {points.map(({ x, y }, i) => <Marker key={i} x={x} y={y} size="sm" color={targetInk} />)}
    <TextLines x={left} y={stripTitleY} textLines={stripTitle} textColor={colors.strong} />
    <Connector x1={left} x2={right} y1={deltaY} y2={deltaY} lineWidth={1} />
    {residual.map(({ x, height, text }, i) => <g key={i}>
      {height !== 0 && <rect x={x - stripPitch / 2} y={height > 0 ? deltaY - height : deltaY}
        width={stripPitch} height={Math.abs(height)} fill={height > 0 ? positiveBar : negativeBar} />}
      <TextLines x={x} y={height < 0 ? deltaY - height + 3 : deltaY - height - text.height - 2} anchor="middle" textLines={text} textColor={colors.strong} />
    </g>)}
    <TextLines x={left} y={footY} textLines={foot} textColor={colors.muted} />
  </g>;
}
