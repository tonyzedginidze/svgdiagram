import React from "react";
import { Axis, BADGE_SIZES, BULLET, BULLET_GEOMETRY, Badge, Bullet, StyleCard, Surface, TextLines, TitleBlock, evenCeil, itemColors, measureMatrixAxis, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock, cardShadowReach } from "svgdiagram-ai/kit";

export const QUADRANT_POSITIONS = Object.freeze(["top-left", "top-right", "bottom-left", "bottom-right"]);
const CARD = Object.freeze({ textWidth: 280, wordCap: 560 });
const POINT = Object.freeze({ indent: BULLET_GEOMETRY.dot.width + BULLET.gap, gap: 10 });
const OUTER = 8;

export function layoutQuadrantMatrix({ xAxis, yAxis, quadrants }, measureText, options) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const shadow = cardShadowReach(options);
  const measured = quadrants.map(quadrant => {
    const title = wrapTitleBlock({ title: quadrant.title, description: quadrant.description }, { maxWidth: CARD.textWidth, wordCap: CARD.wordCap * treatment.textScale, measureText, style });
    const points = quadrant.points.map(point => wrapLines(point, { maxWidth: CARD.textWidth - POINT.indent, wordCap: CARD.wordCap - POINT.indent, measureText, style: style.description }));
    const headerWidth = treatment.centered ? Math.max(iconSize, title.width) : iconSize + treatment.gap + title.width;
    const headerHeight = treatment.centered ? iconSize + treatment.gap + title.height : Math.max(iconSize, title.height);
    const pointHeight = points.reduce((sum, point) => sum + point.height, 0) + POINT.gap * (points.length - 1);
    return { title, points, headerWidth, headerHeight, contentWidth: Math.max(headerWidth, ...points.map(point => point.width + POINT.indent)), height: headerHeight + treatment.gap + pointHeight + treatment.padding * 2 + shadow };
  });
  const minCardWidth = evenCeil(Math.max(...measured.map(card => card.contentWidth)) + treatment.padding * 2 + shadow);
  const minRows = [0, 2].map(first => evenCeil(Math.max(measured[first].height, measured[first + 1].height)));
  const horizontal = measureMatrixAxis(xAxis, { minLength: minCardWidth * 2 + treatment.gap + treatment.padding * 2, measureText });
  const vertical = measureMatrixAxis(yAxis, { minLength: minRows[0] + minRows[1] + treatment.gap + treatment.padding * 2, measureText });
  const cardWidth = (horizontal.length - treatment.gap - treatment.padding * 2) / 2;
  const extraHeight = vertical.length - minRows[0] - minRows[1] - treatment.gap - treatment.padding * 2;
  const rowHeights = minRows.map(height => height + extraHeight / 2);
  const grid = { left: vertical.reach + OUTER, top: OUTER, width: horizontal.length, height: vertical.length };
  const cells = measured.map((card, index) => ({ ...card, x: grid.left + treatment.padding + (index % 2) * (cardWidth + treatment.gap), y: grid.top + treatment.padding + (index > 1 ? rowHeights[0] + treatment.gap : 0), height: rowHeights[Math.floor(index / 2)] }));
  return { width: grid.left + grid.width + OUTER, height: grid.top + grid.height + horizontal.reach + OUTER, grid, cardWidth, cells, horizontal, vertical, treatment, shadow, iconSize };
}

function Points({ cell, layout }) {
  const theme = useTheme();
  let top = cell.y + layout.treatment.padding + cell.headerHeight + layout.treatment.gap;
  return <g>{cell.points.map((point, index) => {
    const y = top;
    top += point.height + POINT.gap;
    return <g key={index}>
      <Bullet kind="dot" x={cell.x + layout.treatment.padding} y={y} lineSpacing={point.style.lineSpacing} color={theme.colors.body} />
      <TextLines textLines={point} x={cell.x + layout.treatment.padding + POINT.indent} y={y} />
    </g>;
  })}</g>;
}

function QuadrantCard({ quadrant, cell, layout, color }) {
  const { treatment, cardWidth, shadow, iconSize } = layout;
  const left = cell.x + treatment.padding;
  const top = cell.y + treatment.padding;
  const center = cell.x + (cardWidth - shadow) / 2;
  return <StyleCard x={cell.x} y={cell.y} width={cardWidth} height={cell.height} color={color} treatment={treatment}>
    <Badge icon={quadrant.icon} size={treatment.icon} x={treatment.centered ? center - iconSize / 2 : left} y={treatment.centered ? top : top + (cell.headerHeight - iconSize) / 2} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
    <TitleBlock titleBlock={cell.title} x={treatment.centered ? center : left + iconSize + treatment.gap} y={roundCoordinate(treatment.centered ? top + iconSize + treatment.gap : top + (cell.headerHeight - cell.title.height) / 2)} anchor={treatment.centered ? "middle" : "start"} />
    <Points cell={cell} layout={layout} />
  </StyleCard>;
}

export function QuadrantMatrixBody({ quadrants, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(quadrants.length, { ...options, palette: options.palette || theme.colors.palette });
  const { grid } = layout;
  return <g>
    <Surface x={grid.left} y={grid.top} width={grid.width} height={grid.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {quadrants.map((quadrant, index) => <QuadrantCard key={quadrant.position} quadrant={quadrant} cell={layout.cells[index]} layout={layout} color={colors[index]} />)}
    <Axis axis={layout.horizontal} x={grid.left} y={grid.top + grid.height} side="bottom" />
    <Axis axis={layout.vertical} x={grid.left} y={grid.top + grid.height} side="left" />
  </g>;
}
