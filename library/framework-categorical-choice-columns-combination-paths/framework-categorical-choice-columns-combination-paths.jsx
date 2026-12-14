import React from "react";
import {
  TYPE_SCALE, Connector, Pill, StyleCard, Surface, TextLines,
  cardShadowReach, evenCeil, measurePill, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// Choice cells carry repeated combination keys, while paths cross only the reserved between-column corridors.
const MORPH = Object.freeze({ column: 166, padding: 18, gap: 52, rowGap: 16, keyGap: 6 });

export function layoutCombinationPaths(parameters, measureText, options) {
  const treatment = styleGeometry({ ...options, cardFill: "neutral" });
  const padding = MORPH.padding + treatment.spacing * 2;
  const choiceStyle = styleText(options).title;
  const combinations = parameters.combinations.map(combination => ({
    ...combination,
    key: measurePill(combination.id, { size: "sm", measureText }),
    legend: measurePill(`${combination.id} · ${combination.name}`, { measureText }),
  }));
  const dimensions = parameters.dimensions.map(dimension => ({
    heading: wrapEyebrow(dimension.name, { maxWidth: MORPH.column, wordCap: 24 * TYPE_SCALE.eyebrow.size, measureText }),
    choices: parameters.choices.filter(choice => choice.group === dimension.id).map(choice => ({
      id: choice.id,
      title: wrapLines(choice.title, { maxWidth: MORPH.column, wordCap: 28 * choiceStyle.size, style: choiceStyle, measureText }),
      combinations: combinations.map((combination, index) => combination.values.includes(choice.id) ? index : -1).filter(index => index >= 0),
    })),
  }));
  const legendWidth = combinations.reduce((sum, combination) => sum + combination.legend.width + padding, padding);
  const column = evenCeil(Math.max(
    Math.max(MORPH.column, ...dimensions.flatMap(dimension => [dimension.heading.width, ...dimension.choices.map(choice => choice.title.width)])) + padding * 2,
    (legendWidth - padding * 2 - MORPH.gap * (dimensions.length - 1)) / dimensions.length,
  ));
  const rowHeight = evenCeil(Math.max(...dimensions.flatMap(dimension => dimension.choices.map(choice => choice.title.height))) + padding * 2 + 18 + MORPH.keyGap);
  const legendHeight = Math.max(...combinations.map(combination => combination.legend.height));
  const headerY = padding * 2 + legendHeight;
  const top = headerY + Math.max(...dimensions.map(dimension => dimension.heading.height)) + padding;
  dimensions.forEach((dimension, index) => {
    dimension.x = padding + index * (column + MORPH.gap);
    dimension.choices.forEach((choice, choiceIndex) => { choice.y = top + choiceIndex * (rowHeight + MORPH.rowGap); });
  });
  const width = padding * 2 + column * dimensions.length + MORPH.gap * (dimensions.length - 1);
  const height = top + Math.max(...dimensions.map(dimension => dimension.choices.length)) * (rowHeight + MORPH.rowGap) - MORPH.rowGap + padding + cardShadowReach(options);
  return { treatment, padding, combinations, dimensions, column, rowHeight, legendHeight, headerY, width, height };
}

export function CombinationPathsBody({ layout, options }) {
  const theme = useTheme();
  const colors = options.accents ?? theme.colors.palette.slice(0, 2);
  const { padding, column, rowHeight } = layout;
  let legendX = padding;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} />
    {layout.combinations.map((combination, index) => {
      const x = legendX;
      legendX += combination.legend.width + padding;
      return <Pill key={index} pill={combination.legend} x={x} y={padding} color={colors[index]} />;
    })}
    {layout.combinations.flatMap((combination, combinationIndex) => layout.dimensions.slice(0, -1).map((dimension, dimensionIndex) => {
      const next = layout.dimensions[dimensionIndex + 1];
      const from = dimension.choices.find(choice => choice.id === combination.values[dimensionIndex]);
      const to = next.choices.find(choice => choice.id === combination.values[dimensionIndex + 1]);
      return <Connector key={`${combinationIndex}-${dimensionIndex}`} route="curve" orientation="horizontal" x1={dimension.x + column} y1={from.y + rowHeight / 2 + combinationIndex * 6} x2={next.x} y2={to.y + rowHeight / 2 + combinationIndex * 6} color={colors[combinationIndex]} dash={combinationIndex ? "dashed" : undefined} />;
    }))}
    {layout.dimensions.map((dimension, dimensionIndex) => <g key={dimensionIndex}>
      <TextLines textLines={dimension.heading} x={dimension.x + padding} y={layout.headerY} textColor={theme.colors.muted} />
      {dimension.choices.map(choice => {
        const keysWidth = choice.combinations.reduce((sum, index) => sum + layout.combinations[index].key.width + MORPH.keyGap, -MORPH.keyGap);
        let keyX = dimension.x + (column - Math.max(0, keysWidth)) / 2;
        return <StyleCard key={choice.id} x={dimension.x} y={choice.y} width={column} height={rowHeight} treatment={layout.treatment}>
          <TextLines textLines={choice.title} x={dimension.x + column / 2} y={choice.y + padding} anchor="middle" />
          {choice.combinations.map(index => {
            const x = keyX;
            keyX += layout.combinations[index].key.width + MORPH.keyGap;
            return <Pill key={index} pill={layout.combinations[index].key} x={x} y={choice.y + rowHeight - padding - 18} color={colors[index]} />;
          })}
        </StyleCard>;
      })}
    </g>)}
  </g>;
}
