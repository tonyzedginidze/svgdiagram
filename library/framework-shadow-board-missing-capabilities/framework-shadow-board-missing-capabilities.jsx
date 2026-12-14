import React from "react";
import {
  StyleSolid, TYPE_SCALE, TextLines, evenCeil, extrusionFaces, mixHex, paletteColor, prismFaceFills, readableInk, roundCoordinate, scopedId, styleGeometry, styleText, unionParts,
  useTheme, visibleParts, wrapLines,
} from "svgdiagram-ai/kit";

// The board is seen almost face on, from above and to the left: each px of depth out of the board recedes this far
// right and down on the page, so tools and pegs show their upper and left walls and the board its upper and left edges.
const VIEW = Object.freeze({ recedeX: 0.5, recedeY: 0.5 });
// The board's thickness, the margin inside its edge, and its hole grid: pitch between holes, hole radius, and the
// clearance holes keep from text and pegs.
const BOARD = Object.freeze({ thickness: 12, inset: 16, holePitch: 20, holeRadius: 2.2, holeClear: 5, holeShade: 0.2, tone: 0.55 });
// Each tool hangs in a slot this wide; its label wraps to labelWidth under it.
const SLOT = Object.freeze({ width: 82, labelWidth: 76 });
// A group's painted zone: padding inside its line, gap between zones, line width and corner radius, and the space
// between its header and its pegs.
const ZONE = Object.freeze({ pad: 10, gap: 14, line: 2, radius: 8, headerGap: 12, countGap: 2 });
// The peg each tool hangs from: radius, how far it stands out of the board, and the gap down to the tool's top.
const PEG = Object.freeze({ radius: 4, depth: 18, gap: 1, segments: 16 });
// The painted silhouette extends this far past the tool's outline, so a rim of paint shows round a hung tool.
const PAINT = Object.freeze({ rim: 3, ink: 0.14 });
// Space between the tools and their labels.
const LABEL = Object.freeze({ gap: 12 });
// The key under the zones: its gap above, swatch size and depth, and spacing between swatch, text and entries.
const KEY = Object.freeze({ gap: 12, swatchWidth: 22, swatchHeight: 12, swatchDepth: 6, textGap: 8, entryGap: 22 });
// Steel parts take the slate hue lightened toward the card surface.
const STEEL = Object.freeze({ lighten: 0.4 });
// Round parts are sampled with this many points per full turn.
const ROUND = 28;

const point = (x, y) => [roundCoordinate(x), roundCoordinate(y)];
const circle = (cx, cy, r, segments = ROUND) => Array.from({ length: segments }, (_, index) => {
  const angle = (index * 2 * Math.PI) / segments;
  return point(cx + r * Math.cos(angle), cy + r * Math.sin(angle));
});
const arc = (cx, cy, r, from, to, steps) => Array.from({ length: steps + 1 }, (_, index) => {
  const angle = from + ((to - from) * index) / steps;
  return point(cx + r * Math.cos(angle), cy + r * Math.sin(angle));
});
const roundedRect = (left, top, right, bottom, r) => [
  ...arc(right - r, top + r, r, -Math.PI / 2, 0, 4), ...arc(right - r, bottom - r, r, 0, Math.PI / 2, 4),
  ...arc(left + r, bottom - r, r, Math.PI / 2, Math.PI, 4), ...arc(left + r, top + r, r, Math.PI, Math.PI * 1.5, 4),
];
// A straight strip of width w from p to q.
const strip = ([px, py], [qx, qy], w) => {
  const length = Math.hypot(qx - px, qy - py), nx = (-(qy - py) / length) * (w / 2), ny = ((qx - px) / length) * (w / 2);
  return [point(px + nx, py + ny), point(qx + nx, qy + ny), point(qx - nx, qy - ny), point(px - nx, py - ny)];
};
const rotated = (points, [cx, cy], angle) => points.map(([x, y]) => point(cx + (x - cx) * Math.cos(angle) - (y - cy) * Math.sin(angle), cy + (x - cx) * Math.sin(angle) + (y - cy) * Math.cos(angle)));
const single = (parts) => {
  if (parts.length !== 1) throw new Error("A tool part must resolve to one piece");
  return parts[0];
};

