import React from "react";
import {
  Surface,
  TextLines,
  Pill,
  Connector,
  measurePill,
  wrapLines,
  styleText,
  styleGeometry,
  itemColors,
  styleShapeFills,
  useTheme,
  textOn,
} from "svgdiagram-ai/kit";
const PYRAMID = Object.freeze({
  topWidth: 174,
  growth: 90,
  curve: 16,
  side: 132,
});
export function layoutDiagram(p, measureText, options) {
  const s = styleText(options),
    g = styleGeometry(options),
    levels = p.levels.map((v) => ({
      label: wrapLines(v.label, {
        style: s.title,
        maxWidth: 150,
        wordCap: 24 * s.title.size,
        measureText,
      }),
      description: wrapLines(v.description, {
        style: s.description,
        maxWidth: 150,
        wordCap: 40 * s.description.size,
        measureText,
      }),
    })),
    names = [p.left.name, p.right.name].map((x) =>
      measurePill(x, { measureText }),
    );
  const rowHeight = Math.max(
      ...levels.map(
        (v) =>
          v.label.height + v.description.height + g.padding * 2 + PYRAMID.curve,
      ),
    ),
    topWidth = Math.max(
      PYRAMID.topWidth,
      ...levels.map(
        (v) => Math.max(v.label.width, v.description.width) + g.padding * 2,
      ),
    ),
    side = Math.max(PYRAMID.side, ...names.map((v) => v.width + 14)),
    width = topWidth + PYRAMID.growth * levels.length + side * 2;
  return {
    width,
    height: levels.length * rowHeight + 76,
    cx: width / 2,
    rowHeight,
    topWidth,
    levels,
    names,
    side,
    g,
  };
}
export function Body({ layout: l, options }) {
  const theme = useTheme(),
    colors = itemColors(l.levels.length, options),
    fills = styleShapeFills(colors, theme, options);
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} border={false} />
      {l.levels.map((v, i) => {
        const y = 54 + i * l.rowHeight,
          b = y + l.rowHeight - 7,
          a = l.topWidth / 2 + (i * PYRAMID.growth) / 2,
          c = a + PYRAMID.growth / 2,
          fill = fills[i];
        return (
          <g key={i}>
            <path
              d={`M${l.cx - a} ${y} Q${l.cx} ${y + PYRAMID.curve} ${l.cx + a} ${y} L${l.cx + c} ${b} Q${l.cx} ${b + PYRAMID.curve} ${l.cx - c} ${b} Z`}
              fill={fill}
            />
            <TextLines
              textLines={v.label}
              x={l.cx}
              y={y + l.g.padding}
              anchor="middle"
              textColor={textOn(fill)}
            />
            <TextLines
              textLines={v.description}
              x={l.cx}
              y={y + l.g.padding + v.label.height + 8}
              anchor="middle"
              textColor={textOn(fill)}
            />
          </g>
        );
      })}
      {l.names.map((v, i) => {
        const sign = i ? 1 : -1,
          x = l.cx + sign * (l.topWidth / 2 + 30);
        return (
          <g key={i}>
            <Pill pill={v} x={i ? l.width - v.width - 12 : 12} y={10} />
            <Connector
              x1={
                l.cx +
                sign *
                  (l.topWidth / 2 + (l.levels.length * PYRAMID.growth) / 2 + 30)
              }
              y1={l.height - 30}
              x2={x}
              y2={54}
              head
            />
          </g>
        );
      })}
    </g>
  );
}
