# 參與 svgdiagram 開發

[主要指南](../zh-Hant.md) · [欄位與選項名稱](./vocabulary.md) · [英文指南](../../CONTRIBUTING.md)

歡迎貢獻程式碼，尤其是新增圖表範本、改善版面配置及修正錯誤。

## 設定開發環境

請使用 Node.js 22 以上版本安裝。執行時也支援 Node.js 20.6 以上版本或 Bun。若 npm 啟用嚴格的執行環境版本檢查，其中一個相依套件會要求使用 Node.js 22。

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram
npm install
npm run test:quick
```

日常修改可使用快速測試指令建置專案，並檢查目錄、SDK、CLI 及 MCP 伺服器。若要執行完整測試，請先執行 `npm run build`，再執行 `npm test`。完整測試還會使用最多兩個工作程序算繪全部翻譯範例，並依語言回報進度。

維護者可執行 `npm run release:prepare`，一次完成建置、封裝，並對解壓縮後的檔案執行完整測試。驗證過的封存檔與 SHA-256 校驗值會放在 `releases/`。執行 `npm run release:publish -- --dry-run` 可預覽上傳內容。`npm run release:publish` 會先核對校驗值，再發布同一份封存檔。修改任何內容後，請重新執行準備程序。

React 和 React DOM 請使用同一版本系列。升級前，除了 Node 測試，也請執行 `NODE_ENV=production bun test test/oss.test.mjs`。在 Bun 1.3.8 的正式環境模式下，React DOM 19.3.1 曾載入失敗。我們已在 Bun 1.3.8 和 1.3.14 上驗證 19.2.9 版。

## 新增圖表範本

每個範本都有自己的 `library/<id>/` 資料夾。

```text
library/<id>/
  design.json        # 中繼資料 id, title, description, usageNote, categories, sourceFile
  <id>.jsx           # 從 "svgdiagram-ai/kit" 匯入程式碼的 React SVG 版面配置元件
  stable.js          # responseSchema, validate(), systemInstruction, options, render()
  fixtures/
    canonical.json   # `node bin/svgdiagram.js design <id>` 顯示的主要可用範例
    minimum.json     # 允許的最少項目數
    maximum.json     # 允許的最多項目數，填入結構描述中的所有欄位
    long-words.json  # 單一超長字串的壓力測試
    uneven.json      # 各項目的標籤長度差異很大
    unicode.json     # 含重音符號的拉丁字母
```

### 每個範本都必須遵守的規則

1. **只能從 `"react"`、`"svgdiagram-ai/kit"` 和同一資料夾的檔案匯入**。禁止從內部 `src/` 路徑或網路模組匯入。
2. **請使用 [`docs/vocabulary.md`](./vocabulary.md) 中列出的共用欄位與選項名稱**。
3. **文字必須可以量測，且不能互相重疊**。請用 `svgdiagram-ai/kit` 的 `measureText` 和 `wrapLines` 量測標籤，避免猜測文字框寬度。
4. **同時支援淺色、深色佈景主題與全部 4 種內建字型**。請從 `useTheme()` 取得顏色，避免在程式碼中寫死只適用於淺色模式的十六進位色碼。
5. **嚴格拒絕無效的輸入**。凡是違反 `responseSchema` 中的 `maxLength`、`minItems`、`maxItems`、`required`、`enum` 或數值範圍等限制，`validate()` 都必須擲出錯誤。

### 將新範本在地化

主要測試資料會提供英文範例。請針對 `src/library/diagram-languages.js` 裡的每一種其他語言，將範本 ID 加入 `src/library/` 底下的下列檔案。每份在地化標題索引及範例檔案的 ID 都必須與已發布範本完全一致。

- 將範本名稱放在 `titles/<tag>.js`，將說明和使用提示放在 `descriptions/<tag>.js`。
- 將翻譯後的範例標題放在 `example-titles/<tag>.js`。在 `examples/<tag>.json` 中，為主要測試資料中的每個可見字串建立原文與譯文的對應，包括標題和維持原文的品牌名稱。保留結構描述的鍵名、ID、數值資料、單位及參照關係。
- 將新增的欄位名稱、選項標籤及選項值標籤加入 `fields/<tag>.js`。內建註解請放在 `labels/<tag>.js`，先翻譯再量測文字。使用者輸入的文字須保留原文。

### 新增語言

- 將語言標籤和顯示名稱加入 `src/library/diagram-languages.js`。為所有已發布的範本建立上述目錄檔案。檔名和 `--language` 請使用相同的語言標籤。
- 將類別名稱及搜尋詞加入 `src/library/search/<tag>.js`，再到 `src/library/search/vocabulary.js` 匯入並註冊這些詞彙。
- 為 CLI 新增 `bin/messages/<tag>.json`，保留所有預留位置。從 README 連結到完整的翻譯指南，並在 `SKILL.md` 和 `skills/svgdiagram/SKILL.md` 列出新語言。
- 翻譯 `docs/<tag>.md`、`docs/<tag>/contributing.md` 和 `docs/<tag>/vocabulary.md`。讓這些文件互相連結，並在英文指南加入新語言。新增欄位或選項時，請一併更新英文定義及所有譯文。保留每列的名稱、型別及排列位置，方便檢查工具逐列比對。
- 執行上述建置與測試程序。用新語言標籤檢查搜尋結果、儲存的 SVG 檔案，以及透過管線傳入資料的算繪結果。請用全部四種字型測試長短不同的範例，檢查字形和文字邊界框。

### 在本機驗證範本

提出合併請求前，請執行內建的檢查工具。將範例 ID 換成自己的範本 ID，並在同一個 shell 工作階段執行下方的預覽指令。

```bash
id=swot-quadrant-letter-badges-bullets
npm run check -- "$id" --language zh-Hant
```

`npm run check` 會編譯 `.jsx` 範本、驗證 `design.json`、比對 `docs/vocabulary.md` 中的欄位名稱及選項，並確認 `validate()` 會拒絕特別製作的無效 `maximum.json` 變體。工具會以所有四種字型（`inter`、`source-sans-3`、`archivo`、`barlow-condensed`）分別在 `light` 和 `dark` 模式下算繪每份測試資料。

執行 `check` 時，`--language` 只會改變訊息的語言。新增範本或翻譯目錄後請重新建置。若要預覽在地化範例，請將相同的語言標籤傳給 `design` 和 `render`。

```bash
node bin/svgdiagram.js design "$id" --language zh-Hant --example > /tmp/example-zh-Hant.json
node bin/svgdiagram.js render "$id" --language zh-Hant --parameters /tmp/example-zh-Hant.json --out /tmp/preview-zh-Hant.svg
```

### 算繪預覽圖

提交前，請在瀏覽器以淺色和深色模式檢查在地化範例。若要檢查原始英文範例，請搭配使用 `--language en` 和 `--parameters "library/$id/fixtures/canonical.json"`。

```bash
node bin/svgdiagram.js render "$id" \
  --language zh-Hant --parameters /tmp/example-zh-Hant.json \
  --out /tmp/preview-light.svg

node bin/svgdiagram.js render "$id" \
  --language zh-Hant --parameters /tmp/example-zh-Hant.json \
  --appearance dark \
  --out /tmp/preview-dark.svg
```

請在合併請求的說明中附上淺色與深色的算繪結果截圖，方便審查人員快速評估字體排版、間距和視覺平衡。

## 授權條款

提交合併請求即表示你同意以本儲存庫的 [AGPL-3.0 授權條款和輸出成果授權（Output Grant）](../../LICENSE)授權你的貢獻。
