import React from "react";
import {
  Icon,
  TitleBlock,
  TextLines,
  wrapTitleBlock,
  wrapLines,
  TYPE_SCALE,
  useTheme,
  itemColors,
  Connector,
} from "svgdiagram-ai/kit";
const UNITS = Object.freeze({
  margin: 18,
  size: 22,
  step: 26,
  columns: 12,
  gap: 24,
  rowGap: 18,
});
export function layoutDiagram(p, measureText) {
  const metrics = p.metrics.map((m) => ({
      ...m,
      text: wrapTitleBlock(m, {
        maxWidth: 178,
        wordCap: 240,
        measureText,
        style: {
          title: TYPE_SCALE.title,
          description: TYPE_SCALE.small,
          gap: 6,
        },
      }),
      share: wrapLines(
        m.numerator === null
          ? m.denominator === null
            ? p.unknownLabel
            : p.unknownLabel + " / " + m.denominator
          : m.numerator + " / " + m.denominator,
        {
          maxWidth: 122,
          wordCap: 220,
          style: TYPE_SCALE.smallStrong,
          measureText,
        },
      ),
      gridRows:
        m.denominator === null ? 0 : Math.ceil(m.denominator / UNITS.columns),
    })),
    labelWidth = Math.max(178, ...metrics.map((m) => m.text.width)),
    gridWidth = UNITS.columns * UNITS.step - 4,
    shareWidth = Math.max(122, ...metrics.map((m) => m.share.width)),
    gridX = UNITS.margin + labelWidth + UNITS.gap,
    shareX = gridX + gridWidth + UNITS.gap,
    width = shareX + shareWidth + UNITS.margin;
  let y = UNITS.margin;
  for (const m of metrics) {
    m.y = y;
    m.height =
      Math.max(m.text.height, m.gridRows * UNITS.step, m.share.height) + 24;
    y += m.height + UNITS.rowGap;
  }
  const note = wrapLines(p.footnote, {
    maxWidth: width - 36,
    wordCap: width - 36,
    style: TYPE_SCALE.small,
    measureText,
  });
  return {
    metrics,
    labelWidth,
    gridWidth,
    gridX,
    shareX,
    note,
    noteY: y,
    width,
    height: y + note.height + 18,
  };
}
export function DiagramBody({ layout: l }) {
  const theme = useTheme(),
    colors = itemColors(l.metrics.length, {
      colors: "palette",
      palette: theme.colors.palette,
    });
  return (
    <g>
      {l.metrics.map((m, i) => {
        const cy = m.y + m.height / 2,
          gridTop = cy - (m.gridRows * UNITS.step) / 2;
        return (
          <g key={i}>
            <TitleBlock
              titleBlock={m.text}
              x={UNITS.margin}
              y={cy - m.text.height / 2}
            />
            {m.denominator === null ? (
              <Connector
                x1={l.gridX}
                y1={cy}
                x2={l.gridX + l.gridWidth}
                y2={cy}
                color={theme.colors.edge}
                dash="dashed"
              />
            ) : (
              Array.from({ length: m.denominator }, (_, j) => (
                <Icon
                  key={j}
                  icon="tabler:user-filled"
                  x={l.gridX + (j % UNITS.columns) * UNITS.step}
                  y={gridTop + Math.floor(j / UNITS.columns) * UNITS.step}
                  size={UNITS.size}
                  color={
                    m.numerator === null
                      ? theme.colors.rule
                      : j < m.numerator
                        ? colors[i]
                        : theme.colors.edge
                  }
                />
              ))
            )}
            <TextLines
              textLines={m.share}
              x={l.shareX}
              y={cy - m.share.height / 2}
              textColor={
                m.numerator === null ? theme.colors.muted : theme.colors.strong
              }
            />
          </g>
        );
      })}
      <TextLines
        textLines={l.note}
        x={UNITS.margin}
        y={l.noteY}
        textColor={theme.colors.muted}
      />
    </g>
  );
}
