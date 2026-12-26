import React from "react";
import {
  BADGE_SIZES, Badge, Divider, KEY_VALUE, KEY_VALUE_STYLE, KeyValue, StyleCard, TextLines, TitleBlock,
  cardShadowReach, evenCeil, measureKeyValue, styleGeometry, styleText, wrapEyebrow, wrapTitleBlock, spaceSeparatedWords,
} from "svgdiagram-ai/kit";

const HEADER = Object.freeze({ maxWidth: 460, wordCap: 620 });
const TABLE = Object.freeze({ minWidth: 360, maxWidth: 580 });

export function layoutSpecificationTable({ subject, rows }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options), shadow = cardShadowReach(options);
  const { padding, gap, textScale } = treatment;
  const iconSize = subject.icon ? BADGE_SIZES[treatment.icon].badgeSize : 0;
  const iconRoom = iconSize ? iconSize + gap : 0;
  const header = wrapTitleBlock({ title: subject.name, description: subject.description }, { maxWidth: HEADER.maxWidth, wordCap: HEADER.wordCap * textScale, measureText, style });
  const rowWidths = rows.map(row => {
    const label = measureText(row.label, KEY_VALUE_STYLE.label), value = measureText(row.value, KEY_VALUE_STYLE.value);
    const word = Math.max(...spaceSeparatedWords(row.label).map(text => measureText(text, KEY_VALUE_STYLE.label)));
    return { natural: label + value + KEY_VALUE.gap, required: Math.max(KEY_VALUE.minLabel, word + 1) + value + KEY_VALUE.gap };
  });
  const innerWidth = evenCeil(Math.max(TABLE.minWidth, iconRoom + header.width,
    Math.min(TABLE.maxWidth, Math.max(...rowWidths.map(row => row.natural))), ...rowWidths.map(row => row.required)));
  const headerHeight = Math.max(iconSize, header.height);
  const dividerY = padding + headerHeight + gap;
  let cursor = dividerY + gap;
  let previousGroup;
  const groups = [], laidRows = [];
  rows.forEach((row, index) => {
    if (row.group !== undefined && row.group !== previousGroup) {
      if (index) cursor += gap;
      const block = wrapEyebrow(row.group, { maxWidth: innerWidth, measureText });
      groups.push({ block, y: cursor });
      cursor += block.height + gap / 2;
      previousGroup = row.group;
    }
    const block = measureKeyValue(row, { width: innerWidth, measureText });
    const lastInGroup = index === rows.length - 1 || rows[index + 1].group !== row.group;
    laidRows.push({ block, y: cursor, lastInGroup });
    cursor += block.height + gap;
  });
  return { width: innerWidth + padding * 2 + shadow, height: cursor - gap + padding + shadow,
    innerWidth, header, headerHeight, iconSize, iconRoom, dividerY, rows: laidRows, groups, treatment };
}

export function SpecificationTableBody({ subject, layout, options }) {
  const { treatment, header, headerHeight, iconSize, iconRoom } = layout;
  const { padding, gap } = treatment;
  return <StyleCard x={0} y={0} width={layout.width} height={layout.height} color={options.accent} treatment={treatment}>
    {subject.icon && <Badge icon={subject.icon} x={padding} y={padding + (headerHeight - iconSize) / 2} size={treatment.icon} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={options.accent} />}
    <TitleBlock titleBlock={header} x={padding + iconRoom} y={padding + (headerHeight - header.height) / 2} />
    <Divider x={padding} y={layout.dividerY} length={layout.innerWidth} />
    {layout.groups.map(({ block, y }, index) => <TextLines key={index} textLines={block} x={padding} y={y} />)}
    {layout.rows.map(({ block, y, lastInGroup }, index) => <g key={index}>
      <KeyValue keyValue={block} x={padding} y={y} />
      {!lastInGroup && <Divider x={padding} y={y + block.height + gap / 2} length={layout.innerWidth} lineWidth={.5} />}
    </g>)}
  </StyleCard>;
}
