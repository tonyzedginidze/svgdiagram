# SVG Diagram で日本語の図を作る

[英語版ガイド](../README.md) · [API ドキュメント](https://docs.svgdiagram.ai/templates/) · [ライセンス](../LICENSE)

パン屋の 2 号店を出すべきでしょうか。SWOT 分析の「強み」を実際のお店の状況に合わせて書き換え、弱み・機会・脅威と見比べてみましょう。

[サンプルを編集](https://svgdiagram.ai/ja/edit/swot-quadrant-letter-badges-bullets) · [日本語サンプル一覧](https://svgdiagram.ai/ja/templates?examples=1)

<img src="https://svgdiagram.ai/examples/ja/swot-quadrant-letter-badges-bullets.webp" width="460" alt="SVG Diagram で日本語の図を作る" />

全 1,073 点のテンプレートを日本語で検索・編集できます。全 27 カテゴリにわたって 30 点の日本語の記入例があり、CLI で最初に表示される 25 点も含まれます。ほかのテンプレートの英語の文言も書き換えられます。手動での編集と SVG・PNG のダウンロードは無料で、登録も不要です。

## ローカルで SVG を作成する

Node.js 22 以降を使用してください。インストール後は検索も描画も手元の端末で完結します。API キーは不要です。

```bash
npm install https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.2.0/svgdiagram-ai-0.2.0.tgz
npx svgdiagram-ai search "フローチャート" --language ja
npx svgdiagram-ai design swot-quadrant-letter-badges-bullets --language ja --example > bakery.json
npx svgdiagram-ai render swot-quadrant-letter-badges-bullets --language ja --parameters bakery.json --out bakery.svg
```

`bakery.json` を UTF-8 で開き、`strengths.points[0]` を書き換えて保存してから、最後のコマンドをもう一度実行します。`--example` を外すと、スキーマ、文字数の上限、スタイルの選択肢も確認できます。

## JavaScript で内容を変更する

```js
import { writeFile } from "node:fs/promises";
import { getDesign, renderDiagram } from "svgdiagram-ai";

const language = "ja";
const design = "swot-quadrant-letter-badges-bullets";
const { example } = await getDesign(design, { language });
example.strengths.points[0] = "近所の常連客が多い";
const { svg } = await renderDiagram({ design, language, parameters: example });
await writeFile("bakery.svg", svg, "utf8");
```

テンプレート ID、JSON のキー、ノード間の参照、アイコン ID はそのまま使います。`language` はタイトルとサンプルの言語、漢字の字形を指定します。入力した文章は翻訳されません。漢字だけの日本語には `ja` を指定すると Noto Sans JP の字形が使われます。使用するグリフは SVG に埋め込まれます。未対応の文字がある場合はエラーに項目名と Unicode コードポイントが表示されます。

## AI エージェントに作図を依頼する

プロジェクトのディレクトリで `npx svgdiagram-ai mcp` を実行するか、MCP クライアントにローカルの stdio サーバーとしてこのコマンドを設定してください。

> ネットショップで注文を受けてから発送するまでのフローを日本語で図にしてください。在庫が足りなければ補充し、決済が成功したら発送、失敗したら購入者に通知します。注文フロー.svg に保存してください。
