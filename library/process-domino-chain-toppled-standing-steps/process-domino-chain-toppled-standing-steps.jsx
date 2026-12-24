import React from "react";
import {
  englishLabels,
  LegendItem, Surface, TextLines, TYPE_SCALE, evenCeil, measureLegendItem, mixHex, roundCoordinate, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A domino seen edge-on: its height and thickness, the screen offset its broad face recedes by, and the pitch of the row.
const DOMINO = Object.freeze({ height: 150, thickness: 20, depthX: 46, depthY: -27, pitch: 112, pip: 3.4, maxLean: (85 * Math.PI) / 180 });
const FLOOR = Object.freeze({ thickness: 6, apron: 26, labelTop: 14 });
const LABEL = Object.freeze({ maxWidth: DOMINO.pitch - 12, wordCap: 190, gap: 10 });
const KEY = Object.freeze({ top: 18, gap: 22, maxWidth: 200, noteWidth: 260 });
const PADDING = 24;

// Pip positions on one half of a face, as (across, up) fractions of that half.
const PIPS = Object.freeze({
  0: [], 1: [[0.5, 0.5]], 2: [[0.25, 0.78], [0.75, 0.22]], 3: [[0.25, 0.78], [0.5, 0.5], [0.75, 0.22]],
  4: [[0.25, 0.78], [0.75, 0.78], [0.25, 0.22], [0.75, 0.22]],
  5: [[0.25, 0.78], [0.75, 0.78], [0.5, 0.5], [0.25, 0.22], [0.75, 0.22]],
  6: [[0.25, 0.8], [0.25, 0.5], [0.25, 0.2], [0.75, 0.8], [0.75, 0.5], [0.75, 0.2]],
});

// The corner a leaning domino touches its neighbor with, and that neighbor's near face, both in floor coordinates
// (x right, y up); the lean is solved so the corner lies on the face.
function leanOnto(pivotX, next) {
  const origin = [next.pivotX - DOMINO.thickness * Math.cos(next.lean), DOMINO.thickness * Math.sin(next.lean)];
  const direction = [Math.sin(next.lean), Math.cos(next.lean)];
  const clearance = (lean) => {
    const corner = [pivotX + DOMINO.height * Math.sin(lean), DOMINO.height * Math.cos(lean)];
    return direction[0] * (corner[1] - origin[1]) - direction[1] * (corner[0] - origin[0]);
  };
  let low = 0, high = DOMINO.maxLean;
  if (clearance(high) > 0) return high;
  for (let round = 0; round < 40; round += 1) {
    const middle = (low + high) / 2;
    if (clearance(middle) > 0) low = middle; else high = middle;
  }
  return (low + high) / 2;
}

export function layoutDominoes({ doneLabel, pendingLabel, steps }, measureText, localize = englishLabels) {
  // Solved from the last domino back: an open step stands, the last of a fully fallen chain lies flat, and every
  // other done step leans on the one after it.
  const leans = [];
  for (let index = steps.length - 1; index >= 0; index -= 1) {
    const pivotX = index * DOMINO.pitch + DOMINO.thickness;
    const lean = !steps[index].checked ? 0 : index === steps.length - 1 ? Math.PI / 2 : leanOnto(pivotX, leans[index + 1]);
    leans[index] = { pivotX, lean };
  }

  const pieces = steps.map((step, index) => {
    const { pivotX, lean } = leans[index];
    // A point of the domino's edge-on face, from its position across the thickness and up the height.
    const at = (across, up) => {
      const x = across - DOMINO.thickness, cos = Math.cos(lean), sin = Math.sin(lean);
      return [pivotX + x * cos + up * sin, -(-x * sin + up * cos)];
    };
    const front = [at(0, 0), at(DOMINO.thickness, 0), at(DOMINO.thickness, DOMINO.height), at(0, DOMINO.height)];
    const center = [front.reduce((sum, point) => sum + point[0], 0) / 4, front.reduce((sum, point) => sum + point[1], 0) / 4];
    const sides = front.map((from, corner) => {
      const to = front[(corner + 1) % 4];
      const middle = [(from[0] + to[0]) / 2 - center[0], (from[1] + to[1]) / 2 - center[1]];
      const length = Math.hypot(...middle);
      const normal = [middle[0] / length, middle[1] / length];
      return {
        points: [from, to, [to[0] + DOMINO.depthX, to[1] + DOMINO.depthY], [from[0] + DOMINO.depthX, from[1] + DOMINO.depthY]],
        facing: normal[0] * DOMINO.depthX + normal[1] * DOMINO.depthY,
        upward: -normal[1],
        broad: corner === 1,
      };
    }).sort((a, b) => a.facing - b.facing);
    const number = index + 1, halves = [Math.min(number, 6), Math.max(0, number - 6)];
    const broadVisible = sides.find((side) => side.broad).facing > 0;
    const pips = !broadVisible ? [] : halves.flatMap((count, half) => PIPS[count].map(([across, up]) => {
      const [x, y] = at(DOMINO.thickness, (half === 0 ? DOMINO.height / 2 : 0) + up * DOMINO.height / 2);
      return [x + across * DOMINO.depthX, y + across * DOMINO.depthY];
    }));
    const [dividerX, dividerY] = at(DOMINO.thickness, DOMINO.height / 2);
    return {
      index, checked: step.checked, front, sides, pips,
      divider: broadVisible ? [[dividerX + 0.12 * DOMINO.depthX, dividerY + 0.12 * DOMINO.depthY], [dividerX + 0.88 * DOMINO.depthX, dividerY + 0.88 * DOMINO.depthY]] : null,
      baseX: index * DOMINO.pitch + DOMINO.thickness / 2,
      label: wrapLines(step.label, { style: TYPE_SCALE.title, maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText }),
    };
  });

  const points = pieces.flatMap((piece) => [...piece.front, ...piece.sides.flatMap((side) => side.points)]);
  const minX = Math.min(...points.map(([x]) => x), ...pieces.map((piece) => piece.baseX - piece.label.width / 2), -FLOOR.apron);
  const maxX = Math.max(...points.map(([x]) => x), ...pieces.map((piece) => piece.baseX + piece.label.width / 2));
  const minY = Math.min(...points.map(([, y]) => y));
  const originX = roundCoordinate(PADDING - minX), floorY = roundCoordinate(PADDING - minY);
  const labelsTop = floorY + FLOOR.thickness + FLOOR.labelTop;
  const labelHeight = Math.max(...pieces.map((piece) => piece.label.height));
  const staggerLabels = pieces.some((piece, index) => index > 0 && (piece.label.width + pieces[index - 1].label.width) / 2 + LABEL.gap > DOMINO.pitch);
  const labelsBottom = labelsTop + labelHeight + (staggerLabels ? labelHeight + LABEL.gap : 0);
  for (const piece of pieces) piece.labelY = labelsTop + (staggerLabels && piece.index % 2 ? labelHeight + LABEL.gap : 0);

  const legend = [
    { state: "done", item: measureLegendItem({ label: doneLabel }, { size: "sm", maxWidth: KEY.maxWidth, measureText }) },
    { state: "pending", item: measureLegendItem({ label: pendingLabel }, { size: "sm", maxWidth: KEY.maxWidth, measureText }) },
  ];
  const keyTop = labelsBottom + KEY.top;
  let cursor = PADDING;
  const legendItems = legend.map(({ state, item }) => {
    const x = cursor;
    cursor += item.width + KEY.gap;
    return { state, item, x, y: keyTop };
  });
  const note = wrapLines(localize("Pips count the step in the chain."), { style: TYPE_SCALE.small, maxWidth: KEY.noteWidth, measureText });
  const keyHeight = Math.max(note.height, ...legend.map(({ item }) => item.height));

  return {
    width: evenCeil(Math.max(originX + maxX + FLOOR.apron + DOMINO.depthX, cursor + note.width) + PADDING),
    height: evenCeil(keyTop + keyHeight + PADDING),
    originX, floorY, pieces, legendItems,
    floor: { x: originX + minX, width: maxX - minX + FLOOR.apron },
    note: { textLines: note, x: cursor, y: roundCoordinate(keyTop + (keyHeight - note.height) / 2) },
  };
}

const polygon = (points) => points.map(([x, y]) => `${roundCoordinate(x)},${roundCoordinate(y)}`).join(" ");

function Domino({ piece, tones }) {
  return <g>
    {piece.sides.map((side, index) => <polygon key={index} points={polygon(side.points)} fill={side.broad ? tones.broad : side.upward > 0 ? tones.top : tones.under} stroke={tones.outline} strokeWidth={1} strokeLinejoin="round" />)}
    <polygon points={polygon(piece.front)} fill={tones.front} stroke={tones.outline} strokeWidth={1} strokeLinejoin="round" />
    {piece.divider ? <line x1={roundCoordinate(piece.divider[0][0])} y1={roundCoordinate(piece.divider[0][1])} x2={roundCoordinate(piece.divider[1][0])} y2={roundCoordinate(piece.divider[1][1])} stroke={tones.pip} strokeOpacity={0.55} strokeWidth={1.5} strokeLinecap="round" /> : null}
    {piece.pips.map(([x, y], index) => <ellipse key={index} cx={roundCoordinate(x)} cy={roundCoordinate(y)} rx={DOMINO.pip} ry={DOMINO.pip * 0.82} fill={tones.pip} />)}
  </g>;
}

export function DominoBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const [light, dark] = theme.mode === "dark" ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const { originX, floorY, pieces, floor } = layout;
  const ivory = mixHex(colors.surface, colors.soft, 0.5);
  const tones = {
    done: { front: mixHex(accent, light, 0.12), broad: mixHex(accent, dark, 0.14), top: mixHex(accent, light, 0.42), under: mixHex(accent, dark, 0.3), outline: mixHex(accent, dark, 0.32), pip: light },
    pending: { front: ivory, broad: mixHex(ivory, colors.line, 0.3), top: colors.surface, under: mixHex(ivory, colors.line, 0.5), outline: colors.line, pip: mixHex(colors.muted, colors.strong, 0.3) },
  };

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <polygon points={polygon([[floor.x, floorY], [floor.x + floor.width, floorY], [floor.x + floor.width + DOMINO.depthX, floorY + DOMINO.depthY], [floor.x + DOMINO.depthX, floorY + DOMINO.depthY]])} fill={mixHex(colors.soft, colors.edge, 0.45)} />
    <rect x={roundCoordinate(floor.x)} y={floorY} width={roundCoordinate(floor.width)} height={FLOOR.thickness} fill={mixHex(colors.edge, colors.line, 0.6)} />
    <g transform={`translate(${originX} ${floorY})`}>
      {pieces.map((piece) => <Domino key={piece.index} piece={piece} tones={piece.checked ? tones.done : tones.pending} />)}
    </g>
    {pieces.map((piece) => <TextLines key={piece.index} textLines={piece.label} x={roundCoordinate(originX + piece.baseX)} y={piece.labelY} anchor="middle" textColor={colors.strong} />)}
    {layout.legendItems.map(({ state, item, x, y }) => <LegendItem key={state} legendItem={item} x={x} y={y} color={state === "done" ? accent : ivory} swatchBorder={state === "pending"} />)}
    <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} textColor={colors.muted} />
  </g>;
}
