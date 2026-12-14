import React from "react";
import {
  BADGE_SIZES, Badge, Divider, Pill, ProgressBar, PROGRESS_BAR_SIZES, STATUS_TONES, StyleCard, TextLines, TitleBlock,
  TYPE_SCALE, evenCeil, itemColors, measurePill, measureProgressLabel, styleGeometry, styleText,
  useTheme, wrapEyebrow, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";
import { progressShare } from "./values.js";

// Columns widen for whole words and share the largest measured cell in each column.
const COLUMN = Object.freeze({ itemMin: 100, itemMax: 220, wordCap: 420, valueMax: 160, headerMax: 160 });
// Progress bars reserve a measured percentage label beyond their track.
const PROGRESS = Object.freeze({ length: 88, size: "md" });

export function layoutStatusTable({ itemLabel, columns, statusLabel, rows }, measureText, options) {
  const treatment = styleGeometry(options);
  const text = styleText(options);
  const { padding, gap, textScale } = treatment;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const header = (label) => {
    const block = wrapLines(label.toUpperCase(), { style: TYPE_SCALE.eyebrow, maxWidth: COLUMN.headerMax,
      wordCap: COLUMN.wordCap, measureText });
    return wrapEyebrow(label, { maxWidth: Math.max(COLUMN.headerMax, block.width), measureText });
  };
  const headers = [header(itemLabel), ...columns.map((column) => header(column.label)), ...(statusLabel ? [header(statusLabel)] : [])];
  const items = rows.map((row) => wrapTitleBlock({ title: row.title, description: row.description }, {
    maxWidth: COLUMN.itemMax, wordCap: COLUMN.wordCap * textScale, measureText, style: text,
  }));
  const values = rows.map((row) => row.values.map((value, index) => {
    if (columns[index].kind === "progress") {
      const label = measureProgressLabel(value, { measureText, style: text.description });
      return { label, share: progressShare(value), width: PROGRESS.length + label.width, height: label.height };
    }
    return wrapLines(value, { style: text.description, maxWidth: COLUMN.valueMax, wordCap: COLUMN.wordCap, measureText });
  }));
  const pills = rows.map((row) => row.status ? measurePill(row.status, { dot: true, measureText }) : null);
  const itemWidth = evenCeil(Math.max(COLUMN.itemMin, headers[0].width, ...items.map((item) => iconSize + gap + item.width)));
  const widths = [itemWidth, ...columns.map((_, index) => evenCeil(Math.max(headers[index + 1].width, ...values.map((row) => row[index].width)))),
    ...(statusLabel ? [evenCeil(Math.max(headers.at(-1).width, ...pills.map((pill) => pill.width)))] : [])];
  const lefts = [];let cursor = padding;
  for (const width of widths) { lefts.push(cursor); cursor += width + gap; }
  const width = cursor - gap + padding;
  const headerHeight = evenCeil(Math.max(...headers.map((block) => block.height)) + padding * 2);
  const rowHeight = evenCeil(Math.max(iconSize, ...items.map((item) => item.height), ...values.flat().map((block) => block.height),
    ...pills.map((pill) => pill?.height || 0)) + padding * 2);
  return {
    treatment, width, height: headerHeight + rowHeight * rows.length + padding, headerHeight, rowHeight, iconSize,
    headers, lefts, widths,
    columns: columns.map((column, index) => ({ kind: column.kind, left: lefts[index + 1], width: widths[index + 1] })),
    rows: rows.map((_, index) => ({ center: headerHeight + index * rowHeight + rowHeight / 2,
      bottom: headerHeight + (index + 1) * rowHeight, item: items[index], values: values[index], pill: pills[index] })),
  };
}

const columnAnchor = (column) => column.kind === "number"
  ? { x: column.left + column.width, anchor: "end" } : { x: column.left, anchor: "start" };

function TableContents({ rows, layout, options }) {
  const theme = useTheme();
  const accents = itemColors(rows.length, { ...options, palette: options.palette || theme.colors.palette });
  const { treatment, headerHeight, iconSize, lefts, widths } = layout;
  const { padding, gap, centered } = treatment;
  return <g>
    {layout.headers.map((block, index) => {
      const column = layout.columns[index - 1];
      const position = column ? columnAnchor(column) : { x: lefts[index] + (centered ? widths[index] / 2 : 0), anchor: centered ? "middle" : "start" };
      return <TextLines key={index} textLines={block} {...position} y={(headerHeight - block.height) / 2} />;
    })}
    <Divider x={padding} y={headerHeight} length={layout.width - padding * 2} />
    {rows.map((row, index) => {
      const laid = layout.rows[index];
      const itemX = lefts[0];
      const color = accents[index];
      return <g key={index}>
        <Badge icon={row.icon} size={treatment.icon} x={itemX} y={laid.center - iconSize / 2}
          radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
        <TitleBlock titleBlock={laid.item} x={itemX + iconSize + gap} y={laid.center - laid.item.height / 2} />
        {laid.values.map((block, valueIndex) => {
          const column = layout.columns[valueIndex];
          return column.kind === "progress"
            ? <ProgressBar key={valueIndex} x={column.left} y={laid.center - PROGRESS_BAR_SIZES[PROGRESS.size].thickness / 2} length={PROGRESS.length} size={PROGRESS.size}
              value={block.share} label={block.label} color={options.cardFill === "solid" ? theme.colors.strong : color} />
            : <TextLines key={valueIndex} textLines={block} {...columnAnchor(column)} y={laid.center - block.height / 2} />;
        })}
        {laid.pill && <Pill pill={laid.pill} x={lefts.at(-1) + (centered ? (widths.at(-1) - laid.pill.width) / 2 : 0)}
          y={laid.center - laid.pill.height / 2} color={STATUS_TONES[row.tone]} />}
        {index < rows.length - 1 && <Divider x={padding} y={laid.bottom} length={layout.width - padding * 2} />}
      </g>;
    })}
  </g>;
}

export function StatusTableBody({ rows, layout, options }) {
  return <StyleCard x={0} y={0} width={layout.width} height={layout.height} color={options.accent} treatment={layout.treatment}>
    <TableContents rows={rows} layout={layout} options={options} />
  </StyleCard>;
}
