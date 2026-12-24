import React from "react";
import {
  englishLabels,
  Surface,
  Connector,
  Pill,
  measurePill,
  TextLines,
  TYPE_SCALE,
  wrapLines,
  amountFormatter,
  sumAmounts,
  valueScale,
  roundCoordinate,
  pointOnCircle,
  radialBoxReach,
  rampColors,
  useTheme,
} from "svgdiagram-ai/kit";

// The spiral: the radius where the first turn starts, the radius gained per turn, and the longest bar, which leaves a
// clear lane under the next turn for the series labels.
const SPIRAL = Object.freeze({ hole: 46, pitch: 70, bar: 46, sampleDegrees: 2 });
const LANE = SPIRAL.pitch - SPIRAL.bar;
// The space between neighbouring bars, in pixels along the spiral line.
const BAR_GAP = 2;
// The one-hue ramp from the first turn to the last, as the surface share mixed into the accent.
const RAMP = Object.freeze({ faintest: 0.6, deepest: 0.05 });
const SCALE = Object.freeze({ ticks: 3, tickLength: 4, labelGap: 7, titleGap: 6 });
const CATEGORY_LABEL_GAP = 8;
const LEDGER = Object.freeze({ gap: 32, swatch: 10, swatchGap: 7, columnGap: 18, rowGap: 9, headGap: 8, keyGap: 14, maxWidth: 200 });
const PANEL = Object.freeze({ padding: 24 });

const spiralRadius = (turns) => SPIRAL.hole + SPIRAL.pitch * turns;

function spiralPoint(turns, offset) {
  return pointOnCircle({ cx: 0, cy: 0, radius: spiralRadius(turns) + offset, angle: 360 * turns });
}

function spiralSamples(from, to, offset) {
  const steps = Math.max(1, Math.ceil(((to - from) * 360) / SPIRAL.sampleDegrees));
  return Array.from({ length: steps + 1 }, (_, index) => spiralPoint(from + ((to - from) * index) / steps, offset));
}

const polyline = (points) => points.map(([x, y], index) => `${index ? "L" : "M"}${x} ${y}`).join("");

// A bar whose inner edge is the spiral line and whose outer edge is the same spiral moved out by the bar's length.
function spiralBarPath(from, to, length) {
  const inset = BAR_GAP / 2 / (2 * Math.PI * spiralRadius(from));
  const inner = spiralSamples(from + inset, to - inset, 0);
  const outer = spiralSamples(from + inset, to - inset, length).reverse();
  return `${polyline([...inner, ...outer])}Z`;
}

