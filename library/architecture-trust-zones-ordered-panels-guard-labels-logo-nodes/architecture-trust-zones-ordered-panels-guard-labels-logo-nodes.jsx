import { PanelColumnsBody, layoutPanelColumns, mixHex, readableInk } from "svgdiagram-ai/kit";

export { PanelColumnsBody as ZonesBody };

// The panel of the most open zone is barely tinted and the tint deepens zone by zone toward the most protected one, never
// so far that a zone's description stops being readable on it.
const TINT = Object.freeze({ open: 0.04, protected: 0.14 });

const zoneFill = (accent, theme, at, count) => mixHex(accent, theme.colors.surface, 1 - (TINT.open + (TINT.protected - TINT.open) * at / (count - 1)));

// The panel layout with each zone walled by a border and tinted by how far along the trust order it stands.
export async function layoutZones({ groups, nodes, edges }, measureText, options, theme) {
  const layout = await layoutPanelColumns({ groups, nodes, edges }, measureText, options);
  const accent = options.accent ?? theme.colors.accent;
  return {
    ...layout,
    panels: layout.panels.map((panel, at) => {
      const fill = zoneFill(accent, theme, at, groups.length);
      return { ...panel, fill, border: theme.colors.rule, muted: readableInk(theme.colors.muted, theme.colors.strong, fill) };
    }),
  };
}
