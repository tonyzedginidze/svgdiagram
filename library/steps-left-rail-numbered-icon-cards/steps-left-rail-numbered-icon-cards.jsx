import React from "react";
import { BADGE_SIZES, styleGeometry, styleText, StyleCard, Badge, Connector, TitleBlock, measureBadgeLabel, wrapTitleBlock, itemColors } from "svgdiagram-ai/kit";

const TEXT = Object.freeze({ minTextWidth: 140, maxTextWidth: 340, wordCap: 360 });

function cardTreatment(options) {
  const geometry = styleGeometry(options);
  return { ...geometry, number: options.iconSize === "xl" ? "lg" : "md", radius: geometry.iconRadius, solid: options.iconPaint === "solid", paddingX: geometry.padding, paddingY: geometry.padding - 4, iconGap: geometry.gap, link: geometry.gap + 8 };
}

export function layoutRailSteps(steps, measureText, options) {
  const CARD = cardTreatment(options);
  const numberSize = BADGE_SIZES[CARD.number].badgeSize;
  const iconSize = BADGE_SIZES[CARD.icon].badgeSize;
  const blocks = steps.map(({ title, description }) => wrapTitleBlock({ title, description }, { maxWidth: TEXT.maxTextWidth, wordCap: TEXT.wordCap * CARD.textScale, measureText, style: styleText(options) }));
  const textWidth = Math.max(TEXT.minTextWidth, Math.ceil(Math.max(...blocks.map((block) => block.width))));
  const cardLeft = numberSize + CARD.link;
  const cardWidth = CARD.paddingX * 2 + iconSize + CARD.iconGap + textWidth;
  let cursor = 0;
  const rows = blocks.map((block, index) => {
    if (index) cursor += CARD.gap;
    const height = Math.ceil(CARD.centered ? iconSize + CARD.iconGap + block.height : Math.max(iconSize, block.height)) + CARD.paddingY * 2;
    const top = cursor;
    cursor += height;
    const number = measureBadgeLabel(String(index + 1), { size: CARD.number, measureText });
    return { top, height, center: top + Math.round(height / 2), block, number };
  });
  return { width: cardLeft + cardWidth, height: cursor, cardLeft, cardWidth, rows, treatment: CARD, numberSize, iconSize };
}

function Step({ step, row, layout, accent }) {
  const { treatment: CARD, numberSize, iconSize } = layout;
  const iconX = CARD.centered ? layout.cardLeft + (layout.cardWidth - iconSize) / 2 : layout.cardLeft + CARD.paddingX;
  return (
    <g>
      <Connector x1={numberSize} y1={row.center} x2={layout.cardLeft} y2={row.center} lineWidth={CARD.lineWidth} dash={CARD.dash} />
      <Badge label={row.number} size={CARD.number} x={0} y={row.center - numberSize / 2} radius={CARD.radius} variant={CARD.solid ? "solid" : "tint"} shell={CARD.shell} color={accent} />
      <StyleCard x={layout.cardLeft} y={row.top} width={layout.cardWidth} height={row.height} color={accent} treatment={CARD}>
      <Badge icon={step.icon} size={CARD.icon} x={iconX} y={CARD.centered ? row.top + CARD.paddingY : row.center - iconSize / 2} shell={CARD.shell} radius={CARD.iconRadius} shape={CARD.iconShape} color={accent} />
      <TitleBlock titleBlock={row.block} x={CARD.centered ? layout.cardLeft + layout.cardWidth / 2 : iconX + iconSize + CARD.iconGap} y={CARD.centered ? row.top + CARD.paddingY + iconSize + CARD.iconGap : row.center - row.block.height / 2} anchor={CARD.centered ? "middle" : "start"} />
      </StyleCard>
    </g>
  );
}

// A vertical rail of numbered markers on the left, each joined to a card with a tinted icon tile, a title, and a
// description; the rail runs between the markers' edges.
export function RailStepsBody({ steps, layout, options }) {
  const { rows, numberSize, treatment: CARD } = layout;
  const colors = itemColors(steps.length, { ...options, palette: options.palette });
  const rail = numberSize / 2;
  return (
    <g>
      {rows.slice(1).map((row, index) => (
        <Connector key={index} x1={rail} y1={rows[index].center + numberSize / 2} x2={rail} y2={row.center - numberSize / 2} lineWidth={CARD.lineWidth} dash={CARD.dash} />
      ))}
      {steps.map((step, index) => (
        <Step key={index} step={step} row={rows[index]} layout={layout} accent={colors[index]} />
      ))}
    </g>
  );
}
