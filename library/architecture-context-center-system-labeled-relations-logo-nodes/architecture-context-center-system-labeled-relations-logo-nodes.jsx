import React from "react";
import {
  BADGE_SIZES, Badge, LABEL_GAP, StyleCard, StyleLink, StyleNodeCard, TitleBlock, cardShadowReach, evenCeil, itemColors, labelledLink, measureNodeCards, measurePill,
  roundCoordinate, styleGeometry, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The system sits in a bar as wide as the wider of its two rows; each actor or external stands on one vertical link at
// its own center x, with its relation on a pill centered on that link.

const NODE_TEXT = Object.freeze({ minWidth: 96, maxWidth: 144, wordCap: 400 });
const SYSTEM_TEXT = Object.freeze({ maxWidth: 260, wordCap: 400 });
// The system's icon is one size larger than the satellites' icons.
const SYSTEM_ICON = Object.freeze({ md: "lg", lg: "xl", xl: "xl" });
// cardGap: the least space between neighboring cards of a row; pillMargin: the least space between neighboring pills;
// clearance: between a link's end and the card or bar it meets; segment: the least length of line left on each side of a pill.
const LINK = Object.freeze({ cardGap: 24, pillMargin: 12, clearance: 6, segment: 20 });

// Lays out the system between its actors above and its externals below. actors: { label, description?, icon, relation }
// in order; externals: the same plus inbound? (the link points toward the system); system: { label, description?, icon }.
export function layoutContext({ system, actors, externals }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options);
  const reach = cardShadowReach(options);
  const satellites = [...actors, ...externals].map((satellite, at) => ({ ...satellite, id: String(at) }));
  const { blocks, width: nodeWidth, height: nodeHeight } = measureNodeCards(satellites, { measureText, options, text: NODE_TEXT });
  const cardWidth = nodeWidth - reach, cardHeight = nodeHeight - reach;
  const pills = satellites.map(satellite => measurePill(satellite.relation, { measureText }));
  const pillHeight = pills[0].height;
  const widestPill = Math.max(...pills.map(pill => pill.width));
  const pitch = evenCeil(Math.max(cardWidth + LINK.cardGap, widestPill + LINK.pillMargin));
  const rowWidth = (count) => (count - 1) * pitch + cardWidth;

  const systemIcon = SYSTEM_ICON[treatment.icon];
  const iconSize = BADGE_SIZES[systemIcon].badgeSize;
  const titleBlock = wrapTitleBlock({ title: system.label, description: system.description }, { maxWidth: SYSTEM_TEXT.maxWidth, wordCap: SYSTEM_TEXT.wordCap * treatment.textScale, measureText, style });
  const contentWidth = iconSize + treatment.gap + titleBlock.width;
  const barWidth = evenCeil(Math.max(rowWidth(actors.length), rowWidth(externals.length), contentWidth + treatment.padding * 2));
  const barHeight = evenCeil(Math.max(iconSize, titleBlock.height) + treatment.padding * 2);

  const linkGap = reach + LINK.clearance * 2 + LABEL_GAP * 2 + pillHeight + LINK.segment * 2;
  const barY = cardHeight + linkGap;
  const externalsY = barY + barHeight + linkGap;

  const row = (items, offset, y, linkOf) => items.map((item, at) => {
    const x = Math.round((barWidth - rowWidth(items.length)) / 2) + at * pitch;
    const linkX = x + cardWidth / 2;
    const [from, to] = linkOf(item);
    const pillY = roundCoordinate((from + to) / 2);
    return { card: { x, y }, ...labelledLink([[linkX, from], [linkX, to]], { x: linkX, y: pillY }, pills[offset + at]) };
  });
  const barBottom = barY + barHeight + reach + LINK.clearance;
  const above = row(actors, 0, 0, () => [cardHeight + reach + LINK.clearance, barY - LINK.clearance]);
  const below = row(externals, actors.length, externalsY, ({ inbound }) => inbound ? [externalsY - LINK.clearance, barBottom] : [barBottom, externalsY - LINK.clearance]);

  return {
    width: barWidth + reach,
    height: externalsY + nodeHeight,
    nodeWidth, nodeHeight, reach, blocks, treatment, titleBlock, systemIcon, iconSize, contentWidth,
    bar: { x: 0, y: barY, width: barWidth + reach, height: barHeight + reach },
    satellites: [...above, ...below],
  };
}

// Draws a layout from layoutContext: the links with their relations, the bar of the system, and the cards, one color
// each from the item colors (the system first, then the actors, then the externals).
export function ContextBody({ system, actors, externals, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(1 + actors.length + externals.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette || theme.colors.palette });
  const { treatment, bar, titleBlock, iconSize, contentWidth, reach } = layout;
  const iconX = bar.x + Math.round((bar.width - reach - contentWidth) / 2);
  const centerY = bar.y + (bar.height - reach) / 2;
  return <g>
    {layout.satellites.map(({ routes, label }, at) => <StyleLink key={at} routes={routes} label={label} treatment={treatment} />)}
    <StyleCard {...bar} color={colors[0]} treatment={treatment}>
      <Badge icon={system.icon} size={layout.systemIcon} x={iconX} y={centerY - iconSize / 2} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={colors[0]} />
      <TitleBlock titleBlock={titleBlock} x={iconX + iconSize + treatment.gap} y={roundCoordinate(centerY - titleBlock.height / 2)} />
    </StyleCard>
    {[...actors, ...externals].map((node, at) => <StyleNodeCard key={at} icon={node.icon} titleBlock={layout.blocks.get(String(at))} {...layout.satellites[at].card} width={layout.nodeWidth} height={layout.nodeHeight} color={colors[1 + at]} treatment={treatment} />)}
  </g>;
}
