import React from "react";
import {
  englishLabels,
  Connector, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, amountFormatter, boxFaces, contactShadow, evenCeil, extrusionFaces, mixHex, paletteColor, prismFaceFills,
  roundCoordinate, spreadLabels, styleGeometry, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The view: page px per grid unit, turned azimuth degrees so the tent's open side faces the reader with its front end
// in view, seen from elevation degrees above the ground.
const VIEW = Object.freeze({ scale: 30, azimuth: 22, elevation: 20 });
// The tent in grid units: ridge height (the longest duration), half its width at the ground, the pitch between poles,
// the groundsheet's margin, the guy ropes' reach beyond each end, the ridge beam, canvas seam spacing and the stakes'
// width and height.
const TENT = Object.freeze({ height: 6.5, halfWidth: 3.2, pitch: 2, sheet: 0.35, guy: 2.2, ridge: 0.18, seams: 2, stake: [0.16, 0.45] });
// Poles: radius of their octagonal section; slack brackets: the caps' half length along the ridge.
const POLE = Object.freeze({ radius: 0.12, sides: 8, cap: 0.3 });
// Canvas is amber mixed pale toward the surface; the back gable a little darker; the groundsheet slate, paler.
const COLOR = Object.freeze({ canvas: 0.5, gable: 0.08, sheet: 0.78, pole: 0.35 });
const SHADOW = Object.freeze({ contact: 0.15 });
// Text: label width, the gap below the groundsheet, line gaps and the ghost outline's dash.
const LABEL = Object.freeze({ width: 112, wordCap: 200, gap: 22, lineGap: 1, pad: 10, dash: "5 4", leaderGap: 4 });

const radians = (degrees) => (degrees * Math.PI) / 180;
const turn = [Math.cos(radians(VIEW.azimuth)), Math.sin(radians(VIEW.azimuth))];
const tilt = [Math.sin(radians(VIEW.elevation)), Math.cos(radians(VIEW.elevation))];
const project = ([u, v, z]) => [
  roundCoordinate(VIEW.scale * (u * turn[0] - v * turn[1])),
  roundCoordinate(VIEW.scale * ((u * turn[1] + v * turn[0]) * tilt[0] - z * tilt[1])),
];
const faceAt = (corners) => corners.map(project);
const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});
const pointsOf = (points) => points.map((point) => point.join(",")).join(" ");
const octagon = (u) => Array.from({ length: POLE.sides }, (_, index) => {
  const angle = ((index + 0.5) * 2 * Math.PI) / POLE.sides;
  return [u + POLE.radius * Math.cos(angle), POLE.radius * Math.sin(angle)];
});

