import React from "react";
import { BADGE_SIZES, Badge, CONNECTOR_HEAD, Connector, FlowShape, Pill, StyleCard, Surface, TextLines, branchingFlow, evenCeil, itemColors, measureFlowShape, measurePill, roundCoordinate, styleGeometry, styleText, useTheme, withTheme, wrapLines, cardShadowReach } from "svgdiagram-ai/kit";

export const FLOW_LIMITS = Object.freeze({ decisions: [1, 2], maxBranchSteps: 2 });
const LABEL = Object.freeze({ maxWidth: 140, wordCap: 340 });
const EDGE = Object.freeze({ margin: 12, gap: 4 });
const SIDES = Object.freeze({ primary: { row: "below", sign: 1 }, secondary: { row: "above", sign: -1 } });

function measureNodes(nodes, measureText, treatment, options) {
  const style = styleText(options).title;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const shadow = cardShadowReach(options);
  const measured = nodes.map((node) => {
    if (node.kind === "decision") {
      const flowShape = measureFlowShape(node.label, { shape: "diamond", style, maxWidth: 180 * treatment.textScale, wordCap: LABEL.wordCap * treatment.textScale, measureText });
      return { flowShape, paintWidth: flowShape.width, paintHeight: flowShape.height };
    }
    const text = wrapLines(node.label, { style, maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap * treatment.textScale, measureText });
    const contentWidth = treatment.centered ? Math.max(iconSize, text.width) : iconSize + treatment.gap / 2 + text.width;
    const contentHeight = treatment.centered ? iconSize + treatment.gap / 2 + text.height : Math.max(iconSize, text.height);
    const paintHeight = evenCeil(contentHeight + treatment.padding * 2);
    const inset = node.kind === "process" ? treatment.padding : treatment.padding + paintHeight / 2 - Math.sqrt((paintHeight / 2) ** 2 - (contentHeight / 2) ** 2);
    return { text, contentWidth, contentHeight, paintWidth: evenCeil(Math.max(node.kind === "process" ? 0 : paintHeight, contentWidth + 2 * inset)), paintHeight };
  });
  const process = measured.filter((_, index) => nodes[index].kind === "process");
  const shared = { paintWidth: Math.max(0, ...process.map((shape) => shape.paintWidth)), paintHeight: Math.max(0, ...process.map((shape) => shape.paintHeight)) };
  return new Map(nodes.map((node, index) => {
    const shape = node.kind === "process" ? { ...measured[index], ...shared } : measured[index];
    return [node.id, { ...shape, width: shape.paintWidth + shadow, height: shape.paintHeight + shadow }];
  }));
}

