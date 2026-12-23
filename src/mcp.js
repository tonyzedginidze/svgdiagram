import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { z } from "zod";
import {
  APPEARANCE_IDS,
  DESIGN_CATEGORY_IDS,
  FALLBACK_ICON,
  textRepairNotice,
  FONT_IDS,
  LANGUAGE_TAGS,
  STYLE_IDS,
  getDesign,
  listDesigns,
  renderDiagram,
  searchIcons,
} from "./sdk.js";

const MCP_INSTRUCTIONS = [
  "When the user asks for a diagram, use list_diagram_designs to find a layout: without arguments it offers 25 reliable starting layouts, and with a query or category it searches every published layout, best match first.",
  "Search by the shape of the content (steps, hierarchy, comparison, timeline, architecture), not only its topic, and choose by each layout's usageNote.",
  "Then call get_diagram_design to get its exact parameterSchema, design options, and example content, and call render_diagram with the user's real facts (do not invent numbers, names, or extra items to fill slots).",
  "Use find_diagram_icons for icon fields; never invent icon IDs.",
  "Use the same language tag in search, design and render for localized examples, fixed labels and regional glyphs. Preserve Latin, Simplified Chinese and Japanese labels and punctuation, respect maxLength and keep schema keys and IDs unchanged. Search in Chinese, Japanese, English, German, Spanish, French or Portuguese. For Japanese labels without kana, pass language ja.",
  "Use appearance \"dark\" or background \"transparent\" when the diagram targets dark docs or slides.",
  "Pass outPath (a descriptive kebab-case .svg path, such as docs/architecture.svg) to render_diagram whenever saving a file so the SVG is written directly to disk instead of filling context.",
  "If render_diagram returns an error, fix only what the error names and call render_diagram again with the same design (up to two retries). Everything renders 100% locally with no network access or API key.",
].join(" ");

const language = z.enum(LANGUAGE_TAGS).optional().describe("Language for examples or regional glyphs. Use ja for Japanese text without kana. Never translates supplied text.");

