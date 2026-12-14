import { AsyncLocalStorage } from "node:async_hooks";
import { ICON_SET_IDS, describeIconSet, resolveIcon } from "./icon-sets.js";

const correctionContext = new AsyncLocalStorage();
const MIN_SIMILARITY = 0.9;
const MIN_MARGIN = 0.05;
const PROTECTED_SEGMENTS = new Set(["off", "filled", "left", "right", "up", "down", "top", "bottom", "horizontal", "vertical", "light", "dark"]);

function modifiers(name) {
  return name.split("-").filter(segment => PROTECTED_SEGMENTS.has(segment) || /\d/.test(segment)).sort().join("-");
}

function similarity(left, right) {
  let row = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i++) {
    const next = [i];
    for (let j = 1; j <= right.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (left[i - 1] === right[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return 1 - row[right.length] / Math.max(left.length, right.length);
}

// A name without its set (database) takes the generic tabler prefix when tabler has exactly that name and no logo
// shares it (rocket is also a logo, so it stays unresolved). An emoji of the same name is the same concept.
function correctUnprefixedIconId(original, name) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) || !describeIconSet("tabler").names.includes(name)) return null;
  if (["thesvg", "thesvg-color"].some(setId => describeIconSet(setId).names.includes(name))) return null;
  return { original, resolved: `tabler:${name}`, reason: "set", similarity: 1 };
}

export function correctIconId(original) {
  try { resolveIcon(original); return null; } catch {}
  if (typeof original !== "string" || original.length > 128) return null;
  const normalized = original.trim().toLowerCase().replaceAll("_", "-").replace(/\s*:\s*/g, ":");
  if (!normalized.includes(":")) return correctUnprefixedIconId(original, normalized);
  const match = /^([a-z0-9-]+):([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(normalized);
  if (!match) return null;
  const [, setId, name] = match;
  let names;
  try { names = describeIconSet(setId).names; } catch { return null; }
  const accept = (candidate, reason, score = 1) => ({ original, resolved: `${setId}:${candidate}`, reason, similarity: score });
  if (names.includes(name)) return accept(name, "format");

  const compact = name.replaceAll("-", "");
  const formatting = names.filter(candidate => candidate.replaceAll("-", "") === compact);
  if (formatting.length === 1) return accept(formatting[0], "separators");

  if (setId === "thesvg" || setId === "thesvg-color") {
    if (!/-(light|dark)$/.test(name) && names.includes(`${name}-light`)) return accept(`${name}-light`, "logo-variant");
    return null;
  }

  if (name.startsWith("brand-")) return null;

  const ranked = names.filter(candidate => !candidate.startsWith("brand-"))
    .map(candidate => ({ candidate, score: similarity(name, candidate) }))
    .sort((left, right) => right.score - left.score || left.candidate.localeCompare(right.candidate));
  const [best, second] = ranked;
  if (best && best.score >= MIN_SIMILARITY && best.score - (second?.score ?? 0) >= MIN_MARGIN
      && modifiers(name) === modifiers(best.candidate)) return accept(best.candidate, "spelling", best.score);

  if (setId === "tabler") {
    const segments = name.split("-");
    const base = segments.slice(0, -1).join("-");
    if (segments.length >= 3 && names.includes(base) && modifiers(name) === modifiers(base)
        && !names.some(candidate => candidate.split("-").includes(segments.at(-1)))
        && names.filter(candidate => candidate === base || candidate.startsWith(`${base}-`)).length === 1) {
      return accept(base, "unique-base", similarity(name, base));
    }
  }
  return null;
}

export function validateIconReplacement(original, replacement) {
  resolveIcon(replacement);
  const [set, name] = original.split(":");
  const [replacementSet, replacementName] = replacement.split(":");
  if (set !== replacementSet || modifiers(name) !== modifiers(replacementName)) throw new TypeError("Icon replacement changes its set or protected modifiers");
  if (set.startsWith("thesvg") || name.startsWith("brand-")) throw new TypeError("Semantic brand replacements require verified identity and cannot be inferred");
  if (replacementName.startsWith("brand-")) throw new TypeError("A generic icon cannot become a brand logo");
  return replacement;
}

export function isUnresolvedIcon(original) {
  if (typeof original !== "string" || original.length > 128 || !ICON_SET_IDS.includes(original.split(":")[0])) return false;
  try { resolveIcon(correctIconId(original)?.resolved || original); return false; }
  catch { return true; }
}

export function generatedIconId(iconId) {
  const corrections = correctionContext.getStore();
  if (!corrections) return iconId;
  if (corrections.has(iconId)) return corrections.get(iconId).resolved;
  const correction = correctIconId(iconId);
  if (!correction) return iconId;
  corrections.set(iconId, correction);
  return correction.resolved;
}

export async function withIconCorrections(callback, corrections = []) {
  const recorded = new Map();
  try { return await correctionContext.run(recorded, callback); }
  finally { corrections.push(...recorded.values()); }
}
