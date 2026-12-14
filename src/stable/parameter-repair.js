import { unsupportedCharacter } from "../fonts/font-registry.js";
import { correctIconId } from "../icons/icon-correction.js";
import { resolveIcon } from "../icons/icon-sets.js";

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
  // A letter from an unsupported script stays, so the validator explains the script limit instead of a label vanishing.
  if (/\p{L}/u.test(character)) return character;
  // Emoji, dingbats, box drawing and other symbols carry no meaning a label needs.
  return "";
}

function repairText(text) {
  if (!unsupportedCharacter(text)) return text;
  const repaired = [...text.normalize("NFC")].map(repairCharacter).join("");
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
