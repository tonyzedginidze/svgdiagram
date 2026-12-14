import React from "react";
import { BADGE_SIZES, Badge, Pill, StyleCard, StyleShape, Surface, TextLines, TitleBlock, TYPE_SCALE, cardShadowReach, evenCeil, itemColors, measurePill, roundCoordinate, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines, wrapTitleBlock } from "svgdiagram-ai/kit";

// Narrow attachments open into measured branch/detail reading fields without crossing branches.
const FAN = Object.freeze({ throat: 90, nameInner: 138, detailInner: 310, rootHeight: 12, rootGap: 4, tagGap: 8, headerGap: 10, wordCap: 420 });
// The shared source remains one semantic anchor, rather than repeated on every branch.
const SOURCE = Object.freeze({ inner: 152, minWidth: 180 });

export function layoutSourceFan({ subject, branches, subjectLabel, branchLabel, detailLabel }, measureText, options) {
  const treatment = styleGeometry(options), textStyle = styleText(options);
  const { padding, gap, textScale } = treatment;
  const shadow = cardShadowReach(options);
  // A heading's one long word widens its column rather than overflowing it.
  const heading = (label, maxWidth) => wrapEyebrow(label, { maxWidth: Math.max(maxWidth, wrapLines(label.toUpperCase(), { style: TYPE_SCALE.eyebrow, maxWidth, wordCap: FAN.wordCap, measureText }).width), measureText });
  const subjectHeading = heading(subjectLabel, SOURCE.inner);
  const wrapSource = maxWidth => wrapTitleBlock(subject, { maxWidth, wordCap: FAN.wordCap * textScale, measureText, style: textStyle });
  // A long word widens the whole source column, so the description rewraps to the same width as its title.
  const sourceBlock = wrapSource(Math.max(SOURCE.inner, wrapSource(SOURCE.inner).width));
  const badgeSize = BADGE_SIZES[treatment.icon].badgeSize;
  const sourceInner = evenCeil(Math.max(SOURCE.minWidth - padding * 2, sourceBlock.width, subjectHeading.width, badgeSize));
  const sourceWidth = sourceInner + padding * 2 + shadow;
  const sourceHeight = evenCeil(subjectHeading.height + badgeSize + sourceBlock.height + gap * 2 + padding * 2 + shadow);
  const branchHeading = heading(branchLabel, FAN.nameInner);
  const detailHeading = heading(detailLabel, FAN.detailInner);
  const entries = branches.map(branch => ({ ...branch, nameBlock: wrapLines(branch.name, { style: TYPE_SCALE.bodyStrong, maxWidth: FAN.nameInner, wordCap: FAN.wordCap, measureText }), detailBlock: wrapTitleBlock(branch, { maxWidth: FAN.detailInner, wordCap: FAN.wordCap * textScale, measureText, style: textStyle }), tag: measurePill(branch.label, { measureText }) }));
  const nameInner = evenCeil(Math.max(FAN.nameInner, branchHeading.width, ...entries.flatMap(entry => [entry.nameBlock.width, entry.tag.width])));
  const detailInner = evenCeil(Math.max(FAN.detailInner, detailHeading.width, ...entries.map(entry => entry.detailBlock.width)));
  const rootX = padding + sourceWidth - shadow;
  const kneeX = rootX + FAN.throat;
  const nameX = kneeX + padding;
  const detailX = nameX + nameInner + gap;
  const rightX = detailX + detailInner + padding;
  const headerHeight = Math.max(branchHeading.height, detailHeading.height);
  const fieldTop = padding + headerHeight + FAN.headerGap;
  const rowHeight = evenCeil(Math.max(...entries.flatMap(entry => [entry.nameBlock.height + FAN.tagGap + entry.tag.height, entry.detailBlock.height])) + padding * 2);
  const rowGap = gap / 2 + shadow;
  const fanHeight = entries.length * rowHeight + (entries.length - 1) * rowGap;
  const fieldHeight = Math.max(fanHeight, sourceHeight);
  const centerY = fieldTop + fieldHeight / 2;
  const rootSpan = entries.length * FAN.rootHeight + (entries.length - 1) * FAN.rootGap;
  const fanTop = fieldTop + (fieldHeight - fanHeight) / 2;
  const rows = entries.map((entry, index) => {
    const top = fanTop + index * (rowHeight + rowGap);
    const center = top + rowHeight / 2;
    const rootTop = centerY - rootSpan / 2 + index * (FAN.rootHeight + FAN.rootGap);
    const rootBottom = rootTop + FAN.rootHeight;
    const nameHeight = entry.nameBlock.height + FAN.tagGap + entry.tag.height;
    return { ...entry, top, center, nameTop: center - nameHeight / 2, tagY: center - nameHeight / 2 + entry.nameBlock.height + FAN.tagGap, detailY: center - entry.detailBlock.height / 2, points: [[rootX, rootTop], [kneeX, top], [rightX, top], [rightX, top + rowHeight], [kneeX, top + rowHeight], [rootX, rootBottom]] };
  });
  return { width: rightX + shadow + padding, height: fieldTop + fieldHeight + shadow + padding, treatment, sourceWidth, sourceHeight, sourceTop: roundCoordinate(centerY - (sourceHeight - shadow) / 2), sourceInner, subjectHeading, sourceBlock, sourceIcon: subject.icon, badgeSize, branchHeading, detailHeading, nameX, detailX, rowHeight, rows };
}

