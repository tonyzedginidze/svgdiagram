import React from "react";
import {
  englishLabels,
  LegendItem, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil, legendColumns, measureLegendItem, measureLines, pieSlices,
  pointOnCircle, readableInk, roundCoordinate, sectorPath, seriesColors, shareTexts, styleText, sumAmounts, textOn, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The pie and the rim around it: the pie's radius, the slice-colored band, the ruler's ticks by rank, and its numerals.
const PIE = Object.freeze({ radius: 118, seam: 1.5, label: 0.64, labelPad: 6 });
const RIM = Object.freeze({ bandGap: 5, band: 6, tickGap: 5, unit: 5, five: 8, ten: 12, numeralGap: 6, mark: 4 });
const LEDGER = Object.freeze({ gap: 34, row: 9, maxWidth: 170, cap: 320, headGap: 18 });

export function layoutRulerPie({ segments, prefix = "", suffix = "" }, measureText, options = {}, localize = englishLabels) {
  const values = segments.map(({ value }) => value), total = sumAmounts(values);
  const format = amountFormatter([...values, total], { prefix, suffix }, localize.language);
  const shares = shareTexts(values, localize.language), slices = pieSlices(values);
  const numerals = Array.from({ length: 10 }, (_, index) => measureLines([String(index * 10)], { measureText, style: TYPE_SCALE.small }));
  const bandInner = PIE.radius + RIM.bandGap, bandOuter = bandInner + RIM.band, tickInner = bandOuter + RIM.tickGap;
  const numeralRadius = tickInner + RIM.ten + RIM.numeralGap + Math.max(...numerals.map(({ width, height }) => Math.max(width, height))) / 2;
  const reach = Math.ceil(numeralRadius + Math.max(...numerals.map(({ width, height }) => Math.max(width, height))) / 2 + 2);
  const cx = reach, cy = reach;
  const ticks = Array.from({ length: 100 }, (_, percent) => {
    const length = percent % 10 === 0 ? RIM.ten : percent % 5 === 0 ? RIM.five : RIM.unit, angle = percent * 3.6;
    return { rank: percent % 10 === 0 ? "ten" : percent % 5 === 0 ? "five" : "unit", from: pointOnCircle({ cx, cy, radius: tickInner, angle }), to: pointOnCircle({ cx, cy, radius: tickInner + length, angle }) };
  });
  const items = segments.map(({ label, value }, index) => measureLegendItem({ label, value: format(value), secondary: shares[index] }, { measureText, maxWidth: LEDGER.maxWidth, wordCap: LEDGER.cap }));
  const columns = legendColumns(items);
  const summary = wrapTitleBlock({ eyebrow: localize("Total"), title: format(total), description: localize("Shares rounded to 0.1%") },
    { measureText, style: styleText(options), maxWidth: Math.max(LEDGER.maxWidth, columns.width), wordCap: Math.max(LEDGER.cap, columns.width) });
  const ledgerX = reach * 2 + LEDGER.gap;
  const ledgerHeight = summary.height + LEDGER.headGap + items.reduce((sum, item) => sum + item.height + LEDGER.row, 0) - LEDGER.row;
  const height = evenCeil(Math.max(reach * 2, ledgerHeight));
  const pieTop = roundCoordinate((height - reach * 2) / 2), ledgerTop = roundCoordinate((height - ledgerHeight) / 2);
  let rowY = ledgerTop + summary.height + LEDGER.headGap;
  return {
    cx, cy: cy + pieTop, slices: slices.map((slice, index) => {
      const share = measureLines([shares[index]], { measureText, style: TYPE_SCALE.bodyStrong });
      const room = 2 * PIE.radius * PIE.label * Math.sin(Math.min(90, (slice.end - slice.start) / 2) * Math.PI / 180) - PIE.labelPad * 2;
      return { ...slice, share: share.width <= room ? share : null };
    }),
    ticks: ticks.map((tick) => ({ ...tick, from: [tick.from[0], roundCoordinate(tick.from[1] + pieTop)], to: [tick.to[0], roundCoordinate(tick.to[1] + pieTop)] })),
    numerals: numerals.map((numeral, index) => {
      const [x, y] = pointOnCircle({ cx, cy, radius: numeralRadius, angle: index * 36 });
      return { numeral, x, y: roundCoordinate(y + pieTop - numeral.height / 2) };
    }),
    bandInner, bandOuter, tickInner,
    rows: items.map((item) => {
      const y = rowY;
      rowY += item.height + LEDGER.row;
      return { item, y };
    }),
    columns, summary, ledgerX, ledgerTop, width: evenCeil(ledgerX + Math.max(columns.width, summary.width) + 2), height,
  };
}

export function RulerPieBody({ layout }) {
  const theme = useTheme(), { colors } = theme, ground = theme.grounds[0].background;
  const { cx, cy, slices } = layout;
  const fills = seriesColors(slices.length, { palette: theme.options?.palette || colors.palette, theme });
  const tickInk = { unit: colors.line, five: readableInk(colors.muted, colors.contrast, ground, 3), ten: colors.strong };
  return <g>
    {slices.map((slice, index) => <g key={index}>
      <path d={sectorPath({ cx, cy, inner: 0, outer: PIE.radius, start: slice.start, end: slice.end })} fill={fills[index]} stroke={ground} strokeWidth={PIE.seam} strokeLinejoin="round" />
      <path d={sectorPath({ cx, cy, inner: layout.bandInner, outer: layout.bandOuter, start: slice.start, end: slice.end })} fill={fills[index]} stroke={ground} strokeWidth={PIE.seam} />
    </g>)}
    {layout.ticks.map((tick, index) => (
      <path key={index} d={`M${tick.from.join(" ")}L${tick.to.join(" ")}`} stroke={tickInk[tick.rank]} strokeWidth={tick.rank === "ten" ? 1.5 : 1} strokeLinecap="round" />
    ))}
    {slices.map((slice, index) => {
      const [x1, y1] = pointOnCircle({ cx, cy, radius: PIE.radius, angle: slice.end }), [x2, y2] = pointOnCircle({ cx, cy, radius: layout.tickInner + RIM.ten + 2, angle: slice.end });
      return <g key={index}>
        <path d={`M${x1} ${y1}L${x2} ${y2}`} stroke={colors.strong} strokeWidth={1.6} strokeLinecap="round" />
        <circle cx={x2} cy={y2} r={RIM.mark / 2 + 0.5} fill={colors.strong} />
      </g>;
    })}
    {layout.numerals.map(({ numeral, x, y }, index) => <TextLines key={index} textLines={numeral} x={x} y={y} anchor="middle" textColor={colors.muted} />)}
    {slices.map((slice, index) => {
      if (!slice.share) return null;
      const [x, y] = pointOnCircle({ cx, cy, radius: PIE.radius * PIE.label, angle: slice.middle });
      return <TextLines key={index} textLines={slice.share} x={x} y={y - slice.share.height / 2} anchor="middle" textColor={textOn(fills[index])} />;
    })}
    <TitleBlock titleBlock={layout.summary} x={layout.ledgerX} y={layout.ledgerTop} />
    {layout.rows.map(({ item, y }, index) => <LegendItem key={index} legendItem={item} x={layout.ledgerX} y={y} columns={layout.columns} color={fills[index]} />)}
  </g>;
}
