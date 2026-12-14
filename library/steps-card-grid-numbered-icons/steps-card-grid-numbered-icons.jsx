import React from "react";
import { BADGE_SIZES, Badge, StyleCard, TextLines, TitleBlock, TYPE_SCALE, evenCeil, gridCells, itemColors, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock } from "svgdiagram-ai/kit";

// Cards reserve a separate icon-and-number header; long title words can grow the shared text width.
const CARD = Object.freeze({ minTextWidth: 180, textWidth: 224, wordCap: 360 });

export function layoutCardGrid(steps, measureText, options) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const blocks = steps.map((step) => wrapTitleBlock(step, { maxWidth: CARD.textWidth, wordCap: CARD.wordCap * treatment.textScale, measureText, style }));
  const numbers = steps.map((_, index) => wrapLines(String(index + 1).padStart(2, "0"), { style: TYPE_SCALE.display, maxWidth: CARD.textWidth, measureText }));
  const textWidth = evenCeil(Math.max(CARD.minTextWidth, ...blocks.map((block) => block.width), ...numbers.map((number) => iconSize + treatment.gap + number.width)));
  const cardWidth = textWidth + treatment.padding * 2;
  const headerHeight = Math.max(iconSize, ...numbers.map((number) => number.height));
  const textTop = treatment.padding + headerHeight + treatment.gap;
  const cardHeight = evenCeil(textTop + Math.max(...blocks.map((block) => block.height)) + treatment.padding);
  const grid = gridCells(steps.length, options.columns);
  return {
    width: grid.columns * cardWidth + (grid.columns - 1) * treatment.gap,
    height: grid.rows * cardHeight + (grid.rows - 1) * treatment.gap,
    cardWidth, cardHeight, textWidth, headerHeight, textTop, treatment, grid,
    cards: grid.cells.map((cell, index) => ({ x: roundCoordinate(cell.column * (cardWidth + treatment.gap)), y: cell.row * (cardHeight + treatment.gap), block: blocks[index], number: numbers[index] })),
  };
}

function StepCard({ step, card, layout, accent }) {
  const { treatment } = layout;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const left = card.x + treatment.padding;
  const top = card.y + treatment.padding;
  return <StyleCard x={card.x} y={card.y} width={layout.cardWidth} height={layout.cardHeight} color={accent} treatment={treatment}>
    <Badge icon={step.icon} size={treatment.icon} x={left} y={roundCoordinate(top + (layout.headerHeight - iconSize) / 2)} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={accent} />
    <TextLines textLines={card.number} x={card.x + layout.cardWidth - treatment.padding} y={roundCoordinate(top + (layout.headerHeight - card.number.height) / 2)} anchor="end" />
    <TitleBlock titleBlock={card.block} x={treatment.centered ? card.x + layout.cardWidth / 2 : left} y={card.y + layout.textTop} anchor={treatment.centered ? "middle" : "start"} />
  </StyleCard>;
}

export function CardGridBody({ steps, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(steps.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>{steps.map((step, index) => <StepCard key={index} step={step} card={layout.cards[index]} layout={layout} accent={colors[index]} />)}</g>;
}
