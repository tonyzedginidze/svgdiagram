import React from "react";
import { Connector, Surface, TextLines, TitleBlock, TYPE_SCALE, accentPaint, evenCeil, itemColors, measureLines, styleGeometry, styleText, useTheme, wrapTitleBlock } from "svgdiagram-ai/kit";
const TEXT_WIDTH = 380;
export function layoutNumberedList(points, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options);
  const measured = points.map((point, index) => {
    const texts = [[point.title, style.title], [point.description, style.description]].filter(([text]) => text !== undefined);
    const maxWidth = TEXT_WIDTH * treatment.textScale;
    const wordCap = Math.max(maxWidth, ...texts.flatMap(([text, type]) => text.split(/\s+/).map(word => Math.ceil(measureText(word, type)))));
    const block = wrapTitleBlock({ title: point.title, ...(point.description !== undefined ? { description: point.description } : {}) }, { style, maxWidth, wordCap, measureText });
    const ordinal = measureLines([String(index + 1).padStart(2, "0")], { style: TYPE_SCALE.display, measureText });
    return { block, ordinal, height: Math.max(block.height, ordinal.height) };
  });
  const numberWidth = evenCeil(Math.max(...measured.map(row => row.ordinal.width)));
  const textWidth = evenCeil(Math.max(240, ...measured.map(row => row.block.width)));
  const textX = treatment.padding + numberWidth + treatment.gap;
  const width = textX + textWidth + treatment.padding, rules = [];
  let cursor = treatment.padding;
  const rows = measured.map((row, index) => {
    if (index) { rules.push({ x1: treatment.padding, x2: width - treatment.padding, y1: cursor + treatment.gap, y2: cursor + treatment.gap }); cursor += treatment.gap * 2; }
    const y = cursor; cursor += row.height; return { ...row, y };
  });
  return { width, height: cursor + treatment.padding, numberWidth, textWidth, textX, treatment, rows, rules };
}
export function NumberedListBody({ layout, options }) {
  const theme = useTheme(), colors = itemColors(layout.rows.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette || theme.colors.palette });
  const backgroundTheme = { ...theme, colors: { ...theme.colors, surface: theme.colors.soft } };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.rules.map((rule, index) => <Connector key={index} {...rule} lineWidth={layout.treatment.lineWidth} dash={layout.treatment.dash} />)}
    {layout.rows.map((row, index) => <g key={index}>
      <TextLines textLines={row.ordinal} x={layout.treatment.padding} y={row.y} textColor={accentPaint(colors[index], "outline", backgroundTheme).text} />
      <TitleBlock titleBlock={row.block} x={layout.textX} y={row.y + (row.height - row.block.height) / 2} />
    </g>)}
  </g>;
}
