import React from "react";
import { BADGE_SIZES, Badge, StyleCard, StyleShape, TextLines, TitleBlock, TYPE_SCALE, buildTree, cardShadowReach, evenCeil, flattenTree, itemColors, spreadTree, styleGeometry, styleText, topDownLinks, useTheme, wrapEyebrow, wrapTitleBlock } from "svgdiagram-ai/kit";

// Shared tidy-tree placement and routing preserve exact ownership; equal ribbon widths express membership only.
const TREE = Object.freeze({ subjectInner: 258, groupInner: 170, leafInner: 112, wordCap: 300, subjectWordCap: 320, ribbon: 8, subjectGap: 54, leafLevelGap: 42, iconGap: 10, headingGap: 8 });

export function layoutRibbonTree({ subject, subjectLabel, groups, nodes }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options), shadow = cardShadowReach(options);
  const { padding, textScale } = treatment;
  const badge = BADGE_SIZES[treatment.icon].badgeSize;
  const subjectHeading = wrapEyebrow(subjectLabel, { maxWidth: TREE.subjectInner * textScale, measureText });
  const subjectBlock = wrapTitleBlock(subject, { maxWidth: TREE.subjectInner * textScale, wordCap: TREE.subjectWordCap * textScale, measureText, style: { title: style.title, description: TYPE_SCALE.small, gap: 4 } });
  const subjectWidth = evenCeil(Math.max(TREE.subjectInner * textScale, subjectBlock.width, subjectHeading.width) + badge + TREE.iconGap + padding * 2) + shadow;
  const subjectHeight = evenCeil(subjectHeading.height + TREE.headingGap + Math.max(badge, subjectBlock.height) + padding * 2) + shadow;
  const blockOptions = inner => ({ maxWidth: inner * textScale, wordCap: TREE.wordCap * textScale, measureText, style: { title: TYPE_SCALE.bodyStrong, description: TYPE_SCALE.small, gap: 4 } });
  const groupBlocks = groups.map(group => wrapTitleBlock({ title: group.name, description: group.description }, blockOptions(TREE.groupInner)));
  const leafBlocks = nodes.map(node => wrapTitleBlock(node, blockOptions(TREE.leafInner)));
  const groupWidth = evenCeil(Math.max(TREE.groupInner * textScale, ...groupBlocks.map(block => block.width)) + padding * 2) + shadow;
  const groupHeight = evenCeil(badge + TREE.headingGap + Math.max(...groupBlocks.map(block => block.height)) + padding * 2) + shadow;
  const leafWidth = evenCeil(Math.max(TREE.leafInner * textScale, ...leafBlocks.map(block => block.width)) + padding * 2) + shadow;
  const leafHeight = evenCeil(Math.max(...leafBlocks.map(block => block.height)) + padding * 2) + shadow;
  const tree = buildTree([
    { id: "subject", kind: "subject", width: subjectWidth, height: subjectHeight },
    ...groups.map((group, index) => ({ id: `group:${group.id}`, parent: "subject", kind: "group", source: group, groupIndex: index, block: groupBlocks[index], width: groupWidth, height: groupHeight })),
    ...nodes.map((node, index) => ({ id: `leaf:${node.id}`, parent: `group:${node.group}`, kind: "leaf", source: node, groupIndex: groups.findIndex(group => group.id === node.group), block: leafBlocks[index], width: leafWidth, height: leafHeight })),
  ]);
  const entries = flattenTree(tree);
  const breadth = spreadTree(tree, { breadthOf: entry => entry.node.width, gap: treatment.gap, groupGap: treatment.gap * 2 });
  const groupTop = subjectHeight + TREE.subjectGap;
  const leafTop = groupTop + groupHeight + TREE.leafLevelGap;
  const tops = [0, groupTop, leafTop];
  entries.forEach(entry => {
    entry.top = tops[entry.depth];
    entry.bottom = entry.top + entry.node.height - shadow;
    entry.left = entry.center - entry.node.width / 2;
    entry.center = entry.left + (entry.node.width - shadow) / 2;
  });
  const links = [
    ...topDownLinks(entries.filter(entry => entry.depth === 0), { clearance: 0, rowGap: TREE.subjectGap }),
    ...topDownLinks(entries.filter(entry => entry.depth === 1), { clearance: 0, rowGap: TREE.leafLevelGap }),
  ];
  return { width: evenCeil(breadth), height: leafTop + leafHeight, entries, links, subject, subjectHeading, subjectBlock, badge, treatment, shadow };
}

function ribbonPoints(link) {
  const half = TREE.ribbon / 2;
  return link.x1 === link.x2
    ? [[link.x1 - half, link.y1], [link.x1 + half, link.y1], [link.x2 + half, link.y2], [link.x2 - half, link.y2]]
    : [[link.x1 - half, link.y1 - half], [link.x2 + half, link.y2 - half], [link.x2 + half, link.y2 + half], [link.x1 - half, link.y1 + half]];
}

export function RibbonTreeBody({ layout, groups, options }) {
  const theme = useTheme(), accent = options.accent || theme.colors.accent;
  const colors = itemColors(groups.length, { ...options, accent, palette: options.palette || theme.colors.palette });
  const { treatment, badge } = layout, { padding } = treatment;
  const ribbon = styleGeometry({ ...options, cardFill: "neutral", borderWeight: "none", shadow: "none" });
  const icon = { size: treatment.icon, shape: treatment.iconShape, radius: treatment.iconRadius, shell: treatment.shell };
  return <g>
    {layout.links.map((link, index) => <StyleShape key={index} points={ribbonPoints(link)} treatment={ribbon} />)}
    {layout.entries.map(entry => {
      const { node } = entry;
      if (node.kind === "subject") {
        const contentTop = entry.top + padding + layout.subjectHeading.height + TREE.headingGap;
        return <StyleCard key={node.id} x={entry.left} y={entry.top} width={node.width} height={node.height} color={accent} treatment={treatment}>
          <TextLines textLines={layout.subjectHeading} x={entry.left + padding} y={entry.top + padding} />
          <Badge icon={layout.subject.icon} {...icon} x={entry.left + padding} y={contentTop + (Math.max(badge, layout.subjectBlock.height) - badge) / 2} color={accent} />
          <TitleBlock titleBlock={layout.subjectBlock} x={entry.left + padding + badge + TREE.iconGap} y={contentTop} />
        </StyleCard>;
      }
      const color = colors[node.groupIndex];
      const { center } = entry;
      if (node.kind === "group") return <g key={node.id} data-group={node.source.id}>
        <StyleCard x={entry.left} y={entry.top} width={node.width} height={node.height} color={color} treatment={treatment}>
          <Badge icon={node.source.icon} {...icon} x={center - badge / 2} y={entry.top + padding} color={color} />
          <TitleBlock titleBlock={node.block} x={center} y={entry.top + padding + badge + TREE.headingGap} anchor="middle" />
        </StyleCard>
      </g>;
      return <g key={node.id} data-leaf={node.source.id} data-parent-group={node.source.group}>
        <StyleCard x={entry.left} y={entry.top} width={node.width} height={node.height} color={color} treatment={treatment}>
          <TitleBlock titleBlock={node.block} x={treatment.centered ? center : entry.left + padding} y={entry.top + padding} anchor={treatment.centered ? "middle" : "start"} />
        </StyleCard>
      </g>;
    })}
  </g>;
}
