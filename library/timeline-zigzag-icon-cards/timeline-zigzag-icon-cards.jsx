import React from "react";
import {
  BADGE_SIZES, accentPaint, styleGeometry, styleText, StyleCard, Badge, Connector, Marker, Pill, TitleBlock, evenCeil, itemColors, markerExtent, measurePill, useTheme,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

const DATE_SIZE = "sm";
const LINE = Object.freeze({ overhang: 24, arrowReach: 38 });
const DATE_GAP = 6;

function cardTreatment(options) {
  const geometry = styleGeometry(options);
  return { ...geometry, minWidth: 148, maxWidth: 196, wordCap: 240 * geometry.textScale, paddingX: geometry.padding, gapBelowBadge: geometry.gap - 4, paddingBottom: geometry.padding, sameSideGap: geometry.gap + 24, badge: geometry.icon, badgeRadius: geometry.iconRadius, marker: options.markerSize, kind: options.markerKind, stemDash: geometry.dash, datedGap: geometry.gap + 32, gap: geometry.gap + 20 };
}

export function layoutTimeline(milestones, measureText, options) {
  const CARD = cardTreatment(options);
  const badgeSize = BADGE_SIZES[CARD.badge].badgeSize;
  const markerReach = markerExtent(CARD.marker, CARD.kind);
  const textWidth = { maxWidth: CARD.maxWidth - CARD.paddingX * 2, wordCap: CARD.wordCap };
  const blocks = milestones.map(({ title, description }) => wrapTitleBlock({ title, description }, { ...textWidth, measureText, style: styleText(options) }));
  const cardWidth = evenCeil(Math.max(CARD.minWidth, ...blocks.map((block) => block.width + CARD.paddingX * 2)));
  const pitch = (cardWidth + CARD.sameSideGap) / 2;
  const dates = milestones.map((milestone) => (milestone.date ? measurePill(milestone.date, { size: DATE_SIZE, measureText }) : null));
  const textHeight = Math.max(...blocks.map((block) => block.height));
  const cardHeight = badgeSize / 2 + CARD.gapBelowBadge + textHeight + CARD.paddingBottom;
  const gap = dates.some(Boolean) ? CARD.datedGap : CARD.gap;
  const topCard = badgeSize / 2;
  const line = topCard + cardHeight + gap;
  const bottomCard = line + gap + badgeSize / 2;
  const first = cardWidth / 2;
  const items = milestones.map((_, index) => {
    const above = index % 2 === 0;
    return { x: first + index * pitch, above, cardTop: above ? topCard : bottomCard, block: blocks[index], date: dates[index] };
  });
  const last = items.at(-1).x;
  return {
    width: last + cardWidth / 2,
    height: bottomCard + cardHeight,
    line,
    lineStart: first - LINE.overhang,
    lineEnd: last + LINE.arrowReach,
    cardWidth,
    treatment: CARD,
    badgeSize,
    markerReach,
    cardHeight,
    textHeight,
    items,
  };
}

function MilestoneCard({ milestone, item, layout, color }) {
  const { treatment: CARD, badgeSize } = layout;
  const left = item.x - layout.cardWidth / 2;
  const textTop = item.cardTop + badgeSize / 2 + CARD.gapBelowBadge + (layout.textHeight - item.block.height) / 2;
  return (
    <g>
      <StyleCard x={left} y={item.cardTop} width={layout.cardWidth} height={layout.cardHeight} color={color} treatment={CARD}>
      <Badge icon={milestone.icon} size={CARD.badge} x={item.x - badgeSize / 2} y={item.cardTop - badgeSize / 2} radius={CARD.badgeRadius} shape={CARD.iconShape} shell={CARD.shell} color={color} />
      <TitleBlock titleBlock={item.block} x={CARD.centered ? item.x : left + CARD.paddingX} y={textTop} anchor={CARD.centered ? "middle" : "start"} />
      </StyleCard>
    </g>
  );
}

function Milestone({ milestone, item, layout, color }) {
  const { treatment: CARD, badgeSize, markerReach } = layout;
  const cardEdge = item.above ? item.cardTop + layout.cardHeight : item.cardTop - badgeSize / 2;
  const markerEdge = item.above ? layout.line - markerReach : layout.line + markerReach;
  const { date } = item;
  const dateTop = date && (item.above ? layout.line + markerReach + DATE_GAP : layout.line - markerReach - DATE_GAP - date.height);
  return (
    <g>
      <Connector x1={item.x} y1={cardEdge} x2={item.x} y2={markerEdge} lineWidth={CARD.lineWidth} dash={CARD.stemDash} />
      <Marker x={item.x} y={layout.line} size={CARD.marker} kind={CARD.kind} color={accentPaint(color, "outline", useTheme()).icon} />
      {date ? <Pill pill={date} x={item.x - date.width / 2} y={dateTop} color={color} /> : null}
      <MilestoneCard milestone={milestone} item={item} layout={layout} color={color} />
    </g>
  );
}

export function TimelineBody({ milestones, layout, options }) {
  const { palette } = useTheme().colors;
  const colors = itemColors(milestones.length, { ...options, palette: options.palette || palette });
  const { line, lineStart, lineEnd } = layout;
  return (
    <g>
      <Connector x1={lineStart} y1={line} x2={lineEnd} y2={line} cap="round" lineWidth={layout.treatment.lineWidth} dash={layout.treatment.dash} head />
      {milestones.map((milestone, index) => (
        <Milestone key={index} milestone={milestone} item={layout.items[index]} layout={layout} color={colors[index]} />
      ))}
    </g>
  );
}
