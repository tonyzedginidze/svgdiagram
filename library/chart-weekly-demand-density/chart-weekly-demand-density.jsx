import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, densityContours, evenCeil,
  mixHex, readableInk, roundCoordinate, scopedId, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const FIELD = Object.freeze({ width: 510, pitch: 35, hours: 24, band: 4, hist: 54, margin: 12, gap: 18 });
const DAY = 1440;

export function layoutWeeklyDemand({ measureLabel, weekdays, observations }, measureText, options, localize = englishLabels) {
  const format = amountFormatter(observations.map(({ count }) => count), undefined, localize.language);
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 186) => wrapLines(text, { measureText, style, maxWidth, wordCap: Math.max(maxWidth, 355) });
  const sums = weekdays.map((_, index) => observations
    .filter(({ weekdayIndex }) => weekdayIndex === index).reduce((sum, point) => sum + point.count, 0));
  const total = sums.reduce((sum, amount) => sum + amount, 0);
  const summary = wrapTitleBlock({
    eyebrow: localize("Recorded weekly total"), title: format(total), description: measureLabel,
  }, { measureText, style: styleText(options), maxWidth: 205, wordCap: 380 });
  const names = weekdays.map((name) => fit(name, TYPE_SCALE.smallStrong));
  const counts = sums.map((count) => fit(format(count), TYPE_SCALE.smallStrong));
  const hourLabel = fit(localize("Local hour"), TYPE_SCALE.smallStrong);
  const weekLabel = fit(localize("Day total"), TYPE_SCALE.smallStrong);
  const bandLabel = fit(localize("Total by 4-hour band"), TYPE_SCALE.smallStrong);
  const note = fit(localize("Contours show smoothed concentration · each dot marks an observed time"), TYPE_SCALE.small, 460);
  const step = Math.max(FIELD.pitch, ...names.map(({ height }) => height + 12));
  const height = weekdays.length * step;
  const bins = Array.from({ length: FIELD.hours / FIELD.band }, (_, i) => {
    const period = FIELD.band * 60;
    return observations.filter(({ minute }) => minute >= i * period && minute < (i + 1) * period)
      .reduce((sum, { count }) => sum + count, 0);
  });
  const binLabels = bins.map((count) => fit(format(count), TYPE_SCALE.smallStrong));
  const plotWidth = evenCeil(Math.max(FIELD.width, bins.length * (Math.max(...binLabels.map(({ width }) => width)) + 12)));
  const points = observations.map(({ weekdayIndex, minute, count }) => ({
    x: minute / DAY * plotWidth, y: step * (weekdayIndex + 0.5), weight: count,
  }));
  const levels = densityContours({ points, width: plotWidth, height, levels: 7, bandwidth: 19 });
  const left = Math.max(...names.map(({ width }) => width)) + FIELD.margin + 20;
  const right = left + plotWidth;
  const dayX = right + FIELD.gap + Math.max(weekLabel.width, ...counts.map(({ width }) => width));
  const histPeak = Math.max(...bins);
  const bandY = summary.height + 17;
  const histY = bandY + bandLabel.height + Math.max(...binLabels.map(({ height }) => height)) + 12;
  const top = histY + FIELD.hist + 17;
  const bottom = top + height;
  const tick = [...Array(bins.length + 1)].map((_, i) => ({
    x: roundCoordinate(left + plotWidth * i / bins.length), label: fit(String(i * FIELD.band).padStart(2, "0") + ":00"),
  }));
  const hourY = bottom + Math.max(...tick.map(({ label }) => label.height)) + 11;
  const noteY = hourY + hourLabel.height + 13;
  return {
    width: evenCeil(Math.max(dayX, left + summary.width, left + note.width) + FIELD.margin), height: evenCeil(noteY + note.height + FIELD.margin),
    points, levels, summary, names, counts, left, right, plotWidth, dayX, top, bottom, step, hourLabel, weekLabel, bandLabel, note, tick, histY, bandY, hourY, noteY,
    bars: bins.map((amount, i) => ({
      x: tick[i].x, right: tick[i + 1].x, height: amount / histPeak * FIELD.hist, label: binLabels[i],
    })),
  };
}

