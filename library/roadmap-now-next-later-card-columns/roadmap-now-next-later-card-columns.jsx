import React from "react";
import { englishLabels, BADGE_SIZES, Badge, Pill, STATUS_TONES, StyleCard, TitleBlock, evenCeil, itemColors, measurePill, roundCoordinate, styleGeometry, styleText, useTheme, wrapTitleBlock } from "svgdiagram-ai/kit";

export const HORIZONS = Object.freeze([
  Object.freeze({ id: "now", label: "Now", icon: "tabler:bolt" }),
  Object.freeze({ id: "next", label: "Next", icon: "tabler:arrow-right" }),
  Object.freeze({ id: "later", label: "Later", icon: "tabler:hourglass" }),
]);
export const HORIZON_IDS = Object.freeze(HORIZONS.map(({ id }) => id));

// The shared content width expands for whole long words and one-line status pills.
const COLUMN = Object.freeze({ textWidth: 220, wordCap: 360, pillGap: 10 });

export function layoutNowNextLater({ items, notes }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const badgeSize = BADGE_SIZES[treatment.icon].badgeSize;
  const measureBlock = (item) => wrapTitleBlock(item, { maxWidth: COLUMN.textWidth, wordCap: COLUMN.wordCap * treatment.textScale, measureText, style });
  const cards = items.map((item) => ({ block: measureBlock(item), pill: item.status === undefined ? null : measurePill(item.status, { dot: true, measureText }), tone: item.tone, horizon: item.horizon }));
  const headers = HORIZONS.map((horizon) => measureBlock({ title: localize(horizon.label), description: notes?.[horizon.id] }));
  const contentWidth = evenCeil(Math.max(badgeSize, ...cards.map((card) => Math.max(card.block.width, card.pill?.width ?? 0)), ...headers.map((header) => header.width)));
  const columnWidth = contentWidth + treatment.padding * 2;
  const headerHeight = evenCeil(treatment.padding * 2 + badgeSize + treatment.gap + Math.max(...headers.map((header) => header.height)));
  const cardHeight = evenCeil(treatment.padding * 2 + Math.max(...cards.map((card) => card.block.height + (card.pill ? COLUMN.pillGap + card.pill.height : 0))));
  const columns = HORIZONS.map((horizon, index) => ({
    horizon, left: index * (columnWidth + treatment.gap), header: headers[index],
    cards: cards.filter((card) => card.horizon === horizon.id).map((card, row) => ({ ...card, top: headerHeight + treatment.gap + row * (cardHeight + treatment.gap) })),
  }));
  return { width: columnWidth * HORIZONS.length + treatment.gap * (HORIZONS.length - 1), height: Math.max(...columns.map((column) => column.cards.at(-1).top + cardHeight)), columnWidth, contentWidth, headerHeight, cardHeight, columns, treatment };
}

function HorizonColumn({ column, layout, color }) {
  const { treatment, columnWidth } = layout;
  const badgeSize = BADGE_SIZES[treatment.icon].badgeSize;
  const textX = column.left + (treatment.centered ? columnWidth / 2 : treatment.padding);
  const anchor = treatment.centered ? "middle" : "start";
  return <g>
    <StyleCard x={column.left} y={0} width={columnWidth} height={layout.headerHeight} color={color} treatment={treatment}>
      <Badge icon={column.horizon.icon} size={treatment.icon} x={roundCoordinate(column.left + (treatment.centered ? (columnWidth - badgeSize) / 2 : treatment.padding))} y={treatment.padding} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
      <TitleBlock titleBlock={column.header} x={textX} y={treatment.padding + badgeSize + treatment.gap} anchor={anchor} />
    </StyleCard>
    {column.cards.map((card, index) => <StyleCard key={index} x={column.left} y={card.top} width={columnWidth} height={layout.cardHeight} color={color} treatment={treatment}>
      <TitleBlock titleBlock={card.block} x={textX} y={card.top + treatment.padding} anchor={anchor} />
      {card.pill && <Pill pill={card.pill} x={roundCoordinate(column.left + (treatment.centered ? (columnWidth - card.pill.width) / 2 : treatment.padding))} y={card.top + layout.cardHeight - treatment.padding - card.pill.height} color={STATUS_TONES[card.tone]} />}
    </StyleCard>)}
  </g>;
}

export function NowNextLaterBody({ layout, options }) {
  const theme = useTheme();
  const colors = itemColors(HORIZONS.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>{layout.columns.map((column, index) => <HorizonColumn key={column.horizon.id} column={column} layout={layout} color={colors[index]} />)}</g>;
}
