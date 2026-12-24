import React from "react";
import { englishLabels, Connector, NumericAxis, Surface, TextFitError, TextLines, TYPE_SCALE, amountFormatter, evenCeil, itemColors, measureLines, measureNumericAxis, rampColors, rationalNumber, roundCoordinate, styleGeometry, styleText, sumAmounts, textOn, useTheme, wrapLines } from "svgdiagram-ai/kit";

const SCALE = Object.freeze({ nameWidth: 104, gap: 18, plotWidth: 500, totalWidth: 50, legendGap: 18, legendKeyGap: 6, legendGlyph: 10, glyphGap: 4, legendItemGap: 12, roleGap: 16, barHeight: 34, ledgerGap: 14, axisGap: 20, footerGap: 12, wordCap: 230 });

export function layoutDivergingScale({ categories, series, unit }, measureText, options, localize = englishLabels) {
  const { padding, gap, textScale } = styleGeometry(options), style = styleText(options), rowGap = gap + 6;
  const rows = categories.map((name, index) => ({ name, index, values: series.map(entry => entry.values[index]), total: sumAmounts(series.map(entry => entry.values[index])) }));
  const format = amountFormatter(rows.flatMap(row => [...row.values, row.total]), undefined, localize.language);
  const block = (text, style = TYPE_SCALE.small) => measureLines([text], { style, measureText });
  const legend = series.map((entry, index) => ({ ...entry, index, key: String.fromCharCode(65 + index), keyBlock: block(String.fromCharCode(65 + index), TYPE_SCALE.smallStrong), nameBlock: wrapLines(entry.name, { maxWidth: 84, wordCap: SCALE.wordCap, style: TYPE_SCALE.smallStrong, measureText }) }));
  const numeric = measureNumericAxis([-100,100], { language: localize.language, measureText, options, length: SCALE.plotWidth });
  numeric.ticks = numeric.ticks.map(tick => ({ ...tick, text: block(tick.value === 0 ? "0" : localize.decimal(`${Math.abs(tick.value)}%`)) }));
  numeric.length = evenCeil(Math.max(numeric.length, numeric.scale.minimumLength(numeric.ticks.map(tick => tick.text.width), SCALE.gap), ...legend.map(entry => (SCALE.legendGlyph + SCALE.glyphGap + entry.keyBlock.width + SCALE.legendKeyGap + entry.nameBlock.width + SCALE.legendItemGap) * 5)));
  numeric.height = Math.max(...numeric.ticks.map(tick => tick.text.height)) + 8;
  numeric.reach = Math.max(...numeric.ticks.map(tick => tick.text.width)) / 2;
  rows.forEach(row => {
    row.nameBlock = wrapLines(row.name, { maxWidth: SCALE.nameWidth * textScale, wordCap: SCALE.wordCap * textScale, style: style.title, measureText });
    row.counts = row.values.map((count, index) => block(`${legend[index].key} ${format(count)}`));
    row.totalBlock = block(format(row.total), TYPE_SCALE.bodyStrong);
  });
  const countHeading = block(localize("Exact counts")), totalHeading = block(localize("Total"), TYPE_SCALE.smallStrong);
  const nameWidth = evenCeil(Math.max(SCALE.nameWidth, countHeading.width, ...rows.map(row => row.nameBlock.width)));
  const totalWidth = evenCeil(Math.max(SCALE.totalWidth, totalHeading.width, ...rows.map(row => row.totalBlock.width)));
  numeric.length = evenCeil(Math.max(numeric.length, ...rows.flatMap(row => row.counts.map(count => count.width + SCALE.gap)).map(width => width * 5)));
  const plotX = padding + nameWidth + SCALE.gap + numeric.reach;
  const totalX = plotX + numeric.length + numeric.reach + SCALE.gap;
  legend.forEach((entry, index) => { entry.center = plotX + (index + 0.5) * numeric.length / 5; entry.x = entry.center - (SCALE.legendGlyph + SCALE.glyphGap + entry.keyBlock.width + SCALE.legendKeyGap + entry.nameBlock.width) / 2; });
  const legendHeight = Math.max(...legend.map(entry => Math.max(entry.keyBlock.height, entry.nameBlock.height)));
  const roleY = padding + legendHeight + SCALE.legendGap;
  const lower = block(localize("Lower on the scale"), TYPE_SCALE.smallStrong), higher = block(localize("Higher on the scale"), TYPE_SCALE.smallStrong);
  const rowTop = roleY + Math.max(lower.height, higher.height) + SCALE.roleGap;
  const countHeight = Math.max(...rows.flatMap(row => row.counts.map(count => count.height)));
  const headHeight = row => Math.max(SCALE.barHeight, row.nameBlock.height);
  const rowHeight = evenCeil(Math.max(...rows.map(row => headHeight(row) + SCALE.ledgerGap + Math.max(countHeight, countHeading.height))));
  const empty = block(localize("No supplied counts"), TYPE_SCALE.smallStrong);
  const project = share => roundCoordinate(plotX + numeric.scale.position(share) * numeric.length);
  const zeroX = project(0);
  rows.forEach((row, index) => {
    row.top = rowTop + index * (rowHeight + rowGap);
    row.center = row.top + SCALE.barHeight / 2;
    row.nameY = row.nameBlock.height > SCALE.barHeight ? row.top : row.center - row.nameBlock.height / 2;
    row.ledgerY = row.top + headHeight(row) + SCALE.ledgerGap;
    row.segments = [];
    if (row.total === 0) return;
    const lowerCount = sumAmounts(row.values.slice(0,2));
    const denominator = 2n * BigInt(row.total);
    const offset = 2n * BigInt(lowerCount) + BigInt(row.values[2]);
    const boundaries = [0, ...row.values.map((_, at) => sumAmounts(row.values.slice(0, at + 1)))].map((prefix, at) => {
      const numerator = 2n * BigInt(prefix) - offset;
      const share = rationalNumber(numerator * 100n, denominator);
      return { prefix, numerator, denominator, share, x: project(share), field: `categories[${index}] source prefix ${at}` };
    });
    const represented = [...boundaries, { numerator: -denominator, x: project(-100), field: "lower ruler end" }, { numerator: 0n, x: zeroX, field: localize("neutral center") }, { numerator: denominator, x: project(100), field: "higher ruler end" }];
    represented.forEach((first, at) => represented.slice(at + 1).forEach(second => {
      if (first.numerator !== second.numerator && first.x === second.x) throw new TextFitError(`${first.field} (${first.numerator}/${denominator}) and ${second.field} (${second.numerator}/${denominator}) collapse at ${first.x}; counts [${row.values.join(", ")}], total ${row.total}, share domain [-100, 100]`);
    }));
    row.boundaries = boundaries;
    row.segments = row.values.map((count, at) => ({ index: at, count, x: boundaries[at].x, width: boundaries[at + 1].x - boundaries[at].x }));
  });
  const rowBottom = rows.at(-1).top + rowHeight;
  const axisY = rowBottom + SCALE.axisGap;
  const semantics = block(localize("Share of each row total · neutral centered"));
  const unitBlock = measureLines(unit.split("\n"), { style: TYPE_SCALE.small, measureText });
  const footerY = axisY + numeric.height + SCALE.footerGap;
  return { padding, width: evenCeil(Math.max(totalX + totalWidth, plotX + numeric.length / 2 + semantics.width / 2, totalX + unitBlock.width) + padding), height: evenCeil(footerY + Math.max(semantics.height, unitBlock.height) + padding), rows, legend, numeric, plotX, totalX, totalWidth, roleY, lower, higher, rowTop, rowBottom, axisY, footerY, semantics, unitBlock, totalHeading, countHeading, empty, zeroX };
}

