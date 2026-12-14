import React from "react";
import {
  BADGE_SIZES, Badge, Connector, Marker, StyleCard, TextLines, TitleBlock, TYPE_SCALE,
  evenCeil, itemColors, markerExtent, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const CARD = Object.freeze({ minWidth: 220, maxTextWidth: 220, wordCap: 380 });
const DATE = Object.freeze({ maxWidth: 124, wordCap: 180 });

export function layoutCenterRailTimeline(milestones, measureText, options) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const { padding, gap } = treatment;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const extent = markerExtent(options.markerSize, options.markerKind);
  const blocks = milestones.map((milestone) => wrapTitleBlock(milestone, { style, maxWidth: CARD.maxTextWidth, wordCap: CARD.wordCap * treatment.textScale, measureText }));
  const dates = milestones.map((milestone) => milestone.date ? wrapLines(milestone.date, { style: TYPE_SCALE.smallStrong, maxWidth: DATE.maxWidth, wordCap: DATE.wordCap, measureText }) : null);
  const textWidth = Math.max(...blocks.map((block) => block.width));
  const cardWidth = evenCeil(Math.max(CARD.minWidth, padding * 2 + iconSize + gap + textWidth));
  const dateWidth = Math.max(0, ...dates.map((date) => date?.width ?? 0));
  const gutter = evenCeil(Math.max(gap * 2, extent + gap * 2 + dateWidth));
  const rail = cardWidth + gutter;
  const items = [];
  milestones.forEach((_, index) => {
    const block = blocks[index];
    const height = evenCeil(padding * 2 + Math.max(iconSize, block.height));
    const previous = items[index - 1];
    const sameSide = items[index - 2];
    const markerGap = Math.max(extent * 2 + gap, ((dates[index]?.height ?? 0) + (previous?.date?.height ?? 0)) / 2 + gap);
    const center = evenCeil(Math.max(height / 2, extent, (dates[index]?.height ?? 0) / 2,
      previous ? previous.center + markerGap : 0,
      previous ? previous.top + gap + height / 2 : 0,
      sameSide ? sameSide.top + sameSide.height + gap + height / 2 : 0));
    const left = index % 2 === 0;
    items.push({ left, x: left ? 0 : rail + gutter, top: center - height / 2, height, center, block, date: dates[index] });
  });
  return { width: rail * 2, height: evenCeil(Math.max(...items.flatMap((item) => [item.top + item.height, item.center + extent, item.center + (item.date?.height ?? 0) / 2]))), rail, cardWidth, textWidth, extent, iconSize, treatment, items };
}

function Milestone({ milestone, item, layout, color, options }) {
  const { colors } = useTheme();
  const { rail, cardWidth, extent, iconSize, treatment } = layout;
  const { padding, gap, centered } = treatment;
  const textLeft = item.x + padding + iconSize + gap;
  const textWidth = cardWidth - padding * 2 - iconSize - gap;
  const dateX = rail + (item.left ? 1 : -1) * (extent + gap);
  return <g>
    <Connector x1={item.left ? cardWidth : item.x} y1={item.center} x2={rail + (item.left ? -extent : extent)} y2={item.center} color={colors.line} dash={treatment.dash} lineWidth={treatment.lineWidth} />
    <StyleCard x={item.x} y={item.top} width={cardWidth} height={item.height} treatment={treatment} color={color}>
      <Badge icon={milestone.icon} size={treatment.icon} x={item.x + padding} y={item.center - iconSize / 2} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
      <TitleBlock titleBlock={item.block} x={centered ? textLeft + textWidth / 2 : textLeft} y={item.center - item.block.height / 2} anchor={centered ? "middle" : "start"} />
    </StyleCard>
    <Marker x={rail} y={item.center} size={options.markerSize} kind={options.markerKind} color={color} />
    {item.date && <TextLines textLines={item.date} x={dateX} y={item.center - item.date.height / 2} anchor={item.left ? "start" : "end"} textColor={colors.muted} />}
  </g>;
}

export function CenterRailTimelineBody({ milestones, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(milestones.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette ?? theme.colors.palette });
  return <g>
    {layout.items.slice(1).map((item, index) => <Connector key={index} x1={layout.rail} y1={layout.items[index].center + layout.extent} x2={layout.rail} y2={item.center - layout.extent} color={theme.colors.line} lineWidth={layout.treatment.lineWidth} dash={layout.treatment.dash} />)}
    {milestones.map((milestone, index) => <Milestone key={index} milestone={milestone} item={layout.items[index]} layout={layout} color={colors[index]} options={options} />)}
  </g>;
}
