import React from "react";
import {
  BADGE_SIZES, Badge, BULLET, BULLET_GEOMETRY, Bullet, Divider, Pill, StyleCard, TextLines, TitleBlock,
  evenCeil, itemColors, measurePill, styleGeometry, styleText, textOn, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Shared card content width grows for long words before text wraps.
const CARD = Object.freeze({ minContent: 180, maxContent: 232, wordCap: 340 });
// Checked points keep one text indent and a spacing-derived gap.
const POINT = Object.freeze({ indent: BULLET_GEOMETRY.check.width + BULLET.gap, gap: 8 });

export function layoutOptionCards(cards, measureText, options) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const wordCap = CARD.wordCap * treatment.textScale;
  const measured = cards.map((card) => {
    const header = wrapTitleBlock({ title: card.name, description: card.description }, { maxWidth: CARD.maxContent, wordCap, measureText, style });
    const points = card.points.map((point) => wrapLines(point, { style: style.description, maxWidth: CARD.maxContent - POINT.indent, wordCap: wordCap - POINT.indent, measureText }));
    const pill = card.bestFor ? measurePill(card.bestFor, { measureText }) : null;
    return { header, points, pill, width: Math.max(header.width, pill?.width ?? 0, ...points.map((block) => POINT.indent + block.width)) };
  });
  const contentWidth = evenCeil(Math.max(CARD.minContent, ...measured.map((card) => card.width)));
  const cardWidth = contentWidth + treatment.padding * 2;
  const headerTop = treatment.padding + iconSize + treatment.gap;
  const ruleTop = headerTop + Math.max(...measured.map((card) => card.header.height)) + treatment.gap;
  const placed = measured.map((card, index) => {
    let bottom = ruleTop + treatment.gap;
    const points = card.points.map((block, pointIndex) => {
      if (pointIndex) bottom += POINT.gap + treatment.spacing * 2;
      const y = bottom;
      bottom += block.height;
      return { block, y };
    });
    return { ...card, points, bottom, x: index * (cardWidth + treatment.gap) };
  });
  const pointsBottom = Math.max(...placed.map((card) => card.bottom));
  const pillTop = pointsBottom + treatment.gap;
  const pillHeight = Math.max(...placed.map((card) => card.pill?.height ?? 0));
  const height = evenCeil((pillHeight ? pillTop + pillHeight : pointsBottom) + treatment.padding);
  return { width: cardWidth * cards.length + treatment.gap * (cards.length - 1), height, cardWidth, contentWidth, headerTop, ruleTop, pillTop, treatment, cards: placed };
}

function OptionCard({ card, item, layout, accent }) {
  const { treatment, cardWidth } = layout;
  const left = item.x + treatment.padding;
  const center = item.x + cardWidth / 2;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  return <StyleCard x={item.x} y={0} width={cardWidth} height={layout.height} color={accent} treatment={treatment}>
    <Badge icon={card.icon} size={treatment.icon} x={treatment.centered ? center - iconSize / 2 : left} y={treatment.padding} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={accent} />
    <TitleBlock titleBlock={item.header} x={treatment.centered ? center : left} y={layout.headerTop} anchor={treatment.centered ? "middle" : "start"} />
    <Divider x={left} y={layout.ruleTop} length={layout.contentWidth} />
    {item.points.map(({ block, y }, index) => <g key={index}>
      <Bullet kind="check" x={left} y={y} lineSpacing={block.style.lineSpacing} color={treatment.options.cardFill === "solid" ? textOn(accent) : accent} />
      <TextLines textLines={block} x={left + POINT.indent} y={y} />
    </g>)}
    {item.pill && <Pill pill={item.pill} x={treatment.centered ? center - item.pill.width / 2 : left} y={layout.pillTop} color={accent} />}
  </StyleCard>;
}

export function OptionCardsBody({ cards, layout, options }) {
  const theme = useTheme();
  const accents = itemColors(cards.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>{cards.map((card, index) => <OptionCard key={index} card={card} item={layout.cards[index]} layout={layout} accent={accents[index]} />)}</g>;
}
