import React from "react";
import {
  englishLabels,
  Connector, Marker, TextFitError, TextLines, TitleBlock, TYPE_SCALE, calendarDate, calendarDay, evenCeil, mixHex, readableInk,
  roundCoordinate, scopedId, seriesColors, styleText, useTheme, valuePosition, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const PLOT = Object.freeze({ width: 540, height: 214, ledger: 195, gate: 8 });
const SHORT_MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function labelDate(day, withYear, localize) {
  const date = calendarDate(day);
  if (localize.language) return new Intl.DateTimeFormat(localize.language, { year: withYear ? "numeric" : undefined, month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(date));
  return SHORT_MONTH[Number(date.slice(5, 7)) - 1] + " " + Number(date.slice(8, 10)) + (withYear ? ", " + date.slice(0, 4) : "");
}

export function layoutForecastWindowTightening({ targetDate, checkpoints }, measureText, options, localize = englishLabels) {
  const target = calendarDay(targetDate, "targetDate");
  const reviews = checkpoints.map(({ date, earliestDate, latestDate }) => ({
    review: calendarDay(date, "date"), early: calendarDay(earliestDate, "earliestDate"), late: calendarDay(latestDate, "latestDate"),
  }));
  const allDates = reviews.flatMap(({ review, early, late }) => [review, early, late]).concat(target);
  const withYear = calendarDate(Math.min(...allDates)).slice(0, 4) !== calendarDate(Math.max(...allDates)).slice(0, 4);
  const dateLabel = (value) => labelDate(value, withYear, localize);
  const spanLabel = (amount) => localize(amount === 1 ? "{0} day" : "{0} days", [amount]);
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 174) => wrapLines(text, { measureText, style, maxWidth, wordCap: maxWidth + 34 });
  const first = reviews[0], last = reviews.at(-1);
  const movement = last.early > target ? localize("Latest window starts after the target")
    : last.late <= target ? localize("Latest window ends on or before the target") : localize("Latest window includes dates beyond the target");
  const summary = wrapTitleBlock({
    eyebrow: localize("First and latest window spans"),
    title: localize("{0} to {1}", [spanLabel(first.late - first.early), spanLabel(last.late - last.early)]), description: movement,
  }, { measureText, style: styleText(options), maxWidth: 345, wordCap: 387 });
  const low = Math.min(target, ...reviews.map(({ early }) => early));
  const high = Math.max(target, ...reviews.map(({ late }) => late));
  const pad = Math.max(1, Math.ceil((high - low) / 10));
  const min = low - pad, max = high + pad;
  const ticks = [...new Set(Array.from({ length: 5 }, (_, index) => Math.round(low + (high - low) * index / 4)))];
  const tickText = ticks.map((day) => fit(dateLabel(day)));
  const targetLabel = fit(localize("Target · {0}", [dateLabel(target)]), TYPE_SCALE.smallStrong, 217);
  const left = Math.max(targetLabel.width, ...tickText.map(({ width }) => width)) + 15;
  const reviewSpan = last.review - first.review;
  const shortGap = Math.min(...reviews.slice(1).map(({ review }, i) => review - reviews[i].review));
  const width = evenCeil(Math.max(PLOT.width, 16 * reviewSpan / shortGap));
  if (width > 794) throw new TextFitError("The review dates are too unevenly spaced to label in a compact window chart");
  const top = summary.height + 60;
  const bottom = top + PLOT.height;
  const x = (day) => roundCoordinate(left + width * valuePosition(day, first.review, last.review));
  const y = (day) => roundCoordinate(bottom - PLOT.height * valuePosition(day, min, max));
  const axisRight = left + width;
  const marks = reviews.map(({ review, early, late }, index) => ({
    x: x(review), upper: y(late), lower: y(early), index: index + 1,
    tag: fit(String(index + 1), TYPE_SCALE.smallStrong),
    detail: fit(localize("{0} review", [dateLabel(review)]), TYPE_SCALE.smallStrong),
    range: fit(dateLabel(early) + " – " + dateLabel(late)),
    duration: fit(spanLabel(late - early), TYPE_SCALE.smallStrong),
  }));
  const axes = [fit(localize("Estimated delivery date"), TYPE_SCALE.smallStrong), fit(localize("Review dates"), TYPE_SCALE.smallStrong), fit(localize("Recorded windows"), TYPE_SCALE.smallStrong)];
  const ledgerHeadingY = top + 1;
  let rowY = ledgerHeadingY + axes[2].height + 8;
  const ledger = marks.map((mark) => {
    const y = rowY;
    rowY += mark.detail.height + mark.range.height + mark.duration.height + 9;
    return { ...mark, y };
  });
  const ledgerX = axisRight + 53;
  const meta = fit(localize("Lines connect recorded bounds · gates mark actual reviews"), TYPE_SCALE.small, 500);
  const key = [localize("Recorded window"), localize("Later than target")].map((word) => fit(word));
  return {
    width: evenCeil(ledgerX + PLOT.ledger), height: evenCeil(Math.max(bottom + 92, rowY + 12)),
    summary, top, bottom, left, axisRight, targetY: y(target), targetLabel, marks, ledger, ledgerX, ledgerHeadingY, key, axes, meta,
    ticks: ticks.map((day, i) => ({ y: y(day), label: tickText[i] })).filter(({ y: lineY }) => Math.abs(lineY - y(target)) >= 13),
  };
}

const points = (pts) => pts.map((pair) => pair.join(",")).join(" ");

export function ForecastWindowTighteningBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { summary, top, bottom, left, axisRight, targetY, targetLabel, marks, ledger, ledgerX, ledgerHeadingY, key, axes, meta, ticks } = layout;
  const [windowInk, lateInk] = seriesColors(2, { palette: colors.palette, theme });
  const ground = theme.grounds[0].background;
  const windowFill = mixHex(ground, windowInk, 0.14);
  const lateFill = mixHex(windowFill, lateInk, 0.17);
  const boundaryInk = [ground, windowFill, lateFill].reduce(
    (ink, fill) => readableInk(ink, colors.contrast, fill, 3.3), windowInk
  );
  const tagInk = readableInk(windowInk, colors.contrast, ground);
  const clip = scopedId("late-forecast-window", [targetY, top, axisRight]);
  const area = points([...marks.map(({ x, upper }) => [x, upper]), ...marks.toReversed().map(({ x, lower }) => [x, lower])]);
  return <g>
    <defs>
      <clipPath id={clip}><rect x={left - PLOT.gate} y={top} width={axisRight - left + PLOT.gate * 2} height={Math.max(0, targetY - top)} /></clipPath>
    </defs>
    <TitleBlock titleBlock={summary} x={left} y={0} />
    {key.map((label, index) => {
      const x = left + 402 + (index ? key[0].width + 36 : 0);
      return <g key={index}>
        <rect x={x} y={summary.height - 12} width={12} height={9} rx={1.5} fill={index ? lateInk : windowInk} fillOpacity={index ? 0.27 : 0.19} />
        <TextLines x={x + 17} y={summary.height - 14} textLines={label} textColor={colors.muted} />
      </g>;
    })}
    <TextLines x={left} y={top - 29} textLines={axes[0]} textColor={colors.strong} />
    <TextLines x={ledgerX} y={ledgerHeadingY} textLines={axes[2]} textColor={colors.strong} />
    {ticks.map(({ y, label }) => <g key={y}>
      <Connector x1={left} x2={axisRight} y1={y} y2={y} lineWidth={1} lineOpacity={0.68} />
      <TextLines x={left - 9} y={y - label.height / 2} textLines={label} anchor="end" textColor={colors.muted} />
    </g>)}
    {marks.map(({ x, upper, index, tag }) => <g key={index}>
      <Connector x1={x} x2={x} y1={upper} y2={bottom + 3} lineWidth={1} dash="dotted" lineOpacity={0.63} />
      <TextLines x={x} y={bottom + 10} textLines={tag} anchor="middle" textColor={colors.strong} />
    </g>)}
    <polygon points={area} fill={windowInk} fillOpacity={0.14} />
    <polygon points={area} fill={lateInk} fillOpacity={0.17} clipPath={`url(#${clip})`} />
    <polyline points={points(marks.map(({ x, upper }) => [x, upper]))} fill="none" stroke={boundaryInk} strokeWidth={1.2} />
    <polyline points={points(marks.map(({ x, lower }) => [x, lower]))} fill="none" stroke={boundaryInk} strokeWidth={1.2} />
    <Connector x1={left - 5} x2={axisRight + 5} y1={targetY} y2={targetY} color={colors.strong} lineWidth={1.2} dash="dashed" lineOpacity={0.85} />
    <TextLines x={left - 9} y={targetY - targetLabel.height / 2} textLines={targetLabel} anchor="end" textColor={colors.strong} />
    {marks.map(({ x, upper, lower, index }) => <g key={index}>
      <rect x={x - PLOT.gate / 2} y={upper} width={PLOT.gate} height={Math.max(0, lower - upper)} fill={windowInk} fillOpacity={0.62} />
      {upper < targetY && <rect x={x - PLOT.gate / 2} y={upper} width={PLOT.gate} height={Math.min(lower, targetY) - upper} fill={lateInk} fillOpacity={0.74} />}
      <Marker x={x} y={lower} size="sm" color={lower < targetY ? lateInk : windowInk} />
      {upper !== lower && <Marker x={x} y={upper} size="sm" color={upper < targetY ? lateInk : windowInk} />}
    </g>)}
    {ledger.map(({ index, y, tag, detail, range, duration }) => <g key={index}>
      <TextLines x={ledgerX} y={y} textLines={tag} textColor={tagInk} />
      <TextLines x={ledgerX + 18} y={y} textLines={detail} textColor={colors.strong} />
      <TextLines x={ledgerX + 18} y={y + detail.height} textLines={range} textColor={colors.muted} />
      <TextLines x={ledgerX + 18} y={y + detail.height + range.height} textLines={duration} textColor={colors.strong} />
    </g>)}
    <TextLines x={(left + axisRight) / 2} y={bottom + 34} textLines={axes[1]} anchor="middle" textColor={colors.strong} />
    <TextLines x={left} y={bottom + 62} textLines={meta} textColor={colors.muted} />
  </g>;
}
