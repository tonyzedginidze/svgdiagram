import React from "react";
import {
  StyleShape,
  Surface,
  TextLines,
  Pill,
  measurePill,
  wrapLines,
  styleText,
  styleGeometry,
  useTheme,
} from "svgdiagram-ai/kit";
// The categorical board is tilted, while all text stays upright.
const BOARD = Object.freeze({ left: 130, top: 96, skew: 70 });
export function layoutDiagram(p, measureText, options) {
  const geometry = styleGeometry(options),
    styles = styleText(options);
  const rows = p.rows.map((row) => measurePill(row.name, { measureText })),
    columns = p.columns.map((column) =>
      measurePill(column.name, { measureText }),
    );
  const entries = p.entries.map((entry) => ({
    ...entry,
    pill: measurePill(entry.label, { measureText }),
  }));
  const rowAxis = wrapLines(p.rowAxis, {
      style: styles.title,
      maxWidth: 110,
      wordCap: 200,
      measureText,
    }),
    columnAxis = wrapLines(p.columnAxis, {
      style: styles.title,
      maxWidth: 350,
      wordCap: 350,
      measureText,
    });
  const cellWidth = Math.max(
    230,
    ...entries.map((entry) => entry.pill.width + 32),
    ...columns.map((pill) => pill.width + 32),
  );
  const cellHeight = Math.max(
    100,
    ...entries.map((entry) => entry.pill.height * 2 + geometry.gap + 30),
  );
  const left = Math.max(BOARD.left, 12 + rowAxis.width + 24 + Math.max(...rows.map((pill) => pill.width)) + 12),
    columnY = Math.max(48, 8 + columnAxis.height + 16),
    top = Math.max(BOARD.top, columnY + Math.max(...columns.map((pill) => pill.height)) + 24);
  return {
    left,
    top,
    columnY,
    geometry,
    rows,
    columns,
    entries,
    rowAxis,
    columnAxis,
    cellWidth,
    cellHeight,
    width: left + cellWidth * 2 + BOARD.skew + 20,
    height: top + cellHeight * 2 + 24,
  };
}
export function DiagramBody({ layout: l, options }) {
  const theme = useTheme(),
    accent = options.accent ?? theme.colors.accent,
    treatment = {
      ...l.geometry,
      options: {
        ...options,
        cardFill: "tinted",
        borderWeight: "none",
        shadow: "none",
      },
    };
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} border={false} />
      <TextLines
        textLines={l.columnAxis}
        x={l.left + l.cellWidth + BOARD.skew / 2}
        y={8}
        anchor="middle"
      />
      <TextLines
        textLines={l.rowAxis}
        x={12}
        y={l.top + l.cellHeight - l.rowAxis.height / 2}
      />
      {[0, 1].flatMap((row) =>
        [0, 1].map((column) => {
          const top = l.top + row * l.cellHeight,
            left =
              l.left + column * l.cellWidth + (1 - row / 2) * BOARD.skew,
            shift = BOARD.skew / 2;
          const points = [
            [left + 4, top + 4],
            [left + l.cellWidth - 4, top + 4],
            [left + l.cellWidth - shift - 4, top + l.cellHeight - 4],
            [left - shift + 4, top + l.cellHeight - 4],
          ];
          const entries = l.entries.filter(
              (entry) => entry.row === row && entry.column === column,
            ),
            cx = left + l.cellWidth / 2 - shift / 2;
          return (
            <StyleShape
              key={`${row}:${column}`}
              points={points}
              color={accent}
              treatment={treatment}
            >
              {entries.map((entry, index) => (
                <Pill
                  key={index}
                  pill={entry.pill}
                  x={cx - entry.pill.width / 2}
                  y={top + 25 + index * (entry.pill.height + 12)}
                  color={accent}
                />
              ))}
            </StyleShape>
          );
        }),
      )}
      {l.columns.map((pill, index) => (
        <Pill
          key={index}
          pill={pill}
          x={
            l.left +
            BOARD.skew +
            (index + 0.5) * l.cellWidth -
            pill.width / 2
          }
          y={l.columnY}
        />
      ))}
      {l.rows.map((pill, index) => (
        <Pill
          key={index}
          pill={pill}
          x={l.left + BOARD.skew * (0.75 - index * 0.5) - pill.width - 12}
          y={l.top + (index + 0.5) * l.cellHeight - pill.height / 2}
        />
      ))}
    </g>
  );
}
