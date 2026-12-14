import React from "react";
import { StyleLink, StyleNodeCard, cardShadowReach, itemColors, layoutLinkedGraph, measureNodeCards, styleGeometry, useTheme } from "svgdiagram-ai/kit";

const NODE_TEXT = Object.freeze({ minWidth: 96, maxWidth: 144, wordCap: 400 });

export async function layoutDependencyGraph({ nodes, edges }, measureText, options) {
  const treatment = styleGeometry(options);
  const shadow = cardShadowReach(options);
  const { blocks, width: nodeWidth, height: nodeHeight } = measureNodeCards(nodes, { measureText, options, text: NODE_TEXT });
  const graph = await layoutLinkedGraph({ nodes: nodes.map(({ id }) => ({ id, width: nodeWidth - shadow, height: nodeHeight - shadow })), edges, measureText, shadow });
  return { ...graph, nodeWidth, nodeHeight, blocks, treatment };
}

export function DependencyGraphBody({ nodes, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(nodes.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    {layout.links.map((link, at) => <StyleLink key={at} {...link} treatment={layout.treatment} />)}
    {nodes.map((node, at) => <StyleNodeCard key={node.id} icon={node.icon} titleBlock={layout.blocks.get(node.id)} {...layout.place.get(node.id)} width={layout.nodeWidth} height={layout.nodeHeight} color={colors[at]} treatment={layout.treatment} />)}
  </g>;
}
