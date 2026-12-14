import React from "react";
import {
  BADGE_SIZES, Connector, StylePersonCard, Surface, buildTree,
  evenCeil, itemColors, measureAvatar, personAvatar, personText, styleGeometry, styleText,
  useTheme, wrapTitleBlock, cardShadowReach,
} from "svgdiagram-ai/kit";

const TEXT = Object.freeze({ minWidth: 124, maxWidth: 184, wordCap: 460 });
const LINKS = Object.freeze({ clearance: 8, levelGap: 64, reportReach: 24 });

export function layoutOrgChart(nodes, measureText, options) {
  const tree = buildTree(nodes), treatment = styleGeometry(options), style = styleText(options);
  const shadow = cardShadowReach(options);
  const avatarSize = BADGE_SIZES[treatment.icon].badgeSize;
  const measured = new Map(nodes.map(person => [person.id, {
    person,
    avatar: measureAvatar(personAvatar(person), { size: treatment.icon, measureText }),
    block: wrapTitleBlock(personText(person), { maxWidth: TEXT.maxWidth * treatment.textScale, wordCap: TEXT.wordCap * treatment.textScale, measureText, style }),
  }]));
  const textWidth = evenCeil(Math.max(TEXT.minWidth, ...[...measured.values()].map(row => row.block.width)));
  const textHeight = Math.max(...[...measured.values()].map(row => row.block.height));
  const contentWidth = treatment.centered ? Math.max(avatarSize, textWidth) : avatarSize + treatment.gap + textWidth;
  const contentHeight = treatment.centered ? avatarSize + treatment.gap + textHeight : Math.max(avatarSize, textHeight);
  const reportWidth = evenCeil(contentWidth + treatment.padding * 2 + shadow);
  const cardHeight = evenCeil(contentHeight + treatment.padding * 2 + shadow);
  const railInset = treatment.padding;
  const reportIndent = railInset + LINKS.reportReach;
  const headWidth = reportWidth + reportIndent;
  const columnGap = treatment.gap * 2;
  const width = tree.children.length * headWidth + (tree.children.length - 1) * columnGap + treatment.padding * 2;
  const managerTop = treatment.padding + cardHeight + LINKS.levelGap + treatment.gap;
  const reportsTop = managerTop + cardHeight + treatment.gap + LINKS.clearance;
  const managers = tree.children.map((entry, index) => {
    const left = treatment.padding + index * (headWidth + columnGap);
    return { ...measured.get(entry.node.id), left, top: managerTop, reports: entry.children.map((report, reportIndex) => ({
      ...measured.get(report.node.id), left: left + reportIndent, top: reportsTop + reportIndex * (cardHeight + treatment.gap),
    })) };
  });
  const height = Math.max(managerTop + cardHeight, ...managers.flatMap(manager => manager.reports.map(report => report.top + cardHeight))) + treatment.padding;
  return {
    width, height, treatment, shadow, avatarSize, reportWidth, headWidth, cardHeight, railInset, managers,
    leader: { ...measured.get(tree.node.id), left: (width - headWidth) / 2, top: treatment.padding },
    busY: treatment.padding + cardHeight + (managerTop - treatment.padding - cardHeight) / 2,
  };
}

export function OrgChartBody({ layout, options }) {
  const theme = useTheme();
  const { width, height, treatment, leader, managers, headWidth, reportWidth, cardHeight, railInset, busY } = layout;
  const colors = itemColors(managers.length, { ...options, palette: options.palette || theme.colors.palette });
  const line = { lineWidth: treatment.lineWidth, dash: treatment.dash };
  const first = managers[0].left + headWidth / 2, last = managers.at(-1).left + headWidth / 2;
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <Connector x1={width / 2} y1={leader.top + cardHeight + LINKS.clearance} x2={width / 2} y2={busY} {...line} />
    <Connector x1={first} y1={busY} x2={last} y2={busY} {...line} />
    {managers.map(manager => <Connector key={manager.person.id} x1={manager.left + headWidth / 2} y1={busY} x2={manager.left + headWidth / 2} y2={manager.top - LINKS.clearance} {...line} />)}
    <StylePersonCard avatar={leader.avatar} titleBlock={leader.block} x={leader.left} y={leader.top} width={headWidth} height={cardHeight} color={options.accent || theme.colors.accent} treatment={treatment} avatarShape={options.avatarShape} />
    {managers.map((manager, index) => <g key={manager.person.id}>
      {manager.reports.length ? <Connector x1={manager.left + railInset} y1={manager.top + cardHeight + LINKS.clearance} x2={manager.left + railInset} y2={manager.reports.at(-1).top + cardHeight / 2} {...line} /> : null}
      {manager.reports.map(report => <g key={report.person.id}>
        <Connector x1={manager.left + railInset} y1={report.top + cardHeight / 2} x2={report.left - LINKS.clearance} y2={report.top + cardHeight / 2} {...line} />
        <StylePersonCard avatar={report.avatar} titleBlock={report.block} x={report.left} y={report.top} width={reportWidth} height={cardHeight} color={colors[index]} treatment={treatment} avatarShape={options.avatarShape} />
      </g>)}
      <StylePersonCard avatar={manager.avatar} titleBlock={manager.block} x={manager.left} y={manager.top} width={headWidth} height={cardHeight} color={colors[index]} treatment={treatment} avatarShape={options.avatarShape} />
    </g>)}
  </g>;
}
