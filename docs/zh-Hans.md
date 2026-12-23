# 用 SVG Diagram 绘制中文图表

[英文说明](../README.md) · [接口文档](https://docs.svgdiagram.ai/templates/) · [许可证](../LICENSE)

先试试面包店的 SWOT 分析。把“老顾客多”改成你自己的观察，比较优势、劣势、机会和威胁，再决定要不要开第二家店。

[在线编辑这个示例](https://svgdiagram.ai/zh-hans/edit/swot-quadrant-letter-badges-bullets) · [浏览全部中文示例](https://svgdiagram.ai/zh-hans/templates?examples=1)

<img src="https://svgdiagram.ai/examples/zh-Hans/swot-quadrant-letter-badges-bullets.webp" width="460" alt="用 SVG Diagram 绘制中文图表" />

所有 1,073 个模板都可以用中文搜索和编辑。30 个完整的中文示例覆盖全部 27 个分类，包括命令行默认推荐的 25 个模板。其他模板会打开英文示例，可直接替换其中的文字。手动编辑及下载 SVG 或 PNG 均免费，无需注册。

## 在本地生成 SVG

需要 Node.js 22 或更高版本。安装后，搜索和绘图都在本机完成，无需 API 密钥。

```bash
npm install https://github.com/tonyzedginidze/svgdiagram/releases/download/v0.2.0/svgdiagram-ai-0.2.0.tgz
npx svgdiagram-ai search "流程图" --language zh-Hans
npx svgdiagram-ai design swot-quadrant-letter-badges-bullets --language zh-Hans --example > bakery.json
npx svgdiagram-ai render swot-quadrant-letter-badges-bullets --language zh-Hans --parameters bakery.json --out bakery.svg
```

用 UTF-8 打开 `bakery.json`，修改 `strengths.points[0]`，保存后再次运行最后一条命令。省略 `--example` 可查看完整的参数结构、长度限制和样式选项。

## 在 JavaScript 中编辑

```js
import { writeFile } from "node:fs/promises";
import { getDesign, renderDiagram } from "svgdiagram-ai";

const language = "zh-Hans";
const design = "swot-quadrant-letter-badges-bullets";
const { example } = await getDesign(design, { language });
example.strengths.points[0] = "街坊常来买面包";
const { svg } = await renderDiagram({ design, language, parameters: example });
await writeFile("bakery.svg", svg, "utf8");
```

模板 ID、JSON 键名、节点引用和图标 ID 保持不变。`language` 用于选择标题、示例和地区字形，不会翻译输入。中文默认使用 Noto Sans SC，日文纯汉字请指定 `ja`。SVG 会嵌入用到的字形。若提示某个字符不受支持，请按照报错中的字段和 Unicode 码位替换它。

## 让 AI 助手绘图

在项目目录中启动 `npx svgdiagram-ai mcp`，或将它配置为 MCP 客户端的本地 stdio 命令。

> 用简体中文画一张网店订单流程图。从收到订单开始，检查库存，缺货时先补货，付款成功后发货，失败则通知顾客。保存为订单流程.svg。
