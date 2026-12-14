import React from "react";
import { BADGE_SIZES, Badge, StyleCard, TextLines, TitleBlock, TYPE_SCALE, evenCeil, itemColors, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock } from "svgdiagram-ai/kit";

const COLUMN = Object.freeze({ minTextWidth: 132, textWidth: 164, wordCap: 300 });

export function layoutStaircase(steps, measureText, options) {
  const treatment = styleGeometry(options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const captions = steps.map((step) => wrapTitleBlock(step, { maxWidth: COLUMN.textWidth, wordCap: COLUMN.wordCap * treatment.textScale, measureText, style: styleText(options) }));
  const numbers = steps.map((_, index) => wrapLines(String(index + 1).padStart(2, "0"), { maxWidth: COLUMN.textWidth, measureText, style: TYPE_SCALE.display }));
  const textWidth = evenCeil(Math.max(COLUMN.minTextWidth, iconSize, ...captions.map((caption) => caption.width), ...numbers.map((number) => number.width)));
  const blockWidth = textWidth + treatment.padding * 2;
  const numberHeight = Math.max(...numbers.map((number) => number.height));
  const baseHeight = numberHeight + treatment.padding * 2;
  const rise = evenCeil(iconSize + treatment.gap);
  const captionHeight = Math.max(...captions.map((caption) => caption.height));
  const captionStack = iconSize + treatment.gap + captionHeight + treatment.gap;
  const height = baseHeight + (steps.length - 1) * rise + captionStack;
  const items = captions.map((caption, index) => {
    const blockHeight = baseHeight + index * rise;
    const blockTop = height - blockHeight;
    return {
      left: index * (blockWidth + treatment.gap),
      blockTop, blockHeight,
      iconTop: blockTop - captionStack,
      captionTop: blockTop - captionStack + iconSize + treatment.gap,
      caption, number: numbers[index],
    };
  });
  return { width: steps.length * blockWidth + (steps.length - 1) * treatment.gap, height, blockWidth, textWidth, captionHeight, rise, treatment, items };
}

function Step({ step, item, layout, color }) {
  const { treatment } = layout;
  const theme = useTheme();
  const neutral = treatment.options.cardFill === "neutral";
  const blockTreatment = neutral ? { ...treatment, options: { ...treatment.options, cardFill: "solid" } } : treatment;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const textX = treatment.centered ? item.left + layout.blockWidth / 2 : item.left + treatment.padding;
  const anchor = treatment.centered ? "middle" : "start";
  return <g>
    <StyleCard x={item.left} y={item.blockTop} width={layout.blockWidth} height={item.blockHeight} color={neutral ? theme.colors.edge : color} treatment={blockTreatment}>
      <TextLines textLines={item.number} x={textX} y={item.blockTop + treatment.padding} anchor={anchor} />
    </StyleCard>
    <Badge icon={step.icon} size={treatment.icon} x={roundCoordinate(treatment.centered ? textX - iconSize / 2 : textX)} y={item.iconTop} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
    <TitleBlock titleBlock={item.caption} x={textX} y={item.captionTop} anchor={anchor} />
  </g>;
}

export function StaircaseBody({ steps, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(steps.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>{steps.map((step, index) => <Step key={index} step={step} item={layout.items[index]} layout={layout} color={colors[index]} />)}</g>;
}
