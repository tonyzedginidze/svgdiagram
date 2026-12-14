import React from "react";
import {
  TitleBlock,
  TextLines,
  Connector,
  wrapTitleBlock,
  wrapLines,
  TYPE_SCALE,
  sectorPath,
  pointOnCircle,
  useTheme,
  itemColors,
  accentTint,
  readableInk,
  textOn,
  Surface,
} from "svgdiagram-ai/kit";
const LOOP = Object.freeze({
  margin: 18,
  gap: 22,
  railWidth: 130,
  minInner: 62,
});
export function layoutDiagram(p, measureText) {
  const block = (s) => ({
      ...s,
      text: wrapTitleBlock(s, {
        maxWidth: 120,
        wordCap: 220,
        measureText,
        style: {
          title: TYPE_SCALE.title,
          description: TYPE_SCALE.small,
          gap: 6,
        },
      }),
    }),
    steps = p.steps.map(block),
    stages = p.stages.map(block);
  const radialReach = Math.max(
      ...stages.map((s, i) => {
        const angle =
          ((270 + ((i + 0.5) * 360) / stages.length - 90) * Math.PI) / 180;
        return (
          (Math.abs(Math.cos(angle)) * s.text.width +
            Math.abs(Math.sin(angle)) * s.text.height) /
          2
        );
      }),
    ),
    depth = radialReach * 2 + 24,
    center = wrapLines(p.center, {
      maxWidth: LOOP.minInner * 1.4,
      wordCap: 280,
      style: TYPE_SCALE.bodyStrong,
      measureText,
    }),
    inner = Math.max(LOOP.minInner, Math.hypot(center.width, center.height) / 2 + 16),
    outer = inner + depth,
    middle = (inner + outer) / 2;
  const railWidth = Math.max(
      LOOP.railWidth,
      ...steps.map((s) => s.text.width + 24),
    ),
    railLength = steps.length * (railWidth + LOOP.gap),
    cx = LOOP.margin + railLength + outer,
    cy = LOOP.margin + outer;
  return {
    steps,
    stages,
    inner,
    outer,
    middle,
    railWidth,
    railLength,
    cx,
    cy,
    center,
    width: cx + outer + LOOP.margin,
    height: cy + outer + LOOP.margin,
  };
}
export function DiagramBody({ layout: l }) {
  const theme = useTheme(),
    colors = itemColors(l.stages.length, {
      colors: "palette",
      palette: theme.colors.palette,
    });
  return (
    <g>
      {l.steps.map((s, i) => {
        const x = LOOP.margin + i * (l.railWidth + LOOP.gap);
        return (
          <g key={i}>
            <Surface
              x={x}
              y={l.cy - s.text.height / 2 - 16}
              width={l.railWidth}
              height={s.text.height + 32}
              fill={theme.colors.soft}
            />
            <TitleBlock
              titleBlock={s.text}
              x={x + l.railWidth / 2}
              y={l.cy - s.text.height / 2}
              anchor="middle"
            />
            <Connector
              x1={x + l.railWidth}
              y1={l.cy}
              x2={x + l.railWidth + LOOP.gap - 5}
              y2={l.cy}
              head={{ length: 7, halfWidth: 4 }}
            />
          </g>
        );
      })}
      {l.stages.map((s, i) => {
        const fill = accentTint(colors[i], theme),
          start = 270 + (i * 360) / l.stages.length,
          end = 270 + ((i + 1) * 360) / l.stages.length,
          [x, y] = pointOnCircle({
            cx: l.cx,
            cy: l.cy,
            radius: l.middle,
            angle: (start + end) / 2,
          });
        return (
          <g key={i}>
            <path
              d={sectorPath({
                cx: l.cx,
                cy: l.cy,
                inner: l.inner,
                outer: l.outer,
                start: start + 1,
                end: end - 1,
              })}
              fill={fill}
            />
            <TitleBlock
              titleBlock={s.text}
              mutedColor={readableInk(theme.colors.muted, textOn(fill), fill)}
              x={x}
              y={y - s.text.height / 2}
              anchor="middle"
            />
            <Connector
              route="arc"
              arc={{
                cx: l.cx,
                cy: l.cy,
                radius: l.outer - 10,
                start: start + 8,
                end: end - 8,
              }}
              color={colors[i]}
              head={{ length: 7, halfWidth: 4 }}
            />
          </g>
        );
      })}
      <TextLines
        textLines={l.center}
        x={l.cx}
        y={l.cy - l.center.height / 2}
        anchor="middle"
      />
    </g>
  );
}
