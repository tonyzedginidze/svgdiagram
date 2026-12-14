import React from "react";
import {
  TitleBlock,
  TextLines,
  wrapTitleBlock,
  wrapLines,
  TYPE_SCALE,
  pointOnCircle,
  useTheme,
  itemColors,
  accentTint,
  textOn,
  readableInk,
} from "svgdiagram-ai/kit";
const LOBE = Object.freeze({ margin: 18, core: 76 });
export function layoutDiagram(p, measureText) {
  const branches = p.branches.map((b) => ({
      ...b,
      text: wrapTitleBlock(
        { title: b.name, description: b.description },
        {
          maxWidth: 128,
          wordCap: 240,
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
      maxWidth: 104,
      wordCap: 32 * TYPE_SCALE.bodyStrong.size,
      style: TYPE_SCALE.bodyStrong,
      measureText,
    }),
    core = Math.max(LOBE.core, Math.hypot(center.width, center.height) / 2 + LOBE.margin),
    lobeRadius = Math.max(
      76,
      ...branches.map((b) => Math.hypot(b.text.width, b.text.height) / 2 + 18),
    ),
    distance = Math.max(
      188,
      lobeRadius / Math.sin(Math.PI / branches.length) + 32,
      core + lobeRadius + 32,
    ),
    radius = distance + lobeRadius + LOBE.margin;
  return {
    branches,
    center,
    core,
    lobeRadius,
    distance,
    c: radius,
    width: radius * 2,
    height: radius * 2,
  };
}
export function DiagramBody({ layout: l }) {
  const theme = useTheme(),
    colors = itemColors(l.branches.length, {
      colors: "palette",
      palette: theme.colors.palette,
    });
  return (
    <g>
      {l.branches.map((b, i) => {
        const degrees = (i * 360) / l.branches.length - 90,
          r = l.lobeRadius,
          d = l.distance,
          neck = 22,
          path = `M${l.core - 12} -${neck}C${l.core + 30} -${neck} ${d - r - 16} -${r} ${d} -${r}A${r} ${r} 0 0 1 ${d} ${r}C${d - r - 16} ${r} ${l.core + 30} ${neck} ${l.core - 12} ${neck}Z`,
          [x, y] = pointOnCircle({
            cx: l.c,
            cy: l.c,
            radius: d,
            angle: (i * 360) / l.branches.length,
          }),
          fill = accentTint(colors[i], theme),
          ink = textOn(fill);
        return (
          <g key={i}>
            <path
              d={path}
              transform={`translate(${l.c} ${l.c}) rotate(${degrees})`}
              fill={fill}
            />
            <TitleBlock
              titleBlock={b.text}
              x={x}
              y={y - b.text.height / 2}
              anchor="middle"
              mutedColor={readableInk(theme.colors.muted, ink, fill)}
            />
          </g>
        );
      })}
      <circle
        cx={l.c}
        cy={l.c}
        r={l.core}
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
