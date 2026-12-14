import React from "react";
import {
  CONNECTOR_HEAD, Connector, FLOW_NODE_KINDS, FlowShape, Pill, StyleCard, Surface, TextLines, branchingFlow,
  evenCeil, itemColors, measureFlowShape, measurePill, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

export const FLOW_LIMITS = Object.freeze({ decisions: [1, 3], maxBranchSteps: 3 });
// Nodes use measured labels; process widths align within their column, while semantic shapes retain fitted geometry.
const NODE = Object.freeze({ maxTextWidth: 180, wordCap: 440, minWidth: 100 });
// Every connector clears the painted node and answer-pill edges; branch lanes leave room for their arrowheads.
const EDGE = Object.freeze({ clearance: 8, labelGap: 8, minColumnGap: 48, rowGap: 38 });
const SIDES = Object.freeze({ primary: { column: "right", sign: 1 }, secondary: { column: "left", sign: -1 } });

function shapeOf(node, measureText, treatment, style) {
  if (node.kind !== "process") return measureFlowShape(node.label, { shape: node.kind === "decision" ? "diamond" : "stadium", style, maxWidth: NODE.maxTextWidth * treatment.textScale, wordCap: NODE.wordCap * treatment.textScale, measureText });
  const text = wrapLines(node.label, { style, maxWidth: NODE.maxTextWidth, wordCap: NODE.wordCap * treatment.textScale, measureText });
  return { text, width: evenCeil(Math.max(NODE.minWidth, text.width + treatment.padding * 2)), height: evenCeil(text.height + treatment.padding * 2) };
}

export function layoutFlowchart({ nodes, edges }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options).title;
  const { main, branches, ranks } = branchingFlow(nodes, edges, FLOW_LIMITS);
  const shapes = new Map(nodes.map((node) => [node.id, shapeOf(node, measureText, treatment, style)]));
  const columnOf = new Map(main.map((id) => [id, "main"]));
  for (const branch of branches) branch.steps.forEach((id) => columnOf.set(id, SIDES[branch.side].column));
  const kindOf = new Map(nodes.map((node) => [node.id, node.kind]));
  const widest = (column, kinds) => Math.max(0, ...[...columnOf].filter(([id, value]) => value === column && kinds.includes(kindOf.get(id))).map(([id]) => shapes.get(id).width));
  const widths = Object.fromEntries(["main", "right", "left"].map((column) => [column, widest(column, FLOW_NODE_KINDS)]));
  const processWidths = Object.fromEntries(["main", "right", "left"].map((column) => [column, widest(column, ["process"])]));
  const pills = new Map(branches.map((branch) => [branch.decision, { main: measurePill(branch.mainLabel, { measureText }), side: measurePill(branch.label, { measureText }) }]));
  const widthOf = (id) => kindOf.get(id) === "process" ? processWidths[columnOf.get(id)] : shapes.get(id).width;
  const gaps = Object.fromEntries(Object.entries(SIDES).map(([side, { column }]) => {
    const own = branches.filter((branch) => branch.side === side);
    if (!own.length) return [column, 0];
    const needed = own.map((branch) => {
      const reach = (widths.main - shapes.get(branch.decision).width) / 2 + (branch.steps.length ? (widths[column] - widthOf(branch.steps[0])) / 2 : 0);
      return pills.get(branch.decision).side.width + EDGE.labelGap * 2 + CONNECTOR_HEAD.length + EDGE.clearance * 2 + treatment.gap * 2 - reach;
    });
    return [column, evenCeil(Math.max(EDGE.minColumnGap + treatment.gap, ...needed))];
  }));
  const extent = (side) => widths[side] ? gaps[side] + widths[side] : gaps[side];
  const mainCenter = treatment.padding + extent("left") + widths.main / 2;
  const centers = { main: mainCenter, right: mainCenter + widths.main / 2 + gaps.right + widths.right / 2, left: mainCenter - widths.main / 2 - gaps.left - widths.left / 2 };
  const rowCount = Math.max(...ranks.values()) + 1;
  const rowHeights = Array.from({ length: rowCount }, (_, row) => Math.max(0, ...[...ranks].filter(([, value]) => value === row).map(([id]) => shapes.get(id).height)));
  const decisionRows = new Set(branches.map((branch) => ranks.get(branch.decision)));
  const rowCenters = [];
  let cursor = treatment.padding;
  rowHeights.forEach((height, row) => {
    if (row) cursor += decisionRows.has(row - 1) ? 22 + EDGE.labelGap * 2 + EDGE.clearance * 2 + CONNECTOR_HEAD.length + treatment.gap : EDGE.rowGap + treatment.gap;
    rowCenters.push(cursor + height / 2);
    cursor += height;
  });
  const placed = new Map(nodes.map((node) => [node.id, { ...shapes.get(node.id), width: widthOf(node.id), x: centers[columnOf.get(node.id)], y: rowCenters[ranks.get(node.id)] }]));
  const links = [], answers = [];
  const vertical = (from, to, pill, colorIndex) => {
    const top = from.y + from.height / 2 + EDGE.clearance, bottom = to.y - to.height / 2 - EDGE.clearance;
    if (pill) {
      const center = roundCoordinate((top + bottom - CONNECTOR_HEAD.length) / 2);
      links.push({ points: [[from.x, top], [from.x, center - pill.height / 2 - EDGE.labelGap]] });
      links.push({ points: [[from.x, center + pill.height / 2 + EDGE.labelGap], [to.x, bottom]], head: true });
      answers.push({ pill, x: from.x - pill.width / 2, y: center - pill.height / 2, colorIndex });
    } else links.push({ points: [[from.x, top], [to.x, bottom]], head: true });
  };
  main.slice(1).forEach((id, index) => vertical(placed.get(main[index]), placed.get(id), pills.get(main[index])?.main, nodes.findIndex((node) => node.id === main[index])));
  for (const branch of branches) {
    const { column, sign } = SIDES[branch.side], decision = placed.get(branch.decision), steps = branch.steps.map((id) => placed.get(id));
    const rejoin = branch.rejoin === null ? null : placed.get(branch.rejoin), lane = centers[column];
    const from = decision.x + sign * (decision.width / 2 + EDGE.clearance);
    const to = steps.length ? steps[0].x - sign * (steps[0].width / 2 + EDGE.clearance) : lane;
    const pill = pills.get(branch.decision).side;
    const middle = roundCoordinate((from + to - sign * CONNECTOR_HEAD.length) / 2);
    links.push({ points: [[from, decision.y], [middle - sign * (pill.width / 2 + EDGE.labelGap), decision.y]] });
    const after = [middle + sign * (pill.width / 2 + EDGE.labelGap), decision.y];
    if (steps.length) links.push({ points: [after, [to, decision.y]], head: true });
    else links.push({ points: [after, [lane, decision.y], [lane, rejoin.y], [rejoin.x + sign * (rejoin.width / 2 + EDGE.clearance), rejoin.y]], head: true });
    answers.push({ pill, x: middle - pill.width / 2, y: decision.y - pill.height / 2, colorIndex: nodes.findIndex((node) => node.id === branch.decision) });
    steps.slice(1).forEach((step, index) => vertical(steps[index], step));
    if (steps.length && rejoin) {
      const last = steps.at(-1);
      links.push({ points: [[last.x, last.y + last.height / 2 + EDGE.clearance], [last.x, rejoin.y], [rejoin.x + sign * (rejoin.width / 2 + EDGE.clearance), rejoin.y]], head: true });
    }
  }
  return { width: evenCeil(treatment.padding * 2 + extent("left") + widths.main + extent("right")), height: evenCeil(cursor + treatment.padding), main, branches, placed, pills, centers, links, answers, treatment };
}

