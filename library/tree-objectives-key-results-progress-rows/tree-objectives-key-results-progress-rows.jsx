import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, PROGRESS_BAR_SIZES, Pill, ProgressBar, STATUS_TONES, StyleCard, Surface, TYPE_SCALE, TextLines,
  TitleBlock, amountFormatter, cardShadowReach, evenCeil, itemColors, measureBadgeLabel, measureLines, measurePill, measureProgressLabel,
  styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The goal card spans the indented objective column; a rail drops from it to every objective.
const GOAL = Object.freeze({ maxTextWidth: 300, wordCap: 400, railIndent: 32, icon: "tabler:target-arrow", badge: "md" });
// Objective cards share one width and height, wrap their titles and carry their key results' average progress.
const OBJECTIVE = Object.freeze({ minTextWidth: 168, maxTextWidth: 196, wordCap: 360, badge: "md" });
// Key-result rows share one width and pitch so their label, value, bar and status columns align like a table. The label,
// value, bar, percentage and status share one centre line; the bar's start and target values hang below it.
const RESULT = Object.freeze({ labelMin: 156, labelMax: 220, wordCap: 320, rowGap: 8, groupGap: 20, inset: 8 });
// Bars reserve their measured percentage label after the track and the start and target values under its ends.
const BAR = Object.freeze({ minLength: 104, size: "md", endGap: 12, valueGap: 5 });
// Elbow links keep clear of every card edge.
const LINK = Object.freeze({ gap: 44, clearance: 6 });

const NOTE = "Progress runs from start to target, rounded; bars stop at 0% and 100%. Objective progress averages its key results within those limits.";

const progressOf = result => (result.value - result.start) / (result.target - result.start);
const clampShare = share => Math.min(1, Math.max(0, share));

function percentText(share, localize) {
  const percent = Math.round(share * 100);
  if (share > 0 && percent === 0) return localize.decimal("<1%");
  if (share < 1 && percent >= 100) return localize.decimal(">99%");
  return localize.decimal(`${percent === 0 ? 0 : percent}%`);
}

function measureResult(result, measureText, labelStyle, localize) {
  const format = amountFormatter([result.start, result.value, result.target], { prefix: result.prefix, suffix: result.suffix }, localize.language);
  const progress = progressOf(result);
  const muted = TYPE_SCALE.small;
  return {
    result, progress,
    label: wrapLines(result.label, { style: labelStyle, maxWidth: RESULT.labelMax, wordCap: RESULT.wordCap, measureText }),
    current: measureLines([format(result.value)], { style: TYPE_SCALE.bodyStrong, measureText }),
    start: measureLines([format(result.start)], { style: muted, measureText }),
    target: measureLines([format(result.target)], { style: muted, measureText }),
    percent: measureProgressLabel(percentText(progress, localize), { measureText }),
    pill: result.status ? measurePill(result.status, { dot: true, measureText }) : null,
  };
}

