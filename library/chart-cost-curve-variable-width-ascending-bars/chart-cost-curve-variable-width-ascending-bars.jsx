import React from "react";
import {
  englishLabels,
  Connector,
  LegendItem,
  Pill,
  Surface,
  TextLines,
  TYPE_SCALE,
  accentShade,
  amountFormatter,
  legendColumns,
  measureLegendItem,
  measureLines,
  measurePill,
  rampColors,
  roundCoordinate,
  evenCeil,
  spreadLabels,
  styleGeometry,
  styleText,
  sumAmounts,
  textOn,
  useTheme,
  valuePosition,
  valueScale,
  wrapLines,
  spaceSeparatedWords,
} from "svgdiagram-ai/kit";

// The plot field's base size before the typography scale; bar widths divide its width by the cumulative quantity.
const PLOT = Object.freeze({ width: 600, height: 280 });
// Half the hairline seam between neighbouring bars, taken from each interior side so bar boundaries stay exact.
const SEAM = Object.freeze({ half: 0.5 });
// Padding between a bar's edges and the name and values drawn inside it, and the most lines a name may wrap to there.
const INSIDE = Object.freeze({ padX: 6, padY: 6, gap: 2, nameLines: 2 });
// The number lane over the plot: the gap between neighbouring numbers, the drop from a number to its leader's bend, and
// the clearance a leader or label keeps from the plot top, a bar top, and the reference line.
const LANE = Object.freeze({ gap: 6, drop: 12, clearance: 3 });
// Axis tick marks and the gap to their labels.
const TICK = Object.freeze({ length: 4, gap: 6, count: 6 });
// The reference line runs this far past the plot before its label pill, and its exact value sits this far below the pill.
const REFERENCE = Object.freeze({ gap: 8, valueGap: 4 });
// Bars above the reference line take the faint end of a two-step ramp of the accent: far enough toward the plot surface
// to read as the quieter group at a glance, while still a solid bar against that surface in every theme (a theme tint,
// accentTint, is a badge wash and almost disappears on the plot).
const RAMP = Object.freeze({ faintest: 0.6 });
// The ledger's widest entry, room for a number and a whole long name on one line, and the gaps between its columns and
// rows.
const LEDGER = Object.freeze({ maxWidth: 260, columnGap: 28, rowGap: 6 });
// The widest key label before it wraps.
const KEY = Object.freeze({ maxWidth: 200, wordCap: 260 });
// The fixed reading note beside the key.
const NOTE = "Sorted lowest to highest · Width and height to scale";

const axisTitle = ({ label, unit }) => (unit ? `${label} (${unit})` : label);

function sortedBars(bars) {
  return bars.map((bar, index) => ({ ...bar, index })).sort((a, b) => a.value - b.value || a.index - b.index);
}

function prefixTotals(amounts) {
  return amounts.map((_, i) => (i ? sumAmounts(amounts.slice(0, i)) : 0));
}

// A bar's value and width, written the same way inside a bar and in the ledger.
const barValues = (bar, { formatValue, formatWidth }) => `${formatValue(bar.value)} · ${formatWidth(bar.width)}`;

// A bar's name over its values, wrapped to the bar's inner width; null when either does not fit that width.
function barLabel(bar, width, { nameStyle, formatValue, formatWidth, measureText }) {
  const inner = width - INSIDE.padX * 2;
  if (inner <= 0) return null;
  const words = spaceSeparatedWords(bar.label);
  if (Math.max(...words.map((word) => measureLines([word], { style: nameStyle, measureText }).width)) > inner) return null;
  const name = wrapLines(bar.label, { style: nameStyle, maxWidth: inner, measureText });
  if (name.lines.length > INSIDE.nameLines) return null;
  const joined = measureLines([barValues(bar, { formatValue, formatWidth })], { style: TYPE_SCALE.small, measureText });
  const values = joined.width <= inner ? joined : measureLines([formatValue(bar.value), formatWidth(bar.width)], { style: TYPE_SCALE.small, measureText });
  if (values.width > inner) return null;
  return { name, values, height: name.height + INSIDE.gap + values.height };
}

