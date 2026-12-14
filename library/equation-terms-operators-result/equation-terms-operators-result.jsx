import React from "react";
import {
  BADGE_SIZES, Badge, StyleCard, TitleBlock, cardShadowReach, evenCeil, roundCoordinate, styleGeometry, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// A card's text is as wide as its widest wrapped line, between minWidth and what maxWidth allows; wordCap widens it for one whole long word.
const CARD = Object.freeze({ minWidth: 104, maxWidth: 152, wordCap: 380 });
const OPERATOR_ICONS = Object.freeze({ plus: "tabler:plus", minus: "tabler:minus", times: "tabler:x", divide: "tabler:divide" });
const EQUALS_ICON = "tabler:equal";
const OPERATOR_SIZE = "md";
const operatorSize = BADGE_SIZES[OPERATOR_SIZE].badgeSize;

export const OPERATORS = Object.freeze(Object.keys(OPERATOR_ICONS));

export function layoutEquation({ terms, operators, result }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options), shadow = cardShadowReach(options);
  const { padding, gap, textScale } = treatment;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const members = [...terms, result].map(member => ({
    ...member,
    block: wrapTitleBlock({ title: member.label, description: member.description }, { maxWidth: CARD.maxWidth, wordCap: CARD.wordCap * textScale, measureText, style }),
  }));
  const contentWidth = evenCeil(Math.max(CARD.minWidth, iconSize, ...members.map(member => member.block.width)));
  const cardWidth = contentWidth + padding * 2 + shadow;
  const cardHeight = evenCeil(padding * 2 + shadow + iconSize + gap + Math.max(...members.map(member => member.block.height)));
  const joint = operatorSize + gap * 2;
  const pitch = cardWidth - shadow + joint;
  const joins = [...operators.map(name => OPERATOR_ICONS[name]), EQUALS_ICON];
  return {
    width: evenCeil(members.length * pitch - joint + shadow + padding * 2),
    height: evenCeil(cardHeight + padding * 2),
    members: members.map((member, index) => ({ ...member, x: padding + index * pitch, y: padding })),
    joins: joins.map((icon, index) => ({ icon, x: padding + index * pitch + cardWidth - shadow + joint / 2 - operatorSize / 2, y: padding + (cardHeight - shadow) / 2 - operatorSize / 2 })),
    cardWidth, cardHeight, iconSize, shadow, treatment,
  };
}

function MemberCard({ member, layout, color, solid }) {
  const { treatment, cardWidth, cardHeight, shadow, iconSize } = layout;
  const { padding, gap, centered } = treatment;
  const middle = member.x + (cardWidth - shadow) / 2;
  const left = member.x + padding;
  return <StyleCard x={member.x} y={member.y} width={cardWidth} height={cardHeight} color={color} treatment={treatment}>
    <Badge icon={member.icon} size={treatment.icon} x={roundCoordinate(centered ? middle - iconSize / 2 : left)} y={member.y + padding} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} variant={solid ? "solid" : undefined} />
    <TitleBlock titleBlock={member.block} x={centered ? middle : left} y={member.y + padding + iconSize + gap} anchor={centered ? "middle" : "start"} />
  </StyleCard>;
}

export function EquationBody({ layout, options }) {
  const theme = useTheme();
  const last = layout.members.length - 1;
  const accent = options.accent ?? theme.colors.accent;
  return <g>
    {layout.members.map((member, index) => <MemberCard key={index} member={member} layout={layout} color={index === last ? accent : theme.colors.muted} solid={index === last} />)}
    {layout.joins.map((join, index) => <Badge key={index} icon={join.icon} size={OPERATOR_SIZE} x={roundCoordinate(join.x)} y={roundCoordinate(join.y)} radius="full" color={theme.colors.muted} />)}
  </g>;
}
