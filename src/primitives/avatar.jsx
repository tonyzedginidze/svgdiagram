import React from "react";
import { STATUS_TONES, STATUS_TONE_IDS } from "../color/palette.js";
import { unsupportedCharacter } from "../fonts/font-registry.js";
import { drawableText, uppercaseText } from "../text/drawable-text.js";
import { BADGE_PROPS, BADGE_SIZE_KEYS, BADGE_VARIANTS, Badge, badgeLabelBlock, badgeLabelFontSize, badgeMaterial, requireBadgeLabelFits } from "./badge.jsx";
import { DEPTHS, FINISHES } from "./finish.jsx";
import { useTheme } from "../themes/theme-context.js";
import { requireBoolean, requireHexColors, requireIcon, requireMeasured, requireOneOf, requirePosition, requireText } from "./prop-checks.js";
import { primitiveClass } from "./svg-ids.js";

// circle rounds the avatar fully; square is a badge's rounded square, at its size's corner radius.
export const AVATAR_SHAPES = Object.freeze(["circle", "square"]);

// The longest name an avatar takes.
const NAME = Object.freeze({ maxLength: 64 });
// The largest initials type per badge size. Measurement fits wider initials inside the circular shell.
// An xs avatar has no room for initials and takes an icon.
export const AVATAR_INITIALS_SIZES = Object.freeze({ sm: 9, md: 12, lg: 16, xl: 22 });

// Props a caller chooses (position and the measured avatar excluded), as an option schema for generated controls and the
// source of Avatar's defaults. An unset color, variant, finish, or depth follows the theme, and an unset status draws no status
// ring.
export const AVATAR_PROPS = Object.freeze({
  color: { type: "color", label: "Color", optional: true },
  variant: { type: "choice", choices: BADGE_VARIANTS, label: "Variant", optional: true },
  shape: { type: "choice", choices: AVATAR_SHAPES, label: "Shape", default: "circle" },
  shell: { type: "boolean", label: "Shell", default: BADGE_PROPS.shell.default },
  finish: { type: "choice", choices: FINISHES, label: "Finish", optional: true },
  depth: { type: "choice", choices: DEPTHS, label: "Depth", optional: true },
  status: { type: "choice", choices: STATUS_TONE_IDS, label: "Status ring", optional: true },
  presence: { type: "choice", choices: STATUS_TONE_IDS, label: "Presence dot", optional: true },
});

// The 32-bit FNV-1a hash avatarColor picks a palette color with: stable across runs and spread evenly for short names.
const NAME_HASH = Object.freeze({ offset: 0x811c9dc5, prime: 0x01000193 });

function requireAvatarName(name) {
  const trimmed = requireText(name, "Avatar name");
  if (trimmed.length > NAME.maxLength) throw new RangeError(`Avatar name must be at most ${NAME.maxLength} characters`);
  return trimmed;
}

// A color for a person from palette, the same for the same name (ignoring case and surrounding space) on every render, so
// a team's avatars differ without the design assigning each one.
export function avatarColor(name, palette) {
  const key = requireAvatarName(name).toLowerCase();
  if (!Array.isArray(palette) || !palette.length) throw new TypeError("avatarColor palette must be a non-empty list of colors");
  requireHexColors(palette, "avatarColor palette");
  let hash = NAME_HASH.offset;
  for (const character of key) hash = Math.imul(hash ^ character.codePointAt(0), NAME_HASH.prime) >>> 0;
  return palette[hash % palette.length];
}

// Two initials: the first letters of the first and last words (Maya Chen gives MC), or the first two letters of a
// one-word name; words without a letter, such as a dash, are skipped.
export function initials(name, language) {
  const trimmed = drawableText(requireAvatarName(name));
  const words = trimmed.split(/\s+/).filter((word) => /\p{L}/u.test(word));
  const letters = (word) => word.match(/\p{L}/gu);
  const result = !words.length ? [...trimmed][0]
    : words.length === 1 ? letters(words[0]).slice(0, 2).join("") : `${letters(words[0])[0]}${letters(words.at(-1))[0]}`;
  const upper = uppercaseText(result, language);
  const unsupported = unsupportedCharacter(upper);
  if (unsupported) throw new RangeError(`Avatar initials of "${name}" contain "${unsupported}", which the fonts cannot draw`);
  return upper;
}