export function DivergingScaleBody({ layout: l, options = {} }) {
  const theme = useTheme(), accent = options.accent || theme.colors.accent, { padding } = l;
  const paints = options.colors === "palette" ? itemColors(5, { colors: "palette", palette: options.palette || theme.colors.palette, accent }) : rampColors(accent, 5, { faintest: theme.mix.tint, theme });
  return <g>
    {l.legend.map(entry => <g key={entry.kind}>
      <Surface x={entry.x} y={padding + 2} width={SCALE.legendGlyph} height={SCALE.legendGlyph} radius={0} fill={paints[entry.index]} border={false} lift={false} finish="flat" />
      <TextLines textLines={entry.keyBlock} x={entry.x + SCALE.legendGlyph + SCALE.glyphGap} y={padding} />
      <TextLines textLines={entry.nameBlock} x={entry.x + SCALE.legendGlyph + SCALE.glyphGap + entry.keyBlock.width + SCALE.legendKeyGap} y={padding} />
    </g>)}
    <TextLines textLines={l.lower} x={l.plotX} y={l.roleY} textColor={theme.colors.muted} />
    <TextLines textLines={l.higher} x={l.plotX + l.numeric.length} y={l.roleY} anchor="end" textColor={theme.colors.muted} />
    <TextLines textLines={l.totalHeading} x={l.totalX + l.totalWidth} y={l.roleY} anchor="end" textColor={theme.colors.muted} />
    {l.rows.map(row => <g key={row.index} data-row-index={row.index} data-row-total={row.total}>
      <TextLines textLines={row.nameBlock} x={padding} y={row.nameY} />
      {row.total === 0 && <TextLines textLines={l.empty} x={l.zeroX} y={row.center - l.empty.height / 2} anchor="middle" textColor={theme.colors.muted} />}
      {row.segments.filter(segment => segment.count > 0).map(segment => <g key={segment.index} data-class-kind={l.legend[segment.index].kind} data-class-count={segment.count}>
        <Surface x={segment.x} y={row.top} width={segment.width} height={SCALE.barHeight} radius={0} fill={paints[segment.index]} border={false} lift={false} finish="flat" />
        {segment.width >= l.legend[segment.index].keyBlock.width + SCALE.legendKeyGap * 2 && <TextLines textLines={l.legend[segment.index].keyBlock} x={segment.x + segment.width / 2} y={row.center - l.legend[segment.index].keyBlock.height / 2} anchor="middle" textColor={textOn(paints[segment.index])} />}
      </g>)}
      <TextLines textLines={l.countHeading} x={padding} y={row.ledgerY} textColor={theme.colors.muted} />
      {row.counts.map((count, index) => <TextLines key={index} textLines={count} x={l.legend[index].center} y={row.ledgerY} anchor="middle" />)}
      <TextLines textLines={row.totalBlock} x={l.totalX + l.totalWidth} y={row.center - row.totalBlock.height / 2} anchor="end" />
    </g>)}
    {l.rows.filter(row => row.total > 0).map(row => <g key={row.index}>
      <Connector x1={l.zeroX} y1={row.top - 6} x2={l.zeroX} y2={row.top} head={false} lineWidth={1} color={theme.colors.line} />
      <Connector x1={l.zeroX} y1={row.top + SCALE.barHeight} x2={l.zeroX} y2={row.top + SCALE.barHeight + 6} head={false} lineWidth={1} color={theme.colors.line} />
    </g>)}
    <NumericAxis axis={l.numeric} x={l.plotX} y={l.axisY} />
    <TextLines textLines={l.semantics} x={l.plotX + l.numeric.length / 2} y={l.footerY} anchor="middle" textColor={theme.colors.muted} />
    <TextLines textLines={l.unitBlock} x={l.totalX + l.totalWidth} y={l.footerY} anchor="end" textColor={theme.colors.muted} />
  </g>;
}
