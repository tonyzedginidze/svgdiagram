import { isDeepStrictEqual } from "node:util";
import { validateStableParameters } from "../stable/parameter-validation.js";
import { diagramLanguage } from "./diagram-languages.js";

// Every stable design ships these fixtures under these names, so each one is checked at its limits and with hard text. A
// design adds its own fixtures (such as uneven or count-4) beside them. The canonical fixture is the published preview.
export const CANONICAL_FIXTURE = "canonical";

export const COMMON_FIXTURES = Object.freeze([
  { id: CANONICAL_FIXTURE, rule: "Realistic, good content; becomes the published preview." },
  { id: "minimum", rule: "Every count and length at its lowest, every optional field left out." },
  { id: "maximum", rule: "Every count and length at its highest, every optional field filled." },
  { id: "long-words", rule: "The longest real words and hyphenated or slash-joined tokens the limits allow, in every text field; they must still fit." },
  { id: "unicode", rule: "Accented and extended Latin text in every text field, such as Zürich, Łódź, and İzmir." },
].map(Object.freeze));

export const COMMON_FIXTURE_IDS = Object.freeze(COMMON_FIXTURES.map(({ id }) => id));

export function assertCommonFixtures(fixtureIds, owner) {
  const missing = COMMON_FIXTURE_IDS.filter((id) => !fixtureIds.includes(id));
  if (missing.length) throw new Error(`${owner} is missing common fixtures: ${missing.join(", ")} (every stable design needs ${COMMON_FIXTURE_IDS.join(", ")})`);
}

// A fixture's parameters must validate, and validation must accept its own output unchanged, because generation renders
// the validated parameters and rendering validates them again. Returns the validation.
export function validateFixture(definition, fixture) {
  const language = diagramLanguage(fixture.language);
  let validation;
  try {
    validation = validateStableParameters(definition, fixture.parameters, language);
  } catch (error) {
    throw new Error(`Fixture ${fixture.id} is invalid: ${error.message}`);
  }
  if (!validation || typeof validation !== "object" || Array.isArray(validation)) throw new Error(`Fixture ${fixture.id} validation must return an object`);
  let revalidated;
  try {
    revalidated = validateStableParameters(definition, structuredClone(validation), language);
  } catch (error) {
    throw new Error(`Fixture ${fixture.id} validation output is not valid input: ${error.message}`);
  }
  if (!isDeepStrictEqual(revalidated, validation)) throw new Error(`Fixture ${fixture.id} validation output changes when validated again`);
  return validation;
}
