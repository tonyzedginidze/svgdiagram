import React from "react";
import {
  englishLabels,
  Connector,
  Surface,
  TextLines,
  TitleBlock,
  TYPE_SCALE,
  amountFormatter,
  measureChartLabels,
  measureLines,
  rampColors,
  roundCoordinate,
  seriesColors,
  spreadLabels,
  styleGeometry,
  styleText,
  sumAmounts,
  useTheme,
  valueScale,
  wrapLines,
} from "svgdiagram-ai/kit";

// The plot field's base size before the typography scale; each period owns one equal slot of its width.
const PLOT = Object.freeze({ width: 560, height: 300 });
// Narrowest wrap for a period label, before the typography scale.
const PERIOD = Object.freeze({ maxWidth: 80 });
// How many ticks the value axis aims for.
const AXIS = Object.freeze({ ticks: 6, tickLength: 4 });
// Surface-colored line on each boundary between neighboring layers, so equal-looking shades stay apart.
const SEAM = Object.freeze({ width: 1.5 });
// A period total sits gap above the top of its stack.
const TOTAL = Object.freeze({ gap: 6 });
// The end labels: the run of a leader from the plot edge, the key swatch, the widest name before it wraps, the gap from
// a name to its amount, the gap between stacked labels, and the gap under the column heading naming the last period.
const END_LABEL = Object.freeze({ leader: 18, swatch: 10, swatchGap: 6, maxWidth: 150, valueGap: 6, gap: 6, headGap: 8 });
// With one accent, the newest cohort is mixed this far toward the card surface and the oldest is the accent itself.
const RAMP = Object.freeze({ faintest: 0.78 });
const NOTE = "Each layer is one cohort from the period it started · Totals are exact sums of the layers";

export function layoutLayerCake({ valueLabel, periods, cohorts, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding, gap, textScale } = styleGeometry(options);
  const style = styleText(options);
  const starts = cohorts.map((cohort) => periods.indexOf(cohort.start));
  const amountAt = (k, i) => (i >= starts[k] ? cohorts[k].values[i - starts[k]] : undefined);
  const present = (i) => cohorts.map((_, k) => amountAt(k, i)).filter((amount) => amount !== undefined);
  const totals = periods.map((_, i) => sumAmounts(present(i)));
  // tops[k][i] is the cumulative amount through cohort k in period i; older cohorts all began no later than k.
  const tops = cohorts.map((_, k) => periods.map((__, i) => (i >= starts[k] ? sumAmounts(cohorts.slice(0, k + 1).map((___, j) => amountAt(j, i))) : undefined)));

  const format = amountFormatter([...cohorts.flatMap((cohort) => cohort.values), ...totals], { prefix, suffix }, localize.language);
  const scale = valueScale([0, ...totals], { ticks: AXIS.ticks });
  const tickFormat = amountFormatter(scale.ticks, { prefix, suffix }, localize.language);
  const ticks = scale.ticks.map((value) => ({ value, text: measureLines([tickFormat(value)], { style: TYPE_SCALE.small, measureText }) }));
  const tickWidth = Math.max(...ticks.map((tick) => tick.text.width));
  const axisTitle = measureLines([valueLabel], { style: TYPE_SCALE.smallStrong, measureText });
  const totalTexts = totals.map((total) => measureLines([format(total)], { style: TYPE_SCALE.smallStrong, measureText }));
  const totalHeight = Math.max(...totalTexts.map((block) => block.height));
  const periodBlocks = measureChartLabels(periods, measureText, options, PERIOD.maxWidth);
  const periodHeight = Math.max(...periodBlocks.map((block) => block.height));

  const lastPeriod = periods.length - 1;
  // Each end label is the cohort's name with its amount in the last period on the same line, under one heading naming
  // that period.
  const labels = cohorts.map((cohort, k) => {
    const name = wrapLines(cohort.name, { style: TYPE_SCALE.bodyStrong, maxWidth: END_LABEL.maxWidth * textScale, wordCap: 360, measureText });
    const amount = measureLines([format(amountAt(k, lastPeriod))], { style: TYPE_SCALE.body, measureText });
    return { name, amount, width: name.width + END_LABEL.valueGap + amount.width, height: Math.max(name.height, amount.height) };
  });
  const labelHead = measureLines([periods[lastPeriod]], { style: TYPE_SCALE.smallStrong, measureText });
  const labelStack = labels.reduce((sum, block) => sum + block.height + END_LABEL.gap, -END_LABEL.gap);

  const slot = Math.max(...periodBlocks.map((block) => block.width), ...totalTexts.map((block) => block.width)) + gap;
  const plotWidth = Math.max(PLOT.width * textScale, slot * periods.length);
  const plotHeight = Math.max(PLOT.height * textScale, labelStack + labelHead.height + END_LABEL.headGap);
  const pitch = plotWidth / periods.length;
  const x = padding + tickWidth + gap;
  const top = padding + axisTitle.height + gap + totalHeight + TOTAL.gap;
  const bottom = top + plotHeight;
  const y = (value) => roundCoordinate(bottom - scale.position(value) * plotHeight);
  const edges = Array.from({ length: periods.length + 1 }, (_, i) => roundCoordinate(x + i * pitch));
  const centers = periods.map((_, i) => roundCoordinate(x + (i + 0.5) * pitch));

  const layers = cohorts.map((_, k) => {
    const span = periods.map((__, i) => i).filter((i) => i >= starts[k]);
    const upper = span.flatMap((i) => [[edges[i], y(tops[k][i])], [edges[i + 1], y(tops[k][i])]]);
    const lower = span.flatMap((i) => [[edges[i], y(k ? tops[k - 1][i] : 0)], [edges[i + 1], y(k ? tops[k - 1][i] : 0)]]).reverse();
    return { upper, lower };
  });

  const anchors = cohorts.map((_, k) => roundCoordinate((y(tops[k][lastPeriod]) + y(k ? tops[k - 1][lastPeriod] : 0)) / 2));
  const labelTops = spreadLabels(labels.map((block, k) => ({ center: anchors[k], height: block.height })), { top: top + labelHead.height + END_LABEL.headGap, bottom, gap: END_LABEL.gap });
  const swatchX = x + plotWidth + END_LABEL.leader;
  const labelX = swatchX + END_LABEL.swatch + END_LABEL.swatchGap;
  const labelRight = Math.max(labelX + labelHead.width, ...labels.map((block) => labelX + block.width));

  const periodTop = bottom + gap;
  const note = measureLines([localize(NOTE)], { style: style.description, measureText });
  const noteTop = periodTop + periodHeight + gap;
  const right = Math.max(labelRight, x + note.width);

  return {
    padding,
    gap,
    x,
    top,
    bottom,
    plotWidth,
    axisTitle,
    ticks: ticks.map((tick) => ({ ...tick, y: y(tick.value) })),
    totals: totalTexts.map((block, i) => ({ block, x: centers[i], top: roundCoordinate(y(totals[i]) - TOTAL.gap - block.height) })),
    periods: periodBlocks.map((block, i) => ({ block, x: centers[i] })),
    periodTop,
    layers,
    labels: labels.map((block, k) => ({ block, top: labelTops[k], anchor: anchors[k] })),
    labelHead: { block: labelHead, top: roundCoordinate(Math.min(...labelTops) - END_LABEL.headGap - labelHead.height) },
    swatchX,
    labelX,
    note,
    noteTop,
    width: roundCoordinate(right + padding),
    height: roundCoordinate(noteTop + note.height + padding),
  };
}

