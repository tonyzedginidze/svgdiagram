import React from "react";
import {
  Avatar, BADGE_SIZES, Connector, LegendItem, Pill, StyleCard, Surface, TextLines, TYPE_SCALE, cardShadowReach, evenCeil, measureAvatar, measureLegendItem, measurePill,
  mixHex, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// Cell sizing: the narrowest cell's content width, the widest an entry's or cell name's text may wrap to, and the space
// between the three columns and rows of cells (a card shadow's reach is added to it).
const CELL = Object.freeze({ minContent: 176, textWidth: 176, wordCap: 220, gap: 6, headerGap: 10, entryGap: 8 });
// An entry row: its initials avatar and the gap to its name and description.
const ENTRY = Object.freeze({ avatar: "sm", textGap: 8, lineGap: 1 });
// Axes: the arrow's lane beside the row labels, the widest a level label wraps to, and the gaps around the labels.
const AXIS_LANE = Object.freeze({ arrow: 12, levelWidth: 96, labelGap: 10, captionGap: 8 });
// How far supplied cell grades mix the accent toward the card surface, from the lowest grade to the highest.
const GRADE_MIX = Object.freeze({ lowest: 0.86, highest: 0.6 });
// The grade key under the grid (its heading wraps at the cell word cap): the widest a grade name wraps to, and the space
// between its parts.
const KEY = Object.freeze({ maxLabel: 160, gap: 20, headingGap: 12 });

export function gradeFills(levelNames, accent, theme) {
  const step = (GRADE_MIX.lowest - GRADE_MIX.highest) / (levelNames.length - 1);
  return new Map(levelNames.map((name, index) => [name, mixHex(accent, theme.colors.surface, GRADE_MIX.lowest - step * index)]));
}

export function layoutNineBox({ xAxis, yAxis, levelLabel, levelNames, cells, entries }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options), { padding, textScale } = treatment;
  const reach = cardShadowReach(options), gap = CELL.gap + reach;
  const textWidth = CELL.textWidth * textScale, wordCap = CELL.wordCap * textScale;
  const wrap = (text, textStyle, maxWidth = textWidth) => wrapLines(text, { style: textStyle, maxWidth, wordCap: Math.max(wordCap, maxWidth), measureText });
  const avatarSize = BADGE_SIZES[ENTRY.avatar].badgeSize;
  const grid = [2, 1, 0].map(yi => [0, 1, 2].map(xi => {
    const column = xAxis.levelNames[xi], row = yAxis.levelNames[yi];
    const members = entries.filter(entry => entry.column === column && entry.row === row).map(entry => {
      const name = wrap(entry.name, TYPE_SCALE.bodyStrong), description = entry.description && wrap(entry.description, TYPE_SCALE.small);
      const textHeight = name.height + (description ? ENTRY.lineGap + description.height : 0);
      return { entry, avatar: measureAvatar(entry.icon ? { icon: entry.icon } : { name: entry.name }, { size: ENTRY.avatar, measureText }), name, description, width: avatarSize + ENTRY.textGap + Math.max(name.width, description?.width ?? 0), height: Math.max(avatarSize, textHeight), textHeight };
    });
    const supplied = cells?.find(cell => cell.column === column && cell.row === row);
    return { column, row, level: supplied?.level, members, title: supplied && wrap(supplied.name, style.title), count: measurePill(String(members.length), { size: "sm", measureText }) };
  }));
  const flat = grid.flat();
  const headerWidth = cell => (cell.title ? cell.title.width + treatment.gap : 0) + cell.count.width;
  const contentWidth = evenCeil(Math.max(CELL.minContent * textScale, ...flat.map(headerWidth), ...flat.flatMap(cell => cell.members.map(member => member.width))));
  const cellWidth = contentWidth + padding * 2 + reach;
  flat.forEach(cell => {
    cell.headerHeight = Math.max(cell.count.height, cell.title?.height ?? 0);
    cell.contentHeight = cell.members.reduce((sum, member, i) => sum + member.height + (i ? CELL.entryGap : 0), 0);
  });
  const rowHeights = grid.map(row => evenCeil(reach + Math.max(...row.map(cell => padding * 2 + cell.headerHeight + (cell.members.length ? CELL.headerGap + cell.contentHeight : 0)))));
  const rowLabels = grid.map(row => wrap(row[0].row, TYPE_SCALE.smallStrong, AXIS_LANE.levelWidth));
  const columnLabels = grid[0].map(cell => wrap(cell.column, TYPE_SCALE.smallStrong, cellWidth));
  const yCaption = wrapEyebrow(yAxis.label, { maxWidth: wordCap * 2, measureText }), xCaption = wrapEyebrow(xAxis.label, { maxWidth: cellWidth * 3, measureText });
  const labelWidth = Math.max(...rowLabels.map(label => label.width));
  const arrowX = padding + AXIS_LANE.arrow / 2;
  const gridX = evenCeil(padding + AXIS_LANE.arrow + AXIS_LANE.labelGap + labelWidth + AXIS_LANE.labelGap);
  const gridY = evenCeil(padding + yCaption.height + AXIS_LANE.captionGap);
  let cursor = gridY;
  grid.forEach((row, r) => {
    row.forEach((cell, c) => Object.assign(cell, { x: gridX + c * (cellWidth + gap), y: cursor, height: rowHeights[r] }));
    cursor += rowHeights[r] + (r < 2 ? gap : 0);
  });
  const gridWidth = cellWidth * 3 + gap * 2, gridBottom = cursor;
  const columnLabelY = gridBottom + AXIS_LANE.labelGap;
  const arrowY = columnLabelY + Math.max(...columnLabels.map(label => label.height)) + AXIS_LANE.labelGap;
  const xCaptionY = arrowY + AXIS_LANE.captionGap;
  const keyY = xCaptionY + xCaption.height + AXIS_LANE.captionGap * 2;
  const keyHeading = levelNames && wrapEyebrow(levelLabel, { maxWidth: wordCap, measureText });
  let keyX = gridX + (keyHeading ? keyHeading.width + KEY.headingGap : 0);
  const keys = (levelNames ?? []).map(name => {
    const item = measureLegendItem({ label: name }, { maxWidth: KEY.maxLabel, measureText, style: { title: TYPE_SCALE.small, description: TYPE_SCALE.small } });
    const key = { name, item, x: keyX };
    keyX += item.width + KEY.gap;
    return key;
  });
  const keyHeight = Math.max(0, keyHeading?.height ?? 0, ...keys.map(key => key.item.height));
  const bottom = keys.length ? keyY + keyHeight : xCaptionY + xCaption.height;
  return {
    width: evenCeil(Math.max(gridX + gridWidth, keyX - KEY.gap) + padding), height: evenCeil(bottom + padding), levelNames, keyHeading, keys, keyY, keyHeight,
    treatment, padding, reach, avatarSize, cellWidth, gap, gridX, gridY, gridWidth, gridBottom, grid: flat, rowLabels, columnLabels, columnLabelY,
    arrowX, arrowY, xCaption, xCaptionY, yCaption, labelRight: gridX - AXIS_LANE.labelGap,
  };
}

