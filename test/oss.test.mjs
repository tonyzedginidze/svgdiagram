import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { catalogText } from "../dist/library/localized-catalog.js";
import { verifyExamples } from "./render-examples.mjs";
import {
  DIAGRAM_LANGUAGES,
  FEATURED_DESIGN_IDS,
  LANGUAGE_TAGS,
  LOCALIZED_DESIGNS,
  localizedExample,
  localizedCategoryName,
  getDesign,
  listDesigns,
  renderDiagram,
  searchIcons,
} from "../dist/sdk.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const CLI = resolve(ROOT, "bin", "svgdiagram.js");
const quick = process.argv[2] === "--quick";
const regionalExamples = [
  ["id-ID", "id", "Ringkasan pendapatan"],
  ["zh-TW", "zh-Hant", "門市營收（第四季）"],
  ["vi-VN", "vi", "Tỷ lệ chuyển đổi"],
  ["ko-KR", "ko", "월별 매출 추이"],
  ["it-IT", "it", "Qualità della città"],
  ["nl-BE", "nl", "Groei in België"],
  ["tr-TR", "tr", "İş akışı ve dönüşüm"],
  ["pl-PL", "pl", "Sprzedaż usług w Łodzi"],
];


test("every supported language has a complete contributor guide and field reference", async () => {
  const read = path => readFile(join(ROOT, path), "utf8");
  const definitions = text => text.split("\n").filter(line => line.startsWith("| `")).map(line => {
    const [, name, type, meaning] = line.split("|").map(cell => cell.trim());
    assert.ok(name && type && meaning, line);
    return { name, type, meaning };
  });
  const english = await read("docs/vocabulary.md");
  const contribution = await read("CONTRIBUTING.md");
  const expected = definitions(english);
  assert.ok(expected.length > 0);
  for (const tag of LANGUAGE_TAGS.filter(tag => tag !== "en")) {
    const guide = await read(`docs/${tag}.md`);
    const instructions = await read(`docs/${tag}/contributing.md`);
    const entries = definitions(await read(`docs/${tag}/vocabulary.md`));
    for (const [source, file] of [[english, "vocabulary.md"], [contribution, "contributing.md"]]) {
      const link = `/${tag}/${file})`;
      assert.ok(source.includes(link) && guide.includes(link), link);
    }
    assert.ok(instructions.includes("npm run check") && instructions.includes("--language " + tag), tag);
    assert.equal(entries.length, expected.length, tag);
    for (const [i, entry] of entries.entries()) {
      const original = expected[i];
      const row = `${tag} ${original.name}`;
      assert.equal(entry.name, original.name, row);
      assert.equal(entry.type, original.type, row);
      assert.notEqual(entry.meaning, original.meaning, row);
    }
  }
});

