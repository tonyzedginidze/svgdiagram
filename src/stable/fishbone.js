import { STABLE_RESPONSE_PROPERTIES, optionalText, presentationText, requireDistinctText, requireKnownFields, requireList, requireObject, requiredExactText, requiredText } from "./parameter-validation.js";
import { requiredNumber } from "./chart-parameters.js";

// Fishbone (cause-and-effect) designs: one effect, and causes grouped into categories. Causes are not exclusive, so a
// cause may sit in several categories, never twice in one (docs/design-family-rules.md). Designs differ only in the
// picture and in what their layout holds, which they pass as limits.

export const FISHBONE_LIMITS = Object.freeze({ groups: { min: 2, max: 6 }, causes: { min: 0, max: 4 }, effect: 40, description: 56, name: 24, cause: 36 });

// The instruction of a fishbone design: picture names how this design draws it, after "a fishbone".
export function fishboneInstruction(picture, limits = FISHBONE_LIMITS) {
  return `Show a cause-and-effect analysis as a fishbone ${picture}, such as why releases are late, why a product defect occurs, or what makes customers leave.
Give the effect as a label of 1 to ${limits.effect} characters, such as the problem, outcome, or result being explained, and optionally a description of 1 to ${limits.description} characters. Give ${limits.groups.min} to ${limits.groups.max} groups in the order the request lists them, each with a name of 1 to ${limits.name} characters naming a category of causes (such as People, Process, Tools, Materials, Environment, Measurement, or categories of the request's own) and ${limits.causes.min} to ${limits.causes.max} causes of 1 to ${limits.cause} characters, each a short noun phrase for one contributing factor in that category. Preserve the supplied category and within-category order. Keep a category empty when no causes are supplied; never add causes to fill a branch. Category names are distinct, and each category lists a cause at most once; a supplied cause may appear in several relevant categories. Preserve that membership rather than merging or relocating it. Use the supplied causes and their stated evidence status. When explicitly asked to brainstorm possible causes, identify them in subtext as hypotheses to investigate, never as established findings. Never invent numbers, percentages, durations, names, research or workshop evidence, and never state which cause is the main or root cause unless the request says so.`;
}

// The effect and groups properties of a fishbone design's response schema.
export function fishboneSchema(limits = FISHBONE_LIMITS) {
  return {
    effect: {
      type: "object",
      properties: {
        label: { type: "string", minLength: 1, maxLength: limits.effect },
        description: { type: "string", minLength: 1, maxLength: limits.description },
      },
      required: ["label"],
    },
    groups: {
      type: "array",
      minItems: limits.groups.min,
      maxItems: limits.groups.max,
      items: {
        type: "object",
        properties: {
          name: { type: "string", minLength: 1, maxLength: limits.name },
          causes: { type: "array", minItems: limits.causes.min, maxItems: limits.causes.max, items: { type: "string", minLength: 1, maxLength: limits.cause } },
        },
        required: ["name", "causes"],
      },
    },
  };
}

function validGroup(group, index, limits) {
  const field = `groups[${index}]`;
  requireObject(group, field);
  requireList(group.causes, `${field}.causes`, { ...limits.causes, noun: "causes" });
  return { name: requiredText(group.name, `${field}.name`, { max: limits.name }), causes: group.causes.map((cause, causeIndex) => requiredText(cause, `${field}.causes[${causeIndex}]`, { max: limits.cause })) };
}

// A fishbone design's validated parameters: the presentation text, the effect, and the groups in supplied order.
export function validFishbone(value, limits = FISHBONE_LIMITS) {
  requireObject(value, "parameters");
  requireObject(value.effect, "effect");
  const description = optionalText(value.effect.description, "effect.description", { max: limits.description });
  requireList(value.groups, "groups", { ...limits.groups, noun: "groups" });
  const groups = value.groups.map((group, index) => validGroup(group, index, limits));
  requireDistinctText(groups.map((group) => group.name), "groups.name");
  groups.forEach((group, index) => requireDistinctText(group.causes, `groups[${index}].causes`));
  return { ...presentationText(value), effect: { label: requiredText(value.effect.label, "effect.label", { max: limits.effect }), ...(description !== undefined && { description }) }, groups };
}

