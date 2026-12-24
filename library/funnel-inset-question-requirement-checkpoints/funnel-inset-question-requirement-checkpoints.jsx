import React from "react";
import { englishLabels, Connector, Marker, StyleCard, StyleShape, TextLines, TitleBlock, TYPE_SCALE, cardShadowReach, evenCeil, itemColors, roundCoordinate, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines, wrapTitleBlock } from "svgdiagram-ai/kit";

// The taper expresses qualitative stage order; inset seams occupy the exact adjacent boundaries.
const FUNNEL = Object.freeze({ axis: 170, topRadius: 154, bottomRadius: 116, labelWidth: 202, objectiveX: 384, objectiveWidth: 278, stageHeight: 74, seamX: 36, questionWidth: 254, requirementGap: 66, leaderGap: 10, arrowStart: 52, arrowEnd: 16, objectiveClearance: 42, noteWidth: 620 });
const WORD_CAP = Object.freeze({ title: 280, question: 330, objective: 380 });

export function layoutCheckpointFunnel(stages, edges, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options), { padding, gap, textScale } = treatment;
  const titles = stages.map(stage => wrapTitleBlock({ title: stage.title }, { maxWidth: FUNNEL.labelWidth * textScale, wordCap: WORD_CAP.title * textScale, measureText, style }));
  const objectives = stages.map(stage => wrapLines(stage.description, { maxWidth: FUNNEL.objectiveWidth, wordCap: WORD_CAP.objective, style: TYPE_SCALE.body, measureText }));
  const questions = edges.map(edge => wrapTitleBlock({ eyebrow: localize("Question"), title: edge.label }, { maxWidth: FUNNEL.questionWidth * textScale, wordCap: WORD_CAP.question * textScale, measureText, style }));
  const requirements = edges.map(edge => wrapTitleBlock({ eyebrow: localize("Requirement to advance"), title: edge.description }, { maxWidth: FUNNEL.objectiveWidth, wordCap: WORD_CAP.objective, style: { title: TYPE_SCALE.body }, measureText }));
  const headers = [localize("Stage"), localize("Objective")].map(label => wrapEyebrow(label, { maxWidth: FUNNEL.objectiveWidth, measureText }));
  const note = wrapLines(localize("Schematic shape; requirements shown, not completion."), { maxWidth: FUNNEL.noteWidth, style: TYPE_SCALE.small, measureText });
  const reach = cardShadowReach(options);
  const radius = evenCeil(Math.max(FUNNEL.bottomRadius, ...titles.map(block => block.width / 2 + padding)));
  const topRadius = radius + FUNNEL.topRadius - FUNNEL.bottomRadius;
  const axis = Math.max(FUNNEL.axis, topRadius + padding);
  const seamPadding = padding;
  const questionWidth = Math.max(FUNNEL.questionWidth * textScale, ...questions.map(block => block.width));
  const objectiveX = evenCeil(Math.max(FUNNEL.objectiveX, axis + topRadius + FUNNEL.objectiveClearance, FUNNEL.seamX + seamPadding + questionWidth + FUNNEL.requirementGap));
  const columnWidth = Math.max(FUNNEL.objectiveWidth, ...requirements.map(block => block.width), ...objectives.map(block => block.width));
  const seamWidth = evenCeil(objectiveX + columnWidth + seamPadding - FUNNEL.seamX);
  const width = evenCeil(FUNNEL.seamX + seamWidth + reach + padding);
  const headerHeight = Math.max(...headers.map(block => block.height));
  const stageHeight = evenCeil(Math.max(FUNNEL.stageHeight, ...titles.map(block => block.height + padding * 2), ...objectives.map(block => block.height + padding * 2)));
  const seamHeight = evenCeil(Math.max(...questions.map(block => block.height), ...requirements.map(block => block.height)) + seamPadding * 2);
  const top = headerHeight + gap;
  const funnelHeight = stages.length * stageHeight + edges.length * seamHeight;
  const radiusAt = y => roundCoordinate(topRadius - (y - top) / funnelHeight * (topRadius - radius));
  const bands = titles.map((title, i) => {
    const y = top + i * (stageHeight + seamHeight);
    return { y, center: y + stageHeight / 2, title, objective: objectives[i], edge: axis + radiusAt(y + stageHeight / 2), points: [[axis - radiusAt(y), y], [axis + radiusAt(y), y], [axis + radiusAt(y + stageHeight), y + stageHeight], [axis - radiusAt(y + stageHeight), y + stageHeight]] };
  });
  const seams = questions.map((question, i) => ({ y: bands[i].y + stageHeight, center: bands[i].y + stageHeight + seamHeight / 2, question, requirement: requirements[i] }));
  const noteY = top + funnelHeight + reach + gap;
  return { width, height: evenCeil(noteY + note.height), treatment, axis, objectiveX, headers, stageHeight, seamHeight, seamWidth, seamPadding, bands, seams, note, noteY };
}

export function CheckpointFunnelBody({ layout, options }) {
  const theme = useTheme();
  const { treatment } = layout;
  const colors = itemColors(layout.bands.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette || theme.colors.palette });
  const line = { lineWidth: treatment.lineWidth, dash: treatment.dash };
  return <g>
    <TextLines textLines={layout.headers[0]} x={layout.axis} y={0} anchor="middle" textColor={theme.colors.muted} />
    <TextLines textLines={layout.headers[1]} x={layout.objectiveX} y={0} textColor={theme.colors.muted} />
    {layout.seams.map((seam, i) => <g key={i} data-checkpoint={i}>
      <StyleCard x={FUNNEL.seamX} y={seam.y} width={layout.seamWidth} height={layout.seamHeight} color={colors[i]} treatment={treatment}>
        <TitleBlock titleBlock={seam.question} x={FUNNEL.seamX + layout.seamPadding} y={roundCoordinate(seam.center - seam.question.height / 2)} />
        <Connector x1={layout.objectiveX - FUNNEL.arrowStart} y1={seam.center} x2={layout.objectiveX - FUNNEL.arrowEnd} y2={seam.center} {...line} head headStyle="open" />
        <TitleBlock titleBlock={seam.requirement} x={layout.objectiveX} y={roundCoordinate(seam.center - seam.requirement.height / 2)} />
      </StyleCard>
    </g>)}
    {layout.bands.map((band, i) => <g key={i} data-stage={i}>
      <StyleShape points={band.points} color={colors[i]} treatment={treatment}>
        <TitleBlock titleBlock={band.title} x={layout.axis} y={roundCoordinate(band.center - band.title.height / 2)} anchor="middle" />
      </StyleShape>
      <Connector x1={band.edge + FUNNEL.leaderGap} y1={band.center} x2={layout.objectiveX - FUNNEL.leaderGap - 2} y2={band.center} {...line} />
      <TextLines textLines={band.objective} x={layout.objectiveX} y={roundCoordinate(band.center - band.objective.height / 2)} />
    </g>)}
    {layout.seams.map((seam, i) => <Marker key={i} x={layout.axis} y={seam.y + layout.seamHeight} size="sm" color={colors[i + 1]} />)}
    <TextLines textLines={layout.note} x={FUNNEL.seamX} y={layout.noteY} textColor={theme.colors.muted} />
  </g>;
}
