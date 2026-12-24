import React from "react";
import {
  englishLabels,
  LegendItem, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, arcPath, decimalIntegerGrid, evenCeil, legendColumns, measureLegendItem, measureLines,
  mixHex, pieSlices, pointOnCircle, readableInk, roundCoordinate, scopedId, sectorPath, segmentBoxRange, seriesColors, shareTexts, spreadLabels,
  styleText, sumAmounts, textOn, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Which parts the lens enlarges: every part under `small` of the whole, at least two, adjacent, and together no more
// than `together`, the most the lens can hold at its least magnification.
export const LENS_LIMITS = Object.freeze({ small: 8, together: 18 });
const PIE = Object.freeze({ radius: 104, seam: 1.5, label: 0.64, labelPad: 6, bracket: 7 });
// The lens: its radius, the share of its height the enlarged run fills, the least and most magnification, where the
// enlarged rim stands across it, its frame, and its distance from the pie.
const LENS = Object.freeze({ radius: 132, fill: 0.75, least: 1.6, most: 9, rim: 0.34, frame: 7, gap: 62 });
const CALLOUT = Object.freeze({ gap: 20, between: 8, maxWidth: 150, cap: 350, dot: 4, inkGutter: 8 });
const KEY = Object.freeze({ gap: 18, row: 8, maxWidth: 150, cap: 350 });

// The one adjacent run of small parts among values: [first, last] indices. Throws when the small parts are fewer than
// two, apart from each other, or too much of the whole for the lens.
export function smallRun(values) {
  const { values: amounts } = decimalIntegerGrid(values);
  const total = amounts.reduce((sum, amount) => sum + amount, 0n);
  const cutoff = BigInt(LENS_LIMITS.small) * total;
  const small = amounts.flatMap((amount, index) => amount * 100n < cutoff ? [index] : []);
  if (small.length < 2) throw new TypeError(`At least two segments must each be under ${LENS_LIMITS.small}% of the whole for the lens to enlarge`);
  if (small.at(-1) - small[0] !== small.length - 1) throw new TypeError(`Segments under ${LENS_LIMITS.small}% of the whole must be next to each other so one lens covers them`);
  if (small.reduce((sum, index) => sum + amounts[index], 0n) * 100n > BigInt(LENS_LIMITS.together) * total) {
    throw new TypeError(`Segments under ${LENS_LIMITS.small}% together exceed ${LENS_LIMITS.together}% of the whole, more than the lens can enlarge`);
  }
  return [small[0], small.at(-1)];
}

export function layoutLensPie({ segments, prefix = "", suffix = "" }, measureText, options = {}, localize = englishLabels) {
  const values = segments.map(({ value }) => value), total = sumAmounts(values);
  const format = amountFormatter([...values, total], { prefix, suffix }, localize.language), shares = shareTexts(values, localize.language);
  const [first, last] = smallRun(values);
  // The pie turns so the small run faces the lens on its right, keeping the supplied order.
  const unturned = pieSlices(values);
  const turn = 90 - (unturned[first].start + unturned[last].end) / 2;
  const slices = pieSlices(values, { start: turn });
  const sweep = ((slices[last].end - slices[first].start) * Math.PI) / 180;
  const magnification = Math.round(Math.min(LENS.most, Math.max(LENS.least, (LENS.fill * 2 * LENS.radius) / (PIE.radius * sweep))) * 10) / 10;

  const top = Math.max(0, LENS.radius - PIE.radius) + 6;
  const cx = PIE.radius + PIE.bracket + 6, cy = top + PIE.radius;
  const lensX = cx + PIE.radius + LENS.gap + LENS.radius, lensY = cy;
  const enlarged = roundCoordinate(PIE.radius * magnification);
  const enlargedX = roundCoordinate(lensX + LENS.rim * LENS.radius - enlarged);

  const inLens = segments.map((_, index) => index >= first && index <= last);
  const blocks = segments.map(({ label, value }, index) => (inLens[index]
    ? wrapTitleBlock({ title: label, description: `${format(value)} · ${shares[index]}` }, { measureText, style: styleText(options), maxWidth: CALLOUT.maxWidth, wordCap: CALLOUT.cap })
    : null));
  const run = segments.map((_, index) => index).filter((index) => inLens[index]);
  const anchors = run.map((index) => pointOnCircle({ cx: enlargedX, cy: lensY, radius: enlarged, angle: slices[index].middle }));
  const labelX = lensX + LENS.radius + LENS.frame + CALLOUT.gap;
  const stacked = spreadLabels(run.map((index, position) => ({ center: anchors[position][1], height: blocks[index].height })), { top: 0, gap: CALLOUT.between });
  const callouts = run.map((index, position) => {
    const block = blocks[index], anchor = anchors[position], y = stacked[position];
    const center = roundCoordinate(y + block.height / 2);
    const leader = [[anchor[0] + 5, anchor[1]], [labelX - CALLOUT.gap + 4, center]];
    return { index, block, anchor, y, leader };
  });
  const calloutBottom = Math.max(...callouts.map(({ y, block }) => y + block.height));
  const firstLeaderX = Math.min(...callouts.map(({ leader }) => leader[0][0]));
  const note = measureLines([localize("Magnified {0}x", [magnification])], { measureText, style: TYPE_SCALE.smallStrong });
  const noteY = lensY + LENS.radius + LENS.frame + 8;
  const noteBox = { x: lensX - note.width / 2, y: noteY, width: note.width, height: note.height };
  const noteIntersectsLeader = callouts.some(({ leader }) => segmentBoxRange(...leader, noteBox) !== null);
  const noteX = noteIntersectsLeader ? Math.min(lensX, firstLeaderX - note.width / 2 - KEY.gap / 2) : lensX;

  const large = segments.map((segment, index) => ({ segment, index })).filter(({ index }) => !inLens[index]);
  const items = large.map(({ segment, index }) => measureLegendItem({ label: segment.label, value: format(segment.value), secondary: shares[index] }, { measureText, maxWidth: KEY.maxWidth, wordCap: KEY.cap }));
  const columns = legendColumns(items);
  let rowY = cy + PIE.radius + PIE.bracket + KEY.gap;
  if (columns.width + KEY.gap > lensX - LENS.radius - LENS.frame) rowY = Math.max(rowY, noteY + note.height + KEY.gap);
  if (columns.width + KEY.gap > firstLeaderX) rowY = Math.max(rowY, calloutBottom + KEY.gap);
  const rows = items.map((item, position) => {
    const y = rowY;
    rowY += item.height + KEY.row;
    return { item, y, index: large[position].index };
  });
  return {
    cx, cy, lensX, lensY, enlarged, enlargedX, slices: slices.map((slice, index) => {
      const share = measureLines([shares[index]], { measureText, style: TYPE_SCALE.bodyStrong });
      const room = 2 * PIE.radius * PIE.label * Math.sin(Math.min(90, (slice.end - slice.start) / 2) * Math.PI / 180) - PIE.labelPad * 2;
      return { ...slice, share: !inLens[index] && share.width <= room ? share : null };
    }),
    bracket: { start: slices[first].start, end: slices[last].end }, callouts, labelX, rows, columns, note, noteX, noteY,
    width: evenCeil(Math.max(labelX + Math.max(...callouts.map(({ block }) => block.width)), columns.width) + CALLOUT.inkGutter),
    height: evenCeil(Math.max(rowY - KEY.row, noteY + note.height, calloutBottom) + 2),
  };
}

export function LensPieBody({ layout }) {
  const theme = useTheme(), { colors } = theme, ground = theme.grounds[0].background;
  const { cx, cy, lensX, lensY, enlarged, enlargedX, slices, bracket } = layout;
  const fills = seriesColors(slices.length, { palette: theme.options?.palette || colors.palette, theme });
  const frame = readableInk(mixHex(colors.muted, colors.surface, 0.35), colors.contrast, ground, 2.2), guide = readableInk(colors.muted, colors.contrast, ground, 3);
  const clip = scopedId("lens", [lensX, lensY, LENS.radius]);
  const guides = [[bracket.start, 312], [bracket.end, 228]].map(([angle, lensAngle]) => [
    pointOnCircle({ cx, cy, radius: PIE.radius + PIE.bracket, angle }), pointOnCircle({ cx: lensX, cy: lensY, radius: LENS.radius + LENS.frame / 2, angle: lensAngle }),
  ]);
  return <g>
    <defs><clipPath id={clip}><circle cx={lensX} cy={lensY} r={LENS.radius} /></clipPath></defs>
    {slices.map((slice, index) => (
      <path key={index} d={sectorPath({ cx, cy, inner: 0, outer: PIE.radius, start: slice.start, end: slice.end })} fill={fills[index]} stroke={ground} strokeWidth={PIE.seam} strokeLinejoin="round" />
    ))}
    {slices.map((slice, index) => {
      if (!slice.share) return null;
      const [x, y] = pointOnCircle({ cx, cy, radius: PIE.radius * PIE.label, angle: slice.middle });
      return <TextLines key={index} textLines={slice.share} x={x} y={y - slice.share.height / 2} anchor="middle" textColor={textOn(fills[index])} />;
    })}
    <path d={arcPath({ cx, cy, radius: PIE.radius + PIE.bracket, start: bracket.start, end: bracket.end })} fill="none" stroke={colors.strong} strokeWidth={2} strokeLinecap="round" />
    {guides.map(([[x1, y1], [x2, y2]], index) => <path key={index} d={`M${x1} ${y1}L${x2} ${y2}`} stroke={guide} strokeWidth={1} strokeDasharray="3 4" />)}
    <circle cx={lensX} cy={lensY} r={LENS.radius} fill={colors.surface} />
    <g clipPath={`url(#${clip})`}>
      {slices.map((slice, index) => (
        <path key={index} d={sectorPath({ cx: enlargedX, cy: lensY, inner: Math.max(0, enlarged - LENS.radius * 2.2), outer: enlarged, start: slice.start, end: slice.end })}
          fill={fills[index]} stroke={ground} strokeWidth={PIE.seam} strokeLinejoin="round" />
      ))}
      <path d={arcPath({ cx: enlargedX, cy: lensY, radius: enlarged + PIE.bracket * 1.6, start: bracket.start, end: bracket.end })} fill="none" stroke={colors.strong} strokeWidth={2.4} strokeLinecap="round" />
    </g>
    <circle cx={lensX} cy={lensY} r={LENS.radius + LENS.frame / 2} fill="none" stroke={frame} strokeWidth={LENS.frame} />
    <circle cx={lensX} cy={lensY} r={LENS.radius + 0.5} fill="none" stroke={colors.surface} strokeWidth={1.5} strokeOpacity={0.8} />
    {layout.callouts.map(({ index, block, anchor, y, leader }) => <g key={index}>
      <path d={`M${leader[0].join(" ")}L${leader[1].join(" ")}H${layout.labelX - 7}`} fill="none" stroke={guide} strokeWidth={1} />
      <circle cx={anchor[0] + 3} cy={anchor[1]} r={CALLOUT.dot - 1} fill={colors.surface} stroke={guide} strokeWidth={1.2} />
      <TitleBlock titleBlock={block} x={layout.labelX} y={y} />
    </g>)}
    <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteY} anchor="middle" textColor={colors.strong} />
    {layout.rows.map(({ item, y, index }) => <LegendItem key={index} legendItem={item} x={0} y={y} columns={layout.columns} color={fills[index]} />)}
  </g>;
}
