# 用 SVG Diagram 绘制中文图表

[English](../README.md) · **简体中文** · [Deutsch](./de.md) · [Español](./es.md) · [Français](./fr.md) · [Português (Brasil)](./pt-BR.md) · [日本語](./ja.md) · [Bahasa Indonesia](./id.md) · [繁體中文](./zh-Hant.md) · [Tiếng Việt](./vi.md) · [한국어](./ko.md) · [Italiano](./it.md) · [Nederlands](./nl.md) · [Türkçe](./tr.md) · [Polski](./pl.md)

[快速入门](#在本地生成-svg) · [图集](#模板图集) · [MCP](#配置-mcp) · [AI 助手](#让-ai-助手绘图) · [命令行](#命令行用法) · [SDK](#javascript-sdk) · [参与开发](#参与开发) · [接口文档](https://docs.svgdiagram.ai/zh-hans/templates/) · [许可证](#许可证)

Brightside 是一家配送生鲜食材包的初创公司。试着为它做一份 SWOT 分析。把第一条优势换成自己的观察，再对照劣势、机会和威胁。

[在线编辑这个示例](https://svgdiagram.ai/zh-hans/edit/swot-quadrant-letter-badges-bullets) · [浏览全部中文示例](https://svgdiagram.ai/zh-hans/templates) · [下载全部中文示例（ZIP）](https://svgdiagram.ai/rest/v1/designs/pack.zip?language=zh-Hans)

<img src="https://svgdiagram.ai/examples/zh-Hans/swot-quadrant-letter-badges-bullets.webp" width="460" alt="Brightside 食材包业务的优势、劣势、机会和威胁" />

全部 1,073 个模板均有中文标题、可编辑的中文示例和预览图，覆盖 27 个分类。无需注册，即可免费编辑并下载 SVG、PNG 或全部模板的 ZIP 压缩包。

## 在本地生成 SVG

建议用 Node.js 22 或更高版本安装。渲染引擎也支持 Node.js 20.6 及以上版本和 Bun。如果 npm 严格检查运行环境，其中一个依赖项要求 Node.js 22。安装后，搜索和绘图都在本机完成，无需 API 密钥。

`--allow-remote=root` 允许 npm 在执行本次命令时从网址下载项目的直接依赖。请先核对项目中的网址。使用 npm 12 时，运行 `npm ci --allow-remote=root` 即可按锁文件重新安装依赖。

```bash
npm install --allow-remote=root https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz
npx svgdiagram-ai search "流程图" --language zh-Hans
npx svgdiagram-ai design swot-quadrant-letter-badges-bullets --language zh-Hans --example > brightside.json
npx svgdiagram-ai render swot-quadrant-letter-badges-bullets --language zh-Hans --parameters brightside.json --out brightside.svg
```

运行 `npx svgdiagram-ai search --language zh-Hans` 可浏览全部模板，每页显示 25 个，精选模板排在最前面。在命令末尾加上 `--offset 25` 可查看第 26 至 50 个模板，下一页用 `--offset 50`。

用 UTF-8 打开 `brightside.json`，修改 `strengths.points[0]`，保存后再次运行最后一条命令。省略 `--example` 可查看完整的参数结构、长度限制和样式选项。

## 工作原理

你可以自己填写 JSON，也可以让 AI 助手阅读代码库，选择模板并整理内容。SVG Diagram 用字体的实际尺寸测量文字、安排版面，再将用到的字形嵌入 SVG 文件。在相同的环境下，同一份输入会得到相同的布局。

- 从架构图、流程图、时间轴、组织结构图、矩阵、地图等 27 个分类中选择模板。安装后，命令行工具、MCP 服务和 JavaScript SDK 都能离线绘图，无需浏览器。
- 拉丁字母可选 Inter、Source Sans 3、Archivo 或 Barlow Condensed。引擎会将用到的字形以 WOFF2 格式嵌入 SVG。你也可以搭配 Tabler 图标和 `thesvg-color` 彩色品牌徽标。
- 可以切换浅色、深色或透明背景，也可以用十六进制颜色值指定自己的配色。

[对比同一份内容在 Mermaid 和 SVG Diagram 中的绘制效果](https://svgdiagram.ai/zh-hans/agents#difference-title)。

## 语言和字体

模板库提供简体中文（`zh-Hans`）、英语（`en`）、德语（`de`）、西班牙语（`es`）、法语（`fr`）、巴西葡萄牙语（`pt-BR`）、日语（`ja`）、印度尼西亚语（`id`）、繁体中文（`zh-Hant`）、越南语（`vi`）、韩语（`ko`）、意大利语（`it`）、荷兰语（`nl`）、土耳其语（`tr`）和波兰语（`pl`）。每种语言都有完整的模板说明、示例、预览和 SVG 下载。

- 搜索、查看模板和绘图时请使用同一个语言标签。命令行用 `--language`，SDK 和 MCP 用 `language`。SDK 还导出了 `DIAGRAM_LANGUAGES`、`LANGUAGE_TAGS` 和 `LOCALIZED_DESIGNS`。
- 语言设置决定示例内容、图中内置的标签、日期和数字格式以及汉字字形。你输入的文字会按原文保留。请保留模板 ID、JSON 键名、节点引用和图标 ID。在 `design.options` 中，用 `option.label` 显示选项名称，用 `option.choiceLabels?.[value] ?? value` 显示各个可选值。提交时保留原始选项键和 `choices` 中的原始值。
- 遇到多种语言共用的汉字时，请用 `zh-Hans` 指定简体中文，`zh-Hant` 指定繁体中文，`ja` 指定日语，`ko` 指定韩语。省略语言时，引擎根据假名识别日语，根据谚文识别韩语，根据注音符号识别繁体中文。只有汉字时默认使用简体中文字形。 引擎会测量并嵌入 Noto Sans SC、TC、JP 和 KR 中用到的字形。
- 遇到不支持的字符时，错误消息会标明字段和 Unicode 码位。用 SDK 绘图后，可以查看返回的 `repairs`，了解哪些符号或图标 ID 经过了自动修正。

感谢 [KakuSVG](https://github.com/lummmmpy/KakuSVG) 为[中日文字体支持](https://github.com/tonyzedginidze/svgdiagram/issues/1)打下基础。Noto Sans SC、TC、JP 和 KR 按 [SIL 开放字体许可证](./Noto-OFL.txt) 分发。

## 模板图集

点击下方任一预览图即可在线编辑中文示例。图下的模板 ID 可以直接用于命令行或 SDK。[浏览全部 1,073 个模板](https://svgdiagram.ai/zh-hans/templates)。

<table>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hans/edit/architecture-isometric-zone-platforms-service-blocks"><img src="https://svgdiagram.ai/examples/zh-Hans/architecture-isometric-zone-platforms-service-blocks.webp" alt="网店请求在不同服务区域之间的传递路径" /></a><br />
      <sub><code>architecture-isometric-zone-platforms-service-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hans/edit/architecture-layered-bands-logo-service-cards"><img src="https://svgdiagram.ai/examples/zh-Hans/architecture-layered-bands-logo-service-cards.webp" alt="SaaS 平台的分层架构和服务调用关系" /></a><br />
      <sub><code>architecture-layered-bands-logo-service-cards</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hans/edit/chart-isometric-prism-columns-exact-heights"><img src="https://svgdiagram.ai/examples/zh-Hans/chart-isometric-prism-columns-exact-heights.webp" alt="用立柱高度对比各地区的季度销售额" /></a><br />
      <sub><code>chart-isometric-prism-columns-exact-heights</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hans/edit/comparison-isometric-balance-beam-weighted-blocks"><img src="https://svgdiagram.ai/examples/zh-Hans/comparison-isometric-balance-beam-weighted-blocks.webp" alt="用天平比较自研与采购计费系统的利弊" /></a><br />
      <sub><code>comparison-isometric-balance-beam-weighted-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hans/edit/cycle-synchronized-rings-shared-phase-seams"><img src="https://svgdiagram.ai/examples/zh-Hans/cycle-synchronized-rings-shared-phase-seams.webp" alt="客户与团队的工作节奏对照环形图" /></a><br />
      <sub><code>cycle-synchronized-rings-shared-phase-seams</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hans/edit/framework-radar-ring-quadrants-numbered-blips"><img src="https://svgdiagram.ai/examples/zh-Hans/framework-radar-ring-quadrants-numbered-blips.webp" alt="按四个象限和采用阶段分类的技术雷达图" /></a><br />
      <sub><code>framework-radar-ring-quadrants-numbered-blips</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hans/edit/funnel-stacked-right-callouts"><img src="https://svgdiagram.ai/examples/zh-Hans/funnel-stacked-right-callouts.webp" alt="自助购买漏斗及各阶段的转化说明" /></a><br />
      <sub><code>funnel-stacked-right-callouts</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hans/edit/hub-orbit-rings-icon-satellites"><img src="https://svgdiagram.ai/examples/zh-Hans/hub-orbit-rings-icon-satellites.webp" alt="按轨道排列的产品集成服务图标" /></a><br />
      <sub><code>hub-orbit-rings-icon-satellites</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hans/edit/matrix-wave-arc-bands-scored-vendors"><img src="https://svgdiagram.ai/examples/zh-Hans/matrix-wave-arc-bands-scored-vendors.webp" alt="用弧形分区展示不同 CRM 平台的评分" /></a><br />
      <sub><code>matrix-wave-arc-bands-scored-vendors</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hans/edit/matrix-risk-likelihood-impact-graded-cells-keyed-risks"><img src="https://svgdiagram.ai/examples/zh-Hans/matrix-risk-likelihood-impact-graded-cells-keyed-risks.webp" alt="按发生概率和影响程度评估 ERP 迁移风险" /></a><br />
      <sub><code>matrix-risk-likelihood-impact-graded-cells-keyed-risks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hans/edit/cards-landscape-category-panels-logo-tiles"><img src="https://svgdiagram.ai/examples/zh-Hans/cards-landscape-category-panels-logo-tiles.webp" alt="按类别列出生成式 AI 应用及其徽标" /></a><br />
      <sub><code>cards-landscape-category-panels-logo-tiles</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hans/edit/cycle-quarter-panels-stage-output-inner-loop"><img src="https://svgdiagram.ai/examples/zh-Hans/cycle-quarter-panels-stage-output-inner-loop.webp" alt="从收集客户反馈到落实改进的四阶段循环" /></a><br />
      <sub><code>cycle-quarter-panels-stage-output-inner-loop</code></sub>
    </td>
  </tr>
</table>

## 配置 MCP

在已安装软件包的项目目录中运行 `npx svgdiagram-ai mcp`，也可以把它注册为客户端的本地 stdio 服务。以下配置会在首次使用时下载指定的版本。如果已有配置文件，请保留其他服务，只添加 `svgdiagram` 这一项。

**Claude Code**

```bash
claude mcp add svgdiagram -- npx -y --allow-remote=root --package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz svgdiagram-ai mcp
```

**Antigravity (`~/.gemini/config/mcp_config.json`)**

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

**Codex (`~/.codex/config.toml`)**

```toml
[mcp_servers.svgdiagram]
command = "npx"
args = ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
```

**VS Code (`.vscode/mcp.json`)**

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

**从本地源码启动**

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram && npm install && npm run build
node bin/svgdiagram.js mcp
```

MCP 服务提供四个工具。

| 工具 | 用途 |
| --- | --- |
| `list_diagram_designs` | 浏览全部模板或按图形结构、分类搜索。每次返回 25 个结果，依次将 `offset` 设为 25、50 等即可翻页。 |
| `get_diagram_design` | 获取模板的 `parameterSchema`、填写说明、样式选项和可运行的示例。 |
| `find_diagram_icons` | 搜索 Tabler 界面图标和 `thesvg-color` 品牌徽标，获取对应的 ID。 |
| `render_diagram` | 在本地绘制 SVG。指定 `outPath` 后，工具会直接写入文件，避免把整段 SVG 传给助手。 |

通过 MCP 的 `get_diagram_design`、JS SDK 的 `getDesign` 或 CLI 的 `design` 查看模板详情时，`example` 字段提供所选语言的可编辑示例，`guidance` 字段提供给助手的英文撰写说明。如果只需要示例数据，请在 `design` 命令的模板 ID 后加上 `--example`。

## 让 AI 助手绘图

本仓库的技能使用本地 CLI。安装好两者后，即可离线绘图并将 SVG 保存到本机，不会生成在线编辑链接。另一款技能 [svgdiagram-skill](https://github.com/tonyzedginidze/svgdiagram-skill/blob/main/docs/zh-Hans.md) 会把图表内容发送到 svgdiagram.ai，服务可能会返回编辑链接。使用下面的命令安装本地技能。

```bash
npx skills add tonyzedginidze/svgdiagram
```

安装技能或配置好 MCP 后，可以直接用中文描述需求。

> 用简体中文画一张网店订单流程图。从收到订单开始，检查库存，缺货时先补货，付款成功后发货，失败则通知顾客。保存为订单流程.svg。

- 阅读这个仓库的代码，绘制系统架构图，保存为 `docs/architecture.svg`。
- 把这份更新日志整理成一张适合深色背景的时间轴，保存为 SVG。
- 用矩阵对比这三种部署方案的成本、上线时间和维护要求。

## 命令行用法

以分层架构图为例，先查看搜索结果中的使用建议，再复制合适的模板 ID。下面的命令会保存一份可编辑的 JSON 示例，并将它绘制为深色背景的 SVG。

```bash
npx svgdiagram-ai search "分层系统架构与服务调用图" --language zh-Hans
npx svgdiagram-ai search --category timeline --language zh-Hans

npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language zh-Hans
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language zh-Hans --example > content.json

npx svgdiagram-ai icons database --language zh-Hans
npx svgdiagram-ai icons postgresql --language zh-Hans

npx svgdiagram-ai render architecture-layered-bands-logo-service-cards \
  --language zh-Hans \
  --parameters content.json \
  --style clean \
  --appearance dark \
  --out architecture.svg
```

如需通过管道传入 JSON，请使用 `--parameters -`。

| 参数 | 可选值和含义 |
| --- | --- |
| `--title`、`--caption` | 图表标题和底部图注。 |
| `--style`、`--appearance` | 样式可选 `clean`、`mono`、`color`，外观可选 `light`、`dark`。默认使用 `clean` 和 `light`。 |
| `--background` | `transparent` 或 `"#RRGGBB"` 格式的颜色。省略时根据外观设置背景。 |
| `--font` | `inter`（默认）、`source-sans-3`、`archivo`、`barlow-condensed`。 |
| `--palette` | 用英文逗号分隔 1 至 8 个颜色值，整组加引号，如 `"#2563eb,#0ea5e9,#10b981"`。 |
| `--options` | 按 `design.options` 中的定义传入 JSON 对象，颜色请通过 `--palette` 设置。 |

## JavaScript SDK

可以在 VitePress、Docusaurus、Astro、Next.js 的文档构建流程或 CI 中使用 `svgdiagram-ai`，把图表内容作为 JSON 提交到 Git。将下面两段代码分别保存为 `.mjs` 文件，用 `node` 运行。

### 修改 Brightside 的第一条优势

```js
import { writeFile } from "node:fs/promises";
import { getDesign, renderDiagram } from "svgdiagram-ai";

const language = "zh-Hans";
const design = "swot-quadrant-letter-badges-bullets";
const { example } = await getDesign(design, { language });
example.strengths.points[0] = "每周菜单可按个人口味调整";
const { svg } = await renderDiagram({ design, language, parameters: example });
await writeFile("brightside.svg", svg, "utf8");
```

### 搜索架构图并指定配色

```js
import { writeFile } from "node:fs/promises";
import { getDesign, listDesigns, renderDiagram } from "svgdiagram-ai";

const language = "zh-Hans";
const { designs } = await listDesigns({ language, query: "分层系统架构与服务调用图" });
const { example } = await getDesign(designs[0].id, { language });

const { svg, width, height, repairs } = await renderDiagram({
  design: designs[0].id,
  language,
  parameters: example,
  style: "clean",
  appearance: "light",
  font: "inter",
  palette: ["#2563eb", "#0ea5e9", "#10b981"],
});

await writeFile("architecture.svg", svg, "utf8");
console.log("图表尺寸", width, "×", height);
if (repairs.length) console.log("自动修正", repairs);
```

运行 `listDesigns({ language: "zh-Hans", offset: 25 })` 可获取第 26 至 50 个模板。`designs` 是当前页，`total` 是所有符合条件的模板总数。每页条数 `limit` 默认为 25，最大为 200。

## 参与开发

欢迎提交新模板和布局组件。每个模板都是基于 `svgdiagram-ai/kit` 的 React SVG 组件，并配有严格的 JSON 结构定义和可重复验证的测试数据。

在克隆的仓库根目录执行以下命令。检查自己的模板时，请将最后一行中的 ID 换成实际的模板 ID。

```bash
npm install
npm run build
npm run check -- architecture-layered-bands-logo-service-cards --language zh-Hans
```

完整规范见[贡献指南](./zh-Hans/contributing.md)和[字段与选项约定](./zh-Hans/vocabulary.md)。

## 网页编辑器和插件

在[网页编辑器](https://svgdiagram.ai/zh-hans)中，你可以浏览全部 1,073 个模板，手动编辑后免费下载 SVG 或 PNG。无需安装软件，也无需注册账号。

要将文字转为轮廓，请登录，在模板编辑器中选择“**保存到工作区**”（小屏幕上显示为“**保存**”），再到工作区选择“**Export → Outlined SVG**”。在下载的文件里，文字会转换成路径，字形保持不变，但无法再作为文本编辑。登录后还可以用 AI 生成不受模板限制的自定义图表，每张消耗 1 个点数。

- 在 [VS Code](https://marketplace.visualstudio.com/items?itemName=boringdystopia.svgdiagram) 中，边写 Markdown 边插入和编辑 SVG。
- 在 [Obsidian](https://community.obsidian.md/plugins/svgdiagram) 中浏览模板，将图表嵌入笔记库。
- 在 [Figma](https://www.figma.com/community/plugin/1690874167414800723) 中将可编辑的矢量图插入画布。
- 在 [ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6acfd788f49081918070f7044438cf0b) 对话中选择模板并绘图。
- [Windows 应用](https://apps.microsoft.com/detail/9NL4T562L661) 支持离线模板、电子表格布局和 SVG、PNG、PDF 导出。
- 使用 [Chrome 扩展](https://chromewebstore.google.com/detail/svg-diagram/fbdcpmiendmdmhnikebjkcncmdlngehh)或 [Edge 扩展](https://microsoftedge.microsoft.com/addons/detail/svg-diagram/fbhlknblfbhepagamdobmjjjfbhnhmee)直接在浏览器中浏览模板并保存 SVG。

## 许可证

- 引擎和模板采用 [GNU AGPL-3.0 许可证](../LICENSE)。
- 根据[许可证第 7 条的输出授权](../LICENSE)，你可以自由使用、修改和分发生成的 SVG 和 PNG，包括用于商业项目，无需署名，也无需按相同的许可证发布作品。
