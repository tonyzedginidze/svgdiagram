import React from "react";
import {
  englishLabels,
  Connector, STATUS_TONES, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, boxFaces, countShareText, evenCeil, isometricPaintOrder, mixHex, paletteColor,
  roundCoordinate, scopedId, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Depth (v, toward the viewer) moves page px left and down per unit, so bay fronts stay true rectangles and the run is
// seen from the front, right and above.
const VIEW = Object.freeze({ slantX: 0.42, slantY: 0.3 });
// Upright frames: post section, rack depth front to back, base plate overhang and height, and the zigzag bracing
// between each frame's two posts (inset from the post ends, rise per diagonal, stroke width).
const RACK = Object.freeze({ post: 8, depth: 56, plate: 2, plateHeight: 2, braceInset: 10, braceRise: 40, braceWidth: 1.5 });
// Beam levels: beam height and front-to-back thickness, height of the first beam over the floor, the clear height
// between a beam's top and the next beam, and the two pallet positions every level holds.
const LEVEL = Object.freeze({ beam: 9, beamDepth: 4, first: 12, clear: 62, positions: 2 });
// A pallet: width, depth, inset from the rack's back, the three runner blocks (width, height) and the top deck height.
const PALLET = Object.freeze({ width: 58, depth: 52, inset: 2, block: 9, blockHeight: 5, deck: 3 });
// Its load: cartons two across, two deep and two high, inset from the deck edge, and the tape over each top carton.
const LOAD = Object.freeze({ across: 2, deep: 2, tiers: 2, tier: 20, inset: 1, tape: 3, tapeDrop: 5 });
// Bays: smallest pitch, the gap between a bay's two pallets, and the slab the run stands on (thickness, margin
// beyond the outer posts, apron behind and in front).
const BAY = Object.freeze({ minPitch: 150, palletGap: 10 });
const SLAB = Object.freeze({ thickness: 7, side: 14, back: 8, front: 22 });
// Bay readout cards under the slab: text column width, padding, gap between cards, gap above them, line spacing.
const LABEL = Object.freeze({ text: 124, pad: 10, gap: 12, top: 14, line: 4, shareGap: 6 });
// The key under the cards: gap above it, padding, swatch size, gaps between its entries.
const KEY = Object.freeze({ gap: 12, pad: 10, swatchWidth: 14, swatchHeight: 10, textGap: 6, valueGap: 5, itemGap: 20, noteGap: 4, valueWidth: 320 });
// Material: how far the wood and the cartons lean from amber to slate and then to the surface; the beam's lean to rose.
const MATERIAL = Object.freeze({ kraftSlate: 0.32, kraftLight: 0.22, woodSlate: 0.3, woodLight: 0.55, beamRose: 0.32, tapeLight: 0.42, braceLight: 0.2, slab: 0.35 });

const LOAD_HEIGHT = PALLET.blockHeight + PALLET.deck + LOAD.tiers * LOAD.tier;

const obliqueProjection = (x, y) => ([u, v, z]) => [roundCoordinate(x + u - VIEW.slantX * v), roundCoordinate(y - z + VIEW.slantY * v)];
const beamBase = (level) => LEVEL.first + level * (LEVEL.beam + LEVEL.clear);
const levelsOf = (capacity) => capacity / LEVEL.positions;

// The pallet and its cartons at the origin, back to front, and the dashed outline of a free position's envelope.
function prototypes() {
  const project = obliqueProjection(0, 0);
  const runners = [0, (PALLET.width - PALLET.block) / 2, PALLET.width - PALLET.block].map((u) => ({ at: [u, 0, 0], size: [PALLET.block, PALLET.depth, PALLET.blockHeight] }));
  const deck = { at: [0, 0, PALLET.blockHeight], size: [PALLET.width, PALLET.depth, PALLET.deck] };
  const carton = [(PALLET.width - LOAD.inset * 2) / LOAD.across, (PALLET.depth - LOAD.inset * 2) / LOAD.deep, LOAD.tier];
  const cartons = Array.from({ length: LOAD.across * LOAD.deep * LOAD.tiers }, (_, index) => {
    const across = index % LOAD.across, deep = Math.floor(index / LOAD.across) % LOAD.deep, tier = Math.floor(index / (LOAD.across * LOAD.deep));
    return { at: [LOAD.inset + across * carton[0], LOAD.inset + deep * carton[1], PALLET.blockHeight + PALLET.deck + tier * carton[2]], size: carton, top: tier === LOAD.tiers - 1, front: deep === LOAD.deep - 1 };
  });
  const wood = isometricPaintOrder([...runners, deck]).map((part) => boxFaces(project, part.at, part.size));
  const boxes = isometricPaintOrder(cartons).map((part) => {
    const faces = boxFaces(project, part.at, part.size);
    if (!part.top) return { faces };
    const middle = part.at[0] + part.size[0] / 2, [left, right] = [middle - LOAD.tape / 2, middle + LOAD.tape / 2];
    const back = part.at[1], front = part.at[1] + part.size[1], top = part.at[2] + part.size[2];
    const tape = [[[left, back, top], [right, back, top], [right, front, top], [left, front, top]]];
    if (part.front) tape.push([[left, front, top], [right, front, top], [right, front, top - LOAD.tapeDrop], [left, front, top - LOAD.tapeDrop]]);
    return { faces, tape: tape.map((points) => points.map(project)) };
  });
  return { wood, boxes, slot: slotOutline(project) };
}

function slotOutline(project) {
  const w = PALLET.width, d = PALLET.depth, h = LOAD_HEIGHT;
  const [fbl, fbr, ftr, ftl] = [[0, d, 0], [w, d, 0], [w, d, h], [0, d, h]].map(project);
  const [btl, btr, bbr] = [[0, 0, h], [w, 0, h], [w, 0, 0]].map(project);
  return [[fbl, fbr], [fbr, ftr], [ftr, ftl], [ftl, fbl], [ftl, btl], [btl, btr], [btr, ftr], [btr, bbr], [bbr, fbr]];
}

// The run of bays under one projection, in paint order: the slab, then each frame followed by the bay to its right.
function rackGeometry(project, resources, pitch) {
  const heights = resources.map((resource) => beamBase(levelsOf(resource.capacity)));
  const box = (at, size) => ({ at, size, faces: boxFaces(project, at, size) });
  const runWidth = resources.length * pitch + RACK.post;
  const slab = box([-SLAB.side, -SLAB.back, -SLAB.thickness], [runWidth + SLAB.side * 2, RACK.depth + SLAB.back + SLAB.front, SLAB.thickness]);
  const frames = Array.from({ length: resources.length + 1 }, (_, index) => {
    const u = index * pitch, height = Math.max(heights[index - 1] ?? 0, heights[index] ?? 0);
    const post = (v) => ({
      plate: box([u - RACK.plate, v - RACK.plate, 0], [RACK.post + RACK.plate * 2, RACK.post + RACK.plate * 2, RACK.plateHeight]),
      post: box([u, v, RACK.plateHeight], [RACK.post, RACK.post, height - RACK.plateHeight]),
    });
    const braceU = u + RACK.post / 2, near = RACK.depth - RACK.post, far = RACK.post;
    const rungs = Math.max(1, Math.round((height - RACK.braceInset * 2) / RACK.braceRise));
    const rise = (height - RACK.braceInset * 2) / rungs;
    const points = Array.from({ length: rungs + 1 }, (_, step) => [braceU, step % 2 ? far : near, RACK.braceInset + step * rise]);
    const braces = [[[braceU, far, RACK.braceInset], [braceU, near, RACK.braceInset]], ...points.slice(1).map((point, step) => [points[step], point])]
      .map((segment) => segment.map(project));
    return { back: post(0), front: post(RACK.depth - RACK.post), braces };
  });
  const inner = pitch - RACK.post;
  const offset = (inner - PALLET.width * LEVEL.positions - BAY.palletGap * (LEVEL.positions - 1)) / 2;
  const bays = resources.map((resource, index) => {
    const start = index * pitch + RACK.post;
    const levels = Array.from({ length: levelsOf(resource.capacity) }, (_, level) => {
      const z = beamBase(level);
      const beams = [box([start, 0, z], [inner, LEVEL.beamDepth, LEVEL.beam]), box([start, RACK.depth - LEVEL.beamDepth, z], [inner, LEVEL.beamDepth, LEVEL.beam])];
      const positions = Array.from({ length: LEVEL.positions }, (_, side) => {
        const order = level * LEVEL.positions + side;
        return { order, loaded: order < resource.value, at: project([start + offset + side * (PALLET.width + BAY.palletGap), PALLET.inset, z + LEVEL.beam]) };
      });
      return { beams, positions, beamOrigin: project([start, 0, z]) };
    });
    return { index, levels, center: project([start + inner / 2, RACK.depth + SLAB.front, -SLAB.thickness])[0] };
  });
  return { slab, frames, bays };
}

function extentOf({ slab, frames }) {
  const faces = [slab.faces, ...frames.flatMap((frame) => [frame.back, frame.front].flatMap((part) => [part.plate.faces, part.post.faces]))];
  const points = faces.flatMap((part) => [part.top, part.left, part.right]).flat();
  return {
    minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
    minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
  };
}

export function layoutPalletRack({ resources, unit, valueLabel, remainingLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const wrap = (text, textStyle, maxWidth = LABEL.text) => wrapLines(text, { style: textStyle, maxWidth, wordCap: Infinity, measureText });
  const cards = resources.map((resource) => {
    const name = wrap(resource.label, style.title), share = wrap(countShareText(resource.value, resource.capacity, localize.language), TYPE_SCALE.bodyStrong);
    const count = wrap(localize("{0} of {1}", [resource.value, resource.capacity]), TYPE_SCALE.small);
    return { name, share, count, width: Math.max(name.width, share.width + LABEL.shareGap + count.width), height: name.height + LABEL.line + Math.max(share.height, count.height) };
  });
  const cardWidth = evenCeil(Math.max(...cards.map((card) => card.width)) + LABEL.pad * 2);
  const cardHeight = evenCeil(Math.max(...cards.map((card) => card.height)) + LABEL.pad * 2);
  const pitch = evenCeil(Math.max(BAY.minPitch, cardWidth + LABEL.gap));

  const place = (project) => {
    const geometry = rackGeometry(project, resources, pitch), extent = extentOf(geometry);
    const cardTop = evenCeil(extent.maxY + LABEL.top);
    const labels = geometry.bays.map((bay) => ({ card: cards[bay.index], x: roundCoordinate(bay.center - cardWidth / 2), y: cardTop }));
    return { geometry, extent, labels, minX: Math.min(extent.minX, labels[0].x), maxX: Math.max(extent.maxX, labels.at(-1).x + cardWidth) };
  };
  const draft = place(obliqueProjection(0, 0));
  const { geometry, extent, labels, maxX } = place(obliqueProjection(padding - draft.minX, padding - draft.extent.minY));

  const loaded = resources.reduce((sum, resource) => sum + resource.value, 0), total = resources.reduce((sum, resource) => sum + resource.capacity, 0);
  const keyEntries = [
    { kind: "loaded", label: wrap(valueLabel, TYPE_SCALE.bodyStrong), value: wrap(String(loaded), TYPE_SCALE.body) },
    { kind: "free", label: wrap(remainingLabel, TYPE_SCALE.bodyStrong), value: wrap(String(total - loaded), TYPE_SCALE.body) },
    { kind: "share", label: wrap(countShareText(loaded, total, localize.language), TYPE_SCALE.bodyStrong), value: wrap(localize("of all {0} {1}", [total, unit]), TYPE_SCALE.body, KEY.valueWidth) },
  ];
  let keyX = padding + KEY.pad;
  const keyItems = keyEntries.map((entry) => {
    const swatch = entry.kind === "share" ? 0 : KEY.swatchWidth + KEY.textGap;
    const item = { ...entry, x: keyX, textX: keyX + swatch, valueX: keyX + swatch + entry.label.width + KEY.valueGap };
    keyX = item.valueX + entry.value.width + KEY.itemGap;
    return item;
  });
  const bodyRight = Math.max(maxX, keyX - KEY.itemGap + KEY.pad);
  const keyWidth = bodyRight - padding;
  const note = wrap(localize("One pallet per position, {0} positions per level, filled from the bottom left. Placement within a bay is schematic.", [LEVEL.positions]), TYPE_SCALE.small, keyWidth - KEY.pad * 2);
  const keyTop = evenCeil(labels[0].y + cardHeight + KEY.gap);
  const rowHeight = Math.max(KEY.swatchHeight, ...keyItems.flatMap((item) => [item.value.height, item.label.height]));
  const key = { x: padding, y: keyTop, width: roundCoordinate(keyWidth), height: evenCeil(KEY.pad * 2 + rowHeight + KEY.noteGap + note.height), rowY: keyTop + KEY.pad, rowHeight, items: keyItems, note, noteY: keyTop + KEY.pad + rowHeight + KEY.noteGap };

  return { width: evenCeil(bodyRight + padding), height: evenCeil(key.y + key.height + padding), geometry, extent, labels, cardWidth, cardHeight, key, prototypes: prototypes() };
}

function Pallet({ id, prototype, wood, kraft, tape, paint }) {
  return <g id={id}>
    {prototype.wood.map((faces, index) => <StyleSolid key={`w${index}`} faces={faces} color={wood} treatment={paint} />)}
    {prototype.boxes.map((part, index) => <g key={`c${index}`}>
      <StyleSolid faces={part.faces} color={kraft} treatment={paint} />
      {part.tape?.map((points, at) => <polygon key={at} points={points.map((point) => point.join(",")).join(" ")} fill={tape} />)}
    </g>)}
  </g>;
}

function Slot({ id, segments }) {
  const { colors } = useTheme();
  return <g id={id}>
    {segments.map(([[x1, y1], [x2, y2]], index) => <Connector key={index} x1={x1} y1={y1} x2={x2} y2={y2} color={colors.muted} lineWidth={1} dash="dashed" />)}
  </g>;
}

export function PalletRackBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const amber = paletteColor("amber"), slate = paletteColor("slate");
  const kraft = mixHex(mixHex(amber, slate, MATERIAL.kraftSlate), colors.surface, MATERIAL.kraftLight);
  const wood = mixHex(mixHex(amber, slate, MATERIAL.woodSlate), colors.surface, MATERIAL.woodLight);
  const tape = mixHex(kraft, colors.surface, MATERIAL.tapeLight);
  const beam = mixHex(amber, STATUS_TONES.negative, MATERIAL.beamRose);
  const brace = mixHex(accent, colors.surface, MATERIAL.braceLight);
  const slab = mixHex(colors.edge, colors.surface, MATERIAL.slab);
  const { slab: floor, frames, bays } = layout.geometry;
  const shape = [PALLET.width, PALLET.depth, LOAD_HEIGHT, VIEW.slantX, VIEW.slantY];
  const palletId = scopedId("pallet-rack-pallet", [...shape, wood, kraft, tape]);
  const slotId = scopedId("pallet-rack-slot", [...shape, colors.muted]);
  const beamSample = bays[0].levels[0];
  const beamId = scopedId("pallet-rack-beams", [...shape, beam, ...beamSample.beams[0].size]);
  const frame = (part) => [part.plate, part.post].map((solid, index) => <StyleSolid key={index} faces={solid.faces} color={accent} treatment={paint} />);
  const drawFrame = (item, index) => <g key={`f${index}`}>
    {frame(item.back)}
    {item.braces.map(([[x1, y1], [x2, y2]], at) => <Connector key={at} x1={x1} y1={y1} x2={x2} y2={y2} color={brace} lineWidth={RACK.braceWidth} />)}
    {frame(item.front)}
  </g>;
  return <g>
    <defs>
      <Pallet id={palletId} prototype={layout.prototypes} wood={wood} kraft={kraft} tape={tape} paint={paint} />
      <g id={beamId}>
        {beamSample.beams.map((solid, side) => <StyleSolid key={side} faces={solid.faces} color={beam} treatment={paint} />)}
      </g>
      <Slot id={slotId} segments={layout.prototypes.slot} />
    </defs>
    <StyleSolid faces={floor.faces} color={slab} treatment={paint} />
    {bays.map((bay, index) => <g key={index}>
      {drawFrame(frames[index], index)}
      {bay.levels.map((level, at) => <g key={at}>
        <use href={`#${beamId}`} x={roundCoordinate(level.beamOrigin[0] - beamSample.beamOrigin[0])} y={roundCoordinate(level.beamOrigin[1] - beamSample.beamOrigin[1])} />
        {level.positions.map((position) => <use key={position.order} href={`#${position.loaded ? palletId : slotId}`} x={position.at[0]} y={position.at[1]} />)}
      </g>)}
    </g>)}
    {drawFrame(frames.at(-1), frames.length - 1)}
    {layout.labels.map((label, index) => {
      const { card } = label, x = label.x + LABEL.pad, y = label.y + LABEL.pad, lineY = y + card.name.height + LABEL.line;
      return <g key={index}>
        <Surface x={label.x} y={label.y} width={layout.cardWidth} height={layout.cardHeight} />
        <TextLines textLines={card.name} x={x} y={y} textColor={colors.strong} />
        <TextLines textLines={card.share} x={x} y={lineY} textColor={accentShade(accent, theme)} />
        <TextLines textLines={card.count} x={x + card.share.width + LABEL.shareGap} y={lineY + (card.share.style.lineSpacing - card.count.style.lineSpacing) / 2} textColor={colors.muted} />
      </g>;
    })}
    <Surface x={layout.key.x} y={layout.key.y} width={layout.key.width} height={layout.key.height} />
    {layout.key.items.map((item) => {
      const textY = layout.key.rowY + (layout.key.rowHeight - item.label.style.lineSpacing) / 2, swatchY = layout.key.rowY + (layout.key.rowHeight - KEY.swatchHeight) / 2;
      return <g key={item.kind}>
        {item.kind === "loaded" && <rect x={item.x} y={swatchY} width={KEY.swatchWidth} height={KEY.swatchHeight} rx={1} fill={kraft} />}
        {item.kind === "free" && <rect x={item.x + 0.5} y={swatchY + 0.5} width={KEY.swatchWidth - 1} height={KEY.swatchHeight - 1} fill="none" stroke={colors.muted} strokeWidth={1} strokeDasharray="3 2" />}
        <TextLines textLines={item.label} x={item.textX} y={textY} textColor={item.kind === "share" ? accentShade(accent, theme) : colors.strong} />
        <TextLines textLines={item.value} x={item.valueX} y={textY} textColor={colors.muted} />
      </g>;
    })}
    <TextLines textLines={layout.key.note} x={layout.key.x + KEY.pad} y={layout.key.noteY} textColor={colors.muted} />
  </g>;
}
