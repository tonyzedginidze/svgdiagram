import React from "react";
import { englishLabels, Connector, Marker, Surface, TitleBlock, accentShade, mixHex, styleText, useTheme, wrapTitleBlock } from "svgdiagram-ai/kit";

export function measure({ rows }, measureText, options, localize = englishLabels) {
  const block = (title, eyebrow) => wrapTitleBlock({ title, eyebrow }, { measureText, style: styleText(options), maxWidth: 108, wordCap: 500 });
  const pairs = rows.map(row => [block(row.label, localize("Setup")), block(row.description, localize("Payoff"))]);
  const cell = Math.max(96, ...pairs.flat().map(b => b.width + 18)), base = pairs.length * 31 + 32;
  return { pairs, cell, base, width: pairs.length * cell * 2, height: base + Math.max(...pairs.flat().map(b => b.height)) + 34 };
}
export function Body({ layout }) {
  const theme = useTheme(), { colors } = theme, { pairs, cell, base, width, height } = layout;
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={colors.soft} border={false} />
    <Connector x1={12} y1={base} x2={width-12} y2={base} lineWidth={1} color={colors.muted} head={{length:6,halfWidth:4}} headStyle="open" />
    {pairs.map((blocks, i) => {
      const x = (i + 0.5) * cell, end = width - x, r = (end - x) / 2, rise = (pairs.length - i) * 31 + 9;
      const curve = `M${x} ${base} A${r} ${rise} 0 0 1 ${end} ${base}`;
      const hue = colors.palette[i % colors.palette.length];
      return <g key={i}>
        <path d={curve} stroke={mixHex(hue, colors.surface, 0.68)} fill="none" strokeWidth={10} />
        <path d={curve} stroke={accentShade(hue, theme)} fill="none" strokeWidth={2} />
        {blocks.map((block, j) => <g key={j}>
          <Marker x={j ? end : x} y={base} size="sm" color={hue} kind={j ? "solid" : "hollow"} />
          <TitleBlock titleBlock={block} x={j ? end : x} y={base + 16} anchor="middle" />
        </g>)}
      </g>;
    })}
  </g>;
}