export function WeeklyDemandBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { levels, points, summary, names, counts, left, right, plotWidth, dayX, top, bottom, step, hourLabel, weekLabel,
    bandLabel, note, tick, histY, bandY, hourY, noteY, bars } = layout;
  const mask = scopedId("weekly-demand-field", [plotWidth, bottom - top]);
  const accent = colors.accent;
  const background = theme.grounds[0].background;
  const contourPaint = levels.map(({ path, share }) => ({
    path, fill: mixHex(accent, colors.surface, 0.93 - share * 0.57),
    stroke: mixHex(accent, colors.surface, 0.81 - share * 0.56),
  }));
  const dotFills = [background, colors.soft, colors.surface, ...contourPaint.flatMap(({ fill, stroke }) => [fill, stroke])];
  const dotInk = dotFills.reduce((ink, fill) => readableInk(ink, colors.contrast, fill, 3), accent);
  const histogramInk = readableInk(mixHex(accent, colors.surface, 0.58), colors.contrast, background, 3);
  return <g>
    <defs><clipPath id={mask}><rect x={0} y={0} width={plotWidth} height={bottom - top} /></clipPath></defs>
    <TitleBlock x={left} y={0} titleBlock={summary} />
    <TextLines x={left} y={bandY} textLines={bandLabel} textColor={colors.strong} />
    <TextLines x={dayX} y={top - 20} anchor="end" textLines={weekLabel} textColor={colors.strong} />
    {bars.map(({ x, right, height, label }, i) => <g key={i}>
      {height > 0 && <rect x={x} y={histY + FIELD.hist - height} width={right - x} height={height}
        fill={histogramInk} />}
      <TextLines x={(x + right) / 2} y={histY + FIELD.hist - height - label.height - 4} anchor="middle" textLines={label} textColor={colors.strong} />
    </g>)}
    <g transform={`translate(${left} ${top})`} clipPath={`url(#${mask})`}>
      <rect x={0} y={0} width={plotWidth} height={bottom - top} fill={colors.soft} />
      {contourPaint.map(({ path, fill, stroke }, i) => <path key={i} d={path} fillRule="evenodd" fill={fill} stroke={stroke} strokeWidth={0.8} />)}
    </g>
    {tick.map(({ x, label }) => <g key={x}>
      <Connector x1={x} x2={x} y1={histY + FIELD.hist} y2={bottom} lineWidth={1} lineOpacity={0.62} />
      <TextLines x={x} y={bottom + 6} anchor="middle" textLines={label} textColor={colors.muted} />
    </g>)}
    {names.map((text, i) => {
      const y = top + step * i;
      return <g key={i}>
        <Connector x1={left} x2={right} y1={y} y2={y} lineWidth={1} lineOpacity={0.62} />
        <TextLines x={left - 10} y={y + (step - text.height) / 2} anchor="end" textLines={text} textColor={colors.strong} />
        <TextLines x={dayX} y={y + (step - counts[i].height) / 2} anchor="end" textLines={counts[i]} textColor={colors.strong} />
      </g>;
    })}
    {points.map(({ x, y }, i) => <circle key={i} cx={left + x} cy={top + y} r={2.15} fill={colors.surface} stroke={dotInk} strokeWidth={0.82} />)}
    <Connector x1={left} x2={right} y1={bottom} y2={bottom} lineWidth={1} />
    <TextLines x={(left + right) / 2} y={hourY} anchor="middle" textLines={hourLabel} textColor={colors.strong} />
    <TextLines x={left} y={noteY} textLines={note} textColor={colors.muted} />
  </g>;
}
