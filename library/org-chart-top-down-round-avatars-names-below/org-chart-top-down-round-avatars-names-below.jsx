import React from "react";
import {
  Avatar, BADGE_SIZES, Connector, TitleBlock, buildTree, evenCeil, flattenTree, itemColors,
  measureAvatar, personAvatar, personText, spreadTree, stackOffsets, styleGeometry, styleText, topDownLinks, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const LEVEL_SIZES = Object.freeze({ md: ["md", "sm", "sm"], lg: ["lg", "md", "sm"], xl: ["xl", "lg", "md"] });
const CAPTION = Object.freeze({ maxWidth: 132, wordCap: 440 });
const LINK_CLEARANCE = 8;

export function layoutAvatarTree(nodes, measureText, options) {
  const treatment = styleGeometry(options), textStyle = styleText(options);
  const tree = buildTree(nodes), entries = flattenTree(tree);
  const sizes = LEVEL_SIZES[options.iconSize];
  const captionGap = treatment.gap / 2;
  for (const entry of entries) {
    entry.avatar = measureAvatar(personAvatar(entry.node), { size: sizes[entry.depth], measureText });
    entry.size = BADGE_SIZES[entry.avatar.size].badgeSize;
    entry.block = wrapTitleBlock(personText(entry.node), { maxWidth: CAPTION.maxWidth, wordCap: CAPTION.wordCap * treatment.textScale, measureText, style: textStyle });
    entry.width = evenCeil(Math.max(entry.size, entry.block.width));
    entry.height = entry.size + captionGap + entry.block.height;
  }
  tree.children.forEach((child, branch) => flattenTree(child).forEach(entry => { entry.branch = branch; }));
  const width = evenCeil(spreadTree(tree, { breadthOf: entry => entry.width, gap: treatment.gap, groupGap: treatment.gap * 2 }));
  const levelCount = Math.max(...entries.map(entry => entry.depth)) + 1;
  const levelHeights = Array.from({ length: levelCount }, (_, depth) => evenCeil(Math.max(...entries.filter(entry => entry.depth === depth).map(entry => entry.height))));
  const levelGap = Math.max(40, treatment.gap * 3);
  const levelTops = stackOffsets(levelHeights, levelGap);
  for (const entry of entries) {
    entry.top = levelTops[entry.depth];
    entry.captionTop = entry.top + entry.size + captionGap;
    entry.bottom = entry.top + entry.height;
  }
  const links = topDownLinks(entries, { clearance: LINK_CLEARANCE, rowGap: levelGap });
  return { width, height: levelTops.at(-1) + levelHeights.at(-1), entries, links, treatment };
}

export function AvatarTreeBody({ layout, options }) {
  const theme = useTheme();
  const colors = itemColors(layout.entries[0].children.length, { ...options, palette: options.palette || theme.colors.palette });
  const { treatment } = layout;
  return <g>
    {layout.links.map(({ parent, kind, ...line }, at) => <Connector key={`${parent}-${kind}-${at}`} {...line} lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    {layout.entries.map(entry => <g key={entry.node.id}>
      <Avatar avatar={entry.avatar} x={entry.center - entry.size / 2} y={entry.top} color={colors[entry.depth ? entry.branch : 0]} shape="circle" shell={treatment.shell} />
      <TitleBlock titleBlock={entry.block} x={entry.center} y={entry.captionTop} anchor="middle" />
    </g>)}
  </g>;
}
