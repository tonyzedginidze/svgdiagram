import React from "react";
import { BADGE_SIZES, Badge, Connector, StyleCard, TextLines, evenCeil, itemColors, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines } from "svgdiagram-ai/kit";

// Shared narrow columns keep short events compact; long words may widen the whole row without overlapping neighbors.
const COLUMN = Object.freeze({ minWidth: 64, textWidth: 112, wordCap: 240 });

export function layoutIconDotTimeline(events, measureText, options) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const badgeSize = BADGE_SIZES[treatment.icon].badgeSize;
  const labels = events.map((event) => wrapLines(event.label, { style: style.title, maxWidth: COLUMN.textWidth, wordCap: COLUMN.wordCap * treatment.textScale, measureText }));
  const dates = events.map((event) => event.date === undefined ? null : wrapLines(event.date, { style: style.description, maxWidth: COLUMN.textWidth, wordCap: COLUMN.wordCap, measureText }));
  const contentWidth = evenCeil(Math.max(COLUMN.minWidth, badgeSize, ...labels.map((label) => label.width), ...dates.map((date) => date?.width ?? 0)));
  const columnWidth = contentWidth + treatment.padding * 2;
  const datesHeight = Math.max(0, ...dates.map((date) => date?.height ?? 0));
  const badgeTop = treatment.padding + (datesHeight ? datesHeight + treatment.gap : 0);
  const labelTop = badgeTop + badgeSize + treatment.gap;
  const height = labelTop + Math.max(...labels.map((label) => label.height)) + treatment.padding;
  const pitch = columnWidth + treatment.gap;
  const items = events.map((_, index) => ({
    left: index * pitch,
    center: index * pitch + columnWidth / 2,
    label: labels[index], date: dates[index],
    dateTop: treatment.padding + datesHeight - (dates[index]?.height ?? 0),
  }));
  return { width: columnWidth * events.length + treatment.gap * (events.length - 1), height, columnWidth, contentWidth, badgeTop, labelTop, line: badgeTop + badgeSize / 2, items, treatment };
}

function Event({ event, item, layout, accent }) {
  const { treatment } = layout;
  const badgeSize = BADGE_SIZES[treatment.icon].badgeSize;
  const textX = treatment.centered ? item.center : item.left + treatment.padding;
  const anchor = treatment.centered ? "middle" : "start";
  return <StyleCard x={item.left} y={0} width={layout.columnWidth} height={layout.height} color={accent} treatment={treatment}>
    {item.date && <TextLines textLines={item.date} x={textX} y={item.dateTop} anchor={anchor} />}
    <Badge icon={event.icon} size={treatment.icon} x={roundCoordinate(item.center - badgeSize / 2)} y={layout.badgeTop} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={accent} />
    <TextLines textLines={item.label} x={textX} y={layout.labelTop} anchor={anchor} />
  </StyleCard>;
}

export function IconDotTimelineBody({ events, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(events.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    {layout.items.slice(1).map((item, index) => <Connector key={index} x1={layout.items[index].left + layout.columnWidth} y1={layout.line} x2={item.left} y2={layout.line} lineWidth={layout.treatment.lineWidth} dash={layout.treatment.dash} />)}
    {layout.items.map((item, index) => <Event key={index} event={events[index]} item={item} layout={layout} accent={colors[index]} />)}
  </g>;
}
