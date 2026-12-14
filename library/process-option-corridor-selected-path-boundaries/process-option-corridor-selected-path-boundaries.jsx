import React from "react";
import {
  TextLines,
  wrapLines,
  TYPE_SCALE,
  useTheme,
  itemColors,
  accentTint,
  Surface,
  Connector,
  Marker,
} from "svgdiagram-ai/kit";
const CORRIDOR = Object.freeze({ margin: 18, gap: 34, inset: 16 });
export function layoutDiagram(p, measureText) {
  const stages = p.stages.map((s, index) => ({
    ...s,
    index,
    text: wrapLines(s.name, {
      maxWidth: 130,
      wordCap: 220,
      style: TYPE_SCALE.title,
      measureText,
    }),
    nodes: p.nodes
      .filter((n) => n.stage === s.id)
      .map((n) => ({
        ...n,
        text: wrapLines(n.label, {
          maxWidth: 126,
          wordCap: 220,
          style: TYPE_SCALE.smallStrong,
          measureText,
        }),
      })),
  }));
  const cellWidth = Math.max(
      150,
      ...stages.map((s) => s.text.width + 24),
      ...stages.flatMap((s) => s.nodes.map((n) => n.text.width + 40)),
    ),
    pitch = Math.max(
      66,
      ...stages.flatMap((s) => s.nodes.map((n) => n.text.height + 26)),
    ),
    headingHeight = Math.max(...stages.map((s) => s.text.height));
  const top = CORRIDOR.margin + headingHeight + 32,
    maxCount = Math.max(...stages.map((s) => s.nodes.length)),
    cy = top + (maxCount * pitch) / 2;
  for (const s of stages) {
    s.x = CORRIDOR.margin + s.index * (cellWidth + CORRIDOR.gap);
    s.top = cy - (s.nodes.length * pitch) / 2;
    s.bottom = cy + (s.nodes.length * pitch) / 2;
    s.nodes.forEach((n, j) => {
      n.x = s.x + 16;
      n.y = s.top + j * pitch + pitch / 2;
      n.labelX = s.x + 32;
    });
  }
  const width =
    CORRIDOR.margin * 2 +
    stages.length * cellWidth +
    (stages.length - 1) * CORRIDOR.gap;
  const key = wrapLines(p.flagLabel, {
      maxWidth: width - 72,
      wordCap: width - 72,
      style: TYPE_SCALE.smallStrong,
      measureText,
    }),
    note = wrapLines(p.footnote, {
      maxWidth: width - 36,
      wordCap: width - 36,
      style: TYPE_SCALE.small,
      measureText,
    });
  const keyY = top + maxCount * pitch + 28;
  return {
    stages,
    cellWidth,
    pitch,
    cy,
    key,
    keyY,
    note,
    width,
    height: keyY + key.height + 18 + note.height + 18,
  };
}
export function DiagramBody({ layout: l }) {
  const theme = useTheme(),
    colors = itemColors(l.stages.length, {
      colors: "palette",
      palette: theme.colors.palette,
    });
  const selected = l.stages.map((s) => s.nodes.find((n) => n.flagged));
  return (
    <g>
      {l.stages.map((s, i) => {
        const next = l.stages[i + 1],
          right = s.x + l.cellWidth + (next ? CORRIDOR.gap / 2 : 0);
        return (
          <g key={s.id}>
            <path
              d={`M${s.x - (i ? CORRIDOR.gap / 2 : 0)} ${i ? (l.stages[i - 1].top + s.top) / 2 : s.top}L${s.x} ${s.top}H${s.x + l.cellWidth}L${right} ${next ? (s.top + next.top) / 2 : s.top}V${next ? (s.bottom + next.bottom) / 2 : s.bottom}L${s.x + l.cellWidth} ${s.bottom}H${s.x}L${s.x - (i ? CORRIDOR.gap / 2 : 0)} ${i ? (l.stages[i - 1].bottom + s.bottom) / 2 : s.bottom}Z`}
              fill={accentTint(colors[i], theme)}
            />
            <TextLines
              textLines={s.text}
              x={s.x + l.cellWidth / 2}
              y={CORRIDOR.margin}
              anchor="middle"
            />
          </g>
        );
      })}
      {selected.slice(1).map((n, i) => {
        const stage = l.stages[i],
          mid = stage.x + l.cellWidth + CORRIDOR.gap / 2,
          points = [
            [stage.x + l.cellWidth - 12, selected[i].y],
            [mid, selected[i].y],
            [mid, n.y],
            [n.x, n.y],
          ].filter(
            (p, j, a) => !j || p[0] !== a[j - 1][0] || p[1] !== a[j - 1][1],
          );
        return (
          <Connector
            key={i}
            route="orthogonal"
            points={points}
            color={theme.colors.accent}
            lineWidth={2}
          />
        );
      })}
      {l.stages.flatMap((s, i) =>
        s.nodes.map((n) => (
          <g key={n.id}>
            <Surface
              x={s.x + 24}
              y={n.y - n.text.height / 2 - 8}
              width={l.cellWidth - 36}
              height={n.text.height + 16}
              fill={
                n.flagged ? theme.colors.surface : accentTint(colors[i], theme)
              }
              border={false}
            />
            <Marker
              x={n.x}
              y={n.y}
              size="sm"
              kind={n.flagged ? "solid" : "hollow"}
              color={n.flagged ? theme.colors.accent : theme.colors.muted}
            />
            <TextLines
              textLines={n.text}
              x={n.labelX}
              y={n.y - n.text.height / 2}
            />
          </g>
        )),
      )}
      <Connector
        x1={CORRIDOR.margin}
        y1={l.keyY + 8}
        x2={CORRIDOR.margin + 22}
        y2={l.keyY + 8}
        color={theme.colors.accent}
        lineWidth={2}
      />
      <TextLines textLines={l.key} x={CORRIDOR.margin + 32} y={l.keyY} />
      <TextLines
        textLines={l.note}
        x={CORRIDOR.margin}
        y={l.keyY + l.key.height + 18}
        textColor={theme.colors.muted}
      />
    </g>
  );
}
