import { existsSync } from "node:fs";
import { access, lstat, readFile, readdir } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { assertStableDefinition } from "../stable/stable-definition.js";
import { assertDesignCategories } from "./design-categories.js";
import { assertDesignWet } from "./design-wet.js";

export const PACKAGE_DIRECTORY = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
// The public build puts its indexed templates next to this module. The source checkout keeps them at the package root.
export const LIBRARY_DIRECTORY = existsSync(new URL("./catalog-index.json", import.meta.url))
  ? dirname(fileURLToPath(import.meta.url))
  : resolve(PACKAGE_DIRECTORY, "library");
export const DRAFT_DIRECTORY = resolve(PACKAGE_DIRECTORY, "drafts");
const DESIGN_ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const STABLE_FILE = "stable.js";
const PREVIEW_SVG = "preview.svg";
const PREVIEW_PNG = "preview.png";
const METADATA_FIELDS = ["id", "title", "description", "usageNote", "sourceFile"];

function childPath(directory, name) {
  if (typeof name !== "string" || !name || name.includes("\\") || name.split("/").some((part) => !part || part === "." || part === "..")) {
    throw new Error(`Design file name is invalid: ${name}`);
  }
  const path = resolve(directory, name);
  if (!path.startsWith(`${directory}${sep}`)) throw new Error(`Design file escapes its directory: ${name}`);
  return path;
}

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

// Every design folder shares one layout: design.json, its source module, optional stable.js, previews, and fixtures/.
export async function readDesignRecord(directory) {
  const id = directory.split(sep).at(-1);
  let record;
  try { record = JSON.parse(await readFile(resolve(directory, "design.json"), "utf8")); }
  catch (error) { throw new Error(`Could not read design record ${id}: ${error.message}`); }
  if (record.id !== id) throw new Error(`Design folder ${id} holds a record for ${record.id}`);
  for (const field of METADATA_FIELDS) {
    if (typeof record[field] !== "string" || !record[field].trim()) throw new Error(`Design record ${id} is missing ${field}`);
  }
  assertDesignCategories(record.categories, `Design record ${id}`);
  const wet = record.wet === undefined ? null : assertDesignWet(record.wet, `Design record ${id}`);
  const stablePath = resolve(directory, STABLE_FILE);
  return {
    id,
    title: record.title,
    description: record.description,
    usageNote: record.usageNote,
    categories: record.categories,
    wet,
    stableCapable: await exists(stablePath),
    directory,
    sourcePath: childPath(directory, record.sourceFile),
    stablePath,
    previewSvgPath: resolve(directory, PREVIEW_SVG),
    previewPngPath: resolve(directory, PREVIEW_PNG),
  };
}

export async function listDesigns({ libraryDirectory = LIBRARY_DIRECTORY } = {}) {
  const indexPath = resolve(libraryDirectory, "catalog-index.json");
  try {
    const indexed = JSON.parse(await readFile(indexPath, "utf8"));
    if (Array.isArray(indexed)) {
      return indexed.map((record) => {
        const directory = resolve(libraryDirectory, record.id);
        return {
          id: record.id,
          title: record.title,
          description: record.description,
          usageNote: record.usageNote,
          categories: record.categories,
          wet: record.wet ?? null,
          stableCapable: record.stableCapable ?? true,
          directory,
          sourcePath: childPath(directory, record.sourceFile),
          stablePath: resolve(directory, STABLE_FILE),
          previewSvgPath: resolve(directory, PREVIEW_SVG),
          previewPngPath: resolve(directory, PREVIEW_PNG),
        };
      });
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const entries = await readdir(libraryDirectory, { withFileTypes: true }).catch((error) => {
    if (error.code === "ENOENT") return [];
    throw error;
  });
  const directories = entries.filter((entry) => entry.isDirectory() && DESIGN_ID.test(entry.name)).map(({ name }) => name).sort();
  return Promise.all(directories.map((name) => readDesignRecord(resolve(libraryDirectory, name))));
}

function designError(message, code, status) {
  return Object.assign(new Error(message), { code, status });
}

async function findRecord(id, { libraryDirectory = LIBRARY_DIRECTORY } = {}) {
  if (typeof id === "string" && DESIGN_ID.test(id)) {
    const directory = resolve(libraryDirectory, id);
    const entry = await lstat(directory).catch((error) => {
      if (error.code === "ENOENT") return null;
      throw error;
    });
    if (entry?.isDirectory()) return readDesignRecord(directory);
  }
  throw designError(`Unknown design: ${String(id)}`, "unknown_design", 404);
}

// The creative reference form: metadata plus readable source and the raster preview sent to the model.
export async function loadDesignReference(record) {
  try {
    const [source, previewPng] = await Promise.all([readFile(record.sourcePath, "utf8"), readFile(record.previewPngPath)]);
    return { ...record, source, previewPngBase64: previewPng.toString("base64") };
  } catch (error) {
    throw new Error(`Design ${record.id} is missing a readable source or preview: ${error.message}`);
  }
}

export async function loadDesign(id, options) {
  return loadDesignReference(await findRecord(id, options));
}

export async function loadStableDefinition(id, options) {
  const record = await findRecord(id, options);
  if (!record.stableCapable) throw designError(`Stable design is reference-only: ${id}`, "unsupported_design", 422);
  const module = await import(pathToFileURL(record.stablePath).href);
  return assertStableDefinition(module.default, id);
}

export async function listDesignFixtures(id, options) {
  const record = await findRecord(id, options);
  const fixtureDirectory = resolve(record.directory, "fixtures");
  const files = await readdir(fixtureDirectory).catch((error) => {
    if (error.code === "ENOENT") return [];
    throw error;
  });
  return Promise.all(files.filter((name) => name.endsWith(".json")).sort().map(async (name) => {
    const fixture = JSON.parse(await readFile(resolve(fixtureDirectory, name), "utf8"));
    return { id: name.slice(0, -".json".length), parameters: fixture.parameters ?? fixture };
  }));
}
