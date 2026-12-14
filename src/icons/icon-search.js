import { describeIconSet, resolveIcon } from "./icon-sets.js";

// Designs draw UI icons from tabler and logos in their own colors from thesvg-color, so those are the sets to pick from.
const PICKER_SETS = ["tabler", "thesvg-color"];

function rank(name, normalized, tokens) {
  if (name === normalized) return 0;
  if (name.startsWith(normalized)) return 1;
  const segments = name.split("-");
  if (segments.some((word) => word.startsWith(normalized))) return 2;
  if (name.includes(normalized)) return 3;
  if (tokens.length > 1) {
    const matched = tokens.filter((token) => segments.some((word) => word.startsWith(token))).length;
    if (matched === tokens.length) return 4;
    if (matched > 0) return 5 + (tokens.length - matched);
  }
  return null;
}

const MAX_SVG_CACHE = 500;
const svgCache = new Map();

function iconSvg(id) {
  if (svgCache.has(id)) return svgCache.get(id);
  const { body, viewBox } = resolveIcon(id);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox.join(" ")}" width="24" height="24" color="#334155">${body}</svg>`;
  if (svgCache.size >= MAX_SVG_CACHE) svgCache.delete(svgCache.keys().next().value);
  svgCache.set(id, svg);
  return svg;
}

// Icons whose names match the query best first: exact, prefix, word prefix, substring, then multi-word token overlap.
export function searchIcons(query, limit = 12, { includeSvg = true } = {}) {
  const tokens = query.trim().toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  if (!tokens.length) return [];
  const normalized = tokens.join("-");
  const matches = PICKER_SETS.flatMap((setId) => describeIconSet(setId).names
    .map((name) => ({ id: `${setId}:${name}`, name, score: rank(name, normalized, tokens) }))
    .filter(({ score }) => score !== null));
  matches.sort((left, right) => left.score - right.score || left.name.length - right.name.length || left.id.localeCompare(right.id));
  return matches.slice(0, limit).map(({ id }) => (includeSvg ? { id, svg: iconSvg(id) } : { id }));
}
