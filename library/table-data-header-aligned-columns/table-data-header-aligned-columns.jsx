import React from "react";
import { Divider, StyleCard, TYPE_SCALE, TextLines, cardShadowReach, evenCeil, styleGeometry, styleText, useTheme, wrapLines } from "svgdiagram-ai/kit";

// Columns share their widest measured cell; a long word widens a column up to wordCap before the wrap throws.
const COLUMN = Object.freeze({ maxWidth: 220, wordCap: 480 });
// The room above and below a row's text, as a share of the treatment gap, so a twelve-row table stays compact.
const ROW_INSET = 0.5;

export function layoutDataTable({ columns, rows, footer }, measureText, options) {
  const treatment = styleGeometry(options), text = styleText(options);
  const { padding, gap, textScale } = treatment;
  const inset = Math.round(gap * ROW_INSET);
  const wrap = (value, style) => wrapLines(value, { style, maxWidth: COLUMN.maxWidth * textScale, wordCap: COLUMN.wordCap * textScale, measureText });
  const headers = columns.map(column => wrapLines(column.label.toUpperCase(), { style: TYPE_SCALE.eyebrow, maxWidth: COLUMN.maxWidth, wordCap: COLUMN.wordCap, measureText }));
  const measureRow = (values, rowStyle) => values.map((value, index) => wrap(value, index === 0 ? text.title : rowStyle));
  const body = rows.map(row => measureRow(row.values, text.description));
  const closing = footer && measureRow(footer, TYPE_SCALE.bodyStrong);
  const widths = columns.map((_, index) => evenCeil(Math.max(headers[index].width, ...body.map(row => row[index].width), closing?.[index].width ?? 0)));
  const columnGap = gap * 2;
  const lefts = widths.map((_, index) => padding + widths.slice(0, index).reduce((sum, width) => sum + width + columnGap, 0));
  const shadow = cardShadowReach(options);
  const contentWidth = lefts.at(-1) + widths.at(-1) + padding;
  const headerHeight = Math.max(...headers.map(block => block.height));
  const rowHeight = cells => Math.max(...cells.map(block => block.height)) + inset * 2;
  let cursor = padding + headerHeight + inset;
  const ruleY = cursor;
  const laid = [...body, ...(closing ? [closing] : [])].map(cells => {
    const top = cursor;
    cursor += rowHeight(cells);
    return { cells, top, bottom: cursor, center: top + (cursor - top) / 2 };
  });
  return {
    treatment, shadow, headers, columns: columns.map((column, index) => ({ kind: column.kind, left: lefts[index], width: widths[index] })),
    headerCenter: padding + headerHeight / 2, ruleY, rows: laid, hasFooter: Boolean(closing),
    width: evenCeil(contentWidth + shadow), height: evenCeil(cursor + padding - inset + shadow), ruleLength: contentWidth - padding * 2,
  };
}

const columnAnchor = column => column.kind === "number" ? { x: column.left + column.width, anchor: "end" } : { x: column.left, anchor: "start" };

function TableContents({ layout }) {
  const { colors } = useTheme();
  const { treatment, columns, headers, headerCenter, ruleY, rows, hasFooter, ruleLength } = layout;
  const rowRules = rows.slice(0, -1).map(row => row.bottom);
  return <g>
    {headers.map((block, index) => <TextLines key={index} textLines={block} {...columnAnchor(columns[index])} y={headerCenter - block.height / 2} />)}
    <Divider x={treatment.padding} y={ruleY} length={ruleLength} />
    {rows.map((row, rowIndex) => row.cells.map((block, index) => (
      <TextLines key={`${rowIndex}-${index}`} textLines={block} {...columnAnchor(columns[index])} y={row.center - block.height / 2} textColor={index === 0 || (hasFooter && rowIndex === rows.length - 1) ? colors.strong : undefined} />
    )))}
    {rowRules.map(y => <Divider key={y} x={treatment.padding} y={y} length={ruleLength} />)}
  </g>;
}

export function DataTableBody({ layout, options }) {
  return <StyleCard x={0} y={0} width={layout.width} height={layout.height} color={options.accent} treatment={layout.treatment}>
    <TableContents layout={layout} />
  </StyleCard>;
}
