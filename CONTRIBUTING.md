# Contributing to svgdiagram

Contributions are welcome, especially new diagram templates, layout improvements, and bug fixes.

## Development setup

Requires Node.js 20.6+ or Bun.

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram
npm install
npm run build
npm test
```

## Contributing a new diagram template

Every template lives in its own folder under `library/<id>/`:

```text
library/<id>/
  design.json        # metadata: id, title, description, usageNote, categories, sourceFile
  <id>.jsx           # React SVG layout component importing from "svgdiagram-ai/kit"
  stable.js          # responseSchema, validate(), systemInstruction, options, render()
  fixtures/
    canonical.json   # primary working example shown by `svgdiagram design <id>`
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

### Validate your template locally

Run the built-in checker before opening a pull request:

```bash
npm run check <your-design-id>
```

`svgdiagram check` compiles your `.jsx` template, validates `design.json` and `docs/vocabulary.md` compliance, checks that `validate()` rejects every schema violation on `maximum.json`, and renders every fixture in both `light` and `dark` appearances across all 4 fonts (`inter`, `source-sans-3`, `archivo`, `barlow-condensed`).

### Render a visual preview

Inspect your rendered SVG in a browser in both light and dark modes before submitting:

```bash
node bin/svgdiagram.js render <your-design-id> \
  --parameters library/<your-design-id>/fixtures/canonical.json \
  --out /tmp/preview-light.svg

node bin/svgdiagram.js render <your-design-id> \
  --parameters library/<your-design-id>/fixtures/canonical.json \
  --appearance dark \
  --out /tmp/preview-dark.svg
```

Attach screenshots of both light and dark renders to your pull request description so reviewers can evaluate typography, spacing, and visual balance quickly.

## License

By submitting a pull request, you agree that your contributions will be licensed under the repository's [AGPL-3.0 license with the Output Grant](LICENSE).
