import { IGNORED_CODE_POINTS, unsupportedCharacter } from "../fonts/font-registry.js";
import { correctIconId } from "../icons/icon-correction.js";
import { resolveIcon } from "../icons/icon-sets.js";
import { drawableText } from "../text/drawable-text.js";
import { graphemes } from "../text/line-breaks.js";

const MAX_VISIT_DEPTH = 16;
const MAX_ICON_REPAIRS = 20;

// Models write arrows, math signs, subscripts, Greek letters and emoji into labels, which the bundled fonts cannot
// draw, so the design validator rejects the whole render. Map them to text the fonts draw before validating.
const REPLACEMENTS = {
  "→": "->", "⟶": "->", "➔": "->", "➜": "->", "⇒": "=>", "←": "<-", "⟵": "<-", "⇐": "<=", "↔": "<->", "⇔": "<=>",
  "↑": "up", "↓": "down", "≥": ">=", "≤": "<=", "≠": "!=", "≈": "~", "∼": "~", "≃": "~", "−": "-", "∓": "-/+",
  "∞": "infinity", "√": "sqrt", "∑": "sum", "∆": "delta", "∂": "d", "∈": "in", "∴": "so", "‰": "per mille",
  "№": "No.", "™": "(TM)", "℃": "°C", "℉": "°F", "✓": "", "✔": "", "✅": "", "☑": "", "✗": "", "✘": "", "❌": "",
  "★": "", "☆": "", "⭐": "",
};
const GREEK = {
  α: "alpha", β: "beta", γ: "gamma", δ: "delta", ε: "epsilon", ζ: "zeta", η: "eta", θ: "theta", ι: "iota", κ: "kappa",
  λ: "lambda", μ: "mu", ν: "nu", ξ: "xi", π: "pi", ρ: "rho", σ: "sigma", ς: "sigma", τ: "tau", υ: "upsilon", φ: "phi",
  χ: "chi", ψ: "psi", ω: "omega", Γ: "Gamma", Δ: "Delta", Θ: "Theta", Λ: "Lambda", Ξ: "Xi", Π: "Pi", Σ: "Sigma",
  Φ: "Phi", Ψ: "Psi", Ω: "Omega",
};
const SUBSCRIPTS = "₀₁₂₃₄₅₆₇₈₉";
const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
export const FALLBACK_ICON = "tabler:point";

function repairCharacter(character) {
  if (!unsupportedCharacter(character)) return character;
  if (Object.hasOwn(REPLACEMENTS, character)) return REPLACEMENTS[character];
  if (Object.hasOwn(GREEK, character)) return GREEK[character];
  if (SUBSCRIPTS.includes(character)) return String(SUBSCRIPTS.indexOf(character));
  if (SUPERSCRIPTS.includes(character)) return String(SUPERSCRIPTS.indexOf(character));
  // Preserve text and punctuation so the validator can name missing glyphs instead of silently losing content.
  if (/[\p{L}\p{M}\p{P}\p{N}]/u.test(character)) return character;
  // Legacy model output can contain pictographs or box drawing. Surface these repairs to the caller.
  return "";
}

function repairText(text) {
  const displayed = drawableText(text);
  if (!unsupportedCharacter(displayed)) return text;
  // When dropping an emoji, drop its variation selector and joiners with it. An empty
  // result retains the original so the validator reports it instead of drawing a blank.
  const repaired = graphemes(displayed).map(cluster => {
    if (!unsupportedCharacter(cluster)) return cluster;
    return [...cluster].filter(character => !IGNORED_CODE_POINTS.includes(character.codePointAt(0))).map(repairCharacter).join("");
  }).join("");
  return repaired.replace(/[ \t]{2,}/g, " ").trim() || text;
}

function repairIcon(icon, state) {
  if (state.cache.has(icon)) return state.cache.get(icon);
  try { resolveIcon(icon); state.cache.set(icon, icon); return icon; } catch {}
  if (state.lookups < MAX_ICON_REPAIRS) {
    state.lookups += 1;
    const corrected = correctIconId(icon)?.resolved;
    if (corrected) { state.cache.set(icon, corrected); return corrected; }
  }
  // A logo id the model guessed resolves through its -light variant during validation; leave those to it.
  if (/^thesvg[^:]*:/.test(icon)) { try { resolveIcon(`${icon}-light`); state.cache.set(icon, icon); return icon; } catch {} }
  state.cache.set(icon, FALLBACK_ICON);
  return FALLBACK_ICON;
}

// Returns repaired parameters and the list of changes, so callers can report repairs and icon fallbacks.
// A warning can name fields without logging the user's content or corrupting piped SVG output.
export function textRepairNotice(repairs) {
  const fields = repairs.filter(({ path }) => !/icon$/i.test(path)).map(({ path }) =>
    /^[\w.\[\]]{1,100}$/.test(path) ? path.replace(/^__(title|caption)$/, "$1") : "parameters");
  if (!fields.length) return "";
  const rest = fields.length > 5 ? " and " + (fields.length - 5) + " more" : "";
  return "Note: unsupported characters were changed in " + fields.slice(0, 5).join(", ") + rest + ". Check the result before sharing it.";
}

// The canvas fields travel with the content for repair. Never let a user field act as a canvas override.
export function repairRenderParameters({ parameters = {}, title, caption }) {
  for (const key of ["__title", "__caption"]) {
    if (parameters && Object.hasOwn(parameters, key)) {
      throw Object.assign(new RangeError(`Unknown diagram parameter ${key}.`), { code: "invalid_parameters" });
    }
  }
  return repairParameters({
    ...parameters,
    ...(title !== undefined && { __title: title }),
    ...(typeof caption === "string" && { __caption: caption }),
  });
}

export function repairParameters(parameters) {
  const repairs = [];
  const iconState = { lookups: 0, cache: new Map() };
  function visit(value, key, path, depth) {
    if (depth > MAX_VISIT_DEPTH) {
      throw Object.assign(new RangeError("Diagram content is nested too deeply."), { code: "invalid_parameters" });
    }
    if (typeof value === "string") {
      const repaired = /icon$/i.test(key ?? "") && value.trim() ? repairIcon(value.trim(), iconState) : repairText(value);
      if (repaired !== value) repairs.push({ path, from: value, to: repaired });
      return repaired;
    }
    if (Array.isArray(value)) return value.map((item, index) => visit(item, key, `${path}[${index}]`, depth + 1));
    if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, visit(item, name, path ? `${path}.${name}` : name, depth + 1)]));
    return value;
  }
  return { parameters: visit(parameters, undefined, "", 0), repairs };
}
