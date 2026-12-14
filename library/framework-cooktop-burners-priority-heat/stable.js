import React from "react";
import {
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, optionalText, presentationInstruction, presentationText, requireChoice, requireDistinctText, requireKnownFields, requireList,
  requireObject, requiredExactText, requiredText,
} from "svgdiagram-ai/kit";
import { CooktopBody, layoutCooktop } from "./framework-cooktop-burners-priority-heat.jsx";

export const id = "framework-cooktop-burners-priority-heat";

const LIMITS = Object.freeze({ initiatives: { min: 2, max: 8 }, perRow: { min: 1, max: 4 }, levels: 4, rowLabel: 24, levelName: 16, name: 28, description: 48 });
export const ROWS = Object.freeze(["front", "back"]);

export const systemInstruction = `Show initiatives as pots on a solid cooktop: the front row of burners holds what is being pushed now and the back row what is deliberately on the back burner, and each pot sits over as many rings of flame as its investment level, from an unlit burner to the full ${LIMITS.levels - 1} rings. Use for product roadmaps, marketing campaigns, an M&A or partnership pipeline, research programmes or personal goals sorted into active priorities and parked ideas.
Give frontLabel and backLabel, 1 to ${LIMITS.rowLabel} characters each, naming the two rows in the request's terms, such as Front burner and Back burner. Give levelNames, exactly ${LIMITS.levels} distinct names of 1 to ${LIMITS.levelName} characters from no investment (an unlit burner) to the highest, such as Off, Simmer, Steady, Full heat. Give ${LIMITS.initiatives.min} to ${LIMITS.initiatives.max} initiatives in the order to draw them left to right, each with a distinct name of 1 to ${LIMITS.name} characters, kind front or back (${LIMITS.perRow.min} to ${LIMITS.perRow.max} of each kind), level as one exact levelNames entry, and an optional description of 1 to ${LIMITS.description} characters saying specifically what that level of investment means for it. Levels are ordinal: the number of flame rings shows order, never an amount; never invent budgets, headcounts, percentages or dates the request does not give.
${presentationInstruction("that names the portfolio")}`;

const initiativeProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name },
  kind: { type: "string", enum: ROWS },
  level: { type: "string", minLength: 1, maxLength: LIMITS.levelName },
  description: { type: "string", minLength: 1, maxLength: LIMITS.description },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    frontLabel: { type: "string", minLength: 1, maxLength: LIMITS.rowLabel },
    backLabel: { type: "string", minLength: 1, maxLength: LIMITS.rowLabel },
    levelNames: { type: "array", minItems: LIMITS.levels, maxItems: LIMITS.levels, items: { type: "string", minLength: 1, maxLength: LIMITS.levelName } },
    initiatives: {
      type: "array", minItems: LIMITS.initiatives.min, maxItems: LIMITS.initiatives.max,
      items: { type: "object", additionalProperties: false, properties: initiativeProperties, required: ["name", "kind", "level"] },
    },
  },
  required: ["frontLabel", "backLabel", "levelNames", "initiatives"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Accent", optional: true },
};

function validInitiative(initiative, index, levelNames) {
  const path = `initiatives[${index}]`;
  requireObject(initiative, path);
  requireKnownFields(initiative, path, initiativeProperties);
  const level = requiredExactText(initiative.level, `${path}.level`, { max: LIMITS.levelName });
  if (!levelNames.includes(level)) throw new TypeError(`${path}.level must be one of levelNames: ${levelNames.join(", ")}`);
  const description = optionalText(initiative.description, `${path}.description`, { max: LIMITS.description });
  return {
    name: requiredText(initiative.name, `${path}.name`, { max: LIMITS.name }),
    kind: requireChoice(initiative.kind, `${path}.kind`, ROWS),
    level,
    ...(description !== undefined && { description }),
  };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const levelNames = requireList(value.levelNames, "levelNames", { min: LIMITS.levels, max: LIMITS.levels, noun: "level names" })
    .map((text, index) => requiredExactText(text, `levelNames[${index}]`, { max: LIMITS.levelName }));
  requireDistinctText(levelNames, "levelNames");
  const initiatives = requireList(value.initiatives, "initiatives", { ...LIMITS.initiatives, noun: "initiatives" }).map((initiative, index) => validInitiative(initiative, index, levelNames));
  requireDistinctText(initiatives.map((initiative) => initiative.name), "initiative names");
  ROWS.forEach((kind) => {
    const count = initiatives.filter((initiative) => initiative.kind === kind).length;
    if (count < LIMITS.perRow.min || count > LIMITS.perRow.max) throw new TypeError(`initiatives must hold ${LIMITS.perRow.min} to ${LIMITS.perRow.max} of kind ${kind}, not ${count}`);
  });
  const frontLabel = requiredText(value.frontLabel, "frontLabel", { max: LIMITS.rowLabel }), backLabel = requiredText(value.backLabel, "backLabel", { max: LIMITS.rowLabel });
  requireDistinctText([frontLabel, backLabel], "row labels");
  return { ...presentationText(value), frontLabel, backLabel, levelNames, initiatives };
}

export function render(parameters, { measureText, options }) {
  const layout = layoutCooktop(parameters, measureText, options);
  return { body: React.createElement(CooktopBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
