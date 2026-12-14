import React from "react";
import {
  BADGE_SIZES, BULLET, BULLET_GEOMETRY, Badge, Bracket, Bullet, StyleCard, Surface, TextLines, TitleBlock,
  evenCeil, itemColors, measureBracket, stackOffsets, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock, cardShadowReach,
} from "svgdiagram-ai/kit";

const COLUMN = Object.freeze({ minInner: 160, maxInner: 208, wordCap: 520 });
const indent = BULLET_GEOMETRY.dot.width + BULLET.gap;

export function layoutSwotColumns({ parts, groups }, measureText, options) {
  const treatment = styleGeometry(options), textStyle = styleText(options);
  const { padding, gap, centered, textScale } = treatment;
  const shadow = cardShadowReach(options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const blocks = parts.map(part => {
    const title = wrapTitleBlock({ title: part.label }, { style: textStyle, maxWidth: COLUMN.maxInner, wordCap: COLUMN.wordCap * textScale, measureText });
    const points = part.points.map(point => wrapLines(point, { style: textStyle.description, maxWidth: COLUMN.maxInner - indent, wordCap: COLUMN.wordCap * textScale, measureText }));
    return { title, points, pointTops: stackOffsets(points.map(point => point.height), gap / 2), pointsHeight: points.reduce((sum, point) => sum + point.height, 0) + (points.length - 1) * gap / 2 };
  });
  const groupLabels = groups.map(group => wrapLines(group, { style: textStyle.title, maxWidth: COLUMN.wordCap * textScale, wordCap: COLUMN.wordCap * textScale, measureText }));
  const pointsWidth = evenCeil(Math.max(...blocks.flatMap(block => block.points.map(point => point.width + indent))));
  const innerWidth = evenCeil(Math.max(COLUMN.minInner, iconSize, pointsWidth, ...blocks.map(block => block.title.width)));
  const columnWidth = evenCeil(Math.max(innerWidth + padding * 2 + shadow, ...groupLabels.map(label => (label.width + 64 - gap) / 2)));
  const textWidth = columnWidth - padding * 2 - shadow;
  const pairWidth = columnWidth * 2 + gap;
  const brackets = groupLabels.map(label => measureBracket({ label }, { length: pairWidth, shape: "square", side: "top", labelPosition: "inline" }));
  const bracketEdge = padding + evenCeil(Math.max(...brackets.map(bracket => bracket.reach)));
  const top = bracketEdge + gap;
  const titleHeight = Math.max(...blocks.map(block => block.title.height));
  const headerHeight = iconSize + gap + titleHeight;
  const columnHeight = evenCeil(padding * 2 + headerHeight + gap + Math.max(...blocks.map(block => block.pointsHeight)) + shadow);
  return {
    width: padding * 2 + columnWidth * 4 + gap * 3, height: top + columnHeight + padding,
    treatment, shadow, iconSize, innerWidth, textWidth, pointsWidth, columnWidth, columnHeight,
    titleHeight, headerHeight, pairWidth, brackets, bracketEdge, top,
    columns: blocks.map((block, index) => {
      const x = padding + index * (columnWidth + gap), left = x + padding;
      return { ...block, x, iconX: left + (centered ? (textWidth - iconSize) / 2 : 0), iconY: top + padding,
        titleX: left + (centered ? textWidth / 2 : 0), titleY: top + padding + iconSize + gap,
        pointsX: left + (centered ? (textWidth - pointsWidth) / 2 : 0), pointsY: top + padding + headerHeight + gap };
    }),
  };
}

function Points({ column }) {
  const theme = useTheme();
  return column.points.map((point, index) => <g key={index}>
    <Bullet x={column.pointsX} y={column.pointsY + column.pointTops[index]} lineSpacing={point.style.lineSpacing} color={theme.colors.body} />
    <TextLines textLines={point} x={column.pointsX + indent} y={column.pointsY + column.pointTops[index]} />
  </g>);
}

export function SwotColumnsBody({ parts, layout, options }) {
  const theme = useTheme(), colors = itemColors(parts.length, { ...options, palette: options.palette || theme.colors.palette });
  const { treatment } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.brackets.map((bracket, index) => <Bracket key={index} bracket={bracket} x={treatment.padding + index * (layout.pairWidth + treatment.gap)} y={layout.bracketEdge} />)}
    {layout.columns.map((column, index) => <StyleCard key={parts[index].key} x={column.x} y={layout.top} width={layout.columnWidth} height={layout.columnHeight} color={colors[index]} treatment={treatment}>
      <Badge icon={parts[index].icon} size={treatment.icon} x={column.iconX} y={column.iconY} shape={treatment.iconShape} radius={treatment.iconRadius} shell={treatment.shell} color={colors[index]} />
      <TitleBlock titleBlock={column.title} x={column.titleX} y={column.titleY} anchor={treatment.centered ? "middle" : "start"} />
      <Points column={column} />
    </StyleCard>)}
  </g>;
}
