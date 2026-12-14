import React from "react";
import {
  Surface,
  Pill,
  TextLines,
  measurePill,
  wrapLines,
  styleText,
  styleGeometry,
  itemColors,
  useTheme,
  accentTint,
  textOn,
  pointOnCircle,
} from "svgdiagram-ai/kit";
const PETAL = Object.freeze({ labelWidth: 112 });
export function layoutDiagram(p, measureText, options) {
  const s = styleText(options),
    g = styleGeometry(options),
    groups = p.groups.map((v) => ({
      name: wrapLines(v.name, {
        style: s.title,
        maxWidth: PETAL.labelWidth,
        wordCap: 24 * s.title.size,
        measureText,
      }),
      description: wrapLines(v.description, {
        style: s.description,
        maxWidth: PETAL.labelWidth,
        wordCap: 36 * s.description.size,
        measureText,
      }),
    })),
    center = measurePill(p.center, { measureText });
  const radius = Math.max(
      ...groups.map(
        (v) =>
          Math.hypot(
            Math.max(v.name.width, v.description.width),
            v.name.height + v.description.height + 8,
          ) /
            2 +
          g.padding,
      ),
    ),
    distance = Math.max(
      radius / Math.sin(Math.PI / groups.length) + g.gap,
      ...groups.map((group, index) => {
        const angle = index * Math.PI * 2 / groups.length;
        const horizontal = Math.abs(Math.sin(angle));
        const vertical = Math.abs(Math.cos(angle));
        const width = Math.max(group.name.width, group.description.width);
        const height = group.name.height + group.description.height + 8;
        return Math.min(
          horizontal > 0 ? (center.width / 2 + width / 2 + g.gap / 2) / horizontal : Infinity,
          vertical > 0 ? (center.height / 2 + height / 2 + g.gap / 2) / vertical : Infinity,
        );
      }),
    ),
    extent = distance + radius + 12;
  return {
    width: extent * 2,
    height: extent * 2,
    cx: extent,
    cy: extent,
    radius,
    distance,
    groups,
    center,
    g,
  };
}
export function Body({ layout: l, options }) {
  const theme = useTheme(),
    colors = itemColors(l.groups.length, options),
    tx =
      l.radius *
      Math.sqrt(1 - (l.radius * l.radius) / (l.distance * l.distance)),
    ty = -l.distance + (l.radius * l.radius) / l.distance;
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} border={false} />
      {l.groups.map((v, i) => {
        const angle = (i * 360) / l.groups.length,
          [x, y] = pointOnCircle({
            cx: l.cx,
            cy: l.cy,
            radius: l.distance,
            angle,
          }),
          fill = accentTint(colors[i], theme),
          top = y - (v.name.height + v.description.height + 8) / 2;
        return (
          <g key={i}>
            <path
              d={`M0 0 L${-tx} ${ty} A${l.radius} ${l.radius} 0 1 1 ${tx} ${ty} Z`}
              transform={`translate(${l.cx} ${l.cy}) rotate(${angle})`}
              fill={fill}
            />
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
      <Pill
        pill={l.center}
        x={l.cx - l.center.width / 2}
        y={l.cy - l.center.height / 2}
      />
    </g>
  );
}
