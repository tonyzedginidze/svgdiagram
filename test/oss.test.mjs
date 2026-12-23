import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import {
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

describe("svgdiagram SDK", () => {
  test("lists 25 featured starter designs by default and searches full catalog", async () => {
    const starters = await listDesigns();
    assert.equal(starters.total, FEATURED_DESIGN_IDS.length);
    assert.equal(starters.designs.length, 25);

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

  test("every language supports its own search terms and a working example in every category", { timeout: 120000 }, async () => {
    const id = "swot-quadrant-letter-badges-bullets";
    const original = await getDesign(id);
    for (const language of LANGUAGE_TAGS.filter(tag => tag !== "en")) {
      const query = localizedCategoryName("flowchart", language);
      const ranked = await listDesigns({ query, language });
      assert.ok(ranked.designs[0].categories.includes("flowchart"), language + " " + query);
      const detail = await getDesign(id, { language });
      assert.notEqual(detail.design.title, original.design.title);
      assert.deepEqual(detail.parameterSchema, original.parameterSchema);
      for (const design of LOCALIZED_DESIGNS) {
        const parameters = localizedExample(design, language);
        assert.ok(parameters?.title, language + " " + design);
        const rendered = await renderDiagram({ design, parameters, language });
        assert.ok(rendered.svg.includes('lang="' + language + '"'));
        assert.ok(Buffer.byteLength(rendered.svg) <= 2000000);
        assert.deepEqual(rendered.repairs, []);
        const visible = rendered.svg.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ");
        assert.doesNotMatch(visible, /Schematic (shape|areas)|Equal-width periods|Very negative|Ordinal feelings|LEG 1/);
        if (language === "zh-Hans" || language === "ja") {
          assert.doesNotMatch(visible, /\b(VS|Total|ONLY|SHARED|to)\b/);
        }
      }
    }
    assert.deepEqual((await getDesign(id)).example, original.example);
    assert.deepEqual((await getDesign(id, { language: "zh-CN" })).example, localizedExample(id, "zh-Hans"));
    assert.equal((await listDesigns({ query: "不存在的图形类型甲乙丙" })).total, 0);
    await assert.rejects(getDesign(id, { language: "xx" }), /Unsupported language/);
    await assert.rejects(renderDiagram({ design: id, parameters: original.example, title: "𰻞𰻞面" }), /title.*U\+30EDE/);
  });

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
  test("CLI search, design, icons, and render work cleanly under Node", async () => {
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

  test("Chinese CLI JSON pipes directly into render, including punctuation and embedded faces", () => {
    const design = "swot-quadrant-letter-badges-bullets";
    const run = (args, input) => execFileSync(process.execPath, [CLI, ...args], { encoding: "utf8", input });
    const data = run(["design", design, "--language", "zh-Hans", "--example"]);
    assert.equal(JSON.parse(data).strengths.points[0], "老顾客多");
    const svg = run(["render", design, "--parameters", "-", "--caption", "Q4（2026）毛利率 12.5%", "--out", "-"], data);
    assert.ok(svg.startsWith("<svg"));
    assert.match(svg, /lang="zh-Hans"/);
    assert.ok(svg.includes("Q4（2026）毛利率 12.5%"));
    assert.ok(svg.includes("老顾客多"));
    assert.ok(svg.includes("data:font/woff2;base64,"));
    const repaired = spawnSync(process.execPath, [CLI, "render", design, "--parameters", "-", "--out", "-"], {
      encoding: "utf8", input: data.replace("老顾客多", "老顾客多★"),
    });
    assert.equal(repaired.status, 0);
    assert.ok(repaired.stdout.startsWith("<svg"));
    assert.match(repaired.stderr, /unsupported characters were changed in strengths\.points\[0\]/);
    const results = JSON.parse(run(["search", "系统架构图", "--language", "zh-Hans", "--json"]));
    assert.ok(results.designs[0].categories.includes("architecture"));
    assert.match(results.designs[0].title, /\p{Script=Han}/u);
  });

  test("stdio MCP server handles initialize, tools/list, and all 4 tool calls including outPath", async () => {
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
      child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })}\n`);

      const tools = await call(2, "tools/list", {});
      const names = tools.result.tools.map((tool) => tool.name).sort();
      assert.deepEqual(names, ["find_diagram_icons", "get_diagram_design", "list_diagram_designs", "render_diagram"]);

      const list = await call(3, "tools/call", { name: "list_diagram_designs", arguments: { query: "steps" } });
      assert.ok(list.result.structuredContent.total >= 1);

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
      const savedSvg = await readFile(outPath, "utf8");
      assert.ok(savedSvg.startsWith("<svg"));
      const localized = await call(7, "tools/call", {
        name: "get_diagram_design", arguments: { design: "swot-quadrant-letter-badges-bullets", language: "zh-Hans" },
      });
      const { design: info, example: translated } = localized.result.structuredContent;
      assert.equal(translated.strengths.points[0], "老顾客多");
      const localizedPath = join(dir, "面包店.svg");
      const localizedRender = await call(8, "tools/call", {
        name: "render_diagram", arguments: { design: info.id, parameters: translated, language: "zh-Hans", outPath: localizedPath },
      });
      assert.equal(localizedRender.result.isError, undefined);
      assert.ok((await readFile(localizedPath, "utf8")).includes("老顾客多"));
      assert.equal(stderr.trim(), "", `unexpected stderr during MCP session: ${stderr}`);
    } finally {
      child.kill();
      await rm(dir, { recursive: true, force: true });
    }
  });
});
