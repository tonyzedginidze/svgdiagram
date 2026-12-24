import React from "react";
import { englishLabels, Connector, Marker, StyleCard, Surface, TextLines, TitleBlock, TYPE_SCALE, cardShadowReach, evenCeil, markerExtent, roundCoordinate, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines, wrapTitleBlock } from "svgdiagram-ai/kit";

// Fixed categorical anchors preserve each supplied choice between its own human descriptor pair.
const PROFILE = Object.freeze({ contextWidth: 188, descriptorWidth: 172, laneLength: 180, headerWidth: 78, labelGap: 8, captionGap: 8, wordCap: 340 });
const POSITIONS = Object.freeze({ left: 0, balanced: 0.5, right: 1 });
const CHOICES = Object.freeze({ left: "Left emphasis", balanced: "Balanced", right: "Right emphasis" });
const DESCRIPTOR_STYLE = Object.freeze({ title: TYPE_SCALE.bodyStrong, description: TYPE_SCALE.small, gap: 4 });

export function layoutTraitProfile({ subject, rows, subjectLabel }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), textStyle = styleText(options);
  const { padding, gap, textScale } = treatment;
  const shadow = cardShadowReach(options);
  const markerReach = markerExtent(options.markerSize);
  const contextInner = PROFILE.contextWidth - padding * 2;
  const wrapContext = maxWidth => wrapTitleBlock({ eyebrow: subjectLabel, ...subject }, { maxWidth, wordCap: PROFILE.wordCap * textScale, measureText, style: textStyle });
  const context = wrapContext(Math.max(contextInner, wrapContext(contextInner).width));
  const headers = [localize("Left"), localize("Balanced"), localize("Right")].map(label => wrapEyebrow(label, { maxWidth: PROFILE.headerWidth, wordCap: Infinity, measureText }));
  const records = rows.map(row => ({
    label: wrapEyebrow(row.label, { maxWidth: PROFILE.descriptorWidth, measureText }),
    left: wrapTitleBlock(row.left, { maxWidth: PROFILE.descriptorWidth, wordCap: PROFILE.wordCap, measureText, style: DESCRIPTOR_STYLE }),
    right: wrapTitleBlock(row.right, { maxWidth: PROFILE.descriptorWidth, wordCap: PROFILE.wordCap, measureText, style: DESCRIPTOR_STYLE }),
    kind: row.kind,
    caption: wrapLines(localize(CHOICES[row.kind]), { maxWidth: PROFILE.laneLength, style: TYPE_SCALE.smallStrong, measureText }),
  }));
  const descriptorWidth = evenCeil(Math.max(PROFILE.descriptorWidth, ...records.flatMap(row => [row.label.width, row.left.width, row.right.width])));
  const contextWidth = evenCeil(Math.max(PROFILE.contextWidth, context.width + padding * 2)) + shadow;
  const leftX = padding + contextWidth + gap;
  const laneX = leftX + descriptorWidth + gap + markerReach;
  const headerSpan = headers[1].width + Math.max(headers[0].width, headers[2].width) + 2 * PROFILE.labelGap;
  const laneLength = evenCeil(Math.max(PROFILE.laneLength, headerSpan, ...records.map(row => row.caption.width + padding * 2)));
  const rightX = laneX + laneLength + markerReach + gap;
  const width = rightX + descriptorWidth + padding;
  const headerHeight = Math.max(...headers.map(header => header.height)) + padding * 2;
  const contentHeight = Math.max(...records.flatMap(row => [row.left.height, row.right.height, (markerReach + PROFILE.captionGap + row.caption.height) * 2]));
  const labelHeight = Math.max(...records.map(row => row.label.height));
  const rowHeight = evenCeil(contentHeight + labelHeight + PROFILE.labelGap + padding * 2);
  const rowGap = gap / 2;
  records.forEach((row, i) => {
    row.y = headerHeight + i * (rowHeight + rowGap);
    row.center = roundCoordinate(row.y + padding + labelHeight + PROFILE.labelGap + contentHeight / 2);
  });
  const note = wrapLines(localize("Qualitative positions; no numerical scale."), { maxWidth: width - contextWidth - padding * 2 - gap, style: TYPE_SCALE.small, measureText });
  const noteY = records.at(-1).y + rowHeight + gap / 2;
  const rowsBottom = noteY + note.height + padding;
  // The context card spans every lane, so it reads as the shared frame of all the choices.
  const height = evenCeil(Math.max(rowsBottom, context.height + padding * 4 + shadow));
  const contextHeight = height - padding * 2;
  return { width, height, treatment, context, contextWidth, contextHeight, contextY: padding, contextTextY: roundCoordinate(padding + (contextHeight - shadow - context.height) / 2), headers, headerHeight, leftX, laneX, laneLength, rightX, descriptorWidth, records, rowHeight, rowGap, markerReach, note, noteY };
}

export function TraitProfileBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent || theme.colors.accent;
  const { treatment } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <StyleCard x={treatment.padding} y={layout.contextY} width={layout.contextWidth} height={layout.contextHeight} color={accent} treatment={treatment}>
      <TitleBlock titleBlock={layout.context} x={treatment.padding * 2} y={layout.contextTextY} />
    </StyleCard>
    {layout.headers.map((header, i) => <TextLines key={i} textLines={header} x={layout.laneX + i * layout.laneLength / 2} y={(layout.headerHeight - header.height) / 2} anchor="middle" textColor={theme.colors.muted} />)}
    {layout.records.map((row, i) => <g key={i} data-position-kind={row.kind}>
      <TextLines textLines={row.label} x={layout.leftX} y={row.y + treatment.padding} textColor={theme.colors.muted} />
      <TitleBlock titleBlock={row.left} x={layout.leftX} y={roundCoordinate(row.center - row.left.height / 2)} />
      <TitleBlock titleBlock={row.right} x={layout.rightX} y={roundCoordinate(row.center - row.right.height / 2)} />
      <Connector x1={layout.laneX} y1={row.center} x2={layout.laneX + layout.laneLength} y2={row.center} lineWidth={treatment.lineWidth} dash={treatment.dash} />
      {Object.entries(POSITIONS).map(([kind, fraction]) => kind === row.kind
        ? <Marker key={kind} x={layout.laneX + fraction * layout.laneLength} y={row.center} size={options.markerSize} kind={options.markerKind} color={accent} backdrop={theme.colors.soft} />
        : <Marker key={kind} x={layout.laneX + fraction * layout.laneLength} y={row.center} size="sm" kind="hollow" color={theme.colors.line} backdrop={theme.colors.soft} />)}
      <TextLines textLines={row.caption} x={layout.laneX + layout.laneLength / 2} y={row.center + layout.markerReach + PROFILE.captionGap} anchor="middle" textColor={theme.colors.muted} />
      <Connector x1={layout.leftX} y1={row.y + layout.rowHeight + layout.rowGap / 2} x2={layout.width - treatment.padding} y2={row.y + layout.rowHeight + layout.rowGap / 2} lineWidth={1} />
    </g>)}
    <TextLines textLines={layout.note} x={layout.leftX} y={layout.noteY} textColor={theme.colors.muted} />
  </g>;
}
