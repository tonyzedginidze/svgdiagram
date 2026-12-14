import React from "react";
import {
  Surface,
  TextLines,
  wrapLines,
  styleText,
  styleGeometry,
  useTheme,
  accentTint,
  textOn,
  pointOnCircle,
} from "svgdiagram-ai/kit";
const LENS = Object.freeze({ offset: 74, minRadius: 142 });
export function layoutDiagram(p, measureText, options) {
  const s = styleText(options),
    g = styleGeometry(options),
    groups = p.groups.map((v) => ({
      name: wrapLines(v.name, {
        style: s.title,
        maxWidth: 112,
        wordCap: 22 * s.title.size,
        measureText,
      }),
      description: wrapLines(v.description, {
        style: s.description,
        maxWidth: 112,
        wordCap: 32 * s.description.size,
        measureText,
      }),
    })),
    center = wrapLines(p.center, {
      style: s.title,
      maxWidth: 92,
      wordCap: 26 * s.title.size,
      measureText,
    });
  const radius = Math.max(
    LENS.minRadius,
    LENS.offset +
      Math.hypot(center.width + g.padding * 2, center.height + g.padding * 2) /
        2 +
      8,
    ...groups.map(
      (v) =>
        Math.hypot(
          Math.max(v.name.width, v.description.width),
          v.name.height + v.description.height + 8,
        ) /
          (2 * 0.41) +
        g.padding,
    ),
  );
  const extent = radius + LENS.offset;
  return {
    width: extent * 2 + 40,
    height: extent * 2 + 40,
    cx: extent + 20,
    cy: extent + 20,
    radius,
    groups,
    center,
    g,
  };
}
export function Body({ layout: l, options }) {
  const theme = useTheme(),
    fill = accentTint(options.accent || theme.colors.accent, theme);
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} border={false} />
      {l.groups.map((v, i) => {
        const [x, y] = pointOnCircle({
          cx: l.cx,
          cy: l.cy,
          radius: LENS.offset,
          angle: i * 90,
        });
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={l.radius}
            fill={fill}
            fillOpacity={0.48}
            stroke={theme.colors.edge}
            strokeWidth={1.5}
          />
        );
      })}
      {l.groups.map((v, i) => {
        const [x, y] = pointOnCircle({
            cx: l.cx,
            cy: l.cy,
            radius: LENS.offset + l.radius * 0.59,
            angle: i * 90,
          }),
          top = y - (v.name.height + v.description.height + 8) / 2;
        return (
          <g key={i}>
            <TextLines
              textLines={v.name}
              x={x}
              y={top}
              anchor="middle"
              textColor={textOn(fill)}
            />
            <TextLines
              textLines={v.description}
              x={x}
              y={top + v.name.height + 8}
              anchor="middle"
              textColor={textOn(fill)}
            />
          </g>
        );
      })}
      <Surface
        x={l.cx - l.center.width / 2 - l.g.padding}
        y={l.cy - l.center.height / 2 - l.g.padding}
        width={l.center.width + l.g.padding * 2}
        height={l.center.height + l.g.padding * 2}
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
