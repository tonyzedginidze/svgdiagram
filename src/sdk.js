import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { designTitles, withLocalizedTitles } from "./library/localized-titles.js";
import { diagramLanguage } from "./library/diagram-languages.js";
import { localizedExample } from "./library/localized-examples.js";
import { assertDrawableText } from "./stable/parameter-validation.js";
export { DIAGRAM_LANGUAGES, LANGUAGE_TAGS } from "./library/diagram-languages.js";
export { localizedCategoryName } from "./library/design-search.js";
export { LOCALIZED_DESIGNS, localizedExample } from "./library/localized-examples.js";
import { DESIGN_CATEGORY_IDS } from "./library/design-categories.js";
import { listDesigns as listCatalogDesigns, loadStableDefinition } from "./library/design-library.js";
import { rankDesigns } from "./library/design-search.js";
import { FEATURED_DESIGN_IDS } from "./library/featured-designs.js";
import { FONT_IDS } from "./fonts/font-families.js";
import { describeIconSet } from "./icons/icon-sets.js";
import { searchIcons as findIcons } from "./icons/icon-search.js";
import { APPEARANCE_IDS } from "./themes/themes.js";
import { FALLBACK_ICON, repairParameters, textRepairNotice } from "./stable/parameter-repair.js";
import { renderSourceDiagram } from "./export/source-diagram.js";

export const DEFAULT_LIBRARY_DIRECTORY = fileURLToPath(new URL("./library", import.meta.url));
export const STYLE_IDS = Object.freeze(["clean", "mono", "color"]);
export { APPEARANCE_IDS, DESIGN_CATEGORY_IDS, FALLBACK_ICON, FEATURED_DESIGN_IDS, FONT_IDS, textRepairNotice };

const LIST_LIMIT = 25;
const PALETTE_OPTION_TYPES = ["color", "colors"];
const MAX_REQUEST_LENGTH = 32768;

const summaryOf = ({ id, title, localizedTitle, description, usageNote, categories }) => ({ id, title: localizedTitle ?? title, description, usageNote, categories });

function featuredFirst(designs) {
  const featured = new Set(FEATURED_DESIGN_IDS);
  return [
    ...FEATURED_DESIGN_IDS.map((id) => designs.find((design) => design.id === id)).filter(Boolean),
    ...designs.filter((design) => !featured.has(design.id)),
  ];
}

function publicOptions(options = {}) {
  return Object.fromEntries(Object.entries(options).filter(([, spec]) => !PALETTE_OPTION_TYPES.includes(spec.type)));
}

function formatIconSet(id) {
  const metadata = describeIconSet(id);
  const use = id === "thesvg-color"
    ? "brand logos in their own colors; use the -light variant when a logo has -light and -dark variants (thesvg-color:postgresql, thesvg-color:github-light)"
    : metadata.use;
  return { id, title: metadata.title, use };
}

export async function listDesigns({ query = "", category, offset = 0, limit = LIST_LIMIT, language, libraryDirectory = DEFAULT_LIBRARY_DIRECTORY } = {}) {
  const all = (await listCatalogDesigns({ libraryDirectory })).filter((design) => design.stableCapable);
  const ordered = withLocalizedTitles(featuredFirst(all), await designTitles(language));
  const inCategory = category
    ? [
        ...ordered.filter((design) => design.categories[0] === category),
        ...ordered.filter((design) => design.categories[0] !== category && design.categories.includes(category)),
      ]
    : ordered;
  const trimmed = String(query ?? "").trim();
  const matches = !trimmed && !category
    ? ordered.slice(0, FEATURED_DESIGN_IDS.length)
    : rankDesigns(inCategory, trimmed);
  const start = Math.max(0, Number.isInteger(offset) ? offset : 0);
  const count = Math.max(1, Math.min(200, Number.isInteger(limit) ? limit : LIST_LIMIT));
  return {
    designs: matches.slice(start, start + count).map(summaryOf),
    total: matches.length,
  };
}

export async function getDesign(id, { language, libraryDirectory = DEFAULT_LIBRARY_DIRECTORY } = {}) {
  const all = await listCatalogDesigns({ libraryDirectory });
  const record = all.find((entry) => entry.id === id);
  if (!record || !record.stableCapable) {
    throw Object.assign(new Error(`Unknown design: ${String(id)}. Use an exact design ID from listDesigns.`), { code: "unknown_design" });
  }
  const definition = await loadStableDefinition(id, { libraryDirectory });
  const canonicalPath = resolve(record.directory, "fixtures", "canonical.json");
  const rawExample = JSON.parse(await readFile(canonicalPath, "utf8"));
  const example = localizedExample(id, diagramLanguage(language)) ?? rawExample.parameters ?? rawExample;
  return {
    design: {
      ...summaryOf(record),
      title: (await designTitles(language))?.[id] ?? record.title,
      options: publicOptions(definition.options),
    },
    parameterSchema: definition.responseSchema,
    guidance: definition.systemInstruction,
    example,
  };
}

export function searchIcons(query, { limit = 12 } = {}) {
  const icons = findIcons(query, limit, { includeSvg: false }).map(({ id }) => ({ id, set: id.split(":")[0] }));
  const sets = [...new Set(icons.map((icon) => icon.set))].map(formatIconSet);
  return { icons, sets };
}

export async function renderDiagram(input, { libraryDirectory = DEFAULT_LIBRARY_DIRECTORY } = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw Object.assign(new TypeError("renderDiagram expects an options object with design and parameters."), { code: "invalid_parameters" });
  }
  const serialized = JSON.stringify(input);
  if (serialized.length > MAX_REQUEST_LENGTH) {
    throw Object.assign(new RangeError("Diagram content exceeds the request size limit."), { code: "invalid_parameters" });
  }
  const { design } = await getDesign(input.design, { libraryDirectory });
  const options = input.options ?? {};
  for (const name of Object.keys(options)) {
    if (!Object.hasOwn(design.options, name)) {
      throw Object.assign(
        new RangeError(`Unknown option ${name}. Use only the options the design lists, and set colors with palette.`),
        { code: "invalid_parameters" },
      );
    }
  }
  const { parameters: repaired, repairs } = repairParameters({
    ...(input.parameters ?? {}),
    ...(input.title !== undefined && { __title: input.title }),
    ...(typeof input.caption === "string" && { __caption: input.caption }),
  });
  const { __title, __caption, ...parameters } = repaired;
  const title = __title ?? parameters.title ?? "";
  const subtext = typeof parameters.subtext === "string" ? parameters.subtext : "";
  const caption = __caption ?? false;
  try {
    if (title) assertDrawableText(title, "title");
    if (caption) assertDrawableText(caption, "caption");
  } catch (error) {
    throw Object.assign(error, { code: "invalid_parameters" });
  }
  const text = {
    title: title || false,
    subtext: subtext || false,
    caption,
  };
  const output = await renderSourceDiagram(
    {
      design: design.id,
      font: input.font || "inter",
      language: diagramLanguage(input.language),
      style: input.style || "clean",
      appearance: input.appearance,
      background: input.background,
      palette: input.palette,
      options,
      libraryDirectory,
      export: { text },
    },
    { parameters, title, description: subtext },
  );
  return {
    svg: output.svg,
    width: output.width,
    height: output.height,
    design: design.id,
    title,
    repairs,
  };
}
