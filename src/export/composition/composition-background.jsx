import React from "react";
import { CompositionError } from "./composition-error.js";
import { HEX_COLOR } from "../../color/hex-color.js";

export const MAX_GRADIENT_STOPS = 6;
export const DEFAULT_BACKGROUND = "#ffffff";

function isObject(value) {
  return value && typeof value === "object" && !Array.isArray(value);
}

function color(value, name) {
  if (typeof value !== "string" || !HEX_COLOR.test(value)) throw new CompositionError(`${name} must be a #rgb or #rrggbb color, received ${value}`);
  return value.toLowerCase();
}

function number(value, name, { min, max }) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) {
    throw new CompositionError(`${name} must be in [${min}, ${max}], received ${value}`);
  }
  return value;
}

function normalizeGradient({ angle = 180, stops, ...unknown }) {
  if (Object.keys(unknown).length) throw new CompositionError(`Unknown background option: ${Object.keys(unknown).join(", ")}`);
  if (!Array.isArray(stops) || stops.length < 2 || stops.length > MAX_GRADIENT_STOPS) {
    throw new CompositionError(`background.stops must list 2–${MAX_GRADIENT_STOPS} stops`);
  }
  let previous = 0;
  const normalized = stops.map((stop, index) => {
    const name = `background.stops[${index}]`;
    if (!isObject(stop)) throw new CompositionError(`${name} must be an object with color and at`);
    const at = number(stop.at, `${name}.at`, { min: 0, max: 1 });
    if (at < previous) throw new CompositionError("background.stops must be in order of at");
    previous = at;
    return { color: color(stop.color, `${name}.color`), at };
  });
  return { angle: number(angle, "background.angle", { min: 0, max: 360 }), stops: normalized };
}

// A canvas background: a #rgb or #rrggbb color, "transparent" (null: nothing drawn), or a linear gradient
// { angle, stops: [{ color, at }] } across the whole canvas, a CSS-style angle (0 points up, 90 right) through 2 to
// MAX_GRADIENT_STOPS stops at positions from 0 to 1 in order.
export function normalizeBackground(background = DEFAULT_BACKGROUND) {
  if (background === "transparent") return null;
  if (isObject(background)) return normalizeGradient(background);
  return color(background, "background");
}

// Every color text on the canvas may sit on: the color, every stop of a gradient, or none on a transparent canvas.
export function backgroundColors(background) {
  if (!background) return [];
  return typeof background === "string" ? [background] : background.stops.map((stop) => stop.color);
}

// A short digest keeps gradient ids distinct when several exports are inlined into one page.
function digest(value) {
  let hash = 0x811c9dc5;
  for (const character of value) hash = Math.imul(hash ^ character.codePointAt(0), 0x01000193) >>> 0;
  return hash.toString(36);
}

// Matches CSS linear-gradient: the gradient line passes through the center at the given angle and is long enough for
// the corners to reach the first and last stops.
function gradientLine(angle, width, height) {
  const radians = (angle * Math.PI) / 180;
  const [dx, dy] = [Math.sin(radians), -Math.cos(radians)];
  const half = (Math.abs(width * dx) + Math.abs(height * dy)) / 2;
  return { x1: width / 2 - dx * half, y1: height / 2 - dy * half, x2: width / 2 + dx * half, y2: height / 2 + dy * half };
}

export function Background({ background, width, height }) {
  if (!background) return null;
  if (typeof background === "string") return <rect width={width} height={height} fill={background} />;
  const id = `composition-background-${digest(JSON.stringify([background, width, height]))}`;
  return (
    <g className="composition-background">
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" {...gradientLine(background.angle, width, height)}>
          {background.stops.map((stop, index) => <stop key={index} offset={stop.at} stopColor={stop.color} />)}
        </linearGradient>
      </defs>
      <rect width={width} height={height} fill={`url(#${id})`} />
    </g>
  );
}
