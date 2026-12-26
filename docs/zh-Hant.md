# 使用 SVG Diagram 繪製圖表

[English](../README.md) · [简体中文](./zh-Hans.md) · [Deutsch](./de.md) · [Español](./es.md) · [Français](./fr.md) · [Português (Brasil)](./pt-BR.md) · [日本語](./ja.md) · [Bahasa Indonesia](./id.md) · **繁體中文** · [Tiếng Việt](./vi.md) · [한국어](./ko.md) · [Italiano](./it.md) · [Nederlands](./nl.md) · [Türkçe](./tr.md) · [Polski](./pl.md)

[API 文件](https://docs.svgdiagram.ai/zh-hant/templates/) · [授權條款](../LICENSE) · [參與貢獻](./zh-Hant/contributing.md) · [欄位與選項名稱](./zh-Hant/vocabulary.md)

**27 個類別，共 1,073 個 SVG 範本。** AI 代理程式負責選擇版面配置並提供 JSON 資料，本機繪圖引擎會產生一份已內嵌字型、可獨立使用的向量圖。

[為什麼要用 SVG Diagram？](#為什麼要用-svg-diagram) · [在本機建立 SVG](#在本機建立-svg) · [語言與範例](#語言與範例) · [範本圖庫](#範本圖庫) · [設定 MCP](#設定-mcp) · [代理程式技能](#代理程式技能) · [CLI](#cli) · [JavaScript SDK](#javascript-sdk) · [參與貢獻](#參與貢獻) · [網頁編輯器與整合工具](#網頁編輯器與整合工具) · [授權條款](#授權條款)

## 為什麼要用 SVG Diagram？

程式設計代理程式能讀取你的程式碼儲存庫並描述系統架構。自行撰寫 SVG 或整理準備發布的 [Mermaid 圖表](https://svgdiagram.ai/zh-hant/agents#difference-title)時，還得決定各個元素的位置、間距和換行處。SVG Diagram 會用實際套用的字型測量每個標籤，自動安排位置。內容與設定相同，就會得到相同的圖表。

- **範本** 涵蓋系統架構圖、等角視圖、流程圖、時間軸、發展藍圖、矩陣、統計圖、漏斗圖、循環圖、組織圖、心智圖、比較圖、解剖圖和地圖。
- 安裝完成後，CLI、使用 stdio 的 MCP 伺服器、代理程式技能和 JavaScript SDK 都能 **在本機執行**。繪圖時不需要網路連線、API 金鑰或無頭瀏覽器。
- 繪圖引擎以 **Inter、Source Sans 3、Archivo 或 Barlow Condensed** 測量文字，僅將實際用到的字形以 WOFF2 格式嵌入檔案。你可以選用 Tabler 圖示或 `thesvg-color` 提供的原版品牌標誌。
- 在淺色或深色模式下選擇 `clean`、`mono` 或 `color` 樣式。你也可以用十六進位色碼設定調色盤，並以透明背景匯出圖表。

想直接用瀏覽器操作嗎？無須註冊或安裝，就能免費[瀏覽範本、編輯並下載 SVG 或 PNG](https://svgdiagram.ai/zh-hant)。

## 在本機建立 SVG

試試看料理食材包新創公司 Brightside 的 SWOT 分析。把一項優勢改成你自己的觀察結果，再比較優勢、劣勢、機會和威脅。

[編輯此範例](https://svgdiagram.ai/zh-hant/edit/swot-quadrant-letter-badges-bullets) · [所有範本](https://svgdiagram.ai/zh-hant/templates) · [下載收錄所有範例的 ZIP 壓縮檔](https://svgdiagram.ai/rest/v1/designs/pack.zip?language=zh-Hant)

<a href="https://svgdiagram.ai/zh-hant/edit/swot-quadrant-letter-badges-bullets"><img src="https://svgdiagram.ai/examples/zh-Hant/swot-quadrant-letter-badges-bullets.webp" width="460" alt="SWOT 矩陣呈現 Brightside 的優勢、劣勢、機會和威脅。" /></a>

請使用 **Node.js 22 以上版本** 安裝。繪圖引擎也能在 Node.js 20.6 以上版本或 Bun 上執行。若 npm 嚴格檢查執行環境版本，其中一個相依套件會要求 Node.js 22。

請在準備執行 CLI 或匯入 SDK 的目錄中安裝多語言版本。先試試本機搜尋，再將 SWOT 分析分別儲存為 JSON 和 SVG。

`--allow-remote=root` 選項允許 npm 在這次執行指令時，下載以 URL 指定的直接相依套件。請先檢查專案中的 URL。若使用 npm 12，請執行 `npm ci --allow-remote=root`，依照鎖定檔重新安裝相依套件。

```bash
npm install --allow-remote=root https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz
npx svgdiagram-ai search "流程圖" --language zh-Hant
npx svgdiagram-ai design swot-quadrant-letter-badges-bullets --language zh-Hant --example > brightside.json
npx svgdiagram-ai render swot-quadrant-letter-badges-bullets --language zh-Hant --parameters brightside.json --out brightside.svg
```

在瀏覽器開啟 `brightside.svg`。修改 `brightside.json` 裡的 `strengths.points[0]`，以 UTF-8 編碼存檔，再執行一次最後一行指令。加上 `--example` 只會輸出資料，省略時 `design` 還會顯示 `parameterSchema`、欄位限制、撰寫指引和範本選項。

## 語言與範例

每個範本都有 15 種語言的標題、預覽、可編輯範例和可下載的 SVG 檔案。你可以用以下任一種語言搜尋。

| 語言 | 代碼 |
| --- | --- |
| English | `en` |
| 简体中文 | `zh-Hans` |
| Deutsch | `de` |
| Español | `es` |
| Français | `fr` |
| Português (Brasil) | `pt-BR` |
| 日本語 | `ja` |
| Bahasa Indonesia | `id` |
| 繁體中文 | `zh-Hant` |
| Tiếng Việt | `vi` |
| 한국어 | `ko` |
| Italiano | `it` |
| Nederlands | `nl` |
| Türkçe | `tr` |
| Polski | `pl` |

- 在 CLI 使用 `--language zh-Hant`，在 SDK 或 MCP 使用 `language: "zh-Hant"`。搜尋、查詢範本詳細資料和繪圖時，請使用相同的語言標籤。SDK 會匯出 `DIAGRAM_LANGUAGES`、`LANGUAGE_TAGS` 和 `LOCALIZED_DESIGNS`。
- 在 `design.options` 中，以 `option.label` 顯示各選項的名稱，以 `option.choiceLabels?.[value] ?? value` 顯示各個可選值的名稱。繪圖時，請傳送原始鍵名和 `choices` 中的值。
- 語言設定會影響目錄文字、範例、內建標籤、日期與數字格式，以及各地慣用的字形。你輸入的文字會保留原本的語言。請勿更動 JSON 鍵名、範本 ID、圖示 ID 和節點間的參照。
- 遇到多種語言共用的漢字，繁體中文請選 `zh-Hant`、簡體中文選 `zh-Hans`、日文選 `ja`，韓文選 `ko`。未指定語言標籤時，繪圖引擎會依假名辨識日文、依韓文字母辨識韓文、依注音符號辨識繁體中文。只有漢字時，預設採用簡體中文字形。
- 繪圖引擎會測量並嵌入文字實際用到的 Noto Sans SC、TC、JP 或 KR 字形。遇到不支援的字元時，會列出欄位名稱和 Unicode 碼位。你可以在 SDK 的 `repairs` 查看替換的符號和修正的圖示。

感謝 [KakuSVG](https://github.com/lummmmpy/KakuSVG) 提供[最初的中日韓字型支援](https://github.com/tonyzedginidze/svgdiagram/issues/1)。Noto Sans SC、TC、JP 和 KR 依 [SIL Open Font License](./Noto-OFL.txt) 授權散布。

## 範本圖庫

以下十二個範例取自 `library/`。點選預覽圖即可在編輯器中開啟範例。在 CLI、MCP 或 SDK 中，請照原樣使用預覽圖下方的 ID。

<table>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hant/edit/architecture-isometric-zone-platforms-service-blocks"><img src="https://svgdiagram.ai/examples/zh-Hant/architecture-isometric-zone-platforms-service-blocks.webp" alt="等角視圖中的平台顯示一筆請求依序經過網路商店的各項服務。" /></a><br />
      <sub><code>architecture-isometric-zone-platforms-service-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hant/edit/architecture-layered-bands-logo-service-cards"><img src="https://svgdiagram.ai/examples/zh-Hant/architecture-layered-bands-logo-service-cards.webp" alt="箭頭串連 SaaS 平台四層架構中的各項服務。" /></a><br />
      <sub><code>architecture-layered-bands-logo-service-cards</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hant/edit/chart-isometric-prism-columns-exact-heights"><img src="https://svgdiagram.ai/examples/zh-Hant/chart-isometric-prism-columns-exact-heights.webp" alt="等角立體長條圖比較各地區的季度營收。" /></a><br />
      <sub><code>chart-isometric-prism-columns-exact-heights</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hant/edit/comparison-isometric-balance-beam-weighted-blocks"><img src="https://svgdiagram.ai/examples/zh-Hant/comparison-isometric-balance-beam-weighted-blocks.webp" alt="天平兩側列出自行開發與採購帳務平台的考量。" /></a><br />
      <sub><code>comparison-isometric-balance-beam-weighted-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hant/edit/cycle-synchronized-rings-shared-phase-seams"><img src="https://svgdiagram.ai/examples/zh-Hant/cycle-synchronized-rings-shared-phase-seams.webp" alt="兩個圓環呈現顧客與團隊在各階段如何配合行動。" /></a><br />
      <sub><code>cycle-synchronized-rings-shared-phase-seams</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hant/edit/framework-radar-ring-quadrants-numbered-blips"><img src="https://svgdiagram.ai/examples/zh-Hant/framework-radar-ring-quadrants-numbered-blips.webp" alt="技術雷達圖以四個象限和四層圓環整理工具與方法。" /></a><br />
      <sub><code>framework-radar-ring-quadrants-numbered-blips</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hant/edit/funnel-stacked-right-callouts"><img src="https://svgdiagram.ai/examples/zh-Hant/funnel-stacked-right-callouts.webp" alt="銷售漏斗呈現從初次造訪到訂閱的各個步驟。" /></a><br />
      <sub><code>funnel-stacked-right-callouts</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hant/edit/hub-orbit-rings-icon-satellites"><img src="https://svgdiagram.ai/examples/zh-Hant/hub-orbit-rings-icon-satellites.webp" alt="已連結服務的標誌環繞在 Acme Workspace 周圍。" /></a><br />
      <sub><code>hub-orbit-rings-icon-satellites</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hant/edit/matrix-wave-arc-bands-scored-vendors"><img src="https://svgdiagram.ai/examples/zh-Hant/matrix-wave-arc-bands-scored-vendors.webp" alt="弧形色帶依策略與現有產品服務將 CRM 平台分組。" /></a><br />
      <sub><code>matrix-wave-arc-bands-scored-vendors</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hant/edit/matrix-risk-likelihood-impact-graded-cells-keyed-risks"><img src="https://svgdiagram.ai/examples/zh-Hant/matrix-risk-likelihood-impact-graded-cells-keyed-risks.webp" alt="矩陣依發生機率和影響程度評估 ERP 系統移轉風險。" /></a><br />
      <sub><code>matrix-risk-likelihood-impact-graded-cells-keyed-risks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hant/edit/cards-landscape-category-panels-logo-tiles"><img src="https://svgdiagram.ai/examples/zh-Hant/cards-landscape-category-panels-logo-tiles.webp" alt="各區塊按類別列出生成式 AI 應用程式的標誌。" /></a><br />
      <sub><code>cards-landscape-category-panels-logo-tiles</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/zh-hant/edit/cycle-quarter-panels-stage-output-inner-loop"><img src="https://svgdiagram.ai/examples/zh-Hant/cycle-quarter-panels-stage-output-inner-loop.webp" alt="四個階段及其成果呈現顧客意見如何促成服務調整。" /></a><br />
      <sub><code>cycle-quarter-panels-stage-output-inner-loop</code></sub>
    </td>
  </tr>
</table>

[在瀏覽器查看全部 1,073 個範本](https://svgdiagram.ai/zh-hant/templates)

## 設定 MCP

本機 MCP 伺服器使用標準輸入與輸出（`stdio`）。安裝套件後，請在專案目錄執行 `npx svgdiagram-ai mcp`，或在 MCP 用戶端設定這項指令。

這些設定會在首次啟動時下載 0.4.0 版。之後就能在本機繪圖，無須帳號或 API 金鑰。請選擇適用於你所用用戶端的設定。

### Claude Code

```bash
claude mcp add svgdiagram -- npx -y --allow-remote=root --package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz svgdiagram-ai mcp
```

### Antigravity

將伺服器加入 `~/.gemini/config/mcp_config.json`。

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

### Codex

將以下區段加入 `~/.codex/config.toml`。

```toml
[mcp_servers.svgdiagram]
command = "npx"
args = ["-y", "--allow-remote=root", "--package=https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz", "svgdiagram-ai", "mcp"]
```

### VS Code

將伺服器加入 `.vscode/mcp.json`。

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

### 從原始碼啟動伺服器

複製程式碼儲存庫、安裝相依套件，再建置套件。

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram && npm install && npm run build
node bin/svgdiagram.js mcp
```

### 本機 MCP 工具

| 工具 | 用途 |
| --- | --- |
| `list_diagram_designs` | 依結構或類別搜尋全部 1,073 個範本。若要逐頁瀏覽，請省略篩選條件，每次將 `offset` 增加 25。 |
| `get_diagram_design` | 取得完整的 `parameterSchema`、撰寫指引、選項和可直接執行的範例。 |
| `find_diagram_icons` | 查詢支援的 Tabler 圖示和 `thesvg-color` 品牌標誌的 ID。 |
| `render_diagram` | 在本機繪製 SVG。設定 `outPath` 就能將檔案直接寫入磁碟，避免 SVG 程式碼占用代理程式的上下文空間。 |

在 MCP 使用 `get_diagram_design`、在 JS SDK 使用 `getDesign`，或在 CLI 使用 `design` 讀取範本詳細資料。`example` 欄位包含所選語言的可編輯資料。`guidance` 欄位則是提供給代理程式的英文撰寫指引。若只要輸出範例資料，請在 `design` 指令的範本 ID 後面加上 `--example`。

## 代理程式技能

套件內含的技能使用本機 CLI。兩者都安裝後即可離線工作。這項技能會將 SVG 儲存到電腦，不會產生編輯連結。另一項獨立的 [svgdiagram-skill](https://github.com/tonyzedginidze/svgdiagram-skill/blob/main/docs/zh-Hant.md) 技能會把圖表內容傳送到 svgdiagram.ai，並可傳回編輯連結。請執行以下指令安裝本機技能。

```bash
npx skills add tonyzedginidze/svgdiagram
```

### 請代理程式繪圖

直接用你慣用的語言提出需求。你可以指定檔案路徑、圖表類型和外觀。

> 請畫出網路訂單的處理流程圖。先檢查庫存，缺貨的品項要補訂，付款成功後才能出貨。若付款失敗，請通知顧客。將流程圖存成 `order.svg`。

- 請畫出這個程式碼儲存庫的系統架構，並儲存到 `docs/architecture.svg`。
- 請把這份版本說明整理成深色模式的時間軸，並儲存為 SVG。
- 請用矩陣比較我們的三種部署方案。

## CLI

執行 `npx svgdiagram-ai search --language zh-Hant` 瀏覽全部範本，精選範本會排在前面。每頁最多顯示 25 個範本。使用 `npx svgdiagram-ai search --language zh-Hant --offset 25` 查看第 26 到第 50 個範本。要看再下一頁，請設定 `--offset 50`。

依結構或類別搜尋，並檢查結構描述與選項。下列指令會建立 `content.json`，你可以先修改內容，再繪製架構圖。

```bash
# 1. 依結構搜尋或依類別篩選
npx svgdiagram-ai search "系統架構圖" --language zh-Hant
npx svgdiagram-ai search --category timeline --language zh-Hant

# 2. 檢視範本並儲存範例參數
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language zh-Hant
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language zh-Hant --example > content.json

# 3. 查詢圖示和品牌標誌的 ID
npx svgdiagram-ai icons postgresql --language zh-Hant

# 4. 以深色模式儲存 SVG
npx svgdiagram-ai render architecture-layered-bands-logo-service-cards \
  --language zh-Hant \
  --parameters content.json \
  --style clean \
  --appearance dark \
  --out docs/architecture.svg
```

- 使用 `--parameters -` 從標準輸入讀取 JSON。使用 `--out -` 將 SVG 寫入標準輸出。
- 使用 `--title` 和 `--caption` 設定標題與圖下說明。用 `--font` 選擇 `inter`、`source-sans-3`、`archivo` 或 `barlow-condensed`。
- 試試 `--palette "#2563eb,#0ea5e9,#10b981"` 和 `--background transparent`，也可以用 `#RRGGBB` 格式指定背景色。
- 使用 `--options` 以 JSON 物件傳入範本選項。請照原樣使用 `icons` 傳回的 ID，例如 `thesvg-color:postgresql`。

## JavaScript SDK

你可以在使用 VitePress、Docusaurus、Astro 或 Next.js 的文件專案中，或在 CI 流程裡使用 `svgdiagram-ai`。以 JSON 儲存圖表內容，用 Git 追蹤版本，並在建置時產生 SVG。請將各個範例分別存成 `.mjs` 檔案，再用 Node.js 執行。

### 用 JavaScript 編輯範例

```js
import { writeFile } from "node:fs/promises";
import { getDesign, renderDiagram } from "svgdiagram-ai";

const language = "zh-Hant";
const design = "swot-quadrant-letter-badges-bullets";
const { example } = await getDesign(design, { language });
example.strengths.points[0] = "可自訂每週菜單";
const { svg } = await renderDiagram({ design, language, parameters: example });
await writeFile("brightside.svg", svg, "utf8");
```

### 搜尋並繪製架構圖

使用 `listDesigns({ language: "zh-Hant", offset: 25 })` 取得目錄的第二頁。函式會在 `designs` 傳回當頁的範本，在 `total` 傳回所有頁面符合條件的總筆數。`limit` 預設為 25，上限為 200。

```js
import { writeFile } from "node:fs/promises";
import { getDesign, listDesigns, renderDiagram } from "svgdiagram-ai";

const language = "zh-Hant";
const { designs } = await listDesigns({ language, query: "系統架構圖" });
if (!designs.length) throw new Error("找不到符合條件的範本。");
const design = designs[0].id;
const { example } = await getDesign(design, { language });

const { svg, width, height, repairs } = await renderDiagram({
  design,
  language,
  parameters: example,
  style: "clean",
  appearance: "light",
  font: "inter",
  palette: ["#2563eb", "#0ea5e9", "#10b981"],
});

await writeFile("architecture.svg", svg, "utf8");
console.log({ width, height });
if (repairs.length) console.warn(repairs);
```

## 參與貢獻

歡迎提交新增範本、版面配置元件或修正錯誤的合併請求（pull request）。每個範本都包含使用 `svgdiagram-ai/kit` 製作的 React SVG 元件、嚴謹的 JSON 結構描述和可重現的測試資料。

請在本機儲存庫的根目錄執行下列指令。將 `architecture-layered-bands-logo-service-cards` 換成自己的範本 ID，即可測試你新增的範本。

```bash
npm install
npm run build
npm run check -- architecture-layered-bands-logo-service-cards --language zh-Hant
```

檢查工具會驗證結構描述，並用全部四款字型在淺色與深色模式下分別繪製每組測試資料。完整規定請參閱[貢獻指南](./zh-Hant/contributing.md)及[欄位與選項名稱](./zh-Hant/vocabulary.md)。

## 網頁編輯器與整合工具

在[網頁編輯器](https://svgdiagram.ai/zh-hant)瀏覽全部 1,073 個範本，編輯內容並下載 SVG 或 PNG 檔案。無須安裝、註冊或付費。

若要將文字轉為路徑，請先登入，從範本編輯器把圖表儲存到工作區，再於工作區選擇 **Export → Outlined SVG**。這樣在其他應用程式開啟檔案時，字形仍能保持不變，但無法再以文字方式編輯。有帳號後，你也可以花[一點](https://docs.svgdiagram.ai/zh-hant/errors/)請 AI 不使用範本，直接製作客製化圖表。

- 在 [VS Code](https://marketplace.visualstudio.com/items?itemName=boringdystopia.svgdiagram) 中，於 Markdown 檔案旁插入並編輯 SVG 圖表。
- 瀏覽範本，將 SVG 直接嵌入 [Obsidian](https://community.obsidian.md/plugins/svgdiagram) 筆記庫。
- 在 [Figma](https://www.figma.com/community/plugin/1690874167414800723) 畫布插入可編輯的向量圖。
- 在 [ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6acfd788f49081918070f7044438cf0b) 對話中瀏覽範本並繪製圖表。
- [Windows 應用程式](https://apps.microsoft.com/detail/9NL4T562L661)提供離線範本、表格資料的版面配置，以及 SVG、PNG 和 PDF 匯出功能。
- 在瀏覽器中查看範本，透過 [Chrome](https://chromewebstore.google.com/detail/svg-diagram/fbdcpmiendmdmhnikebjkcncmdlngehh) 和 [Microsoft Edge](https://microsoftedge.microsoft.com/addons/detail/svg-diagram/fbhlknblfbhepagamdobmjjjfbhnhmee) 擴充功能儲存 SVG。

## 授權條款

軟體及其範本依 [GNU AGPL-3.0](../LICENSE) 授權。

**你擁有自己建立的圖表。** [授權條款](../LICENSE)第 7 節的額外許可明定，使用自己的內容產生的圖表，包括 SVG 和 PNG，都不是軟體或範本的衍生著作。你可以自由使用、修改及散布這些圖表，無論用於個人或商業用途，皆無須標示出處，也不必履行著佐權（copyleft）義務。
