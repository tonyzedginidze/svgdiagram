# SVG Diagram の開発に参加する

[日本語ガイド](../ja.md) · [項目名とオプション](./vocabulary.md) · [English](../../CONTRIBUTING.md)

新しい図のテンプレート、レイアウトの改善、不具合の修正などを歓迎します。

## 開発環境を準備する

インストールには Node.js 22 以降を使用してください。実行時は Node.js 20.6 以降と Bun にも対応していますが、npm で実行環境のバージョンを厳密にチェックする場合、依存パッケージの一つが Node.js 22 を必要とします。

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram
npm install
npm run test:quick
```

日々の開発では、上記のコマンドでプロジェクトをビルドし、カタログ、SDK、CLI、MCP サーバーを確認します。すべてのテストを実行するには、`npm run build` に続けて `npm test` を実行します。完全なテストでは、翻訳済みの全サンプルを最大 2 つのスレッドで描画し、言語ごとに進捗を表示します。

リリース担当者は `npm run release:prepare` でビルドとパッケージ作成を行い、展開したファイルに対してすべてのテストを実行できます。検証済みのアーカイブと SHA-256 チェックサムは `releases/` に保存されます。`npm run release:publish -- --dry-run` で公開手順を確認できます。`npm run release:publish` はチェックサムを照合し、検証したアーカイブをそのまま公開します。変更を加えた場合は、再度リリースを準備してください。

React と React DOM は同じバージョン系列にそろえてください。更新する前に Node.js のテストに加え、`NODE_ENV=production bun test test/oss.test.mjs` も実行します。Bun 1.3.8 の本番モードでは React DOM 19.3.1 を読み込めない問題がありました。React DOM 19.2.9 は Bun 1.3.8 と 1.3.14 の両方で動作を確認しています。

## テンプレートを追加する

テンプレートごとに `library/<id>/` を作成し、次のファイルを置きます。

```text
library/<id>/
  design.json        # メタデータ（id、title、description、usageNote、categories、sourceFile）
  <id>.jsx           # "svgdiagram-ai/kit" を使って SVG を配置する React コンポーネント
  stable.js          # responseSchema、validate()、systemInstruction、options、render()
  fixtures/
    canonical.json   # node bin/svgdiagram.js design <id> で表示する標準の例
    minimum.json     # 項目数が許容される最小値の例
    maximum.json     # 項目数が最大で、スキーマの全項目を埋めた例
    long-words.json  # 途中で改行しにくい長い単語を含む例
    uneven.json      # 項目によってラベルの長さが大きく異なる例
    unicode.json     # アクセント記号付きのラテン文字を含む例
