import React from "react";
import {
  englishLabels,
  Callout, Connector, Surface, TextLines, TYPE_SCALE, evenCeil, measureCallout, mixHex, rampColors, roundCoordinate, scopedId, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

const DEGREES = Math.PI / 180;
// One orthographic view for every curve: the camera sits inside the removed eighth, turned azimuth from the x axis and
// raised elevation above the floor, so all three cut faces show.
const VIEW = Object.freeze({ azimuth: 40 * DEGREES, elevation: 28 * DEGREES });
const BALL = Object.freeze({ radius: 156, coreShare: 1.7, arcSteps: 28, shadowReach: 0.5 });
// Where each leader meets its shell: on the lit upright face, this far round from the floor towards the vertical axis.
const ANCHOR = Object.freeze({ turn: 58 * DEGREES, dot: 3.5 });
const LABEL = Object.freeze({ maxWidth: 230, wordCap: 260, gap: 18, elbow: 16, reach: 26 });
const NOTE = Object.freeze({ text: "Equal shell thickness, not to scale", top: 14 });
const PADDING = 24;

const AXES = Object.freeze({ x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] });
// The three cut faces, each a quarter disc between two axes, with the light it receives from the upper left: the floor
// is lit, the face turned to the light keeps its shell's color, the face turned away is shaded.
const FACES = Object.freeze([
  { id: "floor", from: AXES.x, to: AXES.y, light: 0.3 },
  { id: "shaded", from: AXES.z, to: AXES.x, light: -0.3 },
  { id: "lit", from: AXES.y, to: AXES.z, light: 0 },
]);

function project([x, y, z]) {
  const across = -x * Math.sin(VIEW.azimuth) + y * Math.cos(VIEW.azimuth);
  const toward = x * Math.cos(VIEW.azimuth) + y * Math.sin(VIEW.azimuth);
  return [across, toward * Math.sin(VIEW.elevation) - z * Math.cos(VIEW.elevation)];
}

const onFace = (from, to, radius, turn) => project(from.map((part, axis) => radius * (part * Math.cos(turn) + to[axis] * Math.sin(turn))));

function quarterArc(from, to, radius) {
  return Array.from({ length: BALL.arcSteps + 1 }, (_, step) => onFace(from, to, radius, (step / BALL.arcSteps) * (Math.PI / 2)));
}

export function layoutCutawaySphere({ layers }, measureText, localize = englishLabels) {
  const thickness = BALL.radius / (layers.length - 1 + BALL.coreShare);
  const outerRadii = layers.map((_, index) => (index + BALL.coreShare) * thickness);
  const innerRadii = [0, ...outerRadii.slice(0, -1)];
  const callouts = layers.map((layer) => measureCallout(layer, { maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText }));
  const note = wrapLines(localize(NOTE.text), { style: TYPE_SCALE.small, maxWidth: BALL.radius * 2, measureText });

  const rowHeight = Math.max(...callouts.map((callout) => callout.height));
  const pitch = rowHeight + LABEL.gap;
  const columnHeight = layers.length * pitch - LABEL.gap;
  const shadowDrop = roundCoordinate(BALL.radius * (Math.cos(VIEW.elevation) + BALL.shadowReach * Math.sin(VIEW.elevation)));
  const ballHeight = BALL.radius + Math.max(BALL.radius, shadowDrop) + NOTE.top + note.height;
  const centerX = PADDING + BALL.radius;
  const centerY = roundCoordinate(PADDING + Math.max(0, (columnHeight - ballHeight) / 2) + BALL.radius);
  const columnTop = roundCoordinate(centerY - BALL.radius + Math.max(0, (ballHeight - columnHeight) / 2));
  const elbowX = centerX + BALL.radius + LABEL.elbow;
  const labelX = elbowX + LABEL.reach;
  const lit = FACES.find((face) => face.id === "lit");

  const shells = layers.map((_, index) => {
    const row = layers.length - 1 - index;
    const [anchorX, anchorY] = onFace(lit.from, lit.to, (innerRadii[index] + outerRadii[index]) / 2, ANCHOR.turn);
    return {
      inner: innerRadii[index], outer: outerRadii[index], callout: callouts[index], labelY: columnTop + row * pitch,
      anchorX: roundCoordinate(centerX + anchorX), anchorY: roundCoordinate(centerY + anchorY),
    };
  });

  return {
    width: evenCeil(labelX + Math.max(...callouts.map((callout) => callout.width)) + PADDING),
    height: evenCeil(Math.max(columnTop + columnHeight, centerY - BALL.radius + ballHeight) + PADDING),
    centerX, centerY, elbowX, labelX, shells, shadowDrop,
    note: { lines: note, y: roundCoordinate(centerY + Math.max(BALL.radius, shadowDrop) + NOTE.top) },
  };
}