// The fixed tool shapes, drawn hanging head up from a top edge at y = 0, in paint order (lower and flatter parts
// first). A shape only gives each slot a recognizable tool; which one a slot gets carries no meaning.
const TOOLS = Object.freeze([
  function wrench() {
    const body = single(unionParts([circle(0, 18, 18), [[-8, 18], [8, 18], [7, 132], [-7, 132]], circle(0, 132, 17)]))[0];
    const jaw = rotated([[-6.5, 134], [6.5, 134], [6.5, 170], [-6.5, 170]], [0, 134], -0.26);
    return [{ material: "steel", rings: single(visibleParts(body, [circle(0, 18, 9, 6), jaw, circle(0, 134, 6.5, 12)])), dz: 8 }];
  },
  function hammer() {
    const handle = [...[[-7, 20], [7, 20], [9.5, 138]], ...arc(0, 138, 9.5, 0, Math.PI, 6), [-9.5, 138]].map(([x, y]) => point(x, y));
    const head = [[-24, 7], [-12, 3], [14, 3], [18, 0], [30, 0], [30, 24], [18, 24], [14, 21], [-12, 21], [-22, 22], [-31, 27], [-38, 33], [-36, 25], [-31, 15]];
    return [{ material: "grip", rings: [handle], dz: 10 }, { material: "steel", rings: [head], dz: 13 }];
  },
  function screwdriver() {
    const shaft = [[-6, 64], [6, 64], [6, 72], [3.5, 75], [3.5, 138], [5, 145], [4.5, 150], [-4.5, 150], [-5, 145], [-3.5, 138], [-3.5, 75], [-6, 72]];
    return [{ material: "steel", rings: [shaft], dz: 6 }, { material: "grip", rings: [roundedRect(-13, 0, 13, 64, 9)], dz: 16 }];
  },
  function pliers() {
    const grip = (side) => single(unionParts([strip([side * 8.6, 80], [side * 20, 144], 12), circle(side * 20, 144, 6, 16)]))[0];
    const head = single(unionParts([
      [[-3, 0], [3, 0], [10, 42], [-10, 42]], circle(0, 52, 13),
      strip([-5, 60], [-8.6, 80], 10), strip([5, 60], [8.6, 80], 10),
    ]))[0];
    return [
      { material: "grip", rings: [grip(-1)], dz: 11 }, { material: "grip", rings: [grip(1)], dz: 11 },
      { material: "steel", rings: [head], dz: 8 }, { material: "steel", rings: [circle(0, 52, 5, 16)], z: 8, dz: 2 },
    ];
  },
  function tapeMeasure() {
    const blade = [[-24, 62], [-4, 62], [-4, 66], [-20, 66], [-20, 72], [-24, 72]];
    return [
      { material: "steel", rings: [blade], dz: 4 }, { material: "grip", rings: [roundedRect(-28, 4, 28, 62, 14)], dz: 18 },
      { material: "steel", rings: [circle(0, 33, 11)], z: 18, dz: 3 },
    ];
  },
]);

const bounds = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
  minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});
const project = ([u, v, z]) => [roundCoordinate(u + z * VIEW.recedeX), roundCoordinate(v + z * VIEW.recedeY)];
const moved = (rings, dx, dy) => rings.map((ring) => ring.map(([x, y]) => point(x + dx, y + dy)));

// A tool shape centered on x = 0 with its top at y = 0: its solid parts and the painted silhouette under them.
function toolPrototype(shape) {
  const raw = TOOLS[shape](), box = bounds(raw.flatMap((part) => part.rings[0]));
  const shift = -(box.minX + box.maxX) / 2;
  const parts = raw.map((part) => ({ ...part, rings: moved(part.rings, shift, -box.minY) }));
  const holes = parts.flatMap((part) => part.rings.slice(1));
  const silhouette = unionParts(parts.map((part) => part.rings[0])).flatMap(([outer]) => visibleParts(outer, holes));
  const solids = parts.map((part) => ({ material: part.material, faces: extrusionFaces(project, part.rings, part.z ?? 0, part.dz) }));
  const reach = bounds(solids.flatMap(({ faces }) => [faces.top, ...faces.sides.map((side) => side.points)]).flat());
  return { shape, parts, silhouette, solids, width: box.maxX - box.minX, height: box.maxY - box.minY, reach };
}

const ringPath = (rings) => rings.map((ring) => `M${ring.map(([x, y]) => `${x} ${y}`).join("L")}Z`).join("");