// Categories and the causes that name them, for fishbone designs whose causes carry their own fields (a count,
// subcauses): categories are distinct and in supplied order, every cause names one exactly, each category holds
// limits.causesPerCategory causes with distinct labels. validCause(cause, field) validates a cause's own fields.
export function validCategorizedCauses(value, limits, validCause) {
  requireList(value.categories, "categories", { ...limits.categories, noun: "categories" });
  const categories = value.categories.map((name, index) => requiredExactText(name, `categories[${index}]`, { max: limits.name }));
  requireDistinctText(categories, "categories");
  requireList(value.causes, "causes", { ...limits.causes, noun: "causes" });
  const causes = value.causes.map((cause, index) => {
    const field = `causes[${index}]`;
    requireObject(cause, field);
    const category = requiredExactText(cause.category, `${field}.category`, { max: limits.name });
    if (!categories.includes(category)) throw new TypeError(`${field}.category must be one of the categories exactly; received "${category}"`);
    return { category, label: requiredText(cause.label, `${field}.label`, { max: limits.label }), ...validCause(cause, field) };
  });
  categories.forEach((category) => {
    const members = causes.filter((cause) => cause.category === category);
    const { min, max } = limits.causesPerCategory;
    if (members.length < min || members.length > max) throw new TypeError(`Category "${category}" needs ${min} to ${max} causes; received ${members.length}`);
    requireDistinctText(members.map((cause) => cause.label), `causes in "${category}"`);
  });
  return { categories, causes };
}

// Counted fishbone designs: every record of the effect is attributed to exactly one cause, so the causes' counts add
// up to the total at the head. picture names how the design draws the counts, after "a fishbone".
export function countedFishboneInstruction(picture, limits) {
  return `Show a counted cause-and-effect analysis as a fishbone ${picture}. Use it for counted incidents, defects, complaints, returns, tickets or delays explained by categories of causes.
Give the effect as a label of 1 to ${limits.effect} characters and optionally a description of 1 to ${limits.description} characters. Give unit, 1 to ${limits.unit} characters, naming what every count counts (such as incidents or returned orders). Give ${limits.categories.min} to ${limits.categories.max} distinct categories of 1 to ${limits.name} characters in the order the request lists them. Give causes in the order supplied, ${limits.causesPerCategory.min} to ${limits.causesPerCategory.max} per category, each with category copied exactly from categories, a label of 1 to ${limits.label} characters, and count, a whole number from ${limits.count.min} to ${limits.count.max} of records attributed to that cause. Each record is attributed to exactly one cause, so the counts add up to the total at the head; at least one count is above 0. Labels are distinct within a category. Use only supplied counts; never invent, estimate or round them, and never name a root cause the request does not state.`;
}

// The response schema properties of a counted fishbone design.
export function countedFishboneSchema(limits) {
  return {
    effect: {
      type: "object",
      additionalProperties: false,
      properties: {
        label: { type: "string", minLength: 1, maxLength: limits.effect },
        description: { type: "string", minLength: 1, maxLength: limits.description },
      },
      required: ["label"],
    },
    unit: { type: "string", minLength: 1, maxLength: limits.unit },
    categories: { type: "array", minItems: limits.categories.min, maxItems: limits.categories.max, items: { type: "string", minLength: 1, maxLength: limits.name } },
    causes: {
      type: "array",
      minItems: limits.causes.min,
      maxItems: limits.causes.max,
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          category: { type: "string", minLength: 1, maxLength: limits.name },
          label: { type: "string", minLength: 1, maxLength: limits.label },
          count: { type: "integer", minimum: limits.count.min, maximum: limits.count.max },
        },
        required: ["category", "label", "count"],
      },
    },
  };
}

// A counted fishbone design's validated parameters, with each category's causes in supplied order.
export function validCountedFishbone(value, limits) {
  const properties = { ...STABLE_RESPONSE_PROPERTIES, ...countedFishboneSchema(limits) };
  requireKnownFields(value, "parameters", properties);
  requireKnownFields(value.effect, "effect", properties.effect.properties);
  const description = optionalText(value.effect.description, "effect.description", { max: limits.description });
  const unit = requiredText(value.unit, "unit", { max: limits.unit });
  const { categories, causes } = validCategorizedCauses(value, limits, (cause, field) => {
    requireKnownFields(cause, field, properties.causes.items.properties);
    return { count: requiredNumber(cause.count, `${field}.count`, { ...limits.count, integer: true }) };
  });
  if (causes.every((cause) => cause.count === 0)) throw new TypeError("At least one cause needs a count above 0");
  return {
    ...presentationText(value),
    effect: { label: requiredText(value.effect.label, "effect.label", { max: limits.effect }), ...(description !== undefined && { description }) },
    unit, categories, causes,
  };
}
