import { FONT_IDS } from "../fonts/font-families.js";
import { resolveOptions } from "../options/option-schema.js";
import { styleResponseSchema } from "../options/style-response-schema.js";
import { styleOptionSchema } from "./design-styles.js";

export const STYLE_BATCH_SIZE = 4;
export const STYLE_COLOR_INSTRUCTION = `When colors are unlocked, give the four treatments visibly different color directions. Vary dominant hue and supporting color relationships, rather than returning four shades of one hue. When the user has not explicitly requested colors, the first treatment may use the topic’s conventional palette; the other three must each use a different dominant hue from the first and from one another. Color words inside factual labels or descriptions describe content, not a styling instruction. A content topic does not lock the palette to its conventional colors. Color constraints come only from an explicit user color request or lockColors=true. Respect those constraints when present, while exploring their permitted range. Each palette must suit its own treatment and remain readable.`;
export const STYLE_RECIPE_INSTRUCTION = `Create four complete, coordinated visual treatments from scratch for this exact content. The new visual direction is the sole visual brief; do not infer a previous appearance from the data. Give each a short descriptive name and one sentence describing its visible differences. Vary layout density, alignment, card treatment, icon geometry and emphasis, and connectors or markers where supported. Each pair must differ in at least three supported visual choices. When no visual direction is requested, explore different visual languages. Otherwise every treatment must interpret the user’s requested direction, not retreat to an unrelated clean style. ${STYLE_COLOR_INSTRUCTION} Choose palettes freely unless lockColors is true; then use the supplied palette. Choose fonts freely unless lockFont is true; then use the supplied fontId. Keep every treatment readable. Do not invent categories or change text, data, icon identities, relationships, or canvas. Names and descriptions must describe supported features actually selected; do not add background patterns, emphasis stripes or frames, or accent-colored card borders. Choose deliberate combinations, never random settings. Return only the supported options. The first treatment should best match the user's request. The other three should explore visibly different interpretations of the same requested visual direction.`;

export function styleRecipesSchema(options) {
  return {
    type: "array", minItems: STYLE_BATCH_SIZE, maxItems: STYLE_BATCH_SIZE,
    items: {
      type: "object", additionalProperties: false,
      properties: { label: { type: "string", minLength: 2, maxLength: 32 }, description: { type: "string", minLength: 8, maxLength: 160 }, fontId: { type: "string", enum: FONT_IDS }, options: styleResponseSchema(styleOptionSchema(options), { includeColors: true }) },
      required: ["label", "description", "fontId", "options"],
    },
  };
}

export function validateStyleRecipes(options, recipes, previous = []) {
  if (!Array.isArray(recipes) || recipes.length !== STYLE_BATCH_SIZE) throw new TypeError("Return exactly four styles");
  const schema = styleOptionSchema(options);
  const keys = Object.keys(schema);
  const allowed = styleResponseSchema(schema, { includeColors: true }).properties;
  const result = recipes.map((recipe) => {
    if (!recipe || Object.keys(recipe).some((key) => !["label", "description", "fontId", "options"].includes(key))) throw new TypeError("A style contains only label, description, and options");
    if (typeof recipe.label !== "string" || recipe.label.trim().length < 2 || recipe.label.length > 32) throw new TypeError("Style names need 2 to 32 characters");
    if (typeof recipe.description !== "string" || recipe.description.trim().length < 8 || recipe.description.length > 160) throw new TypeError("Style descriptions need 8 to 160 characters");
    if (!recipe.options || keys.some((key) => recipe.options[key] === undefined)) throw new TypeError("Every style must return every supported visual choice");
    const resolved = resolveOptions(schema, recipe.options);
    for (const key of keys) if (allowed[key].enum && !allowed[key].enum.includes(resolved[key])) throw new TypeError(`Unsupported style choice: ${key}`);
    if (!FONT_IDS.includes(recipe.fontId)) throw new TypeError("Each style needs a supported fontId");
    return { label: recipe.label.trim(), description: recipe.description.trim(), fontId: recipe.fontId, options: resolved };
  });
  const distance = (left, right) => keys.filter((key) => JSON.stringify(left.options[key]) !== JSON.stringify(right.options[key])).length;
  for (let index = 0; index < result.length; index++) {
    if (result.slice(0, index).some((recipe) => recipe.label.toLowerCase() === result[index].label.toLowerCase() || distance(recipe, result[index]) < Math.min(3, keys.length))) throw new TypeError("Each style needs its own name and at least three different visual choices from every other style");
    if (previous.some((recipe) => distance(recipe, result[index]) === 0 && recipe.fontId === result[index].fontId)) throw new TypeError("Generate fresh styles rather than repeating a previous treatment");
  }
  return result;
}
