import React from "react";
import { Surface, TextLines, TYPE_SCALE, mixHex, styleText, useTheme, wrapLines } from "svgdiagram-ai/kit";

export function measure({ nodes, edges }, measureText, options) {
  const label = (text, style) => wrapLines(text, { measureText, style, maxWidth: 142, wordCap: 520 });
  const titles = nodes.map(node => ({ ...node, block: label(node.label, styleText(options).title) }));
  const rows = titles.filter(node => edges.some(edge => edge.from === node.id));
  const columns = titles.filter(node => edges.some(edge => edge.to === node.id));
  const cells = edges.map(edge => ({ row: rows.findIndex(row => row.id === edge.from), col: columns.findIndex(col => col.id === edge.to), block: label(edge.label, TYPE_SCALE.bodyStrong) }));
  const left = Math.max(...rows.map(row => row.block.width)) + 32;
  const cw = Math.max(104, ...columns.map(col => col.block.width + 24), ...cells.map(cell => cell.block.width + 32));
  const rh = Math.max(58, ...[...rows, ...cells].map(row => row.block.height + 28));
  const head = Math.max(...columns.map(col => col.block.height)) + 30;
  return { rows, columns, cells, left, cw, rh, head, width: left + cw * columns.length, height: head + rh * rows.length };
}

export function Body({ layout }) {
  const { colors } = useTheme();
  const { rows, columns, cells, left, cw, rh, head, width, height } = layout;
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={colors.soft} border={false} />
    {columns.map(({ id, block }, i) => {
      const x = left + i * cw;
      return <g key={id}>
        <path d={`M${x + 2} 0 h${cw - 4} v${head - 10} l-8 8 H${x + 2} Z`} fill={colors.strong} />
        <path d={`M${x} ${head} V${height}`} stroke={colors.edge} />
        <TextLines textLines={block} x={x + cw / 2} y={(head - block.height) / 2 - 1} anchor="middle" textColor={colors.surface} />
      </g>;
    })}
    {rows.map(({ id, block }, i) => {
      const y = head + i * rh, color = colors.palette[i % colors.palette.length];
      return <g key={id}>
        <path d={`M0 ${y + 3} H${left - 14} l10 ${rh / 2 - 3} l-10 ${rh / 2 - 3} H0 Z`} fill={mixHex(color, colors.surface, 0.83)} />
        <path d={`M0 ${y + rh} H${width}`} stroke={colors.edge} />
        <TextLines textLines={block} x={12} y={y + (rh - block.height) / 2} />
      </g>;
    })}
    {cells.map(({ row, col, block }) => {
      const x = left + col * cw + 5, y = head + row * rh + 9, w = cw - 10, h = rh - 18;
      const color = colors.palette[row % colors.palette.length];
      return <g key={row + "-" + col}>
        <path d={`M${x} ${y + 5} h${w - 7} l7 -5 v${h - 5} l-7 5 H${x} Z`} fill={mixHex(color, colors.surface, 0.65)} />
        <path d={`M${x + w - 7} ${y + 5} l7 -5 v${h - 5} l-7 5 Z`} fill={color} />
        <TextLines textLines={block} x={x + (w - 7) / 2} y={y + (h - block.height) / 2 + 2} anchor="middle" />
      </g>;
    })}
  </g>;
}
