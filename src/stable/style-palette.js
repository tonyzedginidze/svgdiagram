import { normalizePalette } from "../themes/themes.js";

export function paletteStyleOptions(options, colors) {
  const palette = normalizePalette(colors);
  return { ...options, ...(options.accent !== undefined && { accent: palette[0] }), ...(options.accents && { accents: Array.from({ length: options.accents.length }, (_, i) => palette[i % palette.length]) }), ...(options.palette && { palette }) };
}


export function treatmentOptions(options = {}) {
  return Object.fromEntries(Object.entries(options).filter(([key]) => !["accent", "accents", "palette"].includes(key)));
}
