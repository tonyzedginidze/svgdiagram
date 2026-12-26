import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { z } from "zod";
import { diagnostic, messages, repairWarnings } from "../bin/messages/index.mjs";
import {
  APPEARANCE_IDS,
  DESIGN_CATEGORY_IDS,
  DIAGRAM_LANGUAGES,
  FONT_IDS,
  LANGUAGE_TAGS,
  STYLE_IDS,
  getDesign,
  listDesigns,
  renderDiagram,
  searchIcons,
} from "./sdk.js";

const searchLanguages = LANGUAGE_TAGS.map(tag => `${DIAGRAM_LANGUAGES[tag]} (${tag})`).join(", ");
const MCP_INSTRUCTIONS = [
  "When the user asks for a diagram, use list_diagram_designs to search by query or category, or browse all layouts 25 at a time with featured layouts first.",
  "Search by the shape of the content (steps, hierarchy, comparison, timeline, architecture), not only its topic, and choose by each layout's usageNote.",
  "Then call get_diagram_design to get its exact parameterSchema, design options, and example content, and call render_diagram with the user's real facts (do not invent numbers, names, or extra items to fill slots).",
  "Use find_diagram_icons for icon fields; never invent icon IDs.",
  `Use the same language tag in search, design and render for localized examples, fixed labels and regional glyphs. Preserve Latin, Chinese, Japanese and Korean labels and punctuation, respect maxLength and keep schema keys and IDs unchanged. Search supports ${searchLanguages}. For shared Han characters, use zh-Hans, zh-Hant, ja or ko.`,
  "Use appearance \"dark\" or background \"transparent\" when the diagram targets dark docs or slides.",
  "Pass outPath (a descriptive kebab-case .svg path, such as docs/architecture.svg) to render_diagram whenever saving a file so the SVG is written directly to disk instead of filling context.",
  "If render_diagram returns an error, fix only what the error names and call render_diagram again with the same design (up to two retries). Everything renders 100% locally with no network access or API key.",
].join(" ");

const language = z.enum(LANGUAGE_TAGS).optional().describe("Language for examples or regional glyphs. For shared Han characters, use zh-Hans, zh-Hant, ja or ko. Never translates supplied text.");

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
    { name: "svgdiagram", version: "0.4.0" },
    { instructions: MCP_INSTRUCTIONS },
  );
  const readOnly = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };
  const renderAnnotations = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };

  server.registerTool(
    "list_diagram_designs",
    {
      title: "Find diagram layouts",
      description: "Find published layouts for flowcharts, timelines, comparisons, cycles, organizations and other diagrams. Returns up to 25 layouts and the total count. Omit query and category to browse the full library, featured layouts first. Search by shape (customer journey, team structure, pros and cons) for the best matches. A category filters the search or lists that category alone. Keep the same filters and language and pass offset 25, 50 and so on to continue. Read each usageNote to choose, and compare two or three candidates.",
      inputSchema: z.object({
        query: z.string().trim().max(80).optional(),
        language,
        category: z.enum(DESIGN_CATEGORY_IDS).optional(),
        offset: z.number().int().min(0).optional(),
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
    async ({ design, language }) => {
      try {
        return resultOf(await getDesign(design, { libraryDirectory, language }));
      } catch (error) {
        return { isError: true, content: [{ type: "text", text: diagnostic(messages(language), error) }] };
      }
    },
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
      const t = messages(input.language);
      try {
        const { outPath, ...renderInput } = input;
        const output = await renderDiagram(renderInput, { libraryDirectory });
        const warnings = repairWarnings(t, output.repairs);
        const suffix = warnings ? "\n" + warnings : "";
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
          return resultOf(data, t("saved", { ...data, file }) + suffix);
        }
        return resultOf(
          output,
          t("rendered", output) + suffix + "\n\n" + output.svg,
        );
      } catch (error) {
        const message = error.code === "unknown_design"
          ? diagnostic(t, error)
          : diagnostic(t, error) + "\n" + t("renderHint");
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
