import React from "react";
import { englishLabels, BADGE_SIZES, PILL_SIZES, Badge, Pill, StyleCard, Surface, TextLines, evenCeil, flowRows, itemColors, measurePill, styleGeometry, styleText, useTheme, wrapLines, cardShadowReach } from "svgdiagram-ai/kit";

export const QUADRANT_POSITIONS = Object.freeze(["top-left", "top-right", "bottom-left", "bottom-right"]);
const MATRIX = Object.freeze({ contentWidth: 260, headingWidth: 170, rowLabelWidth: 132, wordCap: 440, pillGap: 8 });

export function layoutPriorityMatrix({ columns, rows, quadrants, tasks }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options);
  const shadow = cardShadowReach(options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const gap = Math.max(MATRIX.pillGap, treatment.gap / 2);
  const wrap = (text, maxWidth, textStyle = style.title) => wrapLines(text, { style: textStyle, maxWidth, wordCap: MATRIX.wordCap * treatment.textScale, measureText });
  const measured = quadrants.map(quadrant => {
    const members = tasks.filter(task => task.quadrant === quadrant.position);
    return { quadrant, members, title: wrap(quadrant.title, MATRIX.headingWidth), count: measurePill(String(members.length), { measureText }), pills: members.map(task => measurePill(task.title, { measureText })), empty: members.length ? undefined : wrap(localize("No tasks"), MATRIX.contentWidth, style.description) };
  });
  const contentWidth = evenCeil(Math.max(MATRIX.contentWidth, ...measured.map(card => iconSize + gap + card.title.width + gap + card.count.width), ...measured.flatMap(card => card.pills.map(pill => pill.width))));
  const cardWidth = contentWidth + treatment.padding * 2 + shadow;
  const rowLabels = rows.map(label => wrap(label, MATRIX.rowLabelWidth));
  const columnLabels = columns.map(label => wrap(label, cardWidth - treatment.padding * 2));
  const gutter = Math.max(...rowLabels.map(label => label.width)) + treatment.gap;
  const inset = treatment.gap;
  const top = inset + Math.max(...columnLabels.map(label => label.height)) + treatment.gap;
  const cards = measured.map(card => {
    const headHeight = Math.max(iconSize, card.title.height, card.count.height);
    const contentTop = treatment.padding + headHeight + treatment.gap;
    const flow = flowRows(card.pills, { maxWidth: contentWidth, gap, rowGap: gap, rowHeight: PILL_SIZES.md.height });
    const contentHeight = card.empty ? card.empty.height : flow.height;
    return { ...card, headHeight, contentTop, flow, height: evenCeil(contentTop + contentHeight + treatment.padding + shadow) };
  });
  const rowHeights = [0, 2].map((first, row) => Math.max(cards[first].height, cards[first + 1].height, rowLabels[row].height + treatment.padding * 2));
  const cells = cards.map((card, index) => ({ ...card, x: inset + gutter + (index % 2) * (cardWidth + treatment.gap), y: top + (index >= 2 ? rowHeights[0] + treatment.gap : 0), height: rowHeights[Math.floor(index / 2)] }));
  return { width: inset * 2 + gutter + cardWidth * 2 + treatment.gap, height: top + rowHeights[0] + treatment.gap + rowHeights[1] + inset, treatment, shadow, gap, iconSize, contentWidth, cardWidth, gutter, inset, top, rowLabels, columnLabels, rowHeights, cells };
}

function Quadrant({ card, layout, color }) {
  const { treatment, shadow, cardWidth, contentWidth, iconSize, gap } = layout;
  const left = card.x + treatment.padding;
  const center = card.x + (cardWidth - shadow) / 2;
  const headCenter = card.y + treatment.padding + card.headHeight / 2;
  const titleLeft = left + iconSize + gap;
  const countLeft = left + contentWidth - card.count.width;
  const titleRight = countLeft - gap;
  return <StyleCard x={card.x} y={card.y} width={cardWidth} height={card.height} color={color} treatment={treatment}>
    <Badge icon={card.quadrant.icon} x={left} y={headCenter - iconSize / 2} size={treatment.icon} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
    <TextLines textLines={card.title} x={treatment.centered ? (titleLeft + titleRight) / 2 : titleLeft} y={headCenter - card.title.height / 2} anchor={treatment.centered ? "middle" : "start"} />
    <Pill pill={card.count} x={countLeft} y={headCenter - card.count.height / 2} variant="tint" color={color} />
    {card.empty ? <TextLines textLines={card.empty} x={treatment.centered ? center : left} y={card.y + card.contentTop} anchor={treatment.centered ? "middle" : "start"} tone="body" /> : card.flow.lines.flatMap((line, row) => line.items.map(({ item, x }, index) => <Pill key={`${row}-${index}`} pill={item} x={(treatment.centered ? center - line.width / 2 : left) + x} y={card.y + card.contentTop + line.y} variant="tint" color={color} />))}
  </StyleCard>;
}
export function PriorityMatrixBody({ layout, options }) {
  const theme = useTheme();
  const colors = itemColors(4, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" radius={theme.radius} lift={false} />
    {layout.columnLabels.map((label, index) => <TextLines key={index} textLines={label} x={layout.cells[index].x + (layout.cardWidth - layout.shadow) / 2} y={layout.top - layout.treatment.gap - label.height} anchor="middle" />)}
    {layout.rowLabels.map((label, index) => <TextLines key={index} textLines={label} x={layout.inset + layout.gutter - layout.treatment.gap} y={layout.cells[index * 2].y + (layout.rowHeights[index] - layout.shadow - label.height) / 2} anchor="end" />)}
    {layout.cells.map((card, index) => <Quadrant key={card.quadrant.position} card={card} layout={layout} color={colors[index]} />)}
  </g>;
}
