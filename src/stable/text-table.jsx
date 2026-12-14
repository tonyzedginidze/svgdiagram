import React from "react";
import { StyleCard } from "./style-card.jsx";
import { Divider } from "../primitives/divider.jsx";
import { TextLines } from "../primitives/text-lines.jsx";
import { useTheme } from "../themes/theme-context.js";
import { wrapLines } from "../text/text-blocks.js";
import { evenCeil } from "../layout/coordinates.js";
import {
  styleGeometry,
  styleText,
  cardShadowReach,
  DESIGN_STYLE_OPTIONS,
} from "./design-styles.js";
export const TABLE_STYLE_OPTIONS = Object.freeze(
  Object.fromEntries(
    [
      "cardShape",
      "borderWeight",
      "cardFill",
      "finish",
      "shadow",
      "typography",
      "spacing",
    ].map((key) => [key, DESIGN_STYLE_OPTIONS[key]]),
  ),
);
const CELL = Object.freeze({
  firstWidth: 180,
  width: 140,
  wordCap: 480,
  minimumTableWidth: 320,
});
export function layoutTextTable(
  { columns, rows, note, strongColumns = [0], rowHeads = true },
  measureText,
  options,
) {
  const treatment = styleGeometry(options),
    style = styleText(options),
    { padding, gap, textScale } = treatment;
  const measure = (text, index, heading = false) =>
    wrapLines(text, {
      style:
        heading || strongColumns.includes(index)
          ? style.title
          : style.description,
      maxWidth: (index === 0 ? CELL.firstWidth : CELL.width) * textScale,
      wordCap: CELL.wordCap * textScale,
      measureText,
    });
  const heads = columns.map((c, i) => measure(c, i, true)),
    cells = rows.map((r) =>
      r.map((c, i) => ({
        ...measure(c.text ?? c, i),
        muted: c.muted === true,
      })),
    );
  const widths = heads.map((h, i) =>
    evenCeil(Math.max(h.width, ...cells.map((r) => r[i].width)) + gap * 2),
  );
  const extraWidth =
    Math.max(
      0,
      CELL.minimumTableWidth * textScale -
        padding * 2 -
        widths.reduce((sum, width) => sum + width, 0),
    ) / widths.length;
  let x = padding;
  const positions = widths.map((naturalWidth) => {
    const width = naturalWidth + extraWidth;
    const p = { x, width };
    x += width;
    return p;
  });
  const tableWidth = evenCeil(x + padding),
    headHeight = Math.max(...heads.map((h) => h.height));
  let y = padding + headHeight + gap;
  const headerRule = y;
  const placed = cells.map((c) => {
    const height = Math.max(...c.map((t) => t.height)) + gap * 2;
    const r = { cells: c, y, height };
    y += height;
    return r;
  });
  const tableHeight = evenCeil(y + padding),
    noteText = wrapLines(note, {
      style: style.description,
      maxWidth: tableWidth - padding * 2,
      wordCap: CELL.wordCap * textScale,
      measureText,
    }),
    noteY = tableHeight + gap;
  return {
    width: tableWidth + cardShadowReach(options),
    height: evenCeil(noteY + noteText.height),
    tableWidth,
    tableHeight,
    treatment,
    heads,
    positions,
    rowHeads,
    headHeight,
    headerRule,
    rows: placed,
    note: noteText,
    noteY,
  };
}
function TableCells({ layout: l }) {
  const theme = useTheme(),
    { padding } = l.treatment;
  return (
    <g>
      {l.heads.map((h, i) => (
        <TextLines
          key={i}
          textLines={h}
          x={
            l.positions[i].x +
            (i === 0 && l.rowHeads ? l.treatment.gap : l.positions[i].width / 2)
          }
          y={padding + (l.headHeight - h.height) / 2}
          anchor={i === 0 && l.rowHeads ? "start" : "middle"}
        />
      ))}
      <Divider
        x={padding}
        y={l.headerRule}
        length={l.tableWidth - padding * 2}
      />
      {l.rows.map((r, i) => (
        <g key={i}>
          {r.cells.map((c, j) => (
            <TextLines
              key={j}
              textLines={c}
              x={
                l.positions[j].x +
                (j === 0 && l.rowHeads
                  ? l.treatment.gap
                  : l.positions[j].width / 2)
              }
              y={r.y + (r.height - c.height) / 2}
              anchor={j === 0 && l.rowHeads ? "start" : "middle"}
              textColor={c.muted ? theme.colors.muted : theme.colors.body}
            />
          ))}
          {i < l.rows.length - 1 && (
            <Divider
              x={padding}
              y={r.y + r.height}
              length={l.tableWidth - padding * 2}
            />
          )}
        </g>
      ))}
    </g>
  );
}
export function TextTable({ layout: l }) {
  const theme = useTheme();
  return (
    <g>
      <StyleCard
        x={0}
        y={0}
        width={l.tableWidth}
        height={l.tableHeight}
        treatment={l.treatment}
      >
        <TableCells layout={l} />
      </StyleCard>
      <TextLines
        textLines={l.note}
        x={l.treatment.padding}
        y={l.noteY}
        textColor={theme.colors.muted}
      />
    </g>
  );
}
