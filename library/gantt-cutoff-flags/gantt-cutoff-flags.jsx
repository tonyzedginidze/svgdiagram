import React from "react";
import { englishLabels, Connector, STATUS_TONES, Surface, TextLines, TitleBlock, TYPE_SCALE, accentShade, measureLines, mixHex, roundCoordinate, styleText, useTheme, wrapTitleBlock } from "svgdiagram-ai/kit";

export function measure({ tasks }, measureText, options, localize = englishLabels) {
  const style = styleText(options);
  const entries = tasks.map(task => {
    const { label, start, end, target } = task;
    const interval = start === end ? localize("Day {0}", [start]) : localize("Days {0}–{1}", [start, end]);
    const difference = end - target;
    const days = Math.abs(difference);
    const status = difference === 0 ? localize("on time") : localize(days === 1 ? difference > 0 ? "{0} day late" : "{0} day early" : difference > 0 ? "{0} days late" : "{0} days early", [days]);
    const block = wrapTitleBlock({ title: label, description: localize("{0} · due {1} · {2}", [interval, target, status]) },
      { measureText, style, maxWidth: 156, wordCap: 500 });
    return { ...task, block };
  });
  const days = Math.max(...tasks.map(t => Math.max(t.end, t.target)));
  const ticks = Array.from({ length: days }, (_, i) => measureLines([String(i + 1)], { measureText, style: TYPE_SCALE.smallStrong }));
  const heading = measureLines([localize("Project day")], { measureText, style: TYPE_SCALE.smallStrong });
  const left = Math.max(heading.width, ...entries.map(t => t.block.width)) + 28, row = Math.max(57, ...entries.map(t => t.block.height + 18));
  const cell = Math.max(30, roundCoordinate(280 / days));
  return { entries, ticks, heading, left, row, cell, width: left + cell * days + 18, height: 33 + row * entries.length };
}
export function Body({ layout }) {
  const theme = useTheme();
  const { colors } = theme, { entries, ticks, heading, left, row, cell, width, height } = layout;
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={colors.soft} border={false} />
    <TextLines textLines={heading} x={12} y={8} />
    {ticks.map((tick, i) => <g key={i}>
      <TextLines textLines={tick} x={left + (i + 0.5) * cell} y={8} anchor="middle" />
      <path d={`M${left + (i + 1) * cell} 30 V${height - 6}`} stroke={colors.edge} />
    </g>)}
    {entries.map(({ start, end, target, block }, i) => {
      const y = 33 + (i + 0.5) * row, x = left + (start - 1) * cell, finish = left + end * cell, flag = left + target * cell;
      const color = end > target ? STATUS_TONES.warning : colors.accent;
      return <g key={i}>
        <TitleBlock titleBlock={block} x={12} y={y - block.height / 2} />
        <rect x={x} y={y - 6} width={finish - x} height={15} fill={mixHex(color, colors.surface, 0.5)} />
        <Connector x1={x} y1={y + 9} x2={finish} y2={y + 9} color={accentShade(color, theme)} />
        {end !== target && <Connector route="orthogonal" points={[[finish, y + 12], [finish, y + 17], [flag, y + 17], [flag, y + 12]]} radius={0} lineWidth={1} />}
        <path d={`M${flag} ${y + 10} V${y - 20} l12 4 -12 5`} stroke={colors.strong} fill={colors.strong} strokeWidth={1.6} />
      </g>;
    })}
  </g>;
}