export function layoutSpiralPlot({ valueLabel, categories, series, prefix, suffix }, measureText, localize = englishLabels) {
  const turns = series.length;
  const perTurn = categories.length;
  const amounts = series.flatMap((entry) => entry.values);
  const totals = series.map((entry) => sumAmounts(entry.values));
  const scale = valueScale([0, ...amounts], { ticks: SCALE.ticks });
  const barLength = (amount) => roundCoordinate(SPIRAL.bar * scale.position(amount));
  const format = amountFormatter([...amounts, ...totals, ...scale.ticks], { prefix, suffix }, localize.language);
  const small = (text, style = TYPE_SCALE.small) => wrapLines(text, { style, maxWidth: LEDGER.maxWidth, measureText });

  const bars = series.flatMap((entry, turn) => entry.values.map((amount, position) => ({
    turn,
    path: amount > 0 ? spiralBarPath(turn + position / perTurn, turn + (position + 1) / perTurn, barLength(amount)) : undefined,
  }))).filter((bar) => bar.path);

  const guides = scale.ticks.filter((tick) => tick > 0).map((tick) => polyline(spiralSamples(0, turns, barLength(tick))));
  const baseline = polyline(spiralSamples(0, turns, 0));

  const spokes = categories.map((_, position) => {
    const fraction = position / perTurn;
    const [x1, y1] = spiralPoint(fraction, 0);
    const [x2, y2] = position ? spiralPoint(turns - 1 + fraction, SPIRAL.bar) : spiralPoint(turns, SPIRAL.bar);
    return { x1, y1, x2, y2 };
  });

  const turnLabels = series.map((entry, turn) => {
    const pill = measurePill(entry.label, { size: "sm", measureText });
    return { pill, x: roundCoordinate(-pill.width / 2), y: roundCoordinate(-spiralRadius(turn) + (LANE - pill.height) / 2) };
  });

  const categoryLabels = categories.map((category, position) => {
    const block = small(category, TYPE_SCALE.smallStrong);
    const fraction = (position + 0.5) / perTurn;
    const angle = 360 * fraction;
    const reach = radialBoxReach({ width: block.width, height: block.height, angle });
    const [x, y] = pointOnCircle({ cx: 0, cy: 0, radius: spiralRadius(turns - 1 + fraction) + SPIRAL.bar + CATEGORY_LABEL_GAP + reach, angle });
    return { block, x, top: roundCoordinate(y - block.height / 2) };
  });

  const axisX = SCALE.tickLength + SCALE.labelGap;
  const ticks = scale.ticks.map((tick) => {
    const block = small(format(tick));
    const y = -roundCoordinate(spiralRadius(turns) + barLength(tick));
    return { block, y, top: roundCoordinate(y - block.height / 2) };
  });
  const scaleTitle = small(valueLabel);
  const scaleTitleTop = Math.min(...ticks.map((tick) => tick.top)) - SCALE.titleGap - scaleTitle.height;

  const boxes = [
    ...categoryLabels.map((label) => ({ left: label.x - label.block.width / 2, right: label.x + label.block.width / 2, top: label.top, bottom: label.top + label.block.height })),
    ...ticks.map((tick) => ({ left: 0, right: axisX + tick.block.width, top: tick.top, bottom: tick.top + tick.block.height })),
    { left: 0, right: axisX + scaleTitle.width, top: scaleTitleTop, bottom: scaleTitleTop + scaleTitle.height },
  ];
  const outline = spiralSamples(turns - 1, turns, SPIRAL.bar);
  const left = Math.min(...boxes.map((box) => box.left), ...outline.map(([x]) => x));
  const right = Math.max(...boxes.map((box) => box.right), ...outline.map(([x]) => x));
  const top = Math.min(...boxes.map((box) => box.top), ...outline.map(([, y]) => y));
  const bottom = Math.max(...boxes.map((box) => box.bottom), ...outline.map(([, y]) => y));
  const cx = Math.ceil(PANEL.padding - left);
  const cy = Math.ceil(PANEL.padding - top);
  const chartHeight = bottom - top;

  const peaks = series.map((entry) => {
    const highest = Math.max(...entry.values);
    return `${categories.filter((_, position) => entry.values[position] === highest).join(", ")} ${format(highest)}`;
  });
  const head = { label: small(localize("Turn"), TYPE_SCALE.smallStrong), total: small(localize("Total"), TYPE_SCALE.smallStrong), peak: small(localize("Peak"), TYPE_SCALE.smallStrong) };
  const cells = series.map((entry, turn) => ({
    label: small(entry.label, TYPE_SCALE.smallStrong), total: small(format(totals[turn])), peak: small(peaks[turn]),
  }));
  const columnWidth = (name) => Math.max(head[name].width, ...cells.map((cell) => cell[name].width));
  const ledgerX = cx + right + LEDGER.gap;
  const labelX = ledgerX + LEDGER.swatch + LEDGER.swatchGap;
  const totalRight = labelX + columnWidth("label") + LEDGER.columnGap + columnWidth("total");
  const peakX = totalRight + LEDGER.columnGap;
  const key = small(localize("Bar length = {0}", [valueLabel]));
  const rowHeight = head.label.height;
  const ledgerHeight = key.height + LEDGER.keyGap + rowHeight + LEDGER.headGap + turns * rowHeight + (turns - 1) * LEDGER.rowGap;
  const ledgerTop = roundCoordinate(PANEL.padding + (chartHeight - ledgerHeight) / 2);
  const headTop = ledgerTop + key.height + LEDGER.keyGap;
  const ruleY = roundCoordinate(headTop + rowHeight + LEDGER.headGap / 2);
  const rows = cells.map((cell, turn) => ({ ...cell, top: headTop + rowHeight + LEDGER.headGap + turn * (rowHeight + LEDGER.rowGap) }));
  const ledgerRight = Math.max(peakX + columnWidth("peak"), ledgerX + key.width);

  return {
    width: Math.ceil(ledgerRight + PANEL.padding),
    height: Math.ceil(PANEL.padding * 2 + chartHeight),
    cx, cy, turns, bars, guides, baseline, spokes, turnLabels, categoryLabels, ticks, axisX, scaleTitle, scaleTitleTop,
    axisTop: -(spiralRadius(turns) + SPIRAL.bar), axisBottom: -spiralRadius(turns),
    ledger: { x: ledgerX, labelX, totalRight, peakX, right: ledgerRight, key, top: ledgerTop, head, headTop, ruleY, rows, rowHeight },
  };
}

