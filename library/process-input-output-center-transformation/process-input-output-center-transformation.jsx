import React from "react";
import {
  BADGE_SIZES, Connector, Pill, StyleCard, StyleNodeCard, Surface, TitleBlock,
  cardShadowReach, evenCeil, itemColors, measurePill, styleGeometry, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const CARD = Object.freeze({ minWidth: 140, maxWidth: 220, wordCap: 380 });
const PROCESS = Object.freeze({ minWidth: 180, maxWidth: 270, wordCap: 440 });
const FLOW = Object.freeze({ gap: 64, clearance: 6 });

export function layoutProcessInputOutput({ inputs, process, outputs, inputsLabel, processLabel, outputsLabel }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options), shadow = cardShadowReach(options);
  const { padding, gap, centered, textScale } = treatment;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  function column(items, label, text) {
    const pill = measurePill(label, { measureText });
    const cards = items.map(item => {
      const block = wrapTitleBlock(item, { maxWidth: text.maxWidth * textScale, wordCap: text.wordCap * textScale, measureText, style });
      const contentWidth = item.icon ? centered ? Math.max(iconSize, block.width) : iconSize + gap + block.width : block.width;
      const contentHeight = item.icon ? centered ? iconSize + gap + block.height : Math.max(iconSize, block.height) : block.height;
      return { item, block, contentWidth, contentHeight };
    });
    const width = evenCeil(Math.max(pill.width, Math.max(text.minWidth, ...cards.map(card => card.contentWidth)) + padding * 2) + shadow);
    const height = evenCeil(Math.max(...cards.map(card => card.contentHeight)) + padding * 2 + shadow);
    return { pill, cards, width, cardHeight: height, height: items.length * height + (items.length - 1) * gap };
  }
  const columns = [column(inputs, inputsLabel, CARD), column([process], processLabel, PROCESS), column(outputs, outputsLabel, CARD)];
  const headerHeight = Math.max(...columns.map(c => c.pill.height));
  const contentTop = padding + headerHeight + gap;
  const contentHeight = Math.max(...columns.map(c => c.height));
  const centerY = contentTop + (contentHeight - shadow) / 2;
  let x = padding;
  for(const c of columns) {
    c.x = x;
    c.cards = c.cards.map((card, index) => ({ ...card, x, y: contentTop + (contentHeight - c.height) / 2 + index * (c.cardHeight + gap), width: c.width, height: c.cardHeight }));
    x += c.width + FLOW.gap;
  }
  const routes = [];
  const add = (x1, y1, x2, y2, head = false) => routes.push({ x1, y1, x2, y2, head });
  const [left, middle, right] = columns;
  const leftBus = (left.x + left.width + middle.x) / 2;
  const rightBus = (middle.x + middle.width + right.x) / 2;
  const cy = card => card.y + (card.height - shadow) / 2;
  left.cards.forEach(card => add(card.x + card.width + FLOW.clearance, cy(card), leftBus, cy(card)));
  if(left.cards.length > 1) add(leftBus, cy(left.cards[0]), leftBus, cy(left.cards.at(-1)));
  add(leftBus, centerY, middle.x - FLOW.clearance, centerY, true);
  add(middle.x + middle.width + FLOW.clearance, centerY, rightBus, centerY, true);
  if(right.cards.length > 1) add(rightBus, cy(right.cards[0]), rightBus, cy(right.cards.at(-1)));
  right.cards.forEach(card => add(rightBus, cy(card), card.x - FLOW.clearance, cy(card)));
  return { width: x - FLOW.gap + padding, height: contentTop + contentHeight + padding,
    columns, routes, centerY, headerHeight, treatment, shadow };
}

function ProcessItem({ card, layout, color }) {
  const { treatment, shadow } = layout;
  if(card.item.icon) return <StyleNodeCard icon={card.item.icon} titleBlock={card.block} x={card.x} y={card.y} width={card.width} height={card.height} color={color} treatment={treatment} />;
  return <StyleCard x={card.x} y={card.y} width={card.width} height={card.height} color={color} treatment={treatment}>
    <TitleBlock titleBlock={card.block} x={card.x + (treatment.centered ? (card.width - shadow) / 2 : treatment.padding)} y={card.y + (card.height - shadow - card.block.height) / 2} anchor={treatment.centered ? "middle" : "start"} />
  </StyleCard>;
}

export function ProcessInputOutputBody({ layout, options }) {
  const theme = useTheme();
  const { treatment, shadow } = layout;
  const colors = itemColors(3, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    {layout.routes.map((route, index) => <Connector key={index} {...route} lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    {layout.columns.map((column, index) => <g key={index}>
      <Pill pill={column.pill} x={column.x + (column.width - shadow - column.pill.width) / 2} y={treatment.padding + (layout.headerHeight - column.pill.height) / 2} color={colors[index]} />
      {column.cards.map((card, i) => <ProcessItem key={i} card={card} layout={layout} color={colors[index]} />)}
    </g>)}
  </g>;
}
