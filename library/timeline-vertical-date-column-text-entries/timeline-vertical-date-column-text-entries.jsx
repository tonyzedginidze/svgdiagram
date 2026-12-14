import React from "react";
import {
  Connector, Marker, StyleCard, TextLines, TitleBlock, TYPE_SCALE, accentPaint, evenCeil,
  itemColors, markerExtent, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock, cardShadowReach,
} from "svgdiagram-ai/kit";

const DATE = Object.freeze({ maxWidth: 150, wordCap: 220 });
const ENTRY = Object.freeze({ minWidth: 220, maxWidth: 380, wordCap: 540 });

export function layoutDateColumnTimeline(entries, measureText, options) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const { padding, gap } = treatment;
  const extent = markerExtent(options.markerSize, options.markerKind);
  const dates = entries.map((entry) => entry.date ? wrapLines(entry.date, { style: TYPE_SCALE.bodyStrong, maxWidth: DATE.maxWidth, wordCap: DATE.wordCap, measureText }) : null);
  const blocks = entries.map((entry) => wrapTitleBlock(entry, { style, maxWidth: ENTRY.maxWidth, wordCap: ENTRY.wordCap * treatment.textScale, measureText }));
  const dateWidth = evenCeil(Math.max(0, ...dates.map((date) => date?.width ?? 0)));
  const textWidth = evenCeil(Math.max(ENTRY.minWidth, ...blocks.map((block) => block.width)));
  const dateRight = padding + dateWidth;
  const rail = padding + (dateWidth ? dateWidth + gap : 0) + extent;
  const textX = rail + extent + gap;
  const shadow = cardShadowReach(options);
  let cursor = padding;
  const items = entries.map((_, index) => {
    const block = blocks[index];
    const date = dates[index];
    const centerOffset = Math.max(style.title.lineSpacing / 2, date ? date.style.lineSpacing / 2 : 0, extent);
    const center = cursor + centerOffset;
    const textTop = center - style.title.lineSpacing / 2;
    const dateTop = date ? center - date.style.lineSpacing / 2 : undefined;
    const bottom = Math.max(textTop + block.height, date ? dateTop + date.height : 0, center + extent);
    cursor = bottom + gap;
    return { center, textTop, dateTop, bottom, block, date };
  });
  return { treatment, extent, dateRight, rail, textX, textWidth, items,
    width: evenCeil(textX + textWidth + padding + shadow), height: evenCeil(cursor - gap + padding + shadow) };
}

export function DateColumnTimelineBody({ entries, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(entries.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette ?? theme.colors.palette });
  const { treatment, items, rail } = layout;
  return <StyleCard x={0} y={0} width={layout.width} height={layout.height} treatment={treatment}>
    {items.slice(1).map((item, index) => <Connector key={index} x1={rail} y1={items[index].center + layout.extent} x2={rail} y2={item.center - layout.extent} color={theme.colors.line} lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    {items.map((item, index) => <g key={index}>
      {item.date && <TextLines textLines={item.date} x={layout.dateRight} y={item.dateTop} anchor="end" textColor={accentPaint(colors[index], "outline", theme).text} />}
      <Marker x={rail} y={item.center} size={options.markerSize} kind={options.markerKind} color={colors[index]} />
      <TitleBlock titleBlock={item.block} x={treatment.centered ? layout.textX + layout.textWidth / 2 : layout.textX} y={item.textTop} anchor={treatment.centered ? "middle" : "start"} />
    </g>)}
  </StyleCard>;
}
