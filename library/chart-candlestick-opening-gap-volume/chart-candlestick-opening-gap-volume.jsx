import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil, mixHex, readableInk, roundCoordinate, scopedId,
  seriesColors, styleText, sumAmounts, useTheme, valueScale, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const PLOT = Object.freeze({ minStep: 53, priceHeight: 217, volumeHeight: 76, volumeGap: 56, candle: 15, inset: 8 });
const GAP_OPACITY = 0.065;

export function layoutCandlestickOpeningGapVolume({ priceUnit, unit, observations }, measureText, options, localize = englishLabels) {
  const delta = observations.slice(1).map(({ openPrice }, index) => sumAmounts([openPrice, -observations[index].closePrice]));
  const abs = Math.max(...delta.map(Math.abs));
  const index = delta.findIndex((amount) => Math.abs(amount) === abs);
  const tie = abs > 0 && delta.filter((amount) => Math.abs(amount) === abs).length > 1;
  const from = observations[index].closePrice, to = observations[index + 1].openPrice;
  const prices = observations.flatMap(({ highPrice, lowPrice }) => [highPrice, lowPrice]);
  const scale = valueScale(prices.every((price) => price === 0) ? [0, 1] : prices, { ticks: 6 });
  const priceFormat = amountFormatter([...delta, from, to, ...scale.ticks], undefined, localize.language);
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 176) => wrapLines(text, { measureText, style, maxWidth, wordCap: maxWidth + 62 });
  const summary = wrapTitleBlock({
    eyebrow: tie ? localize("Largest opening gap · first of a tie") : localize("Largest opening gap"),
    title: abs ? (delta[index] > 0 ? "+" : "") + priceFormat(delta[index]) + " " + priceUnit : localize("No opening gaps"),
    description: abs ? localize("{0} previous close · {1} next open", [priceFormat(from), priceFormat(to)]) : localize("Each later session opened at the preceding close"),
  }, { measureText, style: styleText(options), maxWidth: 320, wordCap: 550 });
  const tickLabels = scale.ticks.map((value) => fit(priceFormat(value)));
  const peak = Math.max(...observations.map(({ tradedUnits }) => tradedUnits));
  const volumeFormat = amountFormatter([peak], undefined, localize.language);
  const volLabels = [fit("0"), fit(volumeFormat(peak))];
  const year = observations[0].date.slice(0, 4) === observations.at(-1).date.slice(0, 4);
  const dates = new Intl.DateTimeFormat(localize.language ?? "en", { year: localize.language && !year ? "numeric" : undefined, month: "short", day: "numeric", timeZone: "UTC" });
  const sessionLabels = observations.map(({ date }) => fit(dates.format(new Date(date + "T00:00:00Z")) + (year || localize.language ? "" : " " + date.slice(0, 4)), TYPE_SCALE.small, 87));
  const left = Math.max(...tickLabels.map(({ width }) => width), volLabels[1].width) + 18;
  const step = Math.max(PLOT.minStep, Math.max(...sessionLabels.map(({ width }) => width)) + 15);
  const plotWidth = step * observations.length;
  const right = left + plotWidth;
  const titles = [fit(localize("Price ({0})", [priceUnit]), TYPE_SCALE.smallStrong), fit(localize("Traded volume ({0})", [unit]), TYPE_SCALE.smallStrong),
    fit(year ? localize("Observed sessions · {0}", [observations[0].date.slice(0, 4)]) : localize("Observed sessions"), TYPE_SCALE.smallStrong)];
  const key = [localize("Closed higher"), localize("Closed lower"), localize("Open = close"), ...(abs ? [localize("Opening gap")] : [])].map((label) => fit(label));
  const keyWidth = key.reduce((sum, entry) => sum + entry.width + 32, 0);
  const keyHeight = Math.max(...key.map(({ height }) => height));
  const top = summary.height + 31 + keyHeight + titles[0].height;
  const baseline = top + PLOT.priceHeight;
  const volumeTop = baseline + Math.max(PLOT.volumeGap, titles[1].height + 30 + tickLabels[0].height / 2);
  const volumeBase = volumeTop + PLOT.volumeHeight;
  const x = (i) => roundCoordinate(left + (i + 0.5) * step);
  const y = (value) => baseline - scale.position(value) * PLOT.priceHeight;
  const marks = observations.map(({ openPrice, highPrice, lowPrice, closePrice, tradedUnits }, index) => ({
    x: x(index), open: y(openPrice), close: y(closePrice), high: y(highPrice), low: y(lowPrice), direction: Math.sign(closePrice - openPrice),
    volume: peak > 0 ? tradedUnits / peak * PLOT.volumeHeight : 0, date: sessionLabels[index],
  }));
  const gap = abs > 0 ? {
    left: x(index), right: x(index + 1), from: y(from), to: y(to), span: step,
  } : null;
  const axisLabelY = volumeBase + 11 + Math.max(...sessionLabels.map(({ height }) => height)) + 17;
  return {
    width: evenCeil(Math.max(right, left + keyWidth, left + summary.width) + PLOT.inset),
    height: evenCeil(axisLabelY + titles[2].height + PLOT.inset),
    left, right, top, baseline, volumeTop, volumeBase, axisLabelY, marks, summary, titles, gap, key, peak, volLabels,
    ticks: scale.ticks.map((value, index) => ({ y: y(value), label: tickLabels[index] })),
  };
}

export function CandlestickOpeningGapVolumeBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { left, right, top, baseline, volumeTop, volumeBase, axisLabelY, marks, summary, titles, gap, key, peak, volLabels, ticks } = layout;
  const [up, down, jump] = seriesColors(3, { palette: colors.palette, theme });
  const hatch = scopedId("candle-opening-gap", [jump, colors.surface]);
  const ground = theme.grounds[0].background;
  const tintedGround = gap ? mixHex(jump, ground, 1 - GAP_OPACITY) : ground;
  const candleColors = [up, down, colors.muted];
  const volumeColors = candleColors.map((color) => {
    const onGround = readableInk(color, colors.contrast, ground, 3);
    return readableInk(onGround, colors.contrast, tintedGround, 3);
  });
  const half = PLOT.candle / 2;
  let keyX = left + 4;
  return <g>
    <defs>
      <pattern id={hatch} patternUnits="userSpaceOnUse" width={6} height={6}>
        <rect width={6} height={6} fill={mixHex(jump, colors.surface, 0.83)} />
        <path d="M-1 1L1 -1M-1 7L7 -1M5 7L7 5" fill="none" stroke={jump} strokeWidth={0.8} strokeOpacity={0.63} />
      </pattern>
    </defs>
    <TitleBlock titleBlock={summary} x={left} y={0} />
    {key.map((label, index) => {
      const x = keyX;
      keyX += label.width + 32;
      const color = [up, down, colors.muted, jump][index];
      return <g key={index}>
        {index === 2 ? <Connector x1={x} x2={x + 11} y1={summary.height + 14} y2={summary.height + 14} color={color} lineWidth={1.5} />
          : <rect x={x} y={summary.height + 9} width={11} height={10} stroke={color} strokeWidth={1.1}
            fill={index === 3 ? `url(#${hatch})` : index ? color : colors.surface} />}
        <TextLines x={x + 17} y={summary.height + 7} textLines={label} textColor={colors.muted} />
      </g>;
    })}
    <TextLines x={left} y={top - titles[0].height - 9} textLines={titles[0]} textColor={colors.strong} />
    <TextLines x={left} y={volumeTop - titles[1].height - 10} textLines={titles[1]} textColor={colors.strong} />
    {gap && <rect x={gap.right - gap.span * 0.35} y={top} width={gap.span * 0.7} height={volumeBase - top}
      fill={jump} fillOpacity={GAP_OPACITY} />}
    {ticks.map(({ y, label }) => <g key={y}>
      <Connector x1={left} x2={right} y1={y} y2={y} lineWidth={1} lineOpacity={0.59} />
      <TextLines x={left - 9} y={y - label.height / 2} textLines={label} anchor="end" textColor={colors.muted} />
    </g>)}
    {gap && <g>
      <rect x={gap.left + half} y={Math.min(gap.from, gap.to)} width={gap.right - gap.left - 2 * half}
        height={Math.abs(gap.from - gap.to)} fill={`url(#${hatch})`} />
      <Connector x1={gap.left} x2={gap.right - half} y1={gap.from} y2={gap.from} color={jump} dash="dotted" lineWidth={1} />
      <Connector x1={gap.left + half} x2={gap.right} y1={gap.to} y2={gap.to} color={jump} dash="dotted" lineWidth={1} />
    </g>}
    {peak > 0 && <g>
      <Connector x1={left} x2={right} y1={volumeTop} y2={volumeTop} lineWidth={1} lineOpacity={0.55} />
      <TextLines x={left - 9} y={volumeTop - volLabels[1].height / 2} textLines={volLabels[1]} anchor="end" textColor={colors.muted} />
    </g>}
    <Connector x1={left} x2={right} y1={volumeBase} y2={volumeBase} lineWidth={1} />
    <TextLines x={left - 9} y={volumeBase - volLabels[0].height / 2} textLines={volLabels[0]} anchor="end" textColor={colors.muted} />
    {marks.map(({ x, open, close, high, low, direction, volume, date }, index) => {
      const colorIndex = direction > 0 ? 0 : direction < 0 ? 1 : 2;
      const color = candleColors[colorIndex];
      return <g key={index}>
        <Connector x1={x} x2={x} y1={high} y2={low} color={color} lineWidth={1.35} />
        {direction === 0
          ? <Connector x1={x - half} x2={x + half} y1={open} y2={open} color={color} lineWidth={1.55} />
          : <rect x={x - half} y={Math.min(open, close)} width={PLOT.candle} height={Math.abs(open - close)} fill={direction > 0 ? colors.surface : color}
            stroke={color} strokeWidth={1.5} />}
        {volume > 0 && <rect x={x - half} y={volumeBase - volume} width={PLOT.candle} height={volume} fill={volumeColors[colorIndex]} />}
        <TextLines x={x} y={volumeBase + 11} textLines={date} anchor="middle" textColor={colors.muted} />
      </g>;
    })}
    <TextLines x={(left + right) / 2} y={axisLabelY} textLines={titles[2]} anchor="middle" textColor={colors.strong} />
  </g>;
}
