import { DEFAULT_PALETTE } from "../color/palette.js";
import { TYPE_SCALE } from "../text/type-scale.js";
import { AVATAR_SHAPES } from "../primitives/avatar.jsx";

const choice = (label, choices, fallback) => ({ type: "choice", label, choices, default: fallback });

export const DESIGN_STYLE_OPTIONS = Object.freeze({
  cardShape: choice("Card shape", ["square", "rounded", "soft"], "rounded"),
  cardFill: choice("Card fill", ["neutral", "tinted", "solid"], "neutral"),
  colors: choice("Color distribution", ["accent", "palette"], "accent"),
  palette: { type: "colors", label: "Style palette", min: 1, max: 8, default: DEFAULT_PALETTE },
  borderWeight: choice("Card border", ["none", "fine", "regular", "bold"], "regular"),
  shadow: choice("Card shadow", ["none", "lift", "inset", "offset"], "none"),
  typography: choice("Typography", ["compact", "balanced", "poster"], "balanced"),
  iconShape: choice("Icon shape", ["square", "rounded", "circle", "hexagon"], "rounded"),
  iconSize: choice("Icon size", ["md", "lg", "xl"], "lg"),
  iconPaint: choice("Icon fill", ["tint", "solid"], "tint"),
  iconShell: { type: "boolean", label: "Icon shell", default: true },
  spacing: choice("Spacing", ["compact", "balanced", "generous"], "balanced"),
  alignment: choice("Alignment", ["start", "center"], "center"),
  finish: choice("Material", ["flat", "gradient", "glass"], "flat"),
});

export const LINE_STYLE_OPTIONS = Object.freeze({
  lineStyle: choice("Connectors", ["solid", "dashed", "dotted"], "solid"),
  lineWeight: choice("Line weight", ["fine", "regular", "bold"], "regular"),
});
export const TIMELINE_STYLE_OPTIONS = Object.freeze({
  ...LINE_STYLE_OPTIONS,
  markerKind: choice("Milestones", ["ring", "solid", "hollow", "double"], "ring"),
  markerSize: choice("Milestone size", ["sm", "md", "lg"], "md"),
});
export const GRID_STYLE_OPTIONS = Object.freeze({ columns: { type: "number", label: "Columns", min: 2, max: 4, step: 1, default: 4 } });
export const PERSON_STYLE_OPTIONS = Object.freeze({ avatarShape: choice("Avatar shape", AVATAR_SHAPES, "circle") });

// The room a card's shadow takes right of and below the card: a design reserves it in each card's measured size.
const CARD_SHADOW_REACH = Object.freeze({ none: 0, lift: 4, inset: 0, offset: 4 });

export function cardShadowReach(options) {
  return CARD_SHADOW_REACH[options.shadow ?? "none"];
}

export function hasDesignStyleOptions(options) {
  return Boolean(options?.typography);
}

export function styleOptionSchema(options) {
  return Object.fromEntries(Object.entries(options || {}).filter(([, spec]) => ["choice", "boolean", "number", "color", "colors"].includes(spec.type)).map(([name, spec]) => [name, spec.default !== undefined ? spec : { ...spec, default: spec.type === "color" ? "#2563eb" : spec.type === "colors" ? DESIGN_STYLE_OPTIONS.palette.default.slice(0, spec.count) : undefined }]));
}

export function styleGeometry(options) {
  const spacing = { compact: 0, balanced: 1, generous: 2 }[options.spacing];
  return {
    spacing,
    options,
    textScale: styleText(options).title.size / 14,
    padding: 14 + spacing * 6,
    gap: 12 + spacing * 6,
    icon: options.iconSize,
    iconRadius: { square: 2, rounded: 10, circle: "full", hexagon: 4 }[options.iconShape],
    iconShape: options.iconShape === "hexagon" ? "hexagon" : "square",
    shell: options.iconShell,
    centered: options.alignment === "center",
    wash: options.cardFill === "tinted",
    lineWidth: { fine: 1, regular: 1.5, bold: 2 }[options.lineWeight],
    dash: options.lineStyle === "solid" ? undefined : options.lineStyle,
  };
}

export function resolveStyleTheme(theme, options = {}) {
  if (!hasDesignStyleOptions(options)) return theme;
  const material = { finish: theme.mode === "dark" ? "flat" : options.finish || theme.material.finish, depth: "flat" };
  return { ...theme, options, radius: { square: 2, rounded: 10, soft: 20 }[options.cardShape] ?? theme.radius, material, solidMaterial: material, smallMaterial: { ...material, finish: material.finish === "glass" ? "gradient" : material.finish }, variant: options.iconPaint ?? theme.variant, lift: false };
}

export function styleText(options = {}) {
  const size = { compact: 13, balanced: 14, poster: 20 }[options.typography || "balanced"];
  return { title: { ...TYPE_SCALE.title, size, lineSpacing: size + 5 }, description: TYPE_SCALE.body, gap: 6 };
}
