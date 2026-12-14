import React from "react";
import {
  Connector, Marker, StyleCard, TextLines, TitleBlock, TYPE_SCALE,
  accentPaint, evenCeil, gridCells, itemColors, markerExtent,
  styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock, cardShadowReach,
} from "svgdiagram-ai/kit";

export function layoutYearGrid(entries, measureText, options) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const wordCap = 360 * treatment.textScale;
  const wrap = (maxWidth) => entries.map((entry) => wrapTitleBlock(entry, { maxWidth, wordCap, measureText, style }));
  const years = entries.map((entry) => wrapLines(entry.year, { style: TYPE_SCALE.display, maxWidth: 220, wordCap, measureText }));
  const cellWidth = evenCeil(Math.max(150, ...wrap(196 * treatment.textScale).map((block) => block.width), ...years.map((year) => year.width)));
  const blocks = wrap(cellWidth);
  const extent = markerExtent(options.markerSize, options.markerKind);
  const yearHeight = Math.max(...years.map((year) => year.height));
  const lineY = yearHeight + treatment.gap + extent;
  const textY = lineY + extent + treatment.gap;
  const rowHeight = textY + Math.max(...blocks.map((block) => block.height));
  const grid = gridCells(entries.length, options.columns);
  const pitch = cellWidth + treatment.gap;
  const shadow = cardShadowReach(options);
  const cells = grid.cells.map((cell, index) => ({
    ...cell, index, x: treatment.padding + cell.column * pitch,
    y: treatment.padding + cell.row * (rowHeight + treatment.gap * 2),
    year: years[index], block: blocks[index],
  }));
  return {
    treatment, extent, cellWidth, lineY, textY,
    width: evenCeil(treatment.padding * 2 + grid.columns * pitch - treatment.gap + shadow),
    height: evenCeil(treatment.padding * 2 + grid.rows * rowHeight + (grid.rows - 1) * treatment.gap * 2 + shadow),
    rows: Array.from({ length: grid.rows }, (_, row) => cells.filter((cell) => cell.row === row)),
  };
}

export function YearGridBody({ entries, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(entries.length, { ...options, palette: options.palette || theme.colors.palette });
  const { treatment, extent, cellWidth, lineY, textY } = layout;
  const anchor = treatment.centered ? "middle" : "start";
  const markerX = (cell) => cell.x + (treatment.centered ? cellWidth / 2 : extent);
  return <StyleCard x={0} y={0} width={layout.width} height={layout.height} treatment={treatment}>
    {layout.rows.map((row, rowIndex) => <g key={rowIndex}>
      {row.slice(0, -1).map((cell, index) => <Connector key={cell.index}
        x1={markerX(cell) + extent} y1={cell.y + lineY}
        x2={markerX(row[index + 1]) - extent} y2={cell.y + lineY}
        lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
      {row.map((cell) => <g key={cell.index}>
        <TextLines textLines={cell.year} x={cell.x + (treatment.centered ? cellWidth / 2 : 0)} y={cell.y}
          anchor={anchor} textColor={accentPaint(colors[cell.index], "outline", theme).icon} />
        <Marker x={markerX(cell)} y={cell.y + lineY} size={options.markerSize} kind={options.markerKind} color={colors[cell.index]} />
        <TitleBlock titleBlock={cell.block} x={cell.x + (treatment.centered ? cellWidth / 2 : 0)} y={cell.y + textY} anchor={anchor} />
      </g>)}
    </g>)}
  </StyleCard>;
}
