import React from "react";
import {
  Surface,
  TextLines,
  Pill,
  measurePill,
  wrapLines,
  styleText,
  styleGeometry,
  pointOnCircle,
  sectorPath,
  itemColors,
  accentTint,
  textOn,
  useTheme,
} from "svgdiagram-ai/kit";
const FAN = Object.freeze({ inner: 78, outer: 230, span: 42 });
export function layoutDiagram(p, measureText, options) {
  const g = styleGeometry(options),
    s = styleText(options);
  const sides = [p.left, p.right].map((v, j) => ({
    name: measurePill(v.name, { measureText }),
    segments: v.segments.map((x, i) => ({
      block: wrapLines(x.label, {
        style: s.title,
        maxWidth: 104,
        wordCap: 22 * s.title.size,
        measureText,
      }),
      angle:
        (j ? 90 : 270) +
        (i - (v.segments.length - 1) / 2) * (132 / v.segments.length),
      span: 132 / v.segments.length - 3,
    })),
  }));
  const center = measurePill(p.center, { measureText });
  const inner = Math.max(FAN.inner, center.width / 2 + g.padding);
  const corners = sides.flatMap((side) => side.segments.map((segment) => {
    const angle = segment.angle * Math.PI / 180;
    const halfWidth = segment.block.width / 2 + g.padding / 2;
    const halfHeight = segment.block.height / 2 + g.padding / 2;
    return {
      span: segment.span * Math.PI / 360,
      points: [-halfWidth, halfWidth].flatMap((x) => [-halfHeight, halfHeight].map((y) => ({
        radial: x * Math.sin(angle) - y * Math.cos(angle),
        tangent: x * Math.cos(angle) + y * Math.sin(angle),
      }))),
    };
  }));
  const labelRadius = Math.max(inner + 76, ...corners.flatMap(({ span, points }) => points.flatMap(({ radial, tangent }) => [
    inner - radial,
    Math.abs(tangent) / Math.tan(span) - radial,
  ])));
  const outer = Math.max(inner + 152, ...corners.flatMap(({ points }) => points.map(({ radial, tangent }) => Math.hypot(labelRadius + radial, tangent))));
  return {
    width: outer * 2 + 40,
    height: outer * 2 + 84,
    cx: outer + 20,
    cy: outer + 56,
    inner,
    outer,
    labelRadius,
    sides,
    center,
    g,
  };
}
export function Body({ layout: l, options }) {
  const theme = useTheme(),
    colors = itemColors(2, options);
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} border={false} />
      {l.sides.map((side, j) => (
        <g key={j}>
          <Pill
            pill={side.name}
            x={j ? l.width - side.name.width - 22 : 22}
            y={16}
            color={colors[j]}
          />
          {side.segments.map((v, i) => {
            const [x, y] = pointOnCircle({
                cx: l.cx,
                cy: l.cy,
                radius: l.labelRadius,
                angle: v.angle,
              }),
              fill = accentTint(colors[j], theme);
            return (
              <g key={i}>
                <path
                  d={sectorPath({
                    cx: l.cx,
                    cy: l.cy,
                    inner: l.inner,
                    outer: l.outer,
                    start: v.angle - v.span / 2,
                    end: v.angle + v.span / 2,
                  })}
                  fill={fill}
                />
                <TextLines
                  textLines={v.block}
                  x={x}
                  y={y - v.block.height / 2}
                  anchor="middle"
                  textColor={textOn(fill)}
                />
              </g>
            );
          })}
        </g>
      ))}
      <Pill
        pill={l.center}
        x={l.cx - l.center.width / 2}
        y={l.cy - l.center.height / 2}
      />
    </g>
  );
}
