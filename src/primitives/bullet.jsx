import React from "react";
import { roundCoordinate } from "../layout/coordinates.js";
import { useTheme } from "../themes/theme-context.js";
import { BADGE_COUNT, BADGE_SIZES, Badge, measureBadgeLabel } from "./badge.jsx";
import { Connector } from "./connector.jsx";
import { Icon } from "./icon.jsx";
import { LINE_WIDTHS } from "./lines.js";
import { requireColor, requireHexColors, requireIcon, requireMeasured, requireOneOf, requirePosition, requirePositive, requireWholeNumber } from "./prop-checks.js";
import { primitiveClass } from "./svg-ids.js";

// A number sits in a round xs badge without a shell or border.
const NUMBER_BADGE = Object.freeze({ size: "xs" });

// Each kind's default width, the width the text beside it indents past: a dot's diameter, a drawn check's or dash's
// width with its stroke, a numbered circle (an xs badge), or an icon's box. Layouts read it to indent their text.
export const BULLET_GEOMETRY = Object.freeze({
  dot: Object.freeze({ width: 5 }),
  check: Object.freeze({ width: 12 }),
  dash: Object.freeze({ width: 8 }),
  number: Object.freeze({ width: BADGE_SIZES[NUMBER_BADGE.size].badgeSize }),
  icon: Object.freeze({ width: 14 }),
});
export const BULLET_KINDS = Object.freeze(Object.keys(BULLET_GEOMETRY));
// A drawn check's or dash's stroke, and the gap the text keeps past the bullet's width: a point's text starts
// BULLET_GEOMETRY[kind].width + BULLET.gap from the bullet's left edge.
export const BULLET = Object.freeze({ lineWidth: LINE_WIDTHS.regular, gap: 10 });

// Props a caller chooses (position, line spacing, width, and content excluded), as an option schema for generated
// controls and the source of Bullet's defaults. An unset color is the theme's accent.
export const BULLET_PROPS = Object.freeze({
  kind: { type: "choice", choices: BULLET_KINDS, label: "Kind", default: "dot" },
  color: { type: "color", label: "Color", optional: true },
});
// The check's corners as shares of its box, a short stroke down into the corner and a long one up to the right.
const CHECK_POINTS = Object.freeze([[0.1, 0.55], [0.38, 0.82], [0.9, 0.2]]);

// A number bullet's number, 1 to 99, measured as the label of the xs badge it sits in.
export function measureBulletNumber(number, { measureText }) {
  requireWholeNumber(number, { min: 1, max: BADGE_COUNT.max }, "Bullet number");
  return measureBadgeLabel(String(number), { size: NUMBER_BADGE.size, measureText });
}

function requireContent({ kind, number, icon, width, color }) {
  if ((number !== undefined) !== (kind === "number")) throw new TypeError("Bullet takes number exactly when its kind is number");
  if ((icon !== undefined) !== (kind === "icon")) throw new TypeError("Bullet takes icon exactly when its kind is icon");
  if (kind === "icon") requireIcon(icon, "Bullet icon");
  if (kind === "number") {
    requireMeasured(number, ["size", "text"], "Bullet number", "measureBulletNumber");
    if (number.size !== NUMBER_BADGE.size) throw new TypeError("Bullet number must come from measureBulletNumber");
    if (width !== undefined) throw new TypeError("A number bullet has the xs badge's width");
    requireHexColors([color], "Bullet color");
  }
}

function checkPath(x, center, size) {
  const top = center - size / 2;
  return CHECK_POINTS.map(([px, py], index) => `${index ? "L" : "M"}${roundCoordinate(x + px * size)} ${roundCoordinate(top + py * size)}`).join("");
}

// A bullet for a list: its left edge at x, centered on the first line of text whose line box starts at y and is
// lineSpacing tall, so it lines up with the line however many lines the point wraps to. kind draws a small accent dot,
// a drawn check, a short dash, a tinted circle holding number (from measureBulletNumber), or any icon, in color (the theme's accent by default).
export function Bullet({ x, y, lineSpacing, color, kind = BULLET_PROPS.kind.default, width, number, icon }) {
  const { colors } = useTheme();
  color ??= colors.accent;
  requireOneOf(kind, BULLET_KINDS, "Bullet kind");
  requireContent({ kind, number, icon, width, color });
  width ??= BULLET_GEOMETRY[kind].width;
  ({ x, y } = requirePosition({ x, y }, "Bullet"));
  requirePositive(lineSpacing, "Bullet lineSpacing");
  requirePositive(width, "Bullet width");
  requireColor(color, "Bullet color");
  const center = roundCoordinate(y + lineSpacing / 2);
  return <g className={primitiveClass("bullet", [kind !== BULLET_PROPS.kind.default && kind])}><BulletMark x={x} center={center} width={width} kind={kind} number={number} icon={icon} color={color} /></g>;
}

function BulletMark({ x, center, width, kind, number, icon, color }) {
  if (kind === "dot") return <circle cx={x + width / 2} cy={center} r={width / 2} fill={color} />;
  if (kind === "check") {
    return <path d={checkPath(x, center, width)} fill="none" stroke={color} strokeWidth={BULLET.lineWidth} strokeLinecap="round" strokeLinejoin="round" />;
  }
  if (kind === "dash") {
    const inset = BULLET.lineWidth / 2;
    return <Connector x1={x + inset} y1={center} x2={x + width - inset} y2={center} color={color} lineWidth={BULLET.lineWidth} cap="round" />;
  }
  if (kind === "number") {
    return <Badge label={number} size={NUMBER_BADGE.size} x={x} y={center - width / 2} radius="full" shell={false} borderStyle="none" color={color} />;
  }
  return <Icon icon={icon} x={x} y={center - width / 2} size={width} color={requireIcon(icon, "Bullet icon").palette ? undefined : color} />;
}

