import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireAllOrNone, requireList, requireObject,
  requiredIcon, requiredText,
} from "svgdiagram-ai/kit";
import { PlanRowsBody, layoutPlanRows } from "./pricing-rows-right-price-feature-pills.jsx";

export const id = "pricing-rows-right-price-feature-pills";

export const systemInstruction = `Show two to five pricing plans, memberships, or packages as stacked rows with an icon, a name and optional audience, feature pills, and an optional price on the right.
For each plan give a name of 1 to 24 characters, an optional audience of 1 to 48 characters, one icon id of at most 64 characters, an optional price of 1 to 12 characters, an optional period of 1 to 20 characters, and two to four features of 1 to 24 characters each. Features are short, specific phrases, most important first. Give prices for every plan or none, and only when the request supplies them, including Free or Custom. A period needs a price and comes only from the request. Never invent amounts, prices, percentages, limits, counts, or dates. Use the request's facts and your own knowledge for informative nonnumeric descriptions; do not invent paid entitlements for named products.
Add highlight only when the request explicitly recommends or marks one plan. Give its zero-based plan index within the plans array and the supplied label of 1 to 16 characters. Never infer the most popular or best-value plan. Preserve the request's order. ${presentationInstruction("that names the plans")}
Icons: use a fitting Tabler icon such as tabler:user, tabler:users, tabler:building, tabler:building-skyscraper, tabler:rocket, or tabler:school. For a named product, company, or technology, use its thesvg-color logo, choosing the -light variant when available, such as thesvg-color:slack or thesvg-color:github-light.`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    plans: {
      type: "array",
      minItems: 2,
      maxItems: 5,
      items: {
        type: "object",
        properties: {
          name: { type: "string", minLength: 1, maxLength: 24 },
          audience: { type: "string", minLength: 1, maxLength: 48 },
          icon: { type: "string", minLength: 1, maxLength: 64 },
          price: { type: "string", minLength: 1, maxLength: 12 },
          period: { type: "string", minLength: 1, maxLength: 20 },
          features: { type: "array", minItems: 2, maxItems: 4, items: { type: "string", minLength: 1, maxLength: 24 } },
        },
        required: ["name", "icon", "features"],
      },
    },
    highlight: {
      type: "object",
      properties: { plan: { type: "integer", minimum: 0, maximum: 4 }, label: { type: "string", minLength: 1, maxLength: 16 } },
      required: ["plan", "label"],
    },
  },
  required: ["plans"],
};

export const options = {
  ...DESIGN_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validPlan(plan, index) {
  const field = `plans[${index}]`;
  requireObject(plan, field);
  requireList(plan.features, `${field}.features`, { min: 2, max: 4, noun: "features" });
  const audience = optionalText(plan.audience, `${field}.audience`, { max: 48 });
  const price = optionalText(plan.price, `${field}.price`, { max: 12 });
  const period = optionalText(plan.period, `${field}.period`, { max: 20 });
  if (period !== undefined && price === undefined) throw new TypeError(`${field}.period needs a price`);
  return {
    name: requiredText(plan.name, `${field}.name`, { max: 24 }),
    ...(audience !== undefined && { audience }),
    icon: requiredIcon(plan.icon, `${field}.icon`),
    ...(price !== undefined && { price }),
    ...(period !== undefined && { period }),
    features: plan.features.map((feature, featureIndex) => requiredText(feature, `${field}.features[${featureIndex}]`, { max: 24 })),
  };
}

function validHighlight(highlight, planCount) {
  if (highlight === undefined) return undefined;
  if (!Number.isInteger(requireObject(highlight, "highlight").plan) || highlight.plan < 0 || highlight.plan >= planCount) {
    throw new TypeError(`highlight.plan must be a plan index from 0 to ${planCount - 1}`);
  }
  return { plan: highlight.plan, label: requiredText(highlight.label, "highlight.label", { max: 16 }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.plans, "plans", { min: 2, max: 5, noun: "plans" });
  const plans = value.plans.map(validPlan);
  requireAllOrNone(plans, "price", "Give a price for every plan or for none");
  const highlight = validHighlight(value.highlight, plans.length);
  return { ...presentationText(value), plans, ...(highlight && { highlight }) };
}

export function render({ title, subtext, plans, highlight }, { measureText, options }) {
  const layout = layoutPlanRows({ plans, highlight }, measureText, options);
  return {
    body: React.createElement(PlanRowsBody, { plans, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
