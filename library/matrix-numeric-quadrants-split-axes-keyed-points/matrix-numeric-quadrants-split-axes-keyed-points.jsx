import React from "react";
import {
  englishLabels,
  layoutScatter,
  ScatterBody,
  Connector,
  TextLines,
  wrapLines,
  styleText,
  amountFormatter,
  evenCeil,
  useTheme,
} from "svgdiagram-ai/kit";
export function quadrantIndex(node, xSplit, ySplit) {
  return (node.y >= ySplit ? 0 : 2) + (node.x >= xSplit ? 1 : 0);
}
export function layoutNumericQuadrants(params, measureText, options, localize = englishLabels) {
  const l = layoutScatter(params, measureText, options, { language: localize.language,
      xValues: [params.xSplit],
      yValues: [params.ySplit],
      details: params.nodes.map(
        (n) => params.quadrants[quadrantIndex(n, params.xSplit, params.ySplit)],
      ),
    }),
    format = amountFormatter([params.xSplit, params.ySplit], undefined, localize.language),
    note = wrapLines(
      localize("Dividers: X = {0}; Y = {1}. At X divider, points belong right; at Y divider, above. Quadrant names: upper left / upper right / lower left / lower right = {2}.", [format(params.xSplit), format(params.ySplit), params.quadrants.join(" / ")]),
      {
        style: styleText(options).description,
        maxWidth: l.width - l.treatment.padding * 2,
        wordCap: 480 * l.treatment.textScale,
        measureText,
      },
    ),
    noteY = l.height + l.treatment.gap;
  return {
    ...l,
    splitX: l.left + l.xScale.position(params.xSplit) * (l.right - l.left),
    splitY: l.bottom - l.yScale.position(params.ySplit) * (l.bottom - l.top),
    note,
    noteY,
    height: evenCeil(noteY + note.height),
  };
}
export function NumericQuadrantsBody({ layout: l, options }) {
  const theme = useTheme();
  return (
    <g>
      <ScatterBody
        layout={l}
        options={options}
        labelBackdrop={theme.colors.soft}
      >
        <Connector
          x1={l.splitX}
          y1={l.top}
          x2={l.splitX}
          y2={l.bottom}
          head={false}
          dash="dashed"
          color={theme.colors.rule}
          lineWidth={1.5}
        />
        <Connector
          x1={l.left}
          y1={l.splitY}
          x2={l.right}
          y2={l.splitY}
          head={false}
          dash="dashed"
          color={theme.colors.rule}
          lineWidth={1.5}
        />
      </ScatterBody>
      <TextLines
        textLines={l.note}
        x={l.treatment.padding}
        y={l.noteY}
        textColor={theme.colors.muted}
      />
    </g>
  );
}
