import React from "react";
import {
  englishLabels,
  Connector, TextLines, TYPE_SCALE, decimalIntegerGrid, evenCeil, measureLines, mixHex, readableInk, roundCoordinate,
  seriesColors, styleText, useTheme, valuePosition,
} from "svgdiagram-ai/kit";

const ROW_HEIGHT = 45;
const PAD = 8;
const CORRELATION_PRECISION = 10n ** 32n;

function centeredSeries(values) {
  const { values: integers } = decimalIntegerGrid(values);
  const count = BigInt(values.length);
  const sum = integers.reduce((total, value) => total + value, 0n);
  const centered = integers.map((value) => value * count - sum);
  return { centered, variance: centered.reduce((squares, value) => squares + value ** 2n, 0n) };
}

function correlation(first, second) {
  const covariance = first.centered.reduce((sum, value, index) => sum + value * second.centered[index], 0n);
  const square = covariance ** 2n;
  const denominator = first.variance * second.variance;
  const direction = covariance === 0n ? 0 : covariance > 0n ? 1 : -1;
  const perfect = square === denominator;
  const magnitude = perfect ? 1
    : Math.min(1 - Number.EPSILON / 2, Math.sqrt(Number(square * CORRELATION_PRECISION / denominator) / Number(CORRELATION_PRECISION)));
  return { direction, perfect, magnitude };
}

export function layoutKpiCorrelogram({ metrics, periods, observations }, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([text], { measureText, style });
  const table = new Map(metrics.map(({ label }) => [label, new Map()]));
  for (const { metric, period, value } of observations) table.get(metric).set(period, value);
  const measured = metrics.map(({ label }) => {
    const series = table.get(label);
    const values = periods.map(({ label: period }) => series.get(period));
    const low = Math.min(...values), high = Math.max(...values);
    return {
      name: line(label, styleText(options).title),
      samples: values.map((value) => valuePosition(value, low, high)),
      ...centeredSeries(values),
    };
  });
  const pairs = measured.flatMap((first, row) => measured.slice(row + 1).map((second, index) => {
    const { direction, perfect, magnitude } = correlation(first, second);
    const sign = direction > 0 ? "+" : direction < 0 ? "-" : "";
    return { row, column: row + index + 1, direction, perfect, magnitude, text: line(sign + localize.decimal(magnitude.toFixed(2))) };
  }));
  const nameWidth = Math.max(...measured.map(({ name }) => name.width));
  const gutter = evenCeil(nameWidth + 15);
  const cell = evenCeil(Math.max(63, nameWidth + 12));
  const header = Math.max(...measured.map(({ name }) => name.height)) + 14;
  const graphRight = gutter + cell * measured.length;
  const footerY = header + measured.length * ROW_HEIGHT + 10;
  const diagonal = line(localize("Diagonal · each metric on its own scale"), TYPE_SCALE.small);
  const rounding = line(localize("Pearson coefficients rounded to two decimals"), TYPE_SCALE.small);
  const period = line(`${periods[0].label} – ${periods.at(-1).label}`, TYPE_SCALE.small);
  return {
    pairs, measured, gutter, cell, header, footerY, diagonal, rounding, period,
    width: evenCeil(Math.max(graphRight + PAD, gutter + diagonal.width + period.width + 20, gutter + rounding.width + PAD)),
    height: evenCeil(footerY + diagonal.height + rounding.height + PAD + 6),
  };
}

export function KpiCorrelogramBody({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const { measured, pairs, gutter, cell, header, footerY, diagonal, rounding, period, width } = layout;
  const ground = theme.grounds[0].background;
  const [positive, negative, neutral] = [...seriesColors(2, { palette: colors.palette, theme }), colors.muted]
    .map((ink) => readableInk(ink, colors.contrast, ground));
  const x = (column) => gutter + (column + 0.5) * cell;
  const y = (row) => header + (row + 0.5) * ROW_HEIGHT;
  return <g>
    {measured.map(({ name, samples }, i) => {
      const cx = x(i), cy = y(i);
      const trace = samples.map((value, index) => {
        const px = roundCoordinate(cx - cell * 0.36 + index / (samples.length - 1) * cell * 0.72);
        return `${index ? "L" : "M"}${px} ${roundCoordinate(cy + 12 - value * 24)}`;
      }).join("");
      return <g key={i}>
        <TextLines x={cx} y={2} textLines={name} anchor="middle" />
        <TextLines x={gutter - 8} y={cy - name.height / 2} textLines={name} anchor="end" />
        <rect x={cx - cell / 2 + 2} y={cy - ROW_HEIGHT / 2 + 2} width={cell - 4} height={ROW_HEIGHT - 4} fill={colors.soft} />
        <path d={trace} fill="none" stroke={colors.strong} strokeWidth={1.8} />
      </g>;
    })}
    {pairs.map(({ row, column, direction, perfect, magnitude, text }) => {
      const cx = x(column), cy = y(row);
      const ink = direction > 0 ? positive : direction < 0 ? negative : neutral;
      const major = 14 * Math.sqrt(1 + magnitude), minor = 14 * Math.sqrt(1 - magnitude);
      const rotation = direction < 0 ? 45 : -45;
      return <g key={`${row}:${column}`}>
        <Connector x1={cx - 20} x2={cx + 20} y1={cy} y2={cy} lineWidth={0.8} />
        <Connector x1={cx} x2={cx} y1={cy - 19} y2={cy + 19} lineWidth={0.8} />
        <g transform={`rotate(${rotation} ${cx} ${cy})`}>
          {perfect
            ? <Connector x1={cx - major} x2={cx + major} y1={cy} y2={cy} lineWidth={1.5} color={ink} cap="butt" />
            : <ellipse cx={cx} cy={cy} rx={major} ry={minor} fill={mixHex(ink, colors.surface, 0.62)} stroke={ink} strokeWidth={1} />}
        </g>
        <TextLines x={x(row)} y={y(column) - text.height / 2} textLines={text} anchor="middle" textColor={ink} />
      </g>;
    })}
    <TextLines x={gutter} y={footerY} textLines={diagonal} />
    <TextLines x={width - PAD} y={footerY} textLines={period} anchor="end" textColor={colors.muted} />
    <TextLines x={gutter} y={footerY + diagonal.height + 4} textLines={rounding} textColor={colors.muted} />
  </g>;
}
