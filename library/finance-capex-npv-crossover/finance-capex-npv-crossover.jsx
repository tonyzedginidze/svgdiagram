import React from "react";
import {
  englishLabels,
  Connector, DASHES, Marker, TextLines, TYPE_SCALE, amountFormatter, evenCeil, measureLines, roundCoordinate, seriesColors,
  styleText, sumAmountProducts, sumAmounts, useTheme, valuePosition,
} from "svgdiagram-ai/kit";

export function annualCashSchedule(projects, cashFlows) {
  return projects.map(({ label, investment }) => {
    const entries = cashFlows.filter(({ project }) => project === label).sort((a, b) => a.yearIndex - b.yearIndex);
    return { label, entries, cash: [-investment, ...entries.map(({ value }) => value)] };
  });
}

export function incrementalCash([first, second]) {
  return first.cash.map((amount, i) => sumAmounts([amount, -second.cash[i]]));
}

export function discountedCash(cash, rate) {
  const logFactor = Math.log1p(rate / 100);
  return sumAmountProducts(cash.map((amount, year) => [amount, Math.exp(-year * logFactor)]));
}

function crossoverRate(delta, rateMaximum) {
  const sign = Math.sign(discountedCash(delta, 0));
  let lo = 0, hi = rateMaximum;
  for (let i = 0; i < 56; i++) {
    const mid = (lo + hi) / 2;
    const difference = Math.sign(discountedCash(delta, mid));
    if (difference === 0) return mid;
    if (difference === sign) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export function layoutCapexNpvCrossover({ projects, cashFlows, unit, maximum }, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.small) => measureLines([text], { measureText, style });
  const schedules = annualCashSchedule(projects, cashFlows);
  const format = amountFormatter(schedules.flatMap(({ cash }) => cash), undefined, localize.language);
  const shown = (value) => format(Number(value.toPrecision(5)));
  const records = schedules.map(({ label, cash }) => ({
    cash, name: line(label, TYPE_SCALE.smallStrong), values: cash.map((amount) => line(format(amount))),
  }));
  const crossover = crossoverRate(incrementalCash(schedules), maximum);
  const limitLow = Math.min(...records.map(({ cash }) => discountedCash(cash, maximum)));
  const limitHigh = Math.max(...records.map(({ cash }) => discountedCash(cash, 0)));
  const formatBound = shown(limitLow) === shown(limitHigh) ? format : shown;
  const low = line(formatBound(limitLow)), high = line(formatBound(limitHigh));
  const heading = line(localize("NPV · {0}", [unit]), styleText(options).title);
  const switchRate = line(localize("About {0}% crossover", [shown(crossover)]), TYPE_SCALE.smallStrong);
  const cashHeading = line(localize("Cash flow · {0}", [unit]), TYPE_SCALE.smallStrong);
  const ticks = [0, maximum / 2, maximum].map((rate) => line(format(rate) + localize.percent));
  const years = records[0].cash.map((_, i) => line(i === 0 ? localize("Initial") : "Y" + i));
  const firstColumn = Math.max(129, cashHeading.width + 20, ...records.map(({ name }) => name.width + 34));
  const pitch = Math.max(43, ...records.flatMap(({ values }) => values.map(({ width }) => width + 16)));
  const left = Math.max(41, low.width + 15, high.width + 15, ticks[0].width / 2 + 12);
  const rightPad = Math.max(15, ticks.at(-1).width / 2 + 8);
  const keyWidth = records.reduce((sum, { name }) => sum + name.width + 38, 0);
  const width = evenCeil(Math.max(472, firstColumn + years.length * pitch + rightPad, heading.width + keyWidth + 30,
    left + rightPad + switchRate.width + 40));
  const top = Math.max(43, heading.height + switchRate.height + 9);
  const bottom = top + 131, right = width - rightPad;
  const x = (rate) => roundCoordinate(left + valuePosition(rate, 0, maximum) * (right - left));
  const y = (npv) => roundCoordinate(bottom - valuePosition(npv, limitLow, limitHigh) * (bottom - top));
  const rates = [...new Set([...Array.from({ length: 71 }, (_, i) => maximum * i / 70), crossover])].sort((a, b) => a - b);
  const curve = records.map(({ cash }) => rates.map((rate, i) => (
    (i ? "L" : "M") + x(rate) + " " + y(discountedCash(cash, rate))
  )).join(" "));
  const crossing = { x: x(crossover), y: y(discountedCash(records[0].cash, crossover)) };
  return {
    records, heading, cashHeading, low, high, switchRate, left, right, top, bottom, curve, crossing,
    years, ticks, firstColumn, width, height: evenCeil(bottom + 143),
    zero: limitLow < 0 && limitHigh > 0 ? y(0) : null, axis: line(localize("Discount rate")),
  };
}

export function CapexNpvCrossoverBody({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const { records, heading, cashHeading, low, high, switchRate, left, right, top, bottom, curve, crossing, years, ticks, firstColumn, width, zero, axis } = layout;
  const inks = seriesColors(records.length, { palette: colors.palette, theme });
  const crossoverLabelX = Math.min(right - switchRate.width / 2, Math.max(left + switchRate.width / 2, crossing.x));
  const tableY = bottom + 50;
  return <g>
    <TextLines x={1} y={1} textLines={heading} />
    {records.map(({ name }, i) => {
      const x = width - 15 - records.slice(i).reduce((sum, record) => sum + record.name.width + 38, 0);
      return <g key={i}>
        <Connector x1={x} x2={x + 14} y1={8} y2={8} color={inks[i]} lineWidth={2.5} dash={i ? "dashed" : undefined} />
        <TextLines x={x + 19} y={1} textLines={name} />
      </g>;
    })}
    {[high, low].map((textLines, i) => {
      const y = i ? bottom : top;
      return <g key={i}>
        <Connector x1={left} x2={right} y1={y} y2={y} color={colors.rule} lineWidth={1} dash="dotted" />
        <TextLines x={left - 5} y={y - textLines.height / 2} anchor="end" textLines={textLines} />
      </g>;
    })}
    {zero !== null && <Connector x1={left} x2={right} y1={zero} y2={zero} color={colors.edge} lineWidth={1} />}
    {curve.map((d, i) => <path key={i} d={d} stroke={inks[i]} strokeWidth={2.6} strokeDasharray={i ? DASHES.dashed : undefined} fill="none" />)}
    <Connector x1={crossing.x} x2={crossing.x} y1={top} y2={bottom} color={colors.muted} lineWidth={0.9} dash="dashed" />
    <TextLines x={crossoverLabelX} y={top - switchRate.height - 7} textLines={switchRate} anchor="middle" />
    <Marker x={crossing.x} y={crossing.y} size="sm" color={colors.strong} />
    {ticks.map((textLines, i) => <TextLines key={i} x={left + i * (right - left) / 2} y={bottom + 5} textLines={textLines} anchor="middle" />)}
    <TextLines x={(right + left) / 2} y={bottom + 24} textLines={axis} anchor="middle" />
    <Connector x1={1} x2={width - 1} y1={tableY} y2={tableY} color={colors.edge} lineWidth={1} />
    <TextLines x={1} y={tableY + 10} textLines={cashHeading} />
    {years.map((textLines, i) => {
      const x = firstColumn + (i + 0.5) * (width - firstColumn - 10) / years.length;
      return <g key={i}>
        <TextLines x={x} y={tableY + 10} textLines={textLines} anchor="middle" />
        {records.map((record, j) => <TextLines key={j} x={x} y={tableY + 37 + j * 26} textLines={record.values[i]} anchor="middle" />)}
      </g>;
    })}
    {records.map(({ name }, i) => {
      const y = tableY + 37 + i * 26;
      return <g key={i}>
        <Connector x1={2} x2={13} y1={y + 6} y2={y + 6} color={inks[i]} lineWidth={3} dash={i ? "dashed" : undefined} />
        <TextLines x={18} y={y} textLines={name} />
      </g>;
    })}
  </g>;
}
