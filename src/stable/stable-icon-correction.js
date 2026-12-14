import { isUnresolvedIcon, validateIconReplacement, withIconCorrections } from "../icons/icon-correction.js";
import { requiredIcon } from "./parameter-validation.js";

function iconFields(parameters) {
  const fields = [];
  function visit(value, path = []) {
    if (!value || typeof value !== "object") return;
    for (const [key, child] of Object.entries(value)) {
      const target = [...path, key];
      if (key === "icon") fields.push({ value: child, path: target });
      else visit(child, target);
    }
  }
  visit(parameters);
  return fields;
}

function fieldName(path) {
  return path.map((key, index) => /^\d+$/.test(key) ? `[${key}]` : index ? `.${key}` : key).join("");
}

export function schemaHasIcon(schema) {
  if (!schema || typeof schema !== "object") return false;
  return Object.entries(schema).some(([key, child]) => key === "icon" || schemaHasIcon(child));
}

export function stableIconIssues(parameters) {
  return iconFields(parameters).filter(({ value }) => isUnresolvedIcon(value))
    .map(({ value, path }, index) => ({ id: `icon-${index}`, kind: "icon", original: value, path }));
}

// Validation stops at the first unknown icon; the repair names every one, so a single repair can fix them all.
export async function unknownIconFields(parameters) {
  return withIconCorrections(() => iconFields(parameters).flatMap(({ value, path }) => {
    try {
      requiredIcon(value, fieldName(path));
      return [];
    } catch {
      return [`${fieldName(path)} ${JSON.stringify(value)}`];
    }
  }));
}

export function applyStableIconCorrections(parameters, corrections) {
  const result = structuredClone(parameters);
  const targets = new Map(stableIconIssues(parameters).map(issue => [issue.id, issue]));
  for (const { issue, resolved } of corrections) {
    const target = targets.get(issue.id);
    if (!target || target.original !== issue.original || JSON.stringify(target.path) !== JSON.stringify(issue.path)) throw new TypeError("Icon correction target changed");
    targets.delete(issue.id);
    let parent = result;
    for (const key of target.path.slice(0, -1)) parent = parent[key];
    parent[target.path.at(-1)] = validateIconReplacement(issue.original, resolved);
  }
  return result;
}
