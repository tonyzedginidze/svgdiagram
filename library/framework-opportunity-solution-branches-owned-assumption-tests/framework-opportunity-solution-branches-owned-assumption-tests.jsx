import React from "react";
import {
  Connector, Divider, StyleCard, StyleShape, Surface, TextLines, TYPE_SCALE,
  cardShadowReach, evenCeil, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// A branch enclosure keeps each opportunity's solutions and their exact assumption tests together.
const TREE = Object.freeze({ goalWidth: 142, opportunityWidth: 162, solutionWidth: 168, testWidth: 192, padding: 18, gap: 24 });

export function layoutOpportunityTests(parameters, measureText, options) {
  const treatment = styleGeometry({ ...options, cardFill: "tinted" });
  const neutral = styleGeometry({ ...options, cardFill: "neutral" });
  const padding = TREE.padding + treatment.spacing * 2;
  const text = styleText(options);
  const heading = wrapEyebrow(parameters.subjectLabel, { maxWidth: TREE.goalWidth, wordCap: 24 * TYPE_SCALE.eyebrow.size, measureText });
  const goal = wrapLines(parameters.goal, { maxWidth: TREE.goalWidth, wordCap: 48 * text.title.size, style: text.title, measureText });
  const headings = parameters.columns.map((column, index) => wrapEyebrow(column, { maxWidth: [TREE.opportunityWidth, TREE.solutionWidth, TREE.testWidth][index], wordCap: 24 * TYPE_SCALE.eyebrow.size, measureText }));
  const groups = parameters.opportunities.map(opportunity => ({
    title: wrapLines(opportunity.title, { maxWidth: TREE.opportunityWidth, wordCap: 42 * text.title.size, style: text.title, measureText }),
    rows: parameters.solutions.filter(solution => solution.group === opportunity.id).map(solution => {
      const experiment = parameters.experiments.find(test => test.group === solution.id);
      return {
        solution: wrapLines(solution.title, { maxWidth: TREE.solutionWidth, wordCap: 42 * text.title.size, style: text.title, measureText }),
        method: wrapLines(experiment.title, { maxWidth: TREE.testWidth, wordCap: 32 * TYPE_SCALE.smallStrong.size, style: TYPE_SCALE.smallStrong, measureText }),
        assumption: wrapLines(experiment.description, { maxWidth: TREE.testWidth, wordCap: 64 * TYPE_SCALE.small.size, style: TYPE_SCALE.small, measureText }),
      };
    }),
  }));
  const goalWidth = evenCeil(Math.max(TREE.goalWidth, heading.width, goal.width) + padding * 2);
  const opportunityWidth = evenCeil(Math.max(TREE.opportunityWidth, headings[0].width, ...groups.map(group => group.title.width)) + padding * 2);
  const solutionWidth = evenCeil(Math.max(TREE.solutionWidth, headings[1].width, ...groups.flatMap(group => group.rows.map(row => row.solution.width))) + padding * 2);
  const testWidth = evenCeil(Math.max(TREE.testWidth, headings[2].width, ...groups.flatMap(group => group.rows.flatMap(row => [row.method.width, row.assumption.width]))) + padding * 2);
  const rowHeight = evenCeil(Math.max(...groups.flatMap(group => group.rows.map(row => Math.max(row.solution.height, row.method.height + row.assumption.height + 8)))) + padding * 2);
  const headerHeight = Math.max(...headings.map(block => block.height)) + padding * 2;
  let y = headerHeight;
  groups.forEach(group => {
    group.y = y;
    group.height = Math.max(rowHeight * group.rows.length, group.title.height + padding * 2);
    group.rows.forEach((row, index) => { row.y = group.y + index * rowHeight; });
    y += group.height + TREE.gap;
  });
  const opportunityX = goalWidth + TREE.gap;
  const solutionX = opportunityX + opportunityWidth + TREE.gap;
  const testX = solutionX + solutionWidth + TREE.gap;
  const contentWidth = testX + testWidth;
  const shadowReach = cardShadowReach(options);
  return { treatment, neutral, padding, heading, goal, headings, groups, goalWidth, opportunityWidth, solutionWidth, testWidth, rowHeight, opportunityX, solutionX, testX, contentWidth, width: contentWidth + shadowReach, height: y - TREE.gap + shadowReach, headerHeight };
}

export function OpportunityTestsBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const { padding, opportunityX, opportunityWidth, solutionX, solutionWidth, testX, testWidth, rowHeight } = layout;
  const goalHeight = layout.heading.height + layout.goal.height + padding * 2 + 8;
  const goalY = layout.headerHeight + (layout.height - layout.headerHeight - goalHeight) / 2;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} />
    {layout.headings.map((heading, index) => <TextLines key={index} textLines={heading} x={[opportunityX, solutionX, testX][index] + padding} y={padding} textColor={theme.colors.muted} />)}
    {layout.groups.map((group, index) => {
      const middle = group.y + group.height / 2;
      return <g key={index}>
        <Connector route="elbow" orientation="horizontal" x1={layout.goalWidth} y1={goalY + goalHeight / 2} x2={opportunityX} y2={middle} />
        <StyleShape points={[[opportunityX, group.y], [opportunityX + opportunityWidth, group.y], [solutionX, group.y + 12], [layout.contentWidth, group.y + 12], [layout.contentWidth, group.y + group.height - 12], [solutionX, group.y + group.height - 12], [opportunityX + opportunityWidth, group.y + group.height], [opportunityX, group.y + group.height]]} color={accent} treatment={layout.treatment}>
          <TextLines textLines={group.title} x={opportunityX + padding} y={middle - group.title.height / 2} />
          {group.rows.map((row, rowIndex) => <AssumptionText key={rowIndex} row={row} x={testX + padding} rowHeight={rowHeight} />)}
        </StyleShape>
        {group.rows.map((row, rowIndex) => <g key={rowIndex}>
          <StyleCard x={solutionX} y={row.y + 12} width={solutionWidth} height={rowHeight - 24} treatment={layout.neutral}><TextLines textLines={row.solution} x={solutionX + padding} y={row.y + (rowHeight - row.solution.height) / 2} /></StyleCard>
          <Connector x1={solutionX + solutionWidth} y1={row.y + rowHeight / 2} x2={testX} y2={row.y + rowHeight / 2} />
          {rowIndex > 0 && <Divider x={testX + padding} y={row.y} length={testWidth - padding * 2} />}
        </g>)}
      </g>;
    })}
    <StyleCard x={0} y={goalY} width={layout.goalWidth} height={goalHeight} treatment={layout.neutral}><GoalText layout={layout} y={goalY} /></StyleCard>
  </g>;
}

function AssumptionText({ row, x, rowHeight }) {
  const { colors } = useTheme();
  const y = row.y + (rowHeight - row.method.height - row.assumption.height - 8) / 2;
  return <g>
    <TextLines textLines={row.method} x={x} y={y} />
    <TextLines textLines={row.assumption} x={x} y={y + row.method.height + 8} textColor={colors.muted} />
  </g>;
}

function GoalText({ layout, y }) {
  const { colors } = useTheme();
  return <g>
    <TextLines textLines={layout.heading} x={layout.padding} y={y + layout.padding} textColor={colors.muted} />
    <TextLines textLines={layout.goal} x={layout.padding} y={y + layout.padding + layout.heading.height + 8} />
  </g>;
}
