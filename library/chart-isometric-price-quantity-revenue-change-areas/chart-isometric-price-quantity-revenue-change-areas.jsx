import React from "react";
import {
  englishLabels,
  Connector,
  StyleSolid,
  TextFitError,
  TextLines,
  TitleBlock,
  TYPE_SCALE,
  amountFormatter,
  diagonalFloorPoint,
  evenCeil,
  isometricProjection,
  mixHex,
  prismFaces,
  styleGeometry,
  useTheme,
  wrapLines,
  wrapTitleBlock,
  styleText,
  PlotAnnotation,
} from "svgdiagram-ai/kit";
import { calculateRevenueChange } from "./revenue-change.js";

// All four front rectangles use the same quantity and price scales; only the whole body may grow for readable labels.
const AREA = Object.freeze({ width: 360, height: 240, maxWidth: 960, maxHeight: 640, depth: 12, labelWidth: 152, padding: 12, axisOffset: 16, tick: 5, tickGap: 7, nameGap: 14, totalGap: 18, margin: 16 });
const PROJECTION = Object.freeze({ unitX: 1, unitZ: 1 });

export function layoutRevenueAreas(parameters, measureText, options, localize = englishLabels) {
  const textStyle = styleText(options);
  const { amounts, increase } = calculateRevenueChange(parameters.before, parameters.after);
  const labels = Object.fromEntries(parameters.callouts.map(callout => [callout.id, callout.label]));
  const money = amountFormatter([...Object.values(amounts), increase, parameters.before.unitPrice, parameters.after.unitPrice, 0], { prefix: parameters.prefix, suffix: parameters.suffix }, localize.language);
  const quantity = amountFormatter([0, parameters.before.quantity, parameters.after.quantity], undefined, localize.language);
  const q0 = parameters.before.quantity / parameters.after.quantity;
  const p0 = parameters.before.unitPrice / parameters.after.unitPrice;
  const cells = [
    { id: "original", left: 0, bottom: 1, width: q0, height: p0 },
    { id: "quantity", left: q0, bottom: 1, width: 1 - q0, height: p0 },
    { id: "price", left: 0, bottom: 1 - p0, width: q0, height: 1 - p0 },
    { id: "joint", left: q0, bottom: 1 - p0, width: 1 - q0, height: 1 - p0 },
  ].map(cell => ({ ...cell, value: amounts[cell.id], block: wrapTitleBlock({ title: labels[cell.id], description: `${cell.id === "original" ? "" : "+"}${money(amounts[cell.id])}` }, { style: { title: textStyle.title, description: TYPE_SCALE.body, gap: 5 }, maxWidth: AREA.labelWidth, wordCap: Infinity, measureText }) }));
  const width = evenCeil(Math.max(AREA.width, ...cells.map(cell => (cell.block.width + AREA.padding * 2) / cell.width)));
  const height = evenCeil(Math.max(AREA.height, ...cells.map(cell => (cell.block.height + AREA.padding * 2) / cell.height)));
  if (width > AREA.maxWidth || height > AREA.maxHeight || !Number.isFinite(width + height)) throw new TextFitError("The exact added regions are too narrow for readable labels in this compact preview; their proportions cannot be inflated");
  const xTicks = [0, parameters.before.quantity, parameters.after.quantity].map(value => ({ value, position: value / parameters.after.quantity * width, block: wrapLines(quantity(value), { style: TYPE_SCALE.small, maxWidth: 150, wordCap: Infinity, measureText }) }));
  const yTicks = [0, parameters.before.unitPrice, parameters.after.unitPrice].map(value => ({ value, position: height - value / parameters.after.unitPrice * height, block: wrapLines(money(value), { style: TYPE_SCALE.small, maxWidth: 150, wordCap: Infinity, measureText }) }));
  const xName = wrapLines(parameters.xAxis.label, { style: TYPE_SCALE.bodyStrong, maxWidth: width, wordCap: Infinity, measureText });
  const yName = wrapLines(parameters.yAxis.label, { style: TYPE_SCALE.bodyStrong, maxWidth: 150, wordCap: Infinity, measureText });
  const total = wrapTitleBlock({ title: labels.total, description: `${money(amounts.total)} (+${money(increase)})` }, { style: { title: textStyle.title, description: TYPE_SCALE.body, gap: 5 }, maxWidth: 240, wordCap: Infinity, measureText });
  const leftSpace = Math.max(...yTicks.map(tick => tick.block.width + AREA.axisOffset + AREA.tickGap), yName.width);
  const topSpace = Math.max(total.height + AREA.totalGap + AREA.depth / Math.sqrt(3), yName.height + AREA.totalGap + yTicks.at(-1).block.height / 2);
  const x = AREA.margin + leftSpace;
  const y = AREA.margin + topSpace;
  const placed = cells.map(cell => {
    const cellWidth = cell.width * width, cellHeight = cell.height * height;
    const left = cell.left * width, bottom = cell.bottom * height;
    const project = isometricProjection({ x: x + left, y: y + bottom, ...PROJECTION });
    const start = diagonalFloorPoint([0, 0]), end = diagonalFloorPoint([cellWidth, 0]);
    const footprint = [start, end, [end[0], end[1] - AREA.depth], [start[0], start[1] - AREA.depth]];
    return {
      ...cell, faces: prismFaces(project, footprint, 0, cellHeight),
      rectangle: { left: x + left, right: x + left + cellWidth, top: y + bottom - cellHeight, bottom: y + bottom },
      caption: { x: x + left + cellWidth / 2, y: y + bottom - cellHeight / 2 - cell.block.height / 2 },
    };
  });
  const tickHeight = Math.max(...xTicks.map(tick => tick.block.height));
  const bottomY = y + height + AREA.axisOffset;
  const axisX = x - AREA.axisOffset;
  return {
    cells: placed, amounts, plot: { x, y, width, height },
    total: { block: total, x: x + width / 2, y: y - AREA.depth / Math.sqrt(3) - AREA.totalGap - total.height },
    xAxis: { x1: x, x2: x + width, y: bottomY, name: { block: xName, x: x + width / 2, y: bottomY + AREA.tickGap + tickHeight + AREA.nameGap }, ticks: xTicks.map(tick => ({ ...tick, x: x + tick.position, y: bottomY + AREA.tickGap })) },
    yAxis: { x: axisX, y1: y, y2: y + height, name: { block: yName, x: AREA.margin, y: y - AREA.totalGap - yName.height }, ticks: yTicks.map(tick => ({ ...tick, x: axisX - AREA.tickGap, y: y + tick.position - tick.block.height / 2 })) },
    width: evenCeil(x + width + Math.max(AREA.depth, xTicks.at(-1).block.width / 2) + AREA.margin),
    height: evenCeil(bottomY + AREA.tickGap + tickHeight + AREA.nameGap + xName.height + AREA.margin),
  };
}

