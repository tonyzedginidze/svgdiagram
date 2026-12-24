import React from "react";
import {
  englishLabels,
  LegendItem, Surface, TITLE_BLOCK_STYLE, TextLines, TitleBlock, TextFitError, amountFormatter, evenCeil, itemColors, legendColumns, measureLegendItem, rampColors,
  sharesOf, shareTexts, sectorPath, sumAmounts, styleGeometry, styleText, useTheme, wrapEyebrow, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The ring's thickness and the hole around an empty center. A total in the hole widens it up to maxInner, past which the
// total is too wide to draw. Legend labels wrap to labelWidth, widening for one whole long word.
const DONUT = Object.freeze({ thickness: 36, emptyInner: 56, maxInner: 120, centerWidth: 150, centerWordCap: 190, separator: 2, rampFaintest: 0.5 });
const LEGEND = Object.freeze({ labelWidth: 180, labelWordCap: 280, rowGap: 10 });
export function layoutDonut({ segments, prefix, suffix, totalLabel }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options), scale = treatment.textScale;
  const values = segments.map((segment) => segment.value);
  const total = sumAmounts(values);
  const shares = sharesOf(values);
  const valuesAreShares = suffix === "%";
  const format = amountFormatter([...values, total], { prefix, suffix }, localize.language);
  const texts = valuesAreShares ? null : shareTexts(values, localize.language);
  const center = totalLabel === undefined ? null : wrapTitleBlock(
    { title: format(total), description: totalLabel },
    { maxWidth: DONUT.centerWidth, wordCap: DONUT.centerWordCap, style: { ...TITLE_BLOCK_STYLE, title: style.title, description: style.description }, measureText },
  );
  const inner = center ? evenCeil(Math.hypot(center.width, center.height) / 2 + treatment.padding / 2) : DONUT.emptyInner;
  if (inner > DONUT.maxInner) throw new TextFitError(`The total and its label must fit inside a ${DONUT.maxInner}px hole; shorten totalLabel or give the amounts in a larger unit`);
  const outer = inner + DONUT.thickness;
  const entries = segments.map((segment, index) => measureLegendItem(
    { label: segment.label, value: format(segment.value), secondary: texts?.[index] },
    { size: "sm", maxWidth: LEGEND.labelWidth * scale, measureText, style },
  ));
  const columns = legendColumns(entries);
  const caption = texts ? wrapEyebrow(localize("Rounded share of the total"), { maxWidth: Math.max(columns.width, LEGEND.labelWidth * scale), measureText }) : null;
  const rowHeight = evenCeil(Math.max(...entries.map((entry) => entry.height)));
  const legendHeight = (caption ? caption.height + treatment.gap : 0) + entries.length * rowHeight + (entries.length - 1) * LEGEND.rowGap;
  const legendWidth = Math.max(columns.width, caption?.width ?? 0);
  const contentHeight = Math.max(2 * outer, legendHeight);
  const legendX = treatment.padding + 2 * outer + 2 * treatment.gap;
  const legendTop = treatment.padding + (contentHeight - legendHeight) / 2;
  let cumulative = 0;
  const arcs = shares.map((share) => {
    const start = cumulative * 360;
    cumulative += share;
    return { start, end: cumulative * 360 };
  });
  return {
    width: evenCeil(legendX + legendWidth + treatment.padding), height: evenCeil(contentHeight + 2 * treatment.padding),
    center, columns, caption, entries, arcs, rowHeight, legendX, legendTop,
    ring: { cx: treatment.padding + outer, cy: treatment.padding + contentHeight / 2, inner, outer },
    treatment,
  };
}

export function DonutBody({ layout, options }) {
  const theme = useTheme();
  const { width, height, ring, arcs, entries, columns, caption, rowHeight, legendX, legendTop, center, treatment } = layout;
  const colors = options.colors === "palette"
    ? itemColors(arcs.length, { ...options, palette: options.palette || theme.colors.palette })
    : rampColors(options.accent, arcs.length, { faintest: DONUT.rampFaintest, theme }).reverse();
  const rowsTop = legendTop + (caption ? caption.height + treatment.gap : 0);
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={theme.colors.soft} border={false} finish="flat" />
    {arcs.map((arc, index) => arc.end > arc.start && <path key={index} d={sectorPath({ cx: ring.cx, cy: ring.cy, inner: ring.inner, outer: ring.outer, start: arc.start, end: arc.end })} fill={colors[index]} stroke={theme.colors.soft} strokeWidth={DONUT.separator} strokeLinejoin="round" />)}
    {center && <TitleBlock titleBlock={center} x={ring.cx} y={ring.cy - center.height / 2} anchor="middle" />}
    {caption && <TextLines textLines={caption} x={legendX} y={legendTop} textColor={theme.colors.muted} />}
    {entries.map((entry, index) => <LegendItem key={index} legendItem={entry} x={legendX} y={rowsTop + index * (rowHeight + LEGEND.rowGap) + (rowHeight - entry.height) / 2} color={colors[index]} columns={columns} />)}
  </g>;
}
