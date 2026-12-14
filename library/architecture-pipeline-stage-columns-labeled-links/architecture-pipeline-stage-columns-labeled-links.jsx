import React from "react";
import {
  BADGE_SIZES, Badge, Connector, Pill, StyleCard, Surface, TextLines, TitleBlock, evenCeil,
  itemColors, measureBadgeLabel, measurePill, spreadPorts, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock, cardShadowReach,
} from "svgdiagram-ai/kit";

export const MAX_LINKS_PER_SIDE = 3;
// Tiles share measured dimensions; port pitch reserves one separate label run per outgoing flow.
const TILE = Object.freeze({ minTextWidth: 112, maxTextWidth: 152, wordCap: 420 });
const HEADER = Object.freeze({ size: "md", wordCap: 360 });
const LINK = Object.freeze({ clearance: 8, labelGap: 8, curveWidth: 80, portPitch: 34 });

export function layoutPipeline({ stages, nodes, edges }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options);
  const shadow = cardShadowReach(options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize, headerSize = BADGE_SIZES[HEADER.size].badgeSize;
  const blocks = new Map(nodes.map(node => [node.id, wrapTitleBlock({ title: node.label, description: node.description }, { maxWidth: TILE.maxTextWidth, wordCap: TILE.wordCap * treatment.textScale, measureText, style })]));
  const textWidth = evenCeil(Math.max(TILE.minTextWidth, ...[...blocks.values()].map(block => block.width)));
  const textHeight = Math.max(...[...blocks.values()].map(block => block.height));
  const contentWidth = treatment.centered ? Math.max(textWidth, iconSize) : iconSize + treatment.gap + textWidth;
  const contentHeight = treatment.centered ? iconSize + treatment.gap + textHeight : Math.max(iconSize, textHeight);
  const tileWidth = evenCeil(contentWidth + treatment.padding * 2 + shadow);
  const links = edges.map(edge => ({ edge, pill: edge.label ? measurePill(edge.label, { measureText }) : null }));
  const portPitch = Math.max(LINK.portPitch, ...links.map(link => (link.pill?.height ?? 0) + LINK.labelGap));
  const most = Math.max(1, ...nodes.flatMap(node => ["from", "to"].map(side => links.filter(link => link.edge[side] === node.id).length)));
  const tileHeight = evenCeil(Math.max(contentHeight + treatment.padding * 2, (most - 1) * portPitch + treatment.padding * 2) + shadow);
  const headers = stages.map(stage => wrapLines(stage.name, { style: style.title, maxWidth: tileWidth - headerSize - treatment.gap, wordCap: HEADER.wordCap * treatment.textScale, measureText }));
  const numbers = stages.map((_, index) => measureBadgeLabel(String(index + 1), { size: HEADER.size, measureText }));
  const columnWidth = evenCeil(Math.max(tileWidth, ...headers.map(header => header.width + headerSize + treatment.gap)) + treatment.padding * 2);
  const headerHeight = Math.max(headerSize, ...headers.map(header => header.height));
  const stackTop = treatment.padding + headerHeight + treatment.gap * 2;
  const members = stages.map(stage => nodes.filter(node => node.stage === stage.name));
  const stackGap = treatment.gap * 2, rowHeight = count => count * tileHeight + (count - 1) * stackGap;
  const stackHeight = Math.max(...members.map(list => rowHeight(list.length)));
  const y = new Map(), column = new Map();
  members.forEach((list, index) => list.forEach((node, row) => { column.set(node.id, index); y.set(node.id, stackTop + (stackHeight - rowHeight(list.length)) / 2 + row * (tileHeight + stackGap) + tileHeight / 2); }));
  for (const node of nodes) for (const [side, other] of [["from", "to"], ["to", "from"]]) {
    const own = links.filter(link => link.edge[side] === node.id).sort((a, b) => y.get(a.edge[other]) - y.get(b.edge[other]));
    spreadPorts(own.length, (own.length - 1) * portPitch, 1).forEach((offset, index) => { own[index][side === "from" ? "y1" : "y2"] = y.get(node.id) - shadow / 2 + offset; });
  }
  const gaps = stages.slice(1).map((_, index) => {
    const own = links.filter(link => column.get(link.edge.from) === index);
    const labelWidth = Math.max(0, ...own.map(link => link.pill?.width ?? 0));
    return { labelWidth, width: labelWidth + LINK.labelGap * 2 + LINK.curveWidth + LINK.clearance * 2 };
  });
  const lefts = []; let cursor = 0;
  stages.forEach((_, index) => { if (index) cursor += gaps[index - 1].width; lefts.push(cursor); cursor += columnWidth; });
  const x = new Map(nodes.map(node => [node.id, lefts[column.get(node.id)] + columnWidth / 2]));
  for (const link of links) {
    const gap = gaps[column.get(link.edge.from)];
    link.x1 = x.get(link.edge.from) + tileWidth / 2 + LINK.clearance;
    link.x2 = x.get(link.edge.to) - tileWidth / 2 - LINK.clearance;
    link.curveX = link.x1 + gap.labelWidth + LINK.labelGap * 2;
    link.pillX = link.x1 + LINK.labelGap;
  }
  return { width: cursor, height: stackTop + stackHeight + treatment.padding, treatment, shadow, iconSize, headerSize, tileWidth, tileHeight, columnWidth, headerHeight, headers, numbers, blocks, lefts, x, y, column, links };
}

