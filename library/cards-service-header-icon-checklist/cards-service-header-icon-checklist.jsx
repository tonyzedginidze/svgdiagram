import React from "react";
import { BADGE_SIZES, BULLET, BULLET_GEOMETRY, Badge, Bullet, Connector, StyleCard, Surface, TextLines, TitleBlock, evenCeil, itemColors, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock, cardShadowReach } from "svgdiagram-ai/kit";
const CONTENT = Object.freeze({ width: 240, textWidth: 210, wordCap: 480 });
export function layoutServiceCards(services, measureText, options) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const indent = BULLET_GEOMETRY.check.width + BULLET.gap;
  const shadow = cardShadowReach(options);
  const cards = services.map(service => {
    const title = wrapTitleBlock({ title: service.name }, { maxWidth: CONTENT.textWidth, wordCap: CONTENT.wordCap * treatment.textScale, measureText, style });
    const description = service.description === undefined ? undefined : wrapLines(service.description, { style: style.description, maxWidth: CONTENT.width, wordCap: CONTENT.wordCap, measureText });
    const points = service.points.map(point => wrapLines(point, { style: style.description, maxWidth: CONTENT.width - indent, wordCap: CONTENT.wordCap, measureText }));
    return { title, description, points, headerHeight: treatment.centered ? iconSize + treatment.gap + title.height : Math.max(iconSize, title.height) };
  });
  const contentWidth = evenCeil(Math.max(CONTENT.width, ...cards.flatMap(card => [card.title.width + (treatment.centered ? 0 : iconSize + treatment.gap), card.description?.width || 0, ...card.points.map(point => point.width + indent)])));
  const headerHeight = Math.max(...cards.map(card => card.headerHeight));
  const descriptionHeight = Math.max(0, ...cards.map(card => card.description?.height || 0));
  const descriptionY = treatment.padding + headerHeight + treatment.gap;
  const dividerY = treatment.padding + headerHeight + (descriptionHeight ? treatment.gap + descriptionHeight : 0) + treatment.gap;
  const measured = cards.map(card => {
    let cursor = dividerY + treatment.gap;
    const points = card.points.map(block => { const y = cursor; cursor += block.height + treatment.gap; return { block, y }; });
    return { ...card, points, bottom: cursor - treatment.gap + treatment.padding + shadow };
  });
  const cardWidth = contentWidth + treatment.padding * 2 + shadow;
  const cardHeight = evenCeil(Math.max(...measured.map(card => card.bottom)));
  return { width: treatment.padding * 2 + services.length * cardWidth + (services.length - 1) * treatment.gap, height: treatment.padding * 2 + cardHeight, cards: measured, cardWidth, cardHeight, contentWidth, headerHeight, descriptionY, dividerY, iconSize, indent, shadow, treatment };
}
function Checklist({ points, x, y, indent }) {
  const { colors } = useTheme();
  return points.map(({ block, y: top }, index) => <g key={index}>
    <Bullet kind="check" x={x} y={y + top} lineSpacing={block.style.lineSpacing} color={colors.body} />
    <TextLines textLines={block} x={x + indent} y={y + top} />
  </g>);
}
function ServiceCard({ service, card, layout, x, color }) {
  const { treatment, iconSize } = layout;
  const y = treatment.padding;
  const left = x + treatment.padding;
  const center = left + layout.contentWidth / 2;
  const anchor = treatment.centered ? "middle" : "start";
  const headerY = y + treatment.padding;
  const iconX = treatment.centered ? center - iconSize / 2 : left;
  const iconY = headerY + (treatment.centered ? 0 : (layout.headerHeight - iconSize) / 2);
  const titleX = treatment.centered ? center : left + iconSize + treatment.gap;
  const titleY = headerY + (treatment.centered ? iconSize + treatment.gap : (layout.headerHeight - card.title.height) / 2);
  return <StyleCard x={x} y={y} width={layout.cardWidth} height={layout.cardHeight} color={color} treatment={treatment}>
    <Badge icon={service.icon} x={iconX} y={iconY} size={treatment.icon} shape={treatment.iconShape} radius={treatment.iconRadius} shell={treatment.shell} color={color} />
    <TitleBlock titleBlock={card.title} x={titleX} y={titleY} anchor={anchor} />
    {card.description && <TextLines textLines={card.description} x={treatment.centered ? center : left} y={y + layout.descriptionY} anchor={anchor} />}
    <Connector x1={left} y1={y + layout.dividerY} x2={left + layout.contentWidth} y2={y + layout.dividerY} lineWidth={treatment.lineWidth} dash={treatment.dash} />
    <Checklist points={card.points} x={left} y={y} indent={layout.indent} />
  </StyleCard>;
}
export function ServiceCardsBody({ services, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(services.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.cards.map((card, index) => <ServiceCard key={index} service={services[index]} card={card} layout={layout} x={layout.treatment.padding + index * (layout.cardWidth + layout.treatment.gap)} color={colors[index]} />)}
  </g>;
}
