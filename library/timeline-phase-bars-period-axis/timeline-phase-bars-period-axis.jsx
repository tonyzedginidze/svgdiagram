import React from "react";
import {
  englishLabels,
  Connector, StyleCard, Surface, TextLines, TitleBlock, TYPE_SCALE, evenCeil, itemColors, periodSpan,
  styleGeometry, styleText, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const LABEL = Object.freeze({ maxWidth: 220, wordCap: 500 });
const COLUMN = Object.freeze({ minWidth: 64, maxText: 110, minGridWidth: 360 });
const BAR = Object.freeze({ height: 16 });
const CONTEXT = "Equal-width period columns; both start and end periods are included.";

export function layoutPhaseBars({ periods, phases }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options);
  const text = styleText(options);
  const { padding, gap, textScale } = treatment;
  const labels = phases.map((phase) => wrapTitleBlock(phase, {
    maxWidth: LABEL.maxWidth * textScale, wordCap: LABEL.wordCap * textScale, measureText,
    style: text,
  }));
  const headers = periods.map((period) => wrapLines(period, { style: TYPE_SCALE.smallStrong,
    maxWidth: COLUMN.maxText, wordCap: COLUMN.maxText * 2, measureText }));
  const labelWidth = Math.ceil(Math.max(...labels.map((label) => label.width)));
  const gridLeft = padding + labelWidth + gap;
  const columnWidth = evenCeil(Math.max(COLUMN.minWidth, ...headers.map((header) => header.width + gap), COLUMN.minGridWidth / periods.length));
  const gridWidth = columnWidth * periods.length;
  const width = gridLeft + gridWidth + padding;
  const headerHeight = Math.max(...headers.map((header) => header.height));
  const gridTop = padding + headerHeight + gap;
  let cursor = gridTop;
  const rows = phases.map((phase, index) => {
    const height = evenCeil(Math.max(labels[index].height, BAR.height) + gap * 2);
    const top = cursor;
    cursor += height;
    const { first, last } = periodSpan(periods, phase);
    return { top, height, center: top + height / 2, label: labels[index],
      barLeft: gridLeft + first * columnWidth, barWidth: (last - first + 1) * columnWidth };
  });
  const context = wrapLines(localize(CONTEXT), { style: TYPE_SCALE.small, maxWidth: width - padding * 2, measureText });
  return { treatment, width, height: cursor + gap + context.height + padding, labelWidth, gridLeft, gridTop,
    gridBottom: cursor, gridWidth, columnWidth, context, contextTop: cursor + gap,
    headers: headers.map((block, index) => ({ block, x: gridLeft + (index + 0.5) * columnWidth,
      top: padding + headerHeight - block.height })), rows };
}

function Grid({ layout }) {
  const { treatment, gridLeft, gridTop, gridBottom, columnWidth, headers, rows, width } = layout;
  return <g>
    {Array.from({ length: headers.length + 1 }, (_, index) => <Connector key={index}
      x1={gridLeft + index * columnWidth} y1={gridTop} x2={gridLeft + index * columnWidth} y2={gridBottom}
      lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    {rows.map((row, index) => <Connector key={index} x1={treatment.padding} y1={row.top}
      x2={width - treatment.padding} y2={row.top} lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    <Connector x1={treatment.padding} y1={gridBottom} x2={width - treatment.padding} y2={gridBottom}
      lineWidth={treatment.lineWidth} dash={treatment.dash} />
    {headers.map((header, index) => <TextLines key={index} textLines={header.block} x={header.x} y={header.top} anchor="middle" />)}
  </g>;
}

export function PhaseBarsBody({ phases, layout, options }) {
  const colors = itemColors(phases.length, options);
  const { treatment, labelWidth } = layout;
  const anchor = treatment.centered ? "middle" : "start";
  const labelX = treatment.padding + (treatment.centered ? labelWidth / 2 : 0);
  return <StyleCard x={0} y={0} width={layout.width} height={layout.height} treatment={treatment}>
    <Grid layout={layout} />
    {layout.rows.map((row, index) => <g key={index}>
      <TitleBlock titleBlock={row.label} x={labelX} y={row.center - row.label.height / 2} anchor={anchor} />
      <Surface x={row.barLeft} y={row.center - BAR.height / 2} width={row.barWidth} height={BAR.height}
        radius={0} fill={colors[index]} border={false} />
    </g>)}
    <TextLines textLines={layout.context} x={treatment.centered ? layout.width / 2 : treatment.padding}
      y={layout.contextTop} anchor={anchor} />
  </StyleCard>;
}
