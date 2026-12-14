import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { getIconData, iconToSVG } from "@iconify/utils";
import { assertSafeBodySvg } from "../svg/svg-safety.js";

// Every pack is an Iconify JSON set keyed by its prefix, loaded lazily on first use so iconless renders and CLI
// searches never parse 24 MB of icon JSON. Adding a pack means installing its @iconify-json package and registering it here.
const ICON_PACKS = Object.freeze({
  tabler: { pkg: "@iconify-json/tabler", use: "concepts, actions, and objects in one stroke style that takes color (tabler:rocket, tabler:users)" },
  thesvg: { pkg: "@iconify-json/thesvg", use: "logos of named products, companies, and technologies as single-color marks that take color (thesvg:github)" },
  "thesvg-color": { pkg: "@iconify-json/thesvg-color", use: "the same logos in the brands' own colors, with color omitted; take the -light variant when a logo has -light and -dark variants (thesvg-color:postgresql, thesvg-color:github-light)" },
  "fluent-emoji-flat": { pkg: "@iconify-json/fluent-emoji-flat", use: "flat, colorful emoji with color omitted, for friendly subjects such as onboarding, education, or consumer topics, not formal ones such as architecture or finance (fluent-emoji-flat:rocket, fluent-emoji-flat:books)" },
});
const loadedPacks = new Map();
let prebuiltIndex;

function readJson(specifier) {
  return JSON.parse(readFileSync(fileURLToPath(import.meta.resolve(specifier)), "utf8"));
}

function loadPack(setId) {
  const pack = ICON_PACKS[setId];
  if (!pack) return null;
  if (!loadedPacks.has(setId)) {
    loadedPacks.set(setId, {
      icons: readJson(`${pack.pkg}/icons.json`),
      info: readJson(`${pack.pkg}/info.json`),
    });
  }
  return loadedPacks.get(setId);
}

function loadPrebuiltIndex() {
  if (prebuiltIndex === undefined) {
    const indexPath = fileURLToPath(new URL("../icons-index.json", import.meta.url));
    prebuiltIndex = existsSync(indexPath) ? JSON.parse(readFileSync(indexPath, "utf8")) : null;
  }
  return prebuiltIndex;
}

export const ICON_SET_IDS = Object.freeze(Object.keys(ICON_PACKS));

export const ICON_SET_INSTRUCTION = `Icon packs:
${Object.entries(ICON_PACKS).map(([id, pack]) => `- ${id}: ${pack.use}.`).join("\n")}
When the diagram names a product, company, or technology, show its logo instead of a generic icon, from thesvg-color unless a single-color look is wanted, and use generic icons for everything else. Logos mix freely with either generic family; use one generic family per diagram, tabler or fluent-emoji-flat, never both.`;

const ICON_ID_PATTERN = /^([a-z0-9]+(?:-[a-z0-9]+)*):([a-z0-9]+(?:-[a-z0-9]+)*)$/;
const SUGGESTION_LIMIT = 5;

export class UnknownIconError extends RangeError {
  constructor(message) {
    super(message);
    this.name = "UnknownIconError";
    this.technicalIssueKind = "icon";
  }
}

// A few logos soften their shading with SVG filters, which diagrams do not allow (no blur or glow). Dropping the filters
// leaves the logo itself: most look the same, a few (such as gemini or vite) lose a soft blend.
const withoutFilters = (body) => body.replace(/<filter\b[\s\S]*?<\/filter>/g, "").replace(/\sfilter="[^"]*"/g, "");

// An icon is usable only if it draws something and its markup passes the same safety check as a diagram body; the few
// logos that are empty upstream or use viewport-relative geometry are left out rather than loosening the check.
function isRenderable(body) {
  if (!body.trim()) return false;
  try {
    assertSafeBodySvg(`<svg width="24" height="24">${body}</svg>`);
    return true;
  } catch {
    return false;
  }
}

const drawnBody = (data) => withoutFilters(iconToSVG(data).body);

const renderableNames = new Map();

