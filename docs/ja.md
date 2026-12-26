# SVG Diagram で日本語の図を作る

[English](../README.md) · [简体中文](./zh-Hans.md) · [Deutsch](./de.md) · [Español](./es.md) · [Français](./fr.md) · [Português (Brasil)](./pt-BR.md) · **日本語** · [Bahasa Indonesia](./id.md) · [繁體中文](./zh-Hant.md) · [Tiếng Việt](./vi.md) · [한국어](./ko.md) · [Italiano](./it.md) · [Nederlands](./nl.md) · [Türkçe](./tr.md) · [Polski](./pl.md)

[クイックスタート](#ローカルで-svg-を作成する) · [ギャラリー](#テンプレートギャラリー) · [MCP](#mcp-の設定) · [エージェントスキル](#エージェントスキル) · [CLI](#cli) · [JavaScript SDK](#javascript-sdk) · [開発に参加する](#開発に参加する) · [API ドキュメント](https://docs.svgdiagram.ai/ja/templates/) · [ライセンス](#ライセンス)

**AI エージェントがテンプレートを選んで JSON に内容を記入すると、SVG Diagram が手元の端末で図を描きます。** 全 27 カテゴリ、1,073 点すべてのテンプレートに日本語のタイトル、プレビュー、編集可能な記入例があります。CLI、標準入出力（stdio）で動く MCP サーバー、エージェントスキル、JavaScript SDK を利用できます。

ミールキットを販売するスタートアップ、Brightside の SWOT 分析を試してみましょう。「強み」の最初の項目を自分の言葉に書き換えて、弱み・機会・脅威と見比べてください。

[サンプルを編集](https://svgdiagram.ai/ja/edit/swot-quadrant-letter-badges-bullets) · [日本語サンプル一覧](https://svgdiagram.ai/ja/templates) · [日本語の全記入例をダウンロード（ZIP）](https://svgdiagram.ai/rest/v1/designs/pack.zip?language=ja)

<img src="https://svgdiagram.ai/examples/ja/swot-quadrant-letter-badges-bullets.webp" width="460" alt="ミールキットを販売する Brightside の強み・弱み・機会・脅威を示す SWOT 分析" />

[Web エディター](https://svgdiagram.ai/ja)では、インストールもアカウント登録もせずに、すべてのテンプレートを無料で編集し、SVG や PNG として保存できます。

## ローカルで SVG を作成する

CLI や SDK を使うプロジェクトのディレクトリで多言語版をインストールします。インストールには Node.js 22 以降を使用してください。実行環境は Node.js 20.6 以降または Bun に対応していますが、npm で実行環境の要件を厳密にチェックする場合、依存パッケージの一つが Node.js 22 以降を必要とします。

`--allow-remote=root` を付けると、このコマンドに限り、npm が URL から直接の依存パッケージを取得できます。先にプロジェクト内の URL を確認してください。npm 12 でロックファイルに従って再インストールするには、`npm ci --allow-remote=root` を実行します。

```bash
npm install --allow-remote=root https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.4.0/svgdiagram-ai-0.4.0.tgz
npx svgdiagram-ai search "フローチャート" --language ja
npx svgdiagram-ai design swot-quadrant-letter-badges-bullets --language ja --example > brightside.json
npx svgdiagram-ai render swot-quadrant-letter-badges-bullets --language ja --parameters brightside.json --out brightside.svg
```

`npx svgdiagram-ai search --language ja` で、おすすめを先頭に全テンプレートを 25 件ずつ閲覧できます。末尾に `--offset 25` を付けると 26〜50 件目、`--offset 50` を付けると次の 25 件が表示されます。

`brightside.json` を UTF-8 で開き、`strengths.points[0]` を書き換えて保存してから、最後のコマンドをもう一度実行します。`--example` を外すと、スキーマ、文字数の上限、スタイルの選択肢も確認できます。

## SVG Diagram の仕組み

エージェントはリポジトリを読み、サービス名や接続関係を JSON にまとめます。各ラベルの幅を実際のフォントで測り、要素の位置や改行を決めるのはテンプレートの描画コードです。同じ入力から同じレイアウトを再現できます。[同じ内容を Mermaid と SVG Diagram で描いた例](https://svgdiagram.ai/ja/agents#difference-title)を見比べてみてください。

- **図の種類**には、システム構成図、等角投影図、フローチャート、タイムライン、ロードマップ、マトリクス、グラフ、ファネル、循環図、組織図、マインドマップ、比較図、各部の名称を示す図、地図などがあります。
- **検索と描画**はインストール後、手元の端末で完結します。ネットワーク接続、API キー、ヘッドレスブラウザーは不要です。
- **欧文フォント**は Inter、Source Sans 3、Archivo、Barlow Condensed から選べます。Tabler の UI アイコン、カラーのブランドロゴ（`thesvg-color`）を使用できます。必要なグリフだけを WOFF2 形式で SVG に埋め込むため、表示先に同じフォントをインストールする必要はありません。
- **仕上がり**は `clean`、`mono`、`color` の 3 スタイルから選べます。明るい配色と暗い配色を切り替えたり、色を 16 進数で指定したり、背景を透明にしたりできます。

## 言語と記入例

英語（`en`）、簡体字中国語（`zh-Hans`）、ドイツ語（`de`）、スペイン語（`es`）、フランス語（`fr`）、ポルトガル語（ブラジル、`pt-BR`）、日本語（`ja`）、インドネシア語（`id`）、繁体字中国語（`zh-Hant`）、ベトナム語（`vi`）、韓国語（`ko`）、イタリア語（`it`）、オランダ語（`nl`）、トルコ語（`tr`）、ポーランド語（`pl`）で検索できます。どの言語でも全テンプレートのプレビューと記入例を開き、SVG をダウンロードできます。

- 検索、テンプレートの取得、描画の各段階で同じ言語タグを指定します。CLI では `--language`、SDK と MCP では `language` を使います。SDK からは `DIAGRAM_LANGUAGES`、`LANGUAGE_TAGS`、`LOCALIZED_DESIGNS` も取得できます。
- `design.options` では、項目名に `option.label`、各選択肢に `option.choiceLabels?.[value] ?? value` を表示します。送信時には元のキーと `choices` にある値を指定します。
- 言語の指定は、カタログの説明や記入例、図に組み込まれたラベル、日付と数値の書式、漢字の字形に反映されます。入力した文章は翻訳されません。テンプレート ID、JSON のキー、ノード間の参照、アイコン ID はそのまま使います。
- 複数の言語で使う漢字の字形は、簡体字中国語なら `zh-Hans`、繁体字中国語なら `zh-Hant`、日本語なら `ja`、韓国語なら `ko` を指定して選びます。言語を省略すると、かながあれば日本語、ハングルがあれば韓国語、注音符号があれば繁体字中国語、漢字のみなら簡体字中国語として描画します。 描画エンジンは Noto Sans SC、TC、JP、KR の文字幅を測り、使用するグリフだけを埋め込みます。
- 描画に対応していない文字があると、エラーに項目名と Unicode コードポイントが表示されます。記号の置き換えやアイコン ID の自動修正は SDK の `repairs` で確認できます。

[CJK フォントへの対応](https://github.com/tonyzedginidze/svgdiagram/issues/1)の基礎を築いてくださった [KakuSVG](https://github.com/lummmmpy/KakuSVG) に感謝します。Noto Sans SC、TC、JP、KR は [SIL Open Font License](./Noto-OFL.txt) の下で配布されています。

## テンプレートギャラリー

`library/` に収録されたテンプレートから 12 点を紹介します。画像をクリックすると、日本語の記入例をエディターで開けます。画像の下の ID はそのまま CLI や SDK で使えます。

<table>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ja/edit/architecture-isometric-zone-platforms-service-blocks"><img src="https://svgdiagram.ai/examples/ja/architecture-isometric-zone-platforms-service-blocks.webp" alt="オンラインストアのリクエスト経路をゾーン別に示す立体図" /></a><br />
      <sub><code>architecture-isometric-zone-platforms-service-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ja/edit/architecture-layered-bands-logo-service-cards"><img src="https://svgdiagram.ai/examples/ja/architecture-layered-bands-logo-service-cards.webp" alt="サービスの接続を階層別に示す SaaS プラットフォームの構成図" /></a><br />
      <sub><code>architecture-layered-bands-logo-service-cards</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ja/edit/chart-isometric-prism-columns-exact-heights"><img src="https://svgdiagram.ai/examples/ja/chart-isometric-prism-columns-exact-heights.webp" alt="地域別の四半期売上高を角柱の高さで比べるグラフ" /></a><br />
      <sub><code>chart-isometric-prism-columns-exact-heights</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ja/edit/comparison-isometric-balance-beam-weighted-blocks"><img src="https://svgdiagram.ai/examples/ja/comparison-isometric-balance-beam-weighted-blocks.webp" alt="請求基盤の自社開発と購入を天秤にかけた比較図" /></a><br />
      <sub><code>comparison-isometric-balance-beam-weighted-blocks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ja/edit/cycle-synchronized-rings-shared-phase-seams"><img src="https://svgdiagram.ai/examples/ja/cycle-synchronized-rings-shared-phase-seams.webp" alt="顧客とチームの日常業務を同心円に並べた循環図" /></a><br />
      <sub><code>cycle-synchronized-rings-shared-phase-seams</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ja/edit/framework-radar-ring-quadrants-numbered-blips"><img src="https://svgdiagram.ai/examples/ja/framework-radar-ring-quadrants-numbered-blips.webp" alt="開発技術を 4 象限に分類した番号付きのレーダー図" /></a><br />
      <sub><code>framework-radar-ring-quadrants-numbered-blips</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ja/edit/funnel-stacked-right-callouts"><img src="https://svgdiagram.ai/examples/ja/funnel-stacked-right-callouts.webp" alt="各段階の説明を右に添えたセルフサービス販売のファネル" /></a><br />
      <sub><code>funnel-stacked-right-callouts</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ja/edit/hub-orbit-rings-icon-satellites"><img src="https://svgdiagram.ai/examples/ja/hub-orbit-rings-icon-satellites.webp" alt="製品と連携する外部サービスのアイコンを軌道に並べた図" /></a><br />
      <sub><code>hub-orbit-rings-icon-satellites</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ja/edit/matrix-wave-arc-bands-scored-vendors"><img src="https://svgdiagram.ai/examples/ja/matrix-wave-arc-bands-scored-vendors.webp" alt="CRM プラットフォームの評価を同心円弧で区分したマトリクス" /></a><br />
      <sub><code>matrix-wave-arc-bands-scored-vendors</code></sub>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ja/edit/matrix-risk-likelihood-impact-graded-cells-keyed-risks"><img src="https://svgdiagram.ai/examples/ja/matrix-risk-likelihood-impact-graded-cells-keyed-risks.webp" alt="発生確率と影響度で ERP 移行のリスクを評価するマトリクス" /></a><br />
      <sub><code>matrix-risk-likelihood-impact-graded-cells-keyed-risks</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ja/edit/cards-landscape-category-panels-logo-tiles"><img src="https://svgdiagram.ai/examples/ja/cards-landscape-category-panels-logo-tiles.webp" alt="生成 AI アプリのロゴと件数をカテゴリ別に示す一覧" /></a><br />
      <sub><code>cards-landscape-category-panels-logo-tiles</code></sub>
    </td>
    <td width="33%" align="center">
      <a href="https://svgdiagram.ai/ja/edit/cycle-quarter-panels-stage-output-inner-loop"><img src="https://svgdiagram.ai/examples/ja/cycle-quarter-panels-stage-output-inner-loop.webp" alt="顧客の声を改善につなげる 4 段階と各段階の成果を示す循環図" /></a><br />
      <sub><code>cycle-quarter-panels-stage-output-inner-loop</code></sub>
    </td>
  </tr>
</table>

[1,073 点のテンプレートをすべて見る](https://svgdiagram.ai/ja/templates)

## MCP の設定

インストールしたプロジェクトで `npx svgdiagram-ai mcp` を実行するか、MCP クライアントにローカルの stdio サーバーとして登録します。以下の設定では、初回に指定バージョンをダウンロードします。描画にアカウントや API キーは必要ありません。設定ファイルがすでにある場合は、既存のサーバー設定を残して `svgdiagram` の項目を追加してください。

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

**リポジトリをクローンして起動する場合**

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram && npm install && npm run build
node bin/svgdiagram.js mcp
```

MCP サーバーは次の 4 つのツールを提供します。

| ツール | 用途 |
| --- | --- |
| `list_diagram_designs` | 全 1,073 点を閲覧したり、図の形やカテゴリで検索したりします。`offset` を 25、50 と増やすと、同じ条件で 25 件ずつ先に進めます。 |
| `get_diagram_design` | `parameterSchema`、記入の指針、設定可能なオプション、描画できる記入例を取得します。 |
| `find_diagram_icons` | Tabler の UI アイコンや `thesvg-color` のブランドロゴを名前で検索し、正しい ID を取得します。 |
| `render_diagram` | ローカルで SVG を描画します。`outPath` を指定すると SVG 本文をエージェントに返さず、直接ファイルに保存します。 |

MCP の `get_diagram_design`、JS SDK の `getDesign`、CLI の `design` でテンプレートの詳細を確認できます。`example` は指定言語の編集可能なサンプルで、`guidance` はエージェント向けに英語で書かれた文章作成の指針です。`design` でサンプルだけを取り出すには、テンプレート ID の後に `--example` を付けます。

## エージェントスキル

同梱のスキルはローカル CLI を使います。両方をインストールするとオフラインで描画でき、SVG は手元に保存されます。編集用リンクは作成されません。別のスキル [svgdiagram-skill](https://github.com/tonyzedginidze/svgdiagram-skill/blob/main/docs/ja.md) は図の内容を svgdiagram.ai に送り、編集用リンクが返された場合は表示します。ローカルのスキルは次のコマンドでインストールできます。

```bash
npx skills add tonyzedginidze/svgdiagram
```

スキルのインストール後や MCP の設定後は、日本語で作図を依頼できます。

> ネットショップで注文を受けてから発送するまでのフローを日本語で図にしてください。在庫が足りなければ補充し、決済が成功したら発送、失敗したら購入者に通知します。注文フロー.svg に保存してください。

- このリポジトリのシステム構成図を描いて、`docs/architecture.svg` に保存してください。
- このリリースノートを時系列に整理し、ダークモード用のタイムラインを SVG で作成してください。
- 3 つのデプロイ方法を、違いがひと目でわかるマトリクスにまとめてください。

## CLI

層ごとにサービスを並べた構成図を作ってみましょう。検索結果の `usageNote` で用途を確認してから、テンプレートの ID をコピーします。

```bash
# 図の形やカテゴリで検索する
npx svgdiagram-ai search "階層型システム構成図" --language ja
npx svgdiagram-ai search --category timeline --language ja

# スキーマとオプションを確認し、編集用の記入例を保存する
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language ja
npx svgdiagram-ai design architecture-layered-bands-logo-service-cards --language ja --example > content.json

# UI アイコンとブランドロゴの ID を調べる
npx svgdiagram-ai icons database --language ja
npx svgdiagram-ai icons postgresql --language ja

# content.json を編集してから、暗い背景の SVG を保存する
npx svgdiagram-ai render architecture-layered-bands-logo-service-cards \
  --language ja \
  --parameters content.json \
  --style clean \
  --appearance dark \
  --out docs/architecture.svg
```

`search` や `icons` に `--json` を付けると、検索結果を JSON で受け取れます。`render` は `--parameters -` で標準入力から JSON を読み、`--out -` で標準出力に SVG を書き出します。

| 描画オプション | 設定内容 |
| --- | --- |
| `--title`、`--caption` | 図のタイトルと下部のキャプションを指定します。 |
| `--style`、`--appearance` | スタイルは `clean`、`mono`、`color`、配色は `light`、`dark` から選びます。既定値は `clean` と `light` です。 |
| `--background` | `transparent` または `"#RRGGBB"` 形式の色を指定します。省略すると配色に応じた背景になります。 |
| `--font` | `inter`（既定）、`source-sans-3`、`archivo`、`barlow-condensed` から選びます。 |
| `--palette` | `"#2563eb,#0ea5e9,#10b981"` のように 1〜8 色をカンマで区切り、引用符で囲みます。 |
| `--options` | `design.options` にあるテンプレート固有の設定を JSON で渡します。色は `--palette` で指定します。 |

## JavaScript SDK

VitePress、Docusaurus、Astro、Next.js などのドキュメントのビルドや CI に `svgdiagram-ai` を組み込むと、図の内容を JSON として Git で管理できます。以下の 2 つの例はそれぞれ別の `.mjs` ファイルに保存し、`node` で実行できます。

### Brightside の強みを書き換える

```js
import { writeFile } from "node:fs/promises";
import { getDesign, renderDiagram } from "svgdiagram-ai";

const language = "ja";
const design = "swot-quadrant-letter-badges-bullets";
const { example } = await getDesign(design, { language });
example.strengths.points[0] = "毎週の献立を好みに合わせて変更できる";
const { svg } = await renderDiagram({ design, language, parameters: example });
await writeFile("brightside.svg", svg, "utf8");
```

### 構成図を検索して色を指定する

```js
import { writeFile } from "node:fs/promises";
import { getDesign, listDesigns, renderDiagram } from "svgdiagram-ai";

const language = "ja";
const { designs } = await listDesigns({ language, query: "階層型システム構成図" });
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
console.log("図のサイズ", width, "×", height);
if (repairs.length) console.log("自動修正", repairs);
```

`listDesigns({ language: "ja", offset: 25 })` は全テンプレートの 26〜50 件目を返します。`designs` は現在のページ、`total` は条件に一致する全ページの合計件数です。1 回の取得件数を指定する `limit` の既定値は 25、上限は 200 です。

## 開発に参加する

新しいテンプレートやレイアウト用の部品を追加するプルリクエストを歓迎します。テンプレートは `svgdiagram-ai/kit` を使う React の SVG コンポーネントです。厳密な JSON スキーマと、描画結果を再現できるテスト用データを用意します。

クローンしたリポジトリのルートで以下を実行してください。最後のコマンドでは、検証したいテンプレートの ID を指定します。

```bash
npm install
npm run build
npm run check -- architecture-layered-bands-logo-service-cards --language ja
```

テンプレートの仕様やテスト手順は[開発ガイド](./ja/contributing.md)と[共通の項目名とオプション](./ja/vocabulary.md)を参照してください。

## Web エディターとプラグイン

[Web エディター](https://svgdiagram.ai/ja)では、1,073 種類のテンプレートから選び、手動で編集して SVG または PNG でダウンロードできます。すべて無料で、インストールもアカウントも不要です。

文字をアウトライン化するには、ログインしてテンプレートエディターで「**ワークスペースに保存**」（小さな画面では「**保存**」）を選びます。ワークスペースで「**Export → Outlined SVG**」を選ぶと、ダウンロードしたファイル内の文字がパスに変わります。文字の見た目は保たれますが、そのファイルではテキストとして編集できなくなります。ログインすると、テンプレートを使わない独自の図を AI で生成することもできます。1 件につき 1 クレジットかかります。

- [VS Code](https://marketplace.visualstudio.com/items?itemName=boringdystopia.svgdiagram) では、Markdown ファイルを開いたまま SVG の図を挿入・編集できます。
- [Obsidian](https://community.obsidian.md/plugins/svgdiagram) では、テンプレートを選び、保管庫に SVG を埋め込めます。
- [Figma](https://www.figma.com/community/plugin/1690874167414800723) では、編集可能なベクター図をキャンバスに挿入できます。
- [ChatGPT](https://chatgpt.com/plugins/plugin_asdk_app_6acfd788f49081918070f7044438cf0b) では、チャット内でテンプレートを検索し、図を描画できます。
- [Windows アプリ](https://apps.microsoft.com/detail/9NL4T562L661) は、オフラインのテンプレート、表計算用レイアウト、SVG・PNG・PDF への書き出しに対応しています。
- [Chrome 拡張機能](https://chromewebstore.google.com/detail/svg-diagram/fbdcpmiendmdmhnikebjkcncmdlngehh)と [Edge 拡張機能](https://microsoftedge.microsoft.com/addons/detail/svg-diagram/fbhlknblfbhepagamdobmjjjfbhnhmee)を使うと、ブラウザーでテンプレートを探して SVG を直接保存できます。

## ライセンス

- エンジンとテンプレートには [GNU AGPL-3.0](../LICENSE) が適用されます。
- ご自身のコンテンツから生成した図（SVG、PNG など）は、[ライセンス第 7 条に基づく追加許諾](../LICENSE)により、ソフトウェアやテンプレートの二次的著作物とはみなされません。個人利用・商用利用を問わず、任意のライセンスで、帰属表示やコピーレフトの義務なしに自由に使用、複製、変更、公開、埋め込み、販売、再配布できます。
