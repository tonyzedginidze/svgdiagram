import React from "react";
import { Pill, StyleCard, Surface, TextLines, TYPE_SCALE, evenCeil, gridCells, itemColors, measureLines, measurePill, stackOffsets, styleGeometry, styleText, useTheme, wrapLines, cardShadowReach } from "svgdiagram-ai/kit";

export function layoutTakeawayCards(takeaways, measureText, options) {
  const treatment = styleGeometry(options), text = styleText(options), shadow = cardShadowReach(options);
  const measured = takeaways.map((takeaway, index) => {
    const blocks = Object.fromEntries([["title", text.title], ["description", text.description]].map(([key, style]) => {
      const maxWidth = 240 * treatment.textScale;
      const wordCap = Math.max(maxWidth, ...takeaway[key].split(/\s+/).map(word => Math.ceil(measureText(word, style))));
      return [key, wrapLines(takeaway[key], { style, maxWidth, wordCap, measureText })];
    }));
    return { ...blocks, ordinal: measureLines([String(index + 1).padStart(2, "0")], { style: TYPE_SCALE.display, measureText }), pill: takeaway.footnote !== undefined ? measurePill(takeaway.footnote, { measureText }) : null };
  });
  const textWidth = evenCeil(Math.max(...measured.flatMap(takeaway => [takeaway.title.width, takeaway.description.width, takeaway.ordinal.width, takeaway.pill?.width || 0])));
  const cardWidth = textWidth + treatment.padding * 2 + shadow;
  const grid = gridCells(takeaways.length, options.columns);
  const rows = Array.from({ length: grid.rows }, (_, row) => {
    const members = measured.filter((_, index) => grid.cells[index].row === row);
    const titleY = treatment.padding + Math.max(...members.map(takeaway => takeaway.ordinal.height)) + text.gap;
    const descriptionY = titleY + Math.max(...members.map(takeaway => takeaway.title.height)) + text.gap;
    const bodyBottom = descriptionY + Math.max(...members.map(takeaway => takeaway.description.height));
    const pillHeight = Math.max(...members.map(takeaway => takeaway.pill?.height || 0));
    const pillY = bodyBottom + (pillHeight ? treatment.gap : 0);
    return { titleY, descriptionY, pillY, height: pillY + pillHeight + treatment.padding + shadow };
  });
  const offsets = stackOffsets(rows.map(row => row.height), treatment.gap);
  const cards = measured.map((takeaway, index) => {
    const cell = grid.cells[index], row = rows[cell.row];
    return { ...takeaway, row: cell.row, x: treatment.padding + cell.column * (cardWidth + treatment.gap), y: treatment.padding + offsets[cell.row], ...row };
  });
  return { treatment, text, shadow, textWidth, cardWidth, cards, rows, width: treatment.padding * 2 + grid.columns * cardWidth + (grid.columns - 1) * treatment.gap, height: treatment.padding * 2 + offsets.at(-1) + rows.at(-1).height };
}
function TakeawayContent({ card, layout }) {
  const theme = useTheme(), anchor = layout.treatment.centered ? "middle" : "start";
  const left = card.x + layout.treatment.padding, x = left + (layout.treatment.centered ? layout.textWidth / 2 : 0);
  const pillX = left + (layout.treatment.centered && card.pill ? (layout.textWidth - card.pill.width) / 2 : 0);
  return <g>
    <TextLines textLines={card.ordinal} x={x} y={card.y + layout.treatment.padding} anchor={anchor} textColor={theme.colors.strong} />
    <TextLines textLines={card.title} x={x} y={card.y + card.titleY} anchor={anchor} textColor={theme.colors.strong} />
    <TextLines textLines={card.description} x={x} y={card.y + card.descriptionY} anchor={anchor} textColor={theme.colors.body} />
    {card.pill ? <Pill pill={card.pill} x={pillX} y={card.y + card.pillY} color={theme.colors.muted} variant="outline" /> : null}
  </g>;
}
export function TakeawayCardsBody({ takeaways, layout, options }) {
  const theme = useTheme(), colors = itemColors(takeaways.length, options);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.cards.map((card, index) => <StyleCard key={index} x={card.x} y={card.y} width={layout.cardWidth} height={card.height} color={colors[index]} treatment={layout.treatment}><TakeawayContent card={card} layout={layout} /></StyleCard>)}
  </g>;
}