// The label's top in plot coordinates: inside the bar under its top, or under the reference line when the line would
// cross it there; otherwise just over the bar in its own column, unless that crosses the plot top or the reference line.
// null numbers the bar instead.
function labelPlacement(label, { top, bottom, referenceY }) {
  if (!label) return null;
  const clear = (labelTop) => referenceY === null || referenceY < labelTop - LANE.clearance || referenceY > labelTop + label.height + LANE.clearance;
  const fitsInside = (labelTop) => labelTop + label.height + INSIDE.padY <= bottom && clear(labelTop);
  const insideTops = [top + INSIDE.padY, ...(referenceY !== null && referenceY > top ? [referenceY + INSIDE.padY] : [])];
  const inside = insideTops.find(fitsInside);
  if (inside !== undefined) return { inside: true, top: inside };
  const above = top - INSIDE.padY - label.height;
  const crossesAbove = referenceY !== null && referenceY >= above - LANE.clearance && referenceY <= top;
  return above >= 0 && !crossesAbove ? { inside: false, top: above } : null;
}

// Interior ticks along the exact cumulative domain, kept only when their labels clear the reserved endpoint labels.
function quantityTicks(total, plotWidth, gap, measureText, localize) {
  const candidates = valueScale([0, total], { ticks: TICK.count }).ticks.filter((tick) => tick > 0 && tick < total);
  const format = amountFormatter([0, total, ...candidates], undefined, localize.language);
  const tick = (value) => {
    const text = measureLines([format(value)], { style: TYPE_SCALE.small, measureText });
    return { value, text, x: valuePosition(value, 0, total) * plotWidth };
  };
  const kept = [tick(0)];
  const end = tick(total);
  for (const value of candidates) {
    const next = tick(value);
    const clears = (a, b) => Math.abs(a.x - b.x) >= (a.text.width + b.text.width) / 2 + gap;
    if (clears(kept.at(-1), next) && clears(next, end)) kept.push(next);
  }
  return [...kept, end];
}

