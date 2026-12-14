import React from "react";
import {
  TitleBlock,
  TextLines,
  wrapTitleBlock,
  wrapLines,
  TYPE_SCALE,
  roundedPolygonPath,
  pointOnCircle,
  useTheme,
  itemColors,
  accentTint,
  readableInk,
  textOn,
} from "svgdiagram-ai/kit";
const DIAMOND = Object.freeze({ margin: 18, minRadius: 250 });
export function layoutDiagram(p, measureText) {
  const groups = p.groups.map((g) => ({
      ...g,
      text: wrapTitleBlock(
        { title: g.name, description: g.description },
        {
          maxWidth: 128,
          wordCap: 60 * TYPE_SCALE.title.size,
          measureText,
          style: {
            title: TYPE_SCALE.title,
            description: TYPE_SCALE.small,
            gap: 8,
          },
        },
      ),
    })),
    center = wrapLines(p.center, {
      maxWidth: 102,
      wordCap: 30 * TYPE_SCALE.bodyStrong.size,
      style: TYPE_SCALE.bodyStrong,
      measureText,
    }),
    inner = Math.max(84, (center.width + center.height) / 2 + 14),
    outer = Math.max(
      DIAMOND.minRadius,
      ...groups.map((g) => (g.text.width + g.text.height) / 0.9 + 16),
      ...groups.map((g, index) => (inner + (index % 2 ? g.text.width : g.text.height) / 2 + 12) / 0.55),
    ),
    c = outer + DIAMOND.margin;
  return { groups, center, inner, outer, c, width: c * 2, height: c * 2 };
}
export function DiagramBody({ layout: l }) {
  const theme = useTheme(),
    colors = itemColors(4, {
      colors: "palette",
      palette: theme.colors.palette,
    });
  return (
    <g>
      {l.groups.map((g, i) => {
        const fill = accentTint(colors[i], theme),
          points = [
            [0, -l.outer],
            [l.outer / 2, -l.outer / 2],
            [l.inner / 2, -l.inner / 2],
            [-l.inner / 2, -l.inner / 2],
            [-l.outer / 2, -l.outer / 2],
          ],
          angle = (i * Math.PI) / 2,
          shift = points.map(([x, y]) => [
            l.c + x * Math.cos(angle) - y * Math.sin(angle),
            l.c + x * Math.sin(angle) + y * Math.cos(angle),
          ]),
          [x, y] = pointOnCircle({
            cx: l.c,
            cy: l.c,
            radius: l.outer * 0.55,
            angle: i * 90,
          });
        return (
          <g key={i}>
            <path
              d={roundedPolygonPath(shift, 5)}
              fill={fill}
              stroke={theme.colors.surface}
              strokeWidth={4}
            />
            <TitleBlock
              titleBlock={g.text}
              mutedColor={readableInk(theme.colors.muted, textOn(fill), fill)}
              x={x}
              y={y - g.text.height / 2}
              anchor="middle"
            />
          </g>
        );
      })}
      <path
        d={roundedPolygonPath(
          [
            [l.c, l.c - l.inner],
            [l.c + l.inner, l.c],
            [l.c, l.c + l.inner],
            [l.c - l.inner, l.c],
          ],
          6,
        )}
        fill={theme.colors.surface}
        stroke={theme.colors.edge}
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
