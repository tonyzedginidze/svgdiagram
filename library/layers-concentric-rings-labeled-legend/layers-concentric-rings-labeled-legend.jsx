import React from "react";
import { LegendItem, Pill, Surface, TextLines, evenCeil, itemColors, measureLegendItem, measurePill, stackOffsets, styleGeometry, styleShapeFills, styleText, textOn, useTheme, wrapLines } from "svgdiagram-ai/kit";

const RINGS = Object.freeze({ coreWidth: 120, wordCap: 360, minCoreRadius: 46, edge: 1.5 });
const LEGEND = Object.freeze({ textWidth: 280 });

export function layoutRings(layers, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options);
  const core = wrapLines(layers[0].title, { style: style.title, maxWidth: RINGS.coreWidth * treatment.textScale, wordCap: RINGS.wordCap * treatment.textScale, measureText });
  const coreRadius = Math.ceil(Math.max(RINGS.minCoreRadius, Math.hypot(core.width / 2, core.height / 2) + treatment.padding));
  const pills = layers.slice(1).map(layer => measurePill(layer.title, { measureText }));
  const margin = treatment.gap / 2;
  let thickness = Math.ceil(Math.max(...pills.map(pill => pill.height)) + margin * 2);
  while (pills.some((pill, index) => Math.hypot(pill.width / 2, coreRadius + index * thickness + margin + pill.height) + margin > coreRadius + (index + 1) * thickness)) thickness++;
  const radius = coreRadius + pills.length * thickness;
  const items = layers.map(layer => measureLegendItem({ label: layer.title, description: layer.description }, { shape: "circle", maxWidth: LEGEND.textWidth * treatment.textScale, measureText, style }));
  const offsets = stackOffsets(items.map(item => item.height), treatment.gap);
  const legendWidth = Math.max(...items.map(item => item.width)) + treatment.padding * 2;
  const legendHeight = offsets.at(-1) + items.at(-1).height + treatment.padding * 2;
  const height = evenCeil(Math.max(radius * 2, legendHeight));
  const legendX = radius * 2 + treatment.gap * 2;
  return { width: evenCeil(legendX + legendWidth), height, cx: radius, cy: height / 2, core, coreRadius, pills, thickness, radius, margin, items, offsets, legendX, legendY: (height - legendHeight) / 2, legendWidth, legendHeight, treatment };
}

export function RingsBody({ layout, options }) {
  const theme = useTheme(), { cx, cy, core, coreRadius, pills, thickness, items, offsets, legendX, legendY, legendWidth, legendHeight, treatment, margin } = layout;
  const colors = itemColors(items.length, { ...options, palette: options.palette || theme.colors.palette });
  const fills = styleShapeFills(colors, theme, options);
  return <g>
    {items.map((_, index) => index).reverse().map(index => {
      const radius = coreRadius + index * thickness;
      return <Surface key={index} x={cx - radius} y={cy - radius} width={radius * 2} height={radius * 2} radius="full" fill={fills[index]} borderWidth={RINGS.edge} />;
    })}
    <TextLines textLines={core} x={cx} y={cy - core.height / 2} anchor="middle" textColor={textOn(fills[0])} />
    {pills.map((pill, index) => <Pill key={index} pill={pill} x={cx - pill.width / 2} y={cy - coreRadius - index * thickness - margin - pill.height} color={colors[index + 1]} variant="outline" />)}
    <Surface x={legendX} y={legendY} width={legendWidth} height={legendHeight} fill={theme.colors.surface} border={false} finish="flat" />
    {items.map((item, index) => <LegendItem key={index} legendItem={item} x={legendX + treatment.padding} y={legendY + treatment.padding + offsets[index]} color={fills[index]} swatchBorder />)}
  </g>;
}
