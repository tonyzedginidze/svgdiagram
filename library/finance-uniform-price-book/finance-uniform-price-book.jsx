import React from "react";
import {
  englishLabels,
  Connector, TextLines, TYPE_SCALE, amountFormatter, evenCeil, measureLines, mixHex, styleText,
  readableInk, useTheme, valuePosition,
} from "svgdiagram-ai/kit";

export function layoutUniformPriceBook({ unit, quantity, bids: original }, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([text], { measureText, style });
  const format = amountFormatter(original.map(({ price }) => price), undefined, localize.language);
  let cumulative = 0;
  const bids = [...original].sort((a, b) => b.price - a.price).map((bid) => {
    const start = cumulative;
    const fill = Math.max(0, Math.min(bid.quantity, quantity - start));
    cumulative += bid.quantity;
    return {
      ...bid, start, end: cumulative, fill,
      name: line(bid.label), limit: line(format(bid.price), TYPE_SCALE.small),
      allocation: line(format(fill) + " / " + format(bid.quantity), TYPE_SCALE.small),
    };
  });
  const clearing = bids.find(({ end }) => end >= quantity).price;
  const range = [bids.at(-1).price, bids[0].price].map((price) => line(format(price)));
  const pricing = line(localize("Clears at {0} {1}", [format(clearing), unit]), styleText(options).title);
  const book = line(localize("Bid book"));
  const limitHeading = line(localize("Limit price"), TYPE_SCALE.small), filled = line(localize("Filled / bid"), TYPE_SCALE.small);
  const left = Math.max(42, ...range.map(({ width }) => width + 12));
  const right = left + 277, register = right + 31;
  const nameWidth = Math.max(book.width, ...bids.map(({ name }) => name.width));
  const limitWidth = Math.max(limitHeading.width, ...bids.map(({ limit }) => limit.width));
  const limitX = register + nameWidth + 19 + limitWidth;
  const width = evenCeil(Math.max(limitX + 24 + Math.max(filled.width, ...bids.map(({ allocation }) => allocation.width)), register + pricing.width + 7));
  const headerY = Math.max(29, pricing.height + 6), rowsY = headerY + 28;
  return {
    bids, clearing, offered: quantity, cumulative, width, height: evenCeil(Math.max(242, rowsY + 10 + bids.length * 24)),
    left, right, register, limitX, headerY, rowsY, range, pricing, limitHeading, filled,
    supply: line(localize("{0} offered", [format(quantity)]), TYPE_SCALE.small), quantity: line(localize("Cumulative units bid"), TYPE_SCALE.small),
    book, price: line(localize("{0} per unit", [unit])),
  };
}

export function UniformPriceBookBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const background = theme.grounds[0].background;
  const filledArea = mixHex(colors.accent, colors.surface, 0.76);
  const plotInk = [background, colors.soft, filledArea].reduce(
    (ink, fill) => readableInk(ink, colors.contrast, fill, 3.2), colors.accent,
  );
  const clearingInk = readableInk(plotInk, background, colors.strong, 3);
  const allocationInk = readableInk(colors.accent, colors.contrast, background);
  const { bids, clearing, offered, cumulative, width, height, left, right, register, limitX, headerY, rowsY, range } = layout;
  const top = 47, bottom = height - 57;
  const x = (amount) => left + valuePosition(amount, 0, cumulative) * (right - left);
  const lo = bids.at(-1).price, hi = bids[0].price;
  const y = (amount) => bottom - valuePosition(amount, lo, hi) * (bottom - top - 12) - 6;
  const stair = bids.map(({ price, end }, i) => (i ? "V" + y(price) : "M" + left + " " + y(price)) + "H" + x(end)).join("");
  const supplyX = Math.max(left + layout.supply.width / 2, Math.min(right - layout.supply.width / 2, x(offered)));
  return <g>
    <TextLines x={left} y={0} textLines={layout.price} />
    <path d={stair + `V${bottom}H${left}Z`} fill={colors.soft} />
    {bids.filter(({ fill }) => fill > 0).map(({ label, price, start, fill }) =>
      <rect key={label} x={x(start)} y={y(price)} width={x(start + fill) - x(start)} height={bottom - y(price)} fill={filledArea} />)}
    <path d={stair} fill="none" stroke={colors.strong} strokeWidth={2.4} />
    <path d={`M${left} ${y(clearing)}H${x(offered)}V${bottom}`} fill="none" stroke={clearingInk} strokeDasharray="3 3" />
    <circle cx={x(offered)} cy={y(clearing)} r={4.8} fill={clearingInk} stroke={colors.surface} strokeWidth={1.4} />
    <TextLines x={left - 5} y={y(lo) - range[0].height / 2} textLines={range[0]} anchor="end" />
    <TextLines x={left - 5} y={y(hi) - range[1].height / 2} textLines={range[1]} anchor="end" />
    <Connector x1={left} y1={bottom} x2={right} y2={bottom} color={colors.edge} lineWidth={1} />
    <TextLines x={supplyX} y={bottom + 7} textLines={layout.supply} anchor="middle" />
    <TextLines x={(left + right) / 2} y={bottom + 31} textLines={layout.quantity} anchor="middle" />
    <Connector x1={register - 15} x2={register - 15} y1={2} y2={height - 5} lineWidth={1} />
    <TextLines x={register} y={0} textLines={layout.pricing} />
    <TextLines x={register} y={headerY} textLines={layout.book} />
    <TextLines x={limitX} y={headerY} textLines={layout.limitHeading} anchor="end" />
    <TextLines x={width - 2} y={headerY} textLines={layout.filled} anchor="end" />
    {bids.map(({ label, name, limit, allocation, fill }, i) => {
      const rowY = rowsY + i * 24;
      return <g key={label}>
        <Connector x1={register} x2={width - 1} y1={rowY + 18} y2={rowY + 18} lineWidth={1} />
        <TextLines x={register} y={rowY} textLines={name} />
        <TextLines x={limitX} y={rowY} textLines={limit} anchor="end" />
        <TextLines x={width - 2} y={rowY} textLines={allocation} anchor="end" textColor={fill ? allocationInk : colors.muted} />
      </g>;
    })}
  </g>;
}
