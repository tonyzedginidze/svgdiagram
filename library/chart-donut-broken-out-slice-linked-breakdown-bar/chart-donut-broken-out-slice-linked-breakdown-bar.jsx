import React from "react";
import {
  englishLabels,
  Connector, LegendItem, Surface, TITLE_BLOCK_STYLE, TYPE_SCALE, TextFitError, TextLines, TitleBlock, amountFormatter, evenCeil, itemColors, legendColumns, measureLegendItem,
  pointOnCircle, rampColors, roundCoordinate, sectorPath, sharesOf, shareTexts, spreadLabels, styleGeometry, styleText, sumAmounts, useTheme, wrapEyebrow, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The ring and the hole around its optional total; the broken-out slice slides out by explode along its middle.
const RING = Object.freeze({ thickness: 40, emptyInner: 52, maxInner: 112, centerWidth: 140, centerWordCap: 180, separator: 2, explode: 14, rampFaintest: 0.78, rampDeepest: 0.3 });
// The breakdown bar: its width, the run of the two linking lines before it, and the gap to its labels, wider when any
// label is pushed off its piece and needs a leader.
const BAR = Object.freeze({ width: 44, run: 84, labelGap: 12, leaderGap: 30, labelWidth: 170, labelWordCap: 240, labelSpacing: 8, rampFaintest: 0.62, headerWidth: 200 });
const LEGEND = Object.freeze({ labelWidth: 150, labelWordCap: 240, rowGap: 10 });
// The middle of the broken-out slice faces the bar, to the right (degrees clockwise from the top).
const FACING = 90;

export function layoutBarOfPie({ segments, breakdownOf, breakdown, prefix, suffix, totalLabel }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options), scale = treatment.textScale;
  const values = segments.map((segment) => segment.value);
  const total = sumAmounts(values);
  const focusIndex = segments.findIndex((segment) => segment.label === breakdownOf);
  const format = amountFormatter([...values, ...breakdown.map((part) => part.value), total], { prefix, suffix }, localize.language);
  const valuesAreShares = suffix === "%";
  // Every share is of the whole: the broken-out part's sub-parts stand in for it, so the whole still sums once.
  const wholeParts = [...values.filter((_, index) => index !== focusIndex), ...breakdown.map((part) => part.value)];
  const wholeTexts = valuesAreShares ? null : shareTexts(wholeParts, localize.language);
  const segmentTexts = valuesAreShares ? null : shareTexts(values, localize.language);
  const partTexts = wholeTexts?.slice(values.length - 1);

  const center = totalLabel === undefined ? null : wrapTitleBlock(
    { title: format(total), description: totalLabel },
    { maxWidth: RING.centerWidth, wordCap: RING.centerWordCap, style: { ...TITLE_BLOCK_STYLE, title: style.title, description: style.description }, measureText },
  );
  const inner = center ? evenCeil(Math.hypot(center.width, center.height) / 2 + treatment.padding / 2) : RING.emptyInner;
  if (inner > RING.maxInner) throw new TextFitError(`The total and its label must fit inside a ${RING.maxInner}px hole; shorten totalLabel or give the amounts in a larger unit`);
  const outer = inner + RING.thickness;

  const shares = sharesOf(values);
  const before = sumAmounts([0, ...shares.slice(0, focusIndex)]);
  const focusSweep = shares[focusIndex] * 360;
  let cumulative = FACING - focusSweep / 2 - before * 360;
  const arcs = shares.map((share) => {
    const start = cumulative;
    cumulative += share * 360;
    return { start, end: cumulative };
  });

  const entries = segments.map((segment, index) => measureLegendItem(
    { label: segment.label, value: format(segment.value), secondary: segmentTexts?.[index] },
    { size: "sm", maxWidth: LEGEND.labelWidth * scale, wordCap: LEGEND.labelWordCap * scale, measureText, style },
  ));
  const columns = legendColumns(entries);
  const shareCaption = (columnsWidth) => wrapEyebrow(localize("Rounded share of the total"), { maxWidth: Math.max(columnsWidth, LEGEND.labelWidth * scale), measureText });
  const legendCaption = segmentTexts ? shareCaption(columns.width) : null;
  const rowHeight = evenCeil(Math.max(...entries.map((entry) => entry.height)));
  const legendHeight = (legendCaption ? legendCaption.height + treatment.gap : 0) + entries.length * rowHeight + (entries.length - 1) * LEGEND.rowGap;
  const legendWidth = Math.max(columns.width, legendCaption?.width ?? 0);

  // The bar is as tall as the ring and holds only the broken-out part; its header names that part above it, ending at the
  // bar's right edge so it clears the share caption over the labels.
  const barHeight = 2 * outer;
  const header = wrapTitleBlock(
    { title: breakdownOf, description: `${format(segments[focusIndex].value)}${segmentTexts ? ` · ${segmentTexts[focusIndex]}` : ""}` },
    { maxWidth: BAR.headerWidth * scale, wordCap: BAR.labelWordCap * scale, style: { ...TITLE_BLOCK_STYLE, title: style.title, description: TYPE_SCALE.small }, measureText },
  );
  const partTotal = segments[focusIndex].value;
  let offset = 0;
  const pieces = breakdown.map((part) => {
    const top = (offset / partTotal) * barHeight;
    offset = sumAmounts([offset, part.value]);
    return { top, bottom: (offset / partTotal) * barHeight };
  });
  const labels = breakdown.map((part, index) => measureLegendItem(
    { label: part.label, value: format(part.value), secondary: partTexts?.[index] },
    { size: "sm", maxWidth: BAR.labelWidth * scale, wordCap: BAR.labelWordCap * scale, measureText, style },
  ));
  const labelColumns = legendColumns(labels);
  const labelHeights = labels.map((label) => label.height);
  const labelTops = spreadLabels(pieces.map((piece, index) => ({ center: (piece.top + piece.bottom) / 2, height: labelHeights[index] })), { gap: BAR.labelSpacing, top: 0, bottom: barHeight });
  const labelCaption = partTexts ? shareCaption(labelColumns.width) : null;
  const labelWidth = Math.max(labelColumns.width, labelCaption?.width ?? 0);
  if (labelTops[0] < -treatment.gap) throw new TextFitError("The breakdown labels do not fit beside the bar; shorten the sub-part labels or give fewer sub-parts");

  // Vertical extent around the ring's center at 0: the ring, the legend, the bar's header and its labels.
  const barTop = -outer;
  const headerTop = barTop - treatment.gap - Math.max(header.height, labelCaption?.height ?? 0);
  const labelsTop = barTop + Math.min(0, labelTops[0]);
  const labelsBottom = barTop + Math.max(barHeight, labelTops.at(-1) + labelHeights.at(-1));
  const minY = Math.min(-outer, -legendHeight / 2, headerTop, labelsTop);
  const maxY = Math.max(outer, legendHeight / 2, labelsBottom);
  const cy = treatment.padding - minY;
  const cx = treatment.padding + legendWidth + 2 * treatment.gap + outer;
  const sliceX = cx + RING.explode;
  const barX = sliceX + outer + BAR.run;
  const leadered = labelTops.some((labelTop, index) => {
    const middle = labelTop + labelHeights[index] / 2;
    return middle < pieces[index].top || middle > pieces[index].bottom;
  });
  const labelX = barX + BAR.width + (leadered ? BAR.leaderGap : BAR.labelGap);
  const width = evenCeil(labelX + labelWidth + treatment.padding);

  return {
    width, height: evenCeil(maxY - minY + 2 * treatment.padding), treatment, focusIndex, arcs, center, entries, columns, legendCaption, rowHeight, labelColumns, labelCaption,
    legend: { x: treatment.padding, top: cy - legendHeight / 2 },
    ring: { cx, cy, inner, outer, sliceX },
    bar: { x: barX, top: cy + barTop, height: barHeight, pieces, header, headerTop: cy + headerTop },
    // A label whose middle stays within its own piece reads as beside it; one pushed past the piece gets a leader.
    labels: labels.map((label, index) => {
      const middle = labelTops[index] + labelHeights[index] / 2;
      const { top, bottom } = pieces[index];
      return { label, x: labelX, top: cy + barTop + labelTops[index], leader: middle < top || middle > bottom ? { from: cy + barTop + (top + bottom) / 2, to: cy + barTop + middle } : null };
    }),
    links: [arcs[focusIndex].start, arcs[focusIndex].end].map((angle, index) => {
      const [x, y] = pointOnCircle({ cx: sliceX, cy, radius: outer, angle });
      return { x1: x, y1: y, x2: barX, y2: roundCoordinate(cy + barTop + (index ? barHeight : 0)) };
    }),
  };
}