export function FlowchartBody({ nodes, layout, options }) {
  const theme = useTheme(), { placed, treatment } = layout;
  const colors = itemColors(nodes.length, { ...options, palette: options.palette || theme.colors.palette });
  const variant = options.cardFill === "solid" ? "solid" : options.cardFill === "tinted" || options.borderWeight === "none" ? "tint" : "outline";
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    {layout.links.map((link, index) => <Connector key={index} route="orthogonal" points={link.points} head={link.head} lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    {layout.answers.map((answer, index) => <Pill key={index} pill={answer.pill} x={answer.x} y={answer.y} color={colors[answer.colorIndex]} variant="tint" />)}
    {nodes.map((node, index) => {
      const shape = placed.get(node.id), x = shape.x - shape.width / 2, y = shape.y - shape.height / 2;
      return node.kind === "process" ? <StyleCard key={node.id} x={x} y={y} width={shape.width} height={shape.height} treatment={treatment} color={colors[index]}>
        <TextLines textLines={shape.text} x={treatment.centered ? shape.x : x + treatment.padding} y={shape.y - shape.text.height / 2} anchor={treatment.centered ? "middle" : "start"} />
      </StyleCard> : <FlowShape key={node.id} flowShape={shape} x={x} y={y} color={colors[index]} variant={variant} border={options.borderWeight !== "none"} {...(options.borderWeight !== "none" && { borderWidth: { fine: 1, regular: 1.5, bold: 2 }[options.borderWeight] })} />;
    })}
  </g>;
}
