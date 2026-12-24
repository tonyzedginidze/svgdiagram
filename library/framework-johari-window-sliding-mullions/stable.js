import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS,
  STABLE_RESPONSE_PROPERTIES,
  optionalText,
  presentationInstruction,
  presentationText,
  requireAllOrNone,
  requireChoice,
  requireDistinctText,
  requireKnownFields,
  requireList,
  requireObject,
  requiredText,
} from "svgdiagram-ai/kit";
import { JohariWindowBody, QUADRANTS, layoutJohariWindow } from "./framework-johari-window-sliding-mullions.jsx";

export const id = "framework-johari-window-sliding-mullions";

const LIMITS = Object.freeze({ traits: { min: 4, max: 16 }, perQuadrant: 6, label: 28, stateLabel: 32 });

export const systemInstruction = `Show a Johari window: ${LIMITS.traits.min} to ${LIMITS.traits.max} traits sorted into its four panes, drawn as a four-pane window whose mullion and transom stand where the counts put them, so the Open pane grows as feedback and disclosure grow. Use it for a person's or a team's self-awareness exercise, a leader's 360 feedback, a new team's working-style discovery, or a brand's perception audit (what the company and its customers each know).
Give traits in the supplied order, each with a label of 1–${LIMITS.label} characters (an adjective or short behaviour, such as Calm under pressure) and its quadrant: open (known to self and to others), blind (known to others, not to self), hidden (known to self, not to others) or unknown (known to neither, such as adjectives nobody picked). At most ${LIMITS.perQuadrant} traits share a quadrant; a quadrant may stay empty, but at least one trait must be known to self and one not, and at least one known to others and one not, since the panes' widths and heights are those shares. Keep the quadrants the request states; never infer a quadrant from a trait's wording or invent traits.
Only when the request gives an earlier assessment, give every trait its quadrant at that time in before, beforeLabel of 1–${LIMITS.stateLabel} characters naming the earlier assessment (such as Q1 self-review) and afterLabel of 1–${LIMITS.stateLabel} naming the current one (such as Q3 after 360 feedback); otherwise leave all three out. ${presentationInstruction("that names whose window it is")}`;

const traitProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label },
  quadrant: { type: "string", enum: QUADRANTS },
  before: { type: "string", enum: QUADRANTS },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    traits: {
      type: "array",
      minItems: LIMITS.traits.min,
      maxItems: LIMITS.traits.max,
      items: { type: "object", additionalProperties: false, properties: traitProperties, required: ["label", "quadrant"] },
    },
    beforeLabel: { type: "string", minLength: 1, maxLength: LIMITS.stateLabel },
    afterLabel: { type: "string", minLength: 1, maxLength: LIMITS.stateLabel },
  },
  required: ["traits"],
};

export const options = Object.fromEntries(["typography", "spacing", "palette"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]));

function requireBothSides(traits, key, moment) {
  const known = (quadrants) => traits.filter((trait) => quadrants.includes(trait[key])).length;
  for (const [name, quadrants] of [["self", ["open", "hidden"]], ["others", ["open", "blind"]]]) {
    const count = known(quadrants);
    if (count === 0 || count === traits.length) throw new TypeError(`${moment}, at least one trait must be known to ${name} and one not known to ${name}; ${count} of ${traits.length} are`);
  }
}

function validTraits(value) {
  const traits = requireList(value, "traits", { ...LIMITS.traits, noun: "traits" }).map((trait, index) => {
    const field = `traits[${index}]`;
    requireObject(trait, field);
    requireKnownFields(trait, field, traitProperties);
    return {
      label: requiredText(trait.label, `${field}.label`, { max: LIMITS.label }),
      quadrant: requireChoice(trait.quadrant, `${field}.quadrant`, QUADRANTS),
      ...(trait.before !== undefined && { before: requireChoice(trait.before, `${field}.before`, QUADRANTS) }),
    };
  });
  requireDistinctText(traits.map((trait) => trait.label), "trait labels");
  for (const quadrant of QUADRANTS) {
    if (traits.filter((trait) => trait.quadrant === quadrant).length > LIMITS.perQuadrant) throw new TypeError(`At most ${LIMITS.perQuadrant} traits may share the ${quadrant} quadrant`);
  }
  requireBothSides(traits, "quadrant", "Now");
  requireAllOrNone(traits, "before", "Give before for every trait or for none");
  return traits;
}

export function validate(value) {
  requireObject(value, "parameters");
  requireKnownFields(value, "parameters", responseSchema.properties);
  const traits = validTraits(value.traits);
  const beforeLabel = optionalText(value.beforeLabel, "beforeLabel", { max: LIMITS.stateLabel });
  const afterLabel = optionalText(value.afterLabel, "afterLabel", { max: LIMITS.stateLabel });
  const earlier = traits[0].before !== undefined;
  if (earlier !== (beforeLabel !== undefined) || earlier !== (afterLabel !== undefined)) {
    throw new TypeError("beforeLabel and afterLabel are given exactly when the traits give before");
  }
  if (earlier) requireBothSides(traits, "before", "Before");
  return {
    ...presentationText(value),
    traits,
    ...(earlier && { beforeLabel, afterLabel }),
  };
}

export function render({ title, subtext, ...window }, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutJohariWindow(window, measureText, options, localize);
  return { body: React.createElement(JohariWindowBody, { layout, options }), width: layout.width, height: layout.height, text: { title, subtext } };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
