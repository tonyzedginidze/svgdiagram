import { HEX_COLOR, mixHex } from "../color/hex-color.js";
import { INK } from "../color/ink.js";
import { DEFAULT_PALETTE } from "../color/palette.js";
import { backgroundColors, normalizeBackground } from "../export/composition/composition-background.jsx";
import { automaticTone } from "../export/composition/composition-style.js";

export class ThemeError extends RangeError {
  constructor(message) { super(message); this.name = "ThemeError"; this.code = "invalid_appearance"; }
}

export const APPEARANCE_IDS = Object.freeze(["light", "dark"]);
export const DEFAULT_APPEARANCE = "light";
export const GROUND_IDS = Object.freeze(["white", "paper", "mist", "night", "black", "tint", "transparent"]);
const FLAT = Object.freeze({ finish: "flat", depth: "flat" });
const LIGHT = Object.freeze({ strong: INK.strong, body: INK.body, muted: INK.muted, faint: INK.faint, rule: INK.rule, edge: INK.edge, surface: INK.white, soft: INK.soft, contrast: INK.black });
const DARK = Object.freeze({ strong: "#f1f5f9", body: "#cbd5e1", muted: "#94a3b8", faint: "#64748b", rule: "#475569", edge: "#334155", surface: "#1e293b", soft: "#172033", contrast: INK.white });

function normalizePaletteColor(color) {
  if (typeof color !== "string" || !HEX_COLOR.test(color)) throw new ThemeError("Colors must be #rgb or #rrggbb hex values");
  const hex = color.toLowerCase();
  return hex.length === 4 ? `#${[...hex.slice(1)].map(digit => digit + digit).join("")}` : hex;
}

export function normalizePalette(palette) {
  if (!Array.isArray(palette) || palette.length < 1 || palette.length > 8) throw new ThemeError("A palette needs 1 to 8 colors");
  return palette.map(normalizePaletteColor);
}

function ground(id, label, background) { return Object.freeze({ id, label, background, tone: automaticTone(background === "transparent" ? ["#ffffff"] : [background]) }); }

export function resolveTheme({ appearance = DEFAULT_APPEARANCE, palette } = {}) {
  if (!APPEARANCE_IDS.includes(appearance)) throw new ThemeError(`Unknown appearance: ${appearance}`);
  const colors = normalizePalette(palette ?? DEFAULT_PALETTE);
  const primary = colors[0];
  const dark = appearance === "dark";
  const neutrals = dark ? DARK : LIGHT;
  const grounds = [
    ground("white", "White", "#ffffff"), ground("paper", "Paper", "#f8fafc"),
    ground("mist", "Mist", mixHex(primary, "#ffffff", 0.94)),
    ground("night", "Night", "#0f172a"), ground("black", "Black", "#020617"),
    ground("tint", "Tint", mixHex(primary, dark ? "#0f172a" : "#ffffff", 0.9)),
    ground("transparent", "Transparent", "transparent"),
  ];
  if (dark) grounds.unshift(grounds.splice(3, 1)[0]);
  return Object.freeze({ id: appearance, label: dark ? "Dark" : "Light", mode: appearance,
    colors: Object.freeze({ ...neutrals, logoSurface: INK.white, accent: primary, palette: Object.freeze(colors), line: neutrals.rule }),
    mix: { tint: dark ? 0.8 : 0.88, shade: 0.35 }, fontId: "inter", material: FLAT, solidMaterial: FLAT, smallMaterial: FLAT,
    variant: "tint", radius: 12, lift: false, grounds: Object.freeze(grounds),
  });
}

export const APPEARANCES = Object.freeze(APPEARANCE_IDS.map(appearance => {
  const theme = resolveTheme({ appearance });
  return { id: appearance, label: theme.label, mode: appearance, grounds: theme.grounds };
}));

export function themeMaterial(theme, { large, solid }) { return !large ? theme.smallMaterial : solid ? theme.solidMaterial : theme.material; }

export function themeOptionDefaults(schema, theme) {
  const defaults = {};
  if (schema.accent) defaults.accent = theme.colors.accent;
  if (schema.accents) defaults.accents = Array.from({ length: schema.accents.count }, (_, i) => theme.colors.palette[i % theme.colors.palette.length]);
  if (schema.palette) defaults.palette = theme.colors.palette;
  return defaults;
}

export function themeExport(theme, { ground: groundId, background, ...canvas } = {}) {
  if (background !== undefined) {
    if (groundId !== undefined) throw new ThemeError("Choose a suggested background or a custom background");
    normalizeBackground(background);
    return { background, tone: "auto", ...canvas };
  }
  const selected = groundId === undefined ? theme.grounds[0] : theme.grounds.find(item => item.id === groundId);
  if (!selected) throw new ThemeError(`Unknown background: ${groundId}`);
  return { background: selected.background, tone: "auto", ...canvas };
}

export function canvasTextReadable(theme, exportOptions = {}) {
  return backgroundColors(normalizeBackground(themeExport(theme, exportOptions).background)).every(color => automaticTone([color]) === (theme.mode === "dark" ? "light" : "dark"));
}
