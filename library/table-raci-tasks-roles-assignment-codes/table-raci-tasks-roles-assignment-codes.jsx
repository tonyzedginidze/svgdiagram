import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Avatar, Badge, measureBadgeLabel, Divider, Icon, StyleCard, Surface, TYPE_SCALE, TextLines, cardShadowReach, evenCeil,
  measureAvatar, flowRows, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// Every role column shares one width, from its widest wrapped name, widened evenly when the key needs a wider frame to
// stay on two rows.
const ROLE = Object.freeze({ minWidth: 72, maxWidth: 80, wordCap: 190 });
// The task column takes the room the role columns leave within the body's slide width, between these bounds.
const TASK = Object.freeze({ minWidth: 180, maxWidth: 260, wordCap: 330 });
const BODY = Object.freeze({ maxWidth: 1000 });
// Role avatars over each column, with their name below.
const HEADER = Object.freeze({ avatar: "md", nameGap: 6 });
// Code marks in the cells, the dash for an uninvolved role, and the row's breathing room around them.
const MARK = Object.freeze({ size: "sm", dashSize: 14, rowPadding: 14 });
// The quiet bands behind alternate role columns, inset from the column edges.
const STRIPE = Object.freeze({ inset: 4, radius: 6 });
// The derived per-role totals under the matrix.
const SUMMARY = Object.freeze({ badge: "xs", labelGap: 8, rowPadding: 10 });
// The letter key at the foot of the card, wrapped to the matrix width.
const KEY = Object.freeze({ markGap: 6, termGap: 4, itemGap: 20, rowGap: 8 });

// Every assignment code: how its mark is drawn, and the key's term and meaning for it. Weight falls from the solid
// accountable mark through the ringed both-roles mark and the tinted responsible one to the neutral consulted disc, the
// outlined informed disc, and the uninvolved dash.
export const CODES = Object.freeze({
  A: Object.freeze({ mark: "solid", term: "Accountable", meaning: "owns the outcome" }),
  RA: Object.freeze({ mark: "ringed", term: "Responsible and accountable", meaning: "" }),
  R: Object.freeze({ mark: "tint", term: "Responsible", meaning: "does the work" }),
  C: Object.freeze({ mark: "neutral", term: "Consulted", meaning: "gives input" }),
  I: Object.freeze({ mark: "outline", term: "Informed", meaning: "kept up to date" }),
  "-": Object.freeze({ mark: "dash", term: "Not involved", meaning: "" }),
});
export const CODE_IDS = Object.freeze(Object.keys(CODES));

// The narrowest row that keeps the key's entries, in their order, on at most two rows.
function twoRowKeyWidth(entries) {
  const span = (items) => items.reduce((sum, entry) => sum + entry.width, 0) + KEY.itemGap * Math.max(0, items.length - 1);
  return Math.min(...entries.map((_, split) => Math.max(span(entries.slice(0, split + 1)), span(entries.slice(split + 1)))));
}

const counts = (tasks, roleIndex, letter) => tasks.filter((task) => task.assignments[roleIndex].includes(letter)).length;

function measureKey(usedCodes, measureText, localize) {
  const markSize = BADGE_SIZES[MARK.size].badgeSize;
  return usedCodes.map((code) => {
    const term = wrapLines(localize(CODES[code].term), { style: TYPE_SCALE.smallStrong, maxWidth: 400, measureText });
    const meaning = CODES[code].meaning ? wrapLines(localize(CODES[code].meaning), { style: TYPE_SCALE.small, maxWidth: 400, measureText }) : null;
    const width = markSize + KEY.markGap + term.width + (meaning ? KEY.termGap + meaning.width : 0);
    return { code, term, meaning, width };
  });
}

