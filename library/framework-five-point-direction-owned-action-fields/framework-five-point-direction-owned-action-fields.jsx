import React from "react";
import {
  TitleBlock,
  TextLines,
  wrapTitleBlock,
  wrapLines,
  TYPE_SCALE,
  pointOnCircle,
  roundedPolygonPath,
  useTheme,
  itemColors,
  accentTint,
  readableInk,
  textOn,
  mixHex,
} from "svgdiagram-ai/kit";
const STAR = Object.freeze({
  margin: 18,
  inner: 70,
  tip: 264,
  tipExtension: 64,
  shoulder: 198,
  textRadius: 158,
});
export function layoutDiagram(p, measureText) {
  const roles = ["less", "more", "start", "keep", "stop"];
  const groups = roles.map((id, index) => {
    const g = p.groups.find((g) => g.id === id);
    return {
      ...g,
      index,
      text: wrapTitleBlock(
        { title: g.name, description: g.description },
        {
          maxWidth: 132,
          wordCap: 64 * TYPE_SCALE.title.size,
          measureText,
          style: {
            title: TYPE_SCALE.title,
            description: TYPE_SCALE.small,
            gap: 8,
          },
        },
      ),
    };
  });
  const center = wrapLines(p.center, {
    maxWidth: 100,
    wordCap: 32 * TYPE_SCALE.smallStrong.size,
    style: TYPE_SCALE.smallStrong,
    measureText,
  });
  const inner = Math.max(STAR.inner, Math.hypot(center.width, center.height) / 2 + 16);
  const halfAngle = 34 * Math.PI / 180;
  const sine = Math.sin(halfAngle), cosine = Math.cos(halfAngle);
  const corners = groups.flatMap((group, index) => {
    const angle = (index * 72 - 36) * Math.PI / 180;
    return [-group.text.width / 2 - 5, group.text.width / 2 + 5].flatMap((x) =>
      [-group.text.height / 2 - 5, group.text.height / 2 + 5].map((y) => ({
        radial: x * Math.sin(angle) - y * Math.cos(angle),
        tangent: x * Math.cos(angle) + y * Math.sin(angle),
      })),
    );
  });
  const textRadius = Math.max(
      STAR.textRadius,
      ...groups.map((g) => inner + Math.hypot(g.text.width, g.text.height) / 2 + 12),
      ...groups.map((g) => Math.hypot(g.text.width, g.text.height) * 1.04),
      ...corners.flatMap(({ radial, tangent }) => [
        inner * cosine - radial,
        Math.abs(tangent) / Math.tan(halfAngle) - radial,
      ]),
    ),
    shoulder = Math.max(
      STAR.shoulder,
      textRadius + Math.max(...groups.map((g) => g.text.height)) * 0.7,
      ...corners.map(({ radial, tangent }) => {
        const edge = (textRadius + radial) * sine + Math.abs(tangent) * (1 - cosine) - STAR.tipExtension * sine;
        return (edge + Math.sqrt(edge * edge + 4 * STAR.tipExtension * sine * Math.abs(tangent))) / (2 * sine);
      }),
    ),
    tip = Math.max(STAR.tip, shoulder + STAR.tipExtension),
    radius = tip + STAR.margin;
  return {
    groups,
    center,
    inner,
    textRadius,
    shoulder,
    tip,
    cx: radius,
    cy: radius,
    width: radius * 2,
    height: radius * 2,
  };
}
export function DiagramBody({ layout: l }) {
  const theme = useTheme(),
    colors = itemColors(5, {
      colors: "palette",
      palette: theme.colors.palette,
    });
  return (
    <g>
      {l.groups.map((g, i) => {
        const fill = accentTint(colors[i], theme),
          angle = i * 72 - 36,
          points = [
            pointOnCircle({
              cx: l.cx,
              cy: l.cy,
              radius: l.inner,
              angle: angle - 34,
            }),
            pointOnCircle({
              cx: l.cx,
              cy: l.cy,
              radius: l.shoulder,
              angle: angle - 34,
            }),
            pointOnCircle({ cx: l.cx, cy: l.cy, radius: l.tip, angle }),
            pointOnCircle({
              cx: l.cx,
              cy: l.cy,
              radius: l.shoulder,
              angle: angle + 34,
            }),
            pointOnCircle({
              cx: l.cx,
              cy: l.cy,
              radius: l.inner,
              angle: angle + 34,
            }),
          ],
          [x, y] = pointOnCircle({
            cx: l.cx,
            cy: l.cy,
            radius: l.textRadius,
            angle,
          });
        return (
          <g key={g.id}>
            <path
              d={roundedPolygonPath(points, 5)}
              fill={fill}
              stroke={mixHex(colors[i], theme.colors.surface, 0.45)}
              strokeWidth={1}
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
      <circle
        cx={l.cx}
        cy={l.cy}
        r={l.inner - 4}
        fill={theme.colors.surface}
        stroke={theme.colors.edge}
      />
      <TextLines
        textLines={l.center}
        x={l.cx}
        y={l.cy - l.center.height / 2}
        anchor="middle"
      />
    </g>
  );
}
