import React from "react";
import {
  BADGE_SIZES, Badge, Connector, FlowShape, Pill, StyleCard, Surface, TitleBlock,
  buildTree, evenCeil, flattenTree, itemColors, measureFlowShape, measurePill,
  spreadTree, stackOffsets, styleGeometry, styleText, useTheme, wrapTitleBlock, cardShadowReach,
} from "svgdiagram-ai/kit";

const TEXT = Object.freeze({ minWidth: 160, maxWidth: 208, wordCap: 560 });
const QUESTION = Object.freeze({ maxWidth: 260, wordCap: 600 });
const LINKS = Object.freeze({ clearance: 8, pillGap: 10, headTail: 20, stem: 26 });

export function layoutDecisionTree(nodes, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options);
  const tree = buildTree(nodes), entries = flattenTree(tree);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const shadow = cardShadowReach(options);
  for (const entry of entries) {
    if (entry.node.kind === "question") entry.shape = measureFlowShape(entry.node.title, { shape: "diamond", maxWidth: QUESTION.maxWidth * treatment.textScale, wordCap: QUESTION.wordCap * treatment.textScale, style: style.title, measureText });
    else entry.block = wrapTitleBlock(entry.node, { maxWidth: TEXT.maxWidth, wordCap: TEXT.wordCap * treatment.textScale, style, measureText });
    if (entry.node.answer !== undefined) entry.pill = measurePill(entry.node.answer, { measureText });
  }
  const outcomes = entries.filter(entry => entry.block);
  const textWidth = evenCeil(Math.max(TEXT.minWidth, ...outcomes.map(entry => entry.block.width)));
  const textHeight = Math.max(...outcomes.map(entry => entry.block.height));
  const cardWidth = evenCeil((treatment.centered ? Math.max(iconSize, textWidth) : iconSize + treatment.gap + textWidth) + treatment.padding * 2 + shadow);
  const cardHeight = evenCeil((treatment.centered ? iconSize + treatment.gap + textHeight : Math.max(iconSize, textHeight)) + treatment.padding * 2 + shadow);
  for (const entry of entries) {
    entry.width = entry.shape?.width ?? cardWidth;
    entry.height = entry.shape?.height ?? cardHeight;
  }
  const width = evenCeil(spreadTree(tree, { breadthOf: entry => Math.max(entry.width, entry.pill?.width ?? 0), gap: treatment.gap * 2, groupGap: treatment.gap * 3 }) + treatment.padding * 2);
  const rowHeights = Array.from({ length: Math.max(...entries.map(entry => entry.depth)) + 1 }, (_, depth) => Math.max(...entries.filter(entry => entry.depth === depth).map(entry => entry.height)));
  const pillHeight = Math.max(...entries.filter(entry => entry.pill).map(entry => entry.pill.height));
  const rowGap = evenCeil(LINKS.clearance * 2 + LINKS.stem * 2 + LINKS.pillGap * 2 + pillHeight + LINKS.headTail);
  const rowTops = stackOffsets(rowHeights, rowGap);
  for (const entry of entries) {
    entry.center += treatment.padding;
    entry.left = entry.center - entry.width / 2;
    entry.top = treatment.padding + rowTops[entry.depth] + (rowHeights[entry.depth] - entry.height) / 2;
    if (entry.pill) {
      entry.pillLeft = entry.center - entry.pill.width / 2;
      entry.pillTop = treatment.padding + rowTops[entry.depth] - LINKS.clearance - LINKS.headTail - LINKS.pillGap - entry.pill.height;
    }
    entry.busY = treatment.padding + rowTops[entry.depth] + rowHeights[entry.depth] + LINKS.clearance + LINKS.stem;
  }
  const links = [];
  for (const entry of entries.filter(entry => entry.children.length)) {
    links.push({ points: [[entry.center, entry.top + entry.height + LINKS.clearance], [entry.center, entry.busY]] });
    links.push({ points: [[entry.children[0].center, entry.busY], [entry.children.at(-1).center, entry.busY]] });
    for (const child of entry.children) {
      links.push({ points: [[child.center, entry.busY], [child.center, child.pillTop - LINKS.pillGap]] });
      links.push({ points: [[child.center, child.pillTop + child.pill.height + LINKS.pillGap], [child.center, child.top - LINKS.clearance]], head: true });
    }
  }
  return { width, height: evenCeil(rowTops.at(-1) + rowHeights.at(-1) + treatment.padding * 2), entries, links, treatment, iconSize, shadow };
}

function OutcomeCard({ entry, layout, color }) {
  const { treatment, iconSize, shadow } = layout;
  const cx = entry.left + (entry.width - shadow) / 2;
  const contentHeight = treatment.centered ? iconSize + treatment.gap + entry.block.height : Math.max(iconSize, entry.block.height);
  const top = entry.top + (entry.height - shadow - contentHeight) / 2;
  return <StyleCard x={entry.left} y={entry.top} width={entry.width} height={entry.height} treatment={treatment} color={color}>
    <Badge icon={entry.node.icon} size={treatment.icon} x={treatment.centered ? cx - iconSize / 2 : entry.left + treatment.padding} y={treatment.centered ? top : top + (contentHeight - iconSize) / 2} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
    <TitleBlock titleBlock={entry.block} x={treatment.centered ? cx : entry.left + treatment.padding + iconSize + treatment.gap} y={treatment.centered ? top + iconSize + treatment.gap : top + (contentHeight - entry.block.height) / 2} anchor={treatment.centered ? "middle" : "start"} />
  </StyleCard>;
}

export function DecisionTreeBody({ layout, options }) {
  const theme = useTheme(), { treatment } = layout;
  const colors = itemColors(layout.entries.length, { ...options, palette: options.palette || theme.colors.palette });
  const variant = options.cardFill === "solid" ? "solid" : options.cardFill === "tinted" || options.borderWeight === "none" ? "tint" : "outline";
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    {layout.links.map((link, index) => <Connector key={index} points={link.points} route="orthogonal" head={link.head} lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    {layout.entries.map((entry, index) => <g key={entry.node.id}>
      {entry.pill && <Pill pill={entry.pill} x={entry.pillLeft} y={entry.pillTop} color={colors[index]} variant="tint" />}
      {entry.shape ? <FlowShape flowShape={entry.shape} x={entry.left} y={entry.top} color={colors[index]} variant={variant} border={options.borderWeight !== "none"} {...(options.borderWeight !== "none" && { borderWidth: { fine: 1, regular: 1.5, bold: 2 }[options.borderWeight] })} /> : <OutcomeCard entry={entry} layout={layout} color={colors[index]} />}
    </g>)}
  </g>;
}
