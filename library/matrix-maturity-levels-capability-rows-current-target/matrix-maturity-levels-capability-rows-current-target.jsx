import React from "react";
import {
  BADGE_SIZES, Badge, Connector, Divider, Marker, Pill, StyleCard, Surface, TYPE_SCALE, TextLines, TitleBlock,
  accentShade, evenCeil, markerExtent, measureBadgeLabel, measurePill, rampColors, styleGeometry, styleText, useTheme,
  wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Level cells: one equal step per level, separated by a gutter so ordered levels never read as one continuous bar.
const CELL = Object.freeze({ minWidth: 88, height: 22, gutter: 6, radius: 4 });
// Level headers: a numbered badge over the level name and its optional descriptor, wrapped to the column.
const HEADER = Object.freeze({ maxWidth: 116, wordCap: 220, badge: "sm", badgeGap: 6 });
// Row names widen for one long word before they wrap.
const NAME = Object.freeze({ minWidth: 120, maxWidth: 190, wordCap: 320 });
// Filled steps deepen from this share of the card surface at level one to the full accent at the top level.
const RAMP = Object.freeze({ faintest: 0.62 });
// The gap arrow from the current step to the target marker.
const GAP_ARROW = Object.freeze({ lineWidth: 2, clearance: 2, marker: "md" });
// Key swatches beside their measured labels.
const KEY = Object.freeze({ swatchWidth: 26, itemGap: 20, swatchGap: 8 });

const HEADER_STYLE = Object.freeze({ title: TYPE_SCALE.smallStrong, description: TYPE_SCALE.small, gap: 2 });

export function layoutMaturityGrid({ levels, rows, currentLabel, targetLabel }, measureText, options) {
  const treatment = styleGeometry(options);
  const text = styleText(options);
  const { padding, gap } = treatment;
  const hasIcons = rows.some((row) => row.icon !== undefined);
  const iconSize = hasIcons ? BADGE_SIZES[treatment.icon].badgeSize : 0;
  const headers = levels.map((level, index) => ({
    number: measureBadgeLabel(String(index + 1), { size: HEADER.badge, measureText }),
    block: wrapTitleBlock({ title: level.name, description: level.description }, {
      maxWidth: HEADER.maxWidth, wordCap: HEADER.wordCap, measureText, style: HEADER_STYLE,
    }),
  }));
  const names = rows.map((row) => wrapLines(row.name, { style: text.title, maxWidth: NAME.maxWidth, wordCap: NAME.wordCap * treatment.textScale, measureText }));
  const gaps = rows.map((row) => row.target === undefined ? null : measurePill(`+${row.target - row.current}`, { measureText }));
  const keyLabels = [currentLabel, ...(targetLabel === undefined ? [] : [targetLabel])].map((label) => wrapLines(label, { style: TYPE_SCALE.small, maxWidth: NAME.maxWidth, measureText }));

  const columnWidth = evenCeil(Math.max(CELL.minWidth, ...headers.map((header) => header.block.width + CELL.gutter)));
  const nameWidth = evenCeil(Math.max(NAME.minWidth, ...names.map((name) => name.width + (hasIcons ? iconSize + gap : 0))));
  const gapWidth = evenCeil(Math.max(0, ...gaps.map((pill) => pill?.width ?? 0)));
  const gridLeft = padding + nameWidth + gap;
  const gapLeft = gridLeft + columnWidth * levels.length + gap;
  const keyWidth = keyLabels.reduce((sum, label) => sum + KEY.swatchWidth + KEY.swatchGap + label.width, KEY.itemGap);
  const width = evenCeil(Math.max(gapLeft + gapWidth, padding + keyWidth) + padding);

  const badgeSize = BADGE_SIZES[HEADER.badge].badgeSize;
  const headerContent = badgeSize + HEADER.badgeGap + Math.max(...headers.map((header) => header.block.height));
  const band = { top: padding, height: evenCeil(headerContent + padding) };
  const rowTop = band.top + band.height + padding / 2;
  const rowHeight = evenCeil(Math.max(CELL.height, iconSize, ...names.map((name) => name.height)) + padding);
  const keyTop = rowTop + rowHeight * rows.length + padding / 2;
  const keyHeight = Math.max(CELL.height, ...keyLabels.map((label) => label.height));

  return {
    treatment, width, height: evenCeil(keyTop + keyHeight + padding), hasIcons, iconSize,
    band: { ...band, left: gridLeft - CELL.gutter, width: columnWidth * levels.length + CELL.gutter, contentTop: band.top + padding / 2 },
    headers: headers.map((header, index) => ({ ...header, center: gridLeft + columnWidth * index + (columnWidth - CELL.gutter) / 2 })),
    cells: levels.map((_, index) => ({ left: gridLeft + columnWidth * index, width: columnWidth - CELL.gutter })),
    gapLeft, gapWidth,
    rows: rows.map((row, index) => ({ ...row, center: rowTop + rowHeight * index + rowHeight / 2, bottom: rowTop + rowHeight * (index + 1), name: names[index], gap: gaps[index] })),
    divider: { left: padding, length: width - padding * 2 },
    key: { top: keyTop, height: keyHeight, labels: keyLabels },
  };
}

function cellPaint(levelIndex, row, ramp, colors) {
  if (levelIndex < row.current) return { fill: ramp[levelIndex] };
  if (row.target !== undefined && levelIndex < row.target) return { fill: colors.backdrop, stroke: colors.line, dash: true };
  return { fill: colors.soft };
}

function LevelCell({ x, y, width, paint }) {
  return <rect x={x} y={y} width={width} height={CELL.height} rx={CELL.radius} fill={paint.fill}
    stroke={paint.stroke} strokeWidth={paint.stroke ? 1 : undefined} strokeDasharray={paint.dash ? "4 3" : undefined} />;
}

function GridContents({ layout, levelCount, accent }) {
  const theme = useTheme();
  const { colors } = theme;
  const ramp = rampColors(accent, levelCount, { faintest: RAMP.faintest, theme });
  const arrowColor = accentShade(accent, theme);
  const { treatment, band, cells, iconSize } = layout;
  const markerReach = markerExtent(GAP_ARROW.marker);
  const badgeSize = BADGE_SIZES[HEADER.badge].badgeSize;
  return <g>
    <Surface x={band.left} y={band.top} width={band.width} height={band.height} fill={colors.soft} border={false} radius={6} />
    {layout.headers.map((header, index) => <g key={index}>
      <Badge label={header.number} size={HEADER.badge} radius="full" color={accent} x={header.center - badgeSize / 2} y={band.contentTop} />
      <TitleBlock titleBlock={header.block} anchor="middle" x={header.center} y={band.contentTop + badgeSize + HEADER.badgeGap} />
    </g>)}
    {layout.rows.map((row, rowIndex) => {
      const cellTop = row.center - CELL.height / 2;
      const nameX = treatment.padding + (layout.hasIcons ? iconSize + treatment.gap : 0);
      const target = row.target === undefined ? null : cells[row.target - 1];
      const targetX = target && target.left + target.width / 2;
      const currentEnd = cells[row.current - 1].left + cells[row.current - 1].width;
      return <g key={rowIndex}>
        {row.icon !== undefined && <Badge icon={row.icon} size={treatment.icon} x={treatment.padding} y={row.center - iconSize / 2}
          radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={accent} />}
        <TextLines textLines={row.name} textColor={colors.strong} x={nameX} y={row.center - row.name.height / 2} />
        {cells.map((cell, levelIndex) => <LevelCell key={levelIndex} x={cell.left} y={cellTop} width={cell.width} paint={cellPaint(levelIndex, row, ramp, colors)} />)}
        {target && row.target > row.current && <Connector x1={currentEnd + GAP_ARROW.clearance} y1={row.center}
          x2={targetX - markerReach - GAP_ARROW.clearance} y2={row.center} color={arrowColor} lineWidth={GAP_ARROW.lineWidth} cap="round" head />}
        {target && <Marker x={targetX} y={row.center} size={GAP_ARROW.marker} color={accent}
          backdrop={row.target === row.current ? ramp[row.target - 1] : colors.backdrop} />}
        {row.gap && <Pill pill={row.gap} x={layout.gapLeft} y={row.center - row.gap.height / 2} color={accent} />}
        {rowIndex < layout.rows.length - 1 && <Divider x={layout.divider.left} y={row.bottom} length={layout.divider.length} />}
      </g>;
    })}
    <KeyRow layout={layout} ramp={ramp} accent={accent} />
  </g>;
}

function KeyRow({ layout, ramp, accent }) {
  const { treatment, key } = layout;
  const center = key.top + key.height / 2;
  const [current, target] = key.labels;
  const currentX = treatment.padding;
  const targetX = currentX + KEY.swatchWidth + KEY.swatchGap + current.width + KEY.itemGap;
  const half = KEY.swatchWidth / 2;
  return <g>
    <rect x={currentX} y={center - CELL.height / 4} width={half - 2} height={CELL.height / 2} rx={2} fill={ramp[0]} />
    <rect x={currentX + half} y={center - CELL.height / 4} width={half} height={CELL.height / 2} rx={2} fill={ramp.at(-1)} />
    <TextLines textLines={current} x={currentX + KEY.swatchWidth + KEY.swatchGap} y={center - current.height / 2} />
    {target && <g>
      <Marker x={targetX + half} y={center} size="sm" color={accent} />
      <TextLines textLines={target} x={targetX + KEY.swatchWidth + KEY.swatchGap} y={center - target.height / 2} />
    </g>}
  </g>;
}

export function MaturityGridBody({ layout, levelCount, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  return <StyleCard x={0} y={0} width={layout.width} height={layout.height} color={accent} treatment={layout.treatment}>
    <GridContents layout={layout} levelCount={levelCount} accent={accent} />
  </StyleCard>;
}
