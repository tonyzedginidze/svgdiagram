import React from "react";
import {
  BADGE_SIZES, Badge, Divider, Rating, StyleCard, TextLines,
  evenCeil, itemColors, ratingDimensions, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

export const MAX_RATING = 5;
// Column widths follow their widest label, with room for real compound words.
const COLUMN = Object.freeze({ minWidth: 100, maxWidth: 160, wordCap: 360 });
// Criterion rows share a pitch across the label column and every option card.
const ROW = Object.freeze({ minHeight: 40, padding: 10 });

export function layoutScorecard({ cards, criteria, totals }, measureText, options) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const wrap = (text) => wrapLines(text, { style: style.title, maxWidth: COLUMN.maxWidth, wordCap: COLUMN.wordCap * treatment.textScale, measureText });
  const labels = criteria.map(({ name }) => wrap(name));
  const names = cards.map(({ name }) => wrap(name));
  const totalBlocks = totals?.map((total) => wrap(`${total}/${criteria.length * MAX_RATING}`));
  const dots = ratingDimensions(MAX_RATING);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const labelWidth = evenCeil(Math.max(COLUMN.minWidth, ...labels.map(({ width }) => width)) + treatment.padding * 2);
  const cardWidth = evenCeil(Math.max(COLUMN.minWidth, dots.width, iconSize, ...names.map(({ width }) => width), ...(totalBlocks ?? []).map(({ width }) => width)) + treatment.padding * 2);
  const nameTop = treatment.padding + iconSize + treatment.gap;
  const rowStart = nameTop + Math.max(...names.map(({ height }) => height)) + treatment.gap;
  const rowHeight = evenCeil(Math.max(ROW.minHeight, dots.height, ...labels.map(({ height }) => height)) + ROW.padding * 2 + treatment.spacing * 2);
  const rows = labels.map((label, index) => ({ label, top: rowStart + index * rowHeight, center: rowStart + index * rowHeight + rowHeight / 2 }));
  const totalRule = rowStart + rows.length * rowHeight;
  const totalTop = totalRule + treatment.gap;
  const height = evenCeil((totalBlocks ? totalTop + Math.max(...totalBlocks.map(({ height }) => height)) : totalRule) + treatment.padding);
  const firstCard = labelWidth + treatment.gap;
  return {
    treatment, names, labels, rows, dots, iconSize, nameTop, rowStart, totalRule, totalTop, totalBlocks, labelWidth, cardWidth,
    cardX: cards.map((_, index) => firstCard + index * (cardWidth + treatment.gap)),
    width: firstCard + cards.length * cardWidth + (cards.length - 1) * treatment.gap,
    height,
  };
}

function OptionCard({ card, index, criteria, layout, accent }) {
  const { treatment, cardWidth, iconSize } = layout;
  const x = layout.cardX[index];
  const left = x + treatment.padding;
  const center = x + cardWidth / 2;
  const textX = treatment.centered ? center : left;
  const anchor = treatment.centered ? "middle" : "start";
  const ratingColor = treatment.options.cardFill === "solid" ? textOn(accent) : accent;
  return <StyleCard x={x} y={0} width={cardWidth} height={layout.height} color={accent} treatment={treatment}>
    <Badge icon={card.icon} size={treatment.icon} x={treatment.centered ? center - iconSize / 2 : left} y={treatment.padding} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={accent} />
    <TextLines textLines={layout.names[index]} x={textX} y={layout.nameTop} anchor={anchor} />
    {layout.rows.map((row, rowIndex) => <g key={rowIndex}>
      <Divider x={left} y={row.top} length={cardWidth - treatment.padding * 2} />
      <Rating score={criteria[rowIndex].ratings[index]} scale={MAX_RATING} x={treatment.centered ? center - layout.dots.width / 2 : left} y={row.center - layout.dots.height / 2} color={ratingColor} emptyStyle="outline" />
    </g>)}
    {layout.totalBlocks && <g>
      <Divider x={left} y={layout.totalRule} length={cardWidth - treatment.padding * 2} />
      <TextLines textLines={layout.totalBlocks[index]} x={textX} y={layout.totalTop} anchor={anchor} />
    </g>}
  </StyleCard>;
}

export function ScorecardBody({ cards, criteria, layout, options }) {
  const theme = useTheme();
  const accents = itemColors(cards.length, { ...options, palette: options.palette || theme.colors.palette });
  const { treatment, labelWidth, rows } = layout;
  const labelTop = layout.rowStart;
  const labelBottom = layout.totalRule;
  const labelTreatment = { ...treatment, options: { ...treatment.options, cardFill: "neutral" } };
  return <g>
    <StyleCard x={0} y={labelTop} width={labelWidth} height={labelBottom - labelTop} treatment={labelTreatment}>
      {rows.map(({ label, top, center }, index) => <g key={index}>
        {index > 0 && <Divider x={treatment.padding} y={top} length={labelWidth - treatment.padding * 2} />}
        <TextLines textLines={label} x={treatment.centered ? labelWidth / 2 : treatment.padding} y={center - label.height / 2} anchor={treatment.centered ? "middle" : "start"} />
      </g>)}
    </StyleCard>
    {cards.map((card, index) => <OptionCard key={index} card={card} index={index} criteria={criteria} layout={layout} accent={accents[index]} />)}
  </g>;
}
