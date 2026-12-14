import React from "react";
import { BADGE_SIZES, Badge, Connector, StyleCard, Surface, TextLines, TYPE_SCALE, evenCeil, itemColors, measureLines, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines, cardShadowReach } from "svgdiagram-ai/kit";

const LABEL = Object.freeze({ width: 180, wordCap: 420 });
export function layoutStatGrid(stats, measureText, options) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const valueStyle = { ...TYPE_SCALE.display, size: TYPE_SCALE.display.size * treatment.textScale, lineSpacing: TYPE_SCALE.display.lineSpacing * treatment.textScale };
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const shadow = cardShadowReach(options);
  const columns = stats.length <= 3 ? stats.length : stats.length === 4 ? 2 : 3;
  const rows = Math.ceil(stats.length / columns);
  const measured = stats.map(stat => {
    const value = measureLines([stat.value], { style: valueStyle, measureText });
    const label = wrapLines(stat.label, { style: style.description, maxWidth: LABEL.width, wordCap: LABEL.wordCap, measureText });
    return { value, label, textWidth: Math.max(value.width, label.width), textHeight: value.height + style.gap + label.height };
  });
  const cellWidth = evenCeil(Math.max(...measured.map(cell => cell.textWidth)) + iconSize + treatment.gap + 2 * treatment.padding);
  const cellHeight = evenCeil(Math.max(iconSize, ...measured.map(cell => cell.textHeight)) + 2 * treatment.padding);
  const panelWidth = cellWidth * columns;
  const panelHeight = cellHeight * rows;
  const inset = treatment.padding;
  const rules = [];
  const cells = measured.map((cell, index) => {
    const row = Math.floor(index / columns);
    const count = Math.min(columns, stats.length - row * columns);
    const left = inset + (panelWidth - count * cellWidth) / 2 + index % columns * cellWidth;
    const top = inset + row * cellHeight;
    const groupWidth = iconSize + treatment.gap + cell.textWidth;
    const x = left + (treatment.centered ? (cellWidth - groupWidth) / 2 : treatment.padding);
    return { ...cell, left, top, x, center: top + cellHeight / 2, row, groupWidth };
  });
  for (let row = 0; row < rows; row++) {
    const count = Math.min(columns, stats.length - row * columns);
    const left = inset + (panelWidth - count * cellWidth) / 2;
    for (let col = 1; col < count; col++) rules.push({ x1: left + col * cellWidth, y1: inset + row * cellHeight + treatment.padding, x2: left + col * cellWidth, y2: inset + (row + 1) * cellHeight - treatment.padding });
    if (row) rules.push({ x1: inset + treatment.padding, y1: inset + row * cellHeight, x2: inset + panelWidth - treatment.padding, y2: inset + row * cellHeight });
  }
  return { width: panelWidth + shadow + 2 * inset, height: panelHeight + shadow + 2 * inset, panelWidth, panelHeight, inset, shadow, cells, rules, columns, rows, cellWidth, cellHeight, iconSize, treatment, labelGap: style.gap };
}
function StatCell({ stat, cell, layout, color }) {
  const theme = useTheme();
  const { treatment, iconSize } = layout;
  const textX = roundCoordinate(cell.x + iconSize + treatment.gap);
  const textTop = roundCoordinate(cell.center - cell.textHeight / 2);
  return <g>
    <Badge icon={stat.icon} x={roundCoordinate(cell.x)} y={roundCoordinate(cell.center - iconSize / 2)} size={treatment.icon} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
    <TextLines textLines={cell.value} x={textX} y={textTop} textColor={theme.colors.strong} />
    <TextLines textLines={cell.label} x={textX} y={textTop + cell.value.height + layout.labelGap} textColor={theme.colors.muted} />
  </g>;
}
export function StatGridBody({ stats, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(stats.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <StyleCard x={layout.inset} y={layout.inset} width={layout.panelWidth + layout.shadow} height={layout.panelHeight + layout.shadow} color={colors[0]} treatment={layout.treatment}>
      {layout.rules.map((rule, index) => <Connector key={index} {...rule} lineWidth={layout.treatment.lineWidth} dash={layout.treatment.dash} />)}
      {stats.map((stat, index) => <StatCell key={index} stat={stat} cell={layout.cells[index]} layout={layout} color={colors[index]} />)}
    </StyleCard>
  </g>;
}
