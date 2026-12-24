import React from "react";
import { valueScale } from "../layout/value-scale.js";
import { amountFormatter } from "../text/amount-format.js";
import { measureLines } from "../text/text-blocks.js";
import { styleGeometry, styleText } from "./design-styles.js";
import { Connector } from "../primitives/connector.jsx";
import { TextLines } from "../primitives/text-lines.jsx";
import { useTheme } from "../themes/theme-context.js";

export function measureNumericAxis(
  values,
  { language, measureText, options, length = 360 },
) {
  const scale = valueScale(values, { ticks: 5 }),
    format = amountFormatter(scale.ticks, undefined, language),
    style = styleText(options),
    geometry = styleGeometry(options);
  const ticks = scale.ticks.map((value) => ({
    value,
    text: measureLines([format(value)], {
      style: style.description,
      measureText,
    }),
    position: scale.position(value),
  }));
  return {
    scale,
    ticks,
    length: Math.max(
      length,
      scale.minimumLength(
        ticks.map((t) => t.text.width),
        geometry.gap,
      ),
    ),
    height: Math.max(...ticks.map((t) => t.text.height)) + 8,
    reach: Math.max(...ticks.map((t) => t.text.width)) / 2,
  };
}

export function NumericAxis({ axis, x, y, top }) {
  const theme = useTheme();
  return (
    <g>
      <Connector x1={x} y1={y} x2={x + axis.length} y2={y} head={false} />
      {axis.ticks.map((tick, i) => (
        <g key={i}>
          {top !== undefined && top < y && (
            <Connector
              x1={x + tick.position * axis.length}
              y1={top}
              x2={x + tick.position * axis.length}
              y2={y}
              head={false}
              lineWidth={1}
              color={theme.colors.edge}
            />
          )}
          <Connector
            x1={x + tick.position * axis.length}
            y1={y}
            x2={x + tick.position * axis.length}
            y2={y + 4}
            head={false}
            lineWidth={1}
          />
          <TextLines
            textLines={tick.text}
            x={x + tick.position * axis.length}
            y={y + 8}
            anchor="middle"
            textColor={theme.colors.muted}
          />
        </g>
      ))}
    </g>
  );
}
