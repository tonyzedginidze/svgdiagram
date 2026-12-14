import React from "react";
import {
  TYPE_SCALE,
  Surface,
  TextLines,
  Badge,
  Connector,
  wrapLines,
  measureBadgeLabel,
  styleText,
  styleGeometry,
  ribbonPath,
  itemColors,
  useTheme,
  accentTint,
} from "svgdiagram-ai/kit";
const RISE = Object.freeze({ pitch: 178, rise: 70, band: 42 });
export function layoutDiagram(p, measureText, options) {
  const s = styleText(options),
    g = styleGeometry(options);
  const steps = p.steps.map((v, i) => ({
    label: wrapLines(v.label, {
      style: s.title,
      maxWidth: 152,
      wordCap: 240 * Math.max(1, s.title.size / TYPE_SCALE.title.size),
      measureText,
    }),
    description: wrapLines(v.description, {
      style: s.description,
      maxWidth: 152,
      wordCap: 240 * Math.max(1, s.title.size / TYPE_SCALE.title.size),
      measureText,
    }),
    number: measureBadgeLabel(String(i + 1), { size: "sm", measureText }),
  }));
  const half =
    Math.max(
      80,
      ...steps.map((v) => Math.max(v.label.width, v.description.width) / 2),
    ) + 12;
  const pitch = Math.max(RISE.pitch, half * 2 + 18);
  const margin =
    Math.max(...steps.map((v) => v.label.height + v.description.height)) +
    g.padding +
    24;
  const anchors = steps.map((v, i) => ({
    x: half - 50 + i * pitch,
    y: margin + (steps.length - 1 - i) * RISE.rise,
    width: 100,
    height: RISE.band,
  }));
  const positions = steps.map((v, i) => {
    const a = anchors[i],
      above = i % 2 === 0;
    return {
      above,
      captionY: above
        ? a.y - 22 - v.label.height - v.description.height
        : a.y + RISE.band + 30,
    };
  });
  const minY = Math.min(
    ...anchors.map((a) => a.y),
    ...positions.map((v) => v.captionY),
  );
  const maxY = Math.max(
    ...anchors.map((a) => a.y + a.height),
    ...positions.map(
      (v, i) =>
        v.captionY + steps[i].label.height + steps[i].description.height + 6,
    ),
  );
  const shift = 12 - minY;
  anchors.forEach((a) => (a.y += shift));
  positions.forEach((v) => (v.captionY += shift));
  return {
    width: pitch * (steps.length - 1) + half * 2,
    height: maxY - minY + 24,
    anchors,
    steps,
    positions,
    g,
  };
}

export function Body({ layout: l, options }) {
  const theme = useTheme(),
    colors = itemColors(l.steps.length, options);
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} border={false} />
      <path d={ribbonPath(l.anchors)} fill={accentTint(colors[0], theme)} />
      {l.steps.map((v, i) => {
        const a = l.anchors[i],
          above = l.positions[i].above,
          captionY = l.positions[i].captionY;
        const x = a.x + 50;
        return (
          <g key={i}>
            <Badge
              x={x - 16}
              y={a.y + 5}
              size="sm"
              label={v.number}
              color={colors[i]}
            />
            <Connector
              x1={x}
              y1={above ? a.y - 3 : a.y + RISE.band + 3}
              x2={x}
              y2={
                above
                  ? captionY + v.label.height + v.description.height + 10
                  : captionY - 8
              }
            />
            <TextLines textLines={v.label} x={x} y={captionY} anchor="middle" />
            <TextLines
              textLines={v.description}
              x={x}
              y={captionY + v.label.height + 6}
              anchor="middle"
            />
          </g>
        );
      })}
    </g>
  );
}
