// The OSS exporter copies this directory into bin/. Both clients keep JSON, SVG and IDs unchanged.
import { readFileSync, readdirSync } from "node:fs";
import { parseArgs } from "node:util";

const supported = new Map(readdirSync(new URL(".", import.meta.url))
  .filter(name => name.endsWith(".json"))
  .map(name => [name.slice(0, -5).toLowerCase(), name.slice(0, -5)]));
const aliases = {
  zh: "zh-hans", "zh-cn": "zh-hans", "zh-sg": "zh-hans",
  "zh-tw": "zh-hant", "zh-hk": "zh-hant", "zh-mo": "zh-hant", "zh-hant-tw": "zh-hant",
  "ja-jp": "ja", pt: "pt-br", "id-id": "id", "vi-vn": "vi", "ko-kr": "ko",
  "it-it": "it", "nl-nl": "nl", "nl-be": "nl", "tr-tr": "tr", "pl-pl": "pl",
};
const dictionaries = new Map();

function languageTag(language) {
  const name = String(language ?? "").trim().toLowerCase();
  return supported.get(name) || supported.get(aliases[name]);
}

export function normalizeLanguage(values) {
  if (values.language === undefined) return;
  const tag = languageTag(values.language);
  if (!tag) throw new RangeError("Unsupported language. Choose " + Array.from(supported.values()).join(", ") + ".");
  values.language = tag;
}

export function messages(language) {
  const tag = languageTag(language) || "en";
  if (!dictionaries.has(tag)) {
    dictionaries.set(tag, JSON.parse(readFileSync(new URL(`./${tag}.json`, import.meta.url), "utf8")));
  }
  const phrases = dictionaries.get(tag);
  const t = (id, values = {}) => phrases[id].replace(/\{(\w+)\}/g, (_, key) => values[key]);
  t.language = tag;
  return t;
}

// Read only the locale before parsing the command, so even usage errors have the right language.
export function commandLine(args) {
  const parsed = parseArgs({ args, options: { language: { type: "string" } }, strict: false, allowPositionals: true });
  const t = messages(parsed.values.language);
  // Accept both "search --language fr" and "--language fr search", including --help.
  const start = args[0] === "--language" ? 2 : args[0]?.startsWith("--language=") ? 1 : 0;
  const command = args[start];
  return { t, command, rest: [...args.slice(0, start), ...args.slice(start + 1)] };
}

export function usage(t, { version, endpoint } = {}) {
  const name = endpoint ? "node svgdiagram.mjs" : "svgdiagram";
  const title = endpoint ? "" : `svgdiagram v${version} - ${t("title")}\n\n`;
  const json = endpoint ? "" : " [--json]";
  const footer = endpoint ? t("endpoint", { url: endpoint }) : `  mcp                                ${t("mcp")}
  check <id...> [--language <tag>]    ${t("check")}

${t("examples")}
  svgdiagram search SWOT --language ${t.language}
  svgdiagram design swot-quadrant-letter-badges-bullets --language ${t.language} --example > content.json
  svgdiagram render swot-quadrant-letter-badges-bullets --language ${t.language} --parameters content.json --out swot.svg
  svgdiagram icons database
  svgdiagram mcp`;
  return `${title}${t("usage")}  ${name} <command> [options]

  search [words...] [--language <tag>] [--category <id>] [--offset <n>]${json}
    ${t("search")}
  design <id> [--language <tag>]${endpoint ? "" : " [--example]"}
    ${t("design")}${endpoint ? "" : " " + t("example")}
  icons <word...> [--language <tag>]${json}
    ${t("icons")}
  render <id> --parameters <file.json|-> --out ${endpoint ? "<file.svg>" : "<file.svg|->"}
         [--language ${Array.from(supported.values()).join("|")}] [--title <text>] [--style clean|mono|color] [--appearance light|dark]
         [--background transparent|#RRGGBB] [--font inter|source-sans-3|archivo|barlow-condensed]
         [--palette "#6366f1,#10b981"] [--options '{"name":"value"}'] [--caption <text>${endpoint ? " | --no-caption" : ""}]
    ${t("render")}

${footer}`;
}

export function diagnostic(t, error) {
  const detail = error.message;
  if (t.language === "en" || error.name === "UsageError") return detail;
  if (error.code === "unknown_design") return t("unknownDesign");
  if (error.path) return t("file", { file: error.path, detail });
  if (String(error.code).startsWith("ERR_PARSE_ARGS")) return t("badFlag", { detail });
  return t(error.code === "invalid_parameters" ? "invalid" : "problem", { detail });
}

// Report paths, never the text the caller supplied. Keep diagnostics off piped stdout.
export function repairWarnings(t, repairs) {
  const describe = ({ path }) => /^[\w.\[\]]{1,100}$/.test(path) ? path.replace(/^__(title|caption)$/, "$1") : "parameters";
  const fields = list => {
    const rest = list.length > 5 ? " " + t("more", { count: list.length - 5 }) : "";
    return list.slice(0, 5).map(describe).join(", ") + rest;
  };
  const changed = repairs.filter(({ path }) => !/icon$/i.test(path));
  const unknown = repairs.filter(repair => repair.to === "tabler:point");
  return [
    changed.length && t("textFallback", { fields: fields(changed) }),
    unknown.length && t("iconsFallback", { fields: fields(unknown), icon: "tabler:point" }),
  ].filter(Boolean).join("\n");
}
