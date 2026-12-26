# 参与 svgdiagram 开发

[返回中文指南](../zh-Hans.md) · [字段与选项约定](./vocabulary.md) · [英文贡献指南](../../CONTRIBUTING.md)

欢迎参与开发，尤其欢迎提交新图表模板、改进布局和修复问题。

## 配置开发环境

安装时请使用 Node.js 22 或更高版本。运行时也支持 Node.js 20.6 及以上版本和 Bun，但如果 npm 严格检查引擎版本，其中一个依赖项要求使用 Node.js 22。

```bash
git clone https://github.com/tonyzedginidze/svgdiagram.git
cd svgdiagram
npm install
npm run test:quick
```

日常开发时，快速检查命令会构建项目并检查模板目录、SDK、CLI 和 MCP 服务器。要运行完整测试，请依次执行 `npm run build` 和 `npm test`。完整测试还会并行渲染所有语言的译文示例，最多使用两个工作线程，并按语言显示进度。

维护者可运行 `npm run release:prepare` 一次完成构建和打包，再对解压后的文件运行完整测试。验证通过的压缩包和 SHA-256 校验值保存在 `releases/` 下。先用 `npm run release:publish -- --dry-run` 预览发布操作。`npm run release:publish` 会核对校验值并发布同一个压缩包。如有改动，请重新准备发布包。

请让 React 和 React DOM 保持在同一版本系列。升级前，除了运行 Node.js 测试，还要执行 `NODE_ENV=production bun test test/oss.test.mjs`。在 Bun 1.3.8 的生产模式下，React DOM 19.3.1 曾经无法加载。我们已在 Bun 1.3.8 和 1.3.14 上验证过 19.2.9。

## 提交新图表模板

每个模板在 `library/<id>/` 下都有自己的目录。

```text
library/<id>/
  design.json        # 元数据，包括 id、title、description、usageNote、categories、sourceFile
  <id>.jsx           # 从 "svgdiagram-ai/kit" 导入工具的 React SVG 布局组件
  stable.js          # 定义 responseSchema、validate()、systemInstruction、options、render()
  fixtures/
    canonical.json   # 主示例，运行 `node bin/svgdiagram.js design <id>` 时显示
    minimum.json     # 条目数取允许的最小值
    maximum.json     # 条目数取允许的最大值，并填满结构定义中的每个字段
    long-words.json  # 测试单个词或连续字符串过长的情况
    uneven.json      # 测试各条目的标签长度相差悬殊的情况
    unicode.json     # 测试带重音符号的拉丁字母
```

### 每个模板都要满足的要求

1. **只从 `"react"`、`"svgdiagram-ai/kit"` 和同目录下的文件导入代码。** 不得从内部的 `src/` 路径或网络导入模块。
2. **使用[字段与选项约定](./vocabulary.md)中的通用名称。**
3. **准确测量文字，避免内容重叠。** 用 `svgdiagram-ai/kit` 提供的 `measureText` 和 `wrapLines` 测量标签、安排换行，不要靠估算决定框的宽度。
4. **支持浅色和深色主题以及全部 4 种内置西文字体。** 通过 `useTheme()` 读取颜色，不要将只适合浅色主题的十六进制色值写死在代码里。
5. **严格拒绝无效输入。** 只要输入违反 `responseSchema` 的限制，`validate()` 就必须抛出异常。这些限制包括 `maxLength`、`minItems`、`maxItems`、`required`、`enum` 和数值上下限。

### 为新模板提供多语言支持

`canonical.json` 提供英文示例。对于 `src/library/diagram-languages.js` 中列出的其他每种语言，都要在 `src/library/` 下相应的文件中加入新模板的 ID。中文标题索引和其他各语言的模板清单必须与已发布的模板 ID 完全一致，不能多也不能少。

