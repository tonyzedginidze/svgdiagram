import React from "react";
import {
  englishLabels,
  Callout, Connector, SolidShadow, StyleShape, StyleSolid, TITLE_BLOCK_STYLE, TYPE_SCALE, TextFitError, TextLines, amountFormatter, boxFaces, contactShadow, evenCeil, extrusionFaces,
  itemColors, measureCallout, mixHex, paletteColor, roundCoordinate, spreadLabels, styleGeometry, styleText, sumAmounts, uprightFaceTransform, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// The view: page px per grid unit, turned azimuth degrees from the case's length, seen from elevation degrees above.
const VIEW = Object.freeze({ scale: 34, azimuth: 16, elevation: 32 });
// The case in grid units: interior length (the capacity) and depth, shell wall, floor and base height, outer and inner
// corner radii, and the points sampled per rounded corner.
const CASE = Object.freeze({ length: 14, depth: 5, wall: 0.42, floor: 0.28, height: 2.3, corner: 0.75, inner: 0.12, arc: 4 });
// The open lid: degrees it leans back past upright, its shell depth and back plate thickness.
const LID = Object.freeze({ tilt: 14, depth: 1.2, plate: 0.28 });
// Every work item is a block this tall, as deep as the interior; the leader leaves its top this far back from the front.
const ITEM = Object.freeze({ height: 1.7, anchor: 0.35 });
// The stack of items left out stands this far right of the case.
const PILE = Object.freeze({ gap: 1.6 });
// Colors: shell slate shaded toward the ink, lining slate paled toward the surface, alternate items paled toward it.
const COLOR = Object.freeze({ shell: 0.3, lining: 0.84, alternate: 0.32, ghost: 0.55 });
// Text: lid labels' widest column, gap between them and margin inside the lining; callouts' width and gap from the
// stack; header gap; front-face lines' gap.
const LABEL = Object.freeze({ width: 118, gap: 10, margin: 10, leaderGap: 3, callout: 150, calloutGap: 24, spread: 8, headerGap: 12, lineGap: 2, faceTop: 0.32 });

const radians = (degrees) => (degrees * Math.PI) / 180;
const turn = [Math.cos(radians(VIEW.azimuth)), Math.sin(radians(VIEW.azimuth))];
const tilt = [Math.sin(radians(VIEW.elevation)), Math.cos(radians(VIEW.elevation))];
const project = ([u, v, z]) => [
  roundCoordinate(VIEW.scale * (u * turn[0] - v * turn[1])),
  roundCoordinate(VIEW.scale * ((u * turn[1] + v * turn[0]) * tilt[0] - z * tilt[1])),
];
const lean = [Math.sin(radians(LID.tilt)), Math.cos(radians(LID.tilt))];
// The open lid in its own frame: a along the case, b up the lid from the hinge, c out of the lid toward its rim, whose
// plane passes through the hinge on the base's back rim.
const lidProject = ([a, b, c]) => project([a, -b * lean[0] + (c - LID.depth) * lean[1], CASE.height + b * lean[1] + (c - LID.depth) * lean[0]]);

// A rectangle from [u, v] of size [du, dv] with corners rounded to radius, counter-clockwise.
function roundedRect([u, v], [du, dv], radius) {
  const centers = [[u + du - radius, v + radius, -90], [u + du - radius, v + dv - radius, 0], [u + radius, v + dv - radius, 90], [u + radius, v + radius, 180]];
  return centers.flatMap(([cu, cv, start]) => Array.from({ length: CASE.arc + 1 }, (_, step) => {
    const angle = radians(start + (90 * step) / CASE.arc);
    return [roundCoordinate(cu + radius * Math.cos(angle)), roundCoordinate(cv + radius * Math.sin(angle))];
  }));
}

const facePoints = (faces) => [...(faces.top ?? []), ...(faces.left ?? []), ...(faces.right ?? []), ...(faces.sides ?? []).flatMap((side) => side.points)];
const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

// The page rectangle of the lid's lining that its rim leaves in view: inside both the lining and the rim's opening.
function liningArea({ length, depth }) {
  const corners = (c) => ({
    left: [[CASE.wall, CASE.wall, c], [CASE.wall, CASE.wall + depth, c]].map(lidProject),
    right: [[CASE.wall + length, CASE.wall, c], [CASE.wall + length, CASE.wall + depth, c]].map(lidProject),
    top: [[CASE.wall, CASE.wall + depth, c], [CASE.wall + length, CASE.wall + depth, c]].map(lidProject),
    bottom: [[CASE.wall, CASE.wall, c], [CASE.wall + length, CASE.wall, c]].map(lidProject),
  });
  const levels = [corners(LID.plate), corners(LID.depth)];
  const all = (side) => levels.flatMap((level) => level[side]);
  return {
    left: Math.max(...all("left").map(([x]) => x)) + LABEL.margin, right: Math.min(...all("right").map(([x]) => x)) - LABEL.margin,
    top: Math.max(...all("top").map(([, y]) => y)) + LABEL.margin, bottom: Math.min(...all("bottom").map(([, y]) => y)) - LABEL.margin,
  };
}

export function layoutSuitcase({ commitments, packed, capacity, unit, capacityLabel, remainingLabel, missedLabel, excessLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const values = commitments.map((item) => item.value);
  const packedTotal = sumAmounts(values.slice(0, packed)), leftTotal = sumAmounts(values.slice(packed));
  const room = sumAmounts([capacity, -packedTotal]), excess = sumAmounts([...values, -capacity]);
  const format = amountFormatter([...values, capacity, room, leftTotal, excess], { suffix: unit }, localize.language);
  const caseSize = { length: CASE.length, depth: CASE.depth };
  let area = liningArea(caseSize);
  const columnWidth = Math.min(LABEL.width, Math.floor((area.right - area.left - LABEL.gap * (packed - 1)) / packed));
  const lidTexts = commitments.slice(0, packed).map((item) => {
    const name = wrapLines(item.label, { style: TYPE_SCALE.smallStrong, maxWidth: columnWidth, wordCap: Infinity, measureText });
    const amount = wrapLines(format(item.value), { style: TYPE_SCALE.small, maxWidth: columnWidth, wordCap: Infinity, measureText });
    return { name, amount, width: Math.ceil(Math.max(name.width, amount.width)), height: name.height + LABEL.lineGap + amount.height };
  });
  const faceText = wrapLines(`${capacityLabel}: ${format(capacity)}   ·   ${remainingLabel}: ${format(room)}`, { style: TYPE_SCALE.smallStrong, maxWidth: 520, wordCap: Infinity, measureText });
  const requiredLidWidth = lidTexts.reduce((total, text) => total + text.width, 0) + LABEL.gap * (packed - 1);
  const requiredLidHeight = Math.max(...lidTexts.map((text) => text.height));
  const acrossScale = VIEW.scale * turn[0];
  caseSize.length = Math.max(caseSize.length, faceText.width / acrossScale + 2 * (CASE.corner - CASE.wall));
  area = liningArea(caseSize);
  // More room for the label columns also steepens the visible lining. Increase the depth until each fits inside the rim.
  const lidFits = () => requiredLidWidth <= area.right - area.left && requiredLidHeight <= area.bottom - area.top;
  for (let attempt = 0; attempt < 12 && !lidFits(); attempt++) {
    if (requiredLidWidth > area.right - area.left) caseSize.length += Math.max(0.1, (requiredLidWidth - (area.right - area.left)) / acrossScale);
    if (requiredLidHeight > area.bottom - area.top) caseSize.depth += Math.max(0.1, (requiredLidHeight - (area.bottom - area.top)) / (VIEW.scale * tilt[1] * lean[1]));
    area = liningArea(caseSize);
  }
  if (!lidFits()) throw new TextFitError("Packed item labels do not fit inside the lid");
  const outer = { length: caseSize.length + CASE.wall * 2, depth: caseSize.depth + CASE.wall * 2 };
  const shellRing = roundedRect([0, 0], [outer.length, outer.depth], CASE.corner);
  const holeRing = roundedRect([CASE.wall, CASE.wall], [caseSize.length, caseSize.depth], CASE.inner);
  const lengthOf = (value) => (value / capacity) * caseSize.length;
  const floorTop = CASE.floor, itemTop = CASE.floor + ITEM.height;

  const base = extrusionFaces(project, [shellRing, holeRing], 0, CASE.height);
  const front = { top: base.top, holes: base.holes, sides: extrusionFaces(project, [shellRing], 0, CASE.height).sides };
  const floor = holeRing.map(([u, v]) => project([u, v, floorTop]));
  const lid = {
    plate: extrusionFaces(lidProject, [shellRing], 0, LID.plate),
    lining: holeRing.map(([a, b]) => lidProject([a, b, LID.plate])),
    rim: extrusionFaces(lidProject, [shellRing, holeRing], LID.plate, LID.depth - LID.plate),
  };

  let cursor = CASE.wall;
  const inside = commitments.slice(0, packed).map((item, index) => {
    const length = lengthOf(item.value), at = [cursor, CASE.wall, floorTop];
    cursor += length;
    return { index, faces: boxFaces(project, at, [length, caseSize.depth, ITEM.height]), anchor: project([at[0] + length / 2, CASE.wall + caseSize.depth * ITEM.anchor, itemTop]) };
  });
  const ghost = room > 0 ? [[cursor, CASE.wall], [CASE.wall + caseSize.length, CASE.wall], [CASE.wall + caseSize.length, CASE.wall + caseSize.depth], [cursor, CASE.wall + caseSize.depth]].map(([u, v]) => project([u, v, itemTop])) : null;

  const pileAt = outer.length + PILE.gap;
  const outside = commitments.slice(packed).map((item, offset) => {
    const length = lengthOf(item.value), z = offset * ITEM.height;
    return {
      index: packed + offset, faces: boxFaces(project, [pileAt, CASE.wall, z], [length, caseSize.depth, ITEM.height]),
      anchor: project([pileAt + length, CASE.wall + caseSize.depth / 2, z + ITEM.height / 2]),
    };
  });
  const pileEnd = pileAt + Math.max(...values.slice(packed).map(lengthOf));
  const pileFootprint = [[pileAt, CASE.wall], [pileEnd, CASE.wall], [pileEnd, CASE.wall + caseSize.depth], [pileAt, CASE.wall + caseSize.depth]];
  const shadows = [contactShadow(project, shellRing, 0, 0.08), contactShadow(project, pileFootprint, 0, 0.1)];

  // Lid labels: one column per packed item along the lining's foot, spread from above their blocks.
  const starts = spreadLabels(lidTexts.map((text, index) => ({ center: inside[index].anchor[0], height: text.width })), { top: area.left, bottom: area.right, gap: LABEL.gap });
  const lidLabels = lidTexts.map((text, index) => {
    const x = starts[index], y = area.bottom - text.height;
    if (x + text.width > area.right + 0.5) throw new TextFitError("Packed item labels do not fit across the lid");
    return { ...text, x, y, center: roundCoordinate(x + text.width / 2) };
  });

  // Callouts for the items left out, level with their blocks' ends, under the stack's heading.
  const solidPoints = [...facePoints(base), ...facePoints(lid.plate), ...facePoints(lid.rim), ...outside.flatMap((item) => facePoints(item.faces))];
  const calloutX = Math.max(...outside.flatMap((item) => facePoints(item.faces).map(([x]) => x))) + LABEL.calloutGap;
  const callouts = commitments.slice(packed).map((item) => {
    const title = item.label, description = format(item.value);
    const fit = { maxWidth: LABEL.callout, wordCap: Infinity, measureText };
    const wordCap = Math.max(wordFitWidth(title, TITLE_BLOCK_STYLE.title, fit), wordFitWidth(description, TITLE_BLOCK_STYLE.description, fit));
    return measureCallout({ title, description }, { maxWidth: LABEL.callout, wordCap, measureText });
  });
  const calloutTops = spreadLabels(callouts.map((callout, offset) => ({ center: outside[offset].anchor[1] - callout.lineY + callout.height / 2, height: callout.height })), { top: -Infinity, gap: LABEL.spread });
  const header = {
    title: wrapLines(`${missedLabel}: ${format(leftTotal)}`, { style: style.title, maxWidth: LABEL.callout + 40, wordCap: Infinity, measureText }),
    detail: wrapLines(`${excessLabel}: ${format(excess)}`, { style: TYPE_SCALE.small, maxWidth: LABEL.callout + 40, wordCap: Infinity, measureText }),
  };
  const headerHeight = header.title.height + LABEL.lineGap + header.detail.height;
  const headerY = Math.min(...calloutTops) - LABEL.headerGap - headerHeight;

  // The case front: capacity and room left, set in the face's plane.
  const faceAt = [outer.length / 2, outer.depth, CASE.height - LABEL.faceTop];
  const faceTransform = uprightFaceTransform(project, faceAt, [1, 0]);
  const faceWidth = project([outer.length - CASE.corner, outer.depth, 0])[0] - project([CASE.corner, outer.depth, 0])[0];
  if (faceText.width > faceWidth) throw new TextFitError("The capacity line does not fit on the case front");

  const bounds = extentOf([
    ...solidPoints, ...shadows.flat(),
    ...callouts.flatMap((callout, offset) => [[calloutX, calloutTops[offset]], [calloutX + callout.width, calloutTops[offset] + callout.height]]),
    [calloutX, headerY], [calloutX + Math.max(header.title.width, header.detail.width), headerY + headerHeight],
  ]);
  const shift = [Math.ceil(padding - bounds.minX), Math.ceil(padding - bounds.minY)];
  return {
    width: evenCeil(bounds.maxX + shift[0] + padding), height: evenCeil(bounds.maxY + shift[1] + padding), shift,
    count: commitments.length, base, front, floor, lid, inside, ghost, outside, shadows, lidLabels,
    callouts: callouts.map((callout, offset) => ({ callout, x: calloutX, y: calloutTops[offset], anchor: outside[offset].anchor })),
    header: { ...header, x: calloutX, y: headerY }, face: { text: faceText, transform: faceTransform },
  };
}

function LidLabels({ labels }) {
  const { colors } = useTheme();
  return labels.map((label, index) => <g key={index}>
    <TextLines textLines={label.name} x={label.center} y={label.y} anchor="middle" textColor={colors.strong} />
    <TextLines textLines={label.amount} x={label.center} y={label.y + label.name.height + LABEL.lineGap} anchor="middle" textColor={colors.muted} />
  </g>);
}

function FaceText({ face }) {
  const { colors } = useTheme();
  return <g transform={face.transform}>
    <TextLines textLines={face.text} x={0} y={0} anchor="middle" textColor={colors.strong} />
  </g>;
}

export function SuitcaseBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const accent = options.accent ?? colors.accent;
  const tones = itemColors(layout.count, { ...options, accent, palette: options.palette || colors.palette })
    .map((color, index) => (options.colors !== "palette" && index % 2 ? mixHex(color, colors.surface, COLOR.alternate) : color));
  const slate = paletteColor("slate"), shell = mixHex(slate, colors.strong, COLOR.shell), lining = mixHex(slate, colors.surface, COLOR.lining);
  return <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
    {layout.shadows.map((points, index) => <SolidShadow key={index} points={points} kind="contact" />)}
    <StyleSolid faces={layout.lid.plate} color={shell} treatment={paint} />
    <StyleShape points={layout.lid.lining} color={lining} treatment={paint} radius={2}>
      <LidLabels labels={layout.lidLabels} />
    </StyleShape>
    <StyleSolid faces={layout.lid.rim} color={shell} treatment={paint} />
    <StyleSolid faces={layout.base} color={shell} treatment={paint} />
    <StyleShape points={layout.floor} color={lining} treatment={paint} radius={2} />
    {layout.inside.map((item) => <StyleSolid key={item.index} faces={item.faces} color={tones[item.index]} treatment={paint} />)}
    {layout.ghost && <polygon points={layout.ghost.map((point) => point.join(",")).join(" ")} fill="none" stroke={mixHex(slate, colors.surface, COLOR.ghost)} strokeWidth={1.5} strokeDasharray="5 4" strokeLinejoin="round" />}
    <StyleSolid faces={layout.front} color={shell} treatment={paint} labels={{ left: <FaceText face={layout.face} /> }} />
    {layout.inside.map((item, index) => {
      const label = layout.lidLabels[index];
      return <Connector key={item.index} x1={label.center} y1={label.y + label.height + LABEL.leaderGap} x2={item.anchor[0]} y2={item.anchor[1]} lineWidth={1} color={colors.body} head headStyle="dot" />;
    })}
    {layout.outside.map((item) => <StyleSolid key={item.index} faces={item.faces} color={tones[item.index]} treatment={paint} />)}
    {layout.callouts.map((entry, index) => <Callout key={index} callout={entry.callout} x={entry.x} y={entry.y} side="right" anchorX={entry.anchor[0]} anchorY={entry.anchor[1]} marker />)}
    <TextLines textLines={layout.header.title} x={layout.header.x} y={layout.header.y} textColor={colors.strong} />
    <TextLines textLines={layout.header.detail} x={layout.header.x} y={layout.header.y + layout.header.title.height + LABEL.lineGap} textColor={colors.muted} />
  </g>;
}
