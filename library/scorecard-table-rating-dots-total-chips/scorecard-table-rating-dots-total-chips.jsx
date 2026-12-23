import React from "react";
import {
  Divider, Pill, Rating, StyleCard, TextLines, TitleBlock, accentPaint, evenCeil, measurePill,
  ratingDimensions, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

export const SCORE_MAX_LIMITS = Object.freeze({ min: 3, max: 5 });
// Candidate names and descriptions share a measured column that can widen for compound words.
const CANDIDATE = Object.freeze({ minWidth: 120, maxWidth: 220, wordCap: 360 });
// Criteria share one column width and all candidates share one row pitch.
const TABLE = Object.freeze({ criterionWidth: 104, wordCap: 280, rowPadding: 12 });

export function layoutScorecard({ candidateLabel, criteria, scoreMax, candidates, totals }, measureText, options, label) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const names = candidates.map(({ name, description }) => wrapTitleBlock({ title: name, description }, { maxWidth: CANDIDATE.maxWidth, wordCap: CANDIDATE.wordCap * treatment.textScale, measureText, style }));
  const header = (text, maxWidth) => wrapLines(text, { style: style.title, maxWidth, wordCap: TABLE.wordCap * treatment.textScale, measureText });
  const headers = criteria.map((text) => header(text, TABLE.criterionWidth));
  const candidateHeader = header(candidateLabel, CANDIDATE.maxWidth);
  const totalHeader = totals ? header(label("Total"), TABLE.criterionWidth) : null;
  const sums = candidates.map(({ scores }) => scores.reduce((sum, value) => sum + value, 0));
  const chips = totals ? sums.map((value) => measurePill(`${value}/${scoreMax * criteria.length}`, { measureText })) : null;
  const dots = ratingDimensions(scoreMax);
  const candidateWidth = evenCeil(Math.max(CANDIDATE.minWidth, candidateHeader.width, ...names.map(({ width }) => width)));
  const criterionWidth = evenCeil(Math.max(dots.width, ...headers.map(({ width }) => width)));
  const totalWidth = chips ? evenCeil(Math.max(totalHeader.width, ...chips.map(({ width }) => width))) : 0;
  const criteriaX = treatment.padding + candidateWidth + treatment.gap;
  const totalX = criteriaX + criteria.length * (criterionWidth + treatment.gap);
  const width = (chips ? totalX + totalWidth : totalX - treatment.gap) + treatment.padding;
  const headerHeight = Math.max(candidateHeader.height, totalHeader?.height ?? 0, ...headers.map(({ height }) => height));
  const headerRule = treatment.padding + headerHeight + treatment.gap;
  const rowHeight = evenCeil(Math.max(dots.height, ...names.map(({ height }) => height), ...(chips ?? []).map(({ height }) => height)) + TABLE.rowPadding * 2 + treatment.spacing * 2);
  const rows = candidates.map((_, index) => ({ top: headerRule + index * rowHeight, center: headerRule + index * rowHeight + rowHeight / 2, name: names[index], chip: chips?.[index], best: sums[index] === Math.max(...sums) }));
  return { treatment, width, height: headerRule + rows.length * rowHeight + treatment.padding, headerHeight, headerRule, candidateHeader, headers, totalHeader, candidateWidth, criteriaX, criterionWidth, totalX, totalWidth, rowHeight, rows, dots };
}

export function ScorecardBody({ candidates, scoreMax, layout, options }) {
  const theme = useTheme();
  const { treatment, headers, criteriaX, criterionWidth } = layout;
  const accent = options.accent || theme.colors.accent;
  const ratingColor = accentPaint(accent, "outline", theme).icon;
  const center = (index) => criteriaX + index * (criterionWidth + treatment.gap) + criterionWidth / 2;
  const top = (block) => treatment.padding + (layout.headerHeight - block.height) / 2;
  return <StyleCard x={0} y={0} width={layout.width} height={layout.height} treatment={treatment}>
    <TextLines textLines={layout.candidateHeader} x={treatment.padding} y={top(layout.candidateHeader)} />
    {headers.map((block, index) => <TextLines key={index} textLines={block} x={treatment.centered ? center(index) : center(index) - criterionWidth / 2} y={top(block)} anchor={treatment.centered ? "middle" : "start"} />)}
    {layout.totalHeader && <TextLines textLines={layout.totalHeader} x={layout.totalX + layout.totalWidth / 2} y={top(layout.totalHeader)} anchor="middle" />}
    {candidates.map((candidate, index) => {
      const row = layout.rows[index];
      return <g key={index}>
        <Divider x={treatment.padding} y={row.top} length={layout.width - treatment.padding * 2} />
        <TitleBlock titleBlock={row.name} x={treatment.padding} y={row.center - row.name.height / 2} />
        {candidate.scores.map((score, column) => <Rating key={column} score={score} scale={scoreMax} x={treatment.centered ? center(column) - layout.dots.width / 2 : center(column) - criterionWidth / 2} y={row.center - layout.dots.height / 2} color={ratingColor} emptyStyle="outline" />)}
        {row.chip && <Pill pill={row.chip} x={layout.totalX + (layout.totalWidth - row.chip.width) / 2} y={row.center - row.chip.height / 2} color={accent} variant={row.best ? "solid" : "tint"} />}
      </g>;
    })}
  </StyleCard>;
}
