import React from "react";
import {
  englishLabels,
  TitleBlock, descendantTree, flattenTree, foundingUnion, lifespanText, mixHex, prismFaceFills, styleText, textOn, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

export function measure(family, measureText, options, limits, localize = englishLabels) {
  const root = descendantTree(family, foundingUnion(family));
  const entries = flattenTree(root);
  const depth = 12;
  const gap = depth + 4;
  for (const entry of entries) {
    entry.blocks = entry.people.map(person => wrapTitleBlock({ title: person.name, description: lifespanText(person, limits, localize) },
      { maxWidth: 130, wordCap: 600, measureText, style: styleText(options) }));
    entry.minimum = entry.blocks.reduce((sum, block) => sum + block.width + 24, 0);
  }
  function size(entry) {
    const childWidth = entry.children.reduce((sum, child) => sum + size(child), 0) + gap * Math.max(0, entry.children.length - 1);
    entry.width = Math.max(entry.minimum, childWidth);
    return entry.width;
  }
  const width = size(root);
  const face = Math.max(...entries.flatMap(entry => entry.blocks.map(block => block.height))) + 24;
  const pitch = face + 22;
  function place(entry, x, span, branch) {
    Object.assign(entry, { x, width: span, y: 12 + pitch * entry.depth, branch });
    const childWidth = entry.children.reduce((sum, child) => sum + child.width, 0);
    let at = x;
    entry.children.forEach((child, i) => {
      const w = (span - gap * (entry.children.length - 1)) * child.width / childWidth;
      place(child, at, w, entry.depth ? branch : i);
      at += w + gap;
    });
  }
  place(root, 0, width, 0);
  return { entries, face, projection: depth, width: width + depth, height: Math.max(...entries.map(entry => entry.y)) + face };
}

export function Body({ layout }) {
  const theme = useTheme(), { colors } = theme;
  return <g>{layout.entries.map(({ people, blocks, width, x, y, depth, branch }) => {
    const hue = colors.palette[branch % colors.palette.length];
    const fill = depth ? mixHex(hue, colors.surface, depth === 1 ? 0.55 : 0.82) : colors.strong;
    const paint = prismFaceFills(fill, theme), ink = textOn(fill);
    const right = x + width, bottom = y + layout.face;
    let offset = x + (width - blocks.reduce((sum, block) => sum + block.width + 24, 0)) / 2;
    return <g key={people[0].id}>
      <path d={`M${x} ${y} l${layout.projection} -${layout.projection} H${right + layout.projection} l-${layout.projection} ${layout.projection} Z`} fill={paint.top} />
      <path d={`M${right} ${y} l${layout.projection} -${layout.projection} V${bottom - layout.projection} l-${layout.projection} ${layout.projection} Z`} fill={paint.right} />
      <path d={`M${x} ${y} H${right} V${bottom} H${x} Z`} fill={fill} />
      {blocks.map((block, i) => {
        const center = offset + 12 + block.width / 2;
        const divider = offset;
        offset += block.width + 24;
        return <g key={i}>
          {i > 0 && <path d={`M${divider} ${y + 11} V${bottom - 11}`} stroke={ink} opacity={0.28} />}
          <TitleBlock titleBlock={block} x={center} y={y + (layout.face - block.height) / 2} anchor="middle" textColor={ink} mutedColor={ink} />
        </g>;
      })}
    </g>;
  })}</g>;
}
