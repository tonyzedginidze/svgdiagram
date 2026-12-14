import React from "react";
import {
  AXIS, Axis, Marker, StyleCard, Surface, TextLines, TitleBlock, cardShadowReach, evenCeil, itemColors, measureMatrixAxis, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// A card's text is as wide as its widest wrapped line, between minWidth and what maxWidth allows; wordCap widens it for one
// whole long word. Level names wrap to nameWidth.
const CARD = Object.freeze({ minWidth: 140, maxWidth: 200, wordCap: 440, nameWidth: 140 });
const MARKER_SIZE = "sm";

export function layoutSpectrum({ axis, levelNames, entries }, measureText, options) {
  const treatment = styleGeometry(options), text = styleText(options), shadow = cardShadowReach(options);
  const { padding, gap, textScale } = treatment;
  const stackGap = Math.round(gap / 2);
  const wordCap = CARD.wordCap * textScale;
  const levels = levelNames.map((name) => ({
    name: wrapLines(name, { style: text.description, maxWidth: CARD.nameWidth * textScale, wordCap, measureText }),
    cards: entries.filter((item) => item.position === name).map((item) => ({ block: wrapTitleBlock({ title: item.title, description: item.description }, { maxWidth: CARD.maxWidth, wordCap, measureText, style: text }) })),
  }));
  const contentWidth = evenCeil(Math.max(CARD.minWidth, ...levels.flatMap((level) => level.cards.map((card) => card.block.width))));
  const cardWidth = contentWidth + padding * 2 + shadow;
  const slotWidth = evenCeil(Math.max(cardWidth, ...levels.map((level) => level.name.width)));
  for (const level of levels) {
    for (const card of level.cards) card.height = evenCeil(padding * 2 + shadow + card.block.height);
    level.stackHeight = level.cards.reduce((sum, card) => sum + card.height, 0) + Math.max(0, level.cards.length - 1) * stackGap;
  }
  const regionHeight = Math.max(...levels.map((level) => level.stackHeight));
  const columnsWidth = levels.length * slotWidth + (levels.length - 1) * gap;
  const measuredAxis = measureMatrixAxis(axis, { minLength: columnsWidth, measureText });
  const columnsLeft = padding + (measuredAxis.length - columnsWidth) / 2;
  const regionBottom = padding + regionHeight;
  const namesTop = regionBottom + gap;
  const axisTop = namesTop + Math.max(...levels.map((level) => level.name.height)) + gap;
  levels.forEach((level, index) => {
    level.center = roundCoordinate(columnsLeft + index * (slotWidth + gap) + slotWidth / 2);
    let top = regionBottom - level.stackHeight;
    for (const card of level.cards) { card.top = top; top += card.height + stackGap; }
  });
  return { width: evenCeil(measuredAxis.length + 2 * padding), height: evenCeil(axisTop + measuredAxis.reach + padding), treatment, shadow, cardWidth, contentWidth, namesTop, axisTop, measuredAxis, levels };
}

export function SpectrumBody({ layout, options }) {
  const theme = useTheme();
  const { width, height, treatment, shadow, cardWidth, namesTop, axisTop, measuredAxis, levels } = layout;
  const colors = itemColors(levels.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <Axis axis={measuredAxis} x={treatment.padding} y={axisTop} side="bottom" />
    {levels.map((level, index) => <g key={index}>
      {level.cards.map((card, position) => <StyleCard key={position} x={level.center - cardWidth / 2} y={card.top} width={cardWidth} height={card.height} color={colors[index]} treatment={treatment}>
        <TitleBlock titleBlock={card.block} x={level.center - cardWidth / 2 + (treatment.centered ? (cardWidth - shadow) / 2 : treatment.padding)} y={card.top + treatment.padding} anchor={treatment.centered ? "middle" : "start"} />
      </StyleCard>)}
      <TextLines textLines={level.name} x={level.center} y={namesTop} anchor="middle" textColor={theme.colors.muted} />
      <Marker x={level.center} y={axisTop + AXIS.offset} size={MARKER_SIZE} color={colors[index]} backdrop={theme.colors.soft} />
    </g>)}
  </g>;
}
