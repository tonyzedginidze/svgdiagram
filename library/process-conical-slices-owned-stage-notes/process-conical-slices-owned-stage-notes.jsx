import React from "react";
import {
  TYPE_SCALE,
  Surface,
  StyleShape,
  TextLines,
  Connector,
  wrapLines,
  styleText,
  styleGeometry,
  useTheme,
} from "svgdiagram-ai/kit";
// Curved rims separate qualitative stages without implying cohort amounts.
const CONE = Object.freeze({
  top: 330,
  minWidth: 160,
  rim: 14,
  textWidth: 130,
  gap: 16,
});
export function layoutDiagram(p, measureText, options) {
  const geometry = styleGeometry(options),
    styles = styleText(options);
  const stages = p.stages.map((stage) => ({
    label: wrapLines(stage.label, {
      style: styles.title,
      maxWidth: CONE.textWidth,
      wordCap: 260 * Math.max(1, styles.title.size / TYPE_SCALE.title.size),
      measureText,
    }),
    description: wrapLines(stage.description, {
      style: styles.description,
      maxWidth: 260,
      wordCap: 320 * Math.max(1, styles.title.size / TYPE_SCALE.title.size),
      measureText,
    }),
  }));
  const height = Math.max(
    64,
    ...stages.map(
      (stage) =>
        Math.max(stage.label.height, stage.description.height) +
        geometry.padding * 2,
    ),
  );
  const minWidth = Math.max(CONE.minWidth, ...stages.map((stage) => stage.label.width + geometry.padding * 2 + 30)),
    topWidth = minWidth + CONE.top - CONE.minWidth,
    cx = Math.max(190, topWidth / 2 + 25),
    descriptionX = Math.max(428, cx + topWidth / 2 + 73);
  return {
    stages,
    geometry,
    bandHeight: height,
    minWidth,
    topWidth,
    cx,
    descriptionX,
    width: Math.max(720, descriptionX + Math.max(...stages.map((stage) => stage.description.width)) + 24),
    height: 28 + stages.length * (height + CONE.gap),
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
      {l.stages.map((stage, index) => {
        const width =
            l.topWidth -
            (index * (l.topWidth - l.minWidth)) / (l.stages.length - 1),
          bottom = width - 30,
          cx = l.cx,
          y = 16 + index * (l.bandHeight + CONE.gap),
          points = [];
        for (let j = 0; j <= 16; j++) {
          const angle = Math.PI + (j * Math.PI) / 16;
          points.push([
            cx + (Math.cos(angle) * width) / 2,
            y + Math.sin(angle) * CONE.rim + CONE.rim,
          ]);
        }
        for (let j = 0; j <= 16; j++) {
          const angle = (j * Math.PI) / 16;
          points.push([
            cx + (Math.cos(angle) * bottom) / 2,
            y + l.bandHeight + Math.sin(angle) * CONE.rim,
          ]);
        }
        return (
          <g key={index}>
            <StyleShape points={points} color={accent} treatment={treatment}>
              <TextLines
                textLines={stage.label}
                x={cx}
                y={y + (l.bandHeight - stage.label.height) / 2 + 5}
                anchor="middle"
              />
            </StyleShape>
            <Connector
              x1={cx + width / 2 + 12}
              y1={y + l.bandHeight / 2}
              x2={l.descriptionX - 16}
              y2={y + l.bandHeight / 2}
            />
            <TextLines
              textLines={stage.description}
              x={l.descriptionX}
              y={y + (l.bandHeight - stage.description.height) / 2}
            />
          </g>
        );
      })}
    </g>
  );
}
