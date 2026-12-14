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
const PYRAMID = Object.freeze({ topWidth: 360, growth: 80, gap: 6 });
export function layoutDiagram(p, measureText, options) {
  const g = styleGeometry(options),
    s = styleText(options),
    levels = p.levels.map((v) => ({
      label: measurePill(v.label, { measureText }),
      notes: [v.left.description, v.right.description].map((x) =>
        wrapLines(x, {
          style: s.description,
          maxWidth: 126,
          wordCap: 34 * s.description.size,
          measureText,
        }),
      ),
    }));
  const topWidth = Math.max(
      PYRAMID.topWidth,
      ...levels.flatMap((v) => v.notes.map((n) => n.width * 2 + g.padding * 4)),
    ),
    pitch = Math.max(
      ...levels.map(
        (v) =>
          v.label.height +
          Math.max(...v.notes.map((n) => n.height)) +
          g.padding * 2 +
          12,
      ),
    );
  const names = [p.left.name, p.right.name].map((x) =>
    measurePill(x, { measureText }),
  );
  const headingOffset = Math.max(80, (names[0].width + names[1].width) / 4 + g.gap / 2);
  return {
    width: topWidth + PYRAMID.growth * levels.length + 40,
    height: pitch * levels.length + 66,
    cx: (topWidth + PYRAMID.growth * levels.length + 40) / 2,
    topWidth,
    pitch,
    levels,
    names,
    headingOffset,
    g,
  };
}
export function Body({ layout: l, options }) {
  const theme = useTheme(),
    colors = itemColors(2, options);
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} border={false} />
      {l.names.map((v, i) => (
        <Pill
          key={i}
          pill={v}
          x={l.cx + (i ? l.headingOffset : -l.headingOffset) - v.width / 2}
          y={12}
          color={colors[i]}
        />
      ))}
      {l.levels.map((v, i) => {
        const top = 52 + i * l.pitch,
          bottom = top + l.pitch - PYRAMID.gap,
          w = l.topWidth + i * PYRAMID.growth,
          next = w + PYRAMID.growth;
        return (
          <g key={i}>
            {[0, 1].map((j) => {
              const fill = accentTint(colors[j], theme);
              return (
                <g key={j}>
                  <path
                    d={
                      j
                        ? `M${l.cx + 2} ${top} H${l.cx + w / 2} L${l.cx + next / 2} ${bottom} H${l.cx + 2} Z`
                        : `M${l.cx - 2} ${top} H${l.cx - w / 2} L${l.cx - next / 2} ${bottom} H${l.cx - 2} Z`
                    }
                    fill={fill}
                  />
                  <TextLines
                    textLines={v.notes[j]}
                    x={l.cx + ((j ? 1 : -1) * w) / 4}
                    y={top + v.label.height + l.g.padding + 8}
                    anchor="middle"
                    textColor={textOn(fill)}
                  />
                </g>
              );
            })}
            <Pill pill={v.label} x={l.cx - v.label.width / 2} y={top + 12} />
          </g>
        );
      })}
    </g>
  );
}
