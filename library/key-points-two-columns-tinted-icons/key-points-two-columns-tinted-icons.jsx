import React from "react";
import { Badge, Divider, Surface, TitleBlock, badgeDimensions, evenCeil, itemColors, styleGeometry, styleText, useTheme, wrapTitleBlock } from "svgdiagram-ai/kit";
const COLUMN = Object.freeze({ textWidth: 260, wordCap: 560 });
export function layoutKeyPoints(points, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options), iconSize = badgeDimensions(treatment.icon).badgeSize;
  const blocks = points.map(point => wrapTitleBlock(point, { maxWidth: COLUMN.textWidth * treatment.textScale, wordCap: COLUMN.wordCap, measureText, style }));
  const textOffset = Math.max(0, (iconSize - style.title.lineSpacing) / 2);
  const columnWidth = iconSize + treatment.gap + Math.max(...blocks.map(block => block.width));
  const split = Math.ceil(points.length / 2), columnGap = treatment.gap * 3, cursors = [treatment.padding, treatment.padding];
  const laid = points.map((point, index) => { const column = index < split ? 0 : 1, top = cursors[column], height = Math.max(iconSize, textOffset + blocks[index].height); cursors[column] += height + treatment.gap; return { icon: point.icon, block: blocks[index], index, column, top, height, x: treatment.padding + column * (columnWidth + columnGap) }; });
  return { points: laid, width: evenCeil(treatment.padding * 2 + columnWidth * 2 + columnGap), height: evenCeil(Math.max(...cursors) - treatment.gap + treatment.padding), columnWidth, columnGap, split, iconSize, textOffset, treatment };
}
export function KeyPointsBody({ layout, options }) {
  const theme = useTheme(), { width, height, iconSize, textOffset, treatment } = layout;
  const colors = itemColors(layout.points.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={theme.colors.soft} border={false} finish="flat" />
    <Divider x={width / 2} y={treatment.padding} length={height - treatment.padding * 2} orientation="vertical" />
    {layout.points.map((point, index) => <g key={index}>
      <Badge x={point.x} y={point.top} icon={point.icon} size={treatment.icon} shape={treatment.iconShape} radius={treatment.iconRadius} shell={treatment.shell} variant={options.iconPaint} color={colors[index]} />
      <TitleBlock titleBlock={point.block} x={point.x + iconSize + treatment.gap} y={point.top + textOffset} />
    </g>)}
  </g>;
}
