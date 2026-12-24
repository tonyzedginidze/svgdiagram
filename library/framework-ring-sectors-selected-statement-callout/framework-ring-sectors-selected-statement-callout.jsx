import React from "react";
import { englishLabels, Callout, Surface, TextLines, TYPE_SCALE, accentTint, evenAngles, evenCeil, measureCallout, pointOnCircle, roundCoordinate, sectorPath, styleGeometry, styleText, textOn, useTheme, withTheme, wrapLines } from "svgdiagram-ai/kit";

const RING = Object.freeze({ labelInner: 80, coreInner: 88, calloutInner: 222, wordCap: 280, gapAngle: 3, labelGap: 10, calloutGap: 34, calloutInset: 12 });

export function layoutRingChoice({ subject, options, selectedId, selectedLabel }, measureText, styleOptions, localize = englishLabels) {
  const treatment = styleGeometry(styleOptions), textStyle = styleText(styleOptions);
  const { padding, gap, textScale } = treatment;
  const nameStyle = { ...TYPE_SCALE.bodyStrong, size: textStyle.title.size, lineSpacing: textStyle.title.lineSpacing };
  const core = wrapLines(subject.title, { maxWidth: RING.coreInner * textScale, wordCap: RING.wordCap * textScale, style: nameStyle, measureText });
  const sectors = options.map(option => ({ ...option, selected: option.id === selectedId, block: wrapLines(option.name, { maxWidth: RING.labelInner * textScale, wordCap: RING.wordCap * textScale, style: nameStyle, measureText }) }));
  const inner = evenCeil(Math.hypot(core.width, core.height) / 2 + padding);
  const labelReach = Math.max(...sectors.map(option => Math.hypot(option.block.width, option.block.height) / 2));
  const span = 360 / options.length;
  const middle = evenCeil(Math.max(inner + labelReach + RING.labelGap, (labelReach + RING.labelGap) / Math.sin((span - RING.gapAngle) * Math.PI / 360)));
  const outer = evenCeil(middle + labelReach + RING.labelGap);
  const cx = outer + padding, cy = outer + padding;
  const selectedIndex = sectors.findIndex(option => option.selected);
  const angles = evenAngles(options.length, { start: 90 - selectedIndex * span });
  sectors.forEach((option, i) => {
    option.angle = angles[i];
    [option.x, option.y] = pointOnCircle({ cx, cy, radius: middle, angle: option.angle });
    option.path = sectorPath({ cx, cy, inner, outer, start: option.angle - (span - RING.gapAngle) / 2, end: option.angle + (span - RING.gapAngle) / 2 });
  });
  const callout = measureCallout({ title: selectedLabel, description: subject.description }, { maxWidth: RING.calloutInner, wordCap: RING.wordCap, measureText, style: { title: TYPE_SCALE.smallStrong, description: TYPE_SCALE.body, gap: 8 } });
  const note = wrapLines(localize("Equal sectors are schematic"), { maxWidth: RING.calloutInner, style: TYPE_SCALE.small, measureText });
  const anchorX = cx + outer;
  const calloutX = anchorX + RING.calloutGap;
  const calloutLeft = calloutX - padding + RING.calloutInset;
  // The callout's text starts its leader gap after calloutX; the note shares that left edge.
  const noteX = calloutX + callout.width - callout.text.width;
  const calloutWidth = Math.max(callout.width, noteX - calloutX + note.width) + padding * 2;
  const calloutHeight = callout.height + gap + note.height + padding * 2;
  const calloutTop = Math.max(padding, roundCoordinate(cy - callout.lineY - padding));
  const calloutY = calloutTop + padding;
  return { width: evenCeil(calloutLeft + calloutWidth + padding), height: evenCeil(Math.max(cy + outer, calloutTop + calloutHeight) + padding), treatment, core, sectors, inner, outer, middle, cx, cy, callout, anchorX, calloutX, calloutY, noteX, calloutLeft, calloutTop, calloutWidth, calloutHeight, note, noteY: calloutY + callout.height + gap };
}

// The selected sector takes the card fill the treatment paints in the accent, and its label the ink that holds on it; a
// neutral treatment, whose surface would match the unselected sectors, paints it in the theme's edge role instead.
function selectedFill(accent, theme, options) {
  if (options.cardFill === "solid") return accent;
  if (options.cardFill === "tinted") return accentTint(accent, theme);
  return theme.colors.edge;
}

export function RingChoiceBody({ layout: l, options }) {
  const theme = useTheme(), accent = options.accent || theme.colors.accent;
  const fill = selectedFill(accent, theme, l.treatment.options);
  const selectedTheme = options.cardFill === "solid" ? { ...theme, colors: { ...theme.colors, strong: textOn(fill), body: textOn(fill) } } : theme;
  return <g>
    <Surface x={0} y={0} width={l.width} height={l.height} border={false} finish="flat" lift={false} />
    {l.sectors.map(option => <g key={option.id} data-option-id={option.id} data-selected={option.selected}>
      <path d={option.path} fill={option.selected ? fill : theme.colors.soft} />
      {withTheme(option.selected ? selectedTheme : theme, <TextLines textLines={option.block} x={roundCoordinate(option.x)} y={roundCoordinate(option.y - option.block.height / 2)} anchor="middle" />)}
    </g>)}
    <Surface x={l.cx - l.inner + 3} y={l.cy - l.inner + 3} width={l.inner * 2 - 6} height={l.inner * 2 - 6} radius={l.inner - 3} border={false} fill={theme.colors.soft} finish="flat" lift={false} />
    <TextLines textLines={l.core} x={l.cx} y={roundCoordinate(l.cy - l.core.height / 2)} anchor="middle" />
    <Surface x={l.calloutLeft} y={l.calloutTop} width={l.calloutWidth} height={l.calloutHeight} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    <g data-statement-option={l.sectors.find(option => option.selected).id}>
      <Callout callout={l.callout} x={l.calloutX} y={l.calloutY} side="right" anchorX={l.anchorX} anchorY={l.cy} marker color={accent} lineWidth={l.treatment.lineWidth} dash={l.treatment.dash} />
    </g>
    <TextLines textLines={l.note} x={l.noteX} y={l.noteY} textColor={theme.colors.muted} />
  </g>;
}
