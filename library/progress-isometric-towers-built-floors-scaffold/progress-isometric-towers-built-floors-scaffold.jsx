import React from "react";
import {
  SolidShadow, StyleSolid, TYPE_SCALE, TextLines, accentShade, boxFaces, contactShadow, diagonalFloor, diagonalFloorPoint, evenCeil, isometricProjection,
  mixHex, prismFaceFills, prismFaces, roundCoordinate, seriesColors, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

const VIEW = Object.freeze({ unitX: 1, unitZ: 1 });
const TOWER = Object.freeze({
  // Footprint side in grid units; one storey is at most storeyMax px tall, and the tallest plan at most heightMax px.
  side: 56,
  storeyMax: 18,
  heightMax: 340,
  // Glazing: inset from each face's corners, band from sill to head as fractions of a storey, panes about pane wide.
  inset: 4,
  sill: 0.24,
  head: 0.78,
  pane: 9,
  // How far walls move from the tower's color toward the surface, and glass toward the strongest ink.
  wall: 0.5,
  glass: 0.28,
  mullion: 1,
});
const FRAME = Object.freeze({
  // Bays per face, line widths of posts and ledgers and of braces, the far faces' opacity and the planned volume's tint.
  bays: 2,
  line: 1.2,
  brace: 0.8,
  back: 0.35,
  ghost: 0.1,
});
const CRANE = Object.freeze({
  // Mast half-width and its gap from the tower face, and the height of the jib above the planned top.
  mast: 6,
  gap: 6,
  clear: 44,
  // Jib: half-width of its two bottom chords, depth at the mast and at the tip, overhang past the tower's far face,
  // and the lattice panel length.
  jibHalf: 4,
  jibDepth: 11,
  tipDepth: 3,
  overhang: 8,
  panel: 10,
  // Counter-jib length, counterweight length and height, the apex above the jib, the cab, and the trolley.
  counter: 28,
  weightLength: 10,
  weightHeight: 14,
  apex: 24,
  cabLength: 10,
  cabDepth: 7,
  cabHeight: 11,
  trolley: 3,
  // The hook block's size, its least drop above the built top, and the hook's radius.
  block: 5,
  hookClear: 16,
  hookRadius: 3.5,
  chord: 1.8,
  brace: 0.9,
  back: 0.4,
  // How far the crane's paint moves from the muted ink toward the strongest, and its steel parts from the edge.
  ink: 0.3,
  steel: 0.18,
});
// Labels: column width, gap between columns, gap between lines; the plinth's padding and margins in grid units.
const LABEL = Object.freeze({ width: 150, gap: 18, lineGap: 3 });
const PLINTH = Object.freeze({ padY: 12, margin: Object.freeze({ back: 18, front: 22, side: 12 }), contact: 3 });

const lessComplete = (a, b) => a.actualCount * b.plannedCount < b.actualCount * a.plannedCount;

function towerText(tower, unit, measureText, style) {
  const name = wrapLines(tower.name, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const count = wrapLines(`${tower.actualCount} / ${tower.plannedCount} ${unit}`, { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const description = wrapLines(tower.description, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  return {
    name, count, description, width: Math.ceil(Math.max(name.width, count.width, description.width)),
    height: name.height + LABEL.lineGap + count.height + LABEL.lineGap + description.height,
  };
}

const segment = (project, a, b) => [project(a), project(b)];

// Glazed bands, one per built storey on each visible face, with the mullions that split them into panes.
function glazing(project, [u0, v0, u1, v1], base, storey, count) {
  const width = TOWER.side - TOWER.inset * 2, panes = Math.max(2, Math.round(width / TOWER.pane));
  const faces = {
    left: (along, z) => [u0 + TOWER.inset + along, v1, z],
    right: (along, z) => [u1, v1 - TOWER.inset - along, z],
  };
  return Object.fromEntries(Object.entries(faces).map(([facing, at]) => {
    const bands = [], mullions = [];
    for (let level = 0; level < count; level++) {
      const low = base + level * storey + storey * TOWER.sill, high = base + level * storey + storey * TOWER.head;
      bands.push([at(0, low), at(width, low), at(width, high), at(0, high)].map(project));
      for (let pane = 1; pane < panes; pane++) mullions.push(segment(project, at((width * pane) / panes, low), at((width * pane) / panes, high)));
    }
    return [facing, { bands, mullions }];
  }));
}

// The open frame of the storeys still planned: ledgers at every storey, posts at every bay, a brace across each bay of
// each storey, split into the far faces (seen through the frame) and the near ones.
function frame(project, [u0, v0, u1, v1], from, storey, count) {
  const faces = [
    { back: true, at: (t, z) => [u0 + (u1 - u0) * t, v0, z] },
    { back: true, at: (t, z) => [u0, v0 + (v1 - v0) * t, z] },
    { back: false, at: (t, z) => [u0 + (u1 - u0) * t, v1, z] },
    { back: false, at: (t, z) => [u1, v0 + (v1 - v0) * t, z] },
  ];
  const lines = { back: { main: [], brace: [] }, front: { main: [], brace: [] } };
  const top = from + storey * count;
  for (const face of faces) {
    const into = lines[face.back ? "back" : "front"];
    for (let level = 0; level <= count; level++) into.main.push(segment(project, face.at(0, from + level * storey), face.at(1, from + level * storey)));
    for (let bay = 0; bay <= FRAME.bays; bay++) into.main.push(segment(project, face.at(bay / FRAME.bays, from), face.at(bay / FRAME.bays, top)));
    for (let level = 0; level < count; level++) {
      for (let bay = 0; bay < FRAME.bays; bay++) {
        const rising = (level + bay) % 2 === 0, z = from + level * storey;
        into.brace.push(segment(project, face.at((bay + (rising ? 0 : 1)) / FRAME.bays, z), face.at((bay + (rising ? 1 : 0)) / FRAME.bays, z + storey)));
      }
    }
  }
  return { lines, ghost: boxFaces(project, [u0, v0, from], [u1 - u0, v1 - v0, top - from]) };
}

// A zigzag of braces between two chords given as functions of t from 0 to 1, in panels about CRANE.panel long.
function zigzag(project, length, lower, upper) {
  const panels = Math.max(2, Math.round(length / CRANE.panel)), lines = [];
  for (let panel = 0; panel < panels; panel++) {
    const t0 = panel / panels, t1 = (panel + 1) / panels;
    lines.push(panel % 2 === 0 ? segment(project, lower(t0), upper(t1)) : segment(project, upper(t0), lower(t1)));
  }
  return lines;
}

// The tower crane beside a tower with footprint [u0, v0, u1, v1]: lattice mast on the plinth at base, jib over the
// tower at jibZ, counter-jib with its counterweight, apex, pendants, cab, trolley and the hook dropped to hookZ.
function crane(project, [u0, v0, u1, v1], base, jibZ, hookZ) {
  const m = CRANE.mast, mu = u1 + CRANE.gap + m, mv = (v0 + v1) / 2 - TOWER.side / 4;
  const back = [], main = [], brace = [];
  const corner = (su, sv, z) => [mu + su * m, mv + sv * m, z];
  back.push(segment(project, corner(-1, -1, base), corner(-1, -1, jibZ)));
  for (const [su, sv] of [[1, -1], [1, 1], [-1, 1]]) main.push(segment(project, corner(su, sv, base), corner(su, sv, jibZ)));
  const height = jibZ - base;
  brace.push(...zigzag(project, height, (t) => corner(1, -1, base + height * t), (t) => corner(1, 1, base + height * t)));
  brace.push(...zigzag(project, height, (t) => corner(-1, 1, base + height * t), (t) => corner(1, 1, base + height * t)));

  const tipU = u0 - CRANE.overhang, rootU = mu - m, jibLength = rootU - tipU, j = CRANE.jibHalf;
  const jibAt = (t) => rootU - jibLength * t;
  const topZ = (t) => jibZ + CRANE.jibDepth + (CRANE.tipDepth - CRANE.jibDepth) * t;
  const upper = (t) => [jibAt(t), mv, topZ(t)];
  for (const side of [-1, 1]) {
    const lower = (t) => [jibAt(t), mv + side * j, jibZ];
    main.push(segment(project, lower(0), lower(1)));
    (side < 0 ? back : brace).push(...zigzag(project, jibLength, lower, upper));
  }
  main.push(segment(project, upper(0), upper(1)), segment(project, [tipU, mv - j, jibZ], [tipU, mv + j, jibZ]), segment(project, [tipU, mv + j, jibZ], upper(1)));

  const counterEnd = mu + m + CRANE.counter;
  for (const side of [-1, 1]) main.push(segment(project, [mu + m, mv + side * j, jibZ], [counterEnd, mv + side * j, jibZ]));
  for (let t = 0; t <= 1; t += 0.5) brace.push(segment(project, [mu + m + CRANE.counter * t, mv - j, jibZ], [mu + m + CRANE.counter * t, mv + j, jibZ]));
  const apex = [mu, mv, jibZ + CRANE.jibDepth + CRANE.apex];
  for (const su of [-1, 1]) main.push(segment(project, [mu + su * m, mv, jibZ], apex));
  brace.push(segment(project, apex, upper(0.6)), segment(project, apex, [counterEnd, mv, jibZ]));

  const hookU = (u0 + u1) / 2;
  const cable = segment(project, [hookU, mv, jibZ - CRANE.trolley], [hookU, mv, hookZ + CRANE.block]);
  const [hookX, hookY] = project([hookU, mv, hookZ]);
  return {
    back, main, brace, cable,
    turntable: boxFaces(project, [mu - m - 1, mv - m - 1, jibZ - 3], [m * 2 + 2, m * 2 + 2, 3]),
    weight: boxFaces(project, [counterEnd - CRANE.weightLength, mv - m, jibZ - CRANE.weightHeight + 2], [CRANE.weightLength, m * 2, CRANE.weightHeight]),
    cab: boxFaces(project, [mu - CRANE.cabLength / 2, mv + m + 1, jibZ - CRANE.cabHeight - 3], [CRANE.cabLength, CRANE.cabDepth, CRANE.cabHeight]),
    trolley: boxFaces(project, [hookU - CRANE.trolley, mv - j, jibZ - CRANE.trolley], [CRANE.trolley * 2, j * 2, CRANE.trolley]),
    block: boxFaces(project, [hookU - CRANE.block / 2, mv - CRANE.block / 2, hookZ], [CRANE.block, CRANE.block, CRANE.block]),
    hook: { x: hookX, y: hookY },
    footprint: [[mu - m, mv - m], [mu + m, mv - m], [mu + m, mv + m], [mu - m, mv + m]],
  };
}

const facePoints = (faces) => [faces.top, ...(faces.sides ? faces.sides.map((side) => side.points) : [faces.left, faces.right])].flat();
const linePoints = (lines) => lines.flat();

export function layoutScaffoldTowers({ towers, unit }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const texts = towers.map((tower) => towerText(tower, unit, measureText, style));
  const column = Math.max(...texts.map((text) => text.width));
  const plinthHeight = evenCeil(Math.max(...texts.map((text) => text.height)) + PLINTH.padY * 2);
  const storey = Math.min(TOWER.storeyMax, TOWER.heightMax / Math.max(...towers.map((tower) => tower.plannedCount)));
  const craneIndex = towers.reduce((least, tower, index) => (lessComplete(tower, towers[least]) ? index : least), 0);
  const half = TOWER.side / 2;

  const geometry = (project, pitch) => {
    const placed = towers.map((tower, index) => {
      const along = index * pitch, [uc, vc] = diagonalFloorPoint([along, 0]);
      const box = [uc - half, vc - half, uc + half, vc + half];
      const footprint = [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]];
      const built = tower.actualCount * storey, planned = tower.plannedCount * storey;
      const top = plinthHeight + built;
      return {
        index, along, footprint,
        solid: tower.actualCount ? boxFaces(project, [box[0], box[1], plinthHeight], [TOWER.side, TOWER.side, built]) : null,
        glazing: glazing(project, box, plinthHeight, storey, tower.actualCount),
        frame: tower.plannedCount > tower.actualCount ? frame(project, box, top, storey, tower.plannedCount - tower.actualCount) : null,
        crane: index === craneIndex ? crane(project, box, plinthHeight, plinthHeight + planned + CRANE.clear, top + Math.max(CRANE.hookClear, storey)) : null,
        shadow: contactShadow(project, footprint, plinthHeight, PLINTH.contact),
      };
    });
    const craneParts = placed[craneIndex].crane;
    const labelEnds = [diagonalFloorPoint([-column / 2, 0]), diagonalFloorPoint([(towers.length - 1) * pitch + column / 2, 0])];
    const standing = [...placed.flatMap((tower) => tower.footprint), ...craneParts.footprint, ...labelEnds];
    const plinth = prismFaces(project, diagonalFloor(standing, [], PLINTH.margin), 0, plinthHeight);
    const points = [
      ...facePoints(plinth),
      ...placed.flatMap((tower) => [
        ...(tower.solid ? facePoints(tower.solid) : []),
        ...(tower.frame ? facePoints(tower.frame.ghost) : []),
      ]),
      ...linePoints([...craneParts.back, ...craneParts.main, ...craneParts.brace]),
      ...facePoints(craneParts.weight), ...facePoints(craneParts.cab),
    ];
    const bounds = { minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)) };
    return { placed, plinth, bounds };
  };

  // The crane's reach right of its tower's center sets the least pitch that keeps it clear of the next tower.
  const probe = geometry(isometricProjection({ x: 0, y: 0, ...VIEW }), 0);
  const craneRight = Math.max(...linePoints([...probe.placed[craneIndex].crane.main, ...probe.placed[craneIndex].crane.brace]).map(([x]) => x),
    ...facePoints(probe.placed[craneIndex].crane.weight).map(([x]) => x));
  const pitch = Math.ceil(Math.max(column + LABEL.gap, craneRight + TOWER.side + CRANE.gap * 2));
  const draft = geometry(isometricProjection({ x: 0, y: 0, ...VIEW }), pitch);
  const project = isometricProjection({ x: padding - draft.bounds.minX, y: padding - draft.bounds.minY, ...VIEW });
  const { placed, plinth, bounds } = geometry(project, pitch);

  const [, frontTop] = project([...diagonalFloorPoint([0, Math.max(...placed[0].footprint.map(([u, v]) => u + v)) + PLINTH.margin.front]), plinthHeight]);
  const labels = placed.map((tower) => {
    const text = texts[tower.index], [x] = project([...diagonalFloorPoint([tower.along, 0]), 0]);
    const nameY = frontTop + PLINTH.padY, countY = nameY + text.name.height + LABEL.lineGap;
    return { text, x: roundCoordinate(x), nameY: roundCoordinate(nameY), countY: roundCoordinate(countY), descriptionY: roundCoordinate(countY + text.count.height + LABEL.lineGap) };
  });
  return { width: evenCeil(bounds.maxX + padding), height: evenCeil(bounds.maxY + padding), plinth, towers: placed, labels, storey };
}

const pathOf = (lines) => lines.map(([[x1, y1], [x2, y2]]) => `M${x1} ${y1}L${x2} ${y2}`).join("");
const polygonsOf = (polygons) => polygons.map((points) => `M${points.map((point) => point.join(" ")).join("L")}Z`).join("");

function Lines({ lines, color, width, opacity }) {
  if (!lines.length) return null;
  return <path d={pathOf(lines)} fill="none" stroke={color} strokeWidth={width} strokeOpacity={opacity} strokeLinecap="round" />;
}

function Tower({ tower, tone, treatment }) {
  const theme = useTheme();
  const wall = mixHex(tone, theme.colors.surface, TOWER.wall), walls = prismFaceFills(wall, theme);
  const glass = prismFaceFills(mixHex(tone, theme.colors.strong, TOWER.glass), theme);
  const ink = accentShade(tone, theme);
  return <g>
    {tower.solid && <StyleSolid faces={tower.solid} color={wall} treatment={treatment} />}
    {tower.solid && ["left", "right"].map((facing) => <g key={facing}>
      <path d={polygonsOf(tower.glazing[facing].bands)} fill={glass[facing]} />
      <Lines lines={tower.glazing[facing].mullions} color={walls[facing]} width={TOWER.mullion} />
    </g>)}
    {tower.frame && <g>
      <Lines lines={tower.frame.lines.back.main} color={ink} width={FRAME.line} opacity={FRAME.back} />
      <Lines lines={tower.frame.lines.back.brace} color={ink} width={FRAME.brace} opacity={FRAME.back} />
      <path d={polygonsOf([tower.frame.ghost.left, tower.frame.ghost.right, tower.frame.ghost.top])} fill={tone} fillOpacity={FRAME.ghost} />
      <Lines lines={tower.frame.lines.front.brace} color={ink} width={FRAME.brace} />
      <Lines lines={tower.frame.lines.front.main} color={ink} width={FRAME.line} />
    </g>}
  </g>;
}

function Crane({ parts, treatment }) {
  const theme = useTheme();
  const paint = mixHex(theme.colors.muted, theme.colors.strong, CRANE.ink);
  const steel = mixHex(theme.colors.edge, theme.colors.strong, CRANE.steel);
  const { x, y } = parts.hook, r = CRANE.hookRadius;
  return <g>
    <Lines lines={parts.back} color={paint} width={CRANE.brace} opacity={CRANE.back} />
    <StyleSolid faces={parts.turntable} color={paint} treatment={treatment} />
    <Lines lines={parts.brace} color={paint} width={CRANE.brace} />
    <Lines lines={parts.main} color={paint} width={CRANE.chord} />
    <StyleSolid faces={parts.weight} color={steel} treatment={treatment} />
    <StyleSolid faces={parts.cab} color={paint} treatment={treatment} />
    <StyleSolid faces={parts.trolley} color={steel} treatment={treatment} />
    <Lines lines={[parts.cable]} color={steel} width={CRANE.brace} />
    <StyleSolid faces={parts.block} color={steel} treatment={treatment} />
    <path d={`M${x} ${y}L${x} ${y + r}A${r} ${r} 0 1 1 ${x - r * 2} ${y + r}`} fill="none" stroke={steel} strokeWidth={CRANE.chord} strokeLinecap="round" />
  </g>;
}

function PlinthLabels({ labels, tones }) {
  const theme = useTheme();
  return labels.map((label, index) => <g key={index}>
    <TextLines textLines={label.text.name} x={label.x} y={label.nameY} anchor="middle" textColor={theme.colors.strong} />
    <TextLines textLines={label.text.count} x={label.x} y={label.countY} anchor="middle" textColor={accentShade(tones[index], theme)} />
    <TextLines textLines={label.text.description} x={label.x} y={label.descriptionY} anchor="middle" textColor={theme.colors.muted} />
  </g>);
}

export function ScaffoldTowersBody({ layout, options }) {
  const theme = useTheme();
  const tones = seriesColors(layout.towers.length, { palette: options.palette || theme.colors.palette, theme });
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <StyleSolid faces={layout.plinth} color={theme.colors.edge} treatment={treatment} labels={{ left: <PlinthLabels labels={layout.labels} tones={tones} /> }} />
    {layout.towers.map((tower) => <SolidShadow key={tower.index} kind="contact" points={tower.shadow} />)}
    {layout.towers.map((tower) => <g key={tower.index}>
      <Tower tower={tower} tone={tones[tower.index]} treatment={treatment} />
      {tower.crane && <Crane parts={tower.crane} treatment={treatment} />}
    </g>)}
  </g>;
}
