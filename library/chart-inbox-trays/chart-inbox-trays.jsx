import React from "react";
import { Surface, TitleBlock, evenCeil, mixHex, prismFaceFills, readableInk, seriesColors, styleText, useTheme, wrapTitleBlock } from "svgdiagram-ai/kit";

const SHEET_PITCH = 7;
const TRAY_WIDTH = 126;

export function layoutInboxTrays({ unit, rows }, measureText, options) {
  const entries = rows.map((row) => ({ ...row, block: wrapTitleBlock({ title: row.label, description: `${unit}: ${row.count}` },
    { measureText, style: styleText(options), maxWidth: 128, wordCap: 500 }) }));
  const pitch = evenCeil(Math.max(TRAY_WIDTH + 26, ...entries.map(({ block }) => block.width + 20)));
  const base = Math.max(...entries.map(({ count }) => count)) * SHEET_PITCH + 45;
  return { entries, pitch, base, width: pitch * entries.length, height: evenCeil(base + Math.max(...entries.map(({ block }) => block.height)) + 45) };
}
export function InboxTraysBody({ layout }) {
  const theme = useTheme(), { colors } = theme, { entries, pitch, base, width, height } = layout;
  const inks = seriesColors(entries.length, { palette: colors.palette, theme });
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={colors.soft} border={false} finish="flat" lift={false} />
    {entries.map(({ count, block }, i) => {
      const center = pitch * (i + 0.5);
      const x = center - TRAY_WIDTH / 2;
      const hue = inks[i];
      const paint = prismFaceFills(mixHex(hue, colors.surface, 0.56), theme);
      const paperEdge = readableInk(paint.left, colors.strong, colors.surface, 3.2);
      return <g key={i}>
        <path d={`M${x} ${base} l18 -24 h108 l-18 24 Z`} fill={paint.top} />
        <path d={`M${x} ${base} l18 -24 v-8 l-18 24 Z`} fill={paint.right} />
        {Array.from({ length: count }, (_, j) => {
          const y = base - 4 - j * SHEET_PITCH;
          return <g key={j}>
            <path d={`M${x + 6} ${y} l15 -20 h98 l-15 20 Z`} fill={colors.surface} stroke={paperEdge} />
            <path d={`M${x + 6} ${y} h98 l15 -20 v3 l-15 20 h-98 Z`} fill={paperEdge} />
          </g>;
        })}
        <path d={`M${x} ${base - 7} h25 l6 7 h45 l6 -7 h26 v20 H${x} Z`} fill={paint.left} />
        <path d={`M${x + 108} ${base - 7} l18 -24 v20 l-18 24 Z`} fill={paint.right} />
        <TitleBlock titleBlock={block} x={center} y={base + 25} anchor="middle" />
      </g>;
    })}
  </g>;
}
