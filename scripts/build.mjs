import { copyFile, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, extname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { transform } from "esbuild";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SRC_DIR = resolve(ROOT, "src");
const LIBRARY_DIR = resolve(ROOT, "library");
const DIST_DIR = resolve(ROOT, "dist");
const DIST_LIBRARY_DIR = resolve(DIST_DIR, "library");
const JSX_IMPORT_SPECIFIER = /((?:from|import)\s*\(?\s*["']\.[^"']+)\.jsx(["'])/g;

async function walkFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = resolve(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walkFiles(full));
    else if (entry.isFile()) files.push(full);
  }
  return files;
}

function rewriteJsxSpecifiers(code) {
  return code.replace(JSX_IMPORT_SPECIFIER, "$1.js$2");
}

async function compileCodeFile(sourcePath, targetPath) {
  const ext = extname(sourcePath);
  const raw = await readFile(sourcePath, "utf8");
  const rewritten = rewriteJsxSpecifiers(raw);
  const outputPath = ext === ".jsx" ? targetPath.slice(0, -4) + ".js" : targetPath;
  await mkdir(dirname(outputPath), { recursive: true });
  if (ext === ".jsx") {
    const result = await transform(rewritten, {
      loader: "jsx",
      jsx: "automatic",
      format: "esm",
      target: "node20",
      sourcefile: sourcePath,
    });
    await writeFile(outputPath, result.code, "utf8");
  } else {
    await writeFile(outputPath, rewritten, "utf8");
  }
}

async function runPool(items, concurrency, worker) {
  let index = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (index < items.length) {
      const current = items[index++];
      await worker(current);
    }
  });
  await Promise.all(runners);
}

export async function buildDesign(id) {
  const srcDir = resolve(LIBRARY_DIR, id);
  const outDir = resolve(DIST_LIBRARY_DIR, id);
  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  const entries = await readdir(srcDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isFile() && (entry.name.endsWith(".js") || entry.name.endsWith(".jsx"))) {
      await compileCodeFile(resolve(srcDir, entry.name), resolve(outDir, entry.name));
    } else if (entry.isFile() && entry.name === "design.json") {
      await copyFile(resolve(srcDir, entry.name), resolve(outDir, entry.name));
    }
  }
  const canonical = resolve(srcDir, "fixtures", "canonical.json");
  await mkdir(resolve(outDir, "fixtures"), { recursive: true });
  await copyFile(canonical, resolve(outDir, "fixtures", "canonical.json"));
}

async function buildCatalogIndex(designIds) {
  const records = await Promise.all(designIds.map(async (id) => {
    const record = JSON.parse(await readFile(resolve(LIBRARY_DIR, id, "design.json"), "utf8"));
    return {
      id: record.id,
      title: record.title,
      description: record.description,
      usageNote: record.usageNote,
      categories: record.categories,
      wet: record.wet ?? null,
      sourceFile: record.sourceFile,
      stableCapable: true,
    };
  }));
  await writeFile(resolve(DIST_LIBRARY_DIR, "catalog-index.json"), JSON.stringify(records), "utf8");
  return records.length;
}

async function buildIconsIndex() {
  const { ICON_SET_IDS, describeIconSet } = await import(new URL("../dist/icons/icon-sets.js", import.meta.url));
  const index = {};
  for (const setId of ICON_SET_IDS) {
    const info = describeIconSet(setId);
    index[setId] = {
      title: info.title,
      version: info.version,
      license: info.license,
      palette: info.palette,
      names: info.names,
    };
  }
  await writeFile(resolve(DIST_DIR, "icons-index.json"), JSON.stringify(index), "utf8");
  return Object.values(index).reduce((sum, item) => sum + item.names.length, 0);
}

export async function buildAll() {
  const started = Date.now();
  await rm(DIST_DIR, { recursive: true, force: true });
  await mkdir(DIST_LIBRARY_DIR, { recursive: true });

  const srcFiles = (await walkFiles(SRC_DIR)).filter(file => [".js", ".jsx", ".json"].includes(extname(file)));
  await runPool(srcFiles, 16, async file => {
    const output = resolve(DIST_DIR, relative(SRC_DIR, file));
    if (extname(file) !== ".json") return compileCodeFile(file, output);
    await mkdir(dirname(output), { recursive: true });
    await copyFile(file, output);
  });

  const entries = await readdir(LIBRARY_DIR, { withFileTypes: true });
  const designIds = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  await runPool(designIds, 16, (id) => buildDesign(id));

  const designCount = await buildCatalogIndex(designIds);
  const iconCount = await buildIconsIndex();
  const elapsed = ((Date.now() - started) / 1000).toFixed(2);
  console.log(`Built ${srcFiles.length} engine modules, ${designCount} templates, and ${iconCount} indexed icons in ${elapsed}s.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const flagIndex = process.argv.indexOf("--design");
  if (flagIndex !== -1 && process.argv[flagIndex + 1]) {
    await buildDesign(process.argv[flagIndex + 1]);
  } else {
    await buildAll();
  }
}
