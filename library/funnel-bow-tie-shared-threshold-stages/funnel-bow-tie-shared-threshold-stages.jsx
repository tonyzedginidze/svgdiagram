import React from "react";
import { BADGE_SIZES, Badge, Connector, StyleCard, StyleShape, Surface, TextLines, TitleBlock, TYPE_SCALE, cardShadowReach, evenCeil, roundCoordinate, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines, wrapTitleBlock } from "svgdiagram-ai/kit";

const BAND = Object.freeze({ innerWidth: 114, wordCap: 300, seam: 5, outerHeight: 228, middleHeight: 176, neckHeight: 124, directionRun: 30, directionGap: 12 });
const THRESHOLD = Object.freeze({ innerWidth: 124, wordCap: 300, gap: 10 });
const PHASE = Object.freeze({ arrowGap: 14, arrowRun: 34, noteWidth: 400 });

export function layoutBowTie(groups, stages, subject, footnote, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options), { padding, gap, textScale } = treatment;
  const reach = cardShadowReach(options);
  const blocks = stages.map(stage => wrapTitleBlock(stage, { maxWidth: BAND.innerWidth * textScale, wordCap: BAND.wordCap * textScale, measureText, style }));
  const subjectBlock = wrapTitleBlock(subject, { maxWidth: THRESHOLD.innerWidth * textScale, wordCap: THRESHOLD.wordCap * textScale, measureText, style });
  const headings = groups.map(group => wrapEyebrow(group.title, { maxWidth: BAND.innerWidth * 2 + padding * 2, measureText }));
  const note = wrapLines(footnote, { maxWidth: PHASE.noteWidth, measureText, style: TYPE_SCALE.small });
  const badgeSize = BADGE_SIZES[treatment.icon].badgeSize;
  const bandWidth = evenCeil(Math.max(BAND.innerWidth * textScale, ...blocks.map(block => block.width)) + padding * 2);
  const thresholdWidth = evenCeil(Math.max(THRESHOLD.innerWidth * textScale, subjectBlock.width, badgeSize) + padding * 2);
  const thresholdHeight = evenCeil(badgeSize + gap + subjectBlock.height + padding * 2);
  const neckHeight = evenCeil(Math.max(BAND.neckHeight, ...blocks.map(block => block.height + BAND.directionGap + padding * 2)));
  const middleHeight = neckHeight + BAND.middleHeight - BAND.neckHeight;
  const outerHeight = neckHeight + BAND.outerHeight - BAND.neckHeight;
  const top = Math.max(...headings.map(block => block.height)) + gap;
  const centerY = evenCeil(top + Math.max(outerHeight, thresholdHeight) / 2);
  const inset = padding + reach;
  const thresholdX = inset + bandWidth * 2 + BAND.seam * 2 + THRESHOLD.gap;
  const rightX = thresholdX + thresholdWidth + THRESHOLD.gap + BAND.seam;
  const bands = blocks.map((block, index) => {
    const x = index < 2 ? inset + index * (bandWidth + BAND.seam) : rightX + (index - 2) * (bandWidth + BAND.seam);
    const [leftHeight, rightHeight] = [[outerHeight, middleHeight], [middleHeight, neckHeight], [neckHeight, middleHeight], [middleHeight, outerHeight]][index];
    const textY = centerY - (block.height + BAND.directionGap + padding / 2) / 2;
    return { block, x, centerX: x + bandWidth / 2, textY: roundCoordinate(textY), directionY: roundCoordinate(textY + block.height + BAND.directionGap), points: [[x, centerY - leftHeight / 2], [x + bandWidth, centerY - rightHeight / 2], [x + bandWidth, centerY + rightHeight / 2], [x, centerY + leftHeight / 2]] };
  });
  const phases = headings.map((block, index) => {
    const x = index === 0 ? inset : rightX;
    return { block, x, arrowX: x + block.width + PHASE.arrowGap, arrowY: block.height / 2 };
  });
  const thresholdY = centerY - thresholdHeight / 2;
  const noteY = centerY + Math.max(outerHeight, thresholdHeight) / 2 + reach + gap;
  const width = evenCeil(rightX + bandWidth * 2 + BAND.seam + reach + padding);
  return { width, height: evenCeil(noteY + note.height + padding), treatment, bands, phases, bandWidth, centerY, thresholdX, thresholdY, thresholdWidth, thresholdHeight, subjectBlock, badgeSize, note, noteY };
}

export function BowTieBody({ layout, subject, options }) {
  const theme = useTheme();
  const { treatment } = layout, { padding, gap } = treatment;
  const accent = options.accent ?? theme.colors.accent;
  const line = { lineWidth: treatment.lineWidth, dash: treatment.dash };
  const thresholdCenter = layout.thresholdX + layout.thresholdWidth / 2;
  return <g>
    {layout.phases.map((phase, index) => <g key={index}>
      <Surface x={phase.x - 4} y={-2} width={phase.block.width + PHASE.arrowGap + PHASE.arrowRun + 8} height={phase.block.height + 4} border={false} />
      <TextLines textLines={phase.block} x={phase.x} y={0} textColor={theme.colors.muted} />
      <Connector x1={phase.arrowX} y1={phase.arrowY} x2={phase.arrowX + PHASE.arrowRun} y2={phase.arrowY} {...line} head headStyle="open" />
    </g>)}
    {layout.bands.map((band, index) => <StyleShape key={index} points={band.points} color={accent} treatment={treatment}>
      <TitleBlock titleBlock={band.block} x={band.centerX} y={band.textY} anchor="middle" />
      <Connector x1={band.centerX - BAND.directionRun / 2} y1={band.directionY} x2={band.centerX + BAND.directionRun / 2} y2={band.directionY} {...line} head headStyle="open" />
    </StyleShape>)}
    <Connector x1={layout.bands[1].x + layout.bandWidth} y1={layout.centerY} x2={layout.thresholdX} y2={layout.centerY} {...line} />
    <Connector x1={layout.thresholdX + layout.thresholdWidth} y1={layout.centerY} x2={layout.bands[2].x} y2={layout.centerY} {...line} />
    <StyleCard x={layout.thresholdX} y={layout.thresholdY} width={layout.thresholdWidth} height={layout.thresholdHeight} color={accent} treatment={treatment}>
      <Badge icon={subject.icon} size={treatment.icon} shape={treatment.iconShape} radius={treatment.iconRadius} shell={treatment.shell} x={thresholdCenter - layout.badgeSize / 2} y={layout.thresholdY + padding} color={accent} />
      <TitleBlock titleBlock={layout.subjectBlock} x={thresholdCenter} y={layout.thresholdY + padding + layout.badgeSize + gap} anchor="middle" />
    </StyleCard>
    <Surface x={layout.width / 2 - layout.note.width / 2 - 4} y={layout.noteY - 2} width={layout.note.width + 8} height={layout.note.height + 4} border={false} />
    <TextLines textLines={layout.note} x={layout.width / 2} y={layout.noteY} anchor="middle" textColor={theme.colors.muted} />
  </g>;
}
