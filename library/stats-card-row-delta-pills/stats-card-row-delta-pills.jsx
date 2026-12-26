import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Pill, STATUS_TONES, StyleCard, Surface, TextLines, TitleBlock, TYPE_SCALE,
  amountFormatter, evenCeil, itemColors, measurePill, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock, cardShadowReach,
} from "svgdiagram-ai/kit";

export const DELTA_DIRECTIONS = Object.freeze(["up", "down", "unchanged"]);
export const DELTA_TONES = Object.freeze(["positive", "negative", "neutral"]);
const DELTA_ICONS = Object.freeze({ up: "tabler:arrow-up", down: "tabler:arrow-down", unchanged: "tabler:minus" });
// Equal cards share header, value, change and context rows; words widen their own measured room.
const CARD = Object.freeze({ inner: 170, textWidth: 200, unitGap: 6, pillShadow: 2 });

function measuredBlock(text, style, measureText, maxWidth) {
  if (text === undefined) return null;
  return wrapLines(text, { style, maxWidth, wordCap: Infinity, measureText });
}
export function layoutKpiCards(cards, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options), badgeSize = BADGE_SIZES[treatment.icon].badgeSize;
  const shadow = cardShadowReach(options);
  const measured = cards.map(card => {
    const labelWidth = CARD.textWidth * treatment.textScale;
    const label = wrapTitleBlock({ title: card.label }, { style, maxWidth: labelWidth, wordCap: Infinity, measureText });
    const value = measuredBlock(card.value, TYPE_SCALE.display, measureText, CARD.textWidth);
    const change = card.delta === undefined ? null : amountFormatter([card.delta], undefined, localize.language)(card.delta);
    const percent = card.deltaUnit === "%" ? localize.percent(change) : null;
    const prefixed = percent?.startsWith("%");
    const pill = change === null ? null : measurePill(prefixed ? percent : change, { icon: DELTA_ICONS[card.direction], measureText });
    const unit = prefixed ? null : measuredBlock(card.deltaUnit, TYPE_SCALE.small, measureText, CARD.textWidth);
    const description = measuredBlock(card.description, style.description, measureText, CARD.textWidth * treatment.textScale);
    const headerWidth = badgeSize + treatment.gap + label.width;
    const changeWidth = pill ? pill.width + (unit ? CARD.unitGap + unit.width : 0) : 0;
    return { label, value, pill, unit, description, headerWidth, changeWidth };
  });
  const inner = evenCeil(Math.max(CARD.inner, ...measured.flatMap(card => [card.headerWidth, card.value.width, card.changeWidth, card.description?.width || 0])));
  const headerHeight = Math.max(badgeSize, ...measured.map(card => card.label.height));
  const valueHeight = Math.max(...measured.map(card => card.value.height));
  const changeHeight = Math.max(0, ...measured.map(card => card.pill ? Math.max(card.pill.height, card.unit?.height || 0) + CARD.pillShadow : 0));
  const descriptionHeight = Math.max(0, ...measured.map(card => card.description?.height || 0));
  const rows = { header: treatment.padding, value: treatment.padding + headerHeight + treatment.gap };
  rows.change = rows.value + valueHeight + treatment.gap;
  rows.description = rows.value + valueHeight + (changeHeight ? treatment.gap + changeHeight : 0) + treatment.gap;
  const cardWidth = inner + treatment.padding * 2 + shadow;
  const cardHeight = treatment.padding * 2 + headerHeight + treatment.gap + valueHeight + (changeHeight ? treatment.gap + changeHeight : 0) + (descriptionHeight ? treatment.gap + descriptionHeight : 0) + shadow;
  const width = treatment.padding * 2 + cards.length * cardWidth + (cards.length - 1) * treatment.gap;
  const height = treatment.padding * 2 + cardHeight;
  return { width, height, inner, cardWidth, cardHeight, headerHeight, valueHeight, changeHeight, descriptionHeight, badgeSize, treatment, rows, cards: measured.map((card, index) => ({ ...card, x: treatment.padding + index * (cardWidth + treatment.gap), y: treatment.padding })) };
}
function KpiContent({ card, laid, layout, color }) {
  const theme = useTheme();
  const { treatment, rows, inner, headerHeight, badgeSize } = layout;
  const { x, y } = laid, left = x + treatment.padding, center = left + inner / 2;
  const anchor = treatment.centered ? "middle" : "start", textX = treatment.centered ? center : left;
  const headerX = treatment.centered ? center - laid.headerWidth / 2 : left;
  const changeX = treatment.centered ? center - laid.changeWidth / 2 : left;
  const changeHeight = laid.pill ? Math.max(laid.pill.height, laid.unit?.height || 0) : 0;
  return <g>
    <Badge icon={card.icon} size={treatment.icon} x={headerX} y={y + rows.header + (headerHeight - badgeSize) / 2} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
    <TitleBlock titleBlock={laid.label} x={headerX + badgeSize + treatment.gap} y={y + rows.header + (headerHeight - laid.label.height) / 2} />
    <TextLines textLines={laid.value} x={textX} y={y + rows.value} anchor={anchor} textColor={theme.colors.strong} />
    {laid.pill ? <Pill pill={laid.pill} x={changeX} y={y + rows.change + (changeHeight - laid.pill.height) / 2} color={STATUS_TONES[card.tone || "neutral"]} variant="outline" /> : null}
    {laid.unit ? <TextLines textLines={laid.unit} x={changeX + laid.pill.width + CARD.unitGap} y={y + rows.change + (changeHeight - laid.unit.height) / 2} /> : null}
    {laid.description ? <TextLines textLines={laid.description} x={textX} y={y + rows.description} anchor={anchor} textColor={theme.colors.muted} /> : null}
  </g>;
}
export function KpiCardsBody({ cards, layout, options }) {
  const theme = useTheme(), colors = itemColors(cards.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {cards.map((card, index) => <StyleCard key={index} x={layout.cards[index].x} y={layout.cards[index].y} width={layout.cardWidth} height={layout.cardHeight} color={colors[index]} treatment={layout.treatment}>
      <KpiContent card={card} laid={layout.cards[index]} layout={layout} color={colors[index]} />
    </StyleCard>)}
  </g>;
}
