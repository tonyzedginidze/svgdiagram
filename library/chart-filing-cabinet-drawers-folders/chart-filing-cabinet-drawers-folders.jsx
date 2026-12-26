import React from "react";
import {
  englishLabels,
  Connector, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, amountFormatter, boxFaces, castShadow, contactShadow, evenCeil, mixHex, paletteColor, prismFaceFills,
  roundCoordinate, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The view: page px per grid unit, turned azimuth degrees so the cabinet's front faces the reader with its right side
// in view, seen from elevation degrees above the floor.
const VIEW = Object.freeze({ scale: 34, azimuth: 28, elevation: 24 });
// The cabinet in grid units: width (u), depth (v), each drawer slot's height, the plinth and top lip.
const CABINET = Object.freeze({ width: 5, depth: 4.5, slot: 1.5, plinth: 0.3, lip: 0.15 });
// A drawer: faceplate inset in its slot and its thickness, tray wall inset, thickness and height, floor height, and
// the handle and label holder on the faceplate.
const DRAWER = Object.freeze({ inset: 0.06, plate: 0.12, wallInset: 0.15, wall: 0.08, wallHeight: 0.75, floor: 0.06, handle: [1, 0.08, 0.12], handleRise: 0.62, holder: [1.3, 0.28], holderRise: 0.22 });
// Hanging folders: one per counted unit, pitch apart along the drawer, margin from its back and front, their inset
// from the walls, thickness, height, and the tab staggered over tabSteps positions.
const FOLDER = Object.freeze({ pitch: 0.3, back: 0.06, front: 0.16, inset: 0.32, thickness: 0.05, height: 0.95, rise: 0.16, tab: [0.85, 0.2], tabStart: 0.42, tabStep: 1.02, tabSteps: 4 });
// Colors: steel is slate mixed pale toward the surface, the open slot shaded toward the ink, folders manila (amber pale).
const COLOR = Object.freeze({ steel: 0.55, slot: 0.62, manila: 0.55 });
const SHADOW = Object.freeze({ contact: 0.15 });
// Text: label wrap width, leader clearance and run, gaps between labels and lines, key gap below and its folder swatch.
const LABEL = Object.freeze({ width: 170, wordCap: 300, clearance: 8, run: 40, gap: 12, lineGap: 2, keyGap: 24, swatch: [14, 16], swatchGap: 8 });

const radians = (degrees) => (degrees * Math.PI) / 180;
const turn = [Math.cos(radians(VIEW.azimuth)), Math.sin(radians(VIEW.azimuth))];
const tilt = [Math.sin(radians(VIEW.elevation)), Math.cos(radians(VIEW.elevation))];
const project = ([u, v, z]) => [
  roundCoordinate(VIEW.scale * (u * turn[0] - v * turn[1])),
  roundCoordinate(VIEW.scale * ((u * turn[1] + v * turn[0]) * tilt[0] - z * tilt[1])),
];
const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});
const span = (from, to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
const faceAt = (corners) => corners.map(project);

// A thin upright sheet across the drawer (a folder or its tab): its front face and its top edge.
function sheet(u0, u1, v, z0, z1) {
  const v1 = v + FOLDER.thickness;
  return {
    front: faceAt([[u0, v1, z0], [u1, v1, z0], [u1, v1, z1], [u0, v1, z1]]),
    top: faceAt([[u0, v, z1], [u1, v, z1], [u1, v1, z1], [u0, v1, z1]]),
  };
}

// A drawer whose slot starts at height base, holding count folders and pulled out exactly as far as they reach.
function drawerAt(base, count) {
  const { width, depth, slot } = CABINET;
  const open = count ? FOLDER.back + count * FOLDER.pitch + FOLDER.front : 0;
  const front = depth + open, low = base + DRAWER.inset, high = base + slot - DRAWER.inset;
  const trayLow = low + DRAWER.floor, wallTop = trayLow + DRAWER.wallHeight;
  const box = (from, to) => boxFaces(project, from, span(from, to));
  const folders = Array.from({ length: count }, (_, index) => {
    const v = depth + FOLDER.back + index * FOLDER.pitch, top = trayLow + FOLDER.rise + FOLDER.height - FOLDER.rise;
    const tabU = FOLDER.tabStart + (index % FOLDER.tabSteps) * FOLDER.tabStep;
    return { body: sheet(FOLDER.inset, width - FOLDER.inset, v, trayLow + FOLDER.rise, top), tab: sheet(tabU, tabU + FOLDER.tab[0], v, top, top + FOLDER.tab[1]) };
  });
  const handleU = width / 2 - DRAWER.handle[0] / 2, handleZ = low + (high - low) * DRAWER.handleRise;
  const holderU = width / 2 - DRAWER.holder[0] / 2, holderZ = low + (high - low) * DRAWER.holderRise, plateFront = front + DRAWER.plate;
  return {
    open: open > 0,
    slot: faceAt([[DRAWER.inset, depth, low], [width - DRAWER.inset, depth, low], [width - DRAWER.inset, depth, high], [DRAWER.inset, depth, high]]),
    floor: open ? box([DRAWER.wallInset, depth, low], [width - DRAWER.wallInset, front, trayLow]) : null,
    walls: open ? [
      box([DRAWER.wallInset, depth, trayLow], [DRAWER.wallInset + DRAWER.wall, front, wallTop]),
      box([width - DRAWER.wallInset - DRAWER.wall, depth, trayLow], [width - DRAWER.wallInset, front, wallTop]),
    ] : [],
    folders,
    plate: box([DRAWER.inset, front, low], [width - DRAWER.inset, plateFront, high]),
    handle: box([handleU, plateFront, handleZ], [handleU + DRAWER.handle[0], plateFront + DRAWER.handle[1], handleZ + DRAWER.handle[2]]),
    holder: faceAt([[holderU, plateFront, holderZ], [holderU + DRAWER.holder[0], plateFront, holderZ], [holderU + DRAWER.holder[0], plateFront, holderZ + DRAWER.holder[1]], [holderU, plateFront, holderZ + DRAWER.holder[1]]]),
    anchor: project([DRAWER.inset, plateFront, (low + high) / 2]),
  };
}

export function layoutFilingCabinet({ drawers, unit, markValue }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const wrap = (text, textStyle, maxWidth = LABEL.width) => wrapLines(text, { style: textStyle, maxWidth, wordCap: LABEL.wordCap, measureText });
  const { width, depth, slot, plinth, lip } = CABINET;
  const height = plinth + drawers.length * slot + lip;
  const footprint = [[0, 0], [width, 0], [width, depth], [0, depth]];
  const body = boxFaces(project, [0, 0, 0], [width, depth, height]);
  const shadows = { cast: castShadow(project, footprint, 0, height), contact: contactShadow(project, footprint, 0, SHADOW.contact) };
  const placed = drawers.map((drawer, index) => ({ ...drawer, ...drawerAt(plinth + (drawers.length - 1 - index) * slot, drawer.value / markValue) }));
  const solidPoints = [...Object.values(body).flat(), ...shadows.cast, ...shadows.contact, ...placed.flatMap((drawer) => [...Object.values(drawer.plate).flat(), ...(drawer.floor ? Object.values(drawer.floor).flat() : [])])];
  const solids = extentOf(solidPoints);
  const format = amountFormatter([markValue, ...drawers.map((drawer) => drawer.value)], undefined, localize.language);
  const counted = localize.countedUnit(unit);
  const labels = placed.map((drawer) => {
    const parts = [{ lines: wrap(drawer.label, TYPE_SCALE.bodyStrong), tone: "strong" }, { lines: wrap(counted.format(format(drawer.value)), TYPE_SCALE.small), tone: "muted" }];
    return { anchor: drawer.anchor, parts, height: parts[0].lines.height + LABEL.lineGap + parts[1].lines.height, width: Math.ceil(Math.max(...parts.map((part) => part.lines.width))) };
  });
  const columnRight = Math.floor(solids.minX - LABEL.run);
  const tops = spreadLabels(labels.map((label) => ({ center: label.anchor[1], height: label.height })), { top: solids.minY, gap: LABEL.gap });
  labels.forEach((label, index) => {
    label.top = tops[index];
    label.parts[0].y = label.top;
    label.parts[1].y = label.top + label.parts[0].lines.height + LABEL.lineGap;
    label.leader = { from: [label.anchor[0] - LABEL.clearance, label.anchor[1]], to: [columnRight + LABEL.clearance / 2, roundCoordinate(label.top + label.parts[0].lines.height / 2)] };
  });
  const key = { lines: wrap(localize("1 folder = {0} {1}", [format(markValue), unit]), TYPE_SCALE.small), y: Math.ceil(solids.maxY + LABEL.keyGap) };
  const keyLeft = Math.round((solids.minX + solids.maxX) / 2 - (LABEL.swatch[0] + LABEL.swatchGap + key.lines.width) / 2);
  key.swatch = [keyLeft, roundCoordinate(key.y + (TYPE_SCALE.small.lineSpacing - LABEL.swatch[1]) / 2)];
  key.x = keyLeft + LABEL.swatch[0] + LABEL.swatchGap;
  const bounds = extentOf([
    ...solidPoints, ...labels.flatMap((label) => [[columnRight - label.width, label.top], [columnRight, label.top + label.height]]),
    [keyLeft, key.y], [key.x + key.lines.width, key.y + key.lines.height],
  ]);
  const shift = [Math.ceil(padding - bounds.minX), Math.ceil(padding - bounds.minY)];
  return { width: evenCeil(bounds.maxX + shift[0] + padding), height: evenCeil(bounds.maxY + shift[1] + padding), shift, body, shadows, drawers: placed, labels, columnRight, key };
}

const pointsOf = (points) => points.map((point) => point.join(",")).join(" ");

function Sheet({ faces, color }) {
  const theme = useTheme(), fills = prismFaceFills(color, theme);
  return <g>
    <polygon points={pointsOf(faces.front)} fill={fills.left} />
    <polygon points={pointsOf(faces.top)} fill={fills.top} />
  </g>;
}

export function FilingCabinetBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const steel = mixHex(paletteColor("slate"), colors.surface, COLOR.steel), slot = mixHex(steel, colors.strong, COLOR.slot);
  const manila = mixHex(paletteColor("amber"), colors.surface, COLOR.manila);
  const ordered = [...layout.drawers].reverse();
  return <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
    <SolidShadow points={layout.shadows.cast} kind="cast" />
    <SolidShadow points={layout.shadows.contact} kind="contact" />
    <StyleSolid faces={layout.body} color={steel} treatment={paint} />
    {ordered.map((drawer, index) => <g key={index}>
      {drawer.open && <polygon points={pointsOf(drawer.slot)} fill={slot} />}
      {drawer.floor && <StyleSolid faces={drawer.floor} color={steel} treatment={paint} />}
      {drawer.walls[0] && <StyleSolid faces={drawer.walls[0]} color={steel} treatment={paint} />}
      {drawer.folders.map((folder, at) => <g key={at}>
        <Sheet faces={folder.tab} color={accent} />
        <Sheet faces={folder.body} color={manila} />
      </g>)}
      {drawer.walls[1] && <StyleSolid faces={drawer.walls[1]} color={steel} treatment={paint} />}
      <StyleSolid faces={drawer.plate} color={steel} treatment={paint} />
      <polygon points={pointsOf(drawer.holder)} fill={colors.surface} stroke={slot} strokeWidth={1} strokeLinejoin="round" />
      <StyleSolid faces={drawer.handle} color={slot} treatment={paint} />
    </g>)}
    {layout.labels.map((label, index) => <g key={index}>
      <Connector x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={colors.muted} lineWidth={1} />
      {label.parts.map((part, at) => <TextLines key={at} textLines={part.lines} x={layout.columnRight} y={part.y} anchor="end" textColor={part.tone === "strong" ? colors.strong : colors.muted} />)}
    </g>)}
    <rect x={layout.key.swatch[0]} y={layout.key.swatch[1] + 4} width={LABEL.swatch[0]} height={LABEL.swatch[1] - 4} fill={manila} />
    <rect x={layout.key.swatch[0] + 2} y={layout.key.swatch[1]} width={LABEL.swatch[0] / 2} height={4} fill={accent} />
    <TextLines textLines={layout.key.lines} x={layout.key.x} y={layout.key.y} textColor={colors.muted} />
  </g>;
}