export function layoutRaci({ itemLabel, roles, tasks }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options);
  const { padding, gap, textScale } = treatment;
  const taskStyle = styleText(options).title;
  const shadow = cardShadowReach(options);
  const avatarSize = BADGE_SIZES[HEADER.avatar].badgeSize;
  const markSize = BADGE_SIZES[MARK.size].badgeSize;
  const summaryBadge = BADGE_SIZES[SUMMARY.badge].badgeSize;

  const roleNames = roles.map((role) => wrapLines(role.name, { style: TYPE_SCALE.smallStrong, maxWidth: ROLE.maxWidth, wordCap: ROLE.wordCap, measureText }));
  const avatars = roles.map((role) => measureAvatar(role.icon === undefined ? { name: role.name } : { icon: role.icon }, { size: HEADER.avatar, measureText }));
  const nameWidth = evenCeil(Math.max(ROLE.minWidth, avatarSize, ...roleNames.map((name) => name.width)) + padding);
  const taskMax = Math.min(TASK.maxWidth * textScale, Math.max(TASK.minWidth, BODY.maxWidth - padding * 2 - gap - roles.length * nameWidth));
  const heading = wrapEyebrow(itemLabel, { maxWidth: taskMax, measureText });
  const taskBlocks = tasks.map((task) => wrapLines(task.title, { style: taskStyle, maxWidth: taskMax, wordCap: TASK.wordCap * textScale, measureText }));
  const groupBlocks = tasks.map((task, index) => task.group !== undefined && task.group !== tasks[index - 1]?.group
    ? wrapEyebrow(task.group, { maxWidth: taskMax, measureText }) : null);
  const summaryLabels = ["A", "R"].map((code) => wrapLines(localize(CODES[code].term), { style: TYPE_SCALE.smallStrong, maxWidth: taskMax, measureText }));
  const totals = roles.map((_, roleIndex) => ["A", "R"].map((letter) => {
    const count = counts(tasks, roleIndex, letter);
    return { count, text: wrapLines(String(count), { style: TYPE_SCALE.bodyStrong, maxWidth: ROLE.maxWidth, measureText }) };
  }));

  const taskWidth = evenCeil(Math.max(TASK.minWidth, heading.width, ...taskBlocks.map((block) => block.width),
    ...groupBlocks.map((block) => block?.width ?? 0), ...summaryLabels.map((label) => summaryBadge + SUMMARY.labelGap + label.width)));
  const firstColumn = padding + taskWidth + gap;
  const usedCodes = CODE_IDS.filter((code) => tasks.some((task) => task.assignments.includes(code)));
  const keyEntries = measureKey(usedCodes, measureText, localize);
  const keyRoleRoom = twoRowKeyWidth(keyEntries) + padding - firstColumn;
  const roleWidth = Math.max(nameWidth, evenCeil(keyRoleRoom / roles.length));
  const columnX = roles.map((_, index) => firstColumn + index * roleWidth);
  const tableWidth = firstColumn + roles.length * roleWidth + padding;

  const headerTop = padding;
  const nameTop = headerTop + avatarSize + HEADER.nameGap;
  const headerBottom = nameTop + Math.max(...roleNames.map((name) => name.height));
  const headerRule = headerBottom + gap / 2 + 2;
  const rowHeight = evenCeil(Math.max(markSize, ...taskBlocks.map((block) => block.height)) + MARK.rowPadding);
  let cursor = headerRule;
  const rows = tasks.map((task, index) => {
    const group = groupBlocks[index];
    let groupTop = null;
    if (group) {
      groupTop = cursor + gap * 0.75;
      cursor = groupTop + group.height + 4;
    }
    const top = cursor;
    cursor += rowHeight;
    return { ...task, block: taskBlocks[index], group, groupTop, top, center: top + rowHeight / 2, bottom: cursor, last: index === tasks.length - 1 };
  });
  const summaryRule = cursor + gap / 2;
  const summaryRowHeight = evenCeil(Math.max(summaryBadge, TYPE_SCALE.bodyStrong.lineSpacing) + SUMMARY.rowPadding);
  const summary = summaryLabels.map((label, index) => ({
    code: ["A", "R"][index], label,
    center: summaryRule + gap / 2 + summaryRowHeight * index + summaryRowHeight / 2,
  }));
  const summaryBottom = summaryRule + gap / 2 + summaryRowHeight * 2;

  const key = flowRows(keyEntries, { maxWidth: tableWidth - padding * 2, gap: KEY.itemGap, rowGap: KEY.rowGap, rowHeight: markSize });
  const keyRule = summaryBottom + gap / 2;
  const keyTop = keyRule + gap;
  const tableHeight = keyTop + key.height + padding;

  return {
    treatment, width: tableWidth + shadow, height: tableHeight + shadow, tableWidth,
    badgeLabels: {
      [MARK.size]: Object.fromEntries(CODE_IDS.filter((code) => CODES[code].mark !== "dash").map((code) => [code, measureBadgeLabel(code, { size: MARK.size, measureText })])),
      [SUMMARY.badge]: Object.fromEntries(["A", "R"].map((code) => [code, measureBadgeLabel(code, { size: SUMMARY.badge, measureText })])),
    },
    heading, headerTop, nameTop, headerBottom, headerRule, avatarSize, markSize, summaryBadge,
    roleWidth, taskWidth, columnX, roles: roles.map((role, index) => ({ ...role, avatar: avatars[index], nameBlock: roleNames[index] })),
    rows, summaryRule, summaryBottom, summary, totals, keyRule, key: { ...key, top: keyTop },
  };
}