function namesOf(setId) {
  if (!renderableNames.has(setId)) {
    const indexed = loadPrebuiltIndex()?.[setId]?.names;
    if (Array.isArray(indexed)) {
      renderableNames.set(setId, indexed);
    } else {
      const { icons } = loadPack(setId);
      const names = Object.entries(icons.icons)
        .filter(([name, icon]) => !icon.hidden && isRenderable(drawnBody(getIconData(icons, name))))
        .map(([name]) => name)
        .sort();
      renderableNames.set(setId, names);
    }
  }
  return renderableNames.get(setId);
}

// Names compare without hyphens and without the "dot" some sets spell out (nextdotjs for Next.js).
const compact = (name) => name.replaceAll("-", "").replaceAll("dot", "");

// For a name that is close but wrong (mongodb instead of mongodb-light, githubactions instead of github-actions, nextjs
// instead of nextdotjs), the names a repair can pick from.
function suggestionsFor(setId, name) {
  const base = compact(name.replace(/-(?:light|dark)$/, ""));
  const stem = (candidate) => compact(candidate.replace(/-(?:light|dark)$/, ""));
  const names = namesOf(setId);
  const exact = names.filter((candidate) => stem(candidate) === base);
  const segments = name.split("-");
  const overlap = (candidate) => candidate.split("-").filter(segment => segments.includes(segment)).length;
  const near = names.filter((candidate) => stem(candidate) !== base && (stem(candidate).startsWith(base) || base.startsWith(stem(candidate)) || segments.includes(candidate)))
    .sort((left, right) => overlap(right) - overlap(left) || stem(right).length - stem(left).length || left.localeCompare(right));
  return [...exact, ...near].slice(0, SUGGESTION_LIMIT);
}

// Icon ids follow Iconify's "<set>:<name>" form, so designs name their pack explicitly and packs can coexist. palette
// marks icons drawn in their own colors, which ignore the caller's color.
export function resolveIcon(iconId) {
  const [, setId, name] = ICON_ID_PATTERN.exec(typeof iconId === "string" ? iconId : "") ?? [];
  const set = loadPack(setId);
  if (!set) throw new UnknownIconError(`Unknown icon: ${iconId}. Use "<set>:<name>" with a set from: ${ICON_SET_IDS.join(", ")}`);
  const data = getIconData(set.icons, name);
  if (!data) {
    const suggestions = suggestionsFor(setId, name);
    throw new UnknownIconError(`Unknown icon: ${iconId}${suggestions.length ? `; did you mean ${suggestions.map((suggestion) => `${setId}:${suggestion}`).join(", ")}?` : ""}`);
  }
  const { viewBox } = iconToSVG(data);
  const body = drawnBody(data);
  if (!isRenderable(body)) throw new RangeError(`Icon ${iconId} is empty or uses SVG features diagrams do not support`);
  return { body, viewBox, palette: Boolean(set.info.palette) };
}

// Gives every id in an icon's markup, and every reference to it, the prefix, so logos that define gradients or clip
// paths can appear together (or twice) in one SVG. The prefix must be stable, so the same diagram renders the same bytes.
export function scopeIconIds(body, prefix) {
  const ids = [...body.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id);
  return ids.reduce((scoped, id) => {
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return scoped
      .replace(new RegExp(`(\\sid=")${escaped}(")`, "g"), `$1${prefix}-${id}$2`)
      .replace(new RegExp(`(href="#)${escaped}(")`, "g"), `$1${prefix}-${id}$2`)
      .replace(new RegExp(`(url\\(['"]?#)${escaped}(['"]?\\))`, "g"), `$1${prefix}-${id}$2`);
  }, body);
}

export function describeIconSet(setId) {
  if (!ICON_PACKS[setId]) throw new RangeError(`Unknown icon set: ${setId}. Expected one of: ${ICON_SET_IDS.join(", ")}`);
  const indexed = loadPrebuiltIndex()?.[setId];
  if (indexed) {
    return { id: setId, title: indexed.title, version: indexed.version, license: indexed.license, palette: indexed.palette, use: ICON_PACKS[setId].use, names: indexed.names };
  }
  const set = loadPack(setId);
  return { id: setId, title: set.info.name, version: set.info.version, license: set.info.license.title, palette: Boolean(set.info.palette), use: ICON_PACKS[setId].use, names: namesOf(setId) };
}
