import React from "react";
import { englishLabels, Connector, Pill, StyleCard, StyleShape, TitleBlock, evenCeil, itemColors, measurePill, roundCoordinate, styleGeometry, styleText, useTheme, wrapTitleBlock, cardShadowReach } from "svgdiagram-ai/kit";

// One measured pitch holds the label, value and transition chip; taper is illustrative only.
const SEGMENT = Object.freeze({ minTextWidth: 112, maxTextWidth: 156, wordCap: 300, taper: 76 });

export function layoutHorizontalFunnel(stages, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options);
  const labels = stages.map((stage) => wrapTitleBlock(stage, { maxWidth: SEGMENT.maxTextWidth, wordCap: SEGMENT.wordCap * treatment.textScale, measureText, style: styleText(options) }));
  const values = stages.map((stage) => stage.value === undefined ? null : measurePill(stage.value, { measureText }));
  const rates = stages.map((stage) => stage.rate === undefined ? null : measurePill(stage.rate, { measureText }));
  const note = measurePill(localize("Schematic shape"), { measureText });
  const rateHeader = rates.some(Boolean) ? measurePill(localize("From previous"), { measureText }) : null;
  const shadow = cardShadowReach(options);
  const textWidth = evenCeil(Math.max(SEGMENT.minTextWidth, ...labels.map((label) => label.width)));
  const segmentWidth = evenCeil(Math.max(textWidth + treatment.padding * 2, ...values.map((value) => (value?.width || 0) + treatment.padding * 2), (rateHeader?.width || 0) + treatment.gap + Math.max(...rates.map((rate) => (rate?.width || 0) / 2))));
  const labelHeight = evenCeil(Math.max(...labels.map((label) => label.height)) + treatment.padding * 2);
  const endHeight = evenCeil(Math.max(22, ...values.map((value) => value?.height || 0)) + treatment.padding * 2);
  const startHeight = endHeight + SEGMENT.taper;
  const funnelTop = labelHeight + shadow + treatment.gap;
  const axis = funnelTop + startHeight / 2;
  const pitch = segmentWidth + shadow + treatment.gap;
  const funnelWidth = pitch * stages.length - treatment.gap - shadow;
  const heightAt = (x) => roundCoordinate(startHeight - x / funnelWidth * SEGMENT.taper);
  const chipTop = funnelTop + startHeight + shadow + treatment.gap;
  const segments = stages.map((_, index) => {
    const left = index * pitch;
    const right = left + segmentWidth;
    const seamX = left - (shadow + treatment.gap) / 2;
    return { left, right, center: roundCoordinate(left + segmentWidth / 2), leftHeight: heightAt(left), rightHeight: heightAt(right), label: labels[index], value: values[index], rate: rates[index], seamX, seamBottom: roundCoordinate(axis + heightAt(seamX) / 2) };
  });
  const noteTop = rateHeader ? chipTop + rateHeader.height + treatment.gap : chipTop;
  return { width: funnelWidth + shadow, height: noteTop + note.height, segmentWidth, textWidth, labelHeight, funnelTop, startHeight, axis, chipTop, noteTop, note, rateHeader, shadow, treatment, segments };
}

function Segment({ segment, layout, color }) {
  const { treatment, axis, shadow } = layout;
  const points = [[segment.left, axis - segment.leftHeight / 2], [segment.right, axis - segment.rightHeight / 2], [segment.right, axis + segment.rightHeight / 2], [segment.left, axis + segment.leftHeight / 2]];
  const labelTreatment = { ...treatment, options: { ...treatment.options, cardFill: "neutral" } };
  return <g>
    <StyleCard x={segment.left} y={0} width={layout.segmentWidth} height={layout.labelHeight + shadow} treatment={labelTreatment} color={color}>
      <TitleBlock titleBlock={segment.label} x={treatment.centered ? segment.center : segment.left + treatment.padding} y={roundCoordinate((layout.labelHeight - segment.label.height) / 2)} anchor={treatment.centered ? "middle" : "start"} />
    </StyleCard>
    <StyleShape points={points} color={color} treatment={treatment} />
    {segment.value && <Pill pill={segment.value} variant="tint" color={color} x={roundCoordinate(segment.center - segment.value.width / 2)} y={roundCoordinate(axis - segment.value.height / 2)} />}
    {segment.rate && <>
      <Connector x1={segment.seamX} y1={segment.seamBottom + treatment.gap / 2} x2={segment.seamX} y2={layout.chipTop} lineWidth={treatment.lineWidth} dash={treatment.dash} />
      <Pill pill={segment.rate} variant="tint" color={color} x={roundCoordinate(segment.seamX - segment.rate.width / 2)} y={layout.chipTop} />
    </>}
  </g>;
}

export function HorizontalFunnelBody({ layout, options }) {
  const theme = useTheme();
  const colors = itemColors(layout.segments.length, { ...options, palette: options.palette || theme.colors.palette });
  return <g>
    {layout.segments.map((segment, index) => <Segment key={index} segment={segment} layout={layout} color={colors[index]} />)}
    {layout.rateHeader && <Pill pill={layout.rateHeader} variant="tint" color={theme.colors.muted} x={0} y={layout.chipTop} />}
    <Pill pill={layout.note} variant="tint" color={theme.colors.muted} x={0} y={layout.noteTop} />
  </g>;
}
