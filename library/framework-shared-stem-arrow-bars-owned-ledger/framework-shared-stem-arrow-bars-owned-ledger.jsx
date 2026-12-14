import React from "react";
import {
  Surface,
  TextLines,
  Pill,
  measurePill,
  wrapLines,
  styleText,
  styleGeometry,
  itemColors,
  accentTint,
  useTheme,
  textOn,
} from "svgdiagram-ai/kit";
const FAN = Object.freeze({ fanWidth: 100, tip: 18 });
export function layoutDiagram(p, measureText, options) {
  const s = styleText(options),
    g = styleGeometry(options),
    branches = p.branches.map((v) => ({
      label: wrapLines(v.label, {
        style: s.title,
        maxWidth: 152,
        wordCap: 24 * s.title.size,
        measureText,
      }),
      description: wrapLines(v.description, {
        style: s.description,
        maxWidth: 210,
        wordCap: 44 * s.description.size,
        measureText,
      }),
    })),
    center = measurePill(p.center, { measureText });
  const barWidth =
      Math.max(...branches.map((v) => v.label.width)) + g.padding * 2,
    barHeight = Math.max(...branches.map((v) => v.label.height)) + g.padding,
    pitch =
      Math.max(barHeight, ...branches.map((v) => v.description.height)) +
      g.gap / 2,
    left = center.width + 28,
    start = left + FAN.fanWidth,
    notes = start + barWidth + FAN.tip + g.gap;
  return {
    width: notes + Math.max(...branches.map((v) => v.description.width)) + 20,
    height: pitch * branches.length + 24,
    branches,
    center,
    barWidth,
    barHeight,
    pitch,
    left,
    start,
    notes,
    g,
  };
}
export function Body({ layout: l, options }) {
  const theme = useTheme(),
    colors = itemColors(l.branches.length, options),
    cy = l.height / 2;
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} border={false} />
      {l.branches.map((v, i) => {
        const y = 12 + i * l.pitch + (l.pitch - l.barHeight) / 2,
          fill = accentTint(colors[i], theme);
        return (
          <g key={i}>
            <path
              d={`M${l.left} ${cy - 10} C${l.left + 58} ${cy - 10} ${l.start - 40} ${y} ${l.start} ${y} H${l.start + l.barWidth} L${l.start + l.barWidth + FAN.tip} ${y + l.barHeight / 2} L${l.start + l.barWidth} ${y + l.barHeight} H${l.start} C${l.start - 40} ${y + l.barHeight} ${l.left + 58} ${cy + 10} ${l.left} ${cy + 10} Z`}
              fill={fill}
            />
            <TextLines
              textLines={v.label}
              x={l.start + l.g.padding}
              y={y + (l.barHeight - v.label.height) / 2}
              textColor={textOn(fill)}
            />
            <TextLines
              textLines={v.description}
              x={l.notes}
              y={y + (l.barHeight - v.description.height) / 2}
            />
          </g>
        );
      })}
      <Pill pill={l.center} x={12} y={cy - l.center.height / 2} />
    </g>
  );
}
