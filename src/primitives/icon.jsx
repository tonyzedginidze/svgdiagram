import React from "react";
import { scopeIconIds } from "../icons/icon-sets.js";
import { roundCoordinate } from "../layout/coordinates.js";
import { useTheme } from "../themes/theme-context.js";
import { requireColor, requireIcon, requirePosition, requirePositive } from "./prop-checks.js";
import { primitiveClass, scopedId } from "./svg-ids.js";

// Props a caller chooses (position excluded), as an option schema for generated controls and the source of Icon's
// defaults.
export const ICON_PROPS = Object.freeze({
  icon: { type: "icon", label: "Icon", default: "tabler:rocket" },
  size: { type: "number", min: 8, max: 96, step: 1, label: "Size", default: 32 },
  color: { type: "color", label: "Color", optional: true },
});

// Renders an icon as a positioned group of paths (no nested <svg>), size pixels square from its top-left corner at x, y.
// Single-color icons take color through currentColor, the theme's accent when unset; palette icons (brand logos and
// emoji in their own colors) take none, and throw when given one. Ids inside the icon are scoped to its placement, so
// the same logo can appear more than once in a diagram. icon is required: a default icon would hide a missing one.
export function Icon({ icon, x, y, size = ICON_PROPS.size.default, color }) {
  const { colors } = useTheme();
  const { body, viewBox, palette } = requireIcon(icon, "Icon icon");
  if (palette && color !== undefined) throw new TypeError(`Icon color does not apply to ${icon}, which draws in its own colors; leave color unset`);
  if (!palette) {
    color ??= colors.accent;
    requireColor(color, "Icon color");
  }
  ({ x, y } = requirePosition({ x, y }, "Icon"));
  requirePositive(size, "Icon size");

  const scoped = scopeIconIds(body, scopedId("icon", [icon, x, y, size]));
  // The icon fits the size × size box without distortion: a wide logo (a wordmark) spans the width and is centered
  // vertically, a tall one the reverse.
  const [minX, minY, viewWidth, viewHeight] = viewBox;
  const scale = size / Math.max(viewWidth, viewHeight);
  const left = x + (size - viewWidth * scale) / 2;
  const top = y + (size - viewHeight * scale) / 2;

  return (
    <g
      className={primitiveClass("icon")}
      color={color}
      transform={`translate(${roundCoordinate(left - minX * scale)} ${roundCoordinate(top - minY * scale)}) scale(${scale})`}
      dangerouslySetInnerHTML={{ __html: scoped }}
    />
  );
}
