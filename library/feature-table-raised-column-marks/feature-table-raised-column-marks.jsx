import React from "react";
import {
  BADGE_SIZES, Badge, Divider, Icon, Pill, StyleCard, TextLines, TitleBlock, evenCeil,
  measurePill, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Text determines each equal option column; single long words may widen every column.
const COLUMN = Object.freeze({ minWidth: 90, maxWidth: 156, wordCap: 260 });
const FEATURE = Object.freeze({ minWidth: 120, maxWidth: 200, wordCap: 370 });
const RAISED = Object.freeze({ overhang: 12 });
const MARK = Object.freeze({ dashSize: 16, icons: Object.freeze({ check: "tabler:check", partial: "tabler:circle-half-2" }) });

export function layoutFeatureTable({ columns, rows, partialLabel, highlight }, measureText, options) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const { padding, gap } = treatment;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const pill = highlight ? measurePill(highlight.label, { measureText }) : null;
  const headers = columns.map((column) => wrapTitleBlock({ title: column.name, description: column.description }, {
    maxWidth: COLUMN.maxWidth, wordCap: COLUMN.wordCap * treatment.textScale, measureText, style,
  }));
  const measured = rows.map((row) => ({
    groupName: row.group,
    group: row.group ? wrapLines(row.group, { style: style.title, maxWidth: FEATURE.maxWidth, wordCap: FEATURE.wordCap * treatment.textScale, measureText }) : null,
    feature: wrapLines(row.feature, { style: style.description, maxWidth: FEATURE.maxWidth, wordCap: FEATURE.wordCap, measureText }),
    cells: row.cells.map((cell) => cell.kind === "text" ? {
      ...cell, block: wrapLines(cell.text, { style: style.description, maxWidth: COLUMN.maxWidth, wordCap: COLUMN.wordCap, measureText }),
    } : cell),
  }));
  const columnWidth = evenCeil(Math.max(COLUMN.minWidth, pill?.width ?? 0, iconSize,
    ...headers.map((header) => header.width), ...measured.flatMap((row) => row.cells.map((cell) => cell.block?.width ?? 0))) + padding * 2);
  const featureWidth = evenCeil(Math.max(FEATURE.minWidth, ...measured.flatMap((row) => [row.feature.width, row.group?.width ?? 0])));
  const firstColumn = padding + featureWidth + gap;
  const width = firstColumn + columns.length * columnWidth + padding;
  const tableTop = pill ? pill.height / 2 + RAISED.overhang : 0;
  const headerTop = tableTop + padding;
  const headerHeight = Math.max(...headers.map((header) => header.height));
  const headerRule = headerTop + headerHeight + gap;
  const rowHeight = evenCeil(Math.max(iconSize, ...measured.flatMap((row) => [row.feature.height, ...row.cells.map((cell) => cell.block?.height ?? 0)])) + padding);
  let cursor = headerRule;
  let previousGroup;
  const placed = measured.map((row) => {
    let groupTop = null;
    if (row.group && row.groupName !== previousGroup) {
      cursor += gap;
      groupTop = cursor;
      cursor += row.group.height + gap / 2;
    }
    previousGroup = row.groupName;
    const top = cursor;
    cursor += rowHeight;
    return { ...row, groupTop, top, height: rowHeight, center: top + rowHeight / 2 };
  });
  const tableBottom = cursor + padding;
  const tableEnd = tableBottom + (highlight ? RAISED.overhang : 0);
  // The partial mark's key sits under the table, left-aligned with the feature names.
  const keyText = partialLabel === undefined ? null : wrapLines(partialLabel, { style: style.description, maxWidth: width - padding * 2 - iconSize - gap, measureText });
  const key = keyText && { text: keyText, top: tableEnd + gap, height: Math.max(iconSize, keyText.height) };
  return { width, height: key ? key.top + key.height : tableEnd, treatment, columnWidth, featureWidth,
    firstColumn, columnX: columns.map((_, index) => firstColumn + index * columnWidth),
    tableTop, tableBottom, headerTop, headerHeight, headerRule, headers, rows: placed, pill, key };
}

