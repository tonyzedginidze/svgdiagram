import { HEX_COLOR } from "../color/hex-color.js";
import { resolveIcon } from "../icons/icon-sets.js";

// An option schema maps option names to plain-JSON specs, so the same description drives validation, defaults, and the
// lab's generated controls. Every spec has a type and label; a default unless optional; and the type's own fields:
//   color   { transparent? }            a #rgb/#rrggbb color, or "transparent" when allowed
//   colors  { count }                   exactly count colors
//   boolean {}
//   choice  { choices }                 one of the listed strings
//   number  { min, max, step, literals? } a number in range, or one of the literal strings (such as "full")
//   text    { maxLength }
//   icon    {}                          a registered "<set>:<name>" icon id
//   json    { example? }                any JSON value, validated by its consumer; example is where an editor starts
//   parts   { parts }                   per listed part, false to hide it or a string to replace it

export class OptionError extends RangeError {
  constructor(message) {
    super(message);
    this.name = "OptionError";
  }
}

const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const isColor = (value) => typeof value === "string" && HEX_COLOR.test(value);
const isStringList = (value) => Array.isArray(value) && value.length > 0 && value.every((item) => typeof item === "string");

function iconExists(value) {
  try {
    resolveIcon(value);
    return true;
  } catch {
    return false;
  }
}

const TYPES = Object.freeze({
  color: {
    shape: (spec) => spec.transparent === undefined || typeof spec.transparent === "boolean",
    accepts: (spec, value) => isColor(value) || (spec.transparent === true && value === "transparent"),
    expected: (spec) => (spec.transparent ? 'a #rgb or #rrggbb color or "transparent"' : "a #rgb or #rrggbb color"),
    normalize: (value) => value.toLowerCase(),
  },
  colors: {
    shape: (spec) => (Number.isInteger(spec.count) && spec.count > 0) || (Number.isInteger(spec.min) && Number.isInteger(spec.max) && spec.min > 0 && spec.max >= spec.min),
    accepts: (spec, value) => Array.isArray(value) && (spec.count ? value.length === spec.count : value.length >= spec.min && value.length <= spec.max) && value.every(isColor),
    expected: (spec) => `${spec.count || `${spec.min} to ${spec.max}`} #rgb or #rrggbb colors`,
    normalize: (value) => value.map((color) => color.toLowerCase()),
  },
  boolean: { shape: () => true, accepts: (_spec, value) => typeof value === "boolean", expected: () => "true or false" },
  choice: {
    shape: (spec) => isStringList(spec.choices),
    accepts: (spec, value) => spec.choices.includes(value),
    expected: (spec) => `one of ${spec.choices.join(", ")}`,
  },
  number: {
    shape: (spec) => [spec.min, spec.max, spec.step].every(Number.isFinite) && spec.min <= spec.max && spec.step > 0
      && (spec.literals === undefined || isStringList(spec.literals)),
    accepts: (spec, value) => spec.literals?.includes(value) || (typeof value === "number" && Number.isFinite(value) && value >= spec.min && value <= spec.max),
    expected: (spec) => `a number from ${spec.min} to ${spec.max}${spec.literals ? ` or ${spec.literals.join(", ")}` : ""}`,
  },
  text: {
    shape: (spec) => Number.isInteger(spec.maxLength) && spec.maxLength > 0,
    accepts: (spec, value) => typeof value === "string" && value.length <= spec.maxLength,
    expected: (spec) => `text of at most ${spec.maxLength} characters`,
  },
  icon: { shape: () => true, accepts: (_spec, value) => typeof value === "string" && iconExists(value), expected: () => "a registered icon id such as tabler:rocket" },
  json: { shape: () => true, accepts: () => true, expected: () => "a JSON value" },
  parts: {
    shape: (spec) => isStringList(spec.parts) && (spec.maxLength === undefined || (Number.isInteger(spec.maxLength) && spec.maxLength > 0)),
    accepts: (spec, value) => isObject(value) && Object.entries(value).every(([part, setting]) =>
      spec.parts.includes(part) && (setting === false || (typeof setting === "string" && setting.length <= (spec.maxLength ?? 500)))),
    expected: (spec) => `an object mapping ${spec.parts.join(", ")} to false or text of at most ${spec.maxLength ?? 500} characters`,
  },
});

export const OPTION_TYPES = Object.freeze(Object.keys(TYPES));

function checkValue(spec, value, name) {
  const type = TYPES[spec.type];
  if (!type.accepts(spec, value)) throw new OptionError(`${name} must be ${type.expected(spec)}, received ${JSON.stringify(value)}`);
  return type.normalize ? type.normalize(value) : value;
}

export function assertOptionSchema(schema, owner) {
  if (!isObject(schema)) throw new TypeError(`${owner} options must be an object`);
  for (const [name, spec] of Object.entries(schema)) {
    const where = `${owner} option ${name}`;
    if (!isObject(spec) || !Object.hasOwn(TYPES, spec.type)) throw new TypeError(`${where} needs a type: ${OPTION_TYPES.join(", ")}`);
    if (typeof spec.label !== "string" || !spec.label.trim()) throw new TypeError(`${where} needs a label`);
    if (!TYPES[spec.type].shape(spec)) throw new TypeError(`${where} has an invalid ${spec.type} spec`);
    if (spec.default === undefined ? spec.optional !== true : !TYPES[spec.type].accepts(spec, spec.default)) {
      throw new TypeError(`${where} needs a valid default unless it is optional`);
    }
  }
  return schema;
}

// Fills defaults and validates provided values; unknown names and invalid values throw OptionError.
export function resolveOptions(schema, values = {}) {
  if (!isObject(values)) throw new OptionError("options must be an object");
  for (const name of Object.keys(values)) if (!Object.hasOwn(schema, name)) throw new OptionError(`Unknown option: ${name}`);
  return Object.fromEntries(Object.entries(schema).map(([name, spec]) => {
    const value = values[name] === undefined ? spec.default : values[name];
    return [name, value === undefined ? undefined : checkValue(spec, value, name)];
  }));
}