export function layoutOkrTree({ goal, objectives, keyResults }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), text = styleText(options), shadow = cardShadowReach(options);
  const { padding, gap } = treatment;
  const rowPadding = Math.max(RESULT.inset, padding - RESULT.inset);
  const badgeSize = BADGE_SIZES[OBJECTIVE.badge].badgeSize, thickness = PROGRESS_BAR_SIZES[BAR.size].thickness;

  const results = keyResults.map(result => measureResult(result, measureText, TYPE_SCALE.body, localize));
  const labelWidth = evenCeil(Math.max(RESULT.labelMin, ...results.map(row => row.label.width)));
  const valueWidth = evenCeil(Math.max(...results.map(row => row.current.width)));
  const barLength = evenCeil(Math.max(BAR.minLength, ...results.map(row => row.start.width + row.target.width + BAR.endGap)));
  const percentWidth = evenCeil(Math.max(...results.map(row => row.percent.width)));
  const pillWidth = evenCeil(Math.max(0, ...results.map(row => row.pill?.width || 0)));
  const lineHalf = Math.max(...results.map(row => Math.max(row.label.height, row.current.height, row.percent.text.height, row.pill?.height || 0))) / 2;
  const scaleHang = thickness / 2 + BAR.valueGap + TYPE_SCALE.small.lineSpacing;
  const rowWidth = evenCeil(padding * 2 + labelWidth + gap + valueWidth + gap + barLength + percentWidth + (pillWidth ? gap + pillWidth : 0) + shadow);
  const lineY = rowPadding + lineHalf;
  const rowHeight = evenCeil(lineY + Math.max(lineHalf, scaleHang) + rowPadding + shadow);
  const columns = { label: padding, value: padding + labelWidth + gap + valueWidth, bar: padding + labelWidth + gap + valueWidth + gap };
  columns.pill = columns.bar + barLength + percentWidth + gap;

  const groups = objectives.map((objective, index) => {
    const members = results.filter(row => row.result.group === objective.title);
    const average = members.reduce((sum, row) => sum + clampShare(row.progress), 0) / members.length;
    const block = wrapTitleBlock({ title: objective.title }, { maxWidth: OBJECTIVE.maxTextWidth, wordCap: OBJECTIVE.wordCap * treatment.textScale, measureText, style: text });
    return { objective, members, average, block, badge: measureBadgeLabel(`O${index + 1}`, { size: OBJECTIVE.badge, measureText }), percent: measureProgressLabel(percentText(average, localize), { measureText }) };
  });
  const objectivePercent = evenCeil(Math.max(...groups.map(group => group.percent.width)));
  const objectiveText = evenCeil(Math.max(OBJECTIVE.minTextWidth, ...groups.map(group => group.block.width), objectivePercent + BAR.minLength / 2));
  const objectiveBar = objectiveText - objectivePercent;
  const objectiveWidth = evenCeil(padding * 2 + badgeSize + gap + objectiveText + shadow);
  const objectiveHeight = evenCeil(padding * 2 + Math.max(badgeSize, ...groups.map(group => group.block.height + gap / 2 + group.percent.text.height)) + shadow);

  const indent = goal ? GOAL.railIndent : 0;
  const goalSpan = indent + objectiveWidth;
  const goalBlock = goal && wrapTitleBlock({ title: goal }, { maxWidth: Math.min(GOAL.maxTextWidth, goalSpan - padding * 2 - badgeSize - gap - shadow), wordCap: GOAL.wordCap * treatment.textScale, measureText, style: text });
  const goalWidth = goal ? Math.max(goalSpan, evenCeil(padding * 2 + badgeSize + gap + goalBlock.width + shadow)) : 0;
  const goalCard = goal && { x: padding, y: padding, width: goalWidth, height: evenCeil(padding * 2 + Math.max(badgeSize, goalBlock.height) + shadow), block: goalBlock };

  const objectiveX = padding + indent, resultX = objectiveX + objectiveWidth + LINK.gap;
  let cursor = goal ? goalCard.y + goalCard.height + gap : padding;
  const placed = groups.map(group => {
    const stack = group.members.length * rowHeight + (group.members.length - 1) * RESULT.rowGap;
    const span = Math.max(objectiveHeight, stack);
    const card = { x: objectiveX, y: cursor + (span - objectiveHeight) / 2, width: objectiveWidth, height: objectiveHeight };
    const top = cursor + (span - stack) / 2;
    const rows = group.members.map((row, index) => ({ ...row, x: resultX, y: top + index * (rowHeight + RESULT.rowGap) }));
    const centerY = card.y + (objectiveHeight - shadow) / 2;
    const link = {
      x1: card.x + objectiveWidth - shadow + LINK.clearance, x2: resultX - LINK.clearance, y: centerY,
      trunk: (card.x + objectiveWidth - shadow + resultX) / 2, rows: rows.map(row => row.y + lineY),
    };
    cursor += span + RESULT.groupGap;
    return { ...group, card, rows, link, centerY };
  });
  const rail = goal && {
    x: padding + indent / 2, y1: goalCard.y + goalCard.height - shadow + LINK.clearance, y2: placed.at(-1).centerY, x2: objectiveX - LINK.clearance,
    stubs: placed.map(group => group.centerY),
  };

  const width = Math.max(resultX + rowWidth, padding + goalWidth) + padding;
  const note = wrapLines(localize(NOTE), { style: TYPE_SCALE.small, maxWidth: width - padding * 2, measureText });
  const noteY = cursor - RESULT.groupGap + gap;
  return {
    width, height: evenCeil(noteY + note.height + padding), treatment, shadow, badgeSize, thickness, objectiveBar,
    goal, goalCard, rail, groups: placed, columns, rowWidth, rowHeight, lineY, barLength, note, noteY,
  };
}

function GoalCard({ card, layout, color }) {
  const { treatment, shadow, badgeSize } = layout;
  const cy = card.y + (card.height - shadow) / 2;
  return <StyleCard x={card.x} y={card.y} width={card.width} height={card.height} color={color} treatment={treatment}>
    <Badge icon={GOAL.icon} size={GOAL.badge} x={card.x + treatment.padding} y={cy - badgeSize / 2} shape={treatment.iconShape} radius={treatment.iconRadius} shell={treatment.shell} color={color} />
    <TitleBlock titleBlock={card.block} x={card.x + treatment.padding + badgeSize + treatment.gap} y={cy - card.block.height / 2} />
  </StyleCard>;
}

