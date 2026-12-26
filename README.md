<p align="center">
  <img src="./assets/readme-hero.png" alt="svgdiagram - 1,073 SVG diagram templates for AI agents and developers" width="100%" />
</p>

<p align="center">
  <a href="./docs/zh-Hans.md">简体中文</a> ·
  <a href="./docs/de.md">Deutsch</a> ·
  <a href="./docs/es.md">Español</a> ·
  <a href="./docs/fr.md">Français</a> ·
  <a href="./docs/pt-BR.md">Português (Brasil)</a> ·
  <a href="./docs/ja.md">日本語</a> ·
  <a href="./docs/id.md">Bahasa Indonesia</a> ·
  <a href="./docs/zh-Hant.md">繁體中文</a> ·
  <a href="./docs/vi.md">Tiếng Việt</a> ·
  <a href="./docs/ko.md">한국어</a> ·
  <a href="./docs/it.md">Italiano</a> ·
  <a href="./docs/nl.md">Nederlands</a> ·
  <a href="./docs/tr.md">Türkçe</a> ·
  <a href="./docs/pl.md">Polski</a>
</p>

<h3 align="center">
  1,073 publication-grade SVG diagram templates your AI agent can render locally from JSON.
</h3>

<p align="center">
  Local CLI, stdio MCP server, Agent Skill, and JS SDK. Zero API keys. Zero browser. Zero network calls.
</p>

<p align="center">
  <a href="https://svgdiagram.ai"><img src="https://img.shields.io/badge/web%20editor-svgdiagram.ai-2563eb?style=flat-square" alt="svgdiagram.ai" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0%20%2B%20Free%20Outputs-16a34a?style=flat-square" alt="AGPL-3.0 with Free Outputs" /></a>
  <img src="https://img.shields.io/badge/templates-1%2C073-0f172a?style=flat-square" alt="1,073 Templates" />
  <img src="https://img.shields.io/badge/runtime-Node%2020.6%2B%20%7C%20Bun-334155?style=flat-square" alt="Node 20.6+ or Bun" />
  <img src="https://img.shields.io/badge/MCP-stdio%20ready-0284c7?style=flat-square" alt="MCP Ready" />
</p>

<p align="center">
  <a href="https://trustopensourcealternative.com/tool/svgdiagram">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://trustopensourcealternative.com/badge/svgdiagram-dark.svg" />
      <img src="https://trustopensourcealternative.com/badge/svgdiagram.svg" alt="SVG Diagram - Trust Audited Open Source" width="292" height="66" />
    </picture>
  </a>
</p>

<p align="center">
  <a href="#why-svgdiagram">Why</a> &middot;
  <a href="#languages-and-examples">Languages</a> &middot;
  <a href="#template-gallery">Gallery</a> &middot;
  <a href="#mcp-setup">MCP Setup</a> &middot;
  <a href="#agent-skill">Agent Skill</a> &middot;
  <a href="#cli">CLI</a> &middot;
  <a href="#javascript-sdk">JS SDK</a> &middot;
  <a href="#contributing">Contributing</a>
</p>

<p align="center">
  <sub>
    Also available on &nbsp;
    <a href="https://svgdiagram.ai"><img src="./assets/icons/web.svg" width="13" height="13" alt="" />&nbsp;svgdiagram.ai</a> &nbsp;&middot;&nbsp;
    <a href="https://marketplace.visualstudio.com/items?itemName=boringdystopia.svgdiagram"><img src="./assets/icons/vscode.svg" width="13" height="13" alt="" />&nbsp;VS Code</a> &nbsp;&middot;&nbsp;
    <a href="https://community.obsidian.md/plugins/svgdiagram"><img src="./assets/icons/obsidian.svg" width="13" height="13" alt="" />&nbsp;Obsidian</a> &nbsp;&middot;&nbsp;
    <a href="https://www.figma.com/community/plugin/1690874167414800723"><img src="./assets/icons/figma.svg" width="13" height="13" alt="" />&nbsp;Figma</a> &nbsp;&middot;&nbsp;
    <a href="https://chatgpt.com/plugins/plugin_asdk_app_6acfd788f49081918070f7044438cf0b"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/icons/chatgpt-dark.svg" /><img src="./assets/icons/chatgpt-light.svg" width="13" height="13" alt="" /></picture>&nbsp;ChatGPT</a> &nbsp;&middot;&nbsp;
    <a href="https://apps.microsoft.com/detail/9NL4T562L661"><img src="./assets/icons/windows.svg" width="13" height="13" alt="" />&nbsp;Windows</a>
  </sub>