export function layoutCostCurve({ xAxis, yAxis, bars, referenceLine: reference }, measureText, options, localize = englishLabels) {
  const { padding, gap, textScale } = styleGeometry(options);
  const nameStyle = styleText(options).title;
  const plotWidth = evenCeil(PLOT.width * textScale), plotHeight = evenCeil(PLOT.height * textScale);
  const sorted = sortedBars(bars);
  const widths = sorted.map((bar) => bar.width);
  const total = sumAmounts(widths);
  const starts = prefixTotals(widths);
  const hasReference = reference !== undefined;
  const referenceValue = reference?.value;

  const formatValue = amountFormatter([...sorted.map((bar) => bar.value), ...(hasReference ? [referenceValue] : [])], { suffix: yAxis.unit }, localize.language);
  const formatWidth = amountFormatter(widths, { suffix: xAxis.unit }, localize.language);
  const scale = valueScale([0, ...sorted.map((bar) => bar.value), ...(hasReference ? [referenceValue] : [])], { ticks: 5 });
  const formatTick = amountFormatter(scale.ticks, undefined, localize.language);
  const yTicks = scale.ticks.map((value) => ({ value, text: measureLines([formatTick(value)], { style: TYPE_SCALE.small, measureText }) }));
  const tickWidth = Math.max(...yTicks.map((tick) => tick.text.width));

  const yTitle = measureLines([axisTitle(yAxis)], { style: TYPE_SCALE.bodyStrong, measureText });
  const plotLeft = padding + tickWidth + TICK.gap + TICK.length;
  const plotRight = plotLeft + plotWidth;
  const xAt = (amount) => plotLeft + valuePosition(amount, 0, total) * plotWidth;

  const placed = sorted.map((bar, i) => {
    const x0 = xAt(starts[i]), x1 = i + 1 < sorted.length ? xAt(starts[i + 1]) : plotRight;
    const span = { x0, x1, low: Math.min(bar.value, 0), high: Math.max(bar.value, 0) };
    return { ...bar, ...span, center: (x0 + x1) / 2, below: hasReference && bar.value <= referenceValue };
  });

  const relative = (value) => (1 - scale.position(value)) * plotHeight;
  const relativeReference = hasReference ? relative(referenceValue) : null;
  let number = 0;
  const numbers = [];
  placed.forEach((bar) => {
    const label = barLabel(bar, bar.x1 - bar.x0, { nameStyle, formatValue, formatWidth, measureText });
    const placement = labelPlacement(label, { top: relative(bar.high), bottom: relative(bar.low), referenceY: relativeReference });
    if (placement) {
      bar.text = label;
      bar.placement = placement;
      return;
    }
    bar.number = ++number;
    bar.numberText = measureLines([String(number)], { style: TYPE_SCALE.smallStrong, measureText });
    numbers.push(bar);
  });
  const numberLefts = spreadLabels(numbers.map((bar) => ({ center: bar.center, height: bar.numberText.width })), { top: plotLeft, bottom: plotRight, gap: LANE.gap });
  numbers.forEach((bar, i) => {
    bar.numberX = numberLefts[i] + bar.numberText.width / 2;
  });

  const laneTop = padding + yTitle.height + gap;
  const laneHeight = numbers.length ? Math.max(...numbers.map((bar) => bar.numberText.height)) + LANE.drop : 0;
  const plotTop = roundCoordinate(laneTop + laneHeight);
  const plotBottom = plotTop + plotHeight;
  const yAt = (value) => roundCoordinate(plotTop + (1 - scale.position(value)) * plotHeight);
  placed.forEach((bar) => {
    bar.top = yAt(bar.high);
    bar.bottom = yAt(bar.low);
    if (bar.placement) bar.labelTop = roundCoordinate(plotTop + bar.placement.top);
  });

  const referenceMark = hasReference
    ? (() => {
        const y = yAt(referenceValue);
        const pill = measurePill(reference.label, { size: "sm", measureText });
        const value = measureLines([formatValue(referenceValue)], { style: TYPE_SCALE.smallStrong, measureText });
        const pillY = roundCoordinate(y - pill.height / 2);
        return { y, pill, pillY, value, valueY: pillY + pill.height + REFERENCE.valueGap, x: plotRight + REFERENCE.gap };
      })()
    : null;

  const xTicks = quantityTicks(total, plotWidth, gap, measureText, localize);
  const xTickTop = plotBottom + TICK.length + 2;
  const xTitle = measureLines([axisTitle(xAxis)], { style: TYPE_SCALE.bodyStrong, measureText });
  const xTitleTop = xTickTop + Math.max(...xTicks.map((tick) => tick.text.height)) + 4;

  const ledgerItems = numbers.map((bar) => ({
    bar,
    item: measureLegendItem(
      { label: `${bar.number}. ${bar.label}`, description: barValues(bar, { formatValue, formatWidth }) },
      { size: "sm", maxWidth: LEDGER.maxWidth * textScale, measureText },
    ),
  }));
  const columns = ledgerItems.length ? legendColumns(ledgerItems.map(({ item }) => item)) : null;
  const ledgerWidth = plotRight - padding;
  const perRow = columns ? Math.max(1, Math.min(ledgerItems.length, Math.floor((ledgerWidth + LEDGER.columnGap) / (columns.width + LEDGER.columnGap)))) : 0;
  const rows = columns ? Math.ceil(ledgerItems.length / perRow) : 0;
  const ledgerTop = xTitleTop + xTitle.height + gap;
  const rowHeights = Array.from({ length: rows }, (_, row) => Math.max(...ledgerItems.filter((_, i) => i % rows === row).map(({ item }) => item.height)));
  ledgerItems.forEach((entry, i) => {
    const row = i % rows;
    entry.x = padding + Math.floor(i / rows) * (columns.width + LEDGER.columnGap);
    entry.y = ledgerTop + rowHeights.slice(0, row).reduce((sum, height) => sum + height + LEDGER.rowGap, 0);
  });
  const ledgerBottom = columns ? ledgerTop + rowHeights.reduce((sum, height) => sum + height, 0) + (rows - 1) * LEDGER.rowGap : xTitleTop + xTitle.height;

  const keyTop = ledgerBottom + gap;
  const keyOptions = { size: "sm", maxWidth: KEY.maxWidth * textScale, wordCap: KEY.wordCap * textScale, measureText };
  const keys = hasReference
    ? [
        { below: true, item: measureLegendItem({ label: reference.belowLabel }, keyOptions) },
        { below: false, item: measureLegendItem({ label: reference.aboveLabel }, keyOptions) },
      ]
    : [];
  let keyX = padding;
  keys.forEach((key) => {
    key.x = keyX;
    keyX += key.item.width + gap * 2;
  });
  const keyHeight = Math.max(0, ...keys.map((key) => key.item.height));
  const note = measureLines([localize(NOTE)], { style: TYPE_SCALE.small, measureText });
  const noteBeside = keys.length && keyX + note.width <= plotRight;
  const noteX = noteBeside ? keyX : padding;
  const noteY = noteBeside || !keys.length ? keyTop + Math.max(0, keyHeight - note.height) / 2 : keyTop + keyHeight + gap / 2;
  const keysTop = keyTop + Math.max(0, (noteBeside ? note.height : 0) - keyHeight) / 2;

  const right = Math.max(
    referenceMark ? referenceMark.x + Math.max(referenceMark.pill.width, referenceMark.value.width) : plotRight,
    plotLeft - TICK.length - TICK.gap + yTitle.width,
    columns ? padding + Math.ceil(ledgerItems.length / rows) * (columns.width + LEDGER.columnGap) - LEDGER.columnGap : 0,
    keyX - gap * 2,
    noteX + note.width,
    plotLeft + (plotWidth + xTitle.width) / 2,
  );
  const bottom = Math.max(noteY + note.height, keysTop + keyHeight, referenceMark ? referenceMark.valueY + referenceMark.value.height : 0);

  return {
    padding, gap, plotLeft, plotRight, plotTop, plotBottom, plotWidth,
    yTitle, yTicks, yAt, laneTop, bars: placed, numbers, reference: referenceMark,
    xTicks, xTickTop, xTitle, xTitleTop, ledgerItems, columns, keys, keysTop, note, noteX, noteY,
    width: evenCeil(right + padding),
    height: evenCeil(bottom + padding),
  };
}

