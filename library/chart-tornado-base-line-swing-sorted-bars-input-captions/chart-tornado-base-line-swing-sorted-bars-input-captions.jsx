import React from "react";
import { englishLabels, Connector, Surface, TextFitError, TextLines, TYPE_SCALE, amountFormatter, evenCeil, measureLines, roundCoordinate, styleGeometry, styleText, rampColors, sumAmounts, useTheme, valueScale, wrapEyebrow, wrapLines } from "svgdiagram-ai/kit";

// Factor names sit in a left column; each bar's outcome and the setting that produced it sit just past its end.
const TORNADO = Object.freeze({ labelWidth: 168, inputWidth: 120, wordCap: 400, columnGap: 20, barHeight: 22, endGap: 10, captionGap: 2, minimumPlotWidth: 360, tickGap: 18, baseGap: 10, axisGap: 8, faintest: 0.72, deepest: 0.4 });

// Each outcome lands on its side of the base; an outcome at the base takes the side its partner leaves free.
function endSides(sensitivity, base) {
  const side = value => Math.sign(value - base);
  const low = side(sensitivity.lowValue), high = side(sensitivity.highValue);
  if (low || high) return { low: low || -high, high: high || -low };
  return { low: -1, high: 1 };
}

export function layoutTornado({ valueLabel, baseLabel, base, prefix, suffix, sensitivities }, measureText, options, localize = englishLabels) {
  const { padding, gap, textScale } = styleGeometry(options), style = styleText(options);
  const outcomes = sensitivities.flatMap(sensitivity => [sensitivity.lowValue, sensitivity.highValue]);
  const scale = valueScale([base, ...outcomes], { ticks: 5 });
  const format = amountFormatter([base, ...outcomes, ...scale.ticks], { prefix, suffix }, localize.language);
  const wordCap = TORNADO.wordCap * textScale;
  const endBlock = (value, input) => ({ amountText: measureLines([format(value)], { style: TYPE_SCALE.bodyStrong, measureText }), settingText: wrapLines(input, { maxWidth: TORNADO.inputWidth * textScale, wordCap, style: TYPE_SCALE.small, measureText }) });
  const ordered = sensitivities.map((sensitivity, index) => ({ ...sensitivity, index, swing: Math.abs(sumAmounts([sensitivity.highValue, -sensitivity.lowValue])) })).sort((a, b) => b.swing - a.swing || a.index - b.index);
  const rows = ordered.map(sensitivity => {
    const sides = endSides(sensitivity, base);
    const ends = [{ setting: "low", value: sensitivity.lowValue, side: sides.low, ...endBlock(sensitivity.lowValue, sensitivity.lowInput) }, { setting: "high", value: sensitivity.highValue, side: sides.high, ...endBlock(sensitivity.highValue, sensitivity.highInput) }];
    ends.forEach(end => { end.width = Math.max(end.amountText.width, end.settingText.width); end.height = end.amountText.height + TORNADO.captionGap + end.settingText.height; });
    return { ...sensitivity, ends, name: wrapLines(sensitivity.label, { maxWidth: TORNADO.labelWidth * textScale, wordCap, style: style.title, measureText }) };
  });
  const nameWidth = evenCeil(Math.max(...rows.map(row => row.name.width)));
  const tickBlocks = scale.ticks.map(amount => ({ amount, block: measureLines([format(amount)], { style: TYPE_SCALE.small, measureText }) }));
  const plotWidth = evenCeil(Math.max(TORNADO.minimumPlotWidth, scale.minimumLength(tickBlocks.map(tick => tick.block.width), TORNADO.tickGap)));
  // The plot starts as close to the name column as the left-hand captions allow, each measured at its own bar end.
  const nameEnd = padding + nameWidth + TORNADO.columnGap;
  const leftEnds = rows.flatMap(row => row.ends.filter(end => end.side < 0));
  const plotX = evenCeil(Math.max(nameEnd, padding + tickBlocks[0].block.width / 2, ...leftEnds.map(end => nameEnd + end.width + TORNADO.endGap - scale.position(end.value) * plotWidth)));
  const project = amount => roundCoordinate(plotX + scale.position(amount) * plotWidth);
  const baseX = project(base);
  rows.forEach(row => row.ends.forEach(end => {
    end.x = project(end.value);
    if (end.value !== base && end.x === baseX) throw new TextFitError(`sensitivities[${row.index}].${end.setting}Value (${end.value}) collapses onto the base (${base}) at x=${baseX} on domain [${scale.min}, ${scale.max}]`);
  }));
  const baseCaption = { label: wrapEyebrow(baseLabel, { maxWidth: TORNADO.labelWidth * textScale, measureText }), value: measureLines([format(base)], { style: TYPE_SCALE.bodyStrong, measureText }) };
  const baseHeight = baseCaption.label.height + TORNADO.captionGap + baseCaption.value.height;
  const rowHeight = evenCeil(Math.max(TORNADO.barHeight, ...rows.flatMap(row => [row.name.height, ...row.ends.map(end => end.height)])));
  const rowTop = padding + baseHeight + TORNADO.baseGap;
  rows.forEach((row, index) => { row.center = rowTop + index * (rowHeight + gap) + rowHeight / 2; });
  const rowBottom = rowTop + rows.length * (rowHeight + gap) - gap;
  const tickTop = rowBottom + TORNADO.tickGap;
  tickBlocks.forEach(tick => { tick.x = project(tick.amount); });
  const axisCaption = measureLines([valueLabel], { style: TYPE_SCALE.smallStrong, measureText });
  const axisTop = tickTop + Math.max(...tickBlocks.map(tick => tick.block.height)) + TORNADO.axisGap;
  const rightReach = Math.max(...rows.flatMap(row => row.ends.filter(end => end.side > 0).map(end => end.x + TORNADO.endGap + end.width)));
  const width = evenCeil(Math.max(rightReach, plotX + plotWidth + tickBlocks.at(-1).block.width / 2, plotX + plotWidth / 2 + axisCaption.width / 2, baseX + baseCaption.value.width / 2, baseX + baseCaption.label.width / 2) + padding);
  return { width, height: evenCeil(axisTop + axisCaption.height + padding), padding, rows, rowHeight, rowTop, rowBottom, plotX, plotWidth, baseX, baseCaption, tickTop, tickBlocks, axisCaption, axisTop };
}

