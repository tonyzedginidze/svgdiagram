import React from "react";
import {
  englishLabels,
  SWOT_PARTS,
  Surface,
  StyleShape,
  TextLines,
  Bullet,
  wrapLines,
  styleText,
  styleGeometry,
  useTheme,
} from "svgdiagram-ai/kit";
// Fitted inner corners reserve the central classification core.
const FIELD = Object.freeze({
  width: 280,
  pointWidth: 236,
  core: 76,
  margin: 16,
  leftText: 36,
  rightText: 74,
  pointIndent: 18,
  edgeInset: 36,
});
export function layoutDiagram(p, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options),
    styles = styleText(options);
  const fields = SWOT_PARTS.map((part) => ({
    key: part.key,
    label: wrapLines(p[part.key].label ?? localize(part.label), {
      style: styles.title,
      maxWidth: FIELD.pointWidth,
      measureText,
      wordCap: Math.max(FIELD.pointWidth, 20 * styles.title.size),
    }),
    points: p[part.key].points.map((point) =>
      wrapLines(point, {
        style: styles.description,
        maxWidth: FIELD.pointWidth - 22,
        measureText,
        wordCap: Math.max(FIELD.pointWidth, 42 * styles.description.size),
      }),
    ),
  }));
  const rowHeight = Math.max(
    ...fields.map(
      (field) =>
        field.label.height +
        geometry.padding * 2 +
        12 +
        field.points.reduce((sum, point) => sum + point.height + 8, 0),
    ),
  );
  const fieldWidth = Math.max(FIELD.width + FIELD.core - 12, ...fields.map(field =>
    Math.max(field.label.width, ...field.points.map(point => point.width + FIELD.pointIndent)) + Math.max(FIELD.leftText, FIELD.rightText) + FIELD.edgeInset));
  return {
    fields,
    geometry,
    rowHeight,
    center: wrapLines(localize("SWOT"), {
      style: styles.title,
      maxWidth: 80,
      measureText,
    }),
    width: fieldWidth * 2 + 24 + FIELD.margin * 2,
    height: rowHeight * 2 + geometry.gap + FIELD.margin * 2,
  };
}
export function DiagramBody({ layout: l, options }) {
  const theme = useTheme(),
    accent = options.accent ?? theme.colors.accent,
    cx = l.width / 2,
    cy = l.height / 2;
  const treatment = {
    ...l.geometry,
    options: {
      ...options,
      cardFill: "tinted",
      borderWeight: "none",
      shadow: "none",
    },
  };
  const slots = [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ];
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} border={false} />
      {l.fields.map((field, index) => {
        const [side, row] = slots[index],
          x = side ? cx + 12 : FIELD.margin,
          y = FIELD.margin + row * (l.rowHeight + l.geometry.gap),
          right = side ? l.width - FIELD.margin : cx - 12,
          mid = y + l.rowHeight / 2;
        const points = side
          ? [
              [x + 52, y],
              [right - 24, y],
              [right, mid],
              [right - 24, y + l.rowHeight],
              [x + 52, y + l.rowHeight],
              [x, mid],
            ]
          : [
              [x + 24, y],
              [right - 52, y],
              [right, mid],
              [right - 52, y + l.rowHeight],
              [x + 24, y + l.rowHeight],
              [x, mid],
            ];
        const tx = x + (side ? FIELD.rightText : FIELD.leftText);
        let py = y + l.geometry.padding + field.label.height + 14;
        return (
          <StyleShape
            key={field.key}
            points={points}
            color={accent}
            treatment={treatment}
          >
            <TextLines
              textLines={field.label}
              x={tx}
              y={y + l.geometry.padding}
            />
            {field.points.map((point, i) => {
              const at = py;
              py += point.height + 8;
              return (
                <g key={i}>
                  <Bullet
                    x={tx + 3}
                    y={at}
                    lineSpacing={point.style.lineSpacing}
                    kind="dot"
                  />
                  <TextLines textLines={point} x={tx + FIELD.pointIndent} y={at} />
                </g>
              );
            })}
          </StyleShape>
        );
      })}
      <StyleShape
        points={[
          [cx, cy - 48],
          [cx + 52, cy - 24],
          [cx + 52, cy + 24],
          [cx, cy + 48],
          [cx - 52, cy + 24],
          [cx - 52, cy - 24],
        ]}
        color={accent}
        treatment={treatment}
      >
        <TextLines
          textLines={l.center}
          x={cx}
          y={cy - l.center.height / 2}
          anchor="middle"
        />
      </StyleShape>
    </g>
  );
}
