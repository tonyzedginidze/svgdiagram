import React from "react";
import {
  BADGE_SIZES, BULLET, BULLET_GEOMETRY, Badge, Bullet, Divider, STATUS_TONES, StyleCard, Surface, TextLines, TitleBlock,
  accentPaint, evenCeil, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Shared column width and point pitch retain the split without implying matched pairs.
const COLUMN = Object.freeze({ minWidth: 180, maxWidth: 260, wordCap: 390 });
const POINT = Object.freeze({ indent: BULLET_GEOMETRY.icon.width + BULLET.gap });
const KINDS = Object.freeze({ pro: STATUS_TONES.positive, con: STATUS_TONES.negative });

export function layoutProsCons({ subject, columns, verdict }, measureText, options) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const { padding, gap } = treatment;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const measured = columns.map((column) => ({
    label: wrapLines(column.label, { style: style.title, maxWidth: COLUMN.maxWidth, wordCap: COLUMN.wordCap * treatment.textScale, measureText }),
    points: column.points.map((point) => wrapLines(point, { style: style.description, maxWidth: COLUMN.maxWidth - POINT.indent, wordCap: COLUMN.wordCap - POINT.indent, measureText })),
  }));
  const columnWidth = evenCeil(Math.max(COLUMN.minWidth, ...measured.flatMap((column) => [column.label.width, ...column.points.map((point) => point.width + POINT.indent)])));
  const contentWidth = columnWidth * 2 + gap * 2;
  const width = contentWidth + padding * 2;
  const subjectBlock = wrapTitleBlock({ title: subject.name, description: subject.description }, { maxWidth: contentWidth - iconSize - gap, measureText, style });
  const headerHeight = Math.max(iconSize, subjectBlock.height);
  const subjectWidth = iconSize + gap + subjectBlock.width;
  const subjectX = treatment.centered ? evenCeil((width - subjectWidth) / 2) : padding;
  const rule = padding + headerHeight + gap;
  const columnsTop = rule + gap;
  const labelHeight = Math.max(...measured.map((column) => column.label.height));
  const pointHeight = Math.max(...measured.flatMap((column) => column.points.map((point) => point.height)));
  const pointGap = 8 + treatment.spacing * 2;
  const pointsTop = columnsTop + labelHeight + gap;
  const columnsBottom = pointsTop + Math.max(...columns.map((column) => column.points.length)) * (pointHeight + pointGap) - pointGap;
  const verdictBlock = verdict ? wrapLines(verdict, { style: style.description, maxWidth: contentWidth - padding * 2, measureText }) : null;
  const verdictTop = columnsBottom + gap;
  const verdictHeight = verdictBlock ? verdictBlock.height + padding * 2 : 0;
  return { width, height: (verdictBlock ? verdictTop + verdictHeight : columnsBottom) + padding, treatment, style,
    columnWidth, columnsTop, columnsBottom, rule, pointsTop, pointHeight, pointGap,
    subject: { block: subjectBlock, x: subjectX, center: padding + headerHeight / 2 },
    columns: measured, verdict: verdictBlock && { block: verdictBlock, top: verdictTop, height: verdictHeight } };
}

function Column({ column, measured, x, layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const tone = accentPaint(KINDS[column.kind], "outline", theme).icon;
  return <g>
    <TextLines textLines={measured.label} x={layout.treatment.centered ? x + layout.columnWidth / 2 : x} y={layout.columnsTop} anchor={layout.treatment.centered ? "middle" : "start"} textColor={colors.strong} />
    {measured.points.map((point, index) => {
      const y = layout.pointsTop + index * (layout.pointHeight + layout.pointGap);
      return <g key={index}>
        <Bullet kind="icon" icon={column.kind === "pro" ? "tabler:check" : "tabler:x"} x={x} y={y} lineSpacing={point.style.lineSpacing} color={tone} />
        <TextLines textLines={point} x={x + POINT.indent} y={y} />
      </g>;
    })}
  </g>;
}

function Verdict({ verdict, layout, accent }) {
  const theme = useTheme();
  const paint = accentPaint(accent, "tint", theme);
  const { padding } = layout.treatment;
  return <g>
    <Surface x={padding} y={verdict.top} width={layout.width - padding * 2} height={verdict.height} fill={paint.fill} />
    <TextLines textLines={verdict.block} x={padding * 2} y={verdict.top + padding} textColor={theme.colors.body} />
  </g>;
}

export function ProsConsBody({ subject, columns, layout, options }) {
  const { treatment, width, height } = layout;
  const { padding, gap } = treatment;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  return <StyleCard x={0} y={0} width={width} height={height} treatment={treatment}>
    <Badge icon={subject.icon} size={treatment.icon} x={layout.subject.x} y={layout.subject.center - iconSize / 2} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={options.accent} />
    <TitleBlock titleBlock={layout.subject.block} x={layout.subject.x + iconSize + gap} y={layout.subject.center - layout.subject.block.height / 2} />
    <Divider x={padding} y={layout.rule} length={width - padding * 2} />
    <Divider x={width / 2} y={layout.columnsTop} length={layout.columnsBottom - layout.columnsTop} orientation="vertical" />
    {columns.map((column, index) => <Column key={column.kind} column={column} measured={layout.columns[index]} x={padding + index * (layout.columnWidth + gap * 2)} layout={layout} />)}
    {layout.verdict && <Verdict verdict={layout.verdict} layout={layout} accent={options.accent} />}
  </StyleCard>;
}
