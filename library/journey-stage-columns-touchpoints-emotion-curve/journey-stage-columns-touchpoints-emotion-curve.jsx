import React from "react";
import { BADGE_SIZES, Badge, Connector, FEELINGS, Pill, STATUS_TONES, StyleCard, Surface, TitleBlock, evenCeil, itemColors, measurePill, roundCoordinate, styleGeometry, styleText, useTheme, wrapTitleBlock, cardShadowReach } from "svgdiagram-ai/kit";

// Columns grow for complete stage headers, touchpoint pills and observed-label envelopes.
const COLUMN = Object.freeze({ textWidth: 180, wordCap: 420, chipGap: 8 });
// Curves stay outside the full face/label envelope, including glass carriers.
const OBSERVATION = Object.freeze({ face: "md", labelGap: 6, clearance: 8 });

export function layoutJourney(stages, measureText, options, label) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const faceSize = BADGE_SIZES[OBSERVATION.face].badgeSize;
  const shadow = cardShadowReach(options);
  const titles = stages.map(stage => wrapTitleBlock({ title: stage.title }, { maxWidth: COLUMN.textWidth, wordCap: COLUMN.wordCap * treatment.textScale, measureText, style }));
  const chips = stages.map(stage => stage.touchpoints.map(text => measurePill(text, { measureText })));
  const labels = stages.map(stage => stage.feeling === undefined ? undefined : measurePill(stage.feelingLabel, { measureText }));
  const hasFeelings = labels.some(Boolean);
  const hasMissing = hasFeelings && labels.some(label => label === undefined);
  const ordinal = hasFeelings ? measurePill(label("Ordinal feelings"), { measureText }) : undefined;
  const missingLabel = hasMissing ? measurePill(label("Missing observations"), { measureText }) : undefined;
  const missing = hasMissing ? measurePill(label("Not supplied"), { measureText }) : undefined;
  const scale = hasFeelings ? Object.values(FEELINGS).map(feeling => ({ ...feeling, pill: measurePill(label(feeling.label), { measureText }) })) : [];
  const gutter = hasFeelings ? evenCeil(Math.max(ordinal.width, missingLabel?.width || 0, ...scale.map(level => level.pill.width)) + treatment.padding * 2 + treatment.gap) : 0;
  const headerWidths = titles.map(title => treatment.centered ? Math.max(iconSize, title.width) : iconSize + treatment.gap + title.width);
  const headerHeights = titles.map(title => treatment.centered ? iconSize + treatment.gap + title.height : Math.max(iconSize, title.height));
  const columnWidth = evenCeil(Math.max(...headerWidths, ...chips.flat().map(chip => chip.width), ...labels.filter(Boolean).map(label => Math.max(faceSize, label.width)), missing?.width || 0) + treatment.padding * 2 + shadow);
  const headerHeight = Math.max(...headerHeights);
  const chipsHeight = Math.max(...chips.map(list => list.reduce((sum, chip) => sum + chip.height, 0) + COLUMN.chipGap * (list.length - 1)));
  const cardHeight = evenCeil(treatment.padding * 2 + headerHeight + treatment.gap + chipsHeight + shadow);
  const columns = stages.map((_, index) => ({ left: gutter + treatment.padding + index * (columnWidth + treatment.gap), center: gutter + treatment.padding + index * (columnWidth + treatment.gap) + (columnWidth - shadow) / 2 }));
  const width = columns.at(-1).left + columnWidth + treatment.padding;
  const stageHeight = cardHeight + treatment.padding * 2;
  const chipTop = treatment.padding * 2 + headerHeight + treatment.gap;
  let band;
  let height = stageHeight;
  if (hasFeelings) {
    const top = stageHeight + treatment.gap;
    const upperReach = faceSize / 2;
    const lowerReach = faceSize / 2 + OBSERVATION.labelGap + Math.max(...labels.filter(Boolean).map(label => label.height));
    const levelStep = evenCeil(upperReach + lowerReach + treatment.gap);
    const highestY = top + treatment.padding + ordinal.height + treatment.gap + upperReach;
    const levelY = level => highestY + (4 - level) * levelStep;
    const bottom = levelY(0) + lowerReach + treatment.padding;
    const points = stages.map((stage, index) => labels[index] ? { index, feeling: FEELINGS[stage.feeling], x: columns[index].center, y: levelY(FEELINGS[stage.feeling].level), label: labels[index], halfWidth: Math.max(faceSize, labels[index].width) / 2 } : undefined);
    const links = points.slice(1).flatMap((point, index) => point && points[index] ? [{ from: index, to: index + 1, startX: points[index].x + faceSize / 2 + OBSERVATION.clearance, endX: point.x - faceSize / 2 - OBSERVATION.clearance, x1: points[index].x + points[index].halfWidth + OBSERVATION.clearance, y1: points[index].y, x2: point.x - point.halfWidth - OBSERVATION.clearance, y2: point.y }] : []);
    band = { top, height: bottom - top, points, links, scale: scale.map(level => ({ ...level, y: levelY(level.level) })), ordinal, missing, missingLabel, missingTop: bottom + treatment.gap, levelStep, upperReach, lowerReach };
    height = hasMissing ? band.missingTop + missing.height : bottom;
  }
  return { width, height, columns, columnWidth, titles, chips, headerHeight, headerHeights, chipTop, cardHeight, stageHeight, band, treatment, iconSize, faceSize, shadow, gutter };
}

