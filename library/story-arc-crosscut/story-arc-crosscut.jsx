import React from "react";
import { Connector, Marker, Surface, TextLines, TitleBlock, markerExtent, measureLines, mixHex, styleText, useTheme, wrapTitleBlock } from "svgdiagram-ai/kit";

export function measure({ stages }, measureText, options) {
  const groups = [...new Set(stages.map(stage => stage.group))];
  const headings = groups.map(group => measureLines([group], { measureText, style: styleText(options).title }));
  const beats = stages.map(stage => ({ side: groups.indexOf(stage.group), block: wrapTitleBlock({ title: stage.label, description: stage.description },
    { measureText, style: styleText(options), maxWidth: 165, wordCap: 500 }) }));
  const panel = Math.max(...headings.map(h => h.width), ...beats.map(b => b.block.width)) + 36;
  const row = Math.max(...beats.map(b => b.block.height)) + 20;
  return { headings, beats, panel, row, width: 2 * panel + 96, height: 42 + beats.length * row };
}
export function Body({ layout }) {
  const { colors } = useTheme(), { panel, row, width, height, headings, beats } = layout;
  const nodes = beats.map((beat, i) => ({ ...beat, x: panel + (beat.side ? 84 : 12), y: 42 + (i + 0.5) * row }));
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={colors.soft} border={false} />
    {headings.map((heading, i) => <g key={i}>
      <path d={`M${i ? width - panel : 0} 0 h${panel} v34 h-${panel} Z`} fill={mixHex(colors.palette[i % colors.palette.length], colors.surface, 0.76)} />
      <TextLines textLines={heading} x={i ? width - panel + 12 : panel - 12} y={(34 - heading.height) / 2} anchor={i ? "start" : "end"} />
    </g>)}
    {nodes.slice(1).map(({ x, y }, i) => {
      const before = nodes[i];
      const extent = markerExtent("md");
      const ends = { x1: before.x, y1: before.y + extent, x2: x, y2: y - extent };
      return <g key={i}>
        <Connector {...ends} route="curve" orientation="vertical" color={colors.edge} lineWidth={12} />
        <Connector {...ends} route="curve" orientation="vertical" color={colors.muted} lineWidth={1.5} />
      </g>;
    })}
    {nodes.map(({ side, x, y, block }, i) => <g key={i}>
      <Marker x={x} y={y} size="md" color={colors.palette[side % colors.palette.length]} />
      <TitleBlock titleBlock={block} x={side ? x + 22 : x - 22} y={y - block.height / 2} anchor={side ? "start" : "end"} />
    </g>)}
  </g>;
}
