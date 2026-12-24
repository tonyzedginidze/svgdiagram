import React from "react";
import { englishLabels, BADGE_SIZES, Badge, Connector, StyleShape, TextLines, TitleBlock, TYPE_SCALE, cardShadowReach, evenCeil, itemColors, measureBadgeLabel, styleGeometry, styleText, useTheme, wrapEyebrow, wrapTitleBlock } from "svgdiagram-ai/kit";

// Three tapered bands share one axis; each reason owns one column through the middle and base bands.
const BAND = Object.freeze({ textWidth: 166, claimWidth: 254, wordCap: 320, claimWordCap: 420, slope: 32, badge: "sm", badgeGap: 8, headerGap: 10, supportGap: 12 });

export function layoutClaimPyramid(subject, groups, nodes, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options), shadow = cardShadowReach(options);
  const { padding, gap, textScale } = treatment;
  const badgeSize = BADGE_SIZES[BAND.badge].badgeSize;
  const claim = wrapTitleBlock({ ...subject, eyebrow: localize("Claim") }, { maxWidth: BAND.claimWidth * textScale, wordCap: BAND.claimWordCap * textScale, measureText, style });
  const reasonHeading = wrapEyebrow(localize("Reasons"), { maxWidth: 300, measureText });
  const supportHeading = wrapEyebrow(localize("Support"), { maxWidth: 300, measureText });
  const reasonStyle = { title: style.title, description: TYPE_SCALE.small, gap: 4 };
  const supportStyle = { title: TYPE_SCALE.bodyStrong, description: TYPE_SCALE.small, gap: 4 };
  const textWidth = BAND.textWidth * textScale, wordCap = BAND.wordCap * textScale;
  const columns = groups.map((group, index) => {
    const reason = wrapTitleBlock(group, { maxWidth: textWidth, wordCap, style: reasonStyle, measureText });
    const supports = nodes.filter(node => node.group === group.id).map(node => ({ id: node.id, block: wrapTitleBlock(node, { maxWidth: textWidth, wordCap, style: supportStyle, measureText }) }));
    return { reason, supports, key: measureBadgeLabel(String.fromCharCode(65 + index), { size: BAND.badge, measureText }), supportHeight: supports.reduce((total, support) => total + Math.max(support.block.height, badgeSize), 0) + (supports.length - 1) * BAND.supportGap };
  });
  const columnWidth = evenCeil(Math.max(textWidth, ...columns.flatMap(column => [column.reason.width, ...column.supports.map(support => support.block.width)])) + badgeSize + BAND.badgeGap + padding * 2);
  const span = columns.length * columnWidth + (columns.length - 1) * gap;
  const apexTop = evenCeil(claim.width + padding * 2);
  const apexBottom = apexTop + BAND.slope * 2;
  const reasonTop = evenCeil(Math.max(span + padding * 2, apexBottom + gap * 2));
  const reasonBottom = reasonTop + BAND.slope * 2;
  const supportTop = reasonBottom + gap * 2;
  const supportBottom = supportTop + BAND.slope * 2;
  const cx = supportBottom / 2;
  const claimHeight = evenCeil(claim.height + padding * 2);
  const reasonY = claimHeight + gap + shadow;
  const reasonHeight = evenCeil(reasonHeading.height + BAND.headerGap + Math.max(...columns.map(column => Math.max(column.reason.height, badgeSize))) + padding * 2);
  const supportY = reasonY + reasonHeight + gap + shadow;
  const supportHeight = evenCeil(supportHeading.height + BAND.headerGap + Math.max(...columns.map(column => column.supportHeight)) + padding * 2);
  columns.forEach((column, index) => {
    column.x = cx - span / 2 + index * (columnWidth + gap);
    column.centerX = column.x + columnWidth / 2;
    let cursor = supportY + padding + supportHeading.height + BAND.headerGap;
    column.supports.forEach(support => { support.y = cursor; support.height = Math.max(support.block.height, badgeSize); cursor += support.height + BAND.supportGap; });
  });
  const points = (top, bottom, y, height) => [[cx - top / 2, y], [cx + top / 2, y], [cx + bottom / 2, y + height], [cx - bottom / 2, y + height]];
  return {
    width: supportBottom + shadow, height: supportY + supportHeight + shadow, cx, claim, claimHeight, columns, columnWidth, badgeSize, treatment,
    reasonHeading, supportHeading, reasonY, reasonHeight, supportY, supportHeight,
    claimPoints: points(apexTop, apexBottom, 0, claimHeight), reasonPoints: points(reasonTop, reasonBottom, reasonY, reasonHeight), supportPoints: points(supportTop, supportBottom, supportY, supportHeight),
  };
}

// Reads the band's own theme, so the heading keeps its contrast on a solid band.
function BandHeading({ textLines, x, y }) {
  const theme = useTheme();
  return <TextLines textLines={textLines} x={x} y={y} anchor="middle" textColor={theme.colors.muted} />;
}

export function ClaimPyramidBody({ layout, groups, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const keyColors = itemColors(groups.length, { ...options, accent, palette: options.palette || theme.colors.palette });
  const { treatment } = layout, { padding } = treatment;
  const line = { lineWidth: treatment.lineWidth, dash: treatment.dash };
  const headingTop = y => y + padding;
  const contentTop = y => y + padding + layout.reasonHeading.height + BAND.headerGap;
  const textX = column => column.x + padding + layout.badgeSize + BAND.badgeGap;
  return <g>
    <StyleShape points={layout.claimPoints} color={accent} treatment={treatment}>
      <TitleBlock titleBlock={layout.claim} x={layout.cx} y={padding} anchor="middle" />
    </StyleShape>
    <Connector x1={layout.cx} y1={layout.claimHeight} x2={layout.cx} y2={layout.reasonY} {...line} />
    <StyleShape points={layout.reasonPoints} color={accent} treatment={treatment}>
      <BandHeading textLines={layout.reasonHeading} x={layout.cx} y={headingTop(layout.reasonY)} />
      {layout.columns.map((column, i) => <g key={groups[i].id} data-reason-id={groups[i].id}>
        <Badge label={column.key} size={BAND.badge} x={column.x + padding} y={contentTop(layout.reasonY)} color={keyColors[i]} />
        <TitleBlock titleBlock={column.reason} x={textX(column)} y={contentTop(layout.reasonY)} />
      </g>)}
    </StyleShape>
    {layout.columns.map((column, i) => <Connector key={i} x1={column.centerX} y1={layout.reasonY + layout.reasonHeight} x2={column.centerX} y2={layout.supportY} {...line} />)}
    <StyleShape points={layout.supportPoints} color={accent} treatment={treatment}>
      <BandHeading textLines={layout.supportHeading} x={layout.cx} y={headingTop(layout.supportY)} />
      {layout.columns.map((column, i) => <g key={groups[i].id} data-support-group={groups[i].id}>
        {i > 0 && <Connector x1={column.x - treatment.gap / 2} y1={contentTop(layout.supportY)} x2={column.x - treatment.gap / 2} y2={layout.supportY + layout.supportHeight - padding} lineWidth={1} />}
        <Badge label={column.key} size={BAND.badge} x={column.x + padding} y={column.supports[0].y} color={keyColors[i]} />
        {column.supports.map(support => <TitleBlock key={support.id} titleBlock={support.block} x={textX(column)} y={support.y} />)}
      </g>)}
    </StyleShape>
  </g>;
}