export function RevenueAreasBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent || theme.colors.accent;
  const colors = Object.fromEntries([["original", 0.7], ["quantity", 0.42], ["price", 0.42], ["joint", 0.18]].map(([id, ratio]) => [id, mixHex(accent, theme.colors.surface, ratio)]));
  const treatment = { ...styleGeometry({}), options: { cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    {layout.cells.map(cell => <StyleSolid key={cell.id} faces={cell.faces} color={colors[cell.id]} treatment={treatment} labels={{ left: <TitleBlock titleBlock={cell.block} x={cell.caption.x} y={cell.caption.y} anchor="middle" /> }} />)}
    <PlotAnnotation x={(layout.total.x) - layout.total.block.width / 2} y={layout.total.y} width={layout.total.block.width} height={layout.total.block.height}><TitleBlock titleBlock={layout.total.block} x={layout.total.x} y={layout.total.y} anchor="middle" /></PlotAnnotation>
    <Connector x1={layout.xAxis.x1} y1={layout.xAxis.y} x2={layout.xAxis.x2} y2={layout.xAxis.y} lineWidth={1} />
    {layout.xAxis.ticks.map(tick => <g key={tick.value}>
      <Connector x1={tick.x} y1={layout.xAxis.y} x2={tick.x} y2={layout.xAxis.y + AREA.tick} lineWidth={1} />
      <PlotAnnotation x={(tick.x) - tick.block.width / 2} y={tick.y} width={tick.block.width} height={tick.block.height}><TextLines textLines={tick.block} x={tick.x} y={tick.y} anchor="middle" textColor={theme.colors.muted} /></PlotAnnotation>
    </g>)}
    <PlotAnnotation x={(layout.xAxis.name.x) - layout.xAxis.name.block.width / 2} y={layout.xAxis.name.y} width={layout.xAxis.name.block.width} height={layout.xAxis.name.block.height}><TextLines textLines={layout.xAxis.name.block} x={layout.xAxis.name.x} y={layout.xAxis.name.y} anchor="middle" textColor={theme.colors.strong} /></PlotAnnotation>
    <Connector x1={layout.yAxis.x} y1={layout.yAxis.y1} x2={layout.yAxis.x} y2={layout.yAxis.y2} lineWidth={1} />
    {layout.yAxis.ticks.map(tick => <g key={tick.value}>
      <Connector x1={layout.yAxis.x - AREA.tick} y1={tick.y + tick.block.height / 2} x2={layout.yAxis.x} y2={tick.y + tick.block.height / 2} lineWidth={1} />
      <PlotAnnotation x={(tick.x) - tick.block.width} y={tick.y} width={tick.block.width} height={tick.block.height}><TextLines textLines={tick.block} x={tick.x} y={tick.y} anchor="end" textColor={theme.colors.muted} /></PlotAnnotation>
    </g>)}
    <PlotAnnotation x={layout.yAxis.name.x} y={layout.yAxis.name.y} width={layout.yAxis.name.block.width} height={layout.yAxis.name.block.height}><TextLines textLines={layout.yAxis.name.block} x={layout.yAxis.name.x} y={layout.yAxis.name.y} textColor={theme.colors.strong} /></PlotAnnotation>
  </g>;
}