</p>

---

## Why svgdiagram?

Coding agents are great at reading your codebase and writing structured JSON, and terrible at laying out raw SVG or making Mermaid diagrams look publication-ready.

`svgdiagram` flips the job: **your agent picks a template and writes the JSON content; deterministic layout code measures every word with real font metrics and renders a crisp, font-embedded SVG locally.**

Prefer a visual browser editor with no install? Browse, edit, and export all 1,073 templates for free with no account at **[svgdiagram.ai](https://svgdiagram.ai)**.

<p align="center">
  <img src="./assets/before-after.png" alt="Mermaid vs svgdiagram local render comparison" width="100%" />
</p>

- **1,073 curated templates** across 27 categories (architecture, layers, flowcharts, timelines, roadmaps, matrices, charts, funnels, cycles, org charts, mind maps, comparisons, anatomy, maps, and more).
- **100% local and deterministic** - runs in Node.js 20.6+ or Bun with zero network calls, zero API keys, and no headless Chrome required.
- **Real typography and icons** - measures every label against bundled fonts (`Inter`, `Source Sans 3`, `Archivo`, `Barlow Condensed`), embeds subsetted WOFF2 glyphs so SVGs look identical everywhere, and includes Tabler UI icons plus full-color tech brand logos (`thesvg-color`).
- **Light, dark, and transparent exports** - switch between `clean`, `mono`, and `color` styles, `light` or `dark` appearance, custom hex palettes, and transparent backgrounds in milliseconds.

---

## Languages and examples

Search the catalog in English, Simplified Chinese, German, Spanish, French, Brazilian Portuguese, Japanese, Indonesian, Traditional Chinese, Vietnamese, Korean, Italian, Dutch, Turkish or Polish. All 1,073 designs across 27 categories have editable examples, previews and SVG downloads in every language. Try the [Simplified Chinese SWOT analysis for Brightside](https://svgdiagram.ai/zh-hans/edit/swot-quadrant-letter-badges-bullets), [download every Chinese example as a ZIP](https://svgdiagram.ai/rest/v1/designs/pack.zip?language=zh-Hans) or render one locally.

Use Node.js 22 or later for installation. The `--allow-remote=root` flag lets npm fetch direct URL dependencies for this command. Review the URLs in your project first. On npm 12, use `npm ci --allow-remote=root` for a clean install from the lock file.

```bash
npm install --allow-remote=root https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz
npx svgdiagram-ai search "流程图" --language zh-Hans
npx svgdiagram-ai design swot-quadrant-letter-badges-bullets --language zh-Hans --example > brightside.json
npx svgdiagram-ai render swot-quadrant-letter-badges-bullets --language zh-Hans --parameters brightside.json --out brightside.svg
```

- `--example` prints just the parameters. Leave it off to see the schema, limits, and design options.
- Use `language` in the SDK or MCP, or `--language` in the CLI. The supported tags are `en`, `zh-Hans`, `de`, `es`, `fr`, `pt-BR`, `ja`, `id`, `zh-Hant`, `vi`, `ko`, `it`, `nl`, `tr` and `pl`. The SDK exposes `DIAGRAM_LANGUAGES`, `LANGUAGE_TAGS` and `LOCALIZED_DESIGNS`.
- In `design.options`, display `option.label` and `option.choiceLabels?.[value] ?? value`. Submit the original option keys and values from `choices`.
- The language selects catalog text, example content, built-in labels, dates, number formats and regional glyphs. Your input stays in its original language. Keep JSON keys, icon IDs and references intact. For shared Han characters, choose `zh-Hans` for Simplified Chinese, `zh-Hant` for Traditional Chinese, `ja` for Japanese or `ko` for Korean. With no language tag, kana indicate Japanese, Hangul indicates Korean and Bopomofo indicates Traditional Chinese. Han alone defaults to Simplified Chinese.
- The engine measures and embeds the Noto Sans SC, TC, JP or KR glyphs used by your text. Unsupported letters produce a field name and a Unicode code point. Check `repairs` in the SDK for symbol substitutions and icon corrections.

Thanks to [KakuSVG](https://github.com/lummmmpy/KakuSVG) for the [original CJK font work](https://github.com/tonyzedginidze/svgdiagram/issues/1). Noto Sans SC, TC, JP and KR are distributed under the [SIL Open Font License](./docs/Noto-OFL.txt).

## Template gallery

A small sample from the 1,073 templates bundled in `library/`:

<table>
  <tr>
    <td width="33%" align="center">
      <img src="./assets/gallery/architecture-isometric-zone-platforms-service-blocks.png" alt="Isometric architecture zones" /><br />
      <sub><code>architecture-isometric-zone-platforms-service-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <img src="./assets/gallery/architecture-layered-bands-logo-service-cards.png" alt="Layered architecture bands" /><br />
      <sub><code>architecture-layered-bands-logo-service-cards</code></sub>
    </td>
    <td width="33%" align="center">
      <img src="./assets/gallery/chart-isometric-prism-columns-exact-heights.png" alt="Isometric prism columns" /><br />
      <sub><code>chart-isometric-prism-columns-exact-heights</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <img src="./assets/gallery/comparison-isometric-balance-beam-weighted-blocks.png" alt="Isometric balance beam comparison" /><br />
      <sub><code>comparison-isometric-balance-beam-weighted-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <img src="./assets/gallery/cycle-synchronized-rings-shared-phase-seams.png" alt="Synchronized cycle rings" /><br />
      <sub><code>cycle-synchronized-rings-shared-phase-seams</code></sub>
    </td>
    <td width="33%" align="center">
      <img src="./assets/gallery/framework-radar-ring-quadrants-numbered-blips.png" alt="Radar ring quadrants" /><br />
      <sub><code>framework-radar-ring-quadrants-numbered-blips</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <img src="./assets/gallery/funnel-stacked-right-callouts.png" alt="Stacked funnel with callouts" /><br />
      <sub><code>funnel-stacked-right-callouts</code></sub>
    </td>
    <td width="33%" align="center">
      <img src="./assets/gallery/hub-orbit-rings-icon-satellites.png" alt="Hub orbit rings" /><br />
      <sub><code>hub-orbit-rings-icon-satellites</code></sub>
    </td>
    <td width="33%" align="center">
      <img src="./assets/gallery/matrix-wave-arc-bands-scored-vendors.png" alt="Wave arc matrix" /><br />
      <sub><code>matrix-wave-arc-bands-scored-vendors</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <img src="./assets/gallery/matrix-risk-likelihood-impact-graded-cells-keyed-risks.png" alt="Risk likelihood impact matrix" /><br />
      <sub><code>matrix-risk-likelihood-impact-graded-cells-keyed-risks</code></sub>
    </td>
    <td width="33%" align="center">
      <img src="./assets/gallery/cards-landscape-category-panels-logo-tiles.png" alt="Landscape category panels" /><br />
      <sub><code>cards-landscape-category-panels-logo-tiles</code></sub>
    </td>
    <td width="33%" align="center">
      <img src="./assets/gallery/cycle-quarter-panels-stage-output-inner-loop.png" alt="Quarter panels cycle" /><br />
      <sub><code>cycle-quarter-panels-stage-output-inner-loop</code></sub>
    </td>
  </tr>
</table>

Browse every template interactively in your browser at [svgdiagram.ai/templates](https://svgdiagram.ai/templates).

---

## Quick start

Use Node.js 22 or later for installation. The runtime also works with Node 20.6+, but one dependency requires Node 22 when npm enforces strict engine checks.

Install the multilingual release in the directory where you run the CLI or import the SDK.

```bash
npm install --allow-remote=root https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz
```

### MCP Setup

Add the local stdio MCP server to **Claude Code**, **Antigravity**, **Codex**, **VS Code**, or any MCP-compatible agent. These commands fetch the pinned release on first use. Rendering runs locally without an account or API key.

**Claude Code:**

```bash
claude mcp add svgdiagram -- npx -y --allow-remote=root --package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz svgdiagram-ai mcp
```

**Antigravity (`~/.gemini/config/mcp_config.json`):**

```json
{
  "mcpServers": {
    "svgdiagram": {
      "command": "npx",
      "args": ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
    }
  }
}
```

**Codex (`~/.codex/config.toml`):**

```toml
[mcp_servers.svgdiagram]
command = "npx"
args = ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
```

**VS Code (`.vscode/mcp.json`):**

```json
{
  "servers": {
    "svgdiagram": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
    }
  }
}
```

**Run directly from a local clone:**

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram && npm install && npm run build
node bin/svgdiagram.js mcp
```

The MCP server exposes 4 tools:

| Tool | Purpose |
| --- | --- |
| `list_diagram_designs` | Browse all 1,073 templates or search by shape or category. Use `offset` to page through 25 results at a time. |
| `get_diagram_design` | Read exact `parameterSchema`, writing guidance, options, and working example |
| `find_diagram_icons` | Find supported Tabler UI icons and `thesvg-color` brand logo IDs |
| `render_diagram` | Render locally to SVG and write straight to `outPath` (keeps context small) |

Read template details with `get_diagram_design` in MCP, `getDesign` in the JS SDK or `design` in the CLI. The `example` field contains editable data in your selected language. The `guidance` field contains writing instructions in English for the agent. In the `design` command, add `--example` after the template ID to extract only the sample data.

---

### Agent Skill

The bundled skill uses the local CLI. Install both to work offline. It saves the SVG on disk without creating a web edit link. The separate [svgdiagram-skill](https://github.com/tonyzedginidze/svgdiagram-skill) sends diagram content to svgdiagram.ai and can return an edit link. Install the local skill with the command below.

```bash
npx skills add tonyzedginidze/svgdiagram
```

Then ask your agent in your language.
- *"Draw the architecture of this repository and save it to `docs/architecture.svg`."*
- *"Turn these release notes into a dark-mode timeline SVG."*
- *"Compare our three deployment options in a clean matrix."*

---

### CLI

Run `search` without filters to browse the full library, featured layouts first. For example, `npx svgdiagram-ai search --language zh-Hans --offset 25` shows templates 26–50 in Simplified Chinese.

```bash
# 1. Search by content shape or category
npx svgdiagram-ai search architecture layers
npx svgdiagram-ai search --category timeline

# 2. Inspect exact schema, options, and example JSON
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards

npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --example > content.json

# 3. Look up UI icons and brand logos
npx svgdiagram-ai icons postgresql

# 4. Render locally to SVG (or pipe JSON via --parameters -)
npx svgdiagram-ai render architecture-layered-bands-logo-service-cards \
  --parameters content.json \
  --style clean \
  --appearance dark \
  --out architecture.svg
```

---

### JavaScript SDK

Call `listDesigns({ language: "zh-Hans", offset: 25 })` for the same page. Each call returns `designs` and `total`, the count across all pages. The default `limit` is 25 and the maximum is 200.

Use `svgdiagram-ai` directly in docs pipelines (VitePress, Docusaurus, Astro, Next.js) or CI jobs to keep diagrams versioned as JSON in git:

```js
import { writeFile } from "node:fs/promises";
import { getDesign, listDesigns, renderDiagram } from "svgdiagram-ai";

const { designs } = await listDesigns({ query: "layered architecture" });
const { example } = await getDesign(designs[0].id);

const { svg, width, height } = await renderDiagram({
  design: designs[0].id,
  parameters: example,
  style: "clean",
  appearance: "light",
  font: "inter",
  palette: ["#2563eb", "#0ea5e9", "#10b981"],
});

await writeFile("architecture.svg", svg, "utf8");
console.log(`Rendered ${width} x ${height}`);
```

---

## Contributing

Pull requests for new templates and layout primitives are welcome. Templates are plain React SVG components built on `svgdiagram-ai/kit` with strict JSON schemas and deterministic fixtures.

```bash
npm install
npm run build
npm run check -- architecture-layered-bands-logo-service-cards
```

See [CONTRIBUTING.md](./CONTRIBUTING.md) and [docs/vocabulary.md](./docs/vocabulary.md) for the full template contract.

---

## Web editor & plugins

Browse all 1,073 templates, edit them by hand and download SVG or PNG for free at **[svgdiagram.ai](https://svgdiagram.ai)**. No installation or account is required.

To convert text to paths, sign in, choose **Save to workspace** (**Save** on small screens) in the template editor, then choose **Export → Outlined SVG** in your workspace. The lettering keeps its appearance, but you can no longer edit it as text in the downloaded file. With an account, you can also generate a custom AI diagram beyond the templates for 1 credit.

- <a href="https://svgdiagram.ai"><img src="./assets/icons/web.svg" width="15" height="15" alt="" />&nbsp;<strong>Web editor</strong></a> - visual template browser, manual editor, and optional AI generation
- <a href="https://marketplace.visualstudio.com/items?itemName=boringdystopia.svgdiagram"><img src="./assets/icons/vscode.svg" width="15" height="15" alt="" />&nbsp;<strong>VS Code</strong></a> - insert and edit SVG diagrams next to your Markdown files
- <a href="https://community.obsidian.md/plugins/svgdiagram"><img src="./assets/icons/obsidian.svg" width="15" height="15" alt="" />&nbsp;<strong>Obsidian</strong></a> - browse templates and embed SVG diagrams straight into your vault
- <a href="https://www.figma.com/community/plugin/1690874167414800723"><img src="./assets/icons/figma.svg" width="15" height="15" alt="" />&nbsp;<strong>Figma</strong></a> - insert editable vector diagrams directly onto your canvas
- <a href="https://chatgpt.com/plugins/plugin_asdk_app_6acfd788f49081918070f7044438cf0b"><picture><source media="(prefers-color-scheme: dark)" srcset="./assets/icons/chatgpt-dark.svg" /><img src="./assets/icons/chatgpt-light.svg" width="15" height="15" alt="" /></picture>&nbsp;<strong>ChatGPT</strong></a> - browse templates and render diagrams inside any chat
- <a href="https://apps.microsoft.com/detail/9NL4T562L661"><img src="./assets/icons/windows.svg" width="15" height="15" alt="" />&nbsp;<strong>Windows app</strong></a> - desktop studio with offline templates, spreadsheet layouts, and SVG/PNG/PDF export
- **[Chrome extension](https://chromewebstore.google.com/detail/svg-diagram/fbdcpmiendmdmhnikebjkcncmdlngehh)** - browse templates and save SVGs directly from Chrome
- **[Edge extension](https://microsoftedge.microsoft.com/addons/detail/svg-diagram/fbhlknblfbhepagamdobmjjjfbhnhmee)** - browse templates and save SVGs directly from Microsoft Edge

---

## License

- **Engine and templates:** [GNU AGPL-3.0](./LICENSE)
- **Generated diagrams (SVG / PNG):** **100% yours.** Under the explicit Section 7 Output Grant in [LICENSE](./LICENSE), diagrams rendered by `svgdiagram` are not derivative works and may be used, modified, and distributed freely for personal or commercial work with no attribution or copyleft obligations.
