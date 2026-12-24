import React from "react";
import { englishLabels, TitleBlock, mixHex, styleText, useTheme, wrapTitleBlock } from "svgdiagram-ai/kit";

export function measure({ stages }, measureText, options, localize = englishLabels) {
  const roles = [localize("Before"), localize("Decision"), localize("After")];
  const blocks = stages.map((stage, i) => wrapTitleBlock({ eyebrow: roles[i], title: stage.label, description: stage.description },
    { measureText, style: styleText(options), maxWidth: 145, wordCap: 510 }));
  const widths = blocks.map(block => Math.max(153, block.width + 36));
  return { blocks, widths, width: widths.reduce((a, b) => a + b, 0), height: Math.max(...blocks.map(b => b.height)) + 98 };
}
export function Body({ layout }) {
  const { colors } = useTheme(), { blocks, widths, height } = layout;
  const tops = [20, 0, 29, 8];
  let x = 0;
  return <g>{blocks.map((block, i) => {
    const left = x, w = widths[i], right = x += w;
    const top = tops[i], next = tops[i + 1], face = height - 42;
    const fill = i === 1 ? colors.strong : mixHex(colors.palette[i % colors.palette.length], colors.surface, 0.8);
    const ink = i === 1 ? colors.surface : colors.strong;
    return <g key={i}>
      <path d={`M${left} ${top} L${right} ${next} v${face} L${left} ${top + face} Z`} fill={fill} />
      <path d={`M${left} ${top + face} L${right} ${next + face} v6 L${left} ${top + face + 6} Z`} fill={mixHex(fill, colors.strong, 0.25)} />
      <TitleBlock titleBlock={block} x={left + 18} y={(height - block.height) / 2 - 4} textColor={ink} mutedColor={ink} eyebrowColor={ink} />
    </g>;
  })}</g>;
}
