import React from "react";
import { englishLabels, Connector, Surface, TitleBlock, amountFormatter, mixHex, pointOnCircle, styleText, useTheme, wrapTitleBlock } from "svgdiagram-ai/kit";

export function layoutFastenerCircle({ radius, pitchRadius, holeRadius, count, rotation, unit }, measureText, options, localize = englishLabels) {
  const amount = amountFormatter([radius, pitchRadius, holeRadius], undefined, localize.language);
  const exactSpacing = 360 / count;
  const shownSpacing = Number(exactSpacing.toFixed(2));
  const spacing = (shownSpacing === exactSpacing ? "" : localize("about ")) + amount(shownSpacing) + "°";
  const labels = [
    { title: localize("Plate diameter"), description: `${amount(2 * radius)} ${unit}` },
    { title: localize("Pitch circle"), description: localize("{0} {1} diameter", [amount(2 * pitchRadius), unit]) },
    { title: localize("{0} mounting holes", [count]), description: localize("{0} {1} diameter · {2} apart", [amount(2 * holeRadius), unit, spacing]) },
    { title: localize("Starting angle"), description: localize("{0}° clockwise from top", [amount(rotation)]) },
  ];
  const blocks = labels.map(label => wrapTitleBlock(label, { measureText, style: styleText(options), maxWidth: 170, wordCap: 500 }));
  const row = Math.max(...blocks.map(b => b.height)) + 14;
  const scale = 105 / radius;
  return { blocks, row, count, rotation, pitch: pitchRadius * scale, hole: holeRadius * scale, width: 276 + Math.max(...blocks.map(b => b.width)), height: Math.max(250, row * 4 + 16) };
}
export function FastenerCircleBody({ layout }) {
  const { colors } = useTheme(), { blocks, row, count, rotation, pitch, hole, width, height } = layout, cx = 127, cy = height / 2;
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={colors.soft} border={false} />
    <circle cx={cx} cy={cy + 3} r={105} fill={colors.muted} />
    <circle cx={cx} cy={cy} r={105} fill={mixHex(colors.accent, colors.surface, 0.85)} stroke={colors.muted} />
    <path d={`M${cx - 113} ${cy} h226 M${cx} ${cy - 113} v226`} stroke={colors.muted} strokeDasharray="9 3 2 3" fill="none" />
    <circle cx={cx} cy={cy} r={pitch} fill="none" stroke={colors.accent} strokeDasharray="4 3" />
    {Array.from({ length: count }, (_, i) => {
      const [x, y] = pointOnCircle({ cx, cy, radius: pitch, angle: rotation + 360 * i / count });
      const outline = Math.min(1.5, hole / 4);
      return <g key={i}>{i === 0 && <Connector x1={cx} x2={x} y1={cy} y2={y} color={colors.accent} />}
        <circle cx={x} cy={y} r={hole - outline / 2} fill={colors.soft} stroke={colors.strong} strokeWidth={outline} /></g>;
    })}
    {blocks.map((block, i) => <TitleBlock key={i} titleBlock={block} x={264} y={(height - 4 * row) / 2 + i * row} />)}
  </g>;
}
