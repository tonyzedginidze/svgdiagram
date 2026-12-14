import React from "react";
import {
  Connector, Pill, StyleCard, Surface, TextLines, buildTree, evenCeil, flattenTree,
  itemColors, measurePill, spreadTree, stackOffsets, styleGeometry, styleText, useTheme, wrapLines, cardShadowReach,
} from "svgdiagram-ai/kit";

const CARD = Object.freeze({ minWidth: 116, maxWidth: 184, wordCap: 440 });
const LINKS = Object.freeze({ clearance: 8, columnGap: 64 });

export function layoutTaxonomy(nodes, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options).title;
  const shadow = cardShadowReach(options);
  const tree = buildTree(nodes), entries = flattenTree(tree);
  tree.children.forEach((child, index) => flattenTree(child).forEach(entry => entry.branch = index));
  for (const entry of entries) {
    if (entry.children.length) {
      entry.text = wrapLines(entry.node.label, { style, maxWidth: CARD.maxWidth * treatment.textScale, wordCap: CARD.wordCap * treatment.textScale, measureText });
      entry.width = evenCeil(Math.max(CARD.minWidth, entry.text.width + treatment.padding * 2 + shadow));
      entry.height = evenCeil(entry.text.height + treatment.padding * 2 + shadow);
    } else {
      entry.pill = measurePill(entry.node.label, { measureText });
      entry.width = entry.pill.width;
      entry.height = entry.pill.height;
    }
  }
  const levels = Math.max(...entries.map(entry => entry.depth)) + 1;
  for (let depth = 0; depth < levels; depth++) {
    const cards = entries.filter(entry => entry.depth === depth && entry.text);
    const width = Math.max(0, ...cards.map(entry => entry.width)), height = Math.max(0, ...cards.map(entry => entry.height));
    for (const card of cards) { card.width = width;card.height = height; }
  }
  const columnWidths = Array.from({ length: levels }, (_, depth) => Math.max(...entries.filter(entry => entry.depth === depth).map(entry => entry.width)));
  const columnLefts = stackOffsets(columnWidths, LINKS.columnGap + treatment.gap);
  const height = evenCeil(spreadTree(tree, { breadthOf: entry => entry.height, gap: treatment.gap, groupGap: treatment.gap * 2 }) + treatment.padding * 2);
  for (const entry of entries) {
    entry.center += treatment.padding;
    entry.left = treatment.padding + columnLefts[entry.depth];
    entry.top = entry.center - entry.height / 2;
  }
  const links = entries.flatMap(entry => entry.children.map(child => ({ from: entry.node.id, to: child.node.id, x1: entry.left + entry.width + LINKS.clearance, y1: entry.center, x2: child.left - LINKS.clearance, y2: child.center })));
  return { width: evenCeil(columnLefts.at(-1) + columnWidths.at(-1) + treatment.padding * 2), height, entries, links, treatment, shadow };
}

export function TaxonomyBody({ layout, options }) {
  const theme = useTheme(), { treatment, shadow } = layout;
  const colors = itemColors(layout.entries[0].children.length, { ...options, palette: options.palette || theme.colors.palette });
  const rootColor = options.accent || theme.colors.accent;
  const variant = options.cardFill === "solid" ? "solid" : options.cardFill === "tinted" || options.borderWeight === "none" ? "tint" : "outline";
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    {layout.links.map(link => <Connector key={`${link.from}-${link.to}`} x1={link.x1} y1={link.y1} x2={link.x2} y2={link.y2} route="curve" orientation="horizontal" lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    {layout.entries.map(entry => {
      const color = entry.depth ? colors[entry.branch] : rootColor;
      return entry.pill ? <Pill key={entry.node.id} pill={entry.pill} x={entry.left} y={entry.top} color={color} variant={variant} /> : <StyleCard key={entry.node.id} x={entry.left} y={entry.top} width={entry.width} height={entry.height} treatment={treatment} color={color}>
        <TextLines textLines={entry.text} x={treatment.centered ? entry.left + (entry.width - shadow) / 2 : entry.left + treatment.padding} y={entry.top + (entry.height - shadow - entry.text.height) / 2} anchor={treatment.centered ? "middle" : "start"} />
      </StyleCard>;
    })}
  </g>;
}
