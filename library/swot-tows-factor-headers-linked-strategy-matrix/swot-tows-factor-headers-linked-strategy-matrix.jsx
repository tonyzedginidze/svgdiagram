import React from "react";
import {
  englishLabels,
  StyleCard, Surface, TextLines, TitleBlock, Icon, SWOT_PARTS, TYPE_SCALE,
  wrapLines, wrapTitleBlock, stackOffsets, evenCeil, useTheme,
  styleGeometry, styleText, cardShadowReach, itemColors,
} from "svgdiagram-ai/kit";

const MATRIX = Object.freeze({ labelWidth: 176, cellWidth: 260, wordCap: 520, edge: 6, iconSize: 24 });
const INTERNAL = Object.freeze(["strengths", "weaknesses"]);
const EXTERNAL = Object.freeze(["opportunities", "threats"]);
const PURPOSE = Object.freeze([["Use strengths to seize opportunities", "Address weaknesses to pursue opportunities"], ["Use strengths to counter threats", "Reduce weaknesses exposed by threats"]]);

export function layoutTowsMatrix({ factors, strategies, groups }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), textStyle = styleText(options);
  const { padding, gap, textScale } = treatment;
  const iconSize = evenCeil(MATRIX.iconSize * textScale);
  const headingGap = gap / 2;
  const shadow = cardShadowReach(options);
  const measure = (text, style, width) => wrapLines(text, { style, maxWidth: width * textScale, wordCap: MATRIX.wordCap * textScale, measureText });
  const labels = Object.fromEntries((groups ?? SWOT_PARTS.map(part => ({ group: part.key, label: localize(part.label) }))).map(group => [group.group, group.label]));
  const byId = new Map(factors.map(factor => [factor.id, factor]));
  const heads = [...INTERNAL, ...EXTERNAL].map(group => {
    const inner = INTERNAL.includes(group) ? MATRIX.cellWidth : MATRIX.labelWidth;
    const text = wrapTitleBlock({ title: labels[group] }, { style: textStyle, maxWidth: inner * textScale, wordCap: MATRIX.wordCap * textScale, measureText });
    const points = factors.filter(factor => factor.group === group).map(factor => measure(`${factor.id}: ${factor.label}`, textStyle.description, inner));
    const offsets = stackOffsets(points.map(point => point.height), gap / 2);
    const headingWidth = iconSize + headingGap + text.width;
    const headingHeight = Math.max(iconSize, text.height);
    return { group, icon: SWOT_PARTS.find(part => part.key === group).icon, text, points, offsets, headingWidth, headingHeight, width: Math.max(headingWidth, ...points.map(point => point.width)), height: headingHeight + gap + offsets.at(-1) + points.at(-1).height };
  });
  const cells = EXTERNAL.map((external, row) => INTERNAL.map((internal, column) => {
    const entries = strategies.filter(strategy => byId.get(strategy.from).group === internal && byId.get(strategy.to).group === external);
    const blocks = entries.map(strategy => {
      const reference = measure(`${strategy.from} + ${strategy.to}`, TYPE_SCALE.smallStrong, MATRIX.cellWidth);
      const action = wrapTitleBlock({ title: strategy.description }, { maxWidth: MATRIX.cellWidth * textScale, wordCap: MATRIX.wordCap * textScale, measureText, style: textStyle });
      return { reference, action, width: Math.max(reference.width, action.width), height: reference.height + gap / 2 + action.height };
    });
    const purpose = measure(localize(PURPOSE[row][column]), TYPE_SCALE.smallStrong, MATRIX.cellWidth);
    const unknown = entries.length ? undefined : measure(localize("No strategy proposed"), TYPE_SCALE.small, MATRIX.cellWidth);
    const offsets = stackOffsets(blocks.map(block => block.height), gap);
    const contentHeight = blocks.length ? offsets.at(-1) + blocks.at(-1).height : unknown.height;
    return { purpose, blocks, unknown, offsets, width: Math.max(purpose.width, unknown?.width ?? 0, ...blocks.map(block => block.width)), height: purpose.height + gap + contentHeight };
  }));
  const labelWidth = evenCeil(Math.max(MATRIX.labelWidth, heads[2].width, heads[3].width) + padding * 2 + shadow);
  const columnWidths = INTERNAL.map((_, index) => evenCeil(Math.max(MATRIX.cellWidth, heads[index].width, ...cells.map(row => row[index].width)) + padding * 2 + shadow));
  const headerHeight = evenCeil(Math.max(heads[0].height, heads[1].height) + padding * 2 + shadow);
  const rowHeights = EXTERNAL.map((_, index) => evenCeil(Math.max(heads[index + 2].height, ...cells[index].map(cell => cell.height)) + padding * 2 + shadow));
  const columnX = [MATRIX.edge + labelWidth + gap, MATRIX.edge + labelWidth + gap * 2 + columnWidths[0]];
  const rowY = [MATRIX.edge + headerHeight + gap, MATRIX.edge + headerHeight + gap * 2 + rowHeights[0]];
  const width = columnX[1] + columnWidths[1] + MATRIX.edge;
  const note = measure(localize("Proposed strategies reference supplied factors. Empty intersections have no supplied action."), TYPE_SCALE.small, (width - padding * 2) / textScale);
  const noteY = rowY[1] + rowHeights[1] + gap;
  const height = noteY + note.height + padding;
  return { treatment, shadow, iconSize, headingGap, heads, cells, labelWidth, columnWidths, headerHeight, rowHeights, columnX, rowY, note, noteY, width, height };
}

