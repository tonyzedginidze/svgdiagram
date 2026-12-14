import React from "react";
import {
  Avatar, BADGE_SIZES, Connector, StyleCard, Surface, TitleBlock, buildTree, evenCeil, flattenTree,
  itemColors, measureAvatar, personAvatar, personText, spreadTree, stackOffsets, styleGeometry, styleText,
  useTheme, wrapTitleBlock, cardShadowReach,
} from "svgdiagram-ai/kit";

// Each level shares its widest measured row; all people retain a horizontal avatar/text arrangement.
const ROW = Object.freeze({ minTextWidth: 112, maxTextWidth: 184, wordCap: 440 });
const LINK = Object.freeze({ columnGap: 56, clearance: 8 });

export function layoutOrgChart(nodes, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options);
  const shadow = cardShadowReach(options), avatarSize = BADGE_SIZES[treatment.icon].badgeSize;
  const tree = buildTree(nodes), entries = flattenTree(tree);
  for (const entry of entries) {
    entry.block = wrapTitleBlock(personText(entry.node), { maxWidth: ROW.maxTextWidth, wordCap: ROW.wordCap * treatment.textScale, measureText, style });
    entry.avatar = measureAvatar(personAvatar(entry.node), { size: treatment.icon, measureText });
  }
  tree.children.forEach((child, index) => flattenTree(child).forEach(entry => { entry.branch = index; }));
  const rowHeight = evenCeil(Math.max(avatarSize, ...entries.map(entry => entry.block.height)) + treatment.padding * 2 + shadow);
  const levels = Math.max(...entries.map(entry => entry.depth)) + 1;
  const columnWidths = Array.from({ length: levels }, (_, depth) => evenCeil(Math.max(ROW.minTextWidth, ...entries.filter(entry => entry.depth === depth).map(entry => entry.block.width)) + treatment.padding * 2 + avatarSize + treatment.gap + shadow));
  const columnLefts = stackOffsets(columnWidths, LINK.columnGap + treatment.gap);
  const breadth = spreadTree(tree, { breadthOf: () => rowHeight, gap: treatment.gap, groupGap: treatment.gap * 2 });
  for (const entry of entries) {
    entry.left = treatment.padding + columnLefts[entry.depth];
    entry.width = columnWidths[entry.depth];
    entry.center += treatment.padding;
    entry.top = entry.center - rowHeight / 2;
  }
  const links = entries.filter(entry => entry.children.length).map(entry => {
    const x1 = entry.left + entry.width + LINK.clearance, x2 = entry.children[0].left - LINK.clearance;
    return { x1, x2, trunk: (x1 + x2) / 2, y: entry.center - shadow / 2, children: entry.children.map(child => child.center - shadow / 2) };
  });
  return { width: columnLefts.at(-1) + columnWidths.at(-1) + treatment.padding * 2, height: breadth + treatment.padding * 2, rowHeight, treatment, shadow, avatarSize, tree, entries, links };
}

function PersonRow({ entry, layout, color, options }) {
  const { rowHeight, treatment, avatarSize, shadow } = layout;
  const textLeft = entry.left + treatment.padding + avatarSize + treatment.gap;
  const textWidth = entry.width - treatment.padding * 2 - avatarSize - treatment.gap - shadow;
  const cy = entry.center - shadow / 2;
  return <StyleCard x={entry.left} y={entry.top} width={entry.width} height={rowHeight} color={color} treatment={treatment}>
    <Avatar avatar={entry.avatar} x={entry.left + treatment.padding} y={cy - avatarSize / 2} color={color} shape={options.avatarShape} shell={treatment.shell} />
    <TitleBlock titleBlock={entry.block} x={textLeft + (treatment.centered ? textWidth / 2 : 0)} y={cy - entry.block.height / 2} anchor={treatment.centered ? "middle" : "start"} />
  </StyleCard>;
}

export function OrgChartBody({ layout, options }) {
  const theme = useTheme(), colors = itemColors(layout.tree.children.length + 1, { ...options, palette: options.palette || theme.colors.palette });
  const { treatment } = layout;
  const line = { lineWidth: treatment.lineWidth, dash: treatment.dash };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.links.map((link, index) => <g key={index}>
      <Connector x1={link.x1} y1={link.y} x2={link.trunk} y2={link.y} {...line} />
      {link.children.length > 1 ? <Connector x1={link.trunk} y1={link.children[0]} x2={link.trunk} y2={link.children.at(-1)} {...line} /> : null}
      {link.children.map((y, at) => <Connector key={at} x1={link.trunk} y1={y} x2={link.x2} y2={y} {...line} />)}
    </g>)}
    {layout.entries.map(entry => <PersonRow key={entry.node.id} entry={entry} layout={layout} options={options} color={colors[entry.depth ? entry.branch + 1 : 0]} />)}
  </g>;
}
