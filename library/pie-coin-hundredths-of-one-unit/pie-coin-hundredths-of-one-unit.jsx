import React from "react";
import {
  englishLabels,
  TextLines, TitleBlock, TYPE_SCALE, amountFormatter, arcPath, evenCeil, measureLines, mixHex, pieCallouts, pieSlices,
  pointOnCircle, rampColors, readableInk, roundCoordinate, sectorPath, styleText, textOn, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The coin from its edge inward: the outer radius, the reeded edge and its ridges, the raised rim, the field the slices
// divide, the hub that carries the face value, and how far its underside shows below and right of it.
const COIN = Object.freeze({ radius: 124, edge: 6, ridges: 120, rim: 8, hub: 31, drop: [3, 5], seam: 1.6, numeral: 0.63, numeralPad: 5 });
const CALLOUT = Object.freeze({ reach: 22, gap: 12, between: 10, maxWidth: 150, cap: 350, dot: 2.5, inkGutter: 8 });

export function layoutCoinPie({ segments, center, unit }, measureText, options = {}, localize = englishLabels) {
  const values = segments.map(({ value }) => value), format = amountFormatter(values, { suffix: unit }, localize.language);
  const slices = pieSlices(values);
  const blocks = segments.map(({ label, value }) => wrapTitleBlock({ title: label, description: format(value) },
    { measureText, style: styleText(options), maxWidth: CALLOUT.maxWidth, wordCap: CALLOUT.cap }));
  const numbers = amountFormatter(values, undefined, localize.language);
  const field = COIN.radius - COIN.edge - COIN.rim;
  const face = measureLines([center], { measureText, style: styleText(options).title });
  const hubRadius = Math.max(COIN.hub, Math.ceil(face.width / 2 + COIN.numeralPad / 2));
  const stackHeight = (side) => blocks.filter((_, index) => ((slices[index].middle % 360) < 180 ? 1 : -1) === side)
    .reduce((sum, block) => sum + block.height + CALLOUT.between, -CALLOUT.between);
  const height = evenCeil(Math.max(COIN.radius * 2 + COIN.drop[1] + 4, stackHeight(-1), stackHeight(1)) + 2);
  const leftWidth = Math.max(0, ...blocks.filter((_, index) => (slices[index].middle % 360) >= 180).map(({ width }) => width));
  const rightWidth = Math.max(0, ...blocks.filter((_, index) => (slices[index].middle % 360) < 180).map(({ width }) => width));
  const margin = (width) => (width ? width + CALLOUT.reach + CALLOUT.gap + CALLOUT.inkGutter : 2);
  const cx = roundCoordinate(margin(leftWidth) + COIN.radius), cy = roundCoordinate(height / 2 - COIN.drop[1] / 2);
  const callouts = pieCallouts(slices, blocks, { cx, cy, radius: COIN.radius + 2, reach: CALLOUT.reach, gap: CALLOUT.between, top: 0, bottom: height });
  return {
    cx, cy, field, face, hubRadius, slices: slices.map((slice, index) => {
      const numeral = measureLines([numbers(values[index])], { measureText, style: styleText(options).title });
      const middle = hubRadius + (field - hubRadius) * COIN.numeral;
      const room = 2 * middle * Math.sin(Math.min(90, (slice.end - slice.start) / 2) * Math.PI / 180) - COIN.numeralPad * 2;
      return { ...slice, numeral: numeral.width <= room ? numeral : null, at: pointOnCircle({ cx, cy, radius: middle, angle: slice.middle }) };
    }),
    callouts: callouts.map((callout, index) => ({ ...callout, block: blocks[index], x: roundCoordinate(cx + callout.side * (COIN.radius + 2 + CALLOUT.reach + CALLOUT.gap)) })),
    ridges: Array.from({ length: COIN.ridges }, (_, index) => {
      const angle = (index * 360) / COIN.ridges;
      return [pointOnCircle({ cx, cy, radius: COIN.radius - COIN.edge + 1, angle }), pointOnCircle({ cx, cy, radius: COIN.radius - 1, angle })];
    }),
    width: evenCeil(cx + COIN.radius + Math.max(COIN.drop[0] + 2, margin(rightWidth))), height, accent: options.accent,
  };
}

export function CoinPieBody({ layout }) {
  const theme = useTheme(), { colors } = theme, ground = theme.grounds[0].background;
  const accent = layout.accent ?? colors.accent, { cx, cy, field, slices } = layout;
  const edge = mixHex(accent, colors.contrast, 0.18), underside = mixHex(accent, colors.contrast, 0.38), ridge = mixHex(accent, colors.surface, 0.45);
  const rim = mixHex(accent, colors.surface, 0.3), hub = mixHex(accent, colors.surface, 0.82);
  const fills = slices.length > 1 ? rampColors(accent, slices.length, { faintest: 0.74, deepest: 0.06, theme }).reverse() : [accent];
  const leader = readableInk(colors.muted, colors.contrast, ground, 3);
  const rimMiddle = COIN.radius - COIN.edge - COIN.rim / 2;
  return <g>
    <circle cx={cx + COIN.drop[0]} cy={cy + COIN.drop[1]} r={COIN.radius} fill={underside} />
    <circle cx={cx} cy={cy} r={COIN.radius} fill={edge} />
    {layout.ridges.map(([[x1, y1], [x2, y2]], index) => <path key={index} d={`M${x1} ${y1}L${x2} ${y2}`} stroke={ridge} strokeWidth={1.2} />)}
    <circle cx={cx} cy={cy} r={COIN.radius - COIN.edge} fill={rim} stroke={edge} strokeWidth={1} />
    {slices.map((slice, index) => (
      <path key={index} d={sectorPath({ cx, cy, inner: 0, outer: field, start: slice.start, end: slice.end })} fill={fills[index]} stroke={rim} strokeWidth={COIN.seam} strokeLinejoin="round" />
    ))}
    <circle cx={cx} cy={cy} r={field} fill="none" stroke={edge} strokeWidth={1} strokeOpacity={0.7} />
    <path d={arcPath({ cx, cy, radius: rimMiddle, start: 262, end: 372 })} fill="none" stroke={colors.surface} strokeOpacity={0.6} strokeWidth={COIN.rim - 4} strokeLinecap="round" />
    <path d={arcPath({ cx, cy, radius: rimMiddle, start: 92, end: 196 })} fill="none" stroke={colors.contrast} strokeOpacity={0.14} strokeWidth={COIN.rim - 4} strokeLinecap="round" />
    <circle cx={cx + 1} cy={cy + 1.5} r={layout.hubRadius} fill={edge} fillOpacity={0.55} />
    <circle cx={cx} cy={cy} r={layout.hubRadius} fill={hub} stroke={rim} strokeWidth={2.5} />
    <path d={arcPath({ cx, cy, radius: layout.hubRadius - 4, start: 275, end: 365 })} fill="none" stroke={colors.surface} strokeOpacity={0.9} strokeWidth={2} strokeLinecap="round" />
    <TextLines textLines={layout.face} x={cx} y={cy - layout.face.height / 2} anchor="middle" textColor={readableInk(accent, colors.contrast, hub)} />
    {slices.map((slice, index) => slice.numeral && (
      <TextLines key={index} textLines={slice.numeral} x={slice.at[0]} y={slice.at[1] - slice.numeral.height / 2} anchor="middle" textColor={textOn(fills[index])} />
    ))}
    {layout.callouts.map((callout, index) => <g key={index}>
      <path d={`M${callout.anchor.join(" ")}L${callout.bend.join(" ")}H${callout.x - callout.side * 5}`} fill="none" stroke={leader} strokeWidth={1} strokeLinejoin="round" />
      <circle cx={callout.anchor[0]} cy={callout.anchor[1]} r={CALLOUT.dot} fill={leader} />
      <TitleBlock titleBlock={callout.block} x={callout.x} y={callout.y} anchor={callout.side < 0 ? "end" : "start"} />
    </g>)}
  </g>;
}
