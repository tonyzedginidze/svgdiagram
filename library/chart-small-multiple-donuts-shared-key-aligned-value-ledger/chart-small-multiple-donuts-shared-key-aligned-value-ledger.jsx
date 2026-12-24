import React from "react";
import {
  englishLabels,
  Divider, LegendItem, Surface, TITLE_BLOCK_STYLE, TYPE_SCALE, TextFitError, TextLines, accentTint, amountFormatter, evenCeil, itemColors, legendColumns,
  measureLegendItem, measureLines, mixHex, rampColors, roundCoordinate, sectorPath, sharesOf, shareTexts, styleGeometry, styleText, sumAmounts,
  useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Every donut shares one size: the hole fits the widest centre text and the ring is thickness wide.
// Slices are parted by a separator in the panel colour.
const DONUT = Object.freeze({ minInner: 34, thickness: 15, separator: 2, centerInset: 6 });
// Without a focus the parts run from the full accent to RAMP.faintest of the way toward the card surface. With one, the
// focus part keeps the full accent and the others step from RAMP.restDeepest to RAMP.restFaintest, so it stands out in
// every donut.
const RAMP = Object.freeze({ faintest: 0.72, restDeepest: 0.48, restFaintest: 0.84 });
// Group names and centre labels wrap at their preferred widths; long centre words widen the measured hole.
const TEXT = Object.freeze({ nameWidth: 120, nameWordCap: 180, centerWidth: 84, keyWidth: 150, keyWordCap: 220, captionWidth: 150 });
// Ledger rows are rowGap apart; columns are columnGap apart, and the key sits keyGap left of the first donut.
// The focus part's ledger row sits on an accent-tinted band reaching bandInset past the row on every side.
const LEDGER = Object.freeze({ rowGap: 6, columnGap: 28, keyGap: 32, bandInset: 4 });
const KEY_STYLE = Object.freeze({ ...TITLE_BLOCK_STYLE, title: TYPE_SCALE.bodyStrong });

function centerCaption({ focus, percentages }, localize) {
  const rounded = percentages ? "" : localize(", rounded");
  return focus === undefined ? localize("Centre: each group's largest share{0}", [rounded]) : localize("Centre: share of {0} in each group{1}", [focus, rounded]);
}

export function layoutSmallMultipleDonuts({ segments, groups, focus, prefix, suffix, totalLabel }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options), scale = treatment.textScale;
  const { padding, gap } = treatment;
  const percentages = suffix === "%";
  const totals = groups.map((group) => sumAmounts(group.values));
  const format = amountFormatter([...groups.flatMap((group) => group.values), ...(totalLabel === undefined ? [] : totals)], { prefix, suffix }, localize.language);
  const focusIndex = focus === undefined ? null : segments.findIndex((segment) => segment.label === focus);

  const donuts = groups.map((group) => {
    const shares = sharesOf(group.values);
    const texts = percentages ? group.values.map(format) : shareTexts(group.values, localize.language);
    const shown = focusIndex ?? group.values.indexOf(Math.max(...group.values));
    const share = measureLines([texts[shown]], { style: style.title, measureText });
    const label = focusIndex === null ? wrapLines(segments[shown].label, { style: TYPE_SCALE.small, maxWidth: TEXT.centerWidth * scale, wordCap: Infinity, measureText }) : null;
    let cumulative = 0;
    const arcs = shares.map((part) => {
      const start = cumulative * 360;
      cumulative += part;
      return { start, end: cumulative * 360 };
    });
    const name = wrapLines(group.name, { style: TYPE_SCALE.bodyStrong, maxWidth: TEXT.nameWidth * scale, wordCap: TEXT.nameWordCap * scale, measureText });
    const values = group.values.map((amount, part) => measureLines([format(amount)], { style: part === focusIndex ? TYPE_SCALE.bodyStrong : TYPE_SCALE.body, measureText }));
    const total = totalLabel === undefined ? null : measureLines([format(sumAmounts(group.values))], { style: TYPE_SCALE.bodyStrong, measureText });
    return { arcs, share, label, name, values, total };
  });

  const centerReach = Math.max(...donuts.map(({ share, label }) => Math.hypot(Math.max(share.width, label?.width ?? 0) / 2, (share.height + (label?.height ?? 0)) / 2)));
  const inner = evenCeil(Math.max(DONUT.minInner, centerReach + DONUT.centerInset));
  const outer = inner + DONUT.thickness;

  const entries = segments.map((segment) => measureLegendItem({ label: segment.label }, { size: "sm", maxWidth: TEXT.keyWidth * scale, wordCap: TEXT.keyWordCap * scale, measureText, style: KEY_STYLE }));
  const columns = legendColumns(entries);
  const totalKey = totalLabel === undefined ? null : wrapLines(totalLabel, { style: TYPE_SCALE.bodyStrong, maxWidth: TEXT.keyWidth * scale, wordCap: TEXT.keyWordCap * scale, measureText });
  const keyIndent = entries[0].swatch.width + entries[0].swatch.gap;
  const captionWidth = Math.max(columns.width, TEXT.captionWidth * scale);
  const caption = wrapLines(centerCaption({ focus, percentages }, localize), { style: TYPE_SCALE.small, maxWidth: captionWidth, measureText });
  const keyWidth = Math.ceil(Math.max(columns.width, caption.width, totalKey ? keyIndent + totalKey.width : 0));

  const columnWidth = evenCeil(Math.max(2 * outer, ...donuts.flatMap(({ name, values, total }) => [name.width, ...values.map((value) => value.width), total?.width ?? 0])));
  const rowHeights = entries.map((entry, row) => evenCeil(Math.max(entry.height, ...donuts.map(({ values }) => values[row].height))));
  const nameHeight = Math.max(...donuts.map(({ name }) => name.height));
  const columnLeft = (index) => padding + keyWidth + LEDGER.keyGap + index * (columnWidth + LEDGER.columnGap);
  const right = columnLeft(groups.length - 1) + columnWidth;

  const ringTop = padding;
  const nameTop = ringTop + 2 * outer + gap;
  const ruleY = nameTop + nameHeight + gap;
  const rowsTop = ruleY + gap;
  const rowTops = rowHeights.map((_, row) => rowsTop + rowHeights.slice(0, row).reduce((sum, height) => sum + height + LEDGER.rowGap, 0));
  const rowTop = (row) => rowTops[row];
  const rowsBottom = rowTops.at(-1) + rowHeights.at(-1);
  const totalRuleY = totalLabel === undefined ? null : rowsBottom + gap;
  const totalHeight = totalLabel === undefined ? 0 : Math.max(totalKey.height, ...donuts.map(({ total }) => total.height));
  const totalTop = totalRuleY === null ? null : totalRuleY + gap;
  const bottom = totalTop === null ? rowsBottom : totalTop + totalHeight;

  if (caption.height > 2 * outer) throw new TextFitError("The centre explanation must fit beside the donuts; shorten the focus segment label");
  return {
    width: evenCeil(right + padding),
    height: evenCeil(bottom + padding),
    outer, inner, columnWidth, rowHeights, nameHeight, keyIndent,
    donuts: donuts.map((donut, index) => ({ ...donut, x: columnLeft(index), cx: roundCoordinate(columnLeft(index) + columnWidth / 2), cy: ringTop + outer })),
    entries, columns, caption, totalKey,
    keyX: padding, captionY: ringTop + outer - caption.height / 2, nameTop, ruleY, rowTop, totalRuleY, totalTop, totalHeight,
    ruleLength: right - padding,
    count: segments.length, focusIndex,
  };
}

