import React from "react";
import {
  BADGE_SIZES, Badge, Connector, StyleCard, TextLines, TitleBlock, TYPE_SCALE, accentPaint, evenCeil, itemColors,
  measureBadgeLabel, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock, cardShadowReach,
} from "svgdiagram-ai/kit";

const TEXT = Object.freeze({ minWidth: 130, maxWidth: 220, wordCap: 360 });
const NUMBER_SIZE = "md";

export function layoutSteps({ tracks, steps }, measureText, options) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const { padding, gap } = treatment;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const markerSize = BADGE_SIZES[NUMBER_SIZE].badgeSize;
  const headings = tracks.map((track) => wrapLines(track, { style: TYPE_SCALE.title, maxWidth: TEXT.maxWidth + gap + iconSize, wordCap: TEXT.wordCap, measureText }));
  const blocks = steps.map((step) => Object.fromEntries(["left", "right"].map((side) => [side, wrapTitleBlock(step[side], { style, maxWidth: TEXT.maxWidth, wordCap: TEXT.wordCap * treatment.textScale, measureText })])));
  const textWidth = evenCeil(Math.max(TEXT.minWidth, ...blocks.flatMap((row) => [row.left.width, row.right.width]), ...headings.map((heading) => heading.width - gap - iconSize)));
  const columnWidth = textWidth + gap + iconSize;
  const connectorWidth = gap * 2;
  const spine = padding + columnWidth + connectorWidth + markerSize / 2;
  const columns = { textWidth, columnWidth, spine, leftText: padding, leftIcon: padding + textWidth + gap, rightIcon: spine + markerSize / 2 + connectorWidth };
  columns.rightText = columns.rightIcon + iconSize + gap;
  const headingHeight = Math.max(...headings.map((heading) => heading.height));
  let cursor = padding + headingHeight + gap;
  const rows = blocks.map((block, index) => {
    const height = Math.max(markerSize, iconSize, block.left.height, block.right.height);
    const top = cursor;
    cursor += height + gap;
    return { ...block, top, height, center: top + height / 2, number: measureBadgeLabel(String(index + 1), { size: NUMBER_SIZE, measureText }) };
  });
  const shadow = cardShadowReach(options);
  return { treatment, columns, headings, rows, iconSize, markerSize, width: evenCeil(columns.rightText + textWidth + padding + shadow), height: evenCeil(cursor - gap + padding + shadow) };
}

function StepRow({ step, row, layout, colors, theme }) {
  const { treatment, columns, iconSize, markerSize } = layout;
  return <g>
    <Connector x1={columns.leftIcon + iconSize + treatment.gap / 2} y1={row.center} x2={columns.spine - markerSize / 2} y2={row.center} color={theme.colors.line} lineWidth={treatment.lineWidth} dash={treatment.dash} />
    <Connector x1={columns.spine + markerSize / 2} y1={row.center} x2={columns.rightIcon - treatment.gap / 2} y2={row.center} color={theme.colors.line} lineWidth={treatment.lineWidth} dash={treatment.dash} />
    <Badge label={row.number} size={NUMBER_SIZE} x={columns.spine - markerSize / 2} y={row.center - markerSize / 2} radius="full" shell={false} color={theme.colors.muted} variant="tint" />
    {["left", "right"].map((side, index) => {
      const left = side === "left";
      const textStart = left ? columns.leftText : columns.rightText;
      const anchor = treatment.centered ? "middle" : left ? "end" : "start";
      const textX = textStart + (treatment.centered ? columns.textWidth / 2 : left ? columns.textWidth : 0);
      return <g key={side}>
        <TitleBlock titleBlock={row[side]} x={textX} y={row.center - row[side].height / 2} anchor={anchor} />
        <Badge icon={step[side].icon} size={treatment.icon} x={left ? columns.leftIcon : columns.rightIcon} y={row.center - iconSize / 2} color={colors[index]} shape={treatment.iconShape} radius={treatment.iconRadius} shell={treatment.shell} />
      </g>;
    })}
  </g>;
}

export function StepsBody({ steps, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(2, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette ?? theme.colors.palette });
  const { treatment, columns, headings, rows } = layout;
  return <StyleCard x={0} y={0} width={layout.width} height={layout.height} treatment={treatment}>
    {headings.map((heading, index) => <TextLines key={index} textLines={heading} x={(index ? columns.rightIcon : columns.leftText) + columns.columnWidth / 2} y={treatment.padding} anchor="middle" textColor={accentPaint(colors[index], "outline", theme).text} />)}
    {rows.slice(1).map((row, index) => <Connector key={index} x1={columns.spine} y1={rows[index].center + layout.markerSize / 2} x2={columns.spine} y2={row.center - layout.markerSize / 2} color={theme.colors.line} lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    {rows.map((row, index) => <StepRow key={index} step={steps[index]} row={row} layout={layout} colors={colors} theme={theme} />)}
  </StyleCard>;
}