export function SpiralPlotBody({ layout: l, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const paints = rampColors(options.accent ?? colors.accent, l.turns, { ...RAMP, theme });
  const g = l.ledger;
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={colors.soft} border={false} finish="flat" lift={false} />
      <g transform={`translate(${l.cx} ${l.cy})`}>
        {l.spokes.map((spoke, index) => <Connector key={index} {...spoke} lineWidth={1} lineOpacity={0.6} />)}
        {l.guides.map((path, index) => <path key={index} d={path} fill="none" stroke={colors.rule} strokeWidth={1} strokeDasharray="2 4" />)}
        {l.bars.map((bar, index) => <path key={index} d={bar.path} fill={paints[bar.turn]} />)}
        <path d={l.baseline} fill="none" stroke={colors.muted} strokeWidth={1.5} strokeLinecap="round" />
        <Connector x1={0} y1={l.axisBottom} x2={0} y2={l.axisTop} lineWidth={1.5} color={colors.muted} />
        {l.ticks.map((tick, index) => (
          <g key={index}>
            <Connector x1={0} y1={tick.y} x2={SCALE.tickLength} y2={tick.y} lineWidth={1} color={colors.muted} />
            <TextLines textLines={tick.block} x={l.axisX} y={tick.top} textColor={colors.muted} />
          </g>
        ))}
        <TextLines textLines={l.scaleTitle} x={l.axisX} y={l.scaleTitleTop} textColor={colors.body} />
        {l.categoryLabels.map((label, index) => (
          <TextLines key={index} textLines={label.block} x={label.x} y={label.top} anchor="middle" textColor={colors.strong} />
        ))}
        {l.turnLabels.map((label, index) => <Pill key={index} pill={label.pill} x={label.x} y={label.y} color={paints[index]} variant="solid" finish="flat" depth="flat" />)}
      </g>
      <TextLines textLines={g.key} x={g.x} y={g.top} textColor={colors.muted} />
      <TextLines textLines={g.head.label} x={g.labelX} y={g.headTop} textColor={colors.muted} />
      <TextLines textLines={g.head.total} x={g.totalRight} y={g.headTop} anchor="end" textColor={colors.muted} />
      <TextLines textLines={g.head.peak} x={g.peakX} y={g.headTop} textColor={colors.muted} />
      <Connector x1={g.x} y1={g.ruleY} x2={g.right} y2={g.ruleY} lineWidth={1} />
      {g.rows.map((row, index) => (
        <g key={index}>
          <rect x={g.x} y={roundCoordinate(row.top + (g.rowHeight - LEDGER.swatch) / 2)} width={LEDGER.swatch} height={LEDGER.swatch} rx={2} fill={paints[index]} />
          <TextLines textLines={row.label} x={g.labelX} y={row.top} textColor={colors.strong} />
          <TextLines textLines={row.total} x={g.totalRight} y={row.top} anchor="end" />
          <TextLines textLines={row.peak} x={g.peakX} y={row.top} />
        </g>
      ))}
    </g>
  );
}
