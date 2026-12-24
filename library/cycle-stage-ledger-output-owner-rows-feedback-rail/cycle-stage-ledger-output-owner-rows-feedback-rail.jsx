import React from "react";
import { englishLabels, BADGE_SIZES, Badge, Connector, Marker, StyleCard, Surface, TextLines, TitleBlock, TYPE_SCALE, accentTint, cardShadowReach, evenCeil, markerExtent, measureBadgeLabel, roundCoordinate, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines, wrapTitleBlock } from "svgdiagram-ai/kit";

// One editorial ledger aligns each stage's activity, produced work and accountability across the loop.
// Padding grows by SPACING_STEP per spacing step beyond compact.
const SPACING_STEP = 4;
const LEDGER = Object.freeze({ padding: 14, gutter: 112, column: 174, textWidth: 146, rowPadding: 10, header: 48, badge: "sm", badgeGap: 9, routeMargin: 28, routeGap: 18, feedbackWidth: 300, stepArrow: 24 });

export function layoutStageLedgerLoop(center, centerLabel, stages, outputs, edges, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), text = styleText(options), titleStyle = { title: text.title, description: text.description, gap: text.gap };
  const padding = LEDGER.padding + treatment.spacing * SPACING_STEP, shadow = cardShadowReach(options);
  const textWidth = LEDGER.textWidth * treatment.textScale, wordCap = 310 * treatment.textScale;
  const badgeSize = BADGE_SIZES[LEDGER.badge].badgeSize;
  const promise = wrapTitleBlock({ eyebrow: centerLabel, title: center }, { maxWidth: 610, wordCap: 610, measureText, style: titleStyle });
  const stageTitles = stages.map(stage => wrapLines(stage.title, { maxWidth: textWidth, wordCap, style: text.title, measureText }));
  const activities = stages.map(stage => wrapLines(stage.description, { maxWidth: textWidth, wordCap, style: text.description, measureText }));
  const owners = stages.map(stage => wrapLines(stage.owner, { maxWidth: textWidth, wordCap, style: TYPE_SCALE.smallStrong, measureText }));
  const work = stages.map(stage => outputs.find(output => output.stage === stage.id));
  const products = work.map(output => wrapTitleBlock(output, { maxWidth: textWidth, wordCap, measureText, style: titleStyle }));
  const rowLabels = [localize("Activity"), localize("Output"), localize("Owner")].map(label => wrapEyebrow(label, { maxWidth: LEDGER.gutter - LEDGER.padding * 2, wordCap, measureText }));
  const feedback = wrapTitleBlock({ eyebrow: localize("Feedback to {0}", [stages[0].title]), title: work.at(-1).title, description: edges[0].label }, { maxWidth: LEDGER.feedbackWidth, wordCap: 400, measureText, style: titleStyle });
  const column = evenCeil(Math.max(LEDGER.column, ...stageTitles.map(block => block.width + badgeSize + LEDGER.badgeGap + padding * 2 + LEDGER.stepArrow), ...activities.map(block => block.width + padding * 2), ...owners.map(block => block.width + padding * 2), ...products.map(block => block.width + padding * 2)));
  const gutter = evenCeil(Math.max(LEDGER.gutter, ...rowLabels.map(label => label.width + LEDGER.padding * 2)));
  const left = LEDGER.padding + gutter;
  const right = left + stages.length * column;
  const width = right + LEDGER.routeMargin + LEDGER.padding;
  const promiseHeight = promise.height + padding * 2;
  const headerY = promiseHeight + LEDGER.padding;
  const headerHeight = Math.max(LEDGER.header, ...stageTitles.map(block => block.height + padding * 2));
  const rows = [activities, products, owners].map((blocks, i) => ({ blocks, label: rowLabels[i], height: evenCeil(Math.max(rowLabels[i].height, ...blocks.map(block => block.height)) + LEDGER.rowPadding * 2) }));
  let rowY = headerY + headerHeight;
  rows.forEach(row => { row.y = rowY; rowY += row.height; });
  const feedbackY = rowY + LEDGER.routeGap;
  const feedbackHeight = feedback.height + padding * 2;
  const routeY = feedbackY + feedbackHeight / 2;
  const columns = stageTitles.map((title, i) => {
    const x = left + i * column;
    const groupWidth = badgeSize + LEDGER.badgeGap + title.width;
    return { x, center: x + column / 2, title, titleX: x + (column - groupWidth) / 2 + badgeSize + LEDGER.badgeGap, badgeX: x + (column - groupWidth) / 2, number: measureBadgeLabel(String(i + 1).padStart(2, "0"), { size: LEDGER.badge, measureText }) };
  });
  const feedbackWidth = Math.max(LEDGER.feedbackWidth, feedback.width) + padding * 2;
  const feedbackX = left + (stages.length * column - feedbackWidth) / 2;
  const headerCenterY = headerY + headerHeight / 2;
  const sourceY = rows[1].y + rows[1].height / 2;
  const feedbackSourceRoute = [[right + markerExtent("sm"), sourceY], [right + LEDGER.routeMargin, sourceY], [right + LEDGER.routeMargin, routeY], [feedbackX + feedbackWidth, routeY]];
  const feedbackReturnRoute = [[feedbackX, routeY], [LEDGER.padding / 2, routeY], [LEDGER.padding / 2, headerCenterY], [columns[0].badgeX, headerCenterY]];
  return { treatment, padding, shadow, width: width + shadow, height: feedbackY + feedbackHeight + LEDGER.padding + shadow, promise, promiseHeight, headerY, headerHeight, headerCenterY, rows, columns, left, right, column, fieldBottom: rowY, feedback, feedbackX, feedbackY, feedbackWidth, feedbackHeight, feedbackSourceRoute, feedbackReturnRoute, sourceY, badgeSize };
}

