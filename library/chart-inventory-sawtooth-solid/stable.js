import React from "react";
import {
  englishLabels,
  STABLE_RESPONSE_PROPERTIES,
  presentationInstruction,
  presentationText,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredNumber,
  requiredText,
} from "svgdiagram-ai/kit";
import { InventorySawtoothBody, layoutInventorySawtooth } from "./chart-inventory-sawtooth-solid.jsx";

export const id = "chart-inventory-sawtooth-solid";

const LIMITS = Object.freeze({ periods: [6, 14], orders: [1, 6], label: 8, unit: 12, durationUnit: 8, amount: 10000000 });

const periodSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    label: { type: "string", minLength: 1, maxLength: LIMITS.label },
    demand: { type: "integer", minimum: 0, maximum: LIMITS.amount },
  },
  required: ["label", "demand"],
};

const orderSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    start: { type: "integer", minimum: 0, maximum: LIMITS.periods[1] - 2 },
    end: { type: "integer", minimum: 1, maximum: LIMITS.periods[1] - 1 },
    receiptQuantity: { type: "integer", minimum: 1, maximum: LIMITS.amount },
  },
  required: ["start", "end", "receiptQuantity"],
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit },
    durationUnit: { type: "string", minLength: 1, maxLength: LIMITS.durationUnit },
    openingStock: { type: "integer", minimum: 0, maximum: LIMITS.amount },
    reorderPoint: { type: "integer", minimum: 2, maximum: LIMITS.amount },
    safetyStock: { type: "integer", minimum: 1, maximum: LIMITS.amount },
    periods: { type: "array", minItems: LIMITS.periods[0], maxItems: LIMITS.periods[1], items: periodSchema },
    orders: { type: "array", minItems: LIMITS.orders[0], maxItems: LIMITS.orders[1], items: orderSchema },
  },
  required: ["unit", "durationUnit", "openingStock", "reorderPoint", "safetyStock", "periods", "orders"],
};

export const systemInstruction = `Show the on-hand level of one stock over six to fourteen equal consecutive periods as an extruded sawtooth solid: demand draws it down evenly within each period, supplied order receipts raise it at the start of their period, and demand that finds no stock is unmet and not carried forward. Suitable for warehouse or retail SKUs, spare parts, raw materials, medical supplies, or a cash float refilled by transfers. unit is the stock's unit of up to 12 characters, such as cases. durationUnit is the short unit of one period of up to 8 characters, such as wk, day or month. openingStock is the whole on-hand quantity at the start of the first period. reorderPoint is the whole stock level that triggers an order, and safetyStock the whole reserve level below it (at least 1 and below reorderPoint). periods holds distinct labels of up to 8 characters in time order, each with its whole demand in the unit. orders holds one to six supplied orders in order of placement, each with start, the zero-based index of the period at whose start it was placed, end, the zero-based index of the later period at whose start it was received (a different period for every order, never the first), and receiptQuantity, the whole quantity received. Lead times, stockout spans and unmet demand are derived. Use only supplied numbers; never invent demand, orders, quantities or levels. ${presentationInstruction("that names the stock and the question its history answers")}`;

export const options = {
  accent: { type: "color", label: "Stock solid", optional: true },
};

export function validate(value) {
  requireKnownFields(value, "parameters", responseSchema.properties);
  const unit = requiredText(value.unit, "unit", { max: LIMITS.unit });
  const durationUnit = requiredText(value.durationUnit, "durationUnit", { max: LIMITS.durationUnit });
  const openingStock = requiredNumber(value.openingStock, "openingStock", { min: 0, max: LIMITS.amount, integer: true });
  const reorderPoint = requiredNumber(value.reorderPoint, "reorderPoint", { min: 2, max: LIMITS.amount, integer: true });
  const safetyStock = requiredNumber(value.safetyStock, "safetyStock", { min: 1, max: LIMITS.amount, integer: true });
  if (safetyStock >= reorderPoint) throw new TypeError("safetyStock must be below reorderPoint");
  const periods = requireList(value.periods, "periods", { min: LIMITS.periods[0], max: LIMITS.periods[1], noun: "periods" }).map((period, index) => {
    requireKnownFields(period, `periods[${index}]`, periodSchema.properties);
    return {
      label: requiredText(period.label, `periods[${index}].label`, { max: LIMITS.label }),
      demand: requiredNumber(period.demand, `periods[${index}].demand`, { min: 0, max: LIMITS.amount, integer: true }),
    };
  });
  requireDistinctText(periods.map((period) => period.label), "periods labels");
  const orders = requireList(value.orders, "orders", { min: LIMITS.orders[0], max: LIMITS.orders[1], noun: "orders" }).map((order, index) => {
    requireObject(order, `orders[${index}]`);
    requireKnownFields(order, `orders[${index}]`, orderSchema.properties);
    const start = requiredNumber(order.start, `orders[${index}].start`, { min: 0, max: periods.length - 2, integer: true });
    const end = requiredNumber(order.end, `orders[${index}].end`, { min: start + 1, max: periods.length - 1, integer: true });
    const receiptQuantity = requiredNumber(order.receiptQuantity, `orders[${index}].receiptQuantity`, { min: 1, max: LIMITS.amount, integer: true });
    return { start, end, receiptQuantity };
  });
  orders.slice(1).forEach((order, index) => {
    if (order.start <= orders[index].start) throw new TypeError(`orders[${index + 1}].start must come after orders[${index}].start`);
  });
  const ends = new Set();
  orders.forEach((order, index) => {
    if (ends.has(order.end)) throw new TypeError(`orders[${index}].end repeats another order's receipt period`);
    ends.add(order.end);
  });
  return { ...presentationText(value), unit, durationUnit, openingStock, reorderPoint, safetyStock, periods, orders };
}

export function render(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutInventorySawtooth(parameters, measureText, localize);
  return {
    body: React.createElement(InventorySawtoothBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: presentationText(parameters),
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
