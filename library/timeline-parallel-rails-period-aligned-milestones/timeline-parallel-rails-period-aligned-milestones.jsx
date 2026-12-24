import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Connector, Marker, StyleCard, StyleNodeCard, Surface, TextLines, TitleBlock, TYPE_SCALE,
  cardShadowReach, evenCeil, itemColors, markerExtent, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const LANE = Object.freeze({ minWidth: 96, maxWidth: 160, wordCap: 360 });
const PERIOD = Object.freeze({ minWidth: 140, maxWidth: 180, wordCap: 300 });
const CARD = Object.freeze({ minText: 80, maxText: 170, wordCap: 380 });
const CONTEXT = "Equal-width periods; stacked cards share one position.";

export function layoutTimelineParallelRails({ laneLabel, lanes, periods, milestones }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options), shadow = cardShadowReach(options);
  const { padding, gap, textScale, centered } = treatment;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const reach = markerExtent(options.markerSize, options.markerKind);
  const names = lanes.map(name => wrapLines(name, { style: style.title, maxWidth: LANE.maxWidth * textScale, wordCap: LANE.wordCap * textScale, measureText }));
  const axis = wrapLines(laneLabel, { style: TYPE_SCALE.smallStrong, maxWidth: LANE.maxWidth, wordCap: LANE.wordCap, measureText });
  const headers = periods.map(name => wrapLines(name, { style: TYPE_SCALE.smallStrong, maxWidth: PERIOD.maxWidth, wordCap: PERIOD.wordCap, measureText }));
  const measured = milestones.map((milestone, index) => {
    const block = wrapTitleBlock(milestone, { style, maxWidth: CARD.maxText * textScale, wordCap: CARD.wordCap * textScale, measureText });
    const contentWidth = milestone.icon ? centered ? Math.max(iconSize, block.width) : iconSize + gap + block.width : block.width;
    const contentHeight = milestone.icon ? centered ? iconSize + gap + block.height : Math.max(iconSize, block.height) : block.height;
    return { ...milestone, index, block, contentWidth, height: evenCeil(contentHeight + padding * 2 + shadow) };
  });
  const cardWidth = evenCeil(Math.max(CARD.minText, ...measured.map(card => card.contentWidth)) + padding * 2 + shadow);
  const laneWidth = evenCeil(Math.max(LANE.minWidth, axis.width, ...names.map(name => name.width)));
  const columnWidth = evenCeil(Math.max(PERIOD.minWidth, cardWidth + gap, ...headers.map(header => header.width + gap)));
  const gridLeft = padding + laneWidth + gap;
  const headerHeight = Math.max(axis.height, ...headers.map(header => header.height));
  const gridTop = padding + headerHeight + gap;
  const width = gridLeft + periods.length * columnWidth + padding;
  const centers = periods.map((_, index) => gridLeft + (index + .5) * columnWidth);
  let cursor = gridTop;
  const laneLayouts = lanes.map((name, laneIndex) => {
    const cells = periods.map((period, periodIndex) => ({ period, periodIndex, x: centers[periodIndex], cards: measured.filter(card => card.lane === name && card.period === period) }));
    const railY = cursor + Math.max(names[laneIndex].height / 2, reach);
    const stackTop = railY + reach + gap;
    const stacks = cells.map(cell => {
      let top = stackTop;
      const cards = cell.cards.map(card => {
        const placed = { ...card, x: cell.x - cardWidth / 2, y: top, width: cardWidth };
        top += card.height + gap / 2;
        return placed;
      });
      return { ...cell, cards, bottom: cards.length ? top - gap / 2 : stackTop };
    });
    const bottom = Math.max(railY + names[laneIndex].height / 2, ...stacks.map(cell => cell.bottom));
    const result = { name, nameBlock: names[laneIndex], railY, cells: stacks, top: cursor, bottom };
    cursor = bottom + gap * 2;
    return result;
  });
  const gridBottom = laneLayouts.at(-1).bottom;
  const context = wrapLines(localize(CONTEXT), { style: TYPE_SCALE.small, maxWidth: width - padding * 2, measureText });
  const contextTop = gridBottom + gap;
  return { width, height: contextTop + context.height + padding, treatment, shadow, reach, axis, headers, headerHeight,
    laneWidth, cardWidth, columnWidth, gridLeft, gridTop, gridBottom, centers, lanes: laneLayouts, context, contextTop };
}

export function ParallelRailsBody({ lanes, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(lanes.length, { ...options, palette: options.palette || theme.colors.palette });
  const { treatment, shadow, reach } = layout;
  const { padding, centered } = treatment;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <TextLines textLines={layout.axis} x={padding} y={padding + (layout.headerHeight - layout.axis.height) / 2} />
    {layout.headers.map((header, index) => <TextLines key={index} textLines={header} x={layout.centers[index]} y={padding + (layout.headerHeight - header.height) / 2} anchor="middle" />)}
    {layout.centers.map((x, index) => <Connector key={index} x1={x} x2={x} y1={layout.gridTop} y2={layout.gridBottom} lineWidth={1} dash="dotted" lineOpacity={.5} />)}
    {layout.lanes.map((lane, index) => <g key={lane.name}>
      <TextLines textLines={lane.nameBlock} x={padding} y={lane.railY - lane.nameBlock.height / 2} />
      <Connector x1={layout.gridLeft} x2={layout.width - padding} y1={lane.railY} y2={lane.railY} lineWidth={treatment.lineWidth} dash={treatment.dash} />
      {lane.cells.filter(cell => cell.cards.length).map(cell => <g key={cell.period}>
        <Connector x1={cell.x} x2={cell.x} y1={lane.railY + reach} y2={cell.cards[0].y} lineWidth={treatment.lineWidth} />
        <Marker x={cell.x} y={lane.railY} size={options.markerSize} kind={options.markerKind} color={colors[index]} backdrop={theme.colors.soft} />
        {cell.cards.map(card => card.icon
          ? <StyleNodeCard key={card.index} icon={card.icon} titleBlock={card.block} x={card.x} y={card.y} width={card.width} height={card.height} color={colors[index]} treatment={treatment} />
          : <StyleCard key={card.index} x={card.x} y={card.y} width={card.width} height={card.height} color={colors[index]} treatment={treatment}>
            <TitleBlock titleBlock={card.block} x={card.x + (centered ? (card.width - shadow) / 2 : padding)} y={card.y + (card.height - shadow - card.block.height) / 2} anchor={centered ? "middle" : "start"} />
          </StyleCard>)}
      </g>)}
    </g>)}
    <TextLines textLines={layout.context} x={padding} y={layout.contextTop} />
  </g>;
}
