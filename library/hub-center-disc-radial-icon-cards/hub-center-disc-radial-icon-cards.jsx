import React from "react";
import {
  BADGE_SIZES, Badge, Connector, StyleCard, Surface, TextLines, TitleBlock, anyBoxesOverlap, evenAngles,
  evenCeil, itemColors, pointOnCircle, radialBounds, roundCoordinate, styleGeometry, styleText, useTheme,
  withTheme, wrapLines, wrapTitleBlock, cardShadowReach,
} from "svgdiagram-ai/kit";

const TEXT = Object.freeze({ hub: 152, satellite: 192, minSatellite: 120, wordCap: 460 });
const ORBIT = Object.freeze({ aspect: 1.25, step: 4, minSpoke: 44, clearance: 8 });

export function layoutRadialCards(hub, satellites, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options);
  const shadow = cardShadowReach(options), badgeSize = BADGE_SIZES[treatment.icon].badgeSize;
  const title = wrapLines(hub.title, { style: style.title, maxWidth: TEXT.hub, wordCap: TEXT.wordCap * treatment.textScale, measureText });
  const hubContent = { width: Math.max(title.width, badgeSize), height: badgeSize + treatment.gap + title.height };
  const radius = Math.ceil(Math.hypot(hubContent.width / 2, hubContent.height / 2) + treatment.padding);
  const outerRadius = radius + Math.SQRT2 * shadow;
  const blocks = satellites.map(satellite => wrapTitleBlock(satellite, { maxWidth: TEXT.satellite, wordCap: TEXT.wordCap * treatment.textScale, measureText, style }));
  const textWidth = Math.max(TEXT.minSatellite, ...blocks.map(block => block.width));
  const textHeight = Math.max(...blocks.map(block => block.height));
  const cardWidth = evenCeil((treatment.centered ? Math.max(badgeSize, textWidth) : badgeSize + treatment.gap + textWidth) + treatment.padding * 2 + shadow);
  const cardHeight = evenCeil((treatment.centered ? badgeSize + treatment.gap + textHeight : Math.max(badgeSize, textHeight)) + treatment.padding * 2 + shadow);
  const angles = evenAngles(satellites.length);
  const arrange = reach => angles.map(angle => {
    const [circleX, y] = pointOnCircle({ cx: 0, cy: 0, radius: reach, angle });
    const x = roundCoordinate(circleX * ORBIT.aspect), distance = Math.hypot(x, y), ux = x / distance, uy = y / distance;
    const box = { left: x - cardWidth / 2, right: x + cardWidth / 2, top: y - cardHeight / 2, bottom: y + cardHeight / 2 };
    const near = distance - Math.min(Math.abs(ux) > 1e-9 ? cardWidth / 2 / Math.abs(ux) : Infinity, Math.abs(uy) > 1e-9 ? cardHeight / 2 / Math.abs(uy) : Infinity);
    const clearance = Math.hypot(Math.max(box.left, 0, -box.right), Math.max(box.top, 0, -box.bottom));
    return { angle, x, y, ux, uy, box, clearance, start: outerRadius + ORBIT.clearance, end: near - ORBIT.clearance };
  });
  let reach = evenCeil(outerRadius + Math.min(cardWidth, cardHeight) / 2 + ORBIT.minSpoke + ORBIT.clearance * 2);
  let cards = arrange(reach);
  while (anyBoxesOverlap(cards.map(card => card.box), treatment.gap) || cards.some(card => card.end - card.start < ORBIT.minSpoke || card.clearance < outerRadius + ORBIT.clearance)) {
    reach += ORBIT.step;
    cards = arrange(reach);
  }
  const bounds = radialBounds(cards.map(card => card.box), [{ x: 0, y: 0, radius }, { x: shadow, y: shadow, radius }]);
  const cx = Math.ceil(-bounds.left) + treatment.padding, cy = Math.ceil(-bounds.top) + treatment.padding;
  const at = (card, distance) => ({ x: roundCoordinate(cx + card.ux * distance), y: roundCoordinate(cy + card.uy * distance) });
  return {
    width: evenCeil(bounds.right + cx + treatment.padding), height: evenCeil(bounds.bottom + cy + treatment.padding),
    cx, cy, radius, outerRadius, hubContent, title, blocks, textWidth, textHeight, cardWidth, cardHeight, treatment, shadow, badgeSize,
    cards: cards.map(card => ({ ...card, x: card.x + cx, y: card.y + cy, left: card.box.left + cx, top: card.box.top + cy, source: at(card, card.start), target: at(card, card.end) })),
  };
}

function Hub({ hub, layout, color }) {
  const theme = useTheme();
  const { cx, cy, radius, hubContent, badgeSize, treatment, title, shadow } = layout;
  const top = cy - hubContent.height / 2;
  return withTheme({ ...theme, radius }, <StyleCard x={cx - radius} y={cy - radius} width={radius * 2 + shadow} height={radius * 2 + shadow} color={color} treatment={treatment}>
    <Badge icon={hub.icon} size={treatment.icon} x={cx - badgeSize / 2} y={top} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
    <TextLines textLines={title} x={treatment.centered ? cx : cx - title.width / 2} y={top + badgeSize + treatment.gap} anchor={treatment.centered ? "middle" : "start"} />
  </StyleCard>);
}

function SatelliteCard({ satellite, card, block, layout, color }) {
  const { treatment, shadow, badgeSize, cardWidth, cardHeight } = layout;
  const cy = card.y - shadow / 2, cx = card.x - shadow / 2;
  return <StyleCard x={card.left} y={card.top} width={cardWidth} height={cardHeight} color={color} treatment={treatment}>
    <Badge icon={satellite.icon} size={treatment.icon} x={treatment.centered ? cx - badgeSize / 2 : card.left + treatment.padding} y={treatment.centered ? card.top + treatment.padding : cy - badgeSize / 2} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
    <TitleBlock titleBlock={block} x={treatment.centered ? cx : card.left + treatment.padding + badgeSize + treatment.gap} y={treatment.centered ? card.top + treatment.padding + badgeSize + treatment.gap : cy - block.height / 2} anchor={treatment.centered ? "middle" : "start"} />
  </StyleCard>;
}

export function RadialCardsBody({ hub, satellites, layout, options }) {
  const theme = useTheme(), colors = itemColors(satellites.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.cards.map((card, index) => <Connector key={index} x1={card.source.x} y1={card.source.y} x2={card.target.x} y2={card.target.y} lineWidth={layout.treatment.lineWidth} dash={layout.treatment.dash} />)}
    <Hub hub={hub} layout={layout} color={options.accent || theme.colors.accent} />
    {layout.cards.map((card, index) => <SatelliteCard key={index} satellite={satellites[index]} card={card} block={layout.blocks[index]} layout={layout} color={colors[index]} />)}
  </g>;
}
