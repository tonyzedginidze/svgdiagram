import React from "react";
import {
  BADGE_SIZES, BULLET, BULLET_GEOMETRY, Badge, Bullet, StyleCard, Surface, TextLines, cardShadowReach, evenCeil, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A card's text is as wide as its widest wrapped line, between minWidth and what maxWidth allows; wordCap widens it for one whole long word.
const CARD = Object.freeze({ minWidth: 220, maxWidth: 300, wordCap: 400, pointGap: 8, pointsGapAbove: 14 });
const ARROW = Object.freeze({ icon: "tabler:arrow-right", size: "lg" });
const POINT_INDENT = BULLET_GEOMETRY.dash.width + BULLET.gap;
const arrowSize = BADGE_SIZES[ARROW.size].badgeSize;

export function layoutTransformation(sides, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options), shadow = cardShadowReach(options);
  const { padding, gap, textScale } = treatment;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const measured = sides.map(side => ({
    title: wrapLines(side.title, { style: style.title, maxWidth: CARD.maxWidth, wordCap: CARD.wordCap * textScale, measureText }),
    points: side.points.map(point => wrapLines(point, { style: style.description, maxWidth: CARD.maxWidth - POINT_INDENT, wordCap: CARD.wordCap - POINT_INDENT, measureText })),
  }));
  const contentWidth = evenCeil(Math.max(CARD.minWidth, ...measured.flatMap(side => [side.title.width, ...side.points.map(block => block.width + POINT_INDENT)])));
  const cardWidth = contentWidth + padding * 2 + shadow;
  const placed = measured.map(side => {
    const titleTop = padding * 2 + iconSize + gap;
    let cursor = titleTop + side.title.height + CARD.pointsGapAbove;
    const pointTops = side.points.map((block, index) => {
      if (index) cursor += CARD.pointGap;
      const top = cursor;
      cursor += block.height;
      return top;
    });
    return { ...side, titleTop, pointTops, bottom: cursor + padding + shadow };
  });
  const height = evenCeil(Math.max(...placed.map(side => side.bottom)) + padding);
  const joint = arrowSize + gap * 2 - shadow;
  return { width: cardWidth * 2 + joint + padding * 2, height, cardHeight: height - padding * 2, cardWidth, contentWidth, joint, iconSize, shadow, sides: placed.map((side, index) => ({ ...side, x: padding + index * (cardWidth + joint) })), treatment };
}

function SideCard({ side, item, layout, color }) {
  const { treatment, cardWidth, shadow, iconSize, cardHeight } = layout;
  const { padding, centered } = treatment;
  const left = item.x + padding;
  const middle = item.x + (cardWidth - shadow) / 2;
  return <StyleCard x={item.x} y={padding} width={cardWidth} height={cardHeight} color={color} treatment={treatment}>
    <Badge icon={side.icon} size={treatment.icon} x={roundCoordinate(centered ? middle - iconSize / 2 : left)} y={padding * 2} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
    <TextLines textLines={item.title} x={centered ? middle : left} y={item.titleTop} anchor={centered ? "middle" : "start"} />
    <StatePoints item={item} left={left} />
  </StyleCard>;
}

function StatePoints({ item, left }) {
  const { colors } = useTheme();
  return item.points.map((block, index) => <g key={index}>
    <Bullet kind="dash" x={left} y={item.pointTops[index]} lineSpacing={block.style.lineSpacing} color={colors.body} />
    <TextLines textLines={block} x={left + POINT_INDENT} y={item.pointTops[index]} />
  </g>);
}

export function TransformationBody({ sides, layout, options }) {
  const theme = useTheme();
  const colors = [theme.colors.muted, options.accent ?? theme.colors.accent];
  const arrowX = layout.treatment.padding + layout.cardWidth - layout.shadow + (layout.joint + layout.shadow) / 2 - arrowSize / 2;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {sides.map((side, index) => <SideCard key={index} side={side} item={layout.sides[index]} layout={layout} color={colors[index]} />)}
    <Badge icon={ARROW.icon} size={ARROW.size} x={roundCoordinate(arrowX)} y={roundCoordinate(layout.height / 2 - arrowSize / 2)} radius="full" color={options.accent ?? theme.colors.accent} />
  </g>;
}
