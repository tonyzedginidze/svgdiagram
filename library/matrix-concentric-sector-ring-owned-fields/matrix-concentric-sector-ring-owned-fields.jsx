import React from "react";
import {
  Pill,
  TextLines,
  Surface,
  measurePill,
  wrapLines,
  styleText,
  itemColors,
  accentTint,
  textOn,
  sectorPath,
  pointOnCircle,
  radialBoxReach,
  evenCeil,
  useTheme,
} from "svgdiagram-ai/kit";
const GRID = Object.freeze({ inner: 48, band: 42, labelWidth: 96, margin: 32 });
export function layoutDiagram(p, measureText, options) {
  const s = styleText(options);
  const cells = p.cells.map((c) => ({
    ...c,
    block: wrapLines(c.label, {
      style: s.title,
      maxWidth: GRID.labelWidth,
      wordCap: 180,
      measureText,
    }),
  }));
  const center = measurePill(p.center, { measureText });
  const inner = evenCeil(
    Math.max(GRID.inner, Math.hypot(center.width, center.height) / 2 + 12),
  );
  const bands = p.rows.map((v, row) =>
    evenCeil(
      Math.max(
        GRID.band,
        ...cells.filter((c) => c.row === row).map((c) => c.block.width + 28),
      ),
    ),
  );
  const starts = bands.map(
    (v, i) => inner + bands.slice(0, i).reduce((a, b) => a + b, 0),
  );
  const outer = inner + bands.reduce((a, b) => a + b, 0);
  const names = p.columns.map((v, i) => {
    const pill = measurePill(v.name, { measureText }),
      angle = (i * 360) / p.columns.length,
      radius = outer + radialBoxReach({ width: pill.width, height: pill.height, angle }) + 12;
    const [x, y] = pointOnCircle({ cx: 0, cy: 0, radius, angle });
    return { pill, x: x - pill.width / 2, y: y - pill.height / 2 };
  });
  const rings = p.rows.map((v, i) => ({
    pill: measurePill(`${i + 1} · ${v.name}`, { measureText }),
    number: measurePill(String(i + 1), { measureText }),
  }));
  const legendLeft = Math.max(outer, ...names.map((v) => v.x + v.pill.width)) + 16,
    legendWidth = Math.max(...rings.map((v) => v.pill.width)),
    minX = Math.min(-outer, ...names.map((v) => v.x)),
    maxX = legendLeft + legendWidth,
    minY = Math.min(-outer, ...names.map((v) => v.y), -65),
    maxY = Math.max(outer, ...names.map((v) => v.y + v.pill.height), -65 + (rings.length - 1) * 54 + Math.max(...rings.map((v) => v.pill.height))),
    cx = GRID.margin - minX,
    cy = GRID.margin - minY;
  return {
    width: evenCeil(maxX - minX + GRID.margin * 2),
    height: evenCeil(maxY - minY + GRID.margin * 2),
    legendX: cx + legendLeft,
    cx,
    cy,
    outer,
    inner,
    bands,
    starts,
    span: 360 / p.columns.length,
    cells,
    names: names.map((v) => ({ ...v, x: v.x + cx, y: v.y + cy })),
    center,
    rings,
  };
}
export function Body({ layout: l, options }) {
  const colors = itemColors(l.names.length, options),
    theme = useTheme();
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} border={false} />
      {l.cells.map((c) => {
        const inner = l.starts[c.row],
          outer = inner + l.bands[c.row] - 4;
        const [x, y] = pointOnCircle({
          cx: l.cx,
          cy: l.cy,
          radius: (inner + outer) / 2,
          angle: c.column * l.span,
        });
        const fill = accentTint(colors[c.column], theme);
        return (
          <g key={`${c.row}:${c.column}`}>
            <path
              d={sectorPath({
                cx: l.cx,
                cy: l.cy,
                inner,
                outer,
                start: c.column * l.span - l.span / 2 + 2,
                end: c.column * l.span + l.span / 2 - 2,
              })}
              fill={fill}
            />
            <g
              transform={`translate(${x} ${y}) rotate(${c.column * l.span > 90 && c.column * l.span < 270 ? c.column * l.span - 180 : c.column * l.span})`}
            >
              <TextLines
                textLines={c.block}
                x={0}
                y={-c.block.height / 2}
                anchor="middle"
                textColor={textOn(fill)}
              />
            </g>
          </g>
        );
      })}
      {l.names.map((v, i) => (
        <Pill key={i} pill={v.pill} x={v.x} y={v.y} color={colors[i]} />
      ))}
      <Pill
        pill={l.center}
        x={l.cx - l.center.width / 2}
        y={l.cy - l.center.height / 2}
      />
      {l.rings.map((v, i) => {
        const [x, y] = pointOnCircle({
          cx: l.cx,
          cy: l.cy,
          radius: l.starts[i] + l.bands[i] / 2,
          angle: l.span / 2,
        });
        return (
          <g key={i}>
            <Pill
              pill={v.pill}
              x={l.legendX}
              y={l.cy - 65 + i * 54}
            />
            <Pill
              pill={v.number}
              x={x - v.number.width / 2}
              y={y - v.number.height / 2}
            />
          </g>
        );
      })}
    </g>
  );
}