export function BarOfPieBody({ layout, options }) {
  const theme = useTheme();
  const { width, height, ring, arcs, focusIndex, entries, columns, legendCaption, rowHeight, labelColumns, labelCaption, legend, center, bar, labels, links, treatment } = layout;
  const palette = options.colors === "palette";
  const accent = options.accent ?? theme.colors.accent;
  // The broken-out slice carries the full accent and the others step paler, so the eye goes to the part being opened.
  const quiet = rampColors(accent, Math.max(2, arcs.length - 1), { faintest: RING.rampFaintest, deepest: RING.rampDeepest, theme }).reverse();
  const colors = palette
    ? itemColors(arcs.length, { ...options, palette: options.palette || theme.colors.palette })
    : arcs.map((_, index) => (index === focusIndex ? accent : quiet[index < focusIndex ? index : index - 1]));
  const focusColor = colors[focusIndex];
  const pieceColors = rampColors(focusColor, Math.max(2, bar.pieces.length), { faintest: BAR.rampFaintest, theme }).reverse();
  const rowsTop = legend.top + (legendCaption ? legendCaption.height + treatment.gap : 0);
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={theme.colors.soft} border={false} finish="flat" />
    {links.map((link, index) => <Connector key={index} {...link} />)}
    {arcs.map((arc, index) => <path key={index} d={sectorPath({ cx: index === focusIndex ? ring.sliceX : ring.cx, cy: ring.cy, inner: ring.inner, outer: ring.outer, start: arc.start, end: arc.end })} fill={colors[index]} stroke={theme.colors.soft} strokeWidth={RING.separator} strokeLinejoin="round" />)}
    {center && <TitleBlock titleBlock={center} x={ring.cx} y={ring.cy - center.height / 2} anchor="middle" />}
    {legendCaption && <TextLines textLines={legendCaption} x={legend.x} y={legend.top} textColor={theme.colors.muted} />}
    {entries.map((entry, index) => <LegendItem key={index} legendItem={entry} x={legend.x} y={rowsTop + index * (rowHeight + LEGEND.rowGap) + (rowHeight - entry.height) / 2} color={colors[index]} columns={columns} />)}
    <TitleBlock titleBlock={bar.header} x={bar.x + BAR.width} y={bar.headerTop} anchor="end" />
    {bar.pieces.map((piece, index) => <rect key={index} x={bar.x} y={roundCoordinate(bar.top + piece.top)} width={BAR.width} height={roundCoordinate(piece.bottom - piece.top)} fill={pieceColors[index]} stroke={theme.colors.soft} strokeWidth={RING.separator} />)}
    {labelCaption && <TextLines textLines={labelCaption} x={labels[0].x} y={bar.headerTop} textColor={theme.colors.muted} />}
    {labels.map(({ label, x, top, leader }, index) => <g key={index}>
      {leader && <Connector x1={bar.x + BAR.width + 2} y1={roundCoordinate(leader.from)} x2={x - 4} y2={roundCoordinate(leader.to)} />}
      <LegendItem legendItem={label} x={x} y={top} color={pieceColors[index]} columns={labelColumns} />
    </g>)}
  </g>;
}
