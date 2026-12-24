import React from "react";
import {
  englishLabels,
  Surface,
  StyleShape,
  TextLines,
  Bullet,
  Connector,
  wrapLines,
  styleText,
  styleGeometry,
  useTheme,
} from "svgdiagram-ai/kit";
import { GROWTH_ROLES } from "./roles.js";

const CELL_WIDTH = 278;
const HEADER_WIDTH = 108;
const MARGIN = 12;
export function layoutDiagram(parameters, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options);
  const styles = styleText(options);
  const text = (value, style, maxWidth) =>
    wrapLines(value, { style, maxWidth, wordCap: 48 * style.size, measureText });
  const fields = GROWTH_ROLES.map((role) => {
    const entry = parameters.entries.find((entry) => entry.kind === role.kind);
    const unknown = entry.points.length === 0;
    const points = (
      unknown ? [parameters.unknownLabel ?? localize("Not specified")] : entry.points
    ).map((point) =>
      text(point, styles.description, CELL_WIDTH - geometry.padding * 2 - 18),
    );
    const label = text(
      entry.label ?? localize(role.label),
      styles.title,
      CELL_WIDTH - geometry.padding * 2,
    );
    return { ...role, label, points, unknown };
  });
  const rowHeight = Math.max(
    150,
    ...fields.map(
      (field) =>
        geometry.padding * 2 +
        field.label.height +
        18 +
        field.points.reduce((sum, point) => sum + point.height + 8, 0),
    ),
  );
  const columnAxis = text(parameters.columnAxis, styles.title, CELL_WIDTH * 2);
  const rowAxis = text(parameters.rowAxis, styles.title, HEADER_WIDTH - 12);
  const categories = [parameters.beforeLabel, parameters.afterLabel];
  const columnLabels = categories.map((label) =>
    text(label, styles.title, CELL_WIDTH - 24),
  );
  const rowLabels = categories.map((label) =>
    text(label, styles.title, HEADER_WIDTH - 12),
  );
  const cellWidth = Math.max(
    CELL_WIDTH,
    ...fields.flatMap((field) => [
      field.label.width + geometry.padding * 2,
      ...field.points.map((point) => point.width + geometry.padding * 2 + 18),
    ]),
    ...columnLabels.map((label) => label.width + 24),
  );
  const headerWidth = Math.max(
    HEADER_WIDTH,
    rowAxis.width + 12,
    ...rowLabels.map((label) => label.width + 12),
  );
  const top =
    26 +
    columnAxis.height +
    22 +
    Math.max(...columnLabels.map((label) => label.height));
  return {
    fields,
    rowHeight,
    columnAxis,
    rowAxis,
    columnLabels,
    rowLabels,
    geometry,
    top,
    cellWidth,
    left: headerWidth + MARGIN,
    width: headerWidth + MARGIN * 2 + cellWidth * 2,
    height: top + rowHeight * 2 + MARGIN,
  };
}
export function DiagramBody({ layout, options }) {
  const l = layout;
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const treatment = {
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
      <TextLines
        textLines={l.columnAxis}
        x={l.left + l.cellWidth}
        y={0}
        anchor="middle"
      />
      <TextLines
        textLines={l.rowAxis}
        x={MARGIN}
        y={l.top - l.rowAxis.height - 14}
      />
      <Connector
        x1={l.left}
        y1={l.columnAxis.height + 13}
        x2={l.left + l.cellWidth * 2 - 4}
        y2={l.columnAxis.height + 13}
        head
        color={theme.colors.line}
      />
      {l.columnLabels.map((label, index) => (
        <TextLines
          key={index}
          textLines={label}
          x={l.left + l.cellWidth * (index + 0.5)}
          y={l.columnAxis.height + 28}
          anchor="middle"
        />
      ))}
      {l.rowLabels.map((label, index) => (
        <TextLines
          key={index}
          textLines={label}
          x={MARGIN}
          y={l.top + l.rowHeight * (index + 0.5) - label.height / 2}
        />
      ))}
      {l.fields.map((field) => {
        const x = l.left + field.column * l.cellWidth;
        const y = l.top + field.row * l.rowHeight;
        const inset = 3;
        const points = [
          [x + inset, y + inset],
          [x + l.cellWidth - inset, y + inset],
          [x + l.cellWidth - inset, y + l.rowHeight - inset],
          [x + inset, y + l.rowHeight - inset],
        ];
        let pointY = y + l.geometry.padding + field.label.height + 18;
        return (
          <StyleShape
            key={field.kind}
            points={points}
            color={accent}
            treatment={treatment}
          >
            <TextLines
              textLines={field.label}
              x={x + l.geometry.padding}
              y={y + l.geometry.padding}
            />
            {field.points.map((point, index) => {
              const at = pointY;
              pointY += point.height + 8;
              return (
                <g key={index}>
                  {!field.unknown && (
                    <Bullet
                      x={x + l.geometry.padding + 3}
                      y={at}
                      lineSpacing={point.style.lineSpacing}
                      kind="dot"
                    />
                  )}
                  <TextLines
                    textLines={point}
                    x={x + l.geometry.padding + (field.unknown ? 0 : 18)}
                    y={at}
                  />
                </g>
              );
            })}
          </StyleShape>
        );
      })}
    </g>
  );
}
