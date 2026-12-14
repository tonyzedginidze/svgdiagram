import React from "react";
import {
  BADGE_SIZES, Badge, Connector, Pill, STATUS_TONES, StyleCard, Surface, TYPE_SCALE, TextLines, buildTree,
  cardShadowReach, evenCeil, flattenTree, measurePill, spreadTree, stackOffsets, styleGeometry, styleText, useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

export const OPERATORS = Object.freeze(["times", "plus", "minus", "divide", "none"]);
const OPERATOR_ICONS = Object.freeze({ times: "tabler:x", plus: "tabler:plus", minus: "tabler:minus", divide: "tabler:divide" });
// Each depth is one column of equal-width cards; a card's label wraps between these widths.
const CARD = Object.freeze({ minWidth: 136, maxWidth: 176, wordCap: 360, valueGap: 4, pillGap: 8 });
// Columns leave room for the elbow trunk and the operator badges centered on it.
const LINK = Object.freeze({ columnGap: 72, clearance: 6 });
const OPERATOR_SIZE = "sm";

function measureNode(entry, measureText, style, treatment) {
  const { node } = entry, root = entry.depth === 0;
  const label = wrapLines(node.label, { style: root ? style.title : TYPE_SCALE.body, maxWidth: CARD.maxWidth * treatment.textScale, wordCap: CARD.wordCap * treatment.textScale, measureText });
  const value = node.value === undefined ? null : wrapLines(node.value, { style: root ? TYPE_SCALE.display : style.title, maxWidth: CARD.wordCap, wordCap: CARD.wordCap, measureText });
  const pill = node.change === undefined ? null : measurePill(node.change, { measureText });
  const valueRow = value || pill ? {
    width: (value?.width || 0) + (value && pill ? CARD.pillGap : 0) + (pill?.width || 0),
    height: Math.max(value?.height || 0, pill?.height || 0),
  } : null;
  return {
    label, value, pill, valueRow,
    innerWidth: Math.max(label.width, valueRow?.width || 0),
    innerHeight: label.height + (valueRow ? CARD.valueGap + valueRow.height : 0),
  };
}

export function layoutDriverTree(nodes, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options), shadow = cardShadowReach(options);
  const tree = buildTree(nodes), entries = flattenTree(tree);
  for (const entry of entries) entry.content = measureNode(entry, measureText, style, treatment);
  const levels = Math.max(...entries.map(entry => entry.depth)) + 1;
  const columnWidths = Array.from({ length: levels }, (_, depth) => evenCeil(Math.max(CARD.minWidth, ...entries.filter(entry => entry.depth === depth).map(entry => entry.content.innerWidth + treatment.padding * 2)) + shadow));
  for (const entry of entries) entry.height = evenCeil(entry.content.innerHeight + treatment.padding * 2 + shadow);
  const columnLefts = stackOffsets(columnWidths, LINK.columnGap);
  const breadth = spreadTree(tree, { breadthOf: entry => entry.height, gap: treatment.gap, groupGap: treatment.gap * 2 });
  for (const entry of entries) {
    entry.left = treatment.padding + columnLefts[entry.depth];
    entry.width = columnWidths[entry.depth];
    entry.center += treatment.padding;
    entry.top = entry.center - entry.height / 2;
    entry.middle = entry.center - shadow / 2;
  }
  const badgeSize = BADGE_SIZES[OPERATOR_SIZE].badgeSize;
  const links = entries.filter(entry => entry.children.length).map(entry => {
    const x1 = entry.left + entry.width - shadow + LINK.clearance, x2 = entry.children[0].left - LINK.clearance;
    const trunk = evenCeil((x1 + x2) / 2), ys = entry.children.map(child => child.middle);
    const operators = ys.slice(1).map((y, index) => ({ x: trunk - badgeSize / 2, y: Math.round((ys[index] + y) / 2 - badgeSize / 2) }));
    return { id: entry.node.id, operator: entry.node.operator, x1, x2, trunk, y: entry.middle, ys, operators };
  });
  return {
    width: evenCeil(treatment.padding * 2 + columnLefts.at(-1) + columnWidths.at(-1)),
    height: evenCeil(breadth + treatment.padding * 2),
    entries, links, treatment, shadow,
  };
}

function NodeContent({ entry, layout }) {
  const theme = useTheme();
  const { treatment } = layout, { content, node } = entry;
  const left = entry.left + treatment.padding, top = entry.top + treatment.padding;
  const rowTop = top + content.label.height + CARD.valueGap;
  const row = content.valueRow;
  return <g>
    <TextLines textLines={content.label} x={left} y={top} textColor={entry.depth === 0 ? theme.colors.strong : theme.colors.muted} />
    {content.value ? <TextLines textLines={content.value} x={left} y={rowTop + (row.height - content.value.height) / 2} textColor={theme.colors.strong} /> : null}
    {content.pill ? <Pill pill={content.pill} x={left + (content.value ? content.value.width + CARD.pillGap : 0)} y={rowTop + (row.height - content.pill.height) / 2} color={STATUS_TONES[node.tone || "neutral"]} variant="outline" /> : null}
  </g>;
}

export function DriverTreeBody({ layout }) {
  const theme = useTheme(), { treatment } = layout;
  const line = { lineWidth: treatment.lineWidth, dash: treatment.dash };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.links.map(link => <g key={link.id}>
      <Connector x1={link.x1} y1={link.y} x2={link.trunk} y2={link.y} {...line} />
      <Connector x1={link.trunk} y1={link.ys[0]} x2={link.trunk} y2={link.ys.at(-1)} {...line} />
      {link.ys.map((y, index) => <Connector key={index} x1={link.trunk} y1={y} x2={link.x2} y2={y} {...line} />)}
      {link.operators.map((badge, index) => <Badge key={index} icon={OPERATOR_ICONS[link.operator]} size={OPERATOR_SIZE} x={badge.x} y={badge.y} radius="full" />)}
    </g>)}
    {layout.entries.map(entry => <StyleCard key={entry.node.id} x={entry.left} y={entry.top} width={entry.width} height={entry.height} treatment={treatment}>
      <NodeContent entry={entry} layout={layout} />
    </StyleCard>)}
  </g>;
}
