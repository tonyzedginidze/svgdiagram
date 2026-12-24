import React from "react";
import { englishLabels, Pill, Surface, TextLines, TitleBlock, evenCeil, itemColors, measurePill, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock } from "svgdiagram-ai/kit";
export const OVERLAP_KEYS = Object.freeze(["ab", "bc", "ac"]);
export const MEMBERSHIP = Object.freeze({ a: [true, false, false], b: [false, true, false], c: [false, false, true], ab: [true, true, false], bc: [false, true, true], ac: [true, false, true], center: [true, true, true] });
const CENTERS = [[-0.51, -0.51 / Math.sqrt(3)], [0.51, -0.51 / Math.sqrt(3)], [0, 1.02 / Math.sqrt(3)]];
const ANCHORS = { a: [-0.9, -0.5], b: [0.9, -0.5], c: [0, 1.1], ab: [0, -0.75], bc: [0.75 * Math.sqrt(3) / 2, 0.375], ac: [-0.75 * Math.sqrt(3) / 2, 0.375], center: [0, 0] };
const GEOMETRY = Object.freeze({ minRadius: 128, edge: 1.5, opacity: 0.12, textWidth: 150, wordCap: 420 });
export function layoutThreeSetVenn({ sets, overlaps, center }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options), inset = treatment.gap / 2;
  const placed = {};
  sets.forEach((set, index) => {
    const block = wrapTitleBlock({ title: localize("Set {0} · {1}", ["ABC"[index], set.name]), description: set.description }, { maxWidth: GEOMETRY.textWidth * treatment.textScale, wordCap: GEOMETRY.wordCap, measureText, style });
    placed["abc"[index]] = { block, width: block.width, height: block.height };
  });
  OVERLAP_KEYS.forEach(key => { const block = wrapLines(overlaps[key], { style: style.title, maxWidth: GEOMETRY.textWidth * treatment.textScale, wordCap: GEOMETRY.wordCap, measureText }); placed[key] = { block, width: block.width, height: block.height }; });
  const pill = measurePill(center, { measureText }); placed.center = { pill, width: pill.width, height: pill.height };
  const radius = Math.ceil(Math.max(GEOMETRY.minRadius, ...Object.entries(placed).map(([key, box]) => {
    const [x, y] = ANCHORS[key];
    return Math.max(...CENTERS.map(([cx, cy], index) => {
      const dx = x - cx, dy = y - cy, halfWidth = box.width / 2, halfHeight = box.height / 2;
      if (MEMBERSHIP[key][index]) {
        const coefficient = 1 - dx * dx - dy * dy;
        return Math.max(...[-halfWidth, halfWidth].flatMap(u => [-halfHeight, halfHeight].map(v => {
          const linear = dx * u + dy * v + inset;
          const discriminant = linear * linear - coefficient * (inset * inset - u * u - v * v);
          return discriminant < 0 ? 0 : (linear + Math.sqrt(discriminant)) / coefficient;
        })));
      }
      const active = [[Math.abs(dx), halfWidth], [Math.abs(dy), halfHeight]].filter(([distance]) => distance > 0);
      const coefficient = active.reduce((sum, [distance]) => sum + distance * distance, -1);
      const linear = active.reduce((sum, [distance, half]) => sum + distance * half, inset);
      const constant = active.reduce((sum, [, half]) => sum + half * half, -inset * inset);
      const discriminant = linear * linear - coefficient * constant;
      return Math.max(...active.map(([distance, half]) => half / distance), discriminant < 0 ? 0 : (linear + Math.sqrt(discriminant)) / coefficient);
    }));
  })));
  const margin = treatment.padding;
  const offsetX = radius * 1.51 + margin, offsetY = radius * (1 + 0.51 / Math.sqrt(3)) + margin;
  const shift = ([x, y]) => [x * radius + offsetX, y * radius + offsetY];
  const note = measurePill(localize("Schematic areas"), { measureText });
  const circleBottom = radius * (2 + 1.53 / Math.sqrt(3)) + margin;
  return { width: evenCeil(radius * 3.02 + margin * 2), height: evenCeil(circleBottom + treatment.gap + note.height + margin), radius, centers: CENTERS.map(shift), placed: Object.fromEntries(Object.entries(placed).map(([key, box]) => [key, { ...box, anchor: shift(ANCHORS[key]) }])), inset, margin, note, noteY: circleBottom + treatment.gap };
}
export function ThreeSetVennBody({ layout, options }) {
  const theme = useTheme(), colors = itemColors(3, { ...options, palette: options.palette || theme.colors.palette });
  // Every set fills in the one accent, so overlaps deepen a single hue instead of mixing set colors into gray; each set
  // keeps its own color on its outline.
  const fill = options.accent || theme.colors.accent;
  const { width, height, radius, centers, placed, note, noteY, margin } = layout;
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={theme.colors.soft} border={false} finish="flat" />
    {centers.map(([cx, cy], index) => <g key={index} opacity={GEOMETRY.opacity}><Surface x={cx - radius} y={cy - radius} width={radius * 2} height={radius * 2} radius="full" fill={fill} border={false} finish="flat" /></g>)}
    {centers.map(([cx, cy], index) => <circle key={index} cx={cx} cy={cy} r={radius} fill="none" stroke={colors[index]} strokeWidth={GEOMETRY.edge} />)}
    {["a", "b", "c"].map(key => { const { block, anchor: [x, y] } = placed[key]; return <TitleBlock key={key} titleBlock={block} x={x} y={y - block.height / 2} anchor="middle" />; })}
    {OVERLAP_KEYS.map(key => { const { block, anchor: [x, y] } = placed[key]; return <TextLines key={key} textLines={block} x={x} y={y - block.height / 2} anchor="middle" />; })}
    <Pill pill={placed.center.pill} x={placed.center.anchor[0] - placed.center.width / 2} y={placed.center.anchor[1] - placed.center.height / 2} />
    <Pill pill={note} x={margin} y={noteY} />
  </g>;
}