describe("svgdiagram SDK", () => {
  test("lists the full catalog with featured designs on the first page", async () => {
    const starters = await listDesigns();
    assert.equal(starters.total, LOCALIZED_DESIGNS.length);
    assert.deepEqual(starters.designs.map(({ id }) => id), FEATURED_DESIGN_IDS);
    const ids = [];
    for (let offset = 0; offset < starters.total; offset += 25) {
      const { designs, total } = await listDesigns({ offset, language: "zh-Hans" });
      assert.equal(total, starters.total);
      assert.equal(designs.length, Math.min(25, total - offset));
      ids.push(...designs.map(({ id }) => id));
    }
    assert.deepEqual(ids.sort(), [...LOCALIZED_DESIGNS].sort());
    assert.deepEqual(await listDesigns({ offset: starters.total }), { designs: [], total: starters.total });
  });

  test("matches categories and search words across the full catalog", async () => {
    const arch = await listDesigns({ category: "architecture", limit: 100 });
    assert.ok(arch.total >= 15, `expected >= 15 architecture templates, got ${arch.total}`);

    const ranked = await listDesigns({ query: "isometric architecture" });
    assert.ok(ranked.total >= 1);
    assert.ok(ranked.designs[0].id.includes("architecture"));
  });

  test("returns schema, guidance, canonical example, and strips color options", async () => {
    const info = await getDesign("architecture-layered-bands-logo-service-cards");
    assert.equal(info.design.id, "architecture-layered-bands-logo-service-cards");
    assert.equal(typeof info.guidance, "string");
    assert.ok(info.parameterSchema?.properties);
    assert.ok(info.example && typeof info.example === "object");
    for (const spec of Object.values(info.design.options)) {
      assert.ok(!["color", "colors"].includes(spec.type), `color option leaked: ${spec.type}`);
    }
  });

  test("localized search, schemas, aliases and caller text stay independent", async () => {
    const id = "swot-quadrant-letter-badges-bullets";
    const original = await getDesign(id);
    for (const language of LANGUAGE_TAGS.filter(tag => tag !== "en")) {
      const query = localizedCategoryName("flowchart", language);
      const ranked = await listDesigns({ query, language });
      assert.ok(ranked.designs[0].categories.includes("flowchart"), language + " " + query);
      const detail = await getDesign(id, { language });
      const first = await getDesign(ranked.designs[0].id, { language });
      for (const field of ["title", "description", "usageNote"]) {
        assert.notEqual(detail.design[field], original.design[field]);
        assert.equal(first.design[field], ranked.designs[0][field]);
      }
      assert.deepEqual(detail.parameterSchema, original.parameterSchema);
      const shape = detail.design.options.cardShape;
      assert.notEqual(shape.label, original.design.options.cardShape.label);
      assert.deepEqual(shape.choices, original.design.options.cardShape.choices);
      assert.deepEqual(Object.keys(shape.choiceLabels), shape.choices);
      assert.equal(shape.default, original.design.options.cardShape.default);
    }
    assert.deepEqual((await getDesign(id)).example, original.example);
    assert.deepEqual((await getDesign(id, { language: "zh-CN" })).example, localizedExample(id, "zh-Hans"));
    assert.equal((await listDesigns({ query: "不存在的图形类型甲乙丙" })).total, 0);
    await assert.rejects(getDesign(id, { language: "xx" }), /Unsupported language/);
    for (const key of ["__title", "__caption"]) {
      await assert.rejects(renderDiagram({ design: id, parameters: { ...original.example, [key]: "Override" }, caption: false }), { code: "invalid_parameters" });
    }
    await assert.rejects(renderDiagram({ design: id, parameters: original.example, title: "𰻞𰻞面" }), /title.*U\+30EDE/);
  });

  test("compares visible headings in the drawing language without changing customer text", async () => {
    const design = "comparison-laced-eyelet-pairs";
    const { example } = await getDesign(design, { language: "tr" });
    const draw = (language, leftLabel, rightLabel) =>
      renderDiagram({ design, language, parameters: { ...example, leftLabel, rightLabel } });
    const duplicate = { code: "invalid_parameters", message: /column headings must be different/ };
    const [distinct] = await Promise.all([
      draw("tr-TR", "i", "I"),
      assert.rejects(draw("en", "i", "I"), duplicate),
      assert.rejects(draw("tr", "Yıl", "YIL"), duplicate),
      assert.rejects(draw("tr-TR", "iz", "I\u0307Z"), duplicate),
      assert.rejects(draw("pl", "Łódź", "Ło\u0301dz\u0301"), duplicate),
    ]);
    assert.deepEqual(distinct.repairs, []);
    assert.match(distinct.svg, />İ</);
    assert.match(distinct.svg, />I</);
  });

  for (const language of LANGUAGE_TAGS.filter(tag => tag !== "en")) {
    test(`matches every ${language} catalog file to the full set of published IDs`, async () => {
      const { titles, templates, examples: exampleTitles } = await catalogText(language);
      const examples = JSON.parse(await readFile(resolve(ROOT, "dist", "library", "examples", `${language}.json`), "utf8"));
      const ids = [...LOCALIZED_DESIGNS].sort();
      for (const [name, entries] of Object.entries({ titles, templates, exampleTitles, examples })) {
        assert.deepEqual(Object.keys(entries).sort(), ids, `${language} ${name}`);
      }
    });

    if (!quick) {
      test(`renders every published ${language} example offline without repairs`,
        { timeout: LOCALIZED_DESIGNS.length * 1_000 },
        () => verifyExamples(language, LOCALIZED_DESIGNS));
    }
  }

  test("searches tabler and thesvg-color icons quickly", () => {
    const started = performance.now();
    const db = searchIcons("database");
    const elapsed = performance.now() - started;
    assert.ok(db.icons.some((icon) => icon.id === "tabler:database"));
    assert.ok(db.sets.length >= 1);
    assert.ok(elapsed < 500, `icon search too slow: ${elapsed.toFixed(1)}ms`);

    const pg = searchIcons("postgresql");
    assert.ok(pg.icons.some((icon) => icon.id === "thesvg-color:postgresql"));
  });

  test("renders standard, ELK graph, isometric, geographic map, and D3 templates locally", async () => {
    const samples = [
      "steps-left-rail-numbered-icon-cards",
      "architecture-dependency-graph-labeled-links-logo-nodes",
      "architecture-isometric-zone-platforms-service-blocks",
      "venn-two-circles-exclusive-shared-lists",
    ];
    for (const id of samples) {
      const { example } = await getDesign(id);
      const rendered = await renderDiagram({ design: id, parameters: example });
      assert.ok(rendered.svg.startsWith("<svg"), `${id} did not produce SVG`);
      assert.ok(rendered.width > 0 && rendered.height > 0);
      assert.ok(!rendered.svg.includes("Made with svgdiagram.ai"), "default caption must be off");
    }

    const mapList = await listDesigns({ category: "map", limit: 5 });
    assert.ok(mapList.total >= 1, "expected at least one map template");
    const mapId = mapList.designs[0].id;
    const mapInfo = await getDesign(mapId);
    const mapRendered = await renderDiagram({ design: mapId, parameters: mapInfo.example });
    assert.ok(mapRendered.svg.startsWith("<svg"), `map ${mapId} did not produce SVG`);
  });

  test("supports dark appearance, transparent background, custom palette, caption, and parameter repair", async () => {
    const id = "steps-left-rail-numbered-icon-cards";
    const { example } = await getDesign(id);
    const mutated = structuredClone(example);
    mutated.steps[0].title = "Plan → Ship";
    mutated.steps[0].icon = "tabler:nonexistent-icon-xyz";

    const rendered = await renderDiagram({
      design: id,
      parameters: mutated,
      appearance: "dark",
      background: "transparent",
      palette: ["#2563eb", "#10b981"],
      caption: "Generated in CI",
    });
    assert.ok(rendered.svg.startsWith("<svg"));
    assert.ok(rendered.svg.includes("Generated in CI"));
    assert.ok(rendered.repairs.some((repair) => repair.to === "Plan -> Ship"));
    assert.ok(rendered.repairs.some((repair) => repair.to === "tabler:point"));
  });
});

