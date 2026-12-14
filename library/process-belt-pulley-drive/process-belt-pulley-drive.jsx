import React from "react";
import {
  Badge, Surface, TYPE_SCALE, TextLines, accentShade, accentTint, badgeDimensions, evenCeil, itemColors, mixHex, roundCoordinate, sectorPath,
  styleText, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// A compound pulley seen along its axle: the rim the incoming belt rides on, and a smaller spoked front step that drives
// the outgoing belt, its lightening windows showing the rear disc, and the stage's icon in its hub.
const PULLEY = Object.freeze({
  radius: 50, // rim outer radius, where the incoming belt rides
  rim: 8, // radial width of the rim band
  step: 40, // radius of the front step that drives the next stage
  stepRim: 5, // radial width of the step's rim band
  windows: 5, // lightening windows between the step's spokes
  spoke: 20, // angular width of each spoke, in degrees
  windowInset: 3, // clearance of a window from the hub badge and from the step's rim
  hubSize: "md", // icon badge in the hub
  stepShadow: 2, // how far below the step its contact shade falls on the web
});
// A flat belt of real width: it rides outside each step and the next pulley's rim.
const BELT = Object.freeze({
  width: 6, // band width
  edge: 1, // darker edge drawn either side of the band
});
// Pulleys alternate low and high along the process.
const ZIGZAG = Object.freeze({
  rise: 112, // vertical offset between low and high pulleys
  minPitch: 124, // smallest horizontal distance between consecutive pulleys
  pad: 4, // margin around the drawing
});
// Stage captions sit above high pulleys and below low ones, centered on the pulley.
const CAPTION = Object.freeze({
  maxWidth: 184, // wrap width of a caption
  gap: 12, // clearance between a caption and the belt wrapped on its pulley
  columnGap: 24, // smallest gap between captions on the same row
  lineGap: 4, // gap between number, label and description
});

const stageNumber = (index) => String(index + 1).padStart(2, "0");

// The closed centerline of an open belt from a circle of radius a around from to one of radius b around to: two exact
// external tangent strands, whose touching normals make the angle acos((a - b) / distance) with the line of centers, and
// a wrap round the far side of each circle, the larger circle wrapping more. Both pulleys turn the same way.
function openBelt(from, to, a, b) {
  const dx = to.x - from.x, dy = to.y - from.y, distance = Math.hypot(dx, dy);
  if (!(distance > a + b)) throw new Error("Belted pulleys overlap");
  const theta = Math.atan2(dy, dx), psi = Math.acos((a - b) / distance);
  const on = (center, radius, angle) => [roundCoordinate(center.x + radius * Math.cos(angle)), roundCoordinate(center.y + radius * Math.sin(angle))].join(" ");
  const toLarge = psi > Math.PI / 2 ? 1 : 0, fromLarge = 1 - toLarge;
  return `M${on(from, a, theta + psi)}L${on(to, b, theta + psi)}A${b} ${b} 0 ${toLarge} 0 ${on(to, b, theta - psi)}L${on(from, a, theta - psi)}A${a} ${a} 0 ${fromLarge} 0 ${on(from, a, theta + psi)}Z`;
}

function circlePath(x, y, radius) {
  return `M${x - radius} ${y}A${radius} ${radius} 0 1 1 ${x + radius} ${y}A${radius} ${radius} 0 1 1 ${x - radius} ${y}Z`;
}

// The front step's face with its lightening windows cut out, turned by turn degrees.
function stepFace(x, y, turn) {
  const { step, stepRim, windows, spoke, windowInset } = PULLEY;
  const inner = badgeDimensions(PULLEY.hubSize).badgeSize / 2 + windowInset;
  const span = 360 / windows;
  const holes = Array.from({ length: windows }, (_, index) => {
    const start = turn + index * span + spoke / 2;
    return sectorPath({ cx: x, cy: y, inner, outer: step - stepRim - windowInset, start, end: start + span - spoke });
  });
  return [circlePath(x, y, step), ...holes].join("");
}

export function layoutBeltPulleyDrive({ stages }, measureText, options) {
  const text = styleText(options);
  const captions = stages.map((stage, index) => {
    const wrap = (content, style) => wrapLines(content, { style, maxWidth: CAPTION.maxWidth, wordCap: Infinity, measureText });
    const number = wrapEyebrow(stageNumber(index), { maxWidth: CAPTION.maxWidth, measureText });
    const label = wrap(stage.label, text.title);
    const description = wrap(stage.description, TYPE_SCALE.body);
    return {
      number, label, description, width: Math.max(number.width, label.width, description.width),
      height: number.height + label.height + description.height + CAPTION.lineGap * 2,
    };
  });
  const widest = Math.max(...captions.map(({ width }) => width));
  const pitch = evenCeil(Math.max(ZIGZAG.minPitch, (widest + CAPTION.columnGap) / 2));
  const reach = PULLEY.radius + BELT.width + BELT.edge;
  const isHigh = (index) => index % 2 === 1;
  const above = Math.max(...captions.filter((_, index) => isHigh(index)).map(({ height }) => height));
  const below = Math.max(...captions.filter((_, index) => !isHigh(index)).map(({ height }) => height));
  const side = Math.max(reach, widest / 2) + ZIGZAG.pad;
  const highY = ZIGZAG.pad + above + CAPTION.gap + reach;
  const lowY = highY + ZIGZAG.rise;
  const pulleys = stages.map((stage, index) => {
    const x = side + pitch * index, y = isHigh(index) ? highY : lowY, caption = captions[index];
    const captionY = isHigh(index) ? y - reach - CAPTION.gap - caption.height : y + reach + CAPTION.gap;
    return { index, icon: stage.icon, x, y, face: stepFace(x, y, isHigh(index) ? 0 : 360 / PULLEY.windows / 2), caption, captionY };
  });
  const belts = pulleys.slice(1).map((next, index) =>
    openBelt(pulleys[index], next, PULLEY.step + BELT.width / 2, PULLEY.radius + BELT.width / 2));
  return {
    pulleys, belts,
    width: evenCeil(side * 2 + pitch * (stages.length - 1)),
    height: evenCeil(lowY + reach + CAPTION.gap + below + ZIGZAG.pad),
  };
}

function Belt({ path, fill, edge }) {
  return <g>
    <path d={path} fill="none" stroke={edge} strokeWidth={BELT.width + BELT.edge * 2} strokeLinejoin="round" />
    <path d={path} fill="none" stroke={fill} strokeWidth={BELT.width} strokeLinejoin="round" />
  </g>;
}

export function BeltPulleyDriveBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accents = itemColors(layout.pulleys.length, { ...options, accent: options.accent ?? colors.accent, palette: options.palette || colors.palette });
  const beltFill = mixHex(colors.strong, colors.surface, 0.4), beltEdge = mixHex(colors.strong, colors.surface, 0.12);
  const hub = badgeDimensions(PULLEY.hubSize).badgeSize;
  const shaded = theme.mode !== "dark";
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    {layout.pulleys.map(({ index, icon, x, y, face, caption, captionY }) => {
      const accent = accents[index], shade = accentShade(accent, theme);
      const belt = layout.belts[index];
      let line = captionY;
      const place = (block) => {
        const top = line;
        line += block.height + CAPTION.lineGap;
        return top;
      };
      return <g key={index}>
        <circle cx={x} cy={y} r={PULLEY.radius - 0.5} fill={accentTint(accent, theme)} stroke={shade} strokeWidth={1} />
        <circle cx={x} cy={y} r={PULLEY.radius - PULLEY.rim / 2 - 0.5} fill="none" stroke={accent} strokeWidth={PULLEY.rim - 1} />
        <circle cx={x} cy={y} r={PULLEY.radius - PULLEY.rim} fill="none" stroke={shade} strokeWidth={1} />
        {shaded && <circle cx={x} cy={y + PULLEY.stepShadow} r={PULLEY.step + 1} fill={colors.strong} fillOpacity={0.12} />}
        {belt && <Belt path={belt} fill={beltFill} edge={beltEdge} />}
        <path d={face} fill={colors.surface} fillRule="evenodd" stroke={shade} strokeWidth={1} />
        <circle cx={x} cy={y} r={PULLEY.step - PULLEY.stepRim / 2 - 0.5} fill="none" stroke={mixHex(accent, colors.surface, 0.3)} strokeWidth={PULLEY.stepRim} />
        <Badge icon={icon} size={PULLEY.hubSize} radius="full" x={x - hub / 2} y={y - hub / 2} color={accent} />
        <TextLines x={x} y={place(caption.number)} textLines={caption.number} anchor="middle" textColor={shade} />
        <TextLines x={x} y={place(caption.label)} textLines={caption.label} anchor="middle" textColor={colors.strong} />
        <TextLines x={x} y={place(caption.description)} textLines={caption.description} anchor="middle" textColor={colors.muted} />
      </g>;
    })}
  </g>;
}
