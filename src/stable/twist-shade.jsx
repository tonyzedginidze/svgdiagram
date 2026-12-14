import React from "react";
import { roundedPolygonPath } from "../layout/polygon.js";
import { scopedId } from "../primitives/svg-ids.js";
import { useTheme } from "../themes/theme-context.js";
import { mixHex } from "../color/hex-color.js";
import { requireColor } from "../primitives/prop-checks.js";

// How a twisted face changes where it turns edge-on: the face turning away from the light darkens toward the theme's
// strongest ink, the face turning toward it brightens toward its surface, each mixed into the face's own color so the hue
// holds, and fading to nothing at the face's flat end.
const TWIST_TONES = Object.freeze({ shade: Object.freeze({ role: "strong", mix: 0.32 }), light: Object.freeze({ role: "surface", mix: 0.4 }) });

// The shading over one lobe of a half twist (twistLobes) in its face's color, from its flat end (from) toward the edge-on
// middle (to), so the face reads as curving away (tone shade) or toward the light (tone light). A pale face deepens toward
// its own accent (toward) rather than the theme's ink, which would gray it. Dark appearance leaves it out, as it does every
// solid's gradients.
export function TwistShade({ points, from, to, color, toward, tone = "shade", radius = 0 }) {
  const theme = useTheme();
  if (theme.mode === "dark") return null;
  requireColor(color, "TwistShade color");
  if (!TWIST_TONES[tone]) throw new TypeError(`TwistShade tone must be one of ${Object.keys(TWIST_TONES).join(", ")}`);
  if (toward !== undefined) requireColor(toward, "TwistShade toward");
  const { role, mix } = TWIST_TONES[tone], shade = mixHex(color, tone === "shade" && toward ? toward : theme.colors[role], mix);
  const id = scopedId("twist-shade", [from, to, shade]);
  return <g>
    <defs>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]}>
        <stop offset="0" stopColor={shade} stopOpacity="0" />
        <stop offset="1" stopColor={shade} stopOpacity="1" />
      </linearGradient>
    </defs>
    <path d={roundedPolygonPath(points, radius)} fill={`url(#${id})`} />
  </g>;
}
