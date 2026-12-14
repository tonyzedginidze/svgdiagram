import React from "react";
import {
  TitleBlock,
  TextLines,
  Connector,
  Surface,
  wrapTitleBlock,
  wrapLines,
  TYPE_SCALE,
  roundedPolygonPath,
  useTheme,
  itemColors,
  accentTint,
  readableInk,
  textOn,
} from "svgdiagram-ai/kit";
const CORNER = Object.freeze({ margin: 18, inner: 68, gap: 4 });
export function layoutDiagram(p, measureText) {
  const stages = p.stages.map((s) => ({
      ...s,
      text: wrapTitleBlock(s, {
        maxWidth: 134,
        wordCap: 240,
        measureText,
        style: {
          title: TYPE_SCALE.title,
          description: TYPE_SCALE.small,
          gap: 8,
        },
      }),
    })),
    center = wrapLines(p.center, {
      maxWidth: 110,
      wordCap: 260,
      style: TYPE_SCALE.bodyStrong,
      measureText,
    }),
    inner = Math.max(
      CORNER.inner,
      center.width / 2 + 18,
      center.height / 2 + 18,
    ),
    depth =
      Math.max(...stages.map((s) => Math.max(s.text.width, s.text.height))) +
      42,
    outer = inner + depth,
    c = outer + CORNER.margin;
  return { stages, center, inner, outer, c, width: c * 2, height: c * 2 };
}
function rotated([x, y], index, c) {
  for (let i = 0; i < index; i++) [x, y] = [-y, x];
  return [x + c, y + c];
}
export function DiagramBody({ layout: l }) {
  const theme = useTheme(),
    colors = itemColors(4, {
      colors: "palette",
      palette: theme.colors.palette,
    }),
    mid = (l.inner + l.outer) / 2;
  return (
    <g>
      {l.stages.map((s, i) => {
        const fill = accentTint(colors[i], theme),
          points = [
            [2, -l.outer],
            [l.outer, -l.outer],
            [l.outer, -2],
            [l.inner, -2],
            [l.inner, -l.inner],
            [2, -l.inner],
          ].map((p) => rotated(p, i, l.c)),
          [x, y] = rotated([mid, -mid], i, l.c),
          route = [
            [16, -l.outer + 12],
            [l.outer - 12, -l.outer + 12],
            [l.outer - 12, -16],
          ].map((p) => rotated(p, i, l.c));
        return (
          <g key={i}>
            <path
              d={roundedPolygonPath(points, 8)}
              fill={fill}
            />
            <Connector
              route="orthogonal"
              points={route}
              color={colors[i]}
              head={{ length: 7, halfWidth: 4 }}
            />
            <TitleBlock
              titleBlock={s.text}
              mutedColor={readableInk(theme.colors.muted, textOn(fill), fill)}
              x={x}
              y={y - s.text.height / 2}
              anchor="middle"
            />
          </g>
        );
      })}
      <Surface
        x={l.c - l.inner + 2}
        y={l.c - l.inner + 2}
        width={l.inner * 2 - 4}
        height={l.inner * 2 - 4}
        border={false}
      />
      <TextLines
        textLines={l.center}
        x={l.c}
        y={l.c - l.center.height / 2}
        anchor="middle"
      />
    </g>
  );
}