- 将模板名称写入 `titles/<tag>.js`，将说明和使用建议写入 `descriptions/<tag>.js`。
- 将翻译后的示例标题写入 `example-titles/<tag>.js`。在 `examples/<tag>.json` 中，为主示例里每个可见字符串建立原文到译文的映射，包括标题以及无需翻译的品牌名称。保留结构定义中的键名、ID、数值、单位和引用关系。
- 将新增的字段名、选项标签和可选值的显示名称写入 `fields/<tag>.js`。图表内置的标注放在 `labels/<tag>.js` 中，先翻译再测量文字。用户输入的文字须保留原样。

### 添加一种语言

- 在 `src/library/diagram-languages.js` 中添加语言标签和显示名称。按上文列出的文件结构，为所有已发布的模板补齐新语言的内容。文件名和 `--language` 参数使用同一语言标签。
- 在 `src/library/search/<tag>.js` 中添加分类名称和搜索词，再到 `src/library/search/vocabulary.js` 导入并注册这份词表。
- 为命令行工具添加 `bin/messages/<tag>.json`，保留所有占位符。在 `SKILL.md` 和 `skills/svgdiagram/SKILL.md` 中列出新语言。
- 除了完整的 `docs/<tag>.md` 指南，还要翻译贡献指南和词表，分别保存为 `docs/<tag>/contributing.md` 和 `docs/<tag>/vocabulary.md`。在这三份文档之间互加链接，并在 README 和各英文指南的导航中加入新语言。
- 新增字段或选项时，同时更新英文定义和所有译文。检查工具从英文版 `docs/vocabulary.md` 读取字段名、选项名和类型。为了让工具能逐行比对，译文须保留每个名称和类型的原有拼写及其所在的行序。
- 按上文的命令构建并运行测试。用新语言标签检查搜索、将 SVG 保存为文件以及通过管道传递渲染结果的用法。分别用长短两种示例试遍 4 种字体，检查文字显示和图形的边界框。

### 在本地验证模板

提交拉取请求前，请先运行内置检查工具。将示例 ID 换成自己的模板 ID。后面的预览命令会继续使用这里定义的变量，请在同一个终端会话中执行。

```bash
id=swot-quadrant-letter-badges-bullets
npm run check -- "$id" --language zh-Hans
```

`npm run check` 调用 `node bin/svgdiagram.js check`。检查工具会编译模板的 `.jsx` 文件，验证 `design.json`，根据[英文词表](../vocabulary.md)检查字段名和选项，并对 `maximum.json` 作若干处有针对性的修改，确认 `validate()` 会拒绝相应的无效输入。每份测试数据都会用 `light` 和 `dark` 两种外观以及 `inter`、`source-sans-3`、`archivo`、`barlow-condensed` 四种字体的所有组合分别渲染。

对于 `check`，`--language` 只改变提示信息的语言。添加模板或翻译模板库后，请重新构建。要预览中文示例，请给 `design` 和 `render` 传入相同的语言标签。

```bash
node bin/svgdiagram.js design "$id" --language zh-Hans --example > /tmp/example-zh-Hans.json
node bin/svgdiagram.js render "$id" --language zh-Hans --parameters /tmp/example-zh-Hans.json --out /tmp/preview-zh-Hans.svg
```

### 渲染并检查预览图

提交前，请用浏览器分别打开浅色版和深色版 SVG，检查显示效果。以下命令使用刚才保存的简体中文示例。要检查模板自带的英文示例，请将两条命令的输入改为 `--parameters "library/$id/fixtures/canonical.json"` 并去掉 `--language zh-Hans`。

```bash
node bin/svgdiagram.js render "$id" --language zh-Hans \
  --parameters /tmp/example-zh-Hans.json \
  --out /tmp/preview-light.svg

node bin/svgdiagram.js render "$id" --language zh-Hans \
  --parameters /tmp/example-zh-Hans.json \
  --appearance dark \
  --out /tmp/preview-dark.svg
```

请在拉取请求的说明中附上浅色版和深色版的截图，方便审阅者快速检查文字排版、间距和整体视觉平衡。

## 许可证

提交拉取请求即表示你同意按本仓库的[附带输出授权的 AGPL-3.0 许可证](../../LICENSE)授权使用你贡献的内容。
