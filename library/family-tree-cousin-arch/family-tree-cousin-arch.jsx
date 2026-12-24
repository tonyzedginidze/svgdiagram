import React from "react";
import {
  englishLabels,
  Marker, Surface, TitleBlock, descendantTree, foundingUnion, lifespanText, mixHex, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

export function measure(family, measureText, options, limits, localize = englishLabels) {
  const root = descendantTree(family, foundingUnion(family));
  const block = (person, eyebrow) => wrapTitleBlock({ eyebrow, title: person.name, description: lifespanText(person, limits, localize) },
    { maxWidth: 166, wordCap: 600, measureText, style: styleText(options) });
  const crown = root.people.map(person => block(person));
  const sides = root.children.map(child => ({
    parent: block(child.people[0], localize("Parent")), cousin: block(child.children[0].people[0], localize("Cousin")),
  }));
  const margin = Math.max(110, ...sides.map(side => side.parent.width + 28));
  const crownWidth = crown.reduce((width, item) => width + item.width + 24, 0);
  const radius = Math.max(160, crownWidth / 2 + 32, ...sides.map(side => side.cousin.width));
  const top = Math.max(...crown.map(item => item.height)) + 42;
  const rise = Math.max(124, ...sides.map(side => side.parent.height + 70));
  const width = 2 * (margin + radius);
  return { width, height: top + rise + 40 + Math.max(...sides.map(side => side.cousin.height)), top, rise, radius, crownWidth, crown, sides };
}

export function Body({ layout }) {
  const { colors } = useTheme();
  const { width, height, top, rise, radius, crownWidth, crown, sides } = layout;
  const cx = width / 2, base = top + rise;
  let crownX = cx - crownWidth / 2;
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={colors.soft} border={false} lift={false} />
    {sides.map(({ parent, cousin }, index) => {
      const sign = index ? 1 : -1, start = cx + sign * radius;
      const color = colors.palette[index % colors.palette.length];
      const midX = cx + sign * radius * Math.SQRT1_2, midY = base - rise * Math.SQRT1_2;
      const arc = (r, h) => `M ${cx + sign * r} ${base} A ${r} ${h} 0 0 ${index ? 0 : 1} ${cx} ${base - h}`;
      return <g key={index}>
        <path d={arc(radius, rise)} fill="none" stroke={mixHex(color, colors.surface, 0.64)} strokeWidth={15} />
        <path d={arc(radius, rise)} fill="none" stroke={color} strokeWidth={2} />
        <Marker x={midX} y={midY} size="sm" color={color} />
        <Marker x={start} y={base} kind="double" size="md" color={color} />
        <TitleBlock titleBlock={parent} x={start + sign * 14} y={midY - parent.height / 2} anchor={index ? "start" : "end"} />
        <TitleBlock titleBlock={cousin} x={start} y={base + 18} anchor="middle" />
      </g>;
    })}
    <path d={`M ${cx} ${top - 16} V ${top}`} stroke={colors.strong} strokeWidth={1.5} />
    <Marker x={cx} y={top} kind="solid" size="md" color={colors.strong} />
    {crown.map((block, index) => {
      const x = crownX + 12 + block.width / 2;
      crownX += block.width + 24;
      return <g key={index}>
        <TitleBlock titleBlock={block} x={x} y={top - 25 - block.height} anchor="middle" />
        <path d={`M ${x} ${top - 21} V ${top - 16} H ${cx}`} stroke={colors.muted} fill="none" />
      </g>;
    })}
  </g>;
}
