import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export function readPackageJson(specifier) {
  return JSON.parse(readFileSync(fileURLToPath(import.meta.resolve(specifier)), "utf8"));
}

let prebuiltIndex;

export function loadPrebuiltIndex() {
  if (prebuiltIndex === undefined) {
    const indexPath = fileURLToPath(new URL("../icons-index.json", import.meta.url));
    prebuiltIndex = existsSync(indexPath) ? JSON.parse(readFileSync(indexPath, "utf8")) : null;
  }
  return prebuiltIndex;
}
