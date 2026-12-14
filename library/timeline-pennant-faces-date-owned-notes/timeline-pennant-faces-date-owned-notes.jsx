import React from "react";
import {
  Surface,
  TextLines,
  Connector,
  wrapLines,
  styleText,
  styleGeometry,
  itemColors,
  accentTint,
  useTheme,
  textOn,
} from "svgdiagram-ai/kit";
const PENNANT = Object.freeze({ faceHeight: 74, minPitch: 154 });
export function layoutDiagram(p, measureText, options) {
  const s = styleText(options),
    g = styleGeometry(options),
    entries = p.entries.map((v) => ({
      date: wrapLines(v.date, {
        style: s.title,
        maxWidth: 100,
        wordCap: 16 * s.title.size,
        measureText,
      }),
      label: wrapLines(v.label, {
        style: s.title,
        maxWidth: 126,
        wordCap: 24 * s.title.size,
        measureText,
      }),
      description: wrapLines(v.description, {
        style: s.description,
        maxWidth: 126,
        wordCap: 42 * s.description.size,
        measureText,
      }),
    }));
  const faceHeight = Math.max(PENNANT.faceHeight, ...entries.map(v => v.date.height * 2 + 12));
  const pitch = Math.max(
      PENNANT.minPitch,
      ...entries.map(
        (v) =>
          Math.max((v.date.width + 32) / (1 - v.date.height / faceHeight) + 22, (v.date.width + 32) / 0.65 + 22, v.label.width + g.padding * 2, v.description.width + g.padding * 2),
      ),
    ),
    above = Math.max(...entries.map((v) => v.label.height)) + 34,
    below = Math.max(...entries.map((v) => v.description.height)) + 34;
  return {
    width: pitch * entries.length + 40,
    height: above + faceHeight + below + 28,
    faceHeight,
    pitch,
    above,
    below,
    entries,
    g,
  };
}
export function Body({ layout: l, options }) {
  const theme = useTheme(),
    colors = itemColors(l.entries.length, options),
    y = l.above + 12;
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} border={false} />
      <Connector
        x1={20}
        y1={y + l.faceHeight / 2}
        x2={l.width - 20}
        y2={y + l.faceHeight / 2}
      />
      {l.entries.map((v, i) => {
        const x = 22 + i * l.pitch,
          face = l.pitch - 22,
          fill = accentTint(colors[i], theme);
        return (
          <g key={i}>
            <Connector
              x1={x + 14}
              y1={y - 10}
              x2={x + 14}
              y2={y + l.faceHeight + 12}
            />
            <path
              d={`M${x} ${y} L${x + face} ${y + l.faceHeight / 2} L${x} ${y + l.faceHeight} Z`}
              fill={fill}
            />
            <path
              d={`M${x + face * 0.65} ${y + l.faceHeight * 0.325} L${x + face} ${y + l.faceHeight / 2} L${x + face * 0.65} ${y + l.faceHeight * 0.675} Z`}
              fill={theme.colors.edge}
            />
            <TextLines
              textLines={v.date}
              x={x + 18}
              y={y + (l.faceHeight - v.date.height) / 2}
              textColor={textOn(fill)}
            />
            <TextLines
              textLines={v.label}
              x={x + 14}
              y={y - v.label.height - 18}
            />
            <TextLines
              textLines={v.description}
              x={x + 14}
              y={y + l.faceHeight + 22}
            />
          </g>
        );
      })}
    </g>
  );
}