function FactorIcon(props) {
  const { colors } = useTheme();
  return <Icon {...props} color={colors.strong} />;
}

function FactorHeader({ block, x, y, width, height, color, layout }) {
  const { padding, gap, centered } = layout.treatment;
  const textX = x + (centered ? (width - layout.shadow) / 2 : padding);
  const headingX = centered ? x + (width - layout.shadow - block.headingWidth) / 2 : x + padding;
  const titleX = headingX + layout.iconSize + layout.headingGap + (centered ? block.text.width / 2 : 0);
  return <StyleCard x={x} y={y} width={width} height={height} color={color} treatment={layout.treatment}>
    <FactorIcon icon={block.icon} x={headingX} y={y + padding + (block.headingHeight - layout.iconSize) / 2} size={layout.iconSize} />
    <TitleBlock titleBlock={block.text} x={titleX} y={y + padding + (block.headingHeight - block.text.height) / 2} anchor={centered ? "middle" : "start"} />
    {block.points.map((point, index) => <TextLines key={index} textLines={point} x={textX} y={y + padding + block.headingHeight + gap + block.offsets[index]} anchor={centered ? "middle" : "start"} />)}
  </StyleCard>;
}

function StrategyCell({ cell, x, y, width, height, color, layout }) {
  const { padding, gap, centered } = layout.treatment;
  const textX = x + (centered ? (width - layout.shadow) / 2 : padding);
  return <StyleCard x={x} y={y} width={width} height={height} color={color} treatment={layout.treatment}>
    <TextLines textLines={cell.purpose} x={textX} y={y + padding} anchor={centered ? "middle" : "start"} />
    {cell.blocks.map((block, index) => <g key={index}>
      <TextLines textLines={block.reference} x={textX} y={y + padding + cell.purpose.height + gap + cell.offsets[index]} anchor={centered ? "middle" : "start"} />
      <TitleBlock titleBlock={block.action} x={textX} y={y + padding + cell.purpose.height + gap + cell.offsets[index] + block.reference.height + gap / 2} anchor={centered ? "middle" : "start"} />
    </g>)}
    {cell.unknown && <TextLines textLines={cell.unknown} x={textX} y={y + padding + cell.purpose.height + gap} anchor={centered ? "middle" : "start"} />}
  </StyleCard>;
}

export function TowsMatrixBody({ layout: l, options }) {
  const theme = useTheme();
  const colors = itemColors(4, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {INTERNAL.map((group, column) => <FactorHeader key={group} block={l.heads[column]} x={l.columnX[column]} y={MATRIX.edge} width={l.columnWidths[column]} height={l.headerHeight} color={colors[column]} layout={l} />)}
    {EXTERNAL.map((group, row) => <FactorHeader key={group} block={l.heads[row + 2]} x={MATRIX.edge} y={l.rowY[row]} width={l.labelWidth} height={l.rowHeights[row]} color={colors[row + 2]} layout={l} />)}
    {l.cells.flatMap((cells, row) => cells.map((cell, column) => <StrategyCell key={`${row}-${column}`} cell={cell} x={l.columnX[column]} y={l.rowY[row]} width={l.columnWidths[column]} height={l.rowHeights[row]} color={colors[row * 2 + column]} layout={l} />))}
    <TextLines textLines={l.note} x={l.treatment.padding} y={l.noteY} textColor={theme.colors.muted} />
  </g>;
}
