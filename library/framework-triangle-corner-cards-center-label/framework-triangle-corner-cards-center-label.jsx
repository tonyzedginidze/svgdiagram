import React from "react";
import { BADGE_SIZES, Badge, Connector, Marker, Pill, StyleCard, TitleBlock, cardShadowReach, evenCeil, itemColors, markerExtent, measurePill, roundCoordinate, styleGeometry, styleText, useTheme, wrapTitleBlock } from "svgdiagram-ai/kit";

const CARD = Object.freeze({ width: 210, minWidth: 150, wordCap: 420 });
const TRIANGLE = Object.freeze({ minHalfBase: 112, minHeight: 128, markerSize: "sm" });

export function layoutTriangle(poles, center, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options);
  const shadow = cardShadowReach(options);
  const blocks = poles.map(pole => wrapTitleBlock(pole, { maxWidth: CARD.width * treatment.textScale, wordCap: CARD.wordCap * treatment.textScale, measureText, style }));
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const cardWidth = evenCeil(Math.max(CARD.minWidth, ...blocks.map(block => block.width)) + treatment.padding * 2);
  const cardHeight = evenCeil(iconSize + treatment.gap + Math.max(...blocks.map(block => block.height)) + treatment.padding * 2);
  const centerPill = measurePill(center, { measureText });
  const extent = markerExtent(TRIANGLE.markerSize);
  const triangleHeight = evenCeil(Math.max(TRIANGLE.minHeight, centerPill.height + treatment.gap * 5));
  const labelFraction = 2 / 3 - (centerPill.height / 2 + treatment.gap) / triangleHeight;
  const halfBase = evenCeil(Math.max(TRIANGLE.minHalfBase, (cardWidth + shadow + treatment.gap) / 2, (centerPill.width / 2 + treatment.gap) / labelFraction));
  const width = evenCeil(halfBase * 2 + cardWidth + shadow);
  const cx = (width - shadow) / 2;
  const apexY = cardHeight + shadow + treatment.gap + extent;
  const baseY = apexY + triangleHeight;
  const lowerY = baseY + extent + treatment.gap;
  const vertices = [[cx, apexY], [cx - halfBase, baseY], [cx + halfBase, baseY]];
  const cards = [{ x: cx - cardWidth / 2, y: 0 }, { x: cx - halfBase - cardWidth / 2, y: lowerY }, { x: cx + halfBase - cardWidth / 2, y: lowerY }];
  const lines = vertices.map((from, index) => {
    const to = vertices[(index + 1) % 3];
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const dx = (to[0] - from[0]) / length * extent, dy = (to[1] - from[1]) / length * extent;
    return { x1: roundCoordinate(from[0] + dx), y1: roundCoordinate(from[1] + dy), x2: roundCoordinate(to[0] - dx), y2: roundCoordinate(to[1] - dy) };
  });
  return { width, height: lowerY + cardHeight + shadow, cardWidth, cardHeight, cards, vertices, lines, blocks, treatment, shadow, iconSize, centerPill, centerX: cx - centerPill.width / 2, centerY: roundCoordinate(apexY + triangleHeight * 2 / 3 - centerPill.height / 2) };
}

export function TriangleBody({ layout, poles, options }) {
  const theme = useTheme();
  const colors = itemColors(3, { ...options, palette: options.palette || theme.colors.palette });
  const { treatment, cardWidth, cardHeight, iconSize } = layout;
  return <g>
    {layout.lines.map((line, index) => <Connector key={index} {...line} lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    {layout.vertices.map(([x, y], index) => <Marker key={index} x={x} y={y} size={TRIANGLE.markerSize} color={colors[index]} />)}
    <Pill pill={layout.centerPill} x={layout.centerX} y={layout.centerY} variant="tint" color={theme.colors.muted} />
    {layout.cards.map(({ x, y }, index) => <StyleCard key={index} x={x} y={y} width={cardWidth + layout.shadow} height={cardHeight + layout.shadow} treatment={treatment} color={colors[index]}>
      <Badge icon={poles[index].icon} x={x + (cardWidth - iconSize) / 2} y={y + treatment.padding} size={treatment.icon} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={colors[index]} />
      <TitleBlock titleBlock={layout.blocks[index]} x={treatment.centered ? x + cardWidth / 2 : x + treatment.padding} y={y + treatment.padding + iconSize + treatment.gap} anchor={treatment.centered ? "middle" : "start"} />
    </StyleCard>)}
  </g>;
}
