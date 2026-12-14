import { decimalIntegerGrid, equalAmountSums, sumAmountProducts, sumAmounts } from "svgdiagram-ai/kit";

export function calculateRevenueChange(before, after) {
  const quantityChange = after.quantity - before.quantity;
  const priceChange = sumAmounts([after.unitPrice, -before.unitPrice]);
  const amounts = {
    original: sumAmountProducts([[before.quantity, before.unitPrice]]),
    quantity: sumAmountProducts([[quantityChange, before.unitPrice]]),
    price: sumAmountProducts([[before.quantity, priceChange]]),
    joint: sumAmountProducts([[quantityChange, priceChange]]),
    total: sumAmountProducts([[after.quantity, after.unitPrice]]),
  };
  if (!(priceChange > 0) || Object.values(amounts).some(value => !Number.isFinite(value) || value <= 0)) throw new TypeError("Every original, added and final amount must remain finite and positive");
  const { values: [p0, p1, delta, original, quantity, price, joint, total] } = decimalIntegerGrid([before.unitPrice, after.unitPrice, priceChange, amounts.original, amounts.quantity, amounts.price, amounts.joint, amounts.total]);
  const q0 = BigInt(before.quantity), q1 = BigInt(after.quantity), dq = BigInt(quantityChange);
  if (delta !== p1 - p0 || original !== p0 * q0 || quantity !== p0 * dq || price !== delta * q0 || joint !== delta * dq || total !== p1 * q1) throw new TypeError("The exact decimal products and price distinction must be representable without rounding");
  if (!equalAmountSums([amounts.original, amounts.quantity, amounts.price, amounts.joint], [amounts.total])) throw new TypeError("The four exact areas must equal the new total without rounding");
  const increase = sumAmounts([amounts.quantity, amounts.price, amounts.joint]);
  if (!Number.isFinite(increase) || !equalAmountSums([increase], [amounts.quantity, amounts.price, amounts.joint])) throw new TypeError("The exact added total must be representable without rounding");
  return { quantityChange, priceChange, amounts, increase };
}
