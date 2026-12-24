import React from "react";
import { englishLabels, Surface, TextLines, TitleBlock, TYPE_SCALE, accentShade, measureLines, mixHex, pointOnCircle, readableInk, sectorPath, seriesColors, styleText, useTheme, wrapTitleBlock } from "svgdiagram-ai/kit";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function measure({ tasks }, measureText, options, localize = englishLabels) {
  const months = MONTHS.map(m => measureLines([localize(m)], { measureText, style: TYPE_SCALE.smallStrong }));
  const entries = tasks.map(t => ({ ...t, block: wrapTitleBlock({ title: t.label, description: t.start === t.end ? localize(MONTHS[t.start - 1]) : `${localize(MONTHS[t.start - 1])}–${localize(MONTHS[t.end - 1])}` },
    { measureText, style: styleText(options), maxWidth: 148, wordCap: 450 }) }));
  const radius = 36 + entries.length * 13, center = radius + 30;
  const row = Math.max(...entries.map(e => e.block.height)) + 15;
  const order = measureLines([localize("Rings · outer to inner")], { measureText, style: TYPE_SCALE.smallStrong });
  const keyHeight = order.height + 10 + row * entries.length;
  return { months, entries, order, keyHeight, row, radius, center,
    width: center * 2 + Math.max(order.width, ...entries.map(e => e.block.width)) + 53,
    height: Math.max(center * 2, keyHeight + 16) };
}
export function Body({ layout }) {
  const theme = useTheme();
  const { colors } = theme, { width, height, months, entries, order, keyHeight, center, radius, row } = layout;
  const circle = { cx: center, cy: height / 2 };
  const accents = seriesColors(entries.length, { palette: colors.palette, theme });
  const keyX = center * 2 + 12, keyY = (height - keyHeight) / 2;
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={colors.soft} border={false} />
    <TextLines textLines={order} x={keyX} y={keyY} />
    {entries.map(({ start, end, block }, i) => {
      const outer = radius - i * 13, inner = outer - 10, hue = accents[i], y = keyY + order.height + 10 + (i + 0.5) * row;
      const ink = [colors.edge, colors.soft].reduce(
        (visible, backdrop) => readableInk(visible, colors.contrast, backdrop, 3.3),
        mixHex(accentShade(hue, theme), colors.surface, 0.12),
      );
      return <g key={i}>
        <circle {...circle} r={(inner + outer) / 2} fill="none" stroke={colors.edge} strokeWidth={10} />
        <path d={sectorPath({ ...circle, inner, outer, start: (start - 1) * 30, end: end * 30 })} fill={ink} />
        <path d={`M${keyX} ${y - 8} v16`} stroke={ink} strokeWidth={6} />
        <TitleBlock titleBlock={block} x={keyX + 12} y={y - block.height / 2} />
      </g>;
    })}
    {months.map((block, i) => {
      const point = pointOnCircle({ ...circle, radius: radius + 15, angle: i * 30 + 15 });
      const a = pointOnCircle({ ...circle, radius: 36, angle: i * 30 });
      const b = pointOnCircle({ ...circle, radius: radius + 2, angle: i * 30 });
      return <g key={i}><path d={`M${a} L${b}`} stroke={colors.surface} strokeWidth={1.2} />
        <TextLines textLines={block} x={point[0]} y={point[1] - block.height / 2} anchor="middle" /></g>;
    })}
  </g>;
}