function StageColumn({ stage, index, layout, color }) {
  const { treatment, columnWidth, cardHeight, iconSize } = layout;
  const { left, center } = layout.columns[index];
  const top = treatment.padding;
  const title = layout.titles[index];
  const contentTop = top + treatment.padding + (layout.headerHeight - layout.headerHeights[index]) / 2;
  let chipY = layout.chipTop;
  return <StyleCard x={left} y={top} width={columnWidth} height={cardHeight} color={color} treatment={treatment}>
    <Badge icon={stage.icon} size={treatment.icon} x={treatment.centered ? center - iconSize / 2 : left + treatment.padding} y={roundCoordinate(treatment.centered ? contentTop : top + treatment.padding + (layout.headerHeight - iconSize) / 2)} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={color} />
    <TitleBlock titleBlock={title} x={treatment.centered ? center : left + treatment.padding + iconSize + treatment.gap} y={roundCoordinate(treatment.centered ? contentTop + iconSize + treatment.gap : top + treatment.padding + (layout.headerHeight - title.height) / 2)} anchor={treatment.centered ? "middle" : "start"} />
    {layout.chips[index].map((chip, i) => {
      const y = chipY;
      chipY += chip.height + COLUMN.chipGap;
      return <Pill key={i} pill={chip} x={treatment.centered ? center - chip.width / 2 : left + treatment.padding} y={y} color={color} variant="outline" />;
    })}
  </StyleCard>;
}

function EmotionBand({ layout }) {
  const theme = useTheme();
  const { band, treatment, faceSize } = layout;
  return <g>
    <Surface x={0} y={band.top} width={layout.width} height={band.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <Pill pill={band.ordinal} x={treatment.padding} y={band.top + treatment.padding} color={theme.colors.muted} variant="outline" />
    {band.scale.map(level => <Pill key={level.level} pill={level.pill} x={treatment.padding} y={level.y - level.pill.height / 2} color={theme.colors.muted} variant="outline" />)}
    {band.links.map(link => <g key={link.from}>
      {link.startX < link.x1 && <Connector x1={link.startX} y1={link.y1} x2={link.x1} y2={link.y1} lineWidth={treatment.lineWidth} dash={treatment.dash} />}
      <Connector x1={link.x1} y1={link.y1} x2={link.x2} y2={link.y2} route="curve" orientation="horizontal" lineWidth={treatment.lineWidth} dash={treatment.dash} />
      {link.x2 < link.endX && <Connector x1={link.x2} y1={link.y2} x2={link.endX} y2={link.y2} lineWidth={treatment.lineWidth} dash={treatment.dash} />}
    </g>)}
    {band.points.map((point, index) => point ? <g key={index}>
      <Badge icon={point.feeling.icon} size={OBSERVATION.face} x={point.x - faceSize / 2} y={point.y - faceSize / 2} radius="full" shell={treatment.shell} color={point.feeling.tone} />
      <Pill pill={point.label} x={point.x - point.label.width / 2} y={point.y + faceSize / 2 + OBSERVATION.labelGap} color={point.feeling.tone} variant="outline" />
    </g> : null)}
    {band.missing && <g>
      <Pill pill={band.missingLabel} x={treatment.padding} y={band.missingTop} color={theme.colors.muted} variant="outline" />
      {band.points.map((point, index) => point ? null : <Pill key={index} pill={band.missing} x={layout.columns[index].center - band.missing.width / 2} y={band.missingTop} color={theme.colors.muted} variant="outline" />)}
    </g>}
  </g>;
}

export function JourneyBody({ stages, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(stages.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    <Surface x={layout.gutter} y={0} width={layout.width - layout.gutter} height={layout.stageHeight} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {stages.map((stage, index) => <StageColumn key={index} stage={stage} index={index} layout={layout} color={colors[index]} />)}
    {layout.band && <EmotionBand layout={layout} />}
  </g>;
}
