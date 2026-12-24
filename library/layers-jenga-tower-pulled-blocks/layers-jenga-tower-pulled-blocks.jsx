import React from "react";
import {
  englishLabels,
  Connector, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, accentShade, boxFaces, castShadow, contactShadow, evenCeil, extrusionFaces, isometricProjection, mixHex,
  paletteColor, roundCoordinate, seededRandom, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Page px per grid unit across the floor, seen from elevation degrees above the floor (lower than isometric, so the
// tower's height reads over its top).
const GRID = Object.freeze({ unitX: 28, elevation: 18 });
// A block in grid units: three widths long and three quarters of a width tall; gap is the
// seam between neighbours, slide how far a block at risk sticks out along its length.
const BLOCK = Object.freeze({ length: 3, width: 1, height: 0.75, gap: 0.03, seam: 0.02, slide: 1.3 });
// Pulled blocks lie on the floor in front of the tower: the first row front units ahead of its front corner, rows pitch
// units apart, at most columns a row with spread units between them, turned up to turn degrees and nudged up to nudge.
const PILE = Object.freeze({ front: 1.8, pitch: 1.65, spread: 0.5, columns: 2, turn: 9, nudge: 0.3, seed: 11 });
// Wood grain: lines along the top and long faces at these shares of the face, rings on the end grain, drawn in the
// wood mixed shade of the way toward the ink.
const GRAIN = Object.freeze({ top: [0.3, 0.68], inset: 0.18, rings: [0.32, 0.56, 0.8], ringSteps: 28, width: 0.8, opacity: 0.4, shade: 0.35 });
const WOOD = Object.freeze({ pale: 0.42 });
// A pulled block's empty slot is outlined in dashes.
const GHOST = Object.freeze({ dash: "4 3" });
const SHADOW = Object.freeze({ contact: 0.12 });
// Text: label column width, the leader's clearance from the tower and its run to the column, gaps between label blocks
// and lines, the pile caption's gap below the pile and the key swatch.
const LABEL = Object.freeze({ width: 196, wordCap: 300, clearance: 8, run: 34, gap: 14, lineGap: 2, captionGap: 16, keyGap: 22, swatch: 12, swatchGap: 8 });

const radians = (degrees) => (degrees * Math.PI) / 180;
const project = isometricProjection({
  x: 0, y: 0, unitX: GRID.unitX, unitY: GRID.unitX * Math.sin(radians(GRID.elevation)), unitZ: GRID.unitX * Math.SQRT2 * Math.cos(radians(GRID.elevation)),
});
const towerSpan = BLOCK.width * 3;
const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

// Runs of a circle in a face's own 2D coordinates that stay inside its rectangle, mapped to the page.
function ringsOnFace(toPage, [from, to], center) {
  return GRAIN.rings.flatMap((radius) => {
    const runs = [[]];
    Array.from({ length: GRAIN.ringSteps + 1 }, (_, step) => (step * 2 * Math.PI) / GRAIN.ringSteps).forEach((angle) => {
      const point = [center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle)];
      const inside = point[0] >= from[0] && point[0] <= to[0] && point[1] >= from[1] && point[1] <= to[1];
      if (inside) runs.at(-1).push(toPage(point));
      else if (runs.at(-1).length) runs.push([]);
    });
    return runs.filter((run) => run.length >= 2);
  });
}

// A tower block: layer `level`, slot `slot` across it (0 farthest), running along u on even layers and along v on odd
// ones, pushed out along its length when at risk. Faces, grain on its top, long face and end grain.
function towerBlock(level, slot, block) {
  const alongU = level % 2 === 0, slide = block.kind === "atRisk" ? BLOCK.slide : 0;
  const z = level * BLOCK.height, height = BLOCK.height - BLOCK.seam, across = slot * BLOCK.width + BLOCK.gap, thick = BLOCK.width - BLOCK.gap * 2;
  const origin = alongU ? [slide, across, z] : [across, slide, z];
  const size = alongU ? [BLOCK.length, thick, height] : [thick, BLOCK.length, height];
  const at = (along, side, rise) => project(alongU ? [origin[0] + along, origin[1] + side, z + rise] : [origin[0] + side, origin[1] + along, z + rise]);
  const grain = block.kind === "removed" ? [] : [
    ...GRAIN.top.map((share) => [at(GRAIN.inset, thick * share, height), at(BLOCK.length - GRAIN.inset, thick * share, height)]),
    [at(GRAIN.inset, alongU ? thick : 0, height / 2), at(BLOCK.length - GRAIN.inset, alongU ? thick : 0, height / 2)],
    ...ringsOnFace(([side, rise]) => at(BLOCK.length, side, rise), [[0, 0], [thick, height]], [thick * 0.3, -height * 0.5]),
  ];
  return { faces: boxFaces(project, origin, size), grain, kind: block.kind };
}

// Where each pulled block lies: rows of up to PILE.columns in front of the tower, each turned and nudged a little.
function pileBlocks(count) {
  const random = seededRandom(PILE.seed), columns = Math.min(count, count <= 3 ? 1 : PILE.columns);
  const along = [Math.SQRT1_2, -Math.SQRT1_2], toward = [Math.SQRT1_2, Math.SQRT1_2];
  const half = [BLOCK.length / 2, (BLOCK.width - BLOCK.gap * 2) / 2];
  return Array.from({ length: count }, (_, index) => {
    const column = index % columns, row = Math.floor(index / columns);
    const offset = (column - (columns - 1) / 2) * (BLOCK.length + PILE.spread) + (random() * 2 - 1) * PILE.nudge;
    const depth = towerSpan * Math.SQRT2 + PILE.front + row * PILE.pitch;
    const center = [toward[0] * depth + along[0] * offset, toward[1] * depth + along[1] * offset];
    const turn = radians((random() * 2 - 1) * PILE.turn), cos = Math.cos(turn), sin = Math.sin(turn);
    const axis = [along[0] * cos - along[1] * sin, along[0] * sin + along[1] * cos], side = [-axis[1], axis[0]];
    const point = (a, s) => [center[0] + axis[0] * a + side[0] * s, center[1] + axis[1] * a + side[1] * s];
    const footprint = [point(-half[0], -half[1]), point(half[0], -half[1]), point(half[0], half[1]), point(-half[0], half[1])];
    const lift = BLOCK.height - BLOCK.seam;
    const grain = GRAIN.top.map((share) => [point(-half[0] + GRAIN.inset, half[1] * (share * 2 - 1)), point(half[0] - GRAIN.inset, half[1] * (share * 2 - 1))].map(([u, v]) => project([u, v, lift])));
    return { depth: center[0] + center[1], footprint, faces: extrusionFaces(project, [footprint], 0, lift), grain, contact: contactShadow(project, footprint, 0, SHADOW.contact) };
  }).sort((a, b) => a.depth - b.depth);
}

export function layoutJengaTower({ layers, removedLabel, atRiskLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const wrap = (text, textStyle, maxWidth = LABEL.width) => wrapLines(text, { style: textStyle, maxWidth, wordCap: LABEL.wordCap, measureText });
  const blocks = layers.flatMap((layer, level) => layer.blocks.map((block, slot) => towerBlock(level, slot, block)));
  const footprint = [[0, 0], [towerSpan, 0], [towerSpan, towerSpan], [0, towerSpan]];
  const towerHeight = layers.length * BLOCK.height;
  const shadows = { cast: castShadow(project, footprint, 0, towerHeight), contact: contactShadow(project, footprint, 0, SHADOW.contact) };
  const removedCount = layers.flatMap((layer) => layer.blocks).filter((block) => block.kind === "removed").length;
  const pile = pileBlocks(removedCount);
  const solidPoints = [...blocks.flatMap((block) => Object.values(block.faces).flat()), ...shadows.cast, ...shadows.contact, ...pile.flatMap((block) => [...block.contact, ...block.faces.top])];
  const solids = extentOf(solidPoints);

  const labelled = layers.map((layer, level) => {
    const left = level % 2 === 0, rise = (level + 0.5) * BLOCK.height;
    const anchor = left ? project([0, towerSpan, rise]) : project([towerSpan, 0, rise]);
    const names = (kind) => layer.blocks.filter((block) => block.kind === kind).map((block) => block.label);
    const parts = [
      { lines: wrap(layer.label, TYPE_SCALE.bodyStrong), tone: "strong" },
      ...(names("kept").length ? [{ lines: wrap(names("kept").join(" · "), TYPE_SCALE.small), tone: "body" }] : []),
      ...(names("atRisk").length ? [{ lines: wrap(`${atRiskLabel}: ${names("atRisk").join(", ")}`, TYPE_SCALE.small), tone: "atRisk" }] : []),
      ...(names("removed").length ? [{ lines: wrap(`${removedLabel}: ${names("removed").join(", ")}`, TYPE_SCALE.small), tone: "muted" }] : []),
    ];
    const height = parts.reduce((sum, part) => sum + part.lines.height, 0) + LABEL.lineGap * (parts.length - 1);
    return { left, anchor, parts, height, width: Math.ceil(Math.max(...parts.map((part) => part.lines.width))) };
  });
  const columnX = { left: Math.floor(solids.minX - LABEL.run), right: Math.ceil(solids.maxX + LABEL.run) };
  [true, false].forEach((left) => {
    const side = labelled.filter((label) => label.left === left);
    const tops = spreadLabels(side.map((label) => ({ center: label.anchor[1], height: label.height })), { top: solids.minY, gap: LABEL.gap });
    side.forEach((label, index) => {
      label.top = tops[index];
      label.x = left ? columnX.left - label.width : columnX.right;
      label.leader = { from: [label.anchor[0] + (left ? -LABEL.clearance : LABEL.clearance), label.anchor[1]], to: [left ? columnX.left + LABEL.clearance / 2 : columnX.right - LABEL.clearance / 2, roundCoordinate(label.top + label.parts[0].lines.height / 2)] };
      let y = label.top;
      label.parts.forEach((part) => {
        part.y = y;
        y += part.lines.height + LABEL.lineGap;
      });
    });
  });

  const pileExtent = pile.length ? extentOf(pile.flatMap((block) => [...block.contact, ...block.faces.top])) : null;
  const caption = pile.length ? {
    count: wrap(localize("{0} of {1} pulled", [removedCount, layers.length * 3]), style.title),
    label: wrap(removedLabel, TYPE_SCALE.small),
    x: roundCoordinate((pileExtent.minX + pileExtent.maxX) / 2),
    y: Math.ceil(pileExtent.maxY + LABEL.captionGap),
  } : null;
  const captionBottom = caption ? caption.y + caption.count.height + LABEL.lineGap + caption.label.height : solids.maxY;
  const atRiskShown = layers.some((layer) => layer.blocks.some((block) => block.kind === "atRisk"));
  const key = atRiskShown ? { lines: wrap(atRiskLabel, TYPE_SCALE.small), y: Math.ceil(Math.max(captionBottom, solids.maxY) + LABEL.keyGap) } : null;

  const labelBounds = labelled.flatMap((label) => [[label.x, label.top], [label.x + label.width, label.top + label.height]]);
  const captionBounds = caption ? [[caption.x - Math.max(caption.count.width, caption.label.width) / 2, caption.y], [caption.x + Math.max(caption.count.width, caption.label.width) / 2, captionBottom]] : [];
  const bounds = extentOf([...solidPoints, ...labelBounds, ...captionBounds, [solids.minX, captionBottom]]);
  if (key) {
    key.x = bounds.minX + LABEL.swatch + LABEL.swatchGap;
    key.swatch = [bounds.minX, roundCoordinate(key.y + (TYPE_SCALE.small.lineSpacing - LABEL.swatch) / 2)];
  }
  const bottom = key ? key.y + key.lines.height : bounds.maxY;
  const maxX = Math.max(bounds.maxX, key ? key.x + key.lines.width : -Infinity);
  const shift = [Math.ceil(padding - bounds.minX), Math.ceil(padding - bounds.minY)];
  return { width: evenCeil(maxX + shift[0] + padding), height: evenCeil(bottom + shift[1] + padding), shift, blocks, shadows, pile, labelled, caption, key };
}

function Grain({ lines, color }) {
  return <g fill="none" stroke={color} strokeOpacity={GRAIN.opacity} strokeWidth={GRAIN.width} strokeLinecap="round">
    {lines.filter((line) => line.length >= 2).map((line, index) => <polyline key={index} points={line.map((point) => point.join(",")).join(" ")} />)}
  </g>;
}

export function JengaTowerBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const wood = mixHex(paletteColor("amber"), colors.surface, WOOD.pale);
  const grainOf = (color) => mixHex(color, colors.strong, GRAIN.shade);
  const tone = { strong: colors.strong, body: colors.body, muted: colors.muted, atRisk: accentShade(accent, theme) };
  return <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
    <SolidShadow points={layout.shadows.cast} kind="cast" />
    <SolidShadow points={layout.shadows.contact} kind="contact" />
    {layout.pile.map((block, index) => <SolidShadow key={index} points={block.contact} kind="contact" />)}
    {layout.blocks.map((block, index) => {
      const color = block.kind === "atRisk" ? accent : wood;
      if (block.kind === "removed") {
        return <g key={index} fill="none" stroke={colors.muted} strokeWidth={1} strokeDasharray={GHOST.dash} strokeLinejoin="round">
          {Object.values(block.faces).map((points, at) => <polygon key={at} points={points.map((point) => point.join(",")).join(" ")} />)}
        </g>;
      }
      return <g key={index}>
        <StyleSolid faces={block.faces} color={color} treatment={paint} />
        <Grain lines={block.grain} color={grainOf(color)} />
      </g>;
    })}
    {layout.pile.map((block, index) => <g key={index}>
      <StyleSolid faces={block.faces} color={wood} treatment={paint} />
      <Grain lines={block.grain} color={grainOf(wood)} />
    </g>)}
    {layout.labelled.map((label, index) => <g key={index}>
      <Connector x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={colors.muted} lineWidth={1} />
      {label.parts.map((part, at) => (
        <TextLines key={at} textLines={part.lines} x={label.left ? label.x + label.width : label.x} y={part.y} anchor={label.left ? "end" : "start"} textColor={tone[part.tone]} />
      ))}
    </g>)}
    {layout.caption && <g>
      <TextLines textLines={layout.caption.count} x={layout.caption.x} y={layout.caption.y} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={layout.caption.label} x={layout.caption.x} y={layout.caption.y + layout.caption.count.height + LABEL.lineGap} anchor="middle" textColor={colors.muted} />
    </g>}
    {layout.key && <g>
      <rect x={layout.key.swatch[0]} y={layout.key.swatch[1]} width={LABEL.swatch} height={LABEL.swatch} rx={2} fill={accent} />
      <TextLines textLines={layout.key.lines} x={layout.key.x} y={layout.key.y} textColor={colors.muted} />
    </g>}
  </g>;
}
