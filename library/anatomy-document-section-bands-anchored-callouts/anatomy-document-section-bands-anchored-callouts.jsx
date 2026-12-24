import React from "react";
import {
  englishLabels,
  Surface, StyleCard, Divider, TextLines, TitleBlock, Callout, measureCallout, TYPE_SCALE,
  wrapLines, wrapTitleBlock, stackOffsets, evenCeil, useTheme, styleText, styleGeometry,
  itemColors, cardShadowReach, styleCardFill,
} from "svgdiagram-ai/kit";

// Document columns, leader corridor and example-point spacing.
const SHEET = Object.freeze({ width: 248, leader: 72, calloutWidth: 242, wordCap: 480, pointGap: 6 });

export function layoutDocumentAnatomy({ subject, sections }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options);
  const { padding, gap, textScale } = treatment;
  const shadow = cardShadowReach(options);
  const textStyle = styleText(options);
  const maxWidth = SHEET.width * textScale;
  const wordCap = SHEET.wordCap * textScale;
  const heading = wrapTitleBlock(subject, { maxWidth, wordCap, measureText, style: textStyle });
  const blocks = sections.map(section => ({
    label: wrapLines(section.label, { style: textStyle.title, maxWidth, wordCap, measureText }),
    points: (section.points || []).map(point => wrapLines(point, { style: TYPE_SCALE.small, maxWidth, wordCap, measureText })),
    callout: measureCallout({ title: section.label, description: section.description }, { maxWidth: SHEET.calloutWidth * textScale, wordCap, measureText, style: textStyle }),
  }));
  const contentWidth = evenCeil(Math.max(maxWidth, heading.width, ...blocks.flatMap(block => [block.label.width, ...block.points.map(point => point.width)])));
  const sheetX = padding;
  const bandX = sheetX + padding;
  const bandWidth = contentWidth + padding * 2 + shadow;
  const sheetWidth = bandWidth + padding * 2;
  const headingY = padding * 2;
  let y = headingY + heading.height + gap;
  const placed = blocks.map(block => {
    const offsets = stackOffsets(block.points.map(point => point.height), SHEET.pointGap);
    const contentHeight = block.label.height + (block.points.length ? gap / 2 + offsets.at(-1) + block.points.at(-1).height : 0);
    const height = evenCeil(Math.max(contentHeight, block.callout.height) + padding * 2 + shadow);
    const section = { ...block, y, height, offsets, contentY: y + (height - shadow - contentHeight) / 2 };
    y += height + gap / 2;
    return section;
  });
  const sheetHeight = y;
  const note = wrapLines(localize("Section sizes are schematic"), { style: TYPE_SCALE.small, maxWidth: sheetWidth, measureText });
  const calloutX = sheetX + sheetWidth + SHEET.leader;
  const noteY = padding + sheetHeight + gap;
  return {
    heading, sections: placed, sheetX, sheetWidth, sheetHeight, bandX, bandWidth, contentWidth, headingY,
    calloutX, note, noteY, treatment, shadow,
    width: calloutX + Math.max(...blocks.map(block => block.callout.width)) + padding,
    height: noteY + note.height + padding,
  };
}

export function DocumentAnatomyBody({ layout: l }) {
  const theme = useTheme();
  const { padding, gap, centered, options, lineWidth, dash } = l.treatment;
  const colors = itemColors(l.sections.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette || theme.colors.palette });
  const textX = centered ? l.bandX + padding + l.contentWidth / 2 : l.bandX + padding;
  const anchor = centered ? "middle" : "start";
  return <g>
    <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <Surface x={l.sheetX} y={padding} width={l.sheetWidth} height={l.sheetHeight} fill={theme.colors.surface} finish="flat" lift={false} />
    <TitleBlock titleBlock={l.heading} x={textX} y={l.headingY} anchor={anchor} />
    {l.sections.map((section, index) => <g key={index}>
      <Divider x={l.bandX} y={section.y - gap / 4} length={l.bandWidth - l.shadow} />
      <StyleCard x={l.bandX} y={section.y} width={l.bandWidth} height={section.height} color={colors[index]} treatment={l.treatment}>
        <TextLines textLines={section.label} x={textX} y={section.contentY} anchor={anchor} />
        {section.points.map((point, i) => <TextLines key={i} textLines={point} x={textX} y={section.contentY + section.label.height + gap / 2 + section.offsets[i]} anchor={anchor} />)}
      </StyleCard>
      <Callout callout={section.callout} x={l.calloutX} y={section.y + (section.height - l.shadow - section.callout.height) / 2} side="right" anchorX={l.bandX + l.bandWidth - l.shadow - padding / 2} anchorY={section.y + (section.height - l.shadow) / 2} route="elbow" marker={{ backdrop: styleCardFill(colors[index], theme, options) }} color={colors[index]} lineWidth={lineWidth} dash={dash} />
    </g>)}
    <TextLines textLines={l.note} x={l.sheetX + padding} y={l.noteY} textColor={theme.colors.muted} />
  </g>;
}
