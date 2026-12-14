import React from "react";
import {
  Connector, Marker, StyleCard, TitleBlock, buildTree, cardShadowReach, evenCeil, flattenTree,
  itemColors, markerExtent, styleGeometry, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const OUTLINE = Object.freeze({ minWidth: 260, maxWidth: 540, wordCap: 640, indent: 28 });

export function layoutTreeOutline(nodes, measureText, options) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const shadow = cardShadowReach(options);
  const { padding, gap, textScale } = treatment;
  const indentStep = evenCeil(OUTLINE.indent * textScale);

  const tree = buildTree(nodes);
  const entries = flattenTree(tree);

  tree.children.forEach((child, index) => {
    flattenTree(child).forEach((entry) => {
      entry.branch = index;
    });
  });

  for (const entry of entries) {
    const indentX = entry.depth * indentStep;
    const maxTextWidth = Math.max(120, OUTLINE.maxWidth * textScale - indentX);
    const wordCap = Math.max(160, OUTLINE.wordCap * textScale - indentX);
    entry.block = wrapTitleBlock(
      { title: entry.node.label, description: entry.node.description },
      { maxWidth: maxTextWidth, wordCap, measureText, style }
    );
  }

  const rowGap = Math.max(6, Math.round(gap * 0.4));
  const rowPaddingY = Math.max(4, Math.round(gap * 0.35));

  let cursorY = padding;
  for (const entry of entries) {
    entry.indentX = padding + entry.depth * indentStep;
    entry.markerSize = entry.depth === 0 ? "md" : "sm";
    entry.markerKind = entry.depth < 2 ? "solid" : entry.depth === 2 ? "ring" : "hollow";
    entry.markerRadius = markerExtent(entry.markerSize, entry.markerKind);
    entry.markerX = entry.indentX + entry.markerRadius;
    entry.textX = entry.markerX + entry.markerRadius + Math.max(8, Math.round(gap * 0.6));
    entry.height = entry.block.height + rowPaddingY * 2;
    entry.top = cursorY;
    entry.center = entry.top + entry.height / 2;
    entry.textY = entry.top + rowPaddingY;
    entry.right = entry.textX + entry.block.width;
    cursorY += entry.height + rowGap;
  }

  const trunks = [];
  const branches = [];
  for (const entry of entries) {
    if (entry.children.length > 0) {
      const lastChild = entry.children.at(-1);
      const trunkX = entry.markerX;
      const trunkYStart = entry.center + entry.markerRadius + 2;
      const trunkYEnd = lastChild.center;
      trunks.push({
        parentId: entry.node.id,
        x: trunkX,
        y1: trunkYStart,
        y2: trunkYEnd,
      });

      for (const child of entry.children) {
        const branchXEnd = child.markerX - child.markerRadius - 2;
        branches.push({
          parentId: entry.node.id,
          childId: child.node.id,
          x1: trunkX,
          y1: child.center,
          x2: branchXEnd,
          y2: child.center,
        });
      }
    }
  }

  const maxContentRight = Math.max(...entries.map((e) => e.right));
  const width = evenCeil(Math.max(OUTLINE.minWidth, maxContentRight + padding + shadow));
  const height = evenCeil(cursorY + padding + shadow - rowGap);

  return { width, height, entries, trunks, branches, shadow, treatment };
}

export function TreeOutlineBody({ layout, options }) {
  const theme = useTheme();
  const { entries, trunks, branches, treatment } = layout;
  const rootColor = options.accent || theme.colors.accent;
  const rootChildrenCount = entries[0].children.length;
  const colors = itemColors(rootChildrenCount, {
    ...options,
    palette: options.palette || theme.colors.palette,
  });

  return (
    <g>
      <StyleCard
        x={0}
        y={0}
        width={layout.width}
        height={layout.height}
        color={rootColor}
        treatment={treatment}
      >
        {trunks.map((trunk) => (
          <Connector
            key={`trunk-${trunk.parentId}`}
            x1={trunk.x}
            y1={trunk.y1}
            x2={trunk.x}
            y2={trunk.y2}
            lineWidth={treatment.lineWidth}
            dash={treatment.dash}
          />
        ))}
        {branches.map((branch) => (
          <Connector
            key={`branch-${branch.parentId}-${branch.childId}`}
            x1={branch.x1}
            y1={branch.y1}
            x2={branch.x2}
            y2={branch.y2}
            lineWidth={treatment.lineWidth}
            dash={treatment.dash}
          />
        ))}
        {entries.map((entry) => {
          const color = entry.depth === 0 ? rootColor : colors[entry.branch];
          return (
            <g key={entry.node.id}>
              <Marker
                x={entry.markerX}
                y={entry.center}
                size={entry.markerSize}
                kind={entry.markerKind}
                color={color}
              />
              <TitleBlock
                titleBlock={entry.block}
                x={entry.textX}
                y={entry.textY}
                anchor="start"
              />
            </g>
          );
        })}
      </StyleCard>
    </g>
  );
}
