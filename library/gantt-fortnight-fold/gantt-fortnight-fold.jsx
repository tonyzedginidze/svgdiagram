import React from "react";
import { englishLabels, Surface, TextLines, TYPE_SCALE, measureLines, mixHex, readableInk, styleText, textOn, useTheme, wrapLines } from "svgdiagram-ai/kit";

export function measure({ tasks }, measureText, options, localize = englishLabels) {
  const entries = tasks.map(t => ({ ...t, block: wrapLines(t.label, { measureText, style: styleText(options).title, maxWidth: 150, wordCap: 500 }) }));
  const days = Array.from({ length: 14 }, (_, i) => measureLines([String(i + 1)], { measureText, style: TYPE_SCALE.smallStrong }));
  const weeks = [1, 2].map(n => measureLines([localize("Week {0}", [n])], { measureText, style: TYPE_SCALE.bodyStrong }));
  const left = Math.max(...entries.map(e => e.block.width), ...weeks.map(w => w.width)) + 28;
  const row = Math.max(...entries.map(e => e.block.height)) + 14, panel = 34 + row * entries.length + 8;
  return { entries, days, weeks, left, row, panel, width: left + 7 * 46 + 12, height: panel * 2 + 13 };
}
export function Body({ layout }) {
  const { colors } = useTheme(), { entries, days, weeks, left, row, panel, width } = layout;
  const barPaint = colors.palette.map(hue => ({
    fill: readableInk(mixHex(hue, colors.surface, 0.46), colors.contrast, colors.soft, 3.3),
    edge: readableInk(hue, colors.contrast, colors.soft, 3.7),
  }));
  return <g>{weeks.map((heading, week) => <g key={week} transform={`translate(0 ${week * (panel + 13)})`}>
    <Surface x={0} y={0} width={width} height={panel} fill={colors.soft} border={false} />
    <path d={`M0 0 H${width} l-9 31 H0 Z`} fill={colors.strong} />
    <TextLines textLines={heading} x={12} y={(31 - heading.height) / 2} textColor={colors.surface} />
    {days.slice(week * 7, week * 7 + 7).map((block, i) => <g key={i}>
      <TextLines textLines={block} x={left + (i + 0.5) * 46} y={(31 - block.height) / 2} anchor="middle" textColor={colors.surface} />
      <path d={`M${left + i * 46} 34 V${panel - 4}`} stroke={colors.edge} />
    </g>)}
    {entries.map(({ block, start, end }, i) => {
      const first = Math.max(start, week * 7 + 1), last = Math.min(end, week * 7 + 7), y = 34 + row * (i + 0.5);
      const { fill, edge } = barPaint[i % barPaint.length];
      const x = left + (first - week * 7 - 1) * 46, w = (last - first + 1) * 46;
      return <g key={i}><TextLines textLines={block} x={12} y={y - block.height / 2} />
        {last >= first && <g><rect x={x} y={y - 7} width={w} height={14} fill={fill} />
          <path d={`M${x} ${y + 7} h${w}`} stroke={edge} strokeWidth={2} />
          {end > last && <path d={`M${x + w - 9} ${y - 4} l5 4 -5 4`} fill="none" stroke={textOn(fill)} />}
          {start < first && <path d={`M${x + 4} ${y - 4} l5 4 -5 4`} fill="none" stroke={textOn(fill)} />}</g>}
      </g>;
    })}
  </g>)}</g>;
}