// Measures an avatar of a badge size: exactly one of a name, shown as its initials in AVATAR_INITIALS_SIZES' type (sm and
// larger), or an icon (a role icon when the name is unknown), which needs no measuring. size defaults to the badge's.
export function measureAvatar({ name, icon }, { size = BADGE_PROPS.size.default, measureText }) {
  if ((name === undefined) === (icon === undefined)) throw new TypeError("Avatar needs exactly one of name or icon");
  requireOneOf(size, BADGE_SIZE_KEYS, "Avatar size");
  if (icon !== undefined) {
    requireIcon(icon, "Avatar icon");
    return { size, icon, label: null };
  }
  const fontSize = AVATAR_INITIALS_SIZES[size];
  if (fontSize === undefined) throw new RangeError(`Avatar initials need size ${Object.keys(AVATAR_INITIALS_SIZES)[0]} or larger; give an xs avatar an icon`);
  const text = initials(name, measureText.language);
  const label = badgeLabelBlock(text, { size, fontSize, measureText });
  const fittedSize = badgeLabelFontSize(label, { shape: BADGE_PROPS.shape.default, shell: true, radius: "full", ring: false });
  return { size, icon: null, label: fittedSize === fontSize ? label : badgeLabelBlock(text, { size, fontSize: fittedSize, measureText }) };
}

// A person's avatar from measureAvatar with its top-left corner at x, y, a badge of the measured size: the initials, or
// the icon, painted as the badge's variant in color (the theme's accent by default): the initials in the accent's shade
// and an icon in the full accent on its tint, or both contrasting on a solid accent. shell wraps it in the badge's shell
// with a quiet border; without it the colored surface is the whole avatar. finish and depth set its material as on a
// Badge, and status draws a Badge's status ring in that tone, on the shell's edge. presence puts a dot in a status tone on
// the top-right edge, a Badge's status dot, for whether the person is online, away, or busy. Unset, every prop with a
// default takes AVATAR_PROPS'.
export function Avatar({
  avatar, x, y, color, variant, shape = AVATAR_PROPS.shape.default, shell = AVATAR_PROPS.shell.default, finish, depth,
  status, presence,
}) {
  const theme = useTheme();
  color ??= theme.colors.accent;
  variant ??= theme.variant;
  requireMeasured(avatar, ["size", "icon", "label"], "Avatar avatar", "measureAvatar");
  const { size, icon, label } = avatar;
  ({ x, y } = requirePosition({ x, y }, "Avatar"));
  requireHexColors([color], "Avatar color");
  requireOneOf(variant, BADGE_VARIANTS, "Avatar variant");
  requireOneOf(shape, AVATAR_SHAPES, "Avatar shape");
  requireBoolean(shell, "Avatar shell");
  if (status !== undefined) requireOneOf(status, STATUS_TONE_IDS, "Avatar status");
  if (presence !== undefined) requireOneOf(presence, STATUS_TONE_IDS, "Avatar presence");
  const radius = shape === "circle" ? "full" : undefined;
  if (label) requireBadgeLabelFits(label, { shape: BADGE_PROPS.shape.default, shell, radius, ring: false, status }, "Avatar initials");
  const logo = icon !== null && requireIcon(icon, "Avatar icon").palette;
  ({ finish, depth } = badgeMaterial({ theme, finish, depth, size, color, variant, shell, logo, what: "Avatar" }));
  const content = label ? { label } : { icon };
  const className = primitiveClass("avatar", [
    size, shape !== AVATAR_PROPS.shape.default && shape, variant !== "tint" && variant, !shell && "bare",
    status !== undefined && `status-${status}`, presence !== undefined && `presence-${presence}`, finish !== "flat" && `finish-${finish}`, depth !== "flat" && `depth-${depth}`,
  ]);
  return (
    <g className={className}>
      <Badge
        {...content}
        size={size}
        x={x}
        y={y}
        color={color}
        variant={variant}
        radius={radius}
        shell={shell}
        borderStyle={shell ? "neutral" : "none"}
        finish={finish}
        depth={depth}
        status={status}
        {...(presence !== undefined && { count: "dot", countColor: STATUS_TONES[presence] })}
      />
    </g>
  );
}
