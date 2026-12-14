import React from "react";
import {
  TextLines,
  wrapLines,
  TYPE_SCALE,
  useTheme,
  itemColors,
  accentTint,
  Surface,
} from "svgdiagram-ai/kit";
const GRID = Object.freeze({ margin: 18, pad: 14, cellMin: 104, rowMin: 58 });
export function layoutDiagram(p, measureText) {
  const rows = p.rows.map((r) => ({
      ...r,
      text: wrapLines(r.name, {
        maxWidth: 138,
        wordCap: 220,
        style: TYPE_SCALE.bodyStrong,
        measureText,
      }),
    })),
    columns = p.columns.map((c) => ({
      ...c,
      text: wrapLines(c.name, {
        maxWidth: 92,
        wordCap: 220,
        style: TYPE_SCALE.smallStrong,
        measureText,
      }),
    }));
  const cell = Math.max(GRID.cellMin, ...columns.map((c) => c.text.width + 24));
  const row = Math.max(GRID.rowMin, ...rows.map((r) => r.text.height + 24)),
    labelWidth = Math.max(138, ...rows.map((r) => r.text.width));
  const rowAxis = wrapLines(p.rowAxis, {
      maxWidth: labelWidth,
      wordCap: 220,
      style: TYPE_SCALE.small,
      measureText,
    }),
    columnAxis = wrapLines(p.columnAxis, {
      maxWidth: cell * columns.length,
      wordCap: 220,
      style: TYPE_SCALE.small,
      measureText,
    });
  const x = GRID.margin + labelWidth + 24,
    roofHeight = (cell * columns.length) / 4,
    roofTop = GRID.margin + columnAxis.height + 16,
    headingTop = roofTop + roofHeight + 12,
    headingHeight = Math.max(...columns.map((c) => c.text.height)) + 24,
    y = headingTop + headingHeight;
  const width = x + cell * columns.length + GRID.margin;
  let keyX = GRID.margin;
  const codes = ["A", "B", "C"].map((code) => {
    const c = p.codes.find((c) => c.code === code),
      text = wrapLines(code + "  " + c.label, {
        maxWidth: 220,
        wordCap: 250,
        style: TYPE_SCALE.small,
        measureText,
      }),
      entry = {
        ...c,
        text,
        mark: wrapLines(code, {
          maxWidth: 20,
          measureText,
          style: TYPE_SCALE.smallStrong,
        }),
        x: keyX,
      };
    keyX += text.width + 28;
    return entry;
  });
  const note = wrapLines(p.footnote, {
    maxWidth: width - 36,
    wordCap: width - 36,
    style: TYPE_SCALE.small,
    measureText,
  });
  const keyY = y + row * rows.length + 24,
    noteY = keyY + Math.max(...codes.map((c) => c.text.height)) + 18;
  return {
    p,
    rows,
    columns,
    cell,
    row,
    labelWidth,
    rowAxis,
    columnAxis,
    x,
    y,
    roofTop,
    roofHeight,
    headingTop,
    headingHeight,
    codes,
    keyY,
    note,
    noteY,
    width: Math.max(width, keyX),
    height: noteY + note.height + 18,
  };
}
export function DiagramBody({ layout: l }) {
  const theme = useTheme(),
    colors = itemColors(l.columns.length, {
      colors: "palette",
      palette: theme.colors.palette,
    });
  return (
    <g>
      <TextLines
        textLines={l.columnAxis}
        x={l.x + (l.cell * l.columns.length) / 2}
        y={GRID.margin}
        anchor="middle"
        textColor={theme.colors.muted}
      />
      {l.columns.flatMap((column, i) =>
        l.columns.slice(i + 1).map((other, j) => {
          const k = i + j + 1,
            cx = l.x + ((i + k + 1) * l.cell) / 2,
            cy =
              l.roofTop +
              l.roofHeight -
              ((k - i - 1) * l.cell) / 4 -
              l.cell / 4;
          const edge = l.p.edges.find(
            (e) =>
              (e.from === column.id && e.to === other.id) ||
              (e.to === column.id && e.from === other.id),
          );
          return (
            <g key={column.id + ":" + other.id}>
              <path
                d={`M${cx} ${cy - l.cell / 4}L${cx + l.cell / 2} ${cy}L${cx} ${cy + l.cell / 4}L${cx - l.cell / 2} ${cy}Z`}
                fill={theme.colors.soft}
                stroke={theme.colors.edge}
                strokeWidth={1}
              />
              {edge ? (
                <TextLines
                  textLines={
                    l.codes.find(
                      (c) => c.code === (edge.kind === "reinforce" ? "B" : "C"),
                    ).mark
                  }
                  x={cx}
                  y={cy - 8}
                  anchor="middle"
                />
              ) : null}
            </g>
          );
        }),
      )}
      <TextLines
        textLines={l.rowAxis}
        x={GRID.margin}
        y={l.headingTop + l.headingHeight - l.rowAxis.height - 12}
        textColor={theme.colors.muted}
      />
      {l.columns.map((c, i) => (
        <g key={c.id}>
          <Surface
            x={l.x + i * l.cell + 2}
            y={l.headingTop}
            width={l.cell - 4}
            height={l.headingHeight - 4}
            fill={accentTint(colors[i], theme)}
            border={false}
          />
          <TextLines
            textLines={c.text}
            x={l.x + (i + 0.5) * l.cell}
            y={l.headingTop + (l.headingHeight - c.text.height) / 2}
            anchor="middle"
          />
        </g>
      ))}
      {l.rows.map((r, j) => (
        <g key={r.id}>
          <TextLines
            textLines={r.text}
            x={l.x - 18}
            y={l.y + j * l.row + (l.row - r.text.height) / 2}
            anchor="end"
          />
          {l.columns.map((c, i) => {
            const marked = l.p.cells.some(
              (e) => e.row === r.id && e.column === c.id,
            );
            return (
              <g key={c.id}>
                <rect
                  x={l.x + i * l.cell}
                  y={l.y + j * l.row}
                  width={l.cell}
                  height={l.row}
                  fill={
                    marked ? accentTint(colors[i], theme) : theme.colors.surface
                  }
                  stroke={theme.colors.edge}
                />
                {marked ? (
                  <TextLines
                    textLines={l.codes[0].mark}
                    x={l.x + (i + 0.5) * l.cell}
                    y={l.y + j * l.row + (l.row - 16) / 2}
                    anchor="middle"
                  />
                ) : null}
              </g>
            );
          })}
        </g>
      ))}
      {l.codes.map((c) => (
        <TextLines key={c.code} textLines={c.text} x={c.x} y={l.keyY} />
      ))}
      <TextLines
        textLines={l.note}
        x={GRID.margin}
        y={l.noteY}
        textColor={theme.colors.muted}
      />
    </g>
  );
}
