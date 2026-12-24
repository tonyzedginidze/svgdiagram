#!/usr/bin/env node
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { commandLine, diagnostic, normalizeLanguage, repairWarnings, usage } from "./messages/index.mjs";

const ROOT_DIR = fileURLToPath(new URL("..", import.meta.url));
const VERSION = JSON.parse(await readFile(resolve(ROOT_DIR, "package.json"), "utf8")).version;

const { t, command, rest } = commandLine(process.argv.slice(2));
const USAGE = usage(t, { version: VERSION });

class UsageError extends Error { name = "UsageError"; }

function parseJson(text, source) {
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new UsageError(t("badJson", { source, detail: error.message }));
  }
}

async function readStdin() {
  let text = "";
  for await (const chunk of process.stdin.setEncoding("utf8")) text += chunk;
  return text;
}

function singleId(positionals) {
  if (positionals.length !== 1) throw new UsageError(t("oneId"));
  return positionals[0];
}

async function runSearch({ positionals, values }) {
  const { listDesigns } = await import("../dist/sdk.js");
  const query = positionals.join(" ");
  const offset = values.offset === undefined ? 0 : Number(values.offset);
  if (!Number.isInteger(offset) || offset < 0) throw new UsageError(t("offset"));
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
    console.log(total ? t("remaining", { total, offset }) : t("empty"));
    return;
  }
  const end = offset + designs.length;
  console.log(`${offset + 1}–${end} / ${total}${end < total ? `  →  --offset ${end}` : ""}`);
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
  if (!positionals.length) throw new UsageError(t("iconQuery"));
  const { searchIcons } = await import("../dist/sdk.js");
  const query = positionals.join(" ");
  const found = searchIcons(query, { limit: 12 });
  if (values.json) {
    console.log(JSON.stringify(found, null, 2));
    return;
  }
  if (!found.icons.length) {
    console.log(t("noIcons", { query }));
    return;
  }
  for (const { id } of found.icons) console.log(id);
  for (const { id, title, use } of found.sets) console.log(`\n${id}: ${title} · ${t.language === "en" ? use : t(id)}`);
}

async function runRender({ positionals, values }) {
  if (!values.parameters) throw new UsageError(t("params"));
  if (!values.out) throw new UsageError(t("out"));
  const id = singleId(positionals);
  const fromStdin = values.parameters === "-";
  const parameters = parseJson(
    fromStdin ? await readStdin() : await readFile(values.parameters, "utf8"),
    fromStdin ? t("input") : values.parameters,
  );
  const { renderDiagram } = await import("../dist/sdk.js");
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
  const warnings = repairWarnings(t, output.repairs);
  if (warnings) console.error(warnings);
  if (values.out === "-") {
    process.stdout.write(output.svg);
    return;
  }
  const file = resolve(values.out);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, output.svg, "utf8");
  console.log(t("saved", { file, width: output.width, height: output.height, bytes: Buffer.byteLength(output.svg, "utf8") }));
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
  if (!positionals.length) throw new UsageError(t("checkIds"));
  const { existsSync } = await import("node:fs");
  const sourceLibraryDir = resolve(ROOT_DIR, "library");
  const distLibraryDir = resolve(ROOT_DIR, "dist", "library");

  if (!existsSync(sourceLibraryDir)) throw new UsageError(t("checkout"));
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
      if (vocabIssues.length) throw new Error(`${t("vocab")}:\n- ${vocabIssues.join("\n- ")}`);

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
      if (accepted.length) throw new Error(`${t("schema")}: ${accepted.join(", ")}`);

      let renders = 0;
      for (const fixture of fixtures) {
        for (const appearance of APPEARANCE_IDS) {
          for (const fontId of FONT_IDS) {
            const content = await renderStableWithDefinition(definition, fixture.parameters, {
              theme: resolveTheme({ appearance }),
              fontId,
            });
            const { svg } = await composeDiagram(content);
            if (!svg.startsWith("<svg")) throw new Error(t("badSvg", { fixture: fixture.id, appearance, fontId }));
            renders += 1;
          }
        }
      }
      console.log(t("passed", { id, fixtures: fixtures.length, renders }));
    } catch (error) {
      failed += 1;
      console.error(`${t("failed")} ${id}: ${error.message}`);
    }
  }

  if (failed) process.exit(1);
}

const COMMANDS = {
  search: { run: runSearch, options: { language: { type: "string" }, category: { type: "string" }, offset: { type: "string" }, json: { type: "boolean" } } },
  design: { run: runDesign, options: { language: { type: "string" }, example: { type: "boolean" } } },
  icons: { run: runIcons, options: { language: { type: "string" }, json: { type: "boolean" } } },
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
  check: { run: runCheck, options: { language: { type: "string" } } },
};

async function main() {
  if (!command || command === "-h" || command === "--help") {
    console.log(USAGE);
    return;
  }
  if (command === "-v" || command === "--version") {
    console.log(VERSION);
    return;
  }
  const spec = Object.hasOwn(COMMANDS, command) && COMMANDS[command];
  if (!spec) throw new UsageError(t("unknown", { command }));
  const parsed = parseArgs({ args: rest, options: { ...spec.options, help: { type: "boolean", short: "h" } }, allowPositionals: true });
  if (parsed.values.help) {
    console.log(USAGE);
    return;
  }
  normalizeLanguage(parsed.values);
  await spec.run(parsed);
}

main().catch((error) => {
  console.error(diagnostic(t, error));
  process.exitCode = error instanceof UsageError ? 2 : 1;
});
