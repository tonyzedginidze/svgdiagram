import React from "react";
import {
  englishLabels,
  Bracket, Connector, Marker, SolidShadow, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, contactShadow, evenCeil, isometricProjection,
  itemColors, markerExtent, measureBracket, measureLines, rampColors, readableInk, roundCoordinate, shareTexts, spreadLabels, styleGeometry, styleText,
  sumAmounts, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The thinnest sheet the laminate draws, as a share of the total: thinner and its front edge cannot hold its marker.
export const MIN_LAYER_SHARE = 0.07;
// The three-quarter view: the sheets run up and to the right, their depth down and to the right.
const VIEW = Object.freeze({ unitX: Math.SQRT1_2, unitY: 0.3, unitZ: 1 });
// Every sheet is length long and depth deep; the whole stack is height thick, split by value.
const SHEET = Object.freeze({ length: 300, depth: 150, height: 150, shadowSpread: 5 });
// The peeling sheets: the top one lies flat for start of its length and then curls through turn degrees; each sheet
// below starts its curl startStep of the length later on a radius wider by its own thickness plus fan, and the curls
// are sampled every sample degrees.
const CURL = Object.freeze({ start: 0.2, startStep: 0.13, turn: 84, fan: 26, sample: 3 });
// Leader markers sit on each sheet's front edge, inset this far back from its far end.
const ANCHOR = Object.freeze({ inset: 16, marker: "sm" });
// The leaders: how far right of the laminate they turn, the run from there to the labels, the straight shoulder into
// each label, and the gap before its text.
const LEADER = Object.freeze({ exit: 14, run: 40, shoulder: 12, textGap: 8 });
// The layer labels right of the laminate: their wrap width, widest single word, and the gap between labels.
const LABEL = Object.freeze({ maxWidth: 220, wordCap: 300, between: 12 });
// The total bracket left of the bonded end: its gap from the sheets, the gap before its caption, and the caption's wrap width.
const TOTAL = Object.freeze({ gap: 10, labelGap: 8, maxWidth: 130 });
const NOTE = Object.freeze({ gap: 14, text: "Sheet thickness is each layer's share of the stack; the curls are schematic" });
// The base's mix toward the surface: the top sheet takes the full accent.
const RAMP = Object.freeze({ faintest: 0.62 });
const INK_GUTTER = 8;

const radians = (degrees) => (degrees * Math.PI) / 180;

// Each sheet's side profile in [along, up]: its base height, thickness, and for a peeling sheet the flat run before
// its curl, the curl's radius under the sheet and its turn. Sheets are given top first; the upper half peel.
function sheetProfiles(thicknesses) {
  const count = thicknesses.length, peeling = Math.min(count - 1, Math.ceil(count / 2));
  const bases = thicknesses.map((_, index) => thicknesses.slice(index + 1).reduce((sum, value) => sum + value, 0));
  const profiles = [];
  thicknesses.forEach((thickness, index) => {
    if (index >= peeling) {
      profiles.push({ base: bases[index], thickness });
      return;
    }
    const flat = SHEET.length * (CURL.start + CURL.startStep * index);
    const radius = index === 0
      ? (SHEET.length - flat) / radians(CURL.turn)
      : profiles[index - 1].radius + thickness + CURL.fan;
    profiles.push({ base: bases[index], thickness, flat, radius, turn: (SHEET.length - flat) / radius });
  });
  return profiles;
}

// A sheet's lower and upper outlines in [along, up], from its bonded end to its far end.
function sheetOutlines({ base, thickness, flat, radius, turn }) {
  if (flat === undefined) return { lower: [[0, base], [SHEET.length, base]], upper: [[0, base + thickness], [SHEET.length, base + thickness]] };
  const steps = Math.max(2, Math.ceil(((turn * 180) / Math.PI) / CURL.sample));
  const arc = (reach) => Array.from({ length: steps }, (_, step) => {
    const angle = (turn * (step + 1)) / steps;
    return [flat + reach * Math.sin(angle), base + radius - reach * Math.cos(angle)];
  });
  return { lower: [[0, base], [flat, base], ...arc(radius)], upper: [[0, base + thickness], [flat, base + thickness], ...arc(radius - thickness)] };
}

// A point on a sheet's front edge, mid-thickness, inset back from its far end.
function frontPoint({ base, thickness, flat, radius, turn }) {
  if (flat === undefined) return [SHEET.length - ANCHOR.inset, base + thickness / 2];
  const reach = radius - thickness / 2, angle = turn - ANCHOR.inset / reach;
  return [flat + reach * Math.sin(angle), base + radius - reach * Math.cos(angle)];
}

// The sheets run along -v and stack along z; depth runs along u, so the front edge is the u = depth face.
const sheetPoint = (project) => ([along, up], depth) => project([depth, -along, up]);

// The faces of one sheet: its upper surface is the top, its bonded end the box's left face, its front edge the
// right face, and a curl turned far enough also shows its far end, which faces up and back like the bonded end.
function sheetFaces(project, profile) {
  const at = sheetPoint(project), { lower, upper } = sheetOutlines(profile);
  const strip = (from, to) => [at(from, 0), at(to, 0), at(to, SHEET.depth), at(from, SHEET.depth)];
  const sides = [
    { facing: "left", points: strip(lower[0], upper[0]) },
    { facing: "right", points: [...lower, ...[...upper].reverse()].map((point) => at(point, SHEET.depth)) },
  ];
  const turn = profile.turn ?? 0;
  if (2 * VIEW.unitY * Math.sin(turn) > Math.cos(turn)) sides.push({ facing: "left", points: strip(lower.at(-1), upper.at(-1)) });
  return {
    top: [...upper.map((point) => at(point, 0)), ...[...upper].reverse().map((point) => at(point, SHEET.depth))],
    sides,
  };
}

export function layoutLaminate({ layers, totalLabel, prefix = "", suffix = "" }, measureText, options = {}, localize = englishLabels) {
  const values = layers.map(({ value }) => value), total = sumAmounts(values);
  const format = amountFormatter([...values, total], { prefix, suffix }, localize.language), shares = shareTexts(values, localize.language);
  const textStyle = styleText(options);
  const thicknesses = values.map((value) => (SHEET.height * value) / total);
  const profiles = sheetProfiles(thicknesses);

  const build = (project) => {
    const at = sheetPoint(project);
    const sheets = profiles.map((profile, index) => ({ index, faces: sheetFaces(project, profile), anchor: at(frontPoint(profile), SHEET.depth) }));
    const footprint = [[0, 0], [SHEET.depth, 0], [SHEET.depth, -SHEET.length], [0, -SHEET.length]];
    return {
      sheets, shadow: contactShadow(project, footprint, 0, SHEET.shadowSpread), endTop: at([0, SHEET.height], 0),
    };
  };

  const draft = build(isometricProjection({ x: 0, y: 0, ...VIEW }));
  const points = [...draft.sheets.flatMap(({ faces }) => [faces.top, ...faces.sides.map((side) => side.points)].flat()), ...draft.shadow];
  const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  const solid = { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };

  const totalBlock = wrapTitleBlock({ title: totalLabel, description: format(total) }, { measureText, style: textStyle, maxWidth: TOTAL.maxWidth, wordCap: LABEL.wordCap });
  const bracket = measureBracket({}, { length: SHEET.height, shape: "square", side: "left" });
  const leftReach = totalBlock.width + TOTAL.labelGap + bracket.reach + TOTAL.gap;

  const labels = layers.map(({ label, description }, index) => wrapTitleBlock(
    { title: suffix === "%" ? `${label} · ${format(values[index])}` : `${label} · ${format(values[index])} (${shares[index]})`, description },
    { maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText, style: textStyle },
  ));
  const stackHeight = labels.reduce((sum, { height }) => sum + height + LABEL.between, -LABEL.between);
  const solidHeight = solid.bottom - solid.top;
  const bodyHeight = Math.max(solidHeight, stackHeight);
  const shiftX = roundCoordinate(INK_GUTTER + leftReach - solid.left);
  const shiftY = roundCoordinate(-solid.top + (bodyHeight - solidHeight) / 2);
  const placed = build(isometricProjection({ x: shiftX, y: shiftY, ...VIEW }));

  const exitX = roundCoordinate(solid.right + shiftX + LEADER.exit);
  const labelX = roundCoordinate(exitX + LEADER.run);
  const lineY = (label) => label.title.style.lineSpacing / 2;
  const tops = spreadLabels(
    placed.sheets.map(({ anchor }, index) => ({ center: anchor[1] - lineY(labels[index]) + labels[index].height / 2, height: labels[index].height })),
    { top: 0, bottom: bodyHeight, gap: LABEL.between },
  );
  const reach = markerExtent(ANCHOR.marker);
  const sheets = placed.sheets.map((entry, index) => {
    const y = roundCoordinate(tops[index]), textLine = roundCoordinate(y + lineY(labels[index]));
    const [anchorX, anchorY] = entry.anchor;
    return {
      ...entry, label: labels[index], y,
      leader: [[labelX - LEADER.textGap, textLine], [labelX - LEADER.textGap - LEADER.shoulder, textLine], [exitX, anchorY], [roundCoordinate(anchorX + reach), anchorY]],
    };
  });

  const bracketX = roundCoordinate(solid.left + shiftX - TOTAL.gap);
  const bracketY = placed.endTop[1];
  const totalX = roundCoordinate(bracketX - bracket.reach - TOTAL.labelGap);
  const totalY = roundCoordinate(bracketY + (SHEET.height - totalBlock.height) / 2);
  const note = measureLines([localize(NOTE.text)], { measureText, style: TYPE_SCALE.small });
  const noteY = roundCoordinate(bodyHeight + NOTE.gap);
  const width = Math.max(labelX + Math.max(...labels.map(({ width }) => width)), INK_GUTTER + note.width) + INK_GUTTER;

  return {
    sheets, shadow: placed.shadow, labelX,
    bracket, bracketX, bracketY, totalBlock, totalX, totalY,
    note, noteY, width: evenCeil(width), height: evenCeil(noteY + note.height),
  };
}

export function LaminateBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme, ground = theme.grounds[0].background;
  const accent = options.accent ?? colors.accent, count = layout.sheets.length;
  const fills = options.colors === "palette"
    ? itemColors(count, { ...options, accent, palette: options.palette || colors.palette })
    : rampColors(accent, count, { faintest: RAMP.faintest, theme }).reverse();
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const leader = readableInk(colors.muted, colors.contrast, ground, 3);
  return <g>
    <SolidShadow kind="contact" points={layout.shadow} />
    {[...layout.sheets].reverse().map(({ index, faces }) => <StyleSolid key={index} faces={faces} color={fills[index]} treatment={paint} />)}
    <Bracket bracket={layout.bracket} x={layout.bracketX} y={layout.bracketY} lineColor={leader} />
    <TitleBlock titleBlock={layout.totalBlock} x={layout.totalX} y={layout.totalY} anchor="end" />
    {layout.sheets.map(({ index, leader: points, anchor }) => <g key={index}>
      {points.slice(1).map(([x2, y2], step) => <Connector key={step} x1={points[step][0]} y1={points[step][1]} x2={x2} y2={y2} color={leader} />)}
      <Marker x={anchor[0]} y={anchor[1]} size={ANCHOR.marker} color={fills[index]} />
    </g>)}
    {layout.sheets.map(({ index, label, y }) => <TitleBlock key={index} titleBlock={label} x={layout.labelX} y={y} />)}
    <TextLines textLines={layout.note} x={INK_GUTTER} y={layout.noteY} textColor={colors.muted} />
  </g>;
}