export function layoutFlowchart({ nodes, edges }, measureText, options) {
  const flow = branchingFlow(nodes, edges, FLOW_LIMITS);
  const { main, branches, ranks } = flow;
  const treatment = styleGeometry(options);
  const shadow = cardShadowReach(options);
  const shapes = measureNodes(nodes, measureText, treatment, options);
  const rowOf = new Map(main.map((id) => [id, "main"]));
  branches.forEach((branch) => branch.steps.forEach((id) => rowOf.set(id, SIDES[branch.side].row)));
  const pills = new Map(branches.map((branch) => [branch.decision, { main: measurePill(branch.mainLabel, { measureText }), side: measurePill(branch.label, { measureText }) }]));
  const rankCount = Math.max(...ranks.values()) + 1;
  const rankWidths = Array.from({ length: rankCount }, (_, rank) => Math.max(...nodes.filter((node) => ranks.get(node.id) === rank).map((node) => shapes.get(node.id).width)));
  const columnGap = Math.max(treatment.gap * 2, CONNECTOR_HEAD.length + EDGE.gap * 2);
  const rowGap = evenCeil(Math.max(...[...pills.values()].map((pill) => pill.side.height)) + EDGE.margin * 2 + CONNECTOR_HEAD.length + treatment.gap);
  const centers = [];
  let width = 0;
  rankWidths.forEach((rankWidth, rank) => {
    if (rank) {
      const previous = main.find((id) => ranks.get(id) === rank - 1);
      const pill = pills.get(previous)?.main;
      width += Math.max(columnGap, pill ? pill.width + EDGE.margin * 2 + CONNECTOR_HEAD.length + EDGE.gap * 2 : 0);
    }
    centers.push(width + rankWidth / 2);
    width += rankWidth;
  });
  const rowHeight = (row) => Math.max(0, ...nodes.filter((node) => rowOf.get(node.id) === row).map((node) => shapes.get(node.id).height));
  const used = (row) => branches.some((branch) => SIDES[branch.side].row === row);
  const extent = (row) => used(row) ? rowGap + Math.max(rowHeight(row), treatment.lineWidth + EDGE.gap * 2) : 0;
  const mainY = extent("above") + rowHeight("main") / 2;
  const rowCenters = { main: mainY, above: mainY - rowHeight("main") / 2 - rowGap - rowHeight("above") / 2, below: mainY + rowHeight("main") / 2 + rowGap + rowHeight("below") / 2 };
  const placed = new Map(nodes.map((node) => {
    const shape = shapes.get(node.id);
    const cx = centers[ranks.get(node.id)] - shadow / 2, cy = rowCenters[rowOf.get(node.id)] - shadow / 2;
    return [node.id, { ...shape, cx, cy, left: cx - shape.paintWidth / 2, right: cx + shape.paintWidth / 2, top: cy - shape.paintHeight / 2, bottom: cy + shape.paintHeight / 2 }];
  }));
  const links = [], answers = [];
  const add = (points, head = true) => links.push({ points, head });
  main.slice(1).forEach((id, index) => {
    const from = placed.get(main[index]), to = placed.get(id);
    const start = from.right + shadow + EDGE.gap, end = to.left - EDGE.gap;
    const pill = pills.get(main[index])?.main;
    if (pill) {
      const x = start + EDGE.margin;
      add([[start, from.cy], [x - EDGE.gap, from.cy]], false);
      add([[x + pill.width + EDGE.gap, from.cy], [end, to.cy]]);
      answers.push({ pill, x, y: from.cy - pill.height / 2, node: main[index] });
    } else add([[start, from.cy], [end, to.cy]]);
  });
  for (const branch of branches) {
    const { sign, row } = SIDES[branch.side];
    const from = placed.get(branch.decision), steps = branch.steps.map((id) => placed.get(id));
    const to = branch.rejoin === null ? null : placed.get(branch.rejoin);
    const startY = sign > 0 ? from.bottom + shadow + EDGE.gap : from.top - EDGE.gap;
    const pill = pills.get(branch.decision).side;
    const pillCenter = startY + sign * (EDGE.margin + pill.height / 2);
    add([[from.cx, startY], [from.cx, pillCenter - sign * (pill.height / 2 + EDGE.gap)]], false);
    const after = [from.cx, pillCenter + sign * (pill.height / 2 + EDGE.gap)];
    const incoming = (node) => [node.cx, sign > 0 ? node.top - EDGE.gap : node.bottom + shadow + EDGE.gap];
    const rejoinPoint = to && [to.cx, sign > 0 ? to.bottom + shadow + EDGE.gap : to.top - EDGE.gap];
    if (steps.length) add([after, incoming(steps[0])]);
    else {
      const lane = rowCenters[row] - shadow / 2;
      add([after, [from.cx, lane], [to.cx, lane], rejoinPoint]);
    }
    answers.push({ pill, x: from.cx - pill.width / 2, y: pillCenter - pill.height / 2, node: branch.decision });
    steps.slice(1).forEach((step, index) => add([[steps[index].right + shadow + EDGE.gap, step.cy], [step.left - EDGE.gap, step.cy]]));
    if (steps.length && to) {
      const last = steps.at(-1);
      add([[last.right + shadow + EDGE.gap, last.cy], [to.cx, last.cy], rejoinPoint]);
    }
  }
  return { width: evenCeil(width + treatment.padding * 2), height: evenCeil(extent("above") + rowHeight("main") + extent("below") + treatment.padding * 2), ...flow, placed, answers, links, treatment, shadow, rowCenters };
}

function FlowNode({ node, shape, layout, color }) {
  const theme = useTheme();
  const { treatment } = layout;
  if (node.kind === "decision") return <FlowShape flowShape={shape.flowShape} x={shape.left} y={shape.top} color={color} variant={treatment.options.cardFill === "neutral" && treatment.options.borderWeight === "none" ? "tint" : { neutral: "outline", tinted: "tint", solid: "solid" }[treatment.options.cardFill]} border={treatment.options.borderWeight !== "none"} borderWidth={treatment.options.borderWeight === "none" ? undefined : { fine: 1, regular: 2, bold: 4 }[treatment.options.borderWeight]} />;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const x = treatment.centered ? shape.cx - iconSize / 2 : shape.cx - shape.contentWidth / 2;
  const y = treatment.centered ? shape.cy - shape.contentHeight / 2 : shape.cy - iconSize / 2;
  const textX = treatment.centered ? shape.cx : x + iconSize + treatment.gap / 2;
  const textY = treatment.centered ? y + iconSize + treatment.gap / 2 : shape.cy - shape.text.height / 2;
  const card = <StyleCard x={shape.left} y={shape.top} width={shape.width} height={shape.height} color={color} treatment={treatment}>
    <Badge icon={node.icon} size={treatment.icon} x={roundCoordinate(x)} y={roundCoordinate(y)} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
    <TextLines textLines={shape.text} x={roundCoordinate(textX)} y={roundCoordinate(textY)} anchor={treatment.centered ? "middle" : "start"} />
  </StyleCard>;
  return node.kind === "process" ? card : withTheme({ ...theme, radius: shape.paintHeight / 2 }, card);
}

export function FlowchartBody({ nodes, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(nodes.length, { ...options, palette: options.palette || theme.colors.palette });
  const colorsById = new Map(nodes.map((node, index) => [node.id, colors[index]]));
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.treatment.padding} ${layout.treatment.padding})`}>
    {layout.links.map((link, index) => <Connector key={index} route="orthogonal" points={link.points} head={link.head} lineWidth={layout.treatment.lineWidth} dash={layout.treatment.dash} />)}
    {layout.answers.map((answer, index) => <Pill key={index} pill={answer.pill} x={answer.x} y={answer.y} color={colorsById.get(answer.node)} />)}
    {nodes.map((node) => <FlowNode key={node.id} node={node} shape={layout.placed.get(node.id)} layout={layout} color={colorsById.get(node.id)} />)}
    </g>
  </g>;
}
