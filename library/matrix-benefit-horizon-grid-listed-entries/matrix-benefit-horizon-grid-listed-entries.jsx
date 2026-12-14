import React from "react";
import {
  BADGE_SIZES, BULLET, BULLET_GEOMETRY, Badge, Bullet, Rating, StyleCard, Surface, TYPE_SCALE, TextLines, accentShade, accentTint, cardShadowReach, evenCeil,
  ratingDimensions, roundedPolygonPath, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// Cells: the narrowest content width, the width an entry name wraps to and may widen to for one long word (in body
// text; a larger header style widens it in proportion), the inset
// inside a cell and the gap between cells at compact spacing (each spacing step adds `step` to both), and the gap
// between listed entries.
const CELL = Object.freeze({ minContent: 132, textWidth: 188, wordCap: 330, inset: 10, gap: 4, step: 2, entryGap: 6 });
// A listed entry's icon tile and the gap between the tile and the entry's name.
const ENTRY = Object.freeze({ badge: "sm", textGap: 8 });
// Row headers: the width a benefit level name and the benefit caption wrap to, and the gap between the name and its ordinal step marks, drawn
// as signal bars with outlined empty steps so the unfilled steps read on the header's tint.
const ROW_HEADER = Object.freeze({ textWidth: 112, ratingGap: 8, rating: Object.freeze({ shape: "bar", size: "md", emptyStyle: "outline" }) });
// Column headers form one chevron ribbon pointing later in time: the inset above and below a horizon name, how far each
// point reaches past its notch (a header's notch follows the previous point one cell gap away, so the ribbon keeps an
// even gap and each chevron's mass centers on its column), its corner rounding, and the gap between the axis caption
// and the ribbon.
const HORIZON = Object.freeze({ inset: 10, point: 12, corner: 3, captionGap: 8 });

function measureEntry(entry, { kind, wrap }) {
  const marker = kind === "icon" ? BADGE_SIZES[ENTRY.badge].badgeSize : BULLET_GEOMETRY.dot.width;
  const indent = marker + (kind === "icon" ? ENTRY.textGap : BULLET.gap);
  const name = wrap(entry.name, TYPE_SCALE.body, indent);
  return { entry, name, indent, width: indent + name.width, height: Math.max(kind === "icon" ? marker : 0, name.height) };
}

export function layoutBenefitHorizon({ yAxis, xAxis, entries }, measureText, options) {
  const treatment = styleGeometry(options), { padding, textScale, spacing } = treatment, heading = styleText(options).title;
  const inset = CELL.inset + spacing * CELL.step, gap = CELL.gap + spacing * CELL.step, reach = cardShadowReach(options);
  const kind = entries[0].icon ? "icon" : "dot";
  const wrap = (text, style, indent = 0, maxWidth = CELL.textWidth * textScale) => wrapLines(text, { style, maxWidth: maxWidth - indent, wordCap: CELL.wordCap * style.size / TYPE_SCALE.body.size - indent, measureText });
  const rows = [...yAxis.levelNames].reverse().map((name, r) => ({ name, rank: yAxis.levelNames.length - r }));
  const columns = xAxis.levelNames.map(name => ({ name, label: wrap(name, heading) }));
  const cells = rows.map(row => columns.map(column => {
    const members = entries.filter(entry => entry.y === row.name && entry.x === column.name).map(entry => measureEntry(entry, { kind, wrap }));
    return { row: row.name, column: column.name, members, contentHeight: members.reduce((sum, member, i) => sum + member.height + (i ? CELL.entryGap : 0), 0) };
  }));
  const contentWidth = evenCeil(Math.max(CELL.minContent * textScale, ...columns.map(column => column.label.width + HORIZON.point), ...cells.flat().flatMap(cell => cell.members.map(member => member.width))));
  const cellWidth = contentWidth + inset * 2;

  const rating = ratingDimensions(yAxis.levelNames.length, ROW_HEADER.rating);
  rows.forEach(row => {
    row.label = wrap(row.name, heading, 0, ROW_HEADER.textWidth * textScale);
    row.blockHeight = row.label.height + ROW_HEADER.ratingGap + rating.height;
  });
  const rowHeaderContent = Math.max(rating.width, ...rows.map(row => row.label.width));
  const yCaption = wrapEyebrow(yAxis.label, { maxWidth: ROW_HEADER.textWidth * textScale, wordCap: CELL.wordCap, measureText });
  const rowHeaderWidth = evenCeil(Math.max(rowHeaderContent, yCaption.width) + inset * 2);

  const gridX = padding + rowHeaderWidth + reach + gap;
  const pitch = cellWidth + reach + gap;
  const gridWidth = columns.length * pitch - gap;
  const xCaption = wrapEyebrow(xAxis.label, { maxWidth: gridWidth, measureText });
  const headerHeight = evenCeil(Math.max(...columns.map(column => column.label.height)) + HORIZON.inset * 2);
  // The benefit caption centers on the ribbon, or when taller rests on its bottom edge and rises into the caption row.
  const headerY = evenCeil(Math.max(padding + xCaption.height + HORIZON.captionGap, padding + yCaption.height - headerHeight));
  const yCaptionY = headerY + Math.min(headerHeight - yCaption.height, (headerHeight - yCaption.height) / 2);
  columns.forEach((column, c) => { column.x = gridX + c * pitch; });

  let cursor = headerY + headerHeight + gap;
  rows.forEach((row, r) => {
    row.y = cursor;
    row.height = evenCeil(Math.max(row.blockHeight, ...cells[r].map(cell => cell.contentHeight)) + inset * 2);
    cells[r].forEach((cell, c) => Object.assign(cell, { x: columns[c].x, y: row.y, height: row.height }));
    cursor += row.height + reach + gap;
  });
  const gridBottom = cursor - gap;
  const ribbonRight = columns.at(-1).x + cellWidth + HORIZON.point / 2;
  return {
    width: evenCeil(Math.max(gridX + gridWidth, ribbonRight) + padding), height: evenCeil(gridBottom + padding),
    treatment, padding, inset, reach, kind, rows, columns, cells: cells.flat(), rating, rowHeaderWidth, cellWidth, gridX, headerY, headerHeight,
    xCaption, yCaption, yCaptionY,
  };
}

// A chevron whose middle line spans its column exactly: its top and bottom edges sit half a point left of the column,
// its notch and tip half a point right, so its area centers on the column. The first header has a flat left edge.
function horizonPath(x, layout, first) {
  const half = HORIZON.point / 2, top = layout.headerY, middle = top + layout.headerHeight / 2, bottom = top + layout.headerHeight;
  const left = first ? x : x - half, right = x + layout.cellWidth - half;
  const outline = [[left, top], [right, top], [right + HORIZON.point, middle], [right, bottom], [left, bottom]];
  return roundedPolygonPath(first ? outline : [...outline, [left + HORIZON.point, middle]], HORIZON.corner);
}

function Entry({ member, left, top, kind, accent, treatment }) {
  if (kind === "dot") {
    return <g>
      <Bullet x={left} y={top} lineSpacing={TYPE_SCALE.body.lineSpacing} kind="dot" color={accent} />
      <TextLines textLines={member.name} x={left + member.indent} y={top} />
    </g>;
  }
  const center = top + member.height / 2, tile = BADGE_SIZES[ENTRY.badge].badgeSize;
  return <g>
    <Badge icon={member.entry.icon} size={ENTRY.badge} x={left} y={center - tile / 2} shape={treatment.iconShape} radius={treatment.iconRadius} shell={false} color={accent} />
    <TextLines textLines={member.name} x={left + member.indent} y={center - member.name.height / 2} />
  </g>;
}

function Cell({ cell, layout, accent }) {
  const theme = useTheme(), left = cell.x + layout.inset;
  let y = cell.y + layout.inset;
  const entries = cell.members.map(member => {
    const top = y;
    y += member.height + CELL.entryGap;
    return <Entry key={member.entry.name} member={member} left={left} top={top} kind={layout.kind} accent={accent} treatment={layout.treatment} />;
  });
  return <g data-cell={JSON.stringify([cell.row, cell.column])} data-members={JSON.stringify(cell.members.map(member => member.entry.name))}>
    {cell.members.length
      ? <StyleCard x={cell.x} y={cell.y} width={layout.cellWidth + layout.reach} height={cell.height + layout.reach} treatment={layout.treatment}>{entries}</StyleCard>
      : <Surface x={cell.x} y={cell.y} width={layout.cellWidth} height={cell.height} fill={theme.colors.soft} dash="dashed" finish="flat" lift={false} />}
  </g>;
}

export function BenefitHorizonBody({ layout: l, options }) {
  const theme = useTheme(), accent = options.accent || theme.colors.accent;
  const headerFill = accentTint(accent, theme), headerInk = accentShade(accent, theme);
  const scale = l.rows.length;
  return <g>
    <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <TextLines textLines={l.xCaption} x={l.gridX} y={l.padding} textColor={theme.colors.muted} />
    <TextLines textLines={l.yCaption} x={l.padding + l.inset} y={l.yCaptionY} textColor={theme.colors.muted} />
    {l.columns.map((column, c) => <g key={column.name} data-horizon={column.name}>
      <path d={horizonPath(column.x, l, c === 0)} fill={headerFill} />
      <TextLines textLines={column.label} x={column.x + l.cellWidth / 2} y={l.headerY + (l.headerHeight - column.label.height) / 2} anchor="middle" textColor={headerInk} />
    </g>)}
    {l.rows.map(row => {
      const top = row.y + (row.height - row.blockHeight) / 2, left = l.padding + l.inset;
      return <g key={row.name} data-level={row.name}>
        <Surface x={l.padding} y={row.y} width={l.rowHeaderWidth} height={row.height} fill={headerFill} border={false} finish="flat" lift={false} />
        <TextLines textLines={row.label} x={left} y={top} textColor={headerInk} />
        <Rating x={left} y={top + row.label.height + ROW_HEADER.ratingGap} score={row.rank} scale={scale} {...ROW_HEADER.rating} color={accent} />
      </g>;
    })}
    {l.cells.map(cell => <Cell key={`${cell.row}/${cell.column}`} cell={cell} layout={l} accent={accent} />)}
  </g>;
}
