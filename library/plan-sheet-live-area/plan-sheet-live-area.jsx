import React from "react";
import { englishLabels, Connector, Surface, TitleBlock, amountFormatter, mixHex, readableInk, styleText, sumAmounts, useTheme, wrapTitleBlock } from "svgdiagram-ai/kit";

export function layoutSheetLiveArea({ width: w, height: h, bleed, inset, unit }, measureText, options, localize = englishLabels) {
  const amount = amountFormatter([w, h, bleed, inset], undefined, localize.language);
  const expanded = (value) => sumAmounts([value, bleed, bleed]);
  const insetBy = (value) => sumAmounts([value, -inset, -inset]);
  const sizes = [
    { label: localize("Artwork extent"), w: expanded(w), h: expanded(h), note: localize("{0} {1} bleed", [amount(bleed), unit]) },
    { label: localize("Final trim"), w, h, note: localize("Cut size") },
    { label: localize("Text-safe area"), w: insetBy(w), h: insetBy(h), note: localize("{0} {1} inset", [amount(inset), unit]) },
  ];
  const scale = Math.min(268 / sizes[0].w, 220 / sizes[0].h);
  for (const s of sizes) s.block = wrapTitleBlock({ title: s.label, description: `${amount(s.w)} × ${amount(s.h)} ${unit} · ${s.note}` },
    { measureText, style: styleText(options), maxWidth: 174, wordCap: 510 });
  const row = Math.max(...sizes.map(s => s.block.height)) + 18;
  return { sizes, scale, row, width: 320 + Math.max(...sizes.map(s => s.block.width)), height: Math.max(248, row * 3 + 14) };
}
export function SheetLiveAreaBody({ layout }) {
  const { colors } = useTheme(), { sizes, scale, row, width, height } = layout;
  const inks = [colors.palette[1 % colors.palette.length], colors.strong, colors.accent];
  const fills = [
    mixHex(inks[0], colors.surface, 0.58),
    colors.surface,
    mixHex(inks[2], colors.surface, 0.91),
  ];
  const edges = inks.map((ink, index) =>
    [colors.soft, ...fills.slice(0, index + 1)]
      .reduce((edge, fill) => readableInk(edge, colors.contrast, fill, 3), ink));
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={colors.soft} border={false} />
    {sizes.map(({ w, h, block }, i) => {
      const x = 148 - w * scale / 2, y = (height - h * scale) / 2, top = (height - 3 * row) / 2 + i * row;
      return <g key={i}>
        <rect x={x} y={y} width={w * scale} height={h * scale} fill={fills[i]} stroke={edges[i]} strokeDasharray={i === 2 ? "4 3" : undefined} />
        <Connector x1={299} x2={299} y1={top + 3} y2={top + block.height + 1} color={edges[i]} lineWidth={3} dash={i === 2 ? "dashed" : undefined} cap="butt" />
        <TitleBlock titleBlock={block} x={310} y={top} />
      </g>;
    })}
  </g>;
}
