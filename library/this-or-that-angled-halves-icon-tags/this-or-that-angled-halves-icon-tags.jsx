import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Pill, StyleShape, cardShadowReach, TextLines, evenCeil, flowRows, itemColors, measureBadgeLabel,
  measurePill, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Content remains clear of the seam and its centered comparison badge.
const PANEL = Object.freeze({ minContent: 180, maxContent: 280, wordCap: 340, slant: 24, centerGap: 36 });
// Tags flow beneath aligned names, retaining a quiet gap between pills.
const TAGS = Object.freeze({ gap: 8 });
// The seam's comparison label is measured in its own badge.
const VS = Object.freeze({ label: "VS", size: "lg" });

export function layoutThisOrThat(sides, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options);
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const measured = sides.map((side) => {
    const name = wrapLines(side.name, { style: styleText(options).title, maxWidth: PANEL.maxContent, wordCap: PANEL.wordCap * treatment.textScale, measureText });
    const pills = side.tags.map((tag) => measurePill(tag, { measureText }));
    const tags = flowRows(pills, { maxWidth: PANEL.maxContent, gap: TAGS.gap, rowHeight: Math.max(...pills.map((pill) => pill.height)) });
    return { name, tags, width: Math.max(iconSize, name.width, tags.width) };
  });
  const contentWidth = evenCeil(Math.max(PANEL.minContent, ...measured.map((side) => side.width)));
  const halfWidth = contentWidth + treatment.padding * 2 + PANEL.slant + PANEL.centerGap;
  const nameTop = treatment.padding + iconSize + treatment.gap;
  const tagsTop = nameTop + Math.max(...measured.map((side) => side.name.height)) + treatment.gap;
  const height = evenCeil(tagsTop + Math.max(...measured.map((side) => side.tags.height)) + treatment.padding);
  return {
    width: halfWidth * 2, height, halfWidth, contentWidth, nameTop, tagsTop, treatment,
    sides: measured.map((side, index) => ({ ...side, left: index ? halfWidth + PANEL.slant + PANEL.centerGap + treatment.padding : treatment.padding })),
    vs: measureBadgeLabel(localize(VS.label), { size: VS.size, measureText }),
  };
}

function Side({ side, item, layout, accent }) {
  const { treatment, contentWidth } = layout;
  const center = item.left + contentWidth / 2;
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  return <g>
    <Badge icon={side.icon} size={treatment.icon} x={treatment.centered ? center - iconSize / 2 : item.left} y={treatment.padding} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={accent} />
    <TextLines textLines={item.name} x={treatment.centered ? center : item.left} y={layout.nameTop} anchor={treatment.centered ? "middle" : "start"} />
    {item.tags.lines.map((line, row) => line.items.map(({ item: pill, x }, index) =>
      <Pill key={`${row}-${index}`} pill={pill} x={(treatment.centered ? center - line.width / 2 : item.left) + x} y={layout.tagsTop + line.y} color={accent} />
    ))}
  </g>;
}

export function ThisOrThatBody({ sides, layout, options }) {
  const theme = useTheme();
  const accents = itemColors(sides.length, { ...options, palette: options.palette || theme.colors.palette });
  const { width, height, halfWidth, treatment } = layout;
  const reach = cardShadowReach(options);
  const right = width - reach, bottom = height - reach;
  const seamTop = halfWidth + PANEL.slant, seamBottom = halfWidth - PANEL.slant, half = treatment.gap / 2;
  const halves = [
    [[0, 0], [seamTop - half, 0], [seamBottom - half, bottom], [0, bottom]],
    [[seamTop + half, 0], [right, 0], [right, bottom], [seamBottom + half, bottom]],
  ];
  const vsSize = BADGE_SIZES[VS.size].badgeSize;
  return <g>
    {sides.map((side, index) => <StyleShape key={index} points={halves[index]} color={accents[index]} treatment={treatment}>
      <Side side={side} item={layout.sides[index]} layout={layout} accent={accents[index]} />
    </StyleShape>)}
    <Badge label={layout.vs} size={VS.size} x={halfWidth - vsSize / 2} y={(bottom - vsSize) / 2} radius="full" color={theme.colors.muted} />
  </g>;
}
