import React from "react";
import {
  TYPE_SCALE,
  StyleShape,
  Surface,
  TextLines,
  Connector,
  wrapLines,
  wrapTitleBlock,
  TitleBlock,
  styleText,
  styleGeometry,
  useTheme,
} from "svgdiagram-ai/kit";
// Dense measured polygons carry a smooth, continuous schematic sweep.
const SWEEP = Object.freeze({ pitch: 190, rise: 68, band: 56, head: 28 });
export function layoutDiagram(p, measureText, options) {
  const geometry = styleGeometry(options),
    styles = styleText(options),
    count = p.stages.length;
  const margin = geometry.padding + 4;
  const curve = (t) => margin + (count - 1) * SWEEP.rise * (1 - t) ** 2;
  const blocks = p.stages.map((stage) => wrapTitleBlock(
    { title: stage.label, description: stage.description },
    { maxWidth: 158, wordCap: 280 * Math.max(1, styles.title.size / TYPE_SCALE.title.size), measureText, style: styles },
  ));
  const pitch = Math.max(SWEEP.pitch, ...blocks.map((block) => block.width + 24));
  const stages = p.stages.map((stage, index) => {
    const block = blocks[index];
    const number = wrapLines(String(index + 1), {
      style: styles.title,
      maxWidth: 30,
      measureText,
    });
    const points = [];
    for (let j = 0; j <= 8; j++) {
      const t = (index + j / 8) / count;
      points.push([margin + t * count * pitch, curve(t)]);
    }
    const end = margin + count * pitch;
    if (index === count - 1)
      points.push(
        [end, curve(1) - 18],
        [end + SWEEP.head, curve(1) + SWEEP.band / 2],
        [end, curve(1) + SWEEP.band + 18],
      );
    for (let j = 8; j >= 0; j--) {
      const t = (index + j / 8) / count;
      points.push([margin + t * count * pitch, curve(t) + SWEEP.band]);
    }
    const x = margin + (index + 0.5) * pitch,
      y = curve((index + 0.5) / count),
      captionY = y + SWEEP.band + 30;
    return { block, number, points, x, y, captionY };
  });
  return {
    stages,
    geometry,
    width: margin * 2 + pitch * count + SWEEP.head,
    height:
      Math.max(...stages.map((stage) => stage.captionY + stage.block.height)) +
      margin,
  };
}
export function DiagramBody({ layout: l, options }) {
  const theme = useTheme(),
    accent = options.accent ?? theme.colors.accent,
    treatment = {
      ...l.geometry,
      options: {
        ...options,
        cardFill: "tinted",
        borderWeight: "none",
        shadow: "none",
      },
    };
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} border={false} />
      {l.stages.map((stage, index) => (
        <g key={index}>
          <StyleShape
            points={stage.points}
            color={accent}
            treatment={treatment}
          />
          <TextLines
            textLines={stage.number}
            x={stage.x}
            y={stage.y + (SWEEP.band - stage.number.height) / 2}
            anchor="middle"
          />
          <Connector
            x1={stage.x}
            y1={stage.y + SWEEP.band + 4}
            x2={stage.x}
            y2={stage.captionY - 8}
          />
          <TitleBlock
            titleBlock={stage.block}
            x={stage.x}
            y={stage.captionY}
            anchor="middle"
          />
        </g>
      ))}
    </g>
  );
}
