import React from "react";
import { englishLabels, Connector, STATUS_TONES, Surface, TitleBlock, TextLines, TYPE_SCALE, measureLines, mixHex, readableInk, styleText, useTheme, wrapTitleBlock } from "svgdiagram-ai/kit";

export function measure({ rows, target }, measureText, options, localize = englishLabels) {
  const entries = rows.map(row => ({ ...row, block: wrapTitleBlock({ title: row.label, description: localize("{0}% charged", [localize.decimal(row.value)]) },
    { measureText, style: styleText(options), maxWidth: 144, wordCap: 520 }) }));
  const legend = measureLines([localize("Reserve · {0}%", [localize.decimal(target)])], { measureText, style: TYPE_SCALE.smallStrong });
  const col = Math.max(116, ...entries.map(e => e.block.width + 24));
  return { entries, target, legend, col, width: Math.max(col * entries.length, legend.width + 56), height: 247 + Math.max(...entries.map(e => e.block.height)) };
}
export function Body({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { entries, target, legend, col, width, height } = layout;
  const backdrop = theme.mode === "dark" ? colors.surface : colors.soft;
  const fillPaint = (hue) => [[0.47, 3.3], [0.25, 3.8]].map(([tint, minimum]) =>
    readableInk(mixHex(hue, colors.surface, tint), colors.contrast, backdrop, minimum));
  const charge = fillPaint(colors.accent);
  const lowCharge = fillPaint(STATUS_TONES.warning);
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={colors.soft} border={false} />
    {entries.map(({ value, block }, i) => {
      const x = col * (i + 0.5), top = 34, bottom = 180, fill = (bottom - top) * value / 100;
      const [mainInk, edgeInk] = value < target ? lowCharge : charge;
      const reserve = bottom - (bottom - top) * target / 100;
      return <g key={i}>
        <path d={`M${x - 14} 24 v-9 h28 v9`} fill={colors.muted} />
        <rect x={x - 35} y={24} width={70} height={166} rx={10} fill={colors.surface} stroke={colors.muted} strokeWidth={2} />
        <rect x={x - 27} y={top} width={54} height={bottom - top} fill={colors.soft} />
        {fill > 0 && <g>
          <rect x={x - 27} y={bottom - fill} width={54} height={fill} fill={mainInk} />
          <rect x={x + 19} y={bottom - fill} width={8} height={fill} fill={edgeInk} />
        </g>}
        {[0.25, 0.5, 0.75].map(t => <path key={t} d={`M${x - 27} ${bottom - t * (bottom - top)} h54`} stroke={colors.surface} strokeWidth={2} />)}
        <Connector x1={x-40} x2={x+40} y1={reserve} y2={reserve} color={colors.strong} dash="dashed" lineWidth={1.6} />
        <TitleBlock titleBlock={block} x={x} y={201} anchor="middle" />
      </g>;
    })}
    <Connector x1={16} x2={40} y1={height-18} y2={height-18} color={colors.strong} dash="dashed" lineWidth={1.6} />
    <TextLines textLines={legend} x={48} y={height - 18 - legend.height / 2} />
  </g>;
}
