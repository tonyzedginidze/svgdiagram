import React from "react";
import {
  TYPE_SCALE,
  Surface,
  TextLines,
  Pill,
  Connector,
  measurePill,
  wrapLines,
  styleText,
  styleGeometry,
  itemColors,
  sectorPath,
  pointOnCircle,
  radialBoxReach,
  accentTint,
  useTheme,
  textOn,
  evenCeil,
} from "svgdiagram-ai/kit";
const SYNC = {
  labelWidth: 104,
  inner: 70,
  bandMin: 58,
  margin: 46,
  trackGap: 8,
};
export function layoutDiagram(p, measureText, options) {
  const s = styleText(options),
    g = styleGeometry(options),
    cells = p.cells.map((v) => ({
      ...v,
      block: wrapLines(v.label, {
        style: s.description,
        maxWidth: SYNC.labelWidth,
        wordCap: 180 * Math.max(1, s.title.size / TYPE_SCALE.title.size),
        measureText,
      }),
    })),
    center = measurePill(p.center, { measureText }),
    phases = p.phases.map((v) => measurePill(v.name, { measureText })),
    tracks = p.tracks.map((v, i) =>
      measurePill(`${i + 1} · ${v.name}`, { measureText }),
    ),
    keys = p.tracks.map((_, i) => measurePill(String(i + 1), { measureText })),
    span = 360 / phases.length,
    inner = evenCeil(
      Math.max(
        SYNC.inner,
        Math.hypot(center.width, center.height) / 2 + g.padding,
        ...cells.map(
          (v) =>
            (v.block.width / 2 + g.padding) /
            Math.tan(((span / 2 - 5) * Math.PI) / 180),
        ),
      ),
    ),
    bands = p.tracks.map((_, i) =>
      evenCeil(
        Math.max(
          SYNC.bandMin,
          ...cells.filter((c) => c.row === i).map((c) => c.block.height + 40),
        ),
      ),
    ),
    outer = inner + bands.reduce((a, b) => a + b, 0) + SYNC.trackGap,
    phaseOffsets = phases.map((pill, i) => {
      const angle = i * span,
        reach = radialBoxReach({ width: pill.width, height: pill.height, angle }),
        radius = outer + Math.max(26, reach + 12),
        [x, y] = pointOnCircle({ cx: 0, cy: 0, radius, angle });
      return { x, y };
    }),
    marginX = Math.max(SYNC.margin, ...phases.map((pill, i) => Math.abs(phaseOffsets[i].x) + pill.width / 2 + 12 - outer)),
    marginY = Math.max(SYNC.margin, ...phases.map((pill, i) => Math.abs(phaseOffsets[i].y) + pill.height / 2 + 12 - outer)),
    cx = outer + marginX,
    cy = outer + marginY,
    legendWidth = tracks.reduce((a, v) => a + v.width + 20, 0) - 20;
  return {
    width: Math.max(cx * 2, legendWidth + 24),
    height: cy * 2 + tracks[0].height + 24,
    cx,
    cy,
    inner,
    bands,
    outer,
    span,
    cells,
    center,
    phases,
    phaseOffsets,
    tracks,
    keys,
    legendWidth,
    g,
  };
}
export function Body({ layout: l, options }) {
  const theme = useTheme(),
    colors = itemColors(2, options);
  let lx = (l.width - l.legendWidth) / 2;
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} border={false} />
      {l.cells.map((c) => {
        const inner = l.inner + (c.row ? l.bands[0] + SYNC.trackGap : 0),
          outer = inner + l.bands[c.row],
          angle = c.column * l.span,
          start = angle - l.span / 2 + 2,
          end = angle + l.span / 2 - 2,
          [x, y] = pointOnCircle({
            cx: l.cx,
            cy: l.cy,
            radius: (inner + outer) / 2 - 7,
            angle,
          }),
          fill = accentTint(colors[c.row], theme);
        return (
          <g key={`${c.row}:${c.column}`}>
            <path
              d={sectorPath({ cx: l.cx, cy: l.cy, inner, outer, start, end })}
              fill={fill}
            />
            <Connector
              route="arc"
              arc={{
                cx: l.cx,
                cy: l.cy,
                radius: outer - 8,
                start: start + 4,
                end: end - 4,
              }}
              head
              color={colors[c.row]}
            />
            <g
              transform={`translate(${x} ${y}) rotate(${angle > 90 && angle < 270 ? angle - 180 : angle})`}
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
      {l.phases.map((pill, i) => {
        const x = l.cx + l.phaseOffsets[i].x,
          y = l.cy + l.phaseOffsets[i].y;
        return (
          <Pill
            key={i}
            pill={pill}
            x={x - pill.width / 2}
            y={y - pill.height / 2}
          />
        );
      })}
      {l.tracks.map((pill, i) => {
        const x = lx;
        lx += pill.width + 20;
        const radius =
            l.inner + (i ? l.bands[0] + SYNC.trackGap : 0) + l.bands[i] / 2,
          [px, py] = pointOnCircle({
            cx: l.cx,
            cy: l.cy,
            radius,
            angle: -l.span / 2,
          });
        return (
          <g key={i}>
            <Pill
              pill={pill}
              x={x}
              y={l.cy + l.outer + SYNC.margin}
              color={colors[i]}
            />
            <Pill
              pill={l.keys[i]}
              x={px - l.keys[i].width / 2}
              y={py - l.keys[i].height / 2}
              color={colors[i]}
            />
          </g>
        );
      })}
      <Pill
        pill={l.center}
        x={l.cx - l.center.width / 2}
        y={l.cy - l.center.height / 2}
      />
    </g>
  );
}
