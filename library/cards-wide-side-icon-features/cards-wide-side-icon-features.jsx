import React from "react";
import {
  BADGE_SIZES, Badge, StyleCard, TitleBlock, evenCeil, gridCells, itemColors,
  styleGeometry, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Small sets stack; larger sets balance across two columns without narrowing their text.
const GRID = Object.freeze({ singleColumnMax: 3, columns: 2 });
// Whole words can widen the shared text column before wrapping.
const TEXT = Object.freeze({ minWidth: 200, maxWidth: 300, wordCap: 420 });

export function layoutSideIconCards(cards, measureText, options) {
  const treatment = styleGeometry(options);
  const { padding, gap, textScale } = treatment;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const blocks = cards.map(({ title, description }) => wrapTitleBlock({ title, description }, {
    measureText, style: styleText(options), maxWidth: TEXT.maxWidth, wordCap: TEXT.wordCap * textScale,
  }));
  const textWidth = evenCeil(Math.max(TEXT.minWidth, ...blocks.map((block) => block.width)));
  const cardWidth = evenCeil(padding * 2 + iconSize + gap + textWidth);
  const cardHeight = evenCeil(padding * 2 + Math.max(iconSize, ...blocks.map((block) => block.height)));
  const grid = gridCells(cards.length, cards.length <= GRID.singleColumnMax ? 1 : GRID.columns);
  return {
    width: grid.columns * cardWidth + (grid.columns - 1) * gap,
    height: grid.rows * cardHeight + (grid.rows - 1) * gap,
    cardWidth,
    cardHeight,
    treatment,
    anchor: treatment.centered ? "middle" : "start",
    cards: grid.cells.map(({ row, column }, index) => {
      const x = column * (cardWidth + gap);
      const y = row * (cardHeight + gap);
      return {
        x, y, block: blocks[index],
        iconX: x + padding,
        iconY: y + (cardHeight - iconSize) / 2,
        textX: x + padding + iconSize + gap + (treatment.centered ? textWidth / 2 : 0),
        textY: y + (cardHeight - blocks[index].height) / 2,
      };
    }),
  };
}

export function SideIconCardsBody({ cards, layout, options }) {
  const { palette } = useTheme().colors;
  const colors = itemColors(cards.length, { ...options, palette: options.palette || palette });
  const { treatment } = layout;
  return (
    <g>
      {layout.cards.map((card, index) => (
        <StyleCard key={index} x={card.x} y={card.y} width={layout.cardWidth} height={layout.cardHeight}
          color={colors[index]} treatment={treatment}>
          <Badge icon={cards[index].icon} size={treatment.icon} x={card.iconX} y={card.iconY}
            radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={colors[index]} />
          <TitleBlock titleBlock={card.block} x={card.textX} y={card.textY} anchor={layout.anchor} />
        </StyleCard>
      ))}
    </g>
  );
}
