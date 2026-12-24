import React from "react";
import {
  englishLabels,
  Connector, Surface, TextLines, TYPE_SCALE, evenCeil, mixHex, roundCoordinate, scopedId, textOn, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// The shared strength scale: pixels per unit of strength and its highest score.
const SCALE = Object.freeze({ unit: 50, max: 5 });
// A solid arrow: half-heights of its shaft at the tail and at the head, the head's half-height and length, the
// thickness extruded below it, and the inset of its score from the tail.
const ARROW = Object.freeze({ tail: 9, shoulder: 14, head: 25, headLength: 26, depth: 9, scoreInset: 13 });
// Rows of one side, and the half-pitch offset that keeps the two sides from reading as pairs.
const ROW = Object.freeze({ pitch: 74, stagger: 37, inset: 20 });
// The central wall the forces press on: its face width, the visible side strip, and its plinth.
const WALL = Object.freeze({ width: 22, side: 8, overhang: 10, plinth: 10, plinthReach: 26 });
const CENTER = Object.freeze({ maxWidth: 220, paddingX: 18, paddingY: 12, gap: 0 });
const HEADING = Object.freeze({ maxWidth: 200, top: 16, bottom: 14, inset: 18 });
const LABEL = Object.freeze({ maxWidth: 170, wordCap: 220, gap: 14 });
const AXIS = Object.freeze({ top: 10, tick: 5, noteTop: 12, noteWidth: 420 });
const PADDING = 24;

function layoutSide(forces, measureText) {
  return forces.map((force) => ({
    strength: force.strength,
    length: force.strength * SCALE.unit,
    label: wrapLines(force.label, { style: TYPE_SCALE.title, maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText }),
    score: wrapLines(String(force.strength), { style: TYPE_SCALE.smallStrong, maxWidth: 40, measureText }),
  }));
}

export function layoutForceField({ center, drivingLabel, restrainingLabel, driving, restraining }, measureText, localize = englishLabels) {
  const sides = { driving: layoutSide(driving, measureText), restraining: layoutSide(restraining, measureText) };
  const reach = (rows) => Math.max(SCALE.max * SCALE.unit, ...rows.map((row) => row.length + LABEL.gap + row.label.width));
  const heading = (label) => {
    const eyebrow = wrapEyebrow(label, { maxWidth: HEADING.maxWidth, wordCap: HEADING.maxWidth, measureText });
    return { eyebrow, width: eyebrow.width, height: eyebrow.height };
  };
  const headings = { driving: heading(drivingLabel), restraining: heading(restrainingLabel) };
  const centerText = wrapLines(center, { style: TYPE_SCALE.title, maxWidth: CENTER.maxWidth, wordCap: CENTER.maxWidth + 60, measureText });
  const card = { width: evenCeil(centerText.width + 2 * CENTER.paddingX), height: evenCeil(centerText.height + 2 * CENTER.paddingY) };

  const half = (side) => Math.max(reach(sides[side]), headings[side].width + HEADING.inset, card.width / 2 - WALL.width / 2);
  const wallX = roundCoordinate(PADDING + half("driving"));
  const wallRight = wallX + WALL.width;
  const cardBox = { x: roundCoordinate(wallX + WALL.width / 2 - card.width / 2), y: PADDING, ...card };
  const headingY = cardBox.y + card.height + HEADING.top;
  const headingHeight = Math.max(headings.driving.height, headings.restraining.height);
  const rowsTop = headingY + headingHeight + HEADING.bottom;
  const centerOf = (index, offset) => rowsTop + ROW.inset + offset + ARROW.head + index * ROW.pitch;
  const place = (rows, offset, direction, tipX) => rows.map((row, index) => {
    const y = centerOf(index, offset);
    const tailX = tipX - direction * row.length;
    return { ...row, y, tipX, tailX, direction, labelX: tailX - direction * LABEL.gap, labelY: roundCoordinate(y - row.label.height / 2) };
  });
  // The longer side starts first, so the staggered rows interleave inside its span.
  const drivingFirst = driving.length >= restraining.length;
  const arrows = {
    driving: place(sides.driving, drivingFirst ? 0 : ROW.stagger, 1, wallX),
    restraining: place(sides.restraining, drivingFirst ? ROW.stagger : 0, -1, wallRight),
  };
  const lastY = Math.max(...[...arrows.driving, ...arrows.restraining].map((arrow) => arrow.y));
  const rowsBottom = lastY + ARROW.head + ARROW.depth + ROW.inset;
  const ticks = Array.from({ length: SCALE.max }, (_, index) => index + 1).flatMap((score) => [
    { score, x: wallX - score * SCALE.unit, label: wrapLines(String(score), { style: TYPE_SCALE.small, maxWidth: 40, measureText }) },
    { score, x: wallRight + score * SCALE.unit, label: wrapLines(String(score), { style: TYPE_SCALE.small, maxWidth: 40, measureText }) },
  ]);
  const tickLabelY = rowsBottom + WALL.plinth + AXIS.top;
  const note = wrapLines(localize("Arrow length is the strength of a force, from 1 (weak) to {0} (strong). Rows are staggered: no force is paired with another.", [SCALE.max]), { style: TYPE_SCALE.small, maxWidth: AXIS.noteWidth, measureText });
  const noteY = tickLabelY + TYPE_SCALE.small.lineSpacing + AXIS.noteTop;

  return {
    width: evenCeil(wallRight + half("restraining") + PADDING),
    height: evenCeil(noteY + note.height + PADDING),
    wall: { x: wallX, y: cardBox.y + card.height, width: WALL.width, bottom: rowsBottom },
    card: { ...cardBox, text: centerText },
    headings: [
      { ...headings.driving, x: wallX - HEADING.inset, y: headingY, anchor: "end" },
      { ...headings.restraining, x: wallRight + WALL.side + HEADING.inset, y: headingY, anchor: "start" },
    ],
    arrows, ticks, rowsTop, rowsBottom, tickLabelY,
    note: { textLines: note, x: roundCoordinate(wallX + WALL.width / 2), y: noteY },
  };
}

// The arrow's top face, tip first: a shaft widening from its tail to a shoulder, then the head.
function arrowPoints({ tipX, tailX, y, direction }) {
  const baseX = tipX - direction * ARROW.headLength;
  return [
    [tipX, y], [baseX, y + ARROW.head], [baseX, y + ARROW.shoulder], [tailX, y + ARROW.tail],
    [tailX, y - ARROW.tail], [baseX, y - ARROW.shoulder], [baseX, y - ARROW.head],
  ];
}

const polygon = (points) => points.map(([x, y]) => `${roundCoordinate(x)},${roundCoordinate(y)}`).join(" ");

function SolidArrow({ arrow, fills, gradient }) {
  const top = arrowPoints(arrow);
  const dropped = top.map(([x, y]) => [x, y + ARROW.depth]);
  // The extrusion's silhouette: the dropped face joined to the top by a wall under every edge.
  const walls = top.map((point, index) => [point, top[(index + 1) % top.length]]);
  const textX = arrow.tailX + arrow.direction * ARROW.scoreInset;
  return <g>
    <polygon points={polygon(dropped)} fill={fills.wall} />
    {walls.map(([from, to], index) => <polygon key={index} points={polygon([from, to, [to[0], to[1] + ARROW.depth], [from[0], from[1] + ARROW.depth]])} fill={fills.wall} />)}
    <polygon points={polygon(top)} fill={`url(#${gradient})`} />
    <polygon points={polygon([top[4], top[5], [top[5][0], top[5][1] + 2], [top[4][0], top[4][1] + 2]])} fill={fills.glint} opacity={0.45} />
    <TextLines textLines={arrow.score} x={roundCoordinate(textX)} y={roundCoordinate(arrow.y - arrow.score.height / 2)} anchor="middle" textColor={fills.ink} />
  </g>;
}

function sideFills(base, light, dark) {
  return { from: mixHex(base, light, 0.22), to: base, wall: mixHex(base, dark, 0.32), glint: light, ink: textOn(base) };
}

export function ForceFieldBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const [light, dark] = theme.mode === "dark" ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const { wall, card, arrows, ticks, rowsTop, rowsBottom } = layout;
  const tones = { driving: sideFills(accent, light, dark), restraining: sideFills(mixHex(colors.muted, colors.strong, 0.25), light, dark) };
  const gradients = Object.fromEntries(Object.entries(tones).map(([side, fills]) => [side, scopedId("force-arrow", [fills.from, fills.to])]));
  const wallFace = mixHex(colors.line, colors.muted, 0.35);
  const wallSide = mixHex(wallFace, dark, 0.25);
  const wallTop = mixHex(wallFace, light, 0.45);
  const plinthX = wall.x - WALL.plinthReach, plinthWidth = wall.width + WALL.side + 2 * WALL.plinthReach;

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <defs>
      {Object.entries(tones).map(([side, fills]) => <linearGradient key={side} id={gradients[side]} x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} stopColor={fills.from} /><stop offset={1} stopColor={fills.to} />
      </linearGradient>)}
    </defs>

    {ticks.map((tick) => <Connector key={tick.x} x1={tick.x} y1={rowsTop} x2={tick.x} y2={rowsBottom + AXIS.tick} color={colors.edge} lineWidth={1} dash="dotted" />)}
    {ticks.map((tick) => <TextLines key={tick.x} textLines={tick.label} x={tick.x} y={layout.tickLabelY} anchor="middle" textColor={colors.muted} />)}

    <rect x={plinthX} y={rowsBottom} width={plinthWidth} height={WALL.plinth} rx={3} fill={mixHex(colors.edge, colors.line, 0.4)} />
    <rect x={plinthX} y={rowsBottom} width={plinthWidth} height={1.5} fill={light} opacity={0.6} />

    {arrows.restraining.map((arrow) => <SolidArrow key={arrow.y} arrow={arrow} fills={tones.restraining} gradient={gradients.restraining} />)}
    <rect x={wall.x + wall.width} y={wall.y + 4} width={WALL.side} height={wall.bottom - wall.y - 4} fill={wallSide} />
    <rect x={wall.x} y={wall.y} width={wall.width} height={wall.bottom - wall.y} fill={wallFace} />
    <rect x={wall.x} y={wall.y} width={2} height={wall.bottom - wall.y} fill={wallTop} opacity={0.7} />
    {arrows.driving.map((arrow) => <SolidArrow key={arrow.y} arrow={arrow} fills={tones.driving} gradient={gradients.driving} />)}

    {[...arrows.driving, ...arrows.restraining].map((arrow) => <TextLines key={arrow.y} textLines={arrow.label} x={arrow.labelX} y={arrow.labelY} anchor={arrow.direction > 0 ? "end" : "start"} textColor={colors.strong} />)}

    <Surface x={card.x} y={card.y} width={card.width} height={card.height} />
    <TextLines textLines={card.text} x={roundCoordinate(card.x + card.width / 2)} y={card.y + CENTER.paddingY} anchor="middle" textColor={colors.strong} />
    {layout.headings.map((block) => <g key={block.anchor}>
      <TextLines textLines={block.eyebrow} x={block.x} y={block.y} anchor={block.anchor} textColor={colors.strong} />
    </g>)}
    <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} anchor="middle" textColor={colors.muted} />
  </g>;
}
