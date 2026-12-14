import React from "react";
import {
  Connector, Marker, StyleCard, TextLines, TitleBlock, TYPE_SCALE,
  accentPaint, evenCeil, itemColors, markerExtent, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock, cardShadowReach,
} from "svgdiagram-ai/kit";

export function layoutMinimalTimeline(milestones, measureText, options) {
  const treatment = styleGeometry(options);
  const wordCap = 360 * treatment.textScale;
  const wrap = (maxWidth) => milestones.map((milestone) => wrapTitleBlock(milestone, { maxWidth, wordCap, measureText, style: styleText(options) }));
  const wrapDates = (maxWidth) => milestones.map((milestone) => milestone.date ? wrapLines(milestone.date, { style: TYPE_SCALE.bodyStrong, maxWidth, wordCap, measureText }) : null);
  const columnWidth = evenCeil(Math.max(112, ...wrap(168 * treatment.textScale).map((block) => block.width), ...wrapDates(168 * treatment.textScale).map((date) => date?.width ?? 0)));
  const blocks = wrap(columnWidth);
  const dates = wrapDates(columnWidth);
  const extent = markerExtent(options.markerSize, options.markerKind);
  const labelBottom = treatment.padding + Math.max(...blocks.map((block) => block.height));
  const line = labelBottom + treatment.gap + extent;
  const dateTop = line + extent + treatment.gap;
  const dateHeight = Math.max(0, ...dates.map((date) => date?.height ?? 0));
  const pitch = columnWidth + treatment.gap;
  const shadow = cardShadowReach(options);
  return {
    treatment, columnWidth, extent, line, dateTop,
    width: evenCeil(treatment.padding * 2 + milestones.length * pitch - treatment.gap + shadow),
    height: evenCeil((dateHeight ? dateTop + dateHeight : line + extent) + treatment.padding + shadow),
    items: milestones.map((_, index) => {
      const left = treatment.padding + index * pitch;
      return { left, x: left + (treatment.centered ? columnWidth / 2 : extent), labelTop: labelBottom - blocks[index].height, block: blocks[index], date: dates[index] };
    }),
  };
}

export function MinimalTimelineBody({ milestones, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(milestones.length, { ...options, palette: options.palette || theme.colors.palette });
  const { treatment, extent, line } = layout;
  const anchor = treatment.centered ? "middle" : "start";
  return <StyleCard x={0} y={0} width={layout.width} height={layout.height} treatment={treatment}>
    {layout.items.slice(0, -1).map((item, index) => <Connector key={index}
      x1={item.x + extent} y1={line} x2={layout.items[index + 1].x - extent} y2={line}
      lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    {layout.items.map((item, index) => <g key={index}>
      <TitleBlock titleBlock={item.block} x={treatment.centered ? item.x : item.left} y={item.labelTop} anchor={anchor} />
      <Marker x={item.x} y={line} size={options.markerSize} kind={options.markerKind} color={colors[index]} />
      {item.date && <TextLines textLines={item.date} x={treatment.centered ? item.x : item.left} y={layout.dateTop} anchor={anchor} textColor={accentPaint(colors[index], "outline", theme).text} />}
    </g>)}
  </StyleCard>;
}
