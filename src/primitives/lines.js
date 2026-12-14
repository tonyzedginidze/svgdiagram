// The vocabulary every line and edge shares: the directions it runs, its dash presets, its caps, and its thickness.

export const ORIENTATIONS = Object.freeze(["horizontal", "vertical"]);

// Dash presets every dash prop accepts, for an optional, planned, or secondary line or border; any dasharray string of
// non-negative numbers (not all zero) works too.
export const DASHES = Object.freeze({ dashed: "6 4", dotted: "2 3" });

export const LINE_CAPS = Object.freeze(["butt", "round"]);

// The stroke widths primitives draw with: hairline for borders, rules, and quiet rings; light for annotations (leaders,
// axes, brackets, node edges, outlines); regular for connectors, drawn marks, and emphasis.
export const LINE_WIDTHS = Object.freeze({ hairline: 1, light: 1.5, regular: 2 });
