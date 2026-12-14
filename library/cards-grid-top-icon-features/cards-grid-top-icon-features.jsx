import React from "react";
import {
  BADGE_SIZES, styleGeometry, styleText, StyleCard, Badge, TitleBlock, evenCeil, gridCells, itemColors, stackOffsets, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";


function cardTreatment(options) {
  const geometry = styleGeometry(options);
  return { ...geometry, minWidth: 184, maxWidth: 248, wordCap: 280 * geometry.textScale, paddingX: geometry.padding, paddingTop: geometry.padding, paddingBottom: geometry.padding, columns: options.columns, iconGap: geometry.gap };
}

export function layoutFeatureGrid(cards, measureText, options) {
  const CARD = cardTreatment(options);
  const iconSize = BADGE_SIZES[CARD.icon].badgeSize;
  const textWidth = { maxWidth: CARD.maxWidth - CARD.paddingX * 2, wordCap: CARD.wordCap };
  const blocks = cards.map(({ title, description }) => wrapTitleBlock({ title, description }, { ...textWidth, measureText, style: styleText(options) }));
  const cardWidth = evenCeil(Math.max(CARD.minWidth, ...blocks.map((block) => block.width + CARD.paddingX * 2)));
  const textTop = CARD.paddingTop + iconSize + CARD.iconGap;
  const grid = gridCells(cards.length, CARD.columns);
  const rowHeights = Array.from({ length: grid.rows }, (_, row) => Math.ceil(textTop + CARD.paddingBottom
    + Math.max(...grid.cells.flatMap((cell, index) => (cell.row === row ? [blocks[index].height] : [])))));
  const rowTops = stackOffsets(rowHeights, CARD.gap);
  const items = grid.cells.map(({ row, column }, index) => ({
    x: column * (cardWidth + CARD.gap),
    y: rowTops[row],
    height: rowHeights[row],
    block: blocks[index],
  }));
  return {
    width: grid.columns * cardWidth + (grid.columns - 1) * CARD.gap,
    height: rowTops.at(-1) + rowHeights.at(-1),
    cardWidth,
    treatment: CARD,
    iconSize,
    textTop,
    items,
  };
}

function FeatureCard({ card, item, layout, color }) {
  const { treatment: cardStyle, iconSize } = layout;
  const center = item.x + layout.cardWidth / 2;
  const textX = cardStyle.centered ? center : item.x + cardStyle.paddingX;
  return (
    <g>
      <StyleCard x={item.x} y={item.y} width={layout.cardWidth} height={item.height} color={color} treatment={cardStyle}>
      <Badge icon={card.icon} size={cardStyle.icon} x={cardStyle.centered ? center - iconSize / 2 : textX} y={item.y + cardStyle.paddingTop} radius={cardStyle.iconRadius} shape={cardStyle.iconShape} shell={cardStyle.shell} color={color} />
      <TitleBlock titleBlock={item.block} x={textX} y={item.y + layout.textTop} anchor={cardStyle.centered ? "middle" : "start"} />
      </StyleCard>
    </g>
  );
}

export function FeatureGridBody({ cards, layout, options }) {
  const { palette } = useTheme().colors;
  const colors = itemColors(cards.length, { ...options, palette: options.palette || palette });
  return (
    <g>
      {cards.map((card, index) => (
        <FeatureCard key={index} card={card} item={layout.items[index]} layout={layout} color={colors[index]} />
      ))}
    </g>
  );
}