const pointsPath = (points) => `M${points.map(([px, py]) => `${px} ${py}`).join(" L")}`;

function layerPaints(count, options, theme) {
  if (options.colors === "palette") return seriesColors(count, { palette: options.palette || theme.colors.palette, theme });
  return rampColors(options.accent ?? theme.colors.accent, count, { faintest: RAMP.faintest, theme }).reverse();
}

export function LayerCakeBody({ layout: l, options }) {
  const theme = useTheme();
  const paints = layerPaints(l.layers.length, options, theme);
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
      <TextLines textLines={l.axisTitle} x={l.padding} y={l.padding} textColor={theme.colors.body} />
      {l.ticks.map((tick, i) => (
        <g key={i}>
          <Connector x1={l.x} y1={tick.y} x2={roundCoordinate(l.x + l.plotWidth)} y2={tick.y} lineWidth={1} color={theme.colors.rule} />
          <TextLines textLines={tick.text} x={l.x - AXIS.tickLength - 4} y={roundCoordinate(tick.y - tick.text.height / 2)} anchor="end" textColor={theme.colors.muted} />
        </g>
      ))}
      {l.layers.map((layer, k) => <path key={k} d={`${pointsPath([...layer.upper, ...layer.lower])} Z`} fill={paints[k]} />)}
      {l.layers.slice(0, -1).map((layer, k) => (
        <path key={k} d={pointsPath(layer.upper)} fill="none" stroke={theme.colors.surface} strokeWidth={SEAM.width} strokeLinejoin="round" />
      ))}
      <Connector x1={l.x} y1={l.bottom} x2={roundCoordinate(l.x + l.plotWidth)} y2={l.bottom} lineWidth={1} color={theme.colors.edge} />
      {l.totals.map((total, i) => <TextLines key={i} textLines={total.block} x={total.x} y={total.top} anchor="middle" textColor={theme.colors.strong} />)}
      {l.periods.map((period, i) => <TitleBlock key={i} titleBlock={period.block} x={period.x} y={l.periodTop} anchor="middle" />)}
      <TextLines textLines={l.labelHead.block} x={l.labelX} y={l.labelHead.top} textColor={theme.colors.muted} />
      {l.labels.map((label, k) => {
        const { name, amount } = label.block;
        const firstLine = roundCoordinate(label.top + name.style.lineSpacing / 2);
        return (
          <g key={k}>
            <Connector x1={roundCoordinate(l.x + l.plotWidth + 3)} y1={label.anchor} x2={roundCoordinate(l.swatchX - 3)} y2={firstLine} lineWidth={1} />
            <rect x={l.swatchX} y={firstLine - END_LABEL.swatch / 2} width={END_LABEL.swatch} height={END_LABEL.swatch} rx={2} fill={paints[k]} />
            <TextLines textLines={name} x={l.labelX} y={label.top} textColor={theme.colors.strong} />
            <TextLines textLines={amount} x={roundCoordinate(l.labelX + name.width + END_LABEL.valueGap)} y={roundCoordinate(firstLine - amount.style.lineSpacing / 2)} textColor={theme.colors.body} />
          </g>
        );
      })}
      <TextLines textLines={l.note} x={l.x} y={l.noteTop} textColor={theme.colors.muted} />
    </g>
  );
}
