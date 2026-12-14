import React from "react";
import {
  TYPE_SCALE,
  Surface,
  TextLines,
  Connector,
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
} from "svgdiagram-ai/kit";
const ARCH = Object.freeze({ minInner: 100, margin: 94 });
export function layoutDiagram(p, measureText, options) {
  const s = styleText(options),
    g = styleGeometry(options),
    span = 180 / p.stages.length;
  const stages = p.stages.map((v, i) => ({
    label: wrapLines(v.label, {
      style: s.title,
      maxWidth: 90,
      wordCap: 260 * Math.max(1, s.title.size / TYPE_SCALE.title.size),
      measureText,
    }),
    description: wrapLines(v.description, {
      style: s.description,
      maxWidth: 112,
      wordCap: 260,
      measureText,
    }),
    angle: 270 + (i + 0.5) * span,
  }));
  const band = Math.max(...stages.map((v) => v.label.height + 28));
  const inner = Math.max(
    ARCH.minInner,
    ...stages.map(
      (v) =>
        (v.label.width + 20) / (2 * Math.sin((span * Math.PI) / 360)) -
        band / 2,
    ),
  );
  const outer = inner + band,
    captions = stages.map((stage) => {
      const reach = radialBoxReach({ width: stage.description.width, height: stage.description.height, angle: stage.angle }),
        radius = outer + Math.max(52, reach + 16),
        [x, y] = pointOnCircle({ cx: 0, cy: 0, radius, angle: stage.angle });
      return { x, y, width: stage.description.width, height: stage.description.height };
    }),
    marginX = Math.max(ARCH.margin, ...captions.map((caption) => Math.abs(caption.x) + caption.width / 2 + 12 - outer)),
    marginY = Math.max(ARCH.margin, ...captions.map((caption) => -caption.y + caption.height / 2 + 12 - outer)),
    bottom = Math.max(28, ...captions.map((caption) => caption.y + caption.height / 2 + 12)),
    cx = outer + marginX,
    cy = outer + marginY;
  return {
    width: cx * 2,
    height: cy + bottom,
    cx,
    cy,
    inner,
    outer,
    span,
    stages,
    captions,
    g,
  };
}
export function Body({ layout: l, options }) {
  const theme = useTheme(),
    colors = itemColors(l.stages.length, options);
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} border={false} />
      {l.stages.map((v, i) => {
        const fill = accentTint(colors[i], theme),
          [x, y] = pointOnCircle({
            cx: l.cx,
            cy: l.cy,
            radius: (l.inner + l.outer) / 2,
            angle: v.angle,
          }),
          dx = l.cx + l.captions[i].x,
          dy = l.cy + l.captions[i].y;
        return (
          <g key={i}>
            <path
              d={sectorPath({
                cx: l.cx,
                cy: l.cy,
                inner: l.inner,
                outer: l.outer,
                start: 270 + i * l.span + 2,
                end: 270 + (i + 1) * l.span - 2,
              })}
              fill={fill}
            />
            <g transform={`translate(${x} ${y}) rotate(${v.angle - 360})`}>
              <TextLines
                textLines={v.label}
                x={0}
                y={-v.label.height / 2}
                anchor="middle"
                textColor={textOn(fill)}
              />
            </g>
            <TextLines
              textLines={v.description}
              x={dx}
              y={dy - v.description.height / 2}
              anchor="middle"
            />
          </g>
        );
      })}
      <Connector
        route="arc"
        arc={{ cx: l.cx, cy: l.cy, radius: l.inner - 12, start: 270, end: 450 }}
        head
      />
    </g>
  );
}