function ObjectiveCard({ group, layout, color, options }) {
  const { treatment, shadow, badgeSize, thickness, objectiveBar } = layout;
  const { card, block, percent } = group;
  const cy = card.y + (card.height - shadow) / 2;
  const textX = card.x + treatment.padding + badgeSize + treatment.gap;
  const top = cy - (block.height + treatment.gap / 2 + percent.text.height) / 2;
  const barY = top + block.height + treatment.gap / 2 + percent.text.height / 2 - thickness / 2;
  return <StyleCard x={card.x} y={card.y} width={card.width} height={card.height} color={color} treatment={treatment}>
    <Badge label={group.badge} size={OBJECTIVE.badge} x={card.x + treatment.padding} y={cy - badgeSize / 2} shape={treatment.iconShape} radius={treatment.iconRadius} shell={treatment.shell} color={color} />
    <TitleBlock titleBlock={block} x={textX} y={top} />
    <ObjectiveBar x={textX} y={barY} length={objectiveBar} group={group} color={color} options={options} />
  </StyleCard>;
}

function ObjectiveBar({ x, y, length, group, color, options }) {
  const theme = useTheme();
  return <ProgressBar x={x} y={y} length={length} size={BAR.size} value={group.average} label={group.percent} color={options.cardFill === "solid" ? theme.colors.strong : color} />;
}

function ResultRow({ row, layout, color, options }) {
  const theme = useTheme();
  const { columns, lineY, thickness, barLength } = layout;
  const cy = row.y + lineY;
  const barY = cy - thickness / 2;
  const valuesY = barY + thickness + BAR.valueGap;
  return <g>
    <TextLines textLines={row.label} x={row.x + columns.label} y={cy - row.label.height / 2} textColor={theme.colors.strong} />
    <TextLines textLines={row.current} x={row.x + columns.value} y={cy - row.current.height / 2} anchor="end" textColor={theme.colors.strong} />
    <ProgressBar x={row.x + columns.bar} y={barY} length={barLength} size={BAR.size} value={clampShare(row.progress)} label={row.percent}
      color={options.cardFill === "solid" ? theme.colors.strong : color} />
    <TextLines textLines={row.start} x={row.x + columns.bar} y={valuesY} textColor={theme.colors.muted} />
    <TextLines textLines={row.target} x={row.x + columns.bar + barLength} y={valuesY} anchor="end" textColor={theme.colors.muted} />
    {row.pill && <Pill pill={row.pill} x={row.x + columns.pill} y={cy - row.pill.height / 2} color={STATUS_TONES[row.result.tone]} />}
  </g>;
}

function Note({ layout }) {
  const theme = useTheme();
  return <TextLines textLines={layout.note} x={layout.treatment.padding} y={layout.noteY} textColor={theme.colors.muted} />;
}

export function OkrTreeBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent || theme.colors.accent;
  const colors = itemColors(layout.groups.length, { ...options, accent, palette: options.palette || theme.colors.palette });
  const { treatment, rail } = layout;
  const line = { lineWidth: treatment.lineWidth, dash: treatment.dash };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {rail && <g>
      <Connector x1={rail.x} y1={rail.y1} x2={rail.x} y2={rail.y2} {...line} />
      {rail.stubs.map((y, index) => <Connector key={index} x1={rail.x} y1={y} x2={rail.x2} y2={y} {...line} />)}
    </g>}
    {layout.groups.map((group, index) => <g key={index}>
      <Connector x1={group.link.x1} y1={group.link.y} x2={group.link.trunk} y2={group.link.y} {...line} />
      <Connector x1={group.link.trunk} y1={Math.min(group.link.y, ...group.link.rows)} x2={group.link.trunk} y2={Math.max(group.link.y, ...group.link.rows)} {...line} />
      {group.link.rows.map((y, at) => <Connector key={at} x1={group.link.trunk} y1={y} x2={group.link.x2} y2={y} {...line} />)}
    </g>)}
    {layout.goalCard && <GoalCard card={layout.goalCard} layout={layout} color={accent} />}
    {layout.groups.map((group, index) => <g key={index}>
      <ObjectiveCard group={group} layout={layout} color={colors[index]} options={options} />
      {group.rows.map((row, at) => <StyleCard key={at} x={row.x} y={row.y} width={layout.rowWidth} height={layout.rowHeight} color={colors[index]} treatment={treatment}>
        <ResultRow row={row} layout={layout} color={colors[index]} options={options} />
      </StyleCard>)}
    </g>)}
    <Note layout={layout} />
  </g>;
}