const line = (points, centerX, centerY) => points.map(([x, y]) => `${roundCoordinate(centerX + x)} ${roundCoordinate(centerY + y)}`).join("L");

function bandPath({ from, to }, inner, outer, centerX, centerY) {
  const outerEdge = line(quarterArc(from, to, outer), centerX, centerY);
  const innerEdge = inner > 0 ? line(quarterArc(from, to, inner).reverse(), centerX, centerY) : `${centerX} ${centerY}`;
  return `M${outerEdge}L${innerEdge}Z`;
}

const cornerPath = (radius, centerX, centerY) => `M${FACES.map(({ from, to }) => line(quarterArc(from, to, radius), centerX, centerY)).join("L")}Z`;

function RoundShade({ id, x, y, radius, stops }) {
  return <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={roundCoordinate(x)} cy={roundCoordinate(y)} r={roundCoordinate(radius)}>
    {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
  </radialGradient>;
}

export function CutawaySphereBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const flat = theme.mode === "dark";
  const [light, dark] = flat ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const { centerX, centerY, shells } = layout;
  const fills = rampColors(accent, shells.length, { faintest: 0.74, theme }).reverse();
  const faceFill = (fill, amount) => (amount >= 0 ? mixHex(fill, light, amount) : mixHex(fill, mixHex(accent, dark, 0.45), -amount));
  const skin = fills.at(-1), core = shells[0];
  const skinId = scopedId("cutaway-skin", [skin, centerX, centerY]);
  const coreId = scopedId("cutaway-core", [fills[0], centerX, centerY]);

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <defs>
      <RoundShade id={skinId} x={centerX - BALL.radius * 0.42} y={centerY - BALL.radius * 0.5} radius={BALL.radius * 1.55}
        stops={[[0, mixHex(skin, light, 0.7)], [0.5, mixHex(skin, light, 0.12)], [0.82, mixHex(skin, accent, 0.26)], [1, mixHex(skin, accent, 0.44)]]} />
      <RoundShade id={coreId} x={centerX - core.outer * 0.22} y={centerY - core.outer * 0.36} radius={core.outer * 1.25}
        stops={[[0, mixHex(fills[0], light, 0.5)], [0.45, fills[0]], [1, mixHex(fills[0], dark, 0.34)]]} />
    </defs>
    {flat ? null : <ellipse cx={centerX} cy={roundCoordinate(centerY + BALL.radius * Math.cos(VIEW.elevation))} rx={roundCoordinate(BALL.radius * BALL.shadowReach)}
      ry={roundCoordinate(BALL.radius * BALL.shadowReach * Math.sin(VIEW.elevation))} fill={colors.strong} opacity={0.06} />}
    <circle cx={centerX} cy={centerY} r={BALL.radius} fill={flat ? skin : `url(#${skinId})`} />
    {FACES.map((face) => <g key={face.id}>
      {shells.map((shell, index) => (index === 0 ? null : <path key={index} d={bandPath(face, shell.inner, shell.outer, centerX, centerY)} fill={faceFill(fills[index], face.light)} />)).reverse()}
      {flat ? null : shells.slice(1).map((shell, index) => <path key={index} d={`M${line(quarterArc(face.from, face.to, shell.outer), centerX, centerY)}`}
        fill="none" stroke={light} strokeWidth={1} opacity={0.6} strokeLinecap="round" />)}
    </g>)}
    <path d={cornerPath(core.outer, centerX, centerY)} fill={flat ? fills[0] : `url(#${coreId})`} />
    {shells.map((shell, index) => {
      const leaderY = roundCoordinate(shell.labelY + shell.callout.lineY);
      return <g key={index}>
        <Connector x1={layout.elbowX} y1={leaderY} x2={shell.anchorX} y2={shell.anchorY} color={colors.muted} lineWidth={1} />
        <Callout callout={shell.callout} x={layout.labelX} y={shell.labelY} side="right" anchorX={layout.elbowX} anchorY={leaderY} lineColor={colors.muted} lineWidth={1} />
        <circle cx={shell.anchorX} cy={shell.anchorY} r={ANCHOR.dot} fill={colors.surface} stroke={colors.strong} strokeWidth={1.5} />
      </g>;
    })}
    <TextLines textLines={layout.note.lines} x={centerX} y={layout.note.y} anchor="middle" textColor={colors.muted} />
  </g>;
}
