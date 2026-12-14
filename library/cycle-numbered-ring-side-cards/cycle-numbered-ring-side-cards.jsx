import React from "react";
import {
  BADGE_SIZES, Badge, Connector, StyleCard, TextLines, TitleBlock, evenAngles, evenCeil, itemColors,
  measureBadgeLabel, pointOnCircle, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock, cardShadowReach,
} from "svgdiagram-ai/kit";

const NUMBER_SIZE = "md";
const CARD = Object.freeze({ textWidth: 184, wordCap: 360 });
const RING = Object.freeze({ minRadius: 100, leaderGap: 32, clearance: 4, padding: 10 });
const CENTER = Object.freeze({ textWidth: 168, wordCap: 360, gap: 16 });
const DEGREES = 180 / Math.PI;

export function layoutNumberedRing(stages, center, measureText, options) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const numberSize = BADGE_SIZES[NUMBER_SIZE].badgeSize;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const shadow = cardShadowReach(options);
  const captions = stages.map((stage) => wrapTitleBlock(stage, {
    maxWidth: CARD.textWidth * treatment.textScale, wordCap: CARD.wordCap * treatment.textScale, measureText, style,
  }));
  const textWidth = evenCeil(Math.max(...captions.map((caption) => caption.width)));
  const cardWidth = evenCeil(treatment.padding * 2 + iconSize + treatment.gap + textWidth + shadow);
  const cardHeight = evenCeil(treatment.padding * 2 + Math.max(iconSize, ...captions.map((caption) => caption.height)) + shadow);
  const angles = evenAngles(stages.length, { start: stages.length % 2 ? 0 : 180 / stages.length });
  const nodes = angles.map((angle) => ({ angle, right: angle < 180, unitY: -Math.cos(angle / DEGREES) }));
  const centerBlock = center ? wrapLines(center, {
    maxWidth: CENTER.textWidth * treatment.textScale, wordCap: CENTER.wordCap * treatment.textScale, measureText, style: style.title,
  }) : null;
  const centerRadius = centerBlock ? Math.hypot(centerBlock.width / 2, centerBlock.height / 2) + CENTER.gap + numberSize / 2 : 0;
  let radius = Math.max(RING.minRadius, centerRadius);
  for (const right of [false, true]) {
    const column = nodes.filter((node) => node.right === right).sort((a, b) => a.unitY - b.unitY);
    for (let index = 1; index < column.length; index++) {
      radius = Math.max(radius, (cardHeight + treatment.gap) / (column[index].unitY - column[index - 1].unitY));
    }
  }
  radius = evenCeil(radius);
  const reach = radius + numberSize / 2 + RING.leaderGap;
  const cx = RING.padding + cardWidth + reach;
  const points = nodes.map((node) => ({ ...node, point: pointOnCircle({ cx, cy: 0, radius, angle: node.angle }) }));
  const top = Math.min(-radius - numberSize / 2, ...points.map(({ point }) => point[1] - cardHeight / 2));
  const bottom = Math.max(radius + numberSize / 2, ...points.map(({ point }) => point[1] + cardHeight / 2));
  const cy = evenCeil(RING.padding - top);
  const items = points.map((node, index) => {
    const [x, y] = [node.point[0], roundCoordinate(node.point[1] + cy)];
    const cardX = node.right ? cx + reach : RING.padding;
    const direction = node.right ? 1 : -1;
    return {
      x, y, angle: node.angle, right: node.right, cardX, cardY: y - cardHeight / 2,
      caption: captions[index], number: measureBadgeLabel(String(index + 1), { size: NUMBER_SIZE, measureText }),
      leader: { x1: x + direction * (numberSize / 2 + RING.clearance), y1: y,
        x2: node.right ? cardX - RING.clearance : cardX + cardWidth + RING.clearance, y2: y },
    };
  });
  return {
    treatment, radius, cx, cy, cardWidth, cardHeight, shadow, iconSize, numberSize, textWidth, centerBlock, items,
    arcGap: 2 * Math.asin((numberSize / 2 + RING.clearance) / (2 * radius)) * DEGREES,
    width: evenCeil(cx * 2), height: evenCeil(bottom + cy + RING.padding),
  };
}

export function NumberedRingBody({ stages, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(stages.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette ?? theme.colors.palette });
  const { treatment, items, numberSize, iconSize, centerBlock } = layout;
  return <g>
    {items.map((item, index) => <Connector key={`arc-${index}`} route="arc" arc={{
      cx: layout.cx, cy: layout.cy, radius: layout.radius,
      start: item.angle + layout.arcGap, end: (items[index + 1]?.angle ?? items[0].angle + 360) - layout.arcGap,
    }} lineWidth={treatment.lineWidth} dash={treatment.dash} head />)}
    {centerBlock && <TextLines textLines={centerBlock} x={layout.cx} y={layout.cy - centerBlock.height / 2} anchor="middle" />}
    {items.map((item, index) => {
      const contentCenterY = item.y - layout.shadow / 2;
      const textX = item.cardX + treatment.padding + iconSize + treatment.gap;
      return <g key={index}>
        <Connector {...item.leader} lineWidth={treatment.lineWidth} dash={treatment.dash} />
        <Badge label={item.number} size={NUMBER_SIZE} x={item.x - numberSize / 2} y={item.y - numberSize / 2}
          radius="full" shell={false} color={colors[index]} variant="solid" />
        <StyleCard x={item.cardX} y={item.cardY} width={layout.cardWidth} height={layout.cardHeight} color={colors[index]} treatment={treatment}>
          <Badge icon={stages[index].icon} size={treatment.icon} x={item.cardX + treatment.padding} y={contentCenterY - iconSize / 2}
            color={colors[index]} shape={treatment.iconShape} radius={treatment.iconRadius} shell={treatment.shell} />
          <TitleBlock titleBlock={item.caption} x={treatment.centered ? textX + layout.textWidth / 2 : textX}
            y={contentCenterY - item.caption.height / 2} anchor={treatment.centered ? "middle" : "start"} />
        </StyleCard>
      </g>;
    })}
  </g>;
}
