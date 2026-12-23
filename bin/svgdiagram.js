#!/usr/bin/env node
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const ROOT_DIR = fileURLToPath(new URL("..", import.meta.url));
const VERSION = JSON.parse(await readFile(resolve(ROOT_DIR, "package.json"), "utf8")).version;

const USAGE = `svgdiagram v${VERSION} - 1,073 local SVG diagram templates for AI agents and developers

Usage: svgdiagram <command> [options]

  search [words...] [--language <tag>] [--category <id>] [--offset <n>] [--json]
                                     Find designs, best match first. No arguments lists 25 starter designs.
  design <id> [--language <tag>] [--example]
                                     Print schema, guidance and example. --example prints only renderable JSON.
  icons <word...>                    Search supported icon and brand logo IDs.
  render <id> --parameters <file.json|-> --out <file.svg|->
         [--language en|zh-Hans|de|es|fr|pt-BR|ja] [--title <text>] [--style clean|mono|color] [--appearance light|dark]
         [--background transparent|#RRGGBB] [--font inter|source-sans-3|archivo|barlow-condensed]
         [--palette "#6366f1,#10b981"] [--options '{"name":"value"}'] [--caption <text>]
  mcp                                Start the local stdio MCP server (zero network, zero API key).
  check [id...]                      Validate templates and fixtures in a source checkout.

Examples:
  svgdiagram search architecture layers
  svgdiagram design architecture-layered-bands-logo-service-cards
  svgdiagram design swot-quadrant-letter-badges-bullets --language zh-Hans --example > bakery.json
  svgdiagram icons database
  svgdiagram render steps-left-rail-numbered-icon-cards --parameters data.json --out steps.svg
  svgdiagram mcp`;

class UsageError extends Error {}

function parseJson(text, source) {
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new UsageError(`${source} is not valid JSON: ${error.message}`);
  }
}

async function readStdin() {
  let text = "";
  for await (const chunk of process.stdin.setEncoding("utf8")) text += chunk;
  return text;
}

function singleId(positionals) {
  if (positionals.length !== 1) throw new UsageError("Give exactly one design ID.");
  return positionals[0];
}

async function runSearch({ positionals, values }) {
  const { listDesigns } = await import("../dist/sdk.js");
  const query = positionals.join(" ");
  const offset = values.offset === undefined ? 0 : Number(values.offset);
  if (!Number.isInteger(offset) || offset < 0) throw new UsageError("--offset takes a whole number, such as 25.");
  const found = await listDesigns({
    ...(query && { query }),
    language: values.language,
    ...(values.category && { category: values.category }),
    offset,
  });
  if (values.json) {
    console.log(JSON.stringify(found, null, 2));
    return;
  }
  const { designs, total } = found;
  if (!designs.length) {
    console.log(total ? `Only ${total} designs match; none are left at offset ${offset}.` : "No designs match. Describe the shape of the content in plain words, or list a category with --category.");
    return;
  }
  const singular = total === 1;
  const scope = query || values.category ? (singular ? "design matches" : "designs match") : (singular ? "starter design" : "starter designs");
  const shown = `${offset + 1} to ${offset + designs.length}`;
  console.log(total > designs.length ? `${total} ${scope}, best first; showing ${shown}.${offset + designs.length < total ? ` See more with --offset ${offset + designs.length}.` : ""}` : `${total} ${scope}.`);
  for (const { id, title, categories, usageNote } of designs) {
    console.log(`\n${id} [${categories.join(", ")}]\n  ${values.language ? title + "\n  " : ""}${usageNote}`);
  }
}

async function runDesign({ positionals, values }) {
  const { getDesign } = await import("../dist/sdk.js");
  const result = await getDesign(singleId(positionals), { language: values.language });
  console.log(JSON.stringify(values.example ? result.example : result, null, 2));
}

async function runIcons({ positionals, values }) {
  if (!positionals.length) throw new UsageError("Give a word to search icons for.");
  const { searchIcons } = await import("../dist/sdk.js");
  const query = positionals.join(" ");
  const found = searchIcons(query, { limit: 12 });
  if (values.json) {
    console.log(JSON.stringify(found, null, 2));
    return;
  }
  if (!found.icons.length) {
    console.log(`No icons match "${query}". Try one plainer word.`);
    return;
  }
  for (const { id } of found.icons) console.log(id);
  for (const { id, title, use } of found.sets) console.log(`\n${id}: ${title}, for ${use}`);
}