function BarLabel({ bar, box, ink }) {
  const theme = useTheme();
  const { inside } = bar.placement;
  return (
    <g>
      {!inside && <rect x={box.x + INSIDE.padX - 2} y={bar.labelTop - 1} width={Math.max(bar.text.name.width, bar.text.values.width) + 4} height={bar.text.height + 2} fill={theme.colors.surface} />}
      <TextLines textLines={bar.text.name} x={box.x + INSIDE.padX} y={bar.labelTop} textColor={ink} />
      <TextLines textLines={bar.text.values} x={box.x + INSIDE.padX} y={bar.labelTop + bar.text.name.height + INSIDE.gap} textColor={ink} />
    </g>
  );
}

function seamBox(bar, l) {
  const inset = (a, b, low, high) => (b - a <= SEAM.half * 4 ? [a, b] : [a + (a > low + 0.25 ? SEAM.half : 0), b - (b < high - 0.25 ? SEAM.half : 0)]);
  const [x0, x1] = inset(bar.x0, bar.x1, l.plotLeft, l.plotRight);
  return { x: roundCoordinate(x0), y: bar.top, width: roundCoordinate(x1 - x0), height: bar.bottom - bar.top };
}

export function CostCurveBody({ layout: l, accent }) {
  const theme = useTheme();
  const [quiet, strong] = rampColors(accent, 2, { faintest: RAMP.faintest, theme });
  const fillOf = (bar) => (l.reference && !bar.below ? quiet : strong);
  const tickRight = l.plotLeft - TICK.length - TICK.gap;
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" />
      <TextLines textLines={l.yTitle} x={l.padding} y={l.padding} />
      <Surface x={l.plotLeft} y={l.plotTop} width={l.plotWidth} height={l.plotBottom - l.plotTop} fill={theme.colors.surface} border={false} radius={0} finish="flat" />
      {l.yTicks.map((tick, i) => {
        const y = l.yAt(tick.value);
        return (
          <g key={i}>
            <Connector x1={l.plotLeft} y1={y} x2={l.plotRight} y2={y} lineWidth={1} color={theme.colors.edge} />
            <Connector x1={l.plotLeft - TICK.length} y1={y} x2={l.plotLeft} y2={y} lineWidth={1} />
            <TextLines textLines={tick.text} x={tickRight} y={y - tick.text.height / 2} anchor="end" textColor={theme.colors.muted} />
          </g>
        );
      })}
      {l.bars.map((bar, i) => {
        const box = seamBox(bar, l);
        const fill = fillOf(bar);
        return (
          <g key={i}>
            {box.height > 0 && <rect {...box} fill={fill} />}
            {bar.placement && <BarLabel bar={bar} box={box} ink={bar.placement.inside ? textOn(fill) : undefined} />}
          </g>
        );
      })}
      <Connector x1={l.plotLeft} y1={l.yAt(0)} x2={l.plotRight} y2={l.yAt(0)} lineWidth={1.5} />
      {l.reference && (
        <g>
          <Connector x1={l.plotLeft} y1={l.reference.y} x2={l.reference.x} y2={l.reference.y} lineWidth={1.5} dash="dashed" color={accentShade(accent, theme)} />
          <Pill pill={l.reference.pill} x={l.reference.x} y={l.reference.pillY} color={accent} variant="solid" />
          <TextLines textLines={l.reference.value} x={l.reference.x} y={l.reference.valueY} />
        </g>
      )}
      {l.numbers.map((bar) => {
        const laneBottom = l.laneTop + bar.numberText.height;
        const bend = l.plotTop - LANE.clearance;
        return (
          <g key={bar.number}>
            <TextLines textLines={bar.numberText} x={bar.numberX} y={l.laneTop} anchor="middle" />
            <Connector x1={roundCoordinate(bar.numberX)} y1={laneBottom + 2} x2={roundCoordinate(bar.center)} y2={bend} lineWidth={1} />
            {bar.top - LANE.clearance > bend && <Connector x1={roundCoordinate(bar.center)} y1={bend} x2={roundCoordinate(bar.center)} y2={bar.top - LANE.clearance} lineWidth={1} dash="dotted" />}
          </g>
        );
      })}
      {l.xTicks.map((tick, i) => {
        const x = roundCoordinate(l.plotLeft + tick.x);
        return (
          <g key={i}>
            <Connector x1={x} y1={l.plotBottom} x2={x} y2={l.plotBottom + TICK.length} lineWidth={1} />
            <TextLines textLines={tick.text} x={x} y={l.xTickTop} anchor={i === 0 ? "start" : i === l.xTicks.length - 1 ? "end" : "middle"} textColor={theme.colors.muted} />
          </g>
        );
      })}
      <TextLines textLines={l.xTitle} x={roundCoordinate(l.plotLeft + l.plotWidth / 2)} y={l.xTitleTop} anchor="middle" />
      {l.ledgerItems.map(({ bar, item, x, y }) => (
        <LegendItem key={bar.number} legendItem={item} x={x} y={y} color={fillOf(bar)} columns={l.columns} swatchBorder />
      ))}
      {l.keys.map((key, i) => (
        <LegendItem key={i} legendItem={key.item} x={key.x} y={l.keysTop} color={key.below ? strong : quiet} swatchBorder />
      ))}
      <TextLines textLines={l.note} x={l.noteX} y={l.noteY} textColor={theme.colors.muted} />
    </g>
  );
}
