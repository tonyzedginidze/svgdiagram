import React from "react";
import {
  BADGE_SIZES, Badge, Connector, StyleCard, Surface, TextLines, TitleBlock, evenCeil,
  itemColors, spreadPorts, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock, cardShadowReach,
} from "svgdiagram-ai/kit";

// Service cards share measured dimensions; ordering sweeps shorten crossings without changing edge direction.
const NODE = Object.freeze({ minTextWidth: 112, maxTextWidth: 152, wordCap: 420 });
const BAND = Object.freeze({ labelWidth: 108, wordCap: 360 });
// Separate cubic links avoid shared orthogonal spans; endpoints clear the complete card and its shadow.
const LINK = Object.freeze({ minGap: 64, clearance: 8 });
const SWEEPS = 2;

function orderLayers(layers, nodes, edges) {
  const order = layers.map((layer) => nodes.filter((node) => node.layer === layer.name).map((node) => node.id));
  const neighbors = (id) => edges.flatMap((edge) => (edge.from === id ? [edge.to] : edge.to === id ? [edge.from] : []));
  const reorder = (index, reference) => {
    const position = new Map(order[reference].map((id, at) => [id, at]));
    const key = new Map(order[index].map((id, at) => {
      const near = neighbors(id).filter((other) => position.has(other)).map((other) => position.get(other));
      return [id, near.length ? near.reduce((sum, value) => sum + value, 0) / near.length : at];
    }));
    order[index] = [...order[index]].sort((a, b) => key.get(a) - key.get(b));
  };
  for (let sweep = 0; sweep < SWEEPS; sweep++) {
    for (let index = 1; index < order.length; index++) reorder(index, index - 1);
    for (let index = order.length - 2; index >= 0; index--) reorder(index, index + 1);
  }
  return order;
}


export function layoutLayers({ layers, nodes, edges }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options);
  const shadow = cardShadowReach(options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const order = orderLayers(layers, nodes, edges);
  const blocks = new Map(nodes.map((node) => [node.id, wrapTitleBlock({ title: node.label, description: node.description }, { maxWidth: NODE.maxTextWidth, wordCap: NODE.wordCap * treatment.textScale, measureText, style })]));
  const textWidth = evenCeil(Math.max(NODE.minTextWidth, ...[...blocks.values()].map(block => block.width)));
  const textHeight = Math.max(...[...blocks.values()].map(block => block.height));
  const contentWidth = treatment.centered ? Math.max(textWidth, iconSize) : iconSize + treatment.gap + textWidth;
  const contentHeight = treatment.centered ? iconSize + treatment.gap + textHeight : Math.max(iconSize, textHeight);
  const nodeWidth = evenCeil(contentWidth + treatment.padding * 2 + shadow);
  const nodeHeight = evenCeil(contentHeight + treatment.padding * 2 + shadow);
  const labels = layers.map(layer => wrapLines(layer.name, { style: style.title, maxWidth: BAND.labelWidth, wordCap: BAND.wordCap * treatment.textScale, measureText }));
  const rail = evenCeil(Math.max(...labels.map(label => label.width)) + treatment.padding * 2);
  const nodeGap = treatment.gap * 2;
  const rowWidth = count => count * nodeWidth + (count - 1) * nodeGap;
  const rowArea = Math.max(...order.map(row => rowWidth(row.length)));
  const bandWidth = rail + rowArea + treatment.padding;
  const bandHeight = evenCeil(Math.max(nodeHeight, ...labels.map(label => label.height)) + treatment.padding * 2);
  const layerOf = new Map(nodes.map(node => [node.id, layers.findIndex(layer => layer.name === node.layer)]));
  const x = new Map(order.flatMap(row => {
    const start = rail + (rowArea - rowWidth(row.length)) / 2;
    return row.map((id, index) => [id, start + index * (nodeWidth + nodeGap) + nodeWidth / 2]);
  }));
  const links = edges.map(edge => {
    const [upper, lower] = layerOf.get(edge.from) < layerOf.get(edge.to) ? [edge.from, edge.to] : [edge.to, edge.from];
    return { edge, upper, lower, gap: layerOf.get(upper) };
  });
  const ports = new Map();
  for (const node of nodes) for (const [side, other] of [["upper", "lower"], ["lower", "upper"]]) {
    const own = links.filter(link => link[side] === node.id).sort((a, b) => x.get(a[other]) - x.get(b[other]));
    spreadPorts(own.length, nodeWidth - shadow).forEach((offset, index) => ports.set(`${side}-${links.indexOf(own[index])}`, x.get(node.id) - shadow / 2 + offset));
  }
  links.forEach((link, index) => Object.assign(link, { x1: ports.get(`upper-${index}`), x2: ports.get(`lower-${index}`) }));
  const bandGap = LINK.minGap + treatment.gap;
  const bandTops = layers.map((_, index) => index * (bandHeight + bandGap));
  for (const link of links) {
    const upperY = bandTops[link.gap] + bandHeight / 2 + nodeHeight / 2 + LINK.clearance;
    const lowerY = bandTops[link.gap + 1] + bandHeight / 2 - nodeHeight / 2 - LINK.clearance;
    const points = [[link.x1, upperY], [link.x2, lowerY]];
    link.points = link.edge.from === link.upper ? points : points.reverse();
  }
  return { width: bandWidth, height: bandTops.at(-1) + bandHeight, rail, bandWidth, bandHeight, bandTops, labels, nodeWidth, nodeHeight, blocks, x, layerOf, links, treatment, iconSize, shadow };
}

function ServiceCard({ node, layout, color }) {
  const { nodeWidth, nodeHeight, bandTops, bandHeight, treatment, iconSize, shadow } = layout;
  const center = bandTops[layout.layerOf.get(node.id)] + bandHeight / 2;
  const left = layout.x.get(node.id) - nodeWidth / 2, top = center - nodeHeight / 2;
  const block = layout.blocks.get(node.id), cx = layout.x.get(node.id) - shadow / 2;
  return <StyleCard x={left} y={top} width={nodeWidth} height={nodeHeight} color={color} treatment={treatment}>
    <Badge icon={node.icon} size={treatment.icon} x={treatment.centered ? cx - iconSize / 2 : left + treatment.padding} y={treatment.centered ? top + treatment.padding : center - shadow / 2 - iconSize / 2} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
    <TitleBlock titleBlock={block} x={treatment.centered ? cx : left + treatment.padding + iconSize + treatment.gap} y={treatment.centered ? top + treatment.padding + iconSize + treatment.gap : center - shadow / 2 - block.height / 2} anchor={treatment.centered ? "middle" : "start"} />
  </StyleCard>;
}

export function LayersBody({ layers, nodes, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(layers.length, { ...options, palette: options.palette || theme.colors.palette });
  const { bandTops, bandWidth, bandHeight, labels, treatment } = layout;
  return <g>
    {layers.map((layer, index) => <g key={layer.name}>
      <Surface x={0} y={bandTops[index]} width={bandWidth} height={bandHeight} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
      <TextLines textLines={labels[index]} x={treatment.padding} y={bandTops[index] + (bandHeight - labels[index].height) / 2} />
    </g>)}
    {layout.links.map((link, index) => <Connector key={index} route="curve" orientation="vertical" x1={link.points[0][0]} y1={link.points[0][1]} x2={link.points[1][0]} y2={link.points[1][1]} lineWidth={treatment.lineWidth} dash={treatment.dash} head />)}
    {nodes.map(node => <ServiceCard key={node.id} node={node} layout={layout} color={colors[layout.layerOf.get(node.id)]} />)}
  </g>;
}
