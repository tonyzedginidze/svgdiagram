import React from "react";
import {
  englishLabels,
  Connector, Marker, Surface, TitleBlock, accentShade, descendantTree, flattenTree, foundingUnion, lifespanText, markerExtent, mixHex, readableInk, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

export function measure(family, measureText, options, limits, localize = englishLabels) {
  const entries = flattenTree(descendantTree(family, foundingUnion(family))).sort((a, b) => a.depth - b.depth);
  const people = new Map(family.people.map(person => [person.id, person]));
  const label = (id, maxWidth) => {
    const person = people.get(id);
    return wrapTitleBlock({ title: person.name, description: lifespanText(person, limits, localize) },
      { measureText, maxWidth, wordCap: 600, style: styleText(options) });
  };
  const groups = entries.filter(entry => entry.union).map(({ union }) => ({
    parents: union.parents.map(id => label(id, 96)), children: union.children.map(id => label(id, 160)),
  }));
  const parents = groups.flatMap(group => group.parents), children = groups.flatMap(group => group.children);
  const col = Math.max(88, ...parents.map(block => block.width + 20));
  const row = Math.max(46, ...children.map(block => block.height + 14));
  const left = Math.max(...children.map(block => block.width)) + 38;
  const head = Math.max(...parents.map(block => block.height)) + 26;
  let column = 0, line = 0;
  for (const group of groups) {
    group.x = left + column * col;
    group.y = head + line * row;
    column += group.parents.length;
    line += group.children.length;
  }
  return { groups, col, row, left, head, width: left + parents.length * col, height: head + children.length * row };
}

export function Body({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { groups, col, row, left, head, width, height } = layout;
  return <g>
    <Surface x={0} y={0} width={width} height={height} border={false} fill={colors.soft} lift={false} />
    {groups.map((group, i) => {
      const color = accentShade(colors.palette[i % colors.palette.length], theme);
      const headerFill = mixHex(color, colors.surface, 0.86);
      const dateInk = readableInk(colors.muted, colors.strong, headerFill);
      const span = group.parents.length * col, run = group.children.length * row;
      return <g key={i}>
        <path d={`M${group.x + 2} 2 h${span - 4} v${head - 6} h-${span - 4} Z`} fill={headerFill} />
        <path d={`M${group.x + 2} ${head - 4} h${span - 4}`} stroke={color} strokeWidth={3} />
        <path d={`M${group.x + 2} ${group.y + 2} h${span - 4} v${run - 4} h-${span - 4} Z`} fill={mixHex(color, colors.surface, 0.89)} />
        {group.parents.map((block, j) => {
          const x = group.x + (j + 0.5) * col;
          return <g key={j}>
            <path d={`M${x} ${head} V${height - 2}`} stroke={colors.rule} />
            <TitleBlock titleBlock={block} x={x} y={(head - block.height) / 2} anchor="middle" mutedColor={dateInk} />
          </g>;
        })}
        {group.children.map((block, j) => {
          const y = group.y + (j + 0.5) * row;
          return <g key={j}>
            <path d={`M8 ${y + row / 2 - 1} H${width - 2}`} stroke={colors.edge} />
            <TitleBlock titleBlock={block} x={left - 18} y={y - block.height / 2} anchor="end" />
            {group.parents.length === 2 && <Connector x1={group.x + col / 2 + markerExtent("md")} y1={y}
              x2={group.x + 1.5 * col - markerExtent("md")} y2={y} color={color} />}
            {group.parents.map((_, k) => <Marker key={k} x={group.x + (k + 0.5) * col} y={y} size="md" color={color} />)}
          </g>;
        })}
      </g>;
    })}
  </g>;
}
