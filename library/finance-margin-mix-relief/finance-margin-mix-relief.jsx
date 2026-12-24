import React from "react";
import {
  englishLabels,
  Connector, LegendItem, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, boxFaces,
  evenCeil, measureLegendItem, mixHex, readableInk, roundCoordinate, seriesColors, styleGeometry, styleText, sumAmountProducts,
  sumAmounts, useTheme, valueScale, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const SCENE = Object.freeze({ width: 442, height: 216, depth: 40, slope: 0.36, padding: 16, gap: 26 });

function roundedMargin(value, localize) {
  const rounded = Number((value * 100).toFixed(1));
  if (value && !rounded) return value < 0 ? localize("Above -0.1%") : localize("Under 0.1%");
  if (value > -1 && rounded === -100) return localize("Under -99.9%");
  if (value < 1 && rounded === 100) return localize("Over 99.9%");
  return localize.decimal(rounded + "%");
}

export function layoutMarginMix({ segments, unit }, measureText, options, localize = englishLabels) {
  const revenues = segments.map(({ revenue }) => revenue);
  const contributions = segments.map(({ contribution }) => contribution);
  const totalRevenue = sumAmounts(revenues);
  const totalContribution = sumAmounts(contributions);
  const margins = segments.map(({ revenue, contribution }) => contribution / revenue);
  const format = amountFormatter([...revenues, ...contributions, totalContribution], undefined, localize.language);
  const text = (value, style = TYPE_SCALE.small) => wrapLines(value, { measureText, style, maxWidth: 150, wordCap: 194 });
  const summary = wrapTitleBlock({
    eyebrow: localize("Total contribution"),
    title: format(totalContribution) + " " + unit,
    description: localize("Blended margin {0}", [roundedMargin(totalContribution / totalRevenue, localize)]),
  }, { measureText, style: styleText(options), maxWidth: 230, wordCap: 340 });
  const rawRange = margins.every((margin) => Math.abs(margin) < 0.01) ? [-0.01, 0, 0.01] : [0, ...margins];
  const scale = valueScale(rawRange, { ticks: 5 });
  const ticks = scale.ticks.map((amount) => ({
    amount, text: text(format(sumAmountProducts([[amount, 100]])) + localize.percent),
  }));
  const scaleHeading = wrapLines(localize("Contribution margin"), { measureText, style: TYPE_SCALE.smallStrong, maxWidth: SCENE.width });
  const widthHeading = wrapLines(localize("Revenue sets segment width · margins rounded to one decimal"), {
    measureText, style: TYPE_SCALE.smallStrong, maxWidth: SCENE.width,
  });
  const tableHeaders = [localize("Segment"), localize("Revenue"), localize("Margin"), localize("Contribution")].map((value) => text(value, TYPE_SCALE.smallStrong));
  const rows = segments.map(({ label, contribution, revenue }, index) => ({
    name: measureLegendItem({ label }, { measureText, maxWidth: 160, wordCap: 205, size: "md" }),
    revenue: text(format(revenue)),
    margin: text(roundedMargin(margins[index], localize)),
    contribution: text(format(contribution), TYPE_SCALE.smallStrong),
  }));
  const columnWidths = tableHeaders.map((heading, index) => Math.max(heading.width, ...rows.map((row) =>
    [row.name.width, row.revenue.width, row.margin.width, row.contribution.width][index])));
  const columns = columnWidths.map((width, index) => SCENE.padding + sumAmounts([0, ...columnWidths.slice(0, index)]) + index * 20 + (index ? width : 0));
  const chartRight = SCENE.depth + Math.max(44, ...ticks.map(({ text }) => text.width)) + 20 + SCENE.width;
  const chartLeft = chartRight - SCENE.width;
  const chartTop = summary.height + 49;
  const y = (margin) => roundCoordinate(chartTop + SCENE.height * (1 - scale.position(margin)));
  const baseY = y(0);
  const project = ([u, v, z]) => [roundCoordinate(chartLeft + u - v), roundCoordinate(baseY + (v - SCENE.depth) * SCENE.slope - z)];
  const solids = margins.map((margin, index) => {
    const left = SCENE.width * sumAmounts([0, ...revenues.slice(0, index)]) / totalRevenue;
    const width = SCENE.width * sumAmounts(revenues.slice(0, index + 1)) / totalRevenue - left;
    const displacement = baseY - y(margin);
    return {
      left, width,
      faces: displacement ? boxFaces(project, [left, 0, Math.min(0, displacement)], [width, SCENE.depth, Math.abs(displacement)]) : null,
    };
  });
  const tableX = chartRight + SCENE.gap;
  const tableTop = chartTop + 4;
  const rowHeight = Math.max(30, ...rows.map((row) => Math.max(row.name.height, row.contribution.height, row.revenue.height, row.margin.height) + 10));
  const tableHeight = 43 + rowHeight * rows.length;
  const blendY = y(totalContribution / totalRevenue);
  return {
    summary, scaleHeading, widthHeading, tableHeaders, columns, rows, rowHeight,
    tableX, tableTop, tableHeight, chartTop, chartLeft, chartRight, baseY, blendY, solids,
    ticks: ticks.map((tick) => ({ ...tick, y: y(tick.amount) })),
    width: evenCeil(tableX + columns.at(-1) + SCENE.padding), height: evenCeil(Math.max(chartTop + SCENE.height + 19 + widthHeading.height, tableTop + tableHeight)),
  };
}

export function MarginMixBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const {
    summary, scaleHeading, widthHeading, tableHeaders, columns, rows, rowHeight, tableX, tableTop,
    tableHeight, chartTop, chartLeft, chartRight, baseY, blendY, solids, ticks,
  } = layout;
  const background = theme.grounds[0].background;
  const faceInkMinimum = theme.mode === "dark" ? 3.7 : 4.2;
  const series = seriesColors(rows.length, { palette: colors.palette, theme }).map((hue) =>
    readableInk(mixHex(hue, colors.surface, 0.23), colors.contrast, background, faceInkMinimum));
  const front = chartLeft - SCENE.depth;
  return <g>
    <TitleBlock x={0} y={0} titleBlock={summary} />
    <TextLines x={0} y={chartTop - 36} textLines={scaleHeading} textColor={colors.muted} />
    {ticks.map(({ y, amount, text }) => <g key={amount}>
      <Connector x1={front - 4} x2={chartRight} y1={y} y2={y} lineWidth={1} lineOpacity={0.58} />
      <TextLines x={front - 9} y={y - text.height / 2} anchor="end" textLines={text} textColor={colors.muted} />
    </g>)}
    {solids.map(({ faces }, index) => faces && <StyleSolid treatment={paint} key={index} faces={faces} color={series[index]} />)}
    <Connector x1={front} x2={chartRight - SCENE.depth} y1={baseY} y2={baseY} color={colors.strong} lineWidth={1} />
    {solids.map(({ left, width, faces }, i) => !faces &&
      <Connector key={i} x1={front + left} x2={front + left + width} y1={baseY} y2={baseY} lineWidth={2} color={series[i]} />)}
    {blendY !== baseY && <Connector x1={front} x2={chartRight - SCENE.depth} y1={blendY} y2={blendY} color={colors.strong} lineWidth={1} dash="dashed" lineOpacity={0.68} />}
    <TextLines x={(chartLeft + chartRight - 2 * SCENE.depth) / 2} y={chartTop + SCENE.height + 17} anchor="middle" textLines={widthHeading} textColor={colors.muted} />
    <Connector x1={tableX} x2={tableX} y1={tableTop} y2={tableTop + tableHeight - 3} lineWidth={1} />
    {tableHeaders.map((heading, index) => <TextLines key={index} x={tableX + columns[index]} y={tableTop} anchor={index ? "end" : "start"} textLines={heading} textColor={colors.muted} />)}
    {rows.map((row, index) => {
      const y = tableTop + 30 + index * rowHeight;
      return <g key={index}>
        <Connector x1={tableX + SCENE.padding} x2={tableX + columns.at(-1)} y1={y - 6} y2={y - 6} lineWidth={1} />
        <LegendItem x={tableX + columns[0]} y={y + (rowHeight - 10 - row.name.height) / 2} legendItem={row.name} color={series[index]} />
        {[row.revenue, row.margin, row.contribution].map((textLines, column) =>
          <TextLines key={column} x={tableX + columns[column + 1]} y={y + (rowHeight - 10 - textLines.height) / 2} anchor="end" textLines={textLines} textColor={column === 2 ? colors.strong : colors.body} />)}
      </g>;
    })}
  </g>;
}
