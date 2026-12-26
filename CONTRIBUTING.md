# Contributing to svgdiagram

[简体中文](./docs/zh-Hans/contributing.md) · [Deutsch](./docs/de/contributing.md) · [Español](./docs/es/contributing.md) · [Français](./docs/fr/contributing.md) · [Português (Brasil)](./docs/pt-BR/contributing.md) · [日本語](./docs/ja/contributing.md) · [Bahasa Indonesia](./docs/id/contributing.md) · [繁體中文](./docs/zh-Hant/contributing.md) · [Tiếng Việt](./docs/vi/contributing.md) · [한국어](./docs/ko/contributing.md) · [Italiano](./docs/it/contributing.md) · [Nederlands](./docs/nl/contributing.md) · [Türkçe](./docs/tr/contributing.md) · [Polski](./docs/pl/contributing.md)

Contributions are welcome, especially new diagram templates, layout improvements, and bug fixes.

## Development setup

Use Node.js 22 or later for installation. The runtime also works with Node.js 20.6+ or Bun, but one dependency requires Node.js 22 under strict npm engine checks.

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram
npm install
npm run test:quick
```

For everyday changes, the quick command builds the project and checks the catalogs, SDK, CLI and MCP server. Run `npm run build` followed by `npm test` for the full suite. It also renders every translated example with up to two workers and reports progress per language.

Maintainers can run `npm run release:prepare` to build once, pack the project and run the full suite on the unpacked files. The verified archive and its SHA-256 checksum go in `releases/`. Use `npm run release:publish -- --dry-run` to preview the upload. `npm run release:publish` checks the checksum and publishes that same archive. Prepare again after any changes.

Keep React and React DOM on the same release line. Before upgrading them, run `NODE_ENV=production bun test test/oss.test.mjs` as well as the Node tests. React DOM 19.3.1 failed to load under Bun 1.3.8 in production mode. We verified 19.2.9 on Bun 1.3.8 and 1.3.14.

## Contributing a new diagram template

Every template lives in its own folder under `library/<id>/`:

```text
library/<id>/
  design.json        # metadata: id, title, description, usageNote, categories, sourceFile
  <id>.jsx           # React SVG layout component importing from "svgdiagram-ai/kit"
  stable.js          # responseSchema, validate(), systemInstruction, options, render()
  fixtures/
    canonical.json   # primary working example shown by `node bin/svgdiagram.js design <id>`
    minimum.json     # smallest valid item count
    maximum.json     # largest valid item count (fills every schema field)
    long-words.json  # stress test for long single tokens
    uneven.json      # asymmetric label lengths across items
    unicode.json     # accented Latin characters
```

### Rules every template must pass

1. **Import only from `"react"`, `"svgdiagram-ai/kit"`, and sibling files.** Never import internal `src/` paths or network modules.
2. **Use shared field and option names from [docs/vocabulary.md](docs/vocabulary.md).**
3. **Keep text measurable and collision-free.** Measure labels with `measureText` / `wrapLines` from `svgdiagram-ai/kit` instead of guessing box widths.
4. **Support light and dark themes + all 4 bundled fonts.** Read colors from `useTheme()` rather than hardcoding light-only hex values.
5. **Reject invalid inputs strictly.** Anything forbidden by `responseSchema` (`maxLength`, `minItems`, `maxItems`, `required`, `enum`, numeric bounds) must throw in `validate()`.

### Localize a new template

The canonical fixture supplies the English example. For every other language in `src/library/diagram-languages.js`, add the template ID to these files under `src/library/`. Every localized title index and example file must contain exactly the published IDs.

- Use `titles/<tag>.js` for the template name and `descriptions/<tag>.js` for the description and usage note.
- Put the translated example heading in `example-titles/<tag>.js`. In `examples/<tag>.json`, map each visible string from the canonical fixture to its translation, including the heading and any unchanged brand names. Preserve schema keys, IDs, numeric data, units and references.
- Add any new field names, option labels and choice labels to `fields/<tag>.js`. Use `labels/<tag>.js` for built-in annotations and translate them before measuring the text. Leave user-supplied text untouched.

### Add a language

- Add the tag and display name to `src/library/diagram-languages.js`. Create the catalog files above for every published template, using the same tag for filenames and `--language`.
- Add category names and search terms in `src/library/search/<tag>.js`. Import and register that vocabulary in `src/library/search/vocabulary.js`.
- Add `bin/messages/<tag>.json` for the CLI, preserving all placeholders. Link a complete translated guide from the README and list the language in both `SKILL.md` and `skills/svgdiagram/SKILL.md`.
- Translate `docs/<tag>.md`, `docs/<tag>/contributing.md` and `docs/<tag>/vocabulary.md`. Link them to each other and add the language to the English guides. When you add a field or option, update the English definitions and all translations together. Preserve each name, type and row position so the checker can compare them.
- Run the build and tests above. Check search, a saved SVG and a piped render with the new tag. Exercise all four fonts on long and short examples. Inspect both the lettering and the bounding box.

### Validate your template locally

Run the built-in checker before opening a pull request. Replace the sample ID with your template ID and use the same shell for the preview commands below.

```bash
id=swot-quadrant-letter-badges-bullets
npm run check -- "$id"
```

`npm run check` compiles your `.jsx` template, validates `design.json`, checks field names and options against `docs/vocabulary.md`, and verifies that `validate()` rejects selected invalid variations of `maximum.json`. It renders every fixture in both `light` and `dark` appearances across all four fonts (`inter`, `source-sans-3`, `archivo`, `barlow-condensed`).

For `check`, `--language` changes the messages only. Rebuild after adding a template or translating the catalog. To preview a localized example, pass the same tag to `design` and `render`.

```bash
node bin/svgdiagram.js design "$id" --language fr --example > /tmp/example-fr.json
node bin/svgdiagram.js render "$id" --language fr --parameters /tmp/example-fr.json --out /tmp/preview-fr.svg
```

### Render a visual preview

Inspect your rendered SVG in a browser in both light and dark modes before submitting.

```bash
node bin/svgdiagram.js render "$id" \
  --parameters "library/$id/fixtures/canonical.json" \
  --out /tmp/preview-light.svg

node bin/svgdiagram.js render "$id" \
  --parameters "library/$id/fixtures/canonical.json" \
  --appearance dark \
  --out /tmp/preview-dark.svg
```

Attach screenshots of both light and dark renders to your pull request description so reviewers can evaluate typography, spacing, and visual balance quickly.

## License

By submitting a pull request, you agree that your contributions will be licensed under the repository's [AGPL-3.0 license with the Output Grant](LICENSE).