export function layoutShadowBoard({ groups, parts, placedLabel, missingLabel }, measureText, options) {
  const style = styleText(options), { padding } = styleGeometry(options);
  const grouped = groups.map((group) => ({ ...group, parts: parts.map((part, index) => ({ ...part, index })).filter((part) => part.group === group.name) }));
  const prototypes = TOOLS.map((_, shape) => toolPrototype(shape));
  const toolOf = (index) => prototypes[index % TOOLS.length];
  const used = [...new Set(parts.map((_, index) => index % TOOLS.length))].map((shape) => prototypes[shape]);
  const toolHeight = Math.max(...used.map((tool) => tool.reach.maxY));
  const pegReach = PEG.depth * VIEW.recedeY;

  const labels = parts.map((part) => wrapLines(part.label, { style: TYPE_SCALE.small, maxWidth: SLOT.labelWidth, wordCap: Infinity, measureText }));
  const labelPitch = Math.max(SLOT.width, ...labels.map((label) => Math.ceil(label.width) + SLOT.width - SLOT.labelWidth));
  const headers = grouped.map((group) => {
    const inner = group.parts.length * labelPitch;
    const placedCount = group.parts.filter((part) => part.placed).length;
    const name = wrapLines(group.name, { style: style.title, maxWidth: inner, wordCap: Infinity, measureText });
    const count = wrapLines(`${placedLabel} ${placedCount}/${group.parts.length}`, { style: TYPE_SCALE.small, maxWidth: inner, wordCap: Infinity, measureText });
    const slotWidth = Math.max(labelPitch, Math.ceil(Math.max(name.width, count.width) / group.parts.length));
    return { name, count, slotWidth, height: name.height + ZONE.countGap + count.height };
  });
  const headerHeight = Math.max(...headers.map((header) => header.height));
  const labelHeight = Math.max(...labels.map((label) => label.height));

  const back = [roundCoordinate(BOARD.thickness * VIEW.recedeX), roundCoordinate(BOARD.thickness * VIEW.recedeY)];
  const faceLeft = padding + back[0], faceTop = padding + back[1];
  const zoneTop = faceTop + BOARD.inset;
  const headerTop = zoneTop + ZONE.pad;
  const pegY = headerTop + headerHeight + ZONE.headerGap + PEG.radius;
  const toolTop = pegY + PEG.radius + PEG.gap;
  const labelTop = roundCoordinate(toolTop + Math.max(toolHeight, PEG.radius + pegReach) + LABEL.gap);
  const zoneBottom = labelTop + labelHeight + ZONE.pad;

  let cursor = faceLeft + BOARD.inset;
  const zones = grouped.map((group, groupIndex) => {
    const slotWidth = headers[groupIndex].slotWidth;
    const width = group.parts.length * slotWidth + ZONE.pad * 2, left = cursor;
    cursor += width + ZONE.gap;
    const slots = group.parts.map((part, slot) => {
      const center = roundCoordinate(left + ZONE.pad + (slot + 0.5) * slotWidth);
      return { index: part.index, placed: part.placed, shape: toolOf(part.index).shape, center, peg: [center, pegY], label: labels[part.index] };
    });
    return { name: group.name, header: headers[groupIndex], left, top: zoneTop, width, height: zoneBottom - zoneTop, slots };
  });
  const faceRight = cursor - ZONE.gap + BOARD.inset;

  const keyText = [placedLabel, missingLabel].map((text) => wrapLines(text, { style: TYPE_SCALE.small, maxWidth: faceRight - faceLeft, measureText }));
  const keyRow = Math.max(KEY.swatchHeight + KEY.swatchDepth * VIEW.recedeY, ...keyText.map((text) => text.height));
  const keyTop = zoneBottom + KEY.gap;
  let keyCursor = faceLeft + BOARD.inset;
  const keys = keyText.map((text, index) => {
    const swatch = [keyCursor, roundCoordinate(keyTop + (keyRow - KEY.swatchHeight) / 2)];
    const textX = keyCursor + KEY.swatchWidth + KEY.textGap + roundCoordinate(KEY.swatchDepth * VIEW.recedeX);
    keyCursor = textX + text.width + KEY.entryGap;
    return { placed: index === 0, swatch, text, textX, textY: roundCoordinate(keyTop + (keyRow - text.height) / 2) };
  });
  const faceBottom = keyTop + keyRow + BOARD.inset;
  const face = [[faceLeft, faceTop], [faceRight, faceTop], [faceRight, faceBottom], [faceLeft, faceBottom]];
  const board = extrusionFaces(project, [face], -BOARD.thickness, BOARD.thickness);

  // Holes keep clear of every text block and every peg, so text reads on plain board.
  const textBoxes = [
    ...zones.map((zone) => ({ left: zone.left + ZONE.pad, top: headerTop, right: zone.left + zone.width - ZONE.pad, bottom: headerTop + zone.header.height })),
    ...zones.flatMap((zone) => zone.slots.map((slot) => ({ left: slot.center - slot.label.width / 2, top: labelTop, right: slot.center + slot.label.width / 2, bottom: labelTop + slot.label.height }))),
    ...keys.map((key) => ({ left: key.swatch[0], top: keyTop, right: key.textX + key.text.width, bottom: keyTop + keyRow })),
  ];
  const pegs = zones.flatMap((zone) => zone.slots.map((slot) => slot.peg));
  const clear = BOARD.holeClear + BOARD.holeRadius;
  const holes = [];
  for (let y = faceTop + BOARD.holePitch / 2; y < faceBottom - BOARD.holeRadius; y += BOARD.holePitch) {
    for (let x = faceLeft + BOARD.holePitch / 2; x < faceRight - BOARD.holeRadius; x += BOARD.holePitch) {
      const inText = textBoxes.some((box) => x > box.left - clear && x < box.right + clear && y > box.top - clear && y < box.bottom + clear);
      const atPeg = pegs.some(([px, py]) => Math.hypot(x - px, y - py) < PEG.radius + clear);
      if (!inText && !atPeg) holes.push([x, y]);
    }
  }
  return {
    width: evenCeil(faceRight + padding), height: evenCeil(faceBottom + padding),
    board, face, holes, zones, headerTop, toolTop, labelTop, keys,
    prototypes: used, peg: extrusionFaces(project, [circle(0, 0, PEG.radius, PEG.segments)], 0, PEG.depth),
    keySwatch: [[0, 0], [KEY.swatchWidth, 0], [KEY.swatchWidth, KEY.swatchHeight], [0, KEY.swatchHeight]],
  };
}