async function runRender({ positionals, values }) {
  if (!values.parameters) throw new UsageError("render needs --parameters <file.json|->.");
  if (!values.out) throw new UsageError("render needs --out <file.svg|->.");
  const id = singleId(positionals);
  const fromStdin = values.parameters === "-";
  const parameters = parseJson(
    fromStdin ? await readStdin() : await readFile(values.parameters, "utf8"),
    fromStdin ? "Standard input" : values.parameters,
  );
  const { FALLBACK_ICON, renderDiagram, textRepairNotice } = await import("../dist/sdk.js");
  const output = await renderDiagram({
    design: id,
    language: values.language,
    parameters,
    ...(values.title !== undefined && { title: values.title }),
    ...(values.style && { style: values.style }),
    ...(values.appearance && { appearance: values.appearance }),
    ...(values.background && { background: values.background }),
    ...(values.font && { font: values.font }),
    ...(values.palette && { palette: values.palette.split(",").map((color) => color.trim()).filter(Boolean) }),
    ...(values.options && { options: parseJson(values.options, "--options") }),
    ...(values.caption !== undefined && { caption: values.caption }),
  });
  const notice = textRepairNotice(output.repairs);
  if (notice) console.error(notice);
  const fallbackIcons = output.repairs.filter((repair) => repair.to === FALLBACK_ICON);
  if (fallbackIcons.length) {
    console.error(`Note: unknown icon(s) ${fallbackIcons.slice(0, 5).map(({ path, from }) => `${path} (${from})`).join(", ")} were replaced with ${FALLBACK_ICON}; run "svgdiagram icons <word>" for exact IDs.`);
  }
  if (values.out === "-") {
    process.stdout.write(output.svg);
    return;
  }
  const file = resolve(values.out);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, output.svg, "utf8");
  console.log(`Saved ${file} (${output.width} x ${output.height}, ${Buffer.byteLength(output.svg, "utf8")} bytes)`);
}

async function runMcp() {
  const { runStdioMcpServer } = await import("../dist/mcp.js");
  await runStdioMcpServer();
}

const fieldName = (path) => path.reduce((name, step) => (typeof step === "number" ? `${name}[${step}]` : name ? `${name}.${step}` : step), "");

function overLength(text, max) {
  let padded = text;
  while (padded.length <= max) padded += " more";
  return `${padded.slice(0, max)}x`;
}

function* schemaViolations(schema, value, path = []) {
  const violation = (rule, replace, target = path) => ({ rule: `${fieldName(target)} ${rule}`, path: target, replace });
  const types = Array.isArray(schema.type) ? schema.type : [schema.type];
  if (types.includes("string") && types.includes("null")) {
    for (const invalid of [false, 0, [], {}]) yield violation("outside nullable string types", () => invalid);
  }
  if (types.includes("object") && value && typeof value === "object" && !Array.isArray(value)) {
    for (const [key, property] of Object.entries(schema.properties ?? {})) {
      if (value[key] === undefined) continue;
      if (schema.required?.includes(key)) yield violation("left out", () => undefined, [...path, key]);
      yield* schemaViolations(property, value[key], [...path, key]);
    }
  } else if (types.includes("array") && Array.isArray(value) && value.length) {
    if (schema.maxItems !== undefined) {
      yield violation(`with more than ${schema.maxItems} items`, (items) => [...items, ...Array.from({ length: schema.maxItems + 1 - items.length }, () => structuredClone(items.at(-1)))]);
    }
    if (schema.minItems) yield violation(`with fewer than ${schema.minItems} items`, (items) => items.slice(0, schema.minItems - 1));
    if (schema.items) yield* schemaViolations(schema.items, value[0], [...path, 0]);
  } else if (types.includes("string") && typeof value === "string") {
    if (schema.maxLength !== undefined) yield violation(`longer than ${schema.maxLength} characters`, (text) => overLength(text, schema.maxLength));
    if (schema.enum) yield violation("outside its enum", () => "not-a-choice");
  } else if ((types.includes("number") || types.includes("integer")) && typeof value === "number") {
    if (schema.maximum !== undefined) yield violation(`above ${schema.maximum}`, () => schema.maximum + 1);
    if (schema.minimum !== undefined) yield violation(`below ${schema.minimum}`, () => schema.minimum - 1);
  }
}

function withViolation(parameters, { path, replace }) {
  const root = { parameters: structuredClone(parameters) };
  let parent = root;
  let key = "parameters";
  for (const step of path) {
    parent = parent[key];
    key = step;
  }
  const replaced = replace(parent[key]);
  if (replaced === undefined) delete parent[key];
  else parent[key] = replaced;
  return root.parameters;
}