function Tile({ node, layout, color }) {
  const { tileWidth, tileHeight, treatment, shadow, iconSize } = layout;
  const left = layout.x.get(node.id) - tileWidth / 2, top = layout.y.get(node.id) - tileHeight / 2;
  const cx = layout.x.get(node.id) - shadow / 2, cy = layout.y.get(node.id) - shadow / 2, block = layout.blocks.get(node.id);
  const blockTop = cy - (iconSize + treatment.gap + block.height) / 2;
  return <StyleCard x={left} y={top} width={tileWidth} height={tileHeight} color={color} treatment={treatment}>
    <Badge icon={node.icon} size={treatment.icon} x={treatment.centered ? cx - iconSize / 2 : left + treatment.padding} y={treatment.centered ? blockTop : cy - iconSize / 2} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
    <TitleBlock titleBlock={block} x={treatment.centered ? cx : left + treatment.padding + iconSize + treatment.gap} y={treatment.centered ? blockTop + iconSize + treatment.gap : cy - block.height / 2} anchor={treatment.centered ? "middle" : "start"} />
  </StyleCard>;
}

export function PipelineBody({ stages, nodes, layout, options }) {
  const theme = useTheme(), colors = itemColors(stages.length, { ...options, palette: options.palette || theme.colors.palette });
  const { treatment, headerSize, headerHeight } = layout;
  return <g>
    {stages.map((stage, index) => <g key={stage.name}>
      <Surface x={layout.lefts[index]} y={0} width={layout.columnWidth} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
      <Badge label={layout.numbers[index]} size={HEADER.size} x={layout.lefts[index] + treatment.padding} y={treatment.padding + (headerHeight - headerSize) / 2} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={colors[index]} />
      <TextLines textLines={layout.headers[index]} x={layout.lefts[index] + treatment.padding + headerSize + treatment.gap} y={treatment.padding + (headerHeight - layout.headers[index].height) / 2} />
    </g>)}
    {layout.links.map((link, index) => <g key={index}>
      {link.pill ? <>
        <Connector x1={link.x1} y1={link.y1} x2={link.pillX - 4} y2={link.y1} lineWidth={treatment.lineWidth} dash={treatment.dash} />
        <Connector x1={link.pillX + link.pill.width + 4} y1={link.y1} x2={link.curveX} y2={link.y1} lineWidth={treatment.lineWidth} dash={treatment.dash} />
      </> : <Connector x1={link.x1} y1={link.y1} x2={link.curveX} y2={link.y1} lineWidth={treatment.lineWidth} dash={treatment.dash} />}
      <Connector route="curve" x1={link.curveX} y1={link.y1} x2={link.x2} y2={link.y2} lineWidth={treatment.lineWidth} dash={treatment.dash} head />
      {link.pill ? <Pill pill={link.pill} x={link.pillX} y={link.y1 - link.pill.height / 2} color={theme.colors.muted} /> : null}
    </g>)}
    {nodes.map(node => <Tile key={node.id} node={node} layout={layout} color={colors[layout.column.get(node.id)]} />)}
  </g>;
}
