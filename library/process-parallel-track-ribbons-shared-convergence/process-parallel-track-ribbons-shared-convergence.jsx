import React from "react";
import { englishLabels, BADGE_SIZES, Badge, Connector, StyleCard, StyleShape, Surface, TextLines, TitleBlock, TYPE_SCALE, cardShadowReach, evenCeil, itemColors, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock } from "svgdiagram-ai/kit";

// Each track is one continuous ribbon whose point feeds a routed channel into the shared convergence card.
const WORK = Object.freeze({ stepWidth: 164, wordCap: 280, headingWidth: 360, channelWidth: 122, targetWidth: 176, point: 28, rowGap: 42, divider: 3, entryShares: [0.25, 0.75] });
// Straight run between the channel's bend and the card, so the arrowhead clears the rounded corner.
const ENTRY = Object.freeze({ run: 36 });

export function layoutConvergingTracks(tracks, steps, subject, edges, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options), { padding, gap, textScale } = treatment;
  const reach = cardShadowReach(options);
  const badgeSize = BADGE_SIZES[treatment.icon].badgeSize;
  const rows = tracks.map((track, index) => {
    const members = steps.filter(step => step.group === track.id);
    return {
      heading: wrapLines(track.title, { maxWidth: WORK.headingWidth, wordCap: WORK.wordCap * textScale, style: style.title, measureText }),
      steps: members.map((step, stepIndex) => wrapTitleBlock({ ...step, eyebrow: String(stepIndex + 1).padStart(2, "0") }, { maxWidth: WORK.stepWidth * textScale, wordCap: WORK.wordCap * textScale, measureText, style })),
      contribution: wrapLines(edges[index].label, { maxWidth: WORK.channelWidth, wordCap: WORK.wordCap, style: TYPE_SCALE.smallStrong, measureText }),
    };
  });
  const target = wrapTitleBlock({ ...subject, eyebrow: localize("Both tracks feed") }, { maxWidth: WORK.targetWidth * textScale, wordCap: WORK.wordCap * textScale, measureText, style });
  const stepInner = evenCeil(Math.max(WORK.stepWidth * textScale, ...rows.flatMap(row => row.steps.map(step => step.width))));
  const stepWidth = stepInner + padding * 2 + gap;
  const stepHeight = evenCeil(Math.max(...rows.flatMap(row => row.steps.map(step => step.height))) + padding * 2);
  const headingHeight = evenCeil(Math.max(badgeSize, ...rows.map(row => row.heading.height)) + gap);
  const trackWidth = Math.max(...rows.map(row => row.steps.length)) * stepWidth + WORK.point + reach;
  const channelWidth = evenCeil(Math.max(WORK.channelWidth, ...rows.map(row => row.contribution.width)) + padding * 2 + ENTRY.run);
  const targetInner = evenCeil(Math.max(WORK.targetWidth * textScale, target.width, badgeSize));
  const targetWidth = targetInner + padding * 2;
  const targetHeight = evenCeil(badgeSize + gap + target.height + padding * 2);
  const rowPitch = headingHeight + stepHeight + reach + Math.max(WORK.rowGap, gap * 2 + Math.max(...rows.map(row => row.contribution.height)) * 2);
  rows.forEach((row, index) => {
    row.headingY = padding + index * rowPitch;
    row.y = row.headingY + headingHeight;
    row.centerY = row.y + stepHeight / 2;
    row.endX = padding + row.steps.length * stepWidth + WORK.point;
  });
  const targetX = padding + trackWidth + channelWidth;
  const targetY = Math.max(padding, (rows[0].centerY + rows[1].centerY) / 2 - targetHeight / 2);
  const width = targetX + targetWidth + reach + padding;
  const height = Math.max(rows.at(-1).y + stepHeight, targetY + targetHeight) + reach + padding;
  const bendX = targetX - ENTRY.run;
  rows.forEach((row, index) => {
    const entryY = targetY + targetHeight * WORK.entryShares[index];
    row.route = [[row.endX + reach, row.centerY], [bendX, row.centerY], [bendX, entryY], [targetX, entryY]];
    row.labelX = targetX - channelWidth + (channelWidth - ENTRY.run - row.contribution.width) / 2;
    row.labelY = row.centerY + (index === 0 ? -row.contribution.height - gap : gap);
  });
  return { width, height, treatment, rows, badgeSize, stepWidth, stepInner, stepHeight, target, targetX, targetY, targetWidth, targetInner, targetHeight };
}

export function ConvergingTracksBody({ layout, tracks, subject, options }) {
  const theme = useTheme();
  const { treatment } = layout, { padding, gap, centered } = treatment;
  const accent = options.accent ?? theme.colors.accent;
  const colors = itemColors(tracks.length, { ...options, accent, palette: options.palette || theme.colors.palette });
  const badge = { size: treatment.icon, shape: treatment.iconShape, radius: treatment.iconRadius, shell: treatment.shell };
  const line = { lineWidth: treatment.lineWidth, dash: treatment.dash };
  const targetTextX = centered ? layout.targetX + layout.targetWidth / 2 : layout.targetX + padding;
  const anchor = centered ? "middle" : "start";
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} />
    {layout.rows.map((row, index) => <g key={index} data-track={tracks[index].id}>
      <Badge icon={tracks[index].icon} {...badge} x={padding} y={row.headingY} color={colors[index]} />
      <TextLines textLines={row.heading} x={padding + layout.badgeSize + gap} y={row.headingY + (layout.badgeSize - row.heading.height) / 2} />
      <StyleShape points={[[padding, row.y], [row.endX - WORK.point, row.y], [row.endX, row.centerY], [row.endX - WORK.point, row.y + layout.stepHeight], [padding, row.y + layout.stepHeight]]} color={colors[index]} treatment={treatment}>
        {row.steps.map((step, stepIndex) => {
          const x = padding + stepIndex * layout.stepWidth;
          const textX = centered ? x + padding + layout.stepInner / 2 : x + padding;
          return <g key={stepIndex}>
            <TitleBlock titleBlock={step} x={textX} y={row.y + padding} anchor={anchor} />
            {stepIndex > 0 && <Connector x1={x + WORK.divider} y1={row.y + padding} x2={x - WORK.divider} y2={row.y + layout.stepHeight - padding} lineWidth={1} />}
          </g>;
        })}
      </StyleShape>
      <Connector points={row.route} route="orthogonal" {...line} head headStyle="open" />
      <TextLines textLines={row.contribution} x={row.labelX} y={row.labelY} textColor={theme.colors.muted} />
    </g>)}
    <StyleCard x={layout.targetX} y={layout.targetY} width={layout.targetWidth} height={layout.targetHeight} color={accent} treatment={treatment}>
      <Badge icon={subject.icon} {...badge} x={centered ? targetTextX - layout.badgeSize / 2 : targetTextX} y={layout.targetY + padding} color={accent} />
      <TitleBlock titleBlock={layout.target} x={targetTextX} y={layout.targetY + padding + layout.badgeSize + gap} anchor={anchor} />
    </StyleCard>
  </g>;
}