function CodeMark({ code, centerX, centerY, accent, layout, size = MARK.size }) {
  const theme = useTheme();
  const badgeSize = BADGE_SIZES[size].badgeSize;
  const x = centerX - badgeSize / 2;
  const y = centerY - badgeSize / 2;
  const { mark } = CODES[code];
  if (mark === "dash") return <Icon icon="tabler:minus" size={MARK.dashSize} x={centerX - MARK.dashSize / 2} y={centerY - MARK.dashSize / 2} color={theme.colors.faint} />;
  const paint = {
    solid: { color: accent, variant: "solid", shell: false },
    ringed: { color: accent, variant: "solid", shell: true, borderStyle: "strong" },
    tint: { color: accent, variant: "tint", shell: false, borderStyle: "strong" },
    neutral: { color: theme.colors.muted, variant: "tint", shell: false, borderStyle: "neutral" },
    outline: { color: theme.colors.surface, variant: "solid", shell: false, borderStyle: "neutral" },
  }[mark];
  return <Badge label={layout.badgeLabels[size][code]} size={size} radius="full" x={x} y={y} {...paint} />;
}

function RoleHeader({ role, x, layout, accent, treatment }) {
  const center = x + layout.roleWidth / 2;
  return <g>
    <Avatar avatar={role.avatar} x={center - layout.avatarSize / 2} y={layout.headerTop} color={accent} shape={treatment.options.avatarShape} shell={treatment.shell} />
    <TextLines textLines={role.nameBlock} anchor="middle" x={center} y={layout.nameTop} />
  </g>;
}

function MatrixContents({ layout, accent }) {
  const theme = useTheme();
  const { treatment, columnX, roleWidth } = layout;
  const { padding } = treatment;
  const stripeTop = layout.headerTop - padding / 2;
  const stripeBottom = layout.summaryBottom;
  return <g>
    {columnX.map((x, index) => index % 2 === 0 && <Surface key={`stripe-${index}`} x={x + STRIPE.inset} y={stripeTop}
      width={roleWidth - STRIPE.inset * 2} height={stripeBottom - stripeTop} fill={theme.colors.soft} border={false} radius={STRIPE.radius} />)}
    <TextLines textLines={layout.heading} textColor={theme.colors.muted} x={padding} y={layout.headerBottom - layout.heading.height} />
    {layout.roles.map((role, index) => <RoleHeader key={index} role={role} x={columnX[index]} layout={layout} accent={accent} treatment={treatment} />)}
    <Divider x={padding} y={layout.headerRule} length={layout.tableWidth - padding * 2} />
    {layout.rows.map((row, rowIndex) => <g key={rowIndex}>
      {row.group && <TextLines textLines={row.group} textColor={accent} x={padding} y={row.groupTop} />}
      <TextLines textLines={row.block} textColor={theme.colors.strong} x={padding} y={row.center - row.block.height / 2} />
      {row.assignments.map((code, roleIndex) => <CodeMark key={roleIndex} code={code} centerX={columnX[roleIndex] + roleWidth / 2} centerY={row.center} accent={accent} layout={layout} />)}
      {!row.last && !layout.rows[rowIndex + 1].group && <Divider x={padding} y={row.bottom} length={layout.tableWidth - padding * 2} />}
    </g>)}
    <Divider x={padding} y={layout.summaryRule} length={layout.tableWidth - padding * 2} />
    {layout.summary.map((line, lineIndex) => <g key={line.code}>
      <CodeMark code={line.code} centerX={padding + layout.summaryBadge / 2} centerY={line.center} accent={accent} layout={layout} size={SUMMARY.badge} />
      <TextLines textLines={line.label} x={padding + layout.summaryBadge + SUMMARY.labelGap} y={line.center - line.label.height / 2} />
      {layout.totals.map((pair, roleIndex) => <TextLines key={roleIndex} textLines={pair[lineIndex].text} anchor="middle"
        textColor={pair[lineIndex].count ? theme.colors.strong : theme.colors.muted}
        x={columnX[roleIndex] + roleWidth / 2} y={line.center - pair[lineIndex].text.height / 2} />)}
    </g>)}
  </g>;
}

function Key({ layout, accent }) {
  const theme = useTheme();
  const { key, markSize, treatment } = layout;
  return <g>
    <Divider x={treatment.padding} y={layout.keyRule} length={layout.tableWidth - treatment.padding * 2} />
    {key.lines.map((line, lineIndex) => line.items.map(({ item: entry, x }) => {
      const left = treatment.padding + x;
      const center = key.top + line.y + markSize / 2;
      const termX = left + markSize + KEY.markGap;
      return <g key={`${lineIndex}-${entry.code}`}>
        <CodeMark code={entry.code} centerX={left + markSize / 2} centerY={center} accent={accent} layout={layout} />
        <TextLines textLines={entry.term} textColor={theme.colors.strong} x={termX} y={center - entry.term.height / 2} />
        {entry.meaning && <TextLines textLines={entry.meaning} textColor={theme.colors.muted} x={termX + entry.term.width + KEY.termGap} y={center - entry.meaning.height / 2} />}
      </g>;
    }))}
  </g>;
}

export function RaciBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  return <StyleCard x={0} y={0} width={layout.width} height={layout.height} color={accent} treatment={layout.treatment}>
    <MatrixContents layout={layout} accent={accent} />
    <Key layout={layout} accent={accent} />
  </StyleCard>;
}