const renderInputSchema = z.object({
  language,
  design: z.string().min(1).max(140),
  parameters: z.record(z.string(), z.unknown()),
  outPath: z.string().min(1).max(500).optional().describe("Optional local .svg file path to write directly to disk (recommended to avoid returning large SVG markup in context)."),
  title: z.string().max(140).optional(),
  font: z.enum(FONT_IDS).default("inter"),
  style: z.enum(STYLE_IDS).default("clean"),
  appearance: z.enum(APPEARANCE_IDS).optional().describe("Light (default) or dark neutral surfaces and text. Use dark for dark-mode docs or slides."),
  background: z.union([z.literal("transparent"), z.string().regex(/^#[\da-fA-F]{6}$/)]).optional().describe("Canvas background: \"transparent\" or a 6-digit hex color. Omit for the appearance default."),
  palette: z.array(z.string().regex(/^#[\da-fA-F]{6}$/)).min(1).max(8).optional(),
  options: z.record(z.string(), z.unknown()).optional().describe("Design options from get_diagram_design, keyed by option name, such as { \"cardShape\": \"square\" }."),
  caption: z.union([z.string().max(140), z.literal(false)]).optional().describe("Optional small caption line under the diagram. Defaults to none."),
}).strict();

const resultOf = (data, text = JSON.stringify(data)) => ({
  structuredContent: data,
  content: [{ type: "text", text }],
});

export function createLocalMcpServer({ libraryDirectory } = {}) {
  const server = new McpServer(
    { name: "svgdiagram", version: "0.2.0" },
    { instructions: MCP_INSTRUCTIONS },
  );
  const readOnly = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };
  const renderAnnotations = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };

  server.registerTool(
    "list_diagram_designs",
    {
      title: "Find diagram layouts",
      description: "Find published layouts for flowcharts, timelines, comparisons, cycles, organizations and other diagrams. Without arguments it returns 25 reliable starting layouts. With a query it searches every published layout and returns the 25 best matches first, with the total match count: describe the shape of the content in a few plain words (\"customer journey\", \"team structure\", \"pros and cons\", \"steps in a process\"), not its topic. A category narrows the search, or lists that category when given alone. Pass offset 25, 50 and so on for further matches. Read each usageNote to choose, and compare two or three candidates.",
      inputSchema: z.object({
        query: z.string().trim().max(80).optional(),
        language,
        category: z.enum(DESIGN_CATEGORY_IDS).optional(),
        offset: z.number().int().min(0).max(2000).optional(),
      }).strict(),
      annotations: readOnly,
    },
    async (input) => resultOf(await listDesigns({ ...input, libraryDirectory })),
  );

  server.registerTool(
    "get_diagram_design",
    {
      title: "Get diagram content schema",
      description: "Get the exact content schema, supported options and a complete example of the content for a design from list_diagram_designs. Read this before filling content for render_diagram, and model the content on the example. Use only properties and values this schema supports.",
      inputSchema: z.object({
        design: z.string().min(1).max(140),
        language,
      }).strict(),
      annotations: readOnly,
    },
    async ({ design, language }) => resultOf(await getDesign(design, { libraryDirectory, language })),
  );

  server.registerTool(
    "find_diagram_icons",
    {
      title: "Find supported diagram icons",
      description: "Find actual supported UI icon and brand logo IDs by name. Use exact returned IDs for icon fields in diagram content. Results are name matches; choose an icon only when its meaning fits the user's content.",
      inputSchema: z.object({
        query: z.string().trim().min(1).max(64),
      }).strict(),
      annotations: readOnly,
    },
    async ({ query }) => resultOf(searchIcons(query, { limit: 12 })),
  );

  server.registerTool(
    "render_diagram",
    {
      title: "Render a diagram locally to SVG",
      description: "Render the requested diagram locally into clean SVG. First call get_diagram_design for parameterSchema and options. Pass design options inside options, colors in palette, and optional appearance (\"dark\") or background (\"transparent\"). Pass outPath to save directly to a local .svg file without returning large SVG markup in context.",
      inputSchema: renderInputSchema,
      annotations: renderAnnotations,
    },
    async (input) => {
      try {
        const { outPath, ...renderInput } = input;
        const output = await renderDiagram(renderInput, { libraryDirectory });
        const fallbackIcons = output.repairs.filter((repair) => repair.to === FALLBACK_ICON);
        const iconNotice = fallbackIcons.length
          ? ` Note: unknown icon(s) ${fallbackIcons.slice(0, 5).map(({ path, from }) => `${path} (${from})`).join(", ")} were replaced with ${FALLBACK_ICON}; call find_diagram_icons for exact IDs.`
          : "";
        const notice = textRepairNotice(output.repairs);
        const warnings = iconNotice + (notice ? " " + notice : "");
        if (outPath) {
          const file = resolve(outPath);
          await mkdir(dirname(file), { recursive: true });
          await writeFile(file, output.svg, "utf8");
          const bytes = Buffer.byteLength(output.svg, "utf8");
          const data = {
            path: file,
            design: output.design,
            title: output.title,
            width: output.width,
            height: output.height,
            bytes,
            repairs: output.repairs,
          };
          return resultOf(data, `Saved ${file} (${output.width} x ${output.height}, ${bytes} bytes).${warnings}`);
        }
        return resultOf(
          output,
          `Rendered ${output.design} at ${output.width} x ${output.height}.${warnings}\n\n${output.svg}`,
        );
      } catch (error) {
        const hint = /^Unknown option\b/.test(error.message)
          ? "Fix the option and call render_diagram again with the same design."
          : "Fix only this in the parameters and call render_diagram again with the same design. If the content cannot fit this design, call get_diagram_design for another design from list_diagram_designs.";
        const message = error.code === "unknown_design" ? error.message : `${error.message}\n${hint}`;
        return { isError: true, content: [{ type: "text", text: message }] };
      }
    },
  );

  return server;
}

export async function runStdioMcpServer(options = {}) {
  const server = createLocalMcpServer(options);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