function TableRule({ y, layout, highlight }) {
  const { padding } = layout.treatment;
  let segments = [[padding, layout.width - padding]];
  if (highlight) {
    const left = layout.columnX[highlight.column];
    const right = left + layout.columnWidth;
    const gap = padding / 2;
    segments = [[padding, left - gap], [left + gap, right - gap], [right + gap, layout.width - padding]].filter(([start, end]) => end > start);
  }
  return <g>{segments.map(([start, end]) => <Divider key={start} x={start} y={y} length={end - start} />)}</g>;
}

function Cell({ cell, center, left, y, treatment, accent }) {
  const theme = useTheme();
  if (cell.kind === "text") return <TextLines textLines={cell.block} x={treatment.centered ? center : left + treatment.padding} y={y - cell.block.height / 2} anchor={treatment.centered ? "middle" : "start"} />;
  if (cell.kind === "dash") return <Icon icon="tabler:minus" size={MARK.dashSize} x={center - MARK.dashSize / 2} y={y - MARK.dashSize / 2} color={theme.colors.muted} />;
  const size = BADGE_SIZES[treatment.icon].badgeSize;
  return <Badge icon={MARK.icons[cell.kind]} size={treatment.icon} x={center - size / 2} y={y - size / 2} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={accent} />;
}

function TableContents({ layout, highlight, options }) {
  const { treatment, headers, columnX, columnWidth, headerTop, headerHeight } = layout;
  return <g>
    {headers.map((header, index) => <TitleBlock key={index} titleBlock={header} x={columnX[index] + (treatment.centered ? columnWidth / 2 : treatment.padding)} y={headerTop + (headerHeight - header.height) / 2} anchor={treatment.centered ? "middle" : "start"} />)}
    <TableRule y={layout.headerRule} layout={layout} highlight={highlight} />
    {layout.rows.map((row, index) => <g key={index}>
      {row.groupTop !== null && <TextLines textLines={row.group} x={treatment.padding} y={row.groupTop} />}
      <TextLines textLines={row.feature} x={treatment.padding} y={row.center - row.feature.height / 2} />
      {row.cells.map((cell, column) => <Cell key={column} cell={cell} center={columnX[column] + columnWidth / 2} left={columnX[column]} y={row.center} treatment={treatment} accent={options.accent} />)}
      {index < layout.rows.length - 1 && <TableRule y={row.top + row.height} layout={layout} highlight={highlight} />}
    </g>)}
  </g>;
}

function PartialKey({ layout, options }) {
  const { treatment, key } = layout;
  const size = BADGE_SIZES[treatment.icon].badgeSize;
  const center = key.top + key.height / 2;
  return <g>
    <Cell cell={{ kind: "partial" }} center={treatment.padding + size / 2} y={center} treatment={treatment} accent={options.accent} />
    <TextLines textLines={key.text} x={treatment.padding + size + treatment.gap} y={center - key.text.height / 2} />
  </g>;
}

export function FeatureTableBody({ highlight, layout, options }) {
  const { treatment, tableTop, tableBottom, width, columnWidth } = layout;
  return <g>
    <StyleCard x={0} y={tableTop} width={width} height={tableBottom - tableTop} treatment={treatment}>
      {highlight && <g>
        <StyleCard x={layout.columnX[highlight.column]} y={tableTop - RAISED.overhang} width={columnWidth} height={tableBottom - tableTop + RAISED.overhang * 2} color={options.accent} treatment={{ ...treatment, options: { ...treatment.options, cardFill: "tinted", shadow: "none" } }} />
        <Pill pill={layout.pill} x={layout.columnX[highlight.column] + (columnWidth - layout.pill.width) / 2} y={0} color={options.accent} />
      </g>}
      <TableContents layout={layout} highlight={highlight} options={options} />
    </StyleCard>
    {layout.key && <PartialKey layout={layout} options={options} />}
  </g>;
}