```

### すべてのテンプレートに共通する要件

1. **インポート元を限定します。** `"react"`、`"svgdiagram-ai/kit"`、同じディレクトリ内のファイルだけを使います。内部の `src/` やネットワーク上のモジュールを直接参照しないでください。
2. **項目名とオプション名を統一します。** [共通の項目名とオプション](./vocabulary.md)から意味の合うものを選びます。
3. **文字の大きさを測り、重なりを防ぎます。** `svgdiagram-ai/kit` の `measureText` と `wrapLines` でラベルの幅と折り返し位置を求め、枠の寸法を決めます。
4. **ライトとダークの両テーマ、同梱の全 4 書体に対応します。** 色を固定せず、`useTheme()` から取得します。
5. **入力を厳密に検証します。** `responseSchema` の `maxLength`、`minItems`、`maxItems`、`required`、`enum`、数値の上下限などに違反する入力はすべて `validate()` で例外を投げてください。

### 新しいテンプレートを翻訳する

`canonical.json` が英語の標準例です。`src/library/diagram-languages.js` に登録された英語以外の各言語について、`src/library/` 内の次のファイルにテンプレート ID を追加します。簡体字中国語のタイトル一覧を含め、各言語のカタログに収録する ID は公開テンプレートの ID と完全に一致させます。

- テンプレート名は `titles/<tag>.js`、説明と使いどころは `descriptions/<tag>.js` に記載します。
- 図の見出しの訳は `example-titles/<tag>.js` に記載します。`examples/<tag>.json` では、標準例の中で画面に表示されるすべての文字列を訳文と対応付けます。見出しや、表記を変えないブランド名も含めます。スキーマのキー、ID、数値、単位、参照関係は維持してください。
- 新しい項目名、オプションや選択肢のラベルの訳は `fields/<tag>.js` に追加します。テンプレートが自動で表示する注記には `labels/<tag>.js` を使い、翻訳してから文字幅を測ります。利用者が入力した文章はそのまま表示します。

### 対応言語を追加する

- `src/library/diagram-languages.js` に言語タグと表示名を追加します。上記のカタログファイルを公開済みの全テンプレート分用意します。ファイル名の言語タグは `--language` で指定するものと同じにします。
- カテゴリー名と検索語を `src/library/search/<tag>.js` に追加し、`src/library/search/vocabulary.js` からインポートして登録します。
- CLI 用の `bin/messages/<tag>.json` を追加します。プレースホルダーはすべて維持してください。README から翻訳したガイドにリンクし、`SKILL.md` と `skills/svgdiagram/SKILL.md` の両方に対応言語を追加します。
- `docs/<tag>.md`、`docs/<tag>/contributing.md`、`docs/<tag>/vocabulary.md` を翻訳し、互いにリンクします。英語の各ガイドにも新しい言語へのリンクを追加します。項目やオプションを追加したら、基準となる英語の `docs/vocabulary.md` と各言語の定義を一緒に更新します。テストで照合できるよう、名前、型、行の順序をそろえます。
- 冒頭の手順でビルドとテストを実行します。新しい言語タグで検索、SVG の保存、パイプ経由の描画を試してください。短い例と長い例を全 4 書体で描画し、文字の形と描画範囲の両方を確認します。

### 手元で検証する

プルリクエストを作成する前に、付属の検証コマンドを実行します。次の ID を検証するテンプレートの ID に置き換えてください。以降のプレビュー用コマンドも同じシェルで実行します。

```bash
id=swot-quadrant-letter-badges-bullets
npm run check -- "$id" --language ja
```

`npm run check` は `.jsx` をコンパイルして `design.json` を検証し、項目名とオプションを英語の `docs/vocabulary.md` と照合します。さらに `maximum.json` の一部を不正な値に変えたテストデータを `validate()` が拒否するか確認します。すべてのテストデータを `light` と `dark` の両方で、`inter`、`source-sans-3`、`archivo`、`barlow-condensed` の 4 書体を使って描画します。

`check` で `--language` を指定すると検証メッセージの言語だけが変わります。テンプレートの追加やカタログの翻訳後は再ビルドします。日本語の例をプレビューするには、`design` と `render` に同じ言語タグを指定します。

```bash
node bin/svgdiagram.js design "$id" --language ja --example > /tmp/example-ja.json
node bin/svgdiagram.js render "$id" --language ja --parameters /tmp/example-ja.json --out /tmp/preview-ja.svg
```

### ブラウザーで見た目を確認する

先ほど保存した日本語の例をライトとダークの両方で SVG に書き出し、ブラウザーで開きます。英語の標準例を確認する場合は、両方のコマンドで `--parameters "library/$id/fixtures/canonical.json"` を指定し、`--language ja` を省略してください。

```bash
node bin/svgdiagram.js render "$id" --language ja \
  --parameters /tmp/example-ja.json \
  --out /tmp/preview-light.svg

node bin/svgdiagram.js render "$id" --language ja \
  --parameters /tmp/example-ja.json \
  --appearance dark \
  --out /tmp/preview-dark.svg
```

レビュー担当者が文字組み、余白、全体のバランスを確認できるように、プルリクエストの説明に両方のスクリーンショットを添付してください。

## ライセンス

プルリクエストを送信すると、貢献した内容にリポジトリの[出力物に関する追加許諾付き AGPL-3.0 ライセンス](../../LICENSE)を適用することに同意したものとみなされます。
