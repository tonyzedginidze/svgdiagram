import { DESIGN_CATEGORIES } from "./design-categories.js";

// A design matches when every word of the query appears in its id, title, description, usage note, or categories,
// whichever of them the caller's design summary carries.
export function designMatchesQuery(design, query) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const text = [design.id, design.title, design.description, design.usageNote, ...(design.categories ?? [])].filter(Boolean).join(" ").toLowerCase();
  return words.every((word) => text.includes(word));
}

const categoriesOf = (design) => DESIGN_CATEGORIES.filter(({ id }) => (design.categories ?? []).includes(id));

// A usageNote lists what a design is for followed by "Not for ..." exclusions; only the positive part describes it.
const positiveUsageNote = (note) => (note ?? "").split(/\.\s*Not\b|^\s*Not\b/i)[0];

// Where a query word counts: primary category and title name what the design is, category examples capture how people
// ask for it, and description/usageNote supply domain specifics (e.g. "AWS VPC").
const FIELD_WEIGHTS = [
  [(design) => design.categories?.[0], 6],
  [(design) => (design.categories ?? []).slice(1).join(" "), 4],
  [(design) => design.title, 4],
  [(design) => categoriesOf(design).map(({ examples }) => examples).join(" "), 3],
  [(design) => design.id, 2.5],
  [(design) => design.description, 1.5],
  [(design) => categoriesOf(design).map(({ description }) => description).join(" "), 1],
  [(design) => positiveUsageNote(design.usageNote), 1.5],
];

const STEM_LENGTH = 6;
const STOP_WORDS = new Set(["a", "an", "and", "as", "at", "by", "for", "from", "in", "is", "it", "of", "on", "or", "the", "to", "with"]);

// The words of a text reduced to what related forms share: no plural ending, and a long word cut to its opening
// letters, so "timelines" finds a timeline and "compare" a comparison.
function wordStems(text) {
  const words = (text ?? "").toLowerCase().split(/[^a-z0-9]+/).filter((word) => word && !STOP_WORDS.has(word));
  return new Set(words.map((word) => (word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word).slice(0, STEM_LENGTH)));
}

// The share of the best design's score a design needs to be listed, so a search does not trail off into designs that
// only share a common word with it.
const RELEVANCE_FLOOR = 0.4;

// The designs that answer a search written in free words, best first. A word counts by its strongest field plus a
// small bonus for repeating in others, weighted by rarity and how many query words matched, so matching every term
// (e.g. "aws vpc cloud") beats repeating one common word across title and prose. Equal designs keep their given order.
export function rankDesigns(designs, query) {
  const stems = [...wordStems(query)];
  if (!stems.length) return designs;
  const fields = designs.map((design) => FIELD_WEIGHTS.map(([read, weight]) => ({ stems: wordStems(read(design)), weight })));
  const weightOf = (design, stem) => {
    let max = 0;
    let sum = 0;
    for (const field of design) {
      if (field.stems.has(stem)) {
        if (field.weight > max) max = field.weight;
        sum += field.weight;
      }
    }
    return max + (sum - max) * 0.15;
  };
  const rarity = stems.map((stem) => {
    const carriers = fields.filter((design) => weightOf(design, stem)).length;
    return carriers ? Math.log(1 + designs.length / carriers) : 0;
  });
  const scored = designs.map((design, index) => {
    let score = 0;
    let matched = 0;
    for (let at = 0; at < stems.length; at++) {
      const weight = weightOf(fields[index], stems[at]);
      if (weight > 0) {
        matched++;
        score += rarity[at] * weight;
      }
    }
    const coverage = stems.length > 1 ? 0.5 + 0.5 * (matched / stems.length) : 1;
    return { design, score: score * coverage };
  });
  const best = Math.max(...scored.map(({ score }) => score));
  return scored
    .filter(({ score }) => score > 0 && score >= best * RELEVANCE_FLOOR)
    .sort((left, right) => right.score - left.score)
    .map(({ design }) => design);
}