export function ShadowBoardBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const steel = mixHex(paletteColor("slate"), theme.colors.surface, STEEL.lighten);
  const boardColor = mixHex(theme.colors.edge, theme.colors.surface, BOARD.tone);
  const boardTop = prismFaceFills(boardColor, theme).top;
  const paint = mixHex(theme.colors.strong, boardTop, PAINT.ink);
  const ink = readableInk(theme.colors.strong, theme.colors.contrast, boardTop);
  const muted = readableInk(theme.colors.muted, theme.colors.contrast, boardTop);
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const colorOf = (material) => (material === "grip" ? accent : steel);
  const toolId = (shape) => scopedId("shadow-board-tool", [shape, accent, steel, theme.mode]);
  const paintId = (shape) => scopedId("shadow-board-paint", [shape, paint]);
  const pegId = scopedId("shadow-board-peg", [steel, theme.mode, PEG.radius, PEG.depth]);
  const holeId = scopedId("shadow-board-hole", [boardTop, BOARD.holeRadius]);
  const keyFaces = extrusionFaces(project, [layout.keySwatch], 0, KEY.swatchDepth);
  return <g>
    <StyleSolid faces={layout.board} color={boardColor} treatment={treatment} />
    <defs>
      <circle id={holeId} r={BOARD.holeRadius} fill={mixHex(boardTop, theme.colors.strong, BOARD.holeShade)} />
      <g id={pegId}><StyleSolid faces={layout.peg} color={steel} treatment={treatment} /></g>
      {layout.prototypes.map((tool) => <React.Fragment key={tool.shape}>
        <path id={paintId(tool.shape)} d={ringPath(tool.silhouette.flat())} fill={paint} fillRule="evenodd" stroke={paint} strokeWidth={PAINT.rim * 2} strokeLinejoin="round" />
        <g id={toolId(tool.shape)}>{tool.solids.map((solid, index) => <StyleSolid key={index} faces={solid.faces} color={colorOf(solid.material)} treatment={treatment} />)}</g>
      </React.Fragment>)}
    </defs>
    {layout.holes.map(([x, y], index) => <use key={index} href={`#${holeId}`} x={x} y={y} />)}
    {layout.zones.map((zone) => <g key={zone.name}>
      <rect x={zone.left} y={zone.top} width={zone.width} height={zone.height} rx={ZONE.radius} fill="none" stroke={paint} strokeWidth={ZONE.line} />
      <TextLines textLines={zone.header.name} x={zone.left + ZONE.pad} y={layout.headerTop} textColor={ink} />
      <TextLines textLines={zone.header.count} x={zone.left + ZONE.pad} y={layout.headerTop + zone.header.name.height + ZONE.countGap} textColor={muted} />
      {zone.slots.map((slot) => <g key={slot.index}>
        <use href={`#${paintId(slot.shape)}`} x={slot.center} y={layout.toolTop} />
        {slot.placed && <use href={`#${toolId(slot.shape)}`} x={slot.center} y={layout.toolTop} />}
        <use href={`#${pegId}`} x={slot.peg[0]} y={slot.peg[1]} />
        <TextLines textLines={slot.label} x={slot.center} y={layout.labelTop} anchor="middle" textColor={ink} />
      </g>)}
    </g>)}
    {layout.keys.map((key, index) => <g key={index}>
      <g transform={`translate(${key.swatch[0]} ${key.swatch[1]})`}>
        <path d={ringPath([layout.keySwatch])} fill={paint} stroke={paint} strokeWidth={PAINT.rim * 2} strokeLinejoin="round" />
        {key.placed && <StyleSolid faces={keyFaces} color={accent} treatment={treatment} />}
      </g>
      <TextLines textLines={key.text} x={key.textX} y={key.textY} textColor={ink} />
    </g>)}
  </g>;
}
