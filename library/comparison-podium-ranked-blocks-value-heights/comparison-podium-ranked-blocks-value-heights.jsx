import React from "react";
import {
  englishLabels,
  Surface, TextLines, TYPE_SCALE, amountFormatter, evenCeil, mixHex, rampColors, roundCoordinate, scopedId, textOn, useTheme, valuePosition, wrapLines,
} from "svgdiagram-ai/kit";

// A podium block: the height of first place, the lowest block that still holds a numeral, its least width, and how far
// it recedes up and to the right.
export const BLOCK = Object.freeze({ plot: 220, minHeight: 30, minWidth: 116, depthX: 28, depthY: -18, numeralTop: 14, inset: 12 });
const FLOOR = Object.freeze({ thickness: 6, apron: 24 });
const LABEL = Object.freeze({ gap: 10, lineGap: 1 });
const NOTE = Object.freeze({ top: 14, maxWidth: 420 });
const PADDING = 24;

// Where each rank stands, left to right: first place in the middle, later ranks alternating outward.
const STANDING = Object.freeze({ 3: [1, 0, 2], 4: [3, 1, 0, 2], 5: [3, 1, 0, 2, 4] });

// Each block's height from its value on one scale from the floor.
export function blockHeights(values) {
  const highest = Math.max(...values);
  return values.map((value) => valuePosition(value, 0, highest) * BLOCK.plot);
}

export function layoutPodium({ entries, prefix, suffix }, measureText, localize = englishLabels) {
  const values = entries.map((entry) => entry.value);
  const format = amountFormatter(values, { prefix, suffix }, localize.language);
  const heights = blockHeights(values);
  const names = entries.map((entry) => wrapLines(entry.name, { style: TYPE_SCALE.title, maxWidth: 150, wordCap: 190, measureText }));
  const amounts = entries.map((entry) => wrapLines(format(entry.value), { style: TYPE_SCALE.small, maxWidth: 150, wordCap: 190, measureText }));
  const blockWidth = evenCeil(Math.max(BLOCK.minWidth, ...names.map((name) => name.width + 2 * BLOCK.inset), ...amounts.map((amount) => amount.width + 2 * BLOCK.inset)));
  const labelHeight = (index) => names[index].height + LABEL.lineGap + amounts[index].height;

  const floorY = PADDING + Math.max(...entries.map((_, index) => labelHeight(index) + LABEL.gap - BLOCK.depthY + heights[index]));
  const left = PADDING + FLOOR.apron;
  const blocks = STANDING[entries.length].map((rankIndex, position) => {
    const x = left + position * blockWidth, height = roundCoordinate(heights[rankIndex]);
    const big = height >= 70;
    const place = values.indexOf(values[rankIndex]);
    const numeral = wrapLines(String(place + 1), { style: big ? TYPE_SCALE.display : TYPE_SCALE.title, maxWidth: 60, measureText });
    return {
      rank: rankIndex, place, position, x, height, top: floorY - height, numeral,
      numeralY: roundCoordinate(big ? floorY - height + BLOCK.numeralTop : floorY - height + (height - numeral.height) / 2),
      name: names[rankIndex], amount: amounts[rankIndex],
      labelX: roundCoordinate(x + blockWidth / 2 + BLOCK.depthX / 2),
      labelY: roundCoordinate(floorY - height + BLOCK.depthY - LABEL.gap - labelHeight(rankIndex)),
    };
  });
  const right = left + entries.length * blockWidth;
  const note = wrapLines(localize("Block heights share one scale from the floor."), { style: TYPE_SCALE.small, maxWidth: NOTE.maxWidth, measureText });
  const noteY = floorY + FLOOR.thickness + NOTE.top;

  return {
    width: evenCeil(right + BLOCK.depthX + FLOOR.apron + PADDING),
    height: evenCeil(noteY + note.height + PADDING),
    blockWidth, floorY, blocks, floor: { x: left - FLOOR.apron, width: right - left + 2 * FLOOR.apron },
    note: { textLines: note, x: left - FLOOR.apron, y: noteY },
  };
}

const polygon = (points) => points.map(([x, y]) => `${roundCoordinate(x)},${roundCoordinate(y)}`).join(" ");
const receded = ([x, y]) => [x + BLOCK.depthX, y + BLOCK.depthY];

export function PodiumBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const [light, dark] = theme.mode === "dark" ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const { blockWidth, floorY, blocks, floor } = layout;
  // First place takes the full accent; each later rank is a step paler.
  const fills = rampColors(accent, blocks.length, { faintest: 0.62, theme }).reverse();
  const gradientOf = (fill) => scopedId("podium-front", [fill, light]);

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <defs>
      {fills.map((fill) => <linearGradient key={fill} id={gradientOf(fill)} x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} stopColor={mixHex(fill, light, 0.14)} /><stop offset={1} stopColor={mixHex(fill, dark, 0.06)} />
      </linearGradient>)}
    </defs>
    <polygon points={polygon([[floor.x, floorY], [floor.x + floor.width, floorY], receded([floor.x + floor.width, floorY]), receded([floor.x, floorY])])} fill={mixHex(colors.soft, colors.edge, 0.4)} />
    <rect x={floor.x} y={floorY} width={floor.width} height={FLOOR.thickness} fill={mixHex(colors.edge, colors.line, 0.6)} />

    {blocks.map((block) => {
      const fill = fills[block.place], right = block.x + blockWidth;
      return <g key={block.rank}>
        <polygon points={polygon([[right, block.top], receded([right, block.top]), receded([right, floorY]), [right, floorY]])} fill={mixHex(fill, dark, 0.3)} />
        <polygon points={polygon([[block.x, block.top], [right, block.top], receded([right, block.top]), receded([block.x, block.top])])} fill={mixHex(fill, light, 0.42)} />
        <rect x={block.x} y={block.top} width={blockWidth} height={block.height} fill={`url(#${gradientOf(fill)})`} />
        <rect x={block.x} y={block.top} width={blockWidth} height={1.5} fill={light} opacity={0.55} />
        <rect x={block.x} y={block.top} width={1} height={block.height} fill={light} opacity={0.25} />
        <TextLines textLines={block.numeral} x={roundCoordinate(block.x + blockWidth / 2)} y={block.numeralY} anchor="middle" textColor={textOn(fill)} />
      </g>;
    })}
    {blocks.map((block) => <g key={block.rank}>
      <TextLines textLines={block.name} x={block.labelX} y={block.labelY} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={block.amount} x={block.labelX} y={block.labelY + block.name.height + LABEL.lineGap} anchor="middle" textColor={colors.muted} />
    </g>)}
    <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} textColor={colors.muted} />
  </g>;
}