function partColors({ count, focusIndex, accent, options, theme }) {
  if (options.colors === "palette") return itemColors(count, { ...options, accent, palette: options.palette || theme.colors.palette });
  if (focusIndex === null) return rampColors(accent, count, { faintest: RAMP.faintest, theme }).reverse();
  const rest = count > 2 ? rampColors(accent, count - 1, { deepest: RAMP.restDeepest, faintest: RAMP.restFaintest, theme }).reverse() : [mixHex(accent, theme.colors.surface, RAMP.restDeepest)];
  return Array.from({ length: count }, (_, part) => (part === focusIndex ? accent : rest[part < focusIndex ? part : part - 1]));
}

export function SmallMultipleDonutsBody({ layout, options }) {
  const theme = useTheme();
  const { width, height, outer, inner, donuts, entries, columns, caption, totalKey, rowHeights, nameTop, ruleY, rowTop, totalRuleY, totalTop, totalHeight, keyX, captionY, keyIndent, ruleLength, count, focusIndex } = layout;
  const accent = options.accent ?? theme.colors.accent;
  const colors = partColors({ count, focusIndex, accent, options, theme });
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={theme.colors.soft} border={false} finish="flat" />
    {focusIndex !== null && <Surface x={keyX - LEDGER.bandInset} y={rowTop(focusIndex) - LEDGER.bandInset} width={ruleLength + 2 * LEDGER.bandInset} height={rowHeights[focusIndex] + 2 * LEDGER.bandInset} fill={accentTint(accent, theme)} border={false} finish="flat" />}
    <TextLines textLines={caption} x={keyX} y={captionY} textColor={theme.colors.muted} />
    {donuts.map((donut, index) => {
      const centerHeight = donut.share.height + (donut.label?.height ?? 0);
      const centerTop = donut.cy - centerHeight / 2;
      return <g key={index}>
        {donut.arcs.map((arc, part) => arc.end > arc.start && <path key={part} d={sectorPath({ cx: donut.cx, cy: donut.cy, inner, outer, start: arc.start, end: arc.end })} fill={colors[part]} stroke={theme.colors.soft} strokeWidth={DONUT.separator} strokeLinejoin="round" />)}
        <TextLines textLines={donut.share} x={donut.cx} y={centerTop} anchor="middle" textColor={theme.colors.strong} />
        {donut.label && <TextLines textLines={donut.label} x={donut.cx} y={centerTop + donut.share.height} anchor="middle" textColor={theme.colors.muted} />}
        <TextLines textLines={donut.name} x={donut.cx} y={nameTop} anchor="middle" textColor={theme.colors.strong} />
        {donut.values.map((value, row) => <TextLines key={row} textLines={value} x={donut.cx} y={rowTop(row) + (rowHeights[row] - value.height) / 2} anchor="middle" />)}
        {donut.total && <TextLines textLines={donut.total} x={donut.cx} y={totalTop + (totalHeight - donut.total.height) / 2} anchor="middle" textColor={theme.colors.strong} />}
      </g>;
    })}
    <Divider x={keyX} y={ruleY} length={ruleLength} />
    {entries.map((entry, row) => <LegendItem key={row} legendItem={entry} x={keyX} y={rowTop(row) + (rowHeights[row] - entry.height) / 2} color={colors[row]} columns={columns} />)}
    {totalKey && <>
      <Divider x={keyX} y={totalRuleY} length={ruleLength} />
      <TextLines textLines={totalKey} x={keyX + keyIndent} y={totalTop + (totalHeight - totalKey.height) / 2} textColor={theme.colors.strong} />
    </>}
  </g>;
}