describe("svgdiagram CLI & stdio MCP", () => {
  test("CLI catalogs, usage, empty results and diagnostics cover every language", { timeout: 90000 }, async () => {
    const folder = resolve(ROOT, "bin", "messages");
    const dictionary = async tag => JSON.parse(await readFile(join(folder, tag + ".json"), "utf8"));
    const english = await dictionary("en");
    const files = (await readdir(folder)).filter(f => f.endsWith(".json"));
    assert.deepEqual(files.sort(), LANGUAGE_TAGS.map(tag => tag + ".json").sort());
    const placeholders = value => (value.match(/\{\w+\}/g) ?? []).sort();
    const cli = (...args) => spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
    assert.equal(cli("search", "--language", "invalid").status, 1);
    assert.equal(cli("search", "--offset", "-5").status, 1);
    assert.equal(cli("search", "--offset=-5").status, 2);
    for (const language of LANGUAGE_TAGS) {
      const copy = await dictionary(language);
      assert.deepEqual(Object.keys(copy).sort(), Object.keys(english).sort());
      for (const [key, text] of Object.entries(copy)) {
        assert.ok(text.trim(), language + " " + key);
        assert.deepEqual(placeholders(text), placeholders(english[key]), language + " " + key);
      }
      const help = cli("--language", language, "--help");
      assert.equal(help.status, 0, help.stderr);
      assert.ok(help.stdout.includes(copy.title));
      assert.ok(help.stdout.includes(copy.render));
      assert.ok(help.stdout.includes("search SWOT --language " + language));
      const empty = cli("search", "zxqjwptznonexistent", "--language=" + language);
      assert.equal(empty.status, 0, empty.stderr);
      assert.equal(empty.stdout.trim(), copy.empty);
      const invalid = cli("render", "--language", language);
      assert.equal(invalid.status, 2);
      assert.equal(invalid.stdout, "");
      assert.equal(invalid.stderr.trim(), copy.params);
    }
  });

  test("localized repair diagnostics stay off stdout and exclude input text", { timeout: 30000 }, async () => {
    const design = "swot-quadrant-letter-badges-bullets";
    const source = structuredClone((await getDesign(design, { language: "zh-Hans" })).example);
    source.strengths.points[0] = "订阅用户忠诚★";
    const run = spawnSync(process.execPath, [CLI, "render", design, "--language", "zh-CN", "--parameters", "-", "--out", "-"], {
      encoding: "utf8", input: JSON.stringify(source),
    });
    assert.equal(run.status, 0, run.stderr);
    assert.ok(run.stdout.startsWith("<svg"));
    assert.ok(run.stdout.endsWith("</svg>"));
    assert.ok(run.stdout.includes("订阅用户忠诚"));
    assert.match(run.stderr, /strengths\.points\[0\].*不支持的字符/);
    assert.ok(!run.stderr.includes("订阅用户忠诚"));
  });

  test("CLI search lists the next page without requiring search words", async () => {
    const search = (...args) => execFileSync(process.execPath, [CLI, "search", "--language", "zh-Hans", "--offset", "25", ...args], { encoding: "utf8" });
    const page = await listDesigns({ language: "zh-Hans", offset: 25 });
    assert.deepEqual(JSON.parse(search("--json")), page);
    const text = search();
    assert.ok(text.includes(page.designs[0].title));
    assert.ok(text.startsWith(`26–50 / ${page.total}`));
    assert.match(text, /--offset 50/);
  });

  // Each CLI round trip below launches a fresh process, including font and catalog setup.
  test("CLI search, design, icons, and render work cleanly under Node", { timeout: 30_000 }, async () => {
    const searchOut = execFileSync(process.execPath, [CLI, "search", "architecture"], { encoding: "utf8" });
    assert.ok(searchOut.includes("architecture-"));

    const iconsOut = execFileSync(process.execPath, [CLI, "icons", "database"], { encoding: "utf8" });
    assert.ok(iconsOut.includes("tabler:database"));

    const designJson = JSON.parse(
      execFileSync(process.execPath, [CLI, "design", "steps-left-rail-numbered-icon-cards"], { encoding: "utf8" }),
    );
    assert.equal(designJson.design.id, "steps-left-rail-numbered-icon-cards");

    const dir = await mkdtemp(join(tmpdir(), "svgdiagram-cli-"));
    try {
      const outPath = join(dir, "steps.svg");
      const renderOut = execFileSync(
        process.execPath,
        [CLI, "render", "steps-left-rail-numbered-icon-cards", "--parameters", "-", "--out", outPath],
        { input: JSON.stringify(designJson.example), encoding: "utf8" },
      );
      assert.ok(renderOut.includes("Saved "));
      const svg = await readFile(outPath, "utf8");
      assert.ok(svg.startsWith("<svg"));
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  test("Chinese CLI JSON pipes directly into render, including punctuation and embedded faces", { timeout: 30_000 }, () => {
    const design = "swot-quadrant-letter-badges-bullets";
    const run = (args, input) => execFileSync(process.execPath, [CLI, ...args], { encoding: "utf8", input });
    const data = run(["design", design, "--language", "zh-Hans", "--example"]);
    assert.equal(JSON.parse(data).strengths.points[0], "订阅用户忠诚，六个月留存率达 70%");
    const svg = run(["render", design, "--parameters", "-", "--caption", "Q4（2026）毛利率 12.5%", "--out", "-"], data);
    assert.ok(svg.startsWith("<svg"));
    assert.match(svg, /lang="zh-Hans"/);
    assert.ok(svg.includes("Q4（2026）毛利率 12.5%"));
    assert.ok(svg.includes("订阅用户忠诚"));
    assert.ok(svg.includes("data:font/woff2;base64,"));
    const repaired = spawnSync(process.execPath, [CLI, "render", design, "--parameters", "-", "--out", "-"], {
      encoding: "utf8", input: data.replace("订阅用户忠诚，六个月留存率达 70%", "订阅用户忠诚，六个月留存率达 70%★"),
    });
    assert.equal(repaired.status, 0);
    assert.ok(repaired.stdout.startsWith("<svg"));
    assert.match(repaired.stderr, /unsupported characters were changed in strengths\.points\[0\]/);
    const results = JSON.parse(run(["search", "系统架构图", "--language", "zh-Hans", "--json"]));
    assert.ok(results.designs[0].categories.includes("architecture"));
    assert.match(results.designs[0].title, /\p{Script=Han}/u);
  });

  test("regional CLI aliases select complete examples and preserve typed captions", { timeout: 90_000 }, () => {
    const design = "swot-quadrant-letter-badges-bullets";
    for (const [region, language, caption] of regionalExamples) {
      const input = execFileSync(process.execPath, [
        CLI, "design", design, "--language", region, "--example",
      ], { encoding: "utf8" });
      assert.deepEqual(JSON.parse(input), localizedExample(design, language));
      assert.deepEqual(localizedExample(design, region), localizedExample(design, language));
      const svg = execFileSync(process.execPath, [
        CLI, "render", design, "--language", region, "--parameters", "-", "--caption", caption, "--out", "-",
      ], { encoding: "utf8", input, maxBuffer: 2_000_000 });
      assert.ok(svg.startsWith("<svg"), region);
      assert.ok(svg.includes('lang="' + language + '"'), region);
      assert.ok(svg.includes(caption), region);
    }
  });

  test("stdio MCP server handles initialize, tools/list, and all 4 tool calls including outPath", { timeout: 60_000 }, async () => {
    const dir = await mkdtemp(join(tmpdir(), "svgdiagram-mcp-"));
    const outPath = join(dir, "mcp-diagram.svg");
    const child = spawn(process.execPath, [CLI, "mcp"], { stdio: ["pipe", "pipe", "pipe"] });
    let buffer = "";
    const pending = new Map();

    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      buffer += chunk;
      let newline;
      while ((newline = buffer.indexOf("\n")) !== -1) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        if (!line) continue;
        const message = JSON.parse(line);
        if (pending.has(message.id)) {
          pending.get(message.id)(message);
          pending.delete(message.id);
        }
      }
    });

    let stderr = "";
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk) => { stderr += chunk; });

    const call = (id, method, params) => new Promise((resolvePromise, rejectPromise) => {
      const timer = setTimeout(() => rejectPromise(new Error(`MCP timeout for ${method}; stderr: ${stderr}`)), 15000);
      pending.set(id, (msg) => { clearTimeout(timer); resolvePromise(msg); });
      child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id, method, params })}\n`);
    });

    try {
      const init = await call(1, "initialize", {
        protocolVersion: "2025-11-25",
        capabilities: {},
        clientInfo: { name: "oss-test", version: "1.0.0" },
      });
      assert.equal(init.result.serverInfo.name, "svgdiagram");
      assert.equal(init.result.serverInfo.version, JSON.parse(await readFile(join(ROOT, "package.json"), "utf8")).version);
      for (const tag of LANGUAGE_TAGS) {
        assert.ok(init.result.instructions.includes(`${DIAGRAM_LANGUAGES[tag]} (${tag})`), tag);
      }
      child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })}\n`);

      const tools = await call(2, "tools/list", {});
      const names = tools.result.tools.map((tool) => tool.name).sort();
      assert.deepEqual(names, ["find_diagram_icons", "get_diagram_design", "list_diagram_designs", "render_diagram"]);

      const list = await call(3, "tools/call", { name: "list_diagram_designs", arguments: { query: "steps" } });
      assert.ok(list.result.structuredContent.total >= 1);
      const page = { language: "zh-Hans", offset: 25 };
      const next = await call(30, "tools/call", { name: "list_diagram_designs", arguments: page });
      assert.deepEqual(next.result.structuredContent, await listDesigns(page));

      const missing = await call(31, "tools/call", {
        name: "get_diagram_design", arguments: { design: "not-an-id", language: "zh-Hans" },
      });
      assert.equal(missing.result.isError, true);
      assert.match(missing.result.content[0].text, /找不到该模板/);
      const icons = await call(4, "tools/call", { name: "find_diagram_icons", arguments: { query: "database" } });
      assert.ok(icons.result.structuredContent.icons.some((icon) => icon.id === "tabler:database"));

      const design = await call(5, "tools/call", {
        name: "get_diagram_design",
        arguments: { design: "steps-left-rail-numbered-icon-cards" },
      });
      const example = design.result.structuredContent.example;

      const rendered = await call(6, "tools/call", {
        name: "render_diagram",
        arguments: { design: "steps-left-rail-numbered-icon-cards", parameters: example, outPath },
      });
      assert.equal(rendered.result.isError, undefined);
      assert.equal(rendered.result.structuredContent.path, outPath);
      assert.ok(rendered.result.content[0].text.includes(outPath));
      const savedSvg = await readFile(outPath, "utf8");
      assert.ok(savedSvg.startsWith("<svg"));
      const localized = await call(7, "tools/call", {
        name: "get_diagram_design", arguments: { design: "swot-quadrant-letter-badges-bullets", language: "zh-Hans" },
      });
      const { design: info, example: translated } = localized.result.structuredContent;
      assert.equal(translated.strengths.points[0], "订阅用户忠诚，六个月留存率达 70%");
      const localizedPath = join(dir, "订阅服务.svg");
      const localizedRender = await call(8, "tools/call", {
        name: "render_diagram", arguments: { design: info.id, parameters: translated, language: "zh-Hans", outPath: localizedPath },
      });
      assert.equal(localizedRender.result.isError, undefined);
      assert.equal(localizedRender.result.structuredContent.path, localizedPath);
      assert.ok(localizedRender.result.content[0].text.includes(localizedPath));
      assert.ok(localizedRender.result.content[0].text.includes("已保存"));
      assert.ok((await readFile(localizedPath, "utf8")).includes("订阅用户忠诚"));
      let requestId = 20;
      for (const [, language, caption] of regionalExamples) {
        const response = await call(requestId++, "tools/call", {
          name: "get_diagram_design", arguments: { design: info.id, language },
        });
        const { example: parameters } = response.result.structuredContent;
        assert.deepEqual(parameters, localizedExample(info.id, language));
        const file = join(dir, language + ".svg");
        const output = await call(requestId++, "tools/call", {
          name: "render_diagram", arguments: { design: info.id, parameters, language, caption, outPath: file },
        });
        assert.equal(output.result.isError, undefined);
        const details = output.result.structuredContent;
        const svg = await readFile(file, "utf8");
        assert.ok(svg.includes('lang="' + language + '"') && svg.includes(caption), language);
        assert.equal(details.bytes, Buffer.byteLength(svg));
        assert.deepEqual(details.repairs, []);
        const copy = JSON.parse(await readFile(join(ROOT, "bin", "messages", language + ".json"), "utf8"));
        const saved = copy.saved.replace(/\{(\w+)\}/g, (_, key) => key === "file" ? file : details[key]);
        assert.equal(output.result.content[0].text, saved);
      }
      assert.equal(stderr.trim(), "", `unexpected stderr during MCP session: ${stderr}`);
    } finally {
      child.kill();
      await rm(dir, { recursive: true, force: true });
    }
  });
});
