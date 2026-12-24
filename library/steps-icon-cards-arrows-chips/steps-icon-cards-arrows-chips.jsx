import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, Pill, StyleCard, TitleBlock, evenCeil, itemColors,
  measurePill, styleGeometry, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Every card shares the measured width and height; optional metadata lines up below the tallest text block.
const CARD = Object.freeze({ minTextWidth: 136, maxTextWidth: 180, wordCap: 460 });
// Arrows stop clear of both surfaces, including an offset card shadow.
const ARROW = Object.freeze({ gap: 48, inset: 8 });

export function layoutArrowCards({ steps, chipKind }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const blocks = steps.map((step) => wrapTitleBlock(step, { maxWidth: CARD.maxTextWidth, wordCap: CARD.wordCap * treatment.textScale, measureText, style }));
  const chips = steps.map((step) => step.chip ? measurePill(localize(chipKind === "duration" ? "Duration: {0}" : "Owner: {0}", [step.chip]), { measureText }) : null);
  const textWidth = evenCeil(Math.max(CARD.minTextWidth, ...blocks.map((block) => block.width), ...chips.map((chip) => chip?.width ?? 0)));
  const cardWidth = textWidth + treatment.padding * 2;
  const textTop = treatment.padding + iconSize + treatment.gap;
  const textHeight = Math.max(...blocks.map((block) => block.height));
  const chipTop = textTop + textHeight + treatment.gap;
  const cardHeight = evenCeil((chips.some(Boolean) ? chipTop + Math.max(...chips.map((chip) => chip.height)) : textTop + textHeight) + treatment.padding);
  const gap = ARROW.gap + treatment.spacing * 6;
  const pitch = cardWidth + gap;
  return {
    width: steps.length * cardWidth + (steps.length - 1) * gap,
    height: cardHeight,
    cardWidth, cardHeight, textTop, chipTop, treatment,
    arrowY: treatment.padding + iconSize / 2,
    items: blocks.map((block, index) => ({ left: index * pitch, center: index * pitch + cardWidth / 2, block, chip: chips[index] })),
  };
}

function StepCard({ step, item, layout, color }) {
  const { treatment } = layout;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const left = item.left + treatment.padding;
  return <StyleCard x={item.left} y={0} width={layout.cardWidth} height={layout.cardHeight} color={color} treatment={treatment}>
    <Badge icon={step.icon} size={treatment.icon} x={treatment.centered ? item.center - iconSize / 2 : left} y={treatment.padding} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
    <TitleBlock titleBlock={item.block} x={treatment.centered ? item.center : left} y={layout.textTop} anchor={treatment.centered ? "middle" : "start"} />
    {item.chip ? <Pill pill={item.chip} x={treatment.centered ? item.center - item.chip.width / 2 : left} y={layout.chipTop} color={color} /> : null}
  </StyleCard>;
}

export function ArrowCardsBody({ steps, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(steps.length, { ...options, palette: options.palette || theme.colors.palette });
  const { items, cardWidth, arrowY, treatment } = layout;
  return <g>
    {items.slice(1).map((item, index) => <Connector key={index} x1={items[index].left + cardWidth + ARROW.inset} y1={arrowY} x2={item.left - ARROW.inset} y2={arrowY} lineWidth={treatment.lineWidth} dash={treatment.dash} head />)}
    {steps.map((step, index) => <StepCard key={index} step={step} item={items[index]} layout={layout} color={colors[index]} />)}
  </g>;
}
