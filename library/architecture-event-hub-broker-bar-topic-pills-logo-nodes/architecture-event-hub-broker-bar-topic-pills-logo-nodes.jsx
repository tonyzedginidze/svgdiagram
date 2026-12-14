import React from "react";
import {
  BADGE_SIZES, Badge, LABEL_GAP, StyleLink, StyleNodeCard, Surface, TitleBlock, accentTint, cardShadowReach, evenCeil, itemColors, labelledLink, measureNodeCards, measurePill,
  styleGeometry, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The producer and consumer cards: the width of their text, and the longest it may wrap to before a long word widens it.
const CARD_TEXT = Object.freeze({ minWidth: 96, maxWidth: 144, wordCap: 400 });
// The hub's label and description wrap to this width, wider for one long word up to the cap, both scaled with the type size.
const HUB_TEXT = Object.freeze({ maxWidth: 112, wordCap: 400 });
// gap: the least space between a card and the hub; clearance: between a link's end and the card or bar it meets;
// run: the least line left on each side of a topic pill.
const LINK = Object.freeze({ gap: 56, clearance: 8, run: 18 });

// Lays out the producer column, the hub bar, and the consumer column left to right. The bar is as tall as the taller
// column plus the treatment's padding, and the two columns are centered against it, so every link is a straight
// horizontal arrow at its card's center row and none can cross. Each gap is as wide as its widest topic pill needs.
export function layoutEventHub({ hub, producers, consumers }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options);
  const shadow = cardShadowReach(options);
  const padding = treatment.padding;
  const producerCards = producers.map((producer, at) => ({ ...producer, id: `producer-${at}` }));
  const consumerCards = consumers.map((consumer, at) => ({ ...consumer, id: `consumer-${at}` }));
  const { blocks, width: nodeWidth, height: nodeHeight } = measureNodeCards([...producerCards, ...consumerCards], { measureText, options, text: CARD_TEXT });
  const cardWidth = nodeWidth - shadow, cardHeight = nodeHeight - shadow;
  const hubBlock = wrapTitleBlock({ title: hub.label, description: hub.description }, { maxWidth: HUB_TEXT.maxWidth, wordCap: HUB_TEXT.wordCap * treatment.textScale, measureText, style });
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const barWidth = evenCeil(Math.max(iconSize, hubBlock.width) + padding * 2);
  const hubContentHeight = iconSize + treatment.gap + hubBlock.height;

  const pills = new Map([...producers, ...consumers].filter(card => card.topic).map(card => [card, measurePill(card.topic, { measureText })]));
  const gapFor = (cards) => Math.max(LINK.gap, Math.max(0, ...cards.filter(card => card.topic).map(card => pills.get(card).width)) + 2 * (LABEL_GAP + LINK.run + LINK.clearance));
  const barX = cardWidth + gapFor(producers);
  const consumerX = barX + barWidth + gapFor(consumers);

  const pitch = nodeHeight + treatment.gap;
  const stackHeight = (count) => count * pitch - shadow - treatment.gap;
  const barHeight = evenCeil(Math.max(stackHeight(Math.max(producers.length, consumers.length)) + padding * 2, hubContentHeight + padding * 2));
  const column = (cards, x, leavesHub) => {
    const top = Math.round((barHeight - stackHeight(cards.length)) / 2);
    return cards.map((card, at) => {
      const place = { x, y: top + at * pitch };
      const y = place.y + cardHeight / 2;
      const [from, to] = leavesHub ? [barX + barWidth + LINK.clearance, x - LINK.clearance] : [cardWidth + LINK.clearance, barX - LINK.clearance];
      return { place, ...link(pills.get(card), [[from, y], [to, y]]) };
    });
  };
  const link = (pill, points) => {
    if (!pill) return { routes: [points] };
    const [[from, y], [to]] = points;
    return labelledLink(points, { x: (from + to) / 2, y }, pill);
  };

  return {
    width: consumerX + nodeWidth, height: barHeight, nodeWidth, nodeHeight, blocks, treatment, hubBlock, iconSize,
    bar: { x: barX, y: 0, width: barWidth, height: barHeight },
    producers: column(producers, 0, false), consumers: column(consumers, consumerX, true),
  };
}

// Draws a layout from layoutEventHub: the bar with the hub's badge and text, the links with their topic pills, and the
// cards on top. Producers, the hub, and consumers each take one color.
export function EventHubBody({ hub, producers, consumers, layout, options }) {
  const theme = useTheme();
  const [producerColor, hubColor, consumerColor] = itemColors(3, { ...options, palette: options.palette || theme.colors.palette });
  const { bar, treatment, hubBlock, iconSize } = layout;
  const centerX = bar.x + bar.width / 2;
  const contentTop = bar.y + (bar.height - (iconSize + treatment.gap + hubBlock.height)) / 2;
  const links = (side) => side.map(({ routes, label }, at) => <StyleLink key={at} routes={routes} label={label} treatment={treatment} />);
  const cards = (items, side, color, prefix) => items.map((item, at) => <StyleNodeCard key={at} icon={item.icon} titleBlock={layout.blocks.get(`${prefix}-${at}`)} {...side[at].place} width={layout.nodeWidth} height={layout.nodeHeight} color={color} treatment={treatment} />);
  return <g>
    <Surface {...bar} fill={accentTint(hubColor, theme)} finish="flat" lift={false} />
    <Badge icon={hub.icon} size={treatment.icon} x={centerX - iconSize / 2} y={contentTop} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={hubColor} />
    <TitleBlock titleBlock={hubBlock} x={centerX} y={contentTop + iconSize + treatment.gap} anchor="middle" />
    {links(layout.producers)}
    {links(layout.consumers)}
    {cards(producers, layout.producers, producerColor, "producer")}
    {cards(consumers, layout.consumers, consumerColor, "consumer")}
  </g>;
}