async function runCheck({ positionals }) {
  if (!positionals.length) throw new UsageError("Give one or more design IDs to check, e.g. svgdiagram check <id>.");
  const { existsSync } = await import("node:fs");
  const sourceLibraryDir = resolve(ROOT_DIR, "library");
  const distLibraryDir = resolve(ROOT_DIR, "dist", "library");

  if (!existsSync(sourceLibraryDir)) throw new UsageError("The check command needs the full fixture set. Run it in a source checkout of https://github.com/tonyzedginidze/svgdiagram.");
  if (existsSync(resolve(ROOT_DIR, "scripts", "build.mjs"))) {
    const { buildDesign } = await import("../scripts/build.mjs");
    for (const id of positionals) {
      if (existsSync(resolve(sourceLibraryDir, id))) await buildDesign(id);
    }
  }

  const { composeDiagram } = await import("../dist/export/compose-diagram.js");
  const { FONT_IDS } = await import("../dist/fonts/font-families.js");
  const { assertCommonFixtures, validateFixture } = await import("../dist/library/design-fixtures.js");
  const { listDesignFixtures, loadStableDefinition, readDesignRecord } = await import("../dist/library/design-library.js");
  const { designVocabularyIssues, readDesignVocabulary } = await import("../dist/library/design-vocabulary.js");
  const { renderStableWithDefinition } = await import("../dist/stable/stable-renderer.js");
  const { APPEARANCE_IDS, resolveTheme } = await import("../dist/themes/themes.js");

  const vocabulary = readDesignVocabulary();
  let failed = 0;

  for (const id of positionals) {
    try {
      const fixtureRoot = existsSync(resolve(sourceLibraryDir, id)) ? sourceLibraryDir : distLibraryDir;
      await readDesignRecord(resolve(fixtureRoot, id));
      const definition = await loadStableDefinition(id, { libraryDirectory: distLibraryDir });
      const fixtures = await listDesignFixtures(id, { libraryDirectory: fixtureRoot });
      assertCommonFixtures(fixtures.map((fixture) => fixture.id), id);
      for (const fixture of fixtures) validateFixture(definition, fixture);

      const vocabIssues = designVocabularyIssues(definition, vocabulary);
      if (vocabIssues.length) throw new Error(`Vocabulary issues:\n- ${vocabIssues.join("\n- ")}`);

      const maximum = fixtures.find((fixture) => fixture.id === "maximum");
      const accepted = [];
      for (const violation of schemaViolations(definition.responseSchema, maximum.parameters)) {
        try {
          definition.validate(withViolation(maximum.parameters, violation));
          accepted.push(violation.rule);
        } catch {
          // Rejected as required by schema.
        }
      }
      if (accepted.length) throw new Error(`Validator accepted schema violations: ${accepted.join(", ")}`);

      let renders = 0;
      for (const fixture of fixtures) {
        for (const appearance of APPEARANCE_IDS) {
          for (const fontId of FONT_IDS) {
            const content = await renderStableWithDefinition(definition, fixture.parameters, {
              theme: resolveTheme({ appearance }),
              fontId,
            });
            const { svg } = await composeDiagram(content);
            if (!svg.startsWith("<svg")) throw new Error(`Invalid SVG output for ${fixture.id} (${appearance}/${fontId})`);
            renders += 1;
          }
        }
      }
      console.log(`PASS ${id} (${fixtures.length} fixtures, ${renders} renders verified)`);
    } catch (error) {
      failed += 1;
      console.error(`FAIL ${id}: ${error.message}`);
    }
  }

  if (failed) process.exit(1);
}

const COMMANDS = {
  search: { run: runSearch, options: { language: { type: "string" }, category: { type: "string" }, offset: { type: "string" }, json: { type: "boolean" } } },
  design: { run: runDesign, options: { language: { type: "string" }, example: { type: "boolean" } } },
  icons: { run: runIcons, options: { json: { type: "boolean" } } },
  render: {
    run: runRender,
    options: {
      parameters: { type: "string" },
      language: { type: "string" },
      out: { type: "string" },
      title: { type: "string" },
      style: { type: "string" },
      appearance: { type: "string" },
      background: { type: "string" },
      font: { type: "string" },
      palette: { type: "string" },
      options: { type: "string" },
      caption: { type: "string" },
    },
  },
  mcp: { run: runMcp, options: {} },
  check: { run: runCheck, options: {} },
};

async function main() {
  const [command, ...rest] = process.argv.slice(2);
  if (!command || command === "-h" || command === "--help") {
    console.log(USAGE);
    return;
  }
  if (command === "-v" || command === "--version") {
    console.log(VERSION);
    return;
  }
  const spec = COMMANDS[command];
  if (!spec) throw new UsageError(`Unknown command "${command}". Run "svgdiagram --help" for usage.`);
  const parsed = parseArgs({ args: rest, options: { ...spec.options, help: { type: "boolean", short: "h" } }, allowPositionals: true });
  if (parsed.values.help) {
    console.log(USAGE);
    return;
  }
  await spec.run(parsed);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(error instanceof UsageError ? 2 : 1);
});
