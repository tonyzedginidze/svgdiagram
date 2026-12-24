import React from "react";
import { englishLabels, BADGE_SIZES, Badge, Connector, Pill, STATUS_TONES, StyleCard, Surface, TextLines, TitleBlock, TYPE_SCALE, evenCeil, measurePill, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock, cardShadowReach } from "svgdiagram-ai/kit";

export const COMPLETION_ICONS = Object.freeze({ confirmed: "tabler:check", pending: "tabler:circle" });
const TEXT_WIDTH = 400;
export function layoutChecklist(tasks, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), style = styleText(options), badgeSize = BADGE_SIZES[treatment.icon].badgeSize, shadow = cardShadowReach(options);
  const key = [measurePill(localize("Confirmed"), { icon: COMPLETION_ICONS.confirmed, measureText }), measurePill(localize("To check"), { icon: COMPLETION_ICONS.pending, measureText })];
  const keyWidth = key[0].width + treatment.gap + key[1].width, keyHeight = Math.max(...key.map(pill => pill.height)) + 2;
  const rows = tasks.map((item, index) => {
    const texts = [[item.title, style.title], [item.description, style.description]].filter(([text]) => text !== undefined);
    const wordCap = Math.max(TEXT_WIDTH * treatment.textScale, ...texts.flatMap(([text, type]) => text.split(/\s+/).map(word => Math.ceil(measureText(word, type)))));
    const block = wrapTitleBlock({ title: item.title, ...(item.description !== undefined ? { description: item.description } : {}) }, { style, maxWidth: TEXT_WIDTH * treatment.textScale, wordCap, measureText });
    const headingText = item.section !== tasks[index - 1]?.section ? item.section : undefined;
    const headingCap = headingText ? Math.max(TEXT_WIDTH, ...headingText.split(/\s+/).map(word => Math.ceil(measureText(word, TYPE_SCALE.smallStrong)))) : TEXT_WIDTH;
    const heading = headingText ? wrapLines(headingText, { style: TYPE_SCALE.smallStrong, maxWidth: TEXT_WIDTH, wordCap: headingCap, measureText }) : null;
    return { block, heading, height: Math.max(badgeSize, block.height) };
  });
  const textWidth = evenCeil(Math.max(TEXT_WIDTH, ...rows.map(row => row.block.width)));
  const innerWidth = evenCeil(Math.max(badgeSize + treatment.gap + textWidth, ...rows.map(row => row.heading?.width || 0)));
  const panelWidth = innerWidth + treatment.padding * 2 + shadow;
  const width = evenCeil(Math.max(panelWidth + treatment.padding * 2, keyWidth + treatment.padding * 2));
  const left = (width - panelWidth) / 2, top = treatment.padding + keyHeight + treatment.gap;
  let cursor = top + treatment.padding;
  const rules = [];
  rows.forEach((row, index) => {
    if (index) { rules.push({ x1: left + treatment.padding, x2: left + treatment.padding + innerWidth, y1: cursor + treatment.gap, y2: cursor + treatment.gap }); cursor += treatment.gap * 2; }
    if (row.heading) { row.headingY = cursor; cursor += row.heading.height + treatment.gap; }
    row.y = cursor; cursor += row.height;
  });
  const panelHeight = cursor - top + treatment.padding + shadow;
  return { width, height: top + panelHeight + treatment.padding, treatment, style, badgeSize, shadow, key, keyWidth, keyHeight, left, top, textWidth, innerWidth, panelWidth, panelHeight, rows, rules };
}
function ChecklistContent({ tasks, layout }) {
  const theme = useTheme(), { treatment, left, innerWidth, badgeSize } = layout;
  return <g>
    {layout.rules.map((rule, index) => <Connector key={index} {...rule} lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    {layout.rows.map((row, index) => {
      const item = tasks[index], groupWidth = badgeSize + treatment.gap + layout.textWidth;
      const x = left + treatment.padding + (treatment.centered ? (innerWidth - groupWidth) / 2 : 0);
      return <g key={index}>
        {row.heading ? <TextLines textLines={row.heading} x={left + treatment.padding} y={row.headingY} textColor={theme.colors.muted} /> : null}
        <Badge icon={item.checked ? COMPLETION_ICONS.confirmed : COMPLETION_ICONS.pending} x={x} y={row.y} size={treatment.icon} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={STATUS_TONES[item.checked ? "positive" : "neutral"]} />
        <TitleBlock titleBlock={row.block} x={x + badgeSize + treatment.gap} y={row.y + (row.height - row.block.height) / 2} />
      </g>;
    })}
  </g>;
}
export function ChecklistBody({ tasks, layout, options }) {
  const theme = useTheme(), color = options.accent ?? theme.colors.accent;
  const keyX = layout.treatment.centered ? (layout.width - layout.keyWidth) / 2 : layout.treatment.padding;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <Pill pill={layout.key[0]} x={keyX} y={layout.treatment.padding} color={STATUS_TONES.positive} variant="outline" />
    <Pill pill={layout.key[1]} x={keyX + layout.key[0].width + layout.treatment.gap} y={layout.treatment.padding} color={STATUS_TONES.neutral} variant="outline" />
    <StyleCard x={layout.left} y={layout.top} width={layout.panelWidth} height={layout.panelHeight} color={color} treatment={layout.treatment}><ChecklistContent tasks={tasks} layout={layout} /></StyleCard>
  </g>;
}
