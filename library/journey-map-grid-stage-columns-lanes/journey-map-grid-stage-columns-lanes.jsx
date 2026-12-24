import React from "react";
import { englishLabels, BADGE_SIZES, Badge, Pill, StyleCard, Surface, TextLines, TitleBlock, evenCeil, itemColors, measurePill, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock, cardShadowReach } from "svgdiagram-ai/kit";

export const JOURNEY_LANES = Object.freeze([
  Object.freeze({ key: "action", title: "Actions", icon: "tabler:hand-click" }),
  Object.freeze({ key: "thought", title: "Thoughts", icon: "tabler:message-circle" }),
  Object.freeze({ key: "painPoint", title: "Pain points", icon: "tabler:alert-triangle" }),
  Object.freeze({ key: "opportunity", title: "Opportunities", icon: "tabler:bulb" }),
]);
// Stage columns share their widest measured header or observation.
const COLUMN = Object.freeze({ textWidth: 190, wordCap: 450 });
// Lane names have a compact, fixed-size icon beside the measured title.
const LANE = Object.freeze({ textWidth: 120, wordCap: 240, icon: "md" });
const MISSING = "—";

export function layoutJourneyMap(stages, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const laneIconSize = BADGE_SIZES[LANE.icon].badgeSize;
  const shadow = cardShadowReach(options);
  const titles = stages.map(stage => wrapTitleBlock({ title: stage.title }, { maxWidth: COLUMN.textWidth, wordCap: COLUMN.wordCap * treatment.textScale, measureText, style }));
  const lanes = JOURNEY_LANES.filter(lane => stages.some(stage => stage[lane.key] !== undefined));
  const labels = lanes.map(lane => wrapTitleBlock({ title: localize(lane.title) }, { maxWidth: LANE.textWidth, wordCap: LANE.wordCap * treatment.textScale, measureText, style }));
  const rows = lanes.map((lane, index) => ({ lane, label: labels[index], cells: stages.map(stage => ({ missing: stage[lane.key] === undefined, text: wrapLines(stage[lane.key] ?? MISSING, { maxWidth: COLUMN.textWidth, wordCap: COLUMN.wordCap, measureText, style: style.description }) })) }));
  const headerWidths = titles.map(title => treatment.centered ? Math.max(iconSize, title.width) : iconSize + treatment.gap + title.width);
  const headerHeights = titles.map(title => treatment.centered ? iconSize + treatment.gap + title.height : Math.max(iconSize, title.height));
  const columnWidth = evenCeil(Math.max(...headerWidths, ...rows.flatMap(row => row.cells.map(cell => cell.text.width))) + treatment.padding * 2 + shadow);
  const laneWidth = evenCeil(laneIconSize + treatment.gap + Math.max(...labels.map(label => label.width)) + treatment.padding * 2 + shadow);
  const headerHeight = evenCeil(Math.max(...headerHeights) + treatment.padding * 2 + shadow);
  const gridLeft = treatment.padding + laneWidth + treatment.gap;
  const columns = stages.map((_, index) => gridLeft + index * (columnWidth + treatment.gap));
  let cursor = treatment.padding + headerHeight;
  for (const row of rows) {
    cursor += treatment.gap;
    row.top = cursor;
    row.height = evenCeil(Math.max(laneIconSize, row.label.height, ...row.cells.map(cell => cell.text.height)) + treatment.padding * 2 + shadow);
    cursor += row.height;
  }
  const gridHeight = cursor + treatment.padding;
  const note = rows.some(row => row.cells.some(cell => cell.missing)) ? measurePill(localize("{0} Not supplied", [MISSING]), { measureText }) : undefined;
  const noteTop = gridHeight + treatment.gap;
  return { width: Math.max(columns.at(-1) + columnWidth + treatment.padding, note ? note.width + treatment.padding * 2 : 0), height: note ? noteTop + note.height : gridHeight, gridHeight, columnWidth, laneWidth, headerHeight, titles, headerHeights, columns, rows, treatment, iconSize, laneIconSize, shadow, note, noteTop };
}

function StageHeader({ stage, index, layout, color }) {
  const { treatment, iconSize, shadow, columnWidth, headerHeight } = layout;
  const x = layout.columns[index];
  const y = treatment.padding;
  const contentTop = y + (headerHeight - shadow - layout.headerHeights[index]) / 2;
  const center = x + (columnWidth - shadow) / 2;
  return <StyleCard x={x} y={y} width={columnWidth} height={headerHeight} color={color} treatment={treatment}>
    <Badge icon={stage.icon} size={treatment.icon} x={treatment.centered ? center - iconSize / 2 : x + treatment.padding} y={roundCoordinate(treatment.centered ? contentTop : y + (headerHeight - shadow - iconSize) / 2)} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
    <TitleBlock titleBlock={layout.titles[index]} x={treatment.centered ? center : x + treatment.padding + iconSize + treatment.gap} y={roundCoordinate(treatment.centered ? contentTop + iconSize + treatment.gap : y + (headerHeight - shadow - layout.titles[index].height) / 2)} anchor={treatment.centered ? "middle" : "start"} />
  </StyleCard>;
}

// A body cell is lighter than its stage's header so the grid keeps one strong row: a solid header's cells take its tint,
// and a cell with nothing supplied takes the neutral card, so it reads as empty rather than as content.
function cellTreatment(treatment, cell) {
  const { cardFill } = treatment.options;
  return { ...treatment, options: { ...treatment.options, cardFill: cell.missing ? "neutral" : cardFill === "solid" ? "tinted" : cardFill } };
}

function Lane({ row, layout, colors, accent }) {
  const { treatment, shadow } = layout;
  const labelX = treatment.padding;
  return <g>
    <StyleCard x={labelX} y={row.top} width={layout.laneWidth} height={row.height} color={accent} treatment={treatment}>
      <Badge icon={row.lane.icon} size={LANE.icon} x={labelX + treatment.padding} y={roundCoordinate(row.top + (row.height - shadow - layout.laneIconSize) / 2)} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={accent} />
      <TitleBlock titleBlock={row.label} x={labelX + treatment.padding + layout.laneIconSize + treatment.gap} y={roundCoordinate(row.top + (row.height - shadow - row.label.height) / 2)} />
    </StyleCard>
    {row.cells.map((cell, index) => <StyleCard key={index} x={layout.columns[index]} y={row.top} width={layout.columnWidth} height={row.height} color={colors[index]} treatment={cellTreatment(treatment, cell)}>
      <TextLines textLines={cell.text} x={layout.columns[index] + treatment.padding} y={row.top + treatment.padding} />
    </StyleCard>)}
  </g>;
}

export function JourneyMapBody({ stages, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(stages.length, { ...options, palette: options.palette || theme.colors.palette });
  const accent = options.accent || theme.colors.accent;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.gridHeight} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {stages.map((stage, index) => <StageHeader key={index} stage={stage} index={index} layout={layout} color={colors[index]} />)}
    {layout.rows.map(row => <Lane key={row.lane.key} row={row} layout={layout} colors={colors} accent={accent} />)}
    {layout.note && <Pill pill={layout.note} x={layout.treatment.padding} y={layout.noteTop} color={accent} variant="outline" />}
  </g>;
}