export function layoutTentPoles({ tasks, unit, slackLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const wrap = (text, textStyle) => wrapLines(text, { style: textStyle, maxWidth: LABEL.width, wordCap: LABEL.wordCap, measureText });
  const { height: ridge, halfWidth: half, pitch } = TENT;
  const length = pitch * (tasks.length + 1), longest = Math.max(...tasks.map((task) => task.duration));
  const sheet = [[-TENT.sheet, -half - TENT.sheet], [length + TENT.sheet, -half - TENT.sheet], [length + TENT.sheet, half + TENT.sheet], [-TENT.sheet, half + TENT.sheet]];
  const canvas = {
    sheet: sheet.map(([u, v]) => project([u, v, 0])),
    far: faceAt([[0, 0, ridge], [length, 0, ridge], [length, -half, 0], [0, -half, 0]]),
    gable: faceAt([[0, -half, 0], [0, half, 0], [0, 0, ridge]]),
    seams: Array.from({ length: Math.floor(length / TENT.seams) - 1 }, (_, index) => faceAt([[(index + 1) * TENT.seams, 0, ridge], [(index + 1) * TENT.seams, -half, 0]])),
    near: faceAt([[0, 0, ridge], [length, 0, ridge], [length, half, 0], [0, half, 0]]),
    front: faceAt([[length, -half, 0], [length, half, 0], [length, 0, ridge]]),
    ridge: boxFaces(project, [0, -TENT.ridge / 2, ridge], [length, TENT.ridge, TENT.ridge]),
    guys: [faceAt([[0, 0, ridge], [-TENT.guy, 0, 0]]), faceAt([[length, 0, ridge], [length + TENT.guy, 0, 0]])],
    stakes: [-TENT.guy, length + TENT.guy].map((u) => boxFaces(project, [u - TENT.stake[0] / 2, -TENT.stake[0] / 2, 0], [TENT.stake[0], TENT.stake[0], TENT.stake[1]])),
    contact: contactShadow(project, sheet, 0, SHADOW.contact),
  };
  const format = amountFormatter([0, ...tasks.map((task) => task.duration), ...tasks.map((task) => longest - task.duration)], undefined, localize.language);
  const poles = tasks.map((task, index) => {
    const u = pitch * (index + 1), rise = (task.duration / longest) * ridge;
    return {
      ...task, long: task.duration === longest, foot: project([u, 0, 0]),
      faces: extrusionFaces(project, [octagon(u)], 0, rise),
      bracket: task.duration === longest ? null : { line: faceAt([[u, 0, rise], [u, 0, ridge]]), caps: [faceAt([[u - POLE.cap, 0, rise], [u + POLE.cap, 0, rise]]), faceAt([[u - POLE.cap, 0, ridge], [u + POLE.cap, 0, ridge]])] },
      lines: [
        { lines: wrap(task.label, TYPE_SCALE.smallStrong), tone: "strong" },
        { lines: wrap(`${format(task.duration)} ${unit}`, TYPE_SCALE.small), tone: "body" },
        { lines: wrap(`${slackLabel} ${format(longest - task.duration)}`, TYPE_SCALE.small), tone: task.duration === longest ? "long" : "muted" },
      ],
    };
  });
  const solidPoints = [...canvas.sheet, ...canvas.contact, ...canvas.far, ...canvas.gable, ...canvas.near, ...canvas.front, ...canvas.guys.flat(), ...canvas.stakes.flatMap((stake) => Object.values(stake).flat()), ...Object.values(canvas.ridge).flat()];
  const solids = extentOf(solidPoints);
  const labelTop = Math.ceil(solids.maxY + LABEL.gap);
  const widths = poles.map((pole) => Math.ceil(Math.max(...pole.lines.map((part) => part.lines.width))) + LABEL.pad);
  const lefts = spreadLabels(poles.map((pole, index) => ({ center: pole.foot[0], height: widths[index] })), { top: -Infinity, gap: 0 });
  poles.forEach((pole, index) => {
    pole.labelX = roundCoordinate(lefts[index] + widths[index] / 2);
    let y = labelTop;
    pole.lines.forEach((part) => {
      part.y = y;
      y += part.lines.height + LABEL.lineGap;
    });
    pole.labelBottom = y - LABEL.lineGap;
    pole.leader = { from: [pole.foot[0], pole.foot[1] + LABEL.leaderGap], to: [pole.labelX, labelTop - LABEL.leaderGap] };
  });
  const bounds = extentOf([...solidPoints, ...poles.flatMap((pole, index) => [[lefts[index], labelTop], [lefts[index] + widths[index], pole.labelBottom]])]);
  const shift = [Math.ceil(padding - bounds.minX), Math.ceil(padding - bounds.minY)];
  return { width: evenCeil(bounds.maxX + shift[0] + padding), height: evenCeil(bounds.maxY + shift[1] + padding), shift, canvas, poles };
}

export function TentPolesBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const canvasColor = mixHex(paletteColor("amber"), colors.surface, COLOR.canvas), inner = prismFaceFills(canvasColor, theme);
  const gable = mixHex(inner.right, colors.strong, COLOR.gable), sheet = mixHex(paletteColor("slate"), colors.surface, COLOR.sheet);
  const pole = mixHex(paletteColor("slate"), colors.surface, COLOR.pole);
  const tone = { strong: colors.strong, body: colors.body, muted: colors.muted, long: colors.strong };
  const { canvas } = layout;
  const ghost = { fill: "none", stroke: colors.muted, strokeWidth: 1, strokeDasharray: LABEL.dash, strokeLinejoin: "round" };
  return <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
    <SolidShadow points={canvas.contact} kind="contact" />
    <polygon points={pointsOf(canvas.sheet)} fill={sheet} />
    {canvas.guys.map((guy, index) => <polyline key={index} points={pointsOf(guy)} fill="none" stroke={colors.muted} strokeWidth={1} />)}
    {canvas.stakes.map((stake, index) => <StyleSolid key={index} faces={stake} color={pole} treatment={paint} />)}
    <polygon points={pointsOf(canvas.far)} fill={inner.right} />
    {canvas.seams.map((seam, index) => <polyline key={index} points={pointsOf(seam)} fill="none" stroke={gable} strokeWidth={1} />)}
    <polygon points={pointsOf(canvas.gable)} fill={gable} />
    {layout.poles.map((item, index) => <g key={index}>
      <StyleSolid faces={item.faces} color={item.long ? accent : pole} treatment={paint} />
      {item.bracket && <g stroke={colors.muted} strokeWidth={1}>
        <polyline points={pointsOf(item.bracket.line)} fill="none" strokeDasharray="3 3" />
        {item.bracket.caps.map((cap, at) => <polyline key={at} points={pointsOf(cap)} fill="none" />)}
      </g>}
    </g>)}
    <StyleSolid faces={canvas.ridge} color={canvasColor} treatment={paint} />
    <polygon points={pointsOf(canvas.near)} {...ghost} />
    <polygon points={pointsOf(canvas.front)} {...ghost} />
    {layout.poles.map((item, index) => <g key={index}>
      <Connector x1={item.leader.from[0]} y1={item.leader.from[1]} x2={item.leader.to[0]} y2={item.leader.to[1]} color={item.long ? accent : colors.muted} lineWidth={1} />
      {item.lines.map((part, at) => <TextLines key={at} textLines={part.lines} x={item.labelX} y={part.y} anchor="middle" textColor={tone[part.tone]} />)}
    </g>)}
  </g>;
}