function MutedLines(props) {
  return <TextLines {...props} textColor={useTheme().colors.muted} />;
}

function FanField({ layout, row, color }) {
  return <StyleShape points={row.points} treatment={layout.treatment} color={color}>
    <g data-branch-name={row.name} data-branch-tag={row.label}>
      <TextLines textLines={row.nameBlock} x={layout.nameX} y={roundCoordinate(row.nameTop)} />
      <Pill pill={row.tag} x={layout.nameX} y={roundCoordinate(row.tagY)} color={color} variant="outline" />
      <TitleBlock titleBlock={row.detailBlock} x={layout.detailX} y={roundCoordinate(row.detailY)} />
    </g>
  </StyleShape>;
}

export function SourceFanBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent || theme.colors.accent;
  const colors = itemColors(layout.rows.length, { ...options, accent, palette: options.palette || theme.colors.palette });
  const { treatment } = layout;
  const sourceX = treatment.padding;
  const contentX = sourceX + treatment.padding + layout.sourceInner / 2;
  const labelY = layout.sourceTop + treatment.padding;
  const badgeY = labelY + layout.subjectHeading.height + treatment.gap;
  const textY = badgeY + layout.badgeSize + treatment.gap;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} finish="flat" lift={false} />
    <TextLines textLines={layout.branchHeading} x={layout.nameX} y={treatment.padding} textColor={theme.colors.muted} />
    <TextLines textLines={layout.detailHeading} x={layout.detailX} y={treatment.padding} textColor={theme.colors.muted} />
    {layout.rows.map((row, index) => <FanField key={row.name} layout={layout} row={row} color={colors[index]} />)}
    <StyleCard x={sourceX} y={layout.sourceTop} width={layout.sourceWidth} height={layout.sourceHeight} color={accent} treatment={treatment}>
      <MutedLines textLines={layout.subjectHeading} x={contentX} y={labelY} anchor="middle" />
      <Badge icon={layout.sourceIcon} size={treatment.icon} x={contentX - layout.badgeSize / 2} y={badgeY} shape={treatment.iconShape} radius={treatment.iconRadius} shell={treatment.shell} color={accent} />
      <TitleBlock titleBlock={layout.sourceBlock} x={contentX} y={textY} anchor="middle" />
    </StyleCard>
  </g>;
}
