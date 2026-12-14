import React from "react";
import { BADGE_SIZES, Badge, Connector, StyleCard, Surface, TitleBlock, evenCeil, itemColors, styleGeometry, styleText, useTheme, wrapTitleBlock, cardShadowReach } from "svgdiagram-ai/kit";

// Hub and satellite cards share measured icon/text drawing; satellites share their width and pitch.
const CARD = Object.freeze({ minTextWidth: 112, maxTextWidth: 200, wordCap: 480 });
const HUB = Object.freeze({ minTextWidth: 128, maxTextWidth: 192 });
// A single stem joins each side's sibling rail; endpoints leave the complete card and shadow clear.
const RAIL = Object.freeze({ gutter: 72, clearance: 8 });

export function layoutSideColumns(hub, satellites, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options);
  const shadow = cardShadowReach(options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const wrap = (card, maxWidth) => wrapTitleBlock(card, { maxWidth, wordCap: CARD.wordCap * treatment.textScale, measureText, style });
  const hubBlock = wrap(hub, HUB.maxTextWidth), blocks = satellites.map(card => wrap(card, CARD.maxTextWidth));
  const dimensions = (width, height) => ({
    width: evenCeil(treatment.padding * 2 + (treatment.centered ? Math.max(iconSize, width) : iconSize + treatment.gap + width) + shadow),
    height: evenCeil(treatment.padding * 2 + (treatment.centered ? iconSize + treatment.gap + height : Math.max(iconSize, height)) + shadow),
  });
  const hubSize = dimensions(Math.max(HUB.minTextWidth, hubBlock.width), hubBlock.height);
  const cardSize = dimensions(Math.max(CARD.minTextWidth, ...blocks.map(block => block.width)), Math.max(...blocks.map(block => block.height)));
  const countLeft = Math.ceil(satellites.length / 2), gap = treatment.gap;
  const columnHeight = count => count * cardSize.height + (count - 1) * gap;
  const height = evenCeil(Math.max(hubSize.height, columnHeight(countLeft)) + treatment.padding * 2);
  const middle = height / 2, gutter = Math.max(RAIL.gutter, treatment.gap * 3);
  const hubX = treatment.padding + cardSize.width + gutter;
  const hubCard = { x: hubX, y: middle - hubSize.height / 2, ...hubSize, block: hubBlock };
  const cards = satellites.map((_, index) => {
    const left = index < countLeft, order = left ? index : index - countLeft;
    const count = left ? countLeft : satellites.length - countLeft;
    return { left, x: left ? treatment.padding : hubX + hubSize.width + gutter, y: middle - columnHeight(count) / 2 + order * (cardSize.height + gap), ...cardSize, block: blocks[index] };
  });
  const rails = [true, false].map(left => {
    const members = cards.filter(card => card.left === left);
    const hubEdge = left ? hubCard.x - RAIL.clearance : hubCard.x + hubCard.width + RAIL.clearance;
    const cardEdge = left ? members[0].x + cardSize.width + RAIL.clearance : members[0].x - RAIL.clearance;
    const x = (hubEdge + cardEdge) / 2;
    const centers = members.map(card => card.y + card.height / 2 - shadow / 2);
    return { x, hubEdge, cardEdge, centers, y1: centers[0], y2: centers.at(-1), hubY: middle - shadow / 2 };
  });
  return { width: hubX + hubSize.width + gutter + cardSize.width + treatment.padding, height, treatment, shadow, iconSize, hubCard, cards, rails };
}

function IconCard({ card, data, color, layout }) {
  const { treatment, shadow, iconSize } = layout;
  const cx = card.x + (card.width - shadow) / 2, cy = card.y + (card.height - shadow) / 2;
  const top = cy - (iconSize + treatment.gap + card.block.height) / 2;
  return <StyleCard x={card.x} y={card.y} width={card.width} height={card.height} color={color} treatment={treatment}>
    <Badge icon={data.icon} size={treatment.icon} x={treatment.centered ? cx - iconSize / 2 : card.x + treatment.padding} y={treatment.centered ? top : cy - iconSize / 2} shape={treatment.iconShape} radius={treatment.iconRadius} shell={treatment.shell} color={color} />
    <TitleBlock titleBlock={card.block} x={treatment.centered ? cx : card.x + treatment.padding + iconSize + treatment.gap} y={treatment.centered ? top + iconSize + treatment.gap : cy - card.block.height / 2} anchor={treatment.centered ? "middle" : "start"} />
  </StyleCard>;
}

export function SideColumnsBody({ hub, satellites, layout, options }) {
  const theme = useTheme(), colors = itemColors(satellites.length, { ...options, palette: options.palette || theme.colors.palette });
  const { treatment } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.rails.map((rail, index) => <g key={index}>
      <Connector x1={rail.hubEdge} y1={rail.hubY} x2={rail.x} y2={rail.hubY} lineWidth={treatment.lineWidth} dash={treatment.dash} />
      {rail.y1 !== rail.y2 && <Connector x1={rail.x} y1={rail.y1} x2={rail.x} y2={rail.y2} lineWidth={treatment.lineWidth} dash={treatment.dash} />}
      {rail.centers.map((y, row) => <Connector key={row} x1={rail.x} y1={y} x2={rail.cardEdge} y2={y} lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    </g>)}
    <IconCard card={layout.hubCard} data={hub} color={options.accent || theme.colors.accent} layout={layout} />
    {layout.cards.map((card, index) => <IconCard key={index} card={card} data={satellites[index]} color={colors[index]} layout={layout} />)}
  </g>;
}