export function StageLedgerLoopBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const { treatment, padding, shadow } = layout;
  // Full-width row bands cover the ledger's sides, so it keeps a fine neutral border whatever the card treatment.
  const ledger = { ...treatment, options: { ...treatment.options, cardFill: "neutral", borderWeight: "fine" } };
  const rowFills = [theme.colors.soft, accentTint(accent, theme)];
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} />
    <StyleCard x={LEDGER.padding} y={0} width={layout.right - LEDGER.padding + shadow} height={layout.promiseHeight + shadow} color={accent} treatment={treatment}>
      <TitleBlock titleBlock={layout.promise} x={(LEDGER.padding + layout.right) / 2} y={padding} anchor="middle" />
    </StyleCard>
    <StyleCard x={LEDGER.padding} y={layout.headerY} width={layout.right - LEDGER.padding + shadow} height={layout.fieldBottom - layout.headerY + shadow} treatment={ledger} />
    {layout.rows.map((row, i) => <g key={i}>
      {rowFills[i] && <Surface x={LEDGER.padding} y={row.y} width={layout.right - LEDGER.padding} height={row.height} fill={rowFills[i]} radius={0} border={false} />}
      <TextLines textLines={row.label} x={LEDGER.padding * 2} y={roundCoordinate(row.y + (row.height - row.label.height) / 2)} textColor={theme.colors.muted} />
      {row.blocks.map((block, j) => i === 1
        ? <TitleBlock key={j} titleBlock={block} x={layout.columns[j].x + padding} y={roundCoordinate(row.y + (row.height - block.height) / 2)} />
        : <TextLines key={j} textLines={block} x={layout.columns[j].x + padding} y={roundCoordinate(row.y + (row.height - block.height) / 2)} />)}
    </g>)}
    {layout.columns.map((column, i) => <g key={i}>
      <Badge label={column.number} size={LEDGER.badge} shape={treatment.iconShape} radius={treatment.iconRadius} shell={treatment.shell} variant={treatment.options.iconPaint} x={roundCoordinate(column.badgeX)} y={layout.headerCenterY - layout.badgeSize / 2} color={accent} />
      <TextLines textLines={column.title} x={roundCoordinate(column.titleX)} y={roundCoordinate(layout.headerCenterY - column.title.height / 2)} textColor={theme.colors.strong} />
      {i > 0 && <Connector x1={column.x} y1={layout.rows[0].y} x2={column.x} y2={layout.fieldBottom} lineWidth={1} dash={treatment.dash} />}
      {i < layout.columns.length - 1 && <Connector x1={column.titleX + column.title.width + 12} y1={layout.headerCenterY} x2={layout.columns[i + 1].badgeX - 8} y2={layout.headerCenterY} lineWidth={treatment.lineWidth} dash={treatment.dash} head headStyle="open" />}
    </g>)}
    <Connector route="orthogonal" points={layout.feedbackSourceRoute} lineWidth={treatment.lineWidth} dash={treatment.dash} />
    <Connector route="orthogonal" points={layout.feedbackReturnRoute} lineWidth={treatment.lineWidth} dash={treatment.dash} head headStyle="open" />
    <Marker x={layout.right} y={layout.sourceY} size="sm" color={accent} />
    <StyleCard x={layout.feedbackX} y={layout.feedbackY} width={layout.feedbackWidth + shadow} height={layout.feedbackHeight + shadow} color={accent} treatment={treatment}>
      <TitleBlock titleBlock={layout.feedback} x={layout.feedbackX + padding} y={layout.feedbackY + padding} />
    </StyleCard>
  </g>;
}
