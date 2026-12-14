import { assertOptionSchema } from "../options/option-schema.js";

// A stable design definition is the contract every stable design module default-exports. responseSchema is standard JSON
// Schema (lowercase types, numeric limits), sent to Gemini as responseJsonSchema: its older OpenAPI-style responseSchema
// makes the model repeat text in free-text fields until it runs out of tokens. options, when present, is an option
// schema for choices a caller may make at render time, such as accent colors.
// The accent and accents options always take the theme's colors (themeOptionDefaults), so a default of their own would be
// a color no render ever shows; they are optional with none.
const THEME_COLOR_OPTIONS = ["accent", "accents"];

function requireThemeColorOptions({ id, options }) {
  const own = THEME_COLOR_OPTIONS.find((name) => options[name] && (options[name].default !== undefined || options[name].optional !== true));
  if (own) throw new TypeError(`Stable design ${id} ${own} option takes the theme's colors: make it optional with no default`);
}

function requireFlatContentSchema(schema, id, path = "responseSchema", arrayDepth = 0) {
  if (!schema || typeof schema !== "object") return;
  const types = Array.isArray(schema.type) ? schema.type : [schema.type];
  const depth = arrayDepth + Number(types.includes("array"));
  if (arrayDepth > 1 && (types.includes("object") || schema.properties)) {
    throw new TypeError(`Stable design ${id} ${path} nests objects inside content arrays; flatten the records and carry their group or coordinates explicitly`);
  }
  for (const [name, child] of Object.entries(schema.properties || {})) {
    requireFlatContentSchema(child, id, `${path}.properties.${name}`, depth);
  }
  if (schema.items) requireFlatContentSchema(schema.items, id, `${path}.items`, depth);
  for (const keyword of ["allOf", "anyOf", "oneOf", "prefixItems"]) {
    for (const [index, child] of (schema[keyword] || []).entries()) {
      requireFlatContentSchema(child, id, `${path}.${keyword}[${index}]`, depth);
    }
  }
}

export function assertStableDefinition(definition, expectedId) {
  const complete = definition
    && typeof definition.id === "string"
    && typeof definition.systemInstruction === "string" && definition.systemInstruction.trim()
    && definition.responseSchema && typeof definition.responseSchema === "object" && !Array.isArray(definition.responseSchema)
    && typeof definition.validate === "function"
    && typeof definition.render === "function";
  if (!complete) throw new TypeError("A stable design definition needs id, systemInstruction, responseSchema, validate, and render");
  if (definition.responseSchema.type !== "object") throw new TypeError(`Stable design ${definition.id} responseSchema must be a JSON Schema object (type "object")`);
  requireFlatContentSchema(definition.responseSchema, definition.id);
  if (definition.options !== undefined) {
    assertOptionSchema(definition.options, `Stable design ${definition.id}`);
    requireThemeColorOptions(definition);
  }
  if (expectedId !== undefined && definition.id !== expectedId) {
    throw new TypeError(`Stable design definition id ${definition.id} does not match ${expectedId}`);
  }
  return definition;
}