// A cell's header and entries, drawn inside its StyleCard so the text and pills take the card's contrast-correct roles.
function CellContent({ cell, layout, accent, avatarShape }) {
  const theme = useTheme(), { padding, cellWidth, avatarSize } = layout;
  const left = cell.x + padding, top = cell.y + padding, right = cell.x + cellWidth - layout.reach - padding;
  const headerCenter = top + cell.headerHeight / 2;
  let y = top + cell.headerHeight + CELL.headerGap;
  return <g>
    {cell.title && <TextLines textLines={cell.title} x={left} y={headerCenter - cell.title.height / 2} textColor={theme.colors.strong} />}
    <Pill pill={cell.count} x={right - cell.count.width} y={headerCenter - cell.count.height / 2} color={accent} />
    {cell.members.map(member => {
      const center = y + member.height / 2, textX = left + avatarSize + ENTRY.textGap, textY = center - member.textHeight / 2;
      y += member.height + CELL.entryGap;
      return <g key={member.entry.name}>
        <Avatar avatar={member.avatar} x={left} y={center - avatarSize / 2} color={accent} shape={avatarShape} />
        <TextLines textLines={member.name} x={textX} y={textY} textColor={theme.colors.strong} />
        {member.description && <TextLines textLines={member.description} x={textX} y={textY + member.name.height + ENTRY.lineGap} textColor={theme.colors.muted} />}
      </g>;
    })}
  </g>;
}

export function NineBoxBody({ layout: l, options }) {
  const theme = useTheme(), accent = options.accent || theme.colors.accent;
  const rows = [0, 3, 6].map(index => l.grid[index]);
  const fills = l.levelNames ? gradeFills(l.levelNames, accent, theme) : null;
  // The cell's own fill is its grade, painted exactly: the card treatment takes it as a solid fill.
  const paint = { ...l.treatment, options: { ...l.treatment.options, cardFill: "solid" } };
  return <g>
    <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <TextLines textLines={l.yCaption} x={l.padding} y={l.padding} textColor={theme.colors.muted} />
    <Connector x1={l.arrowX} y1={l.gridBottom} x2={l.arrowX} y2={l.gridY} lineWidth={1.5} head />
    {l.rowLabels.map((label, r) => <TextLines key={r} textLines={label} x={l.labelRight} y={rows[r].y + (rows[r].height - l.reach - label.height) / 2} anchor="end" />)}
    {l.grid.map(cell => <g key={`${cell.column}/${cell.row}`} data-cell={JSON.stringify([cell.column, cell.row])} data-level={cell.level} data-members={JSON.stringify(cell.members.map(member => member.entry.name))}>
      <StyleCard x={cell.x} y={cell.y} width={l.cellWidth} height={cell.height} color={cell.level ? fills.get(cell.level) : theme.colors.surface} treatment={paint}>
        <CellContent cell={cell} layout={l} accent={accent} avatarShape={options.avatarShape} />
      </StyleCard>
    </g>)}
    {l.columnLabels.map((label, c) => <TextLines key={c} textLines={label} x={l.gridX + c * (l.cellWidth + l.gap) + (l.cellWidth - l.reach) / 2} y={l.columnLabelY} anchor="middle" />)}
    <Connector x1={l.gridX} y1={l.arrowY} x2={l.gridX + l.gridWidth} y2={l.arrowY} lineWidth={1.5} head />
    <TextLines textLines={l.xCaption} x={l.gridX + l.gridWidth / 2} y={l.xCaptionY} anchor="middle" textColor={theme.colors.muted} />
    {l.keyHeading && <TextLines textLines={l.keyHeading} x={l.gridX} y={l.keyY + (l.keyHeight - l.keyHeading.height) / 2} textColor={theme.colors.muted} />}
    {l.keys.map(key => <LegendItem key={key.name} legendItem={key.item} x={key.x} y={l.keyY + (l.keyHeight - key.item.height) / 2} color={fills.get(key.name)} swatchBorder />)}
  </g>;
}
