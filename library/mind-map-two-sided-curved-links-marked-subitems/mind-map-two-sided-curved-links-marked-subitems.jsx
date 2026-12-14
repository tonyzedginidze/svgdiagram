import React from "react";
import {
  BADGE_SIZES, Badge, Connector, Marker, StyleCard, Surface, TextLines, evenCeil, itemColors,
  markerExtent, stackOffsets, styleGeometry, styleText, useTheme, wrapLines, cardShadowReach,
} from "svgdiagram-ai/kit";

const TEXT = Object.freeze({ topic: 176, branch: 152, item: 196, wordCap: 460 });
const LINK = Object.freeze({ topicGap: 60, itemGap: 44, clearance: 6 });

export function layoutTwoSidedMindMap({ topic, branches }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options);
  const shadow = cardShadowReach(options), badgeSize = BADGE_SIZES[treatment.icon].badgeSize;
  const markerRadius = markerExtent(options.markerSize, options.markerKind);
  const wrap = (text, maxWidth, textStyle) => wrapLines(text, { style: textStyle, maxWidth, wordCap: TEXT.wordCap * treatment.textScale, measureText });
  const topicBlock = wrap(topic, TEXT.topic, style.title);
  const topicWidth = evenCeil(Math.max(120, topicBlock.width) + treatment.padding * 2 + shadow);
  const topicHeight = evenCeil(topicBlock.height + treatment.padding * 2 + shadow);
  const measured = branches.map((branch, index) => {
    const label = wrap(branch.label, TEXT.branch, style.title);
    const items = branch.points.map(text => ({ block: wrap(text, TEXT.item, style.description) }));
    items.forEach(item => { item.height = Math.max(item.block.height, markerRadius * 2); });
    const itemOffsets = stackOffsets(items.map(item => item.height), treatment.gap / 2);
    const itemsHeight = items.length ? itemOffsets.at(-1) + items.at(-1).height : 0;
    const cardHeight = evenCeil((treatment.centered ? badgeSize + treatment.gap + label.height : Math.max(badgeSize, label.height)) + treatment.padding * 2 + shadow);
    const cardWidth = evenCeil((treatment.centered ? Math.max(badgeSize, label.width) : badgeSize + treatment.gap + label.width) + treatment.padding * 2 + shadow);
    return { index, label, items, itemOffsets, itemsHeight, cardHeight, cardWidth, height: Math.max(cardHeight, itemsHeight) };
  });
  const split = Math.ceil(branches.length / 2);
  const groups = [measured.slice(0, split), measured.slice(split)];
  const sides = groups.map((group, index) => {
    const cardWidth = Math.max(...group.map(branch => branch.cardWidth));
    const itemWidth = Math.max(0, ...group.flatMap(branch => branch.items.map(item => item.block.width)));
    const reach = cardWidth + (itemWidth ? LINK.itemGap + markerRadius * 2 + treatment.gap / 2 + itemWidth : 0);
    const offsets = stackOffsets(group.map(branch => branch.height), treatment.gap);
    const height = offsets.at(-1) + group.at(-1).height;
    return { group, cardWidth, itemWidth, reach, height, offsets, side: index ? -1 : 1 };
  });
  const height = evenCeil(Math.max(topicHeight, ...sides.map(side => side.height)) + treatment.padding * 2);
  const center = height / 2;
  const topicBox = { left: treatment.padding + sides[1].reach + LINK.topicGap, top: center - topicHeight / 2, width: topicWidth, height: topicHeight, block: topicBlock };
  const placed = sides.flatMap(side => side.group.map((branch, index) => {
    const cy = center - side.height / 2 + side.offsets[index] + branch.height / 2;
    const left = side.side > 0 ? topicBox.left + topicWidth + LINK.topicGap : topicBox.left - LINK.topicGap - side.cardWidth;
    const markerX = side.side > 0 ? left + side.cardWidth + LINK.itemGap + markerRadius : left - LINK.itemGap - markerRadius;
    return { ...branch, side: side.side, left, top: cy - branch.cardHeight / 2, width: side.cardWidth, center: cy - shadow / 2, itemWidth: side.itemWidth, markerX,
      items: branch.items.map((item, at) => {
        const top = cy - branch.itemsHeight / 2 + branch.itemOffsets[at];
        return { ...item, top: top + (item.height - item.block.height) / 2, center: top + item.height / 2 };
      }),
    };
  }));
  return { width: topicBox.left + topicWidth + LINK.topicGap + sides[0].reach + treatment.padding, height, topic: topicBox, branches: placed, treatment, shadow, badgeSize, markerRadius };
}

function Branch({ branch, placed, layout, color, options }) {
  const { treatment, shadow, badgeSize, markerRadius } = layout;
  const cy = placed.top + (placed.cardHeight - shadow) / 2;
  const textX = placed.markerX + placed.side * (markerRadius + treatment.gap / 2);
  const cardCenter = placed.left + (placed.width - shadow) / 2;
  return <g>
    {placed.items.map((item, index) => <g key={index}>
      <Connector x1={placed.side > 0 ? placed.left + placed.width + LINK.clearance : placed.left - LINK.clearance} y1={placed.center} x2={placed.markerX - placed.side * markerRadius} y2={item.center} route="curve" orientation="horizontal" lineWidth={treatment.lineWidth} dash={treatment.dash} />
      <Marker x={placed.markerX} y={item.center} size={options.markerSize} kind={options.markerKind} color={color} />
      <TextLines textLines={item.block} x={treatment.centered ? textX + placed.side * placed.itemWidth / 2 : textX} y={item.top} anchor={treatment.centered ? "middle" : placed.side > 0 ? "start" : "end"} />
    </g>)}
    <StyleCard x={placed.left} y={placed.top} width={placed.width} height={placed.cardHeight} color={color} treatment={treatment}>
      <Badge icon={branch.icon} size={treatment.icon} x={treatment.centered ? cardCenter - badgeSize / 2 : placed.left + treatment.padding} y={treatment.centered ? placed.top + treatment.padding : cy - badgeSize / 2} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
      <TextLines textLines={placed.label} x={treatment.centered ? cardCenter : placed.left + treatment.padding + badgeSize + treatment.gap} y={treatment.centered ? placed.top + treatment.padding + badgeSize + treatment.gap : cy - placed.label.height / 2} anchor={treatment.centered ? "middle" : "start"} />
    </StyleCard>
  </g>;
}

export function TwoSidedMindMapBody({ branches, layout, options }) {
  const theme = useTheme(), colors = itemColors(branches.length, { ...options, palette: options.palette || theme.colors.palette });
  const { topic, treatment, shadow } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.branches.map(placed => <Connector key={placed.index} x1={placed.side > 0 ? topic.left + topic.width + LINK.clearance : topic.left - LINK.clearance} y1={topic.top + (topic.height - shadow) / 2} x2={placed.side > 0 ? placed.left - LINK.clearance : placed.left + placed.width + LINK.clearance} y2={placed.center} route="curve" orientation="horizontal" lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    <StyleCard x={topic.left} y={topic.top} width={topic.width} height={topic.height} color={options.accent || theme.colors.accent} treatment={treatment}>
      <TextLines textLines={topic.block} x={treatment.centered ? topic.left + (topic.width - shadow) / 2 : topic.left + treatment.padding} y={topic.top + treatment.padding} anchor={treatment.centered ? "middle" : "start"} />
    </StyleCard>
    {layout.branches.map(placed => <Branch key={placed.index} branch={branches[placed.index]} placed={placed} layout={layout} options={options} color={colors[placed.index]} />)}
  </g>;
}
