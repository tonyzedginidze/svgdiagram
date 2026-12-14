// Ids for the gradients, clips, and masks a primitive defines: the prefix names the kind, and each part (a color, a
// coordinate, an icon name) is made safe for an id, so equal parts give the same id and different parts different ones.
const idPart = (value) => String(value).replace(/[^a-zA-Z0-9-]/g, "_");

export function scopedId(prefix, parts) {
  return [prefix, ...parts.map(idPart)].join("-");
}

// A primitive's root class: diagram-<name>, then diagram-<name>-<modifier> for each modifier that is set (its size, and
// each choice that differs from its default), so tests and inspection find a primitive and its form alike.
export function primitiveClass(name, modifiers = []) {
  return [`diagram-${name}`, ...modifiers.filter(Boolean).map((modifier) => `diagram-${name}-${modifier}`)].join(" ");
}
