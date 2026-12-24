import React from "react";
import {
  englishLabels,
  Connector, TextLines, TYPE_SCALE, amountFormatter, decimalIntegerGrid, evenCeil, measureLines, mixHex, rationalNumber, readableInk,
  styleText, useTheme,
} from "svgdiagram-ai/kit";

export function observedClaimsRows(cohorts, observations) {
  return cohorts.map(({ label }) => ({
    label,
    row: observations.filter(({ cohort }) => cohort === label).sort((a, b) => a.ageIndex - b.ageIndex),
  }));
}

export function layoutClaimsDevelopment({ unit, cohorts, observations }, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([String(text)], { measureText, style });
  const records = observedClaimsRows(cohorts, observations);
  const amounts = records.flatMap(({ row }) => row.map(({ value }) => value));
  const { values, exponent } = decimalIntegerGrid(amounts);
  let used = 0;
  const grid = records.map(({ row }) => {
    const entries = values.slice(used, used + row.length);
    used += row.length;
    return entries;
  });
  const n = records.length;
  const ratios = Array.from({ length: n - 1 }, (_, age) => grid.filter((row) => row.length > age + 1).reduce(
    ([next, current], row) => [next + row[age + 1], current + row[age]], [0n, 0n]
  ));
  const format = amountFormatter(amounts, undefined, localize.language);
  const rounded = (value) => format(Number(value.toPrecision(6)));
  const withDollar = unit.startsWith("$") && amountFormatter(amounts, { prefix: "$", suffix: unit.slice(1) }, localize.language);
  let sumNumerator = 0n, sumDenominator = 1n;
  const developed = records.map(({ label, row }, i) => {
    const last = grid[i].at(-1);
    let numerator = last, denominator = 1n;
    const cells = row.map(({ value }) => line(format(value), TYPE_SCALE.small));
    for (let age = row.length - 1; age < ratios.length; age++) {
      const [next, current] = ratios[age];
      numerator *= next;
      denominator *= current;
      cells.push(line(rounded(rationalNumber(numerator, denominator, exponent)), TYPE_SCALE.small));
    }
    const unpaidNumerator = numerator - last * denominator;
    sumNumerator = sumNumerator * denominator + unpaidNumerator * sumDenominator;
    sumDenominator *= denominator;
    const reserve = rationalNumber(unpaidNumerator, denominator, exponent);
    return { label, name: line(label), length: row.length, cells, reserve, amount: line(rounded(reserve)) };
  });
  const totalValue = rationalNumber(sumNumerator, sumDenominator, exponent);
  const shownTotal = Number(totalValue.toPrecision(6));
  const total = line(withDollar ? withDollar(shownTotal) : format(shownTotal) + " " + unit, styleText(options).title);
  const factors = ratios.map(([next, current]) => line(rounded(rationalNumber(next, current)) + "×", TYPE_SCALE.small));
  const ages = Array.from({ length: n }, (_, i) => line(localize("Age {0}", [i + 1]), TYPE_SCALE.small));
  const step = Math.max(53, ...ages.map(({ width }) => width + 10), ...developed.flatMap(({ cells }) => cells.map(({ width }) => width + 12)), ...factors.map(({ width }) => width + 12));
  const unitLabel = line(unit, TYPE_SCALE.small);
  const origin = line(localize("Origin"));
  const reserve = line(localize("Unpaid"));
  const factor = line(localize("Link factor"), TYPE_SCALE.small);
  const left = Math.max(72, origin.width + 9, factor.width + 9 - step + factors[0].width / 2, unitLabel.width + 9, ...developed.map(({ name }) => name.width + 9));
  const side = left + n * step + 18;
  const width = evenCeil(side + Math.max(106, reserve.width + 4, total.width + 4, ...developed.map(({ amount }) => amount.width + 4)));
  const legend = line(localize("Projected · calculated amounts and factors rounded"), TYPE_SCALE.small);
  return {
    records: developed, factors, n, step, left, side, width: Math.max(width, legend.width + 22), height: evenCeil(152 + n * 33),
    ages,
    total, unitLabel, origin, reserve, factor,
    legend, sum: line(localize("Estimated unpaid")),
  };
}

export function ClaimsDevelopmentBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { records, left, n, step, side, width, height } = layout;
  const projectedFill = mixHex(colors.accent, colors.surface, 0.91);
  const projectedInk = [theme.grounds[0].background, projectedFill].reduce(
    (ink, fill) => readableInk(ink, colors.contrast, fill), colors.accent
  );
  const top = 44, row = 33;
  const edge = records.map((record, i) =>
    (i ? "H" + (left + record.length * step) : "M" + (left + record.length * step) + " " + top) + "V" + (top + (i + 1) * row)
  ).join("");
  const max = Math.max(...records.map(({ reserve }) => reserve));
  return <g>
    <TextLines x={0} y={8} textLines={layout.origin} />
    <TextLines x={0} y={23} textLines={layout.unitLabel} textColor={colors.muted} />
    <TextLines x={side} y={8} textLines={layout.reserve} />
    {layout.ages.map((textLines, j) => <TextLines key={j} x={left + (j + 0.5) * step} y={8} textLines={textLines} anchor="middle" />)}
    {records.map(({ label, length, name, cells, amount, reserve }, i) => {
      const y = top + i * row;
      return <g key={label}>
        {length < n && <rect x={left + length * step} y={y} width={(n - length) * step} height={row} fill={projectedFill} />}
        <Connector x1={1} x2={width - 1} y1={y + row} y2={y + row} lineWidth={1} />
        <TextLines x={0} y={y + 8} textLines={name} />
        {cells.map((textLines, j) =>
          <TextLines key={j} x={left + (j + 0.5) * step} y={y + 8} textLines={textLines} anchor="middle" textColor={j >= length ? projectedInk : colors.strong} />)}
        <TextLines x={side} y={y + 6} textLines={amount} />
        {reserve > 0 && <Connector x1={side} x2={side + reserve / max * 92} y1={y + 25} y2={y + 25} color={colors.accent} cap="butt" lineWidth={2.7} />}
      </g>;
    })}
    <path d={edge} stroke={projectedInk} strokeWidth={1.3} strokeDasharray="3 2" fill="none" />
    <TextLines x={0} y={top + n * row + 12} textLines={layout.factor} />
    {layout.factors.map((textLines, j) => <TextLines key={j} x={left + (j + 1) * step} y={top + n * row + 12} textLines={textLines} anchor="middle" />)}
    <TextLines x={side - 9} y={height - 55} textLines={layout.sum} anchor="end" />
    <TextLines x={side} y={height - 55} textLines={layout.total} />
    <rect x={0} y={height - 24} width={12} height={12} fill={projectedFill} stroke={projectedInk} />
    <TextLines x={18} y={height - 25} textLines={layout.legend} textColor={colors.muted} />
  </g>;
}