export function TornadoBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent || theme.colors.accent;
  // Two quiet shades of one hue tell the sides apart without ranking one as better.
  const [below, above] = rampColors(accent, 2, { faintest: TORNADO.faintest, deepest: TORNADO.deepest, theme });
  const fills = { [-1]: below, [1]: above };
  const { padding, rows, baseX, baseCaption } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    {layout.tickBlocks.map(tick => <g key={tick.amount}>
      <Connector x1={tick.x} y1={layout.rowTop} x2={tick.x} y2={layout.rowBottom} dash="dashed" color={theme.colors.edge} />
      <TextLines textLines={tick.block} x={tick.x} y={layout.tickTop} anchor="middle" textColor={theme.colors.muted} />
    </g>)}
    {rows.map(row => <g key={row.index} data-sensitivity-index={row.index} data-swing={row.swing}>
      <TextLines textLines={row.name} x={padding} y={row.center - row.name.height / 2} />
      {row.ends.map(end => <g key={end.setting} data-setting={end.setting} data-value={end.value}>
        {end.x !== baseX && <rect x={Math.min(baseX, end.x)} y={row.center - TORNADO.barHeight / 2} width={Math.abs(end.x - baseX)} height={TORNADO.barHeight} fill={fills[end.side]} />}
        <TextLines textLines={end.amountText} x={end.x + end.side * TORNADO.endGap} y={row.center - end.height / 2} anchor={end.side < 0 ? "end" : "start"} />
        <TextLines textLines={end.settingText} x={end.x + end.side * TORNADO.endGap} y={row.center - end.height / 2 + end.amountText.height + TORNADO.captionGap} anchor={end.side < 0 ? "end" : "start"} textColor={theme.colors.muted} />
      </g>)}
    </g>)}
    <Connector x1={baseX} y1={layout.rowTop - 4} x2={baseX} y2={layout.rowBottom + 4} lineWidth={2} color={theme.colors.strong} />
    <TextLines textLines={baseCaption.label} x={baseX} y={padding} anchor="middle" textColor={theme.colors.muted} />
    <TextLines textLines={baseCaption.value} x={baseX} y={padding + baseCaption.label.height + TORNADO.captionGap} anchor="middle" />
    <TextLines textLines={layout.axisCaption} x={layout.plotX + layout.plotWidth / 2} y={layout.axisTop} anchor="middle" textColor={theme.colors.muted} />
  </g>;
}
