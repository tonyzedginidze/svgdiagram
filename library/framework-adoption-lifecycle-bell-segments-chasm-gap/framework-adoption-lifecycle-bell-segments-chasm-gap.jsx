import React from "react";
import { englishLabels, Connector, Marker, Pill, StyleCard, TextFitError, TextLines, cardShadowReach, evenCeil, itemColors, markerExtent, measurePill, rampColors, roundCoordinate, styleGeometry, styleText, TYPE_SCALE, useTheme, wrapLines } from "svgdiagram-ai/kit";

// Rogers' adopter categories, split at the standard-deviation boundaries of a normal adoption-time curve.
export const ADOPTER_SEGMENTS = Object.freeze([
  Object.freeze({ name: "Innovators", share: "2.5%", from: -3, to: -2, focus: -2.5 }),
  Object.freeze({ name: "Early adopters", share: "13.5%", from: -2, to: -1, focus: -1.5 }),
  Object.freeze({ name: "Early majority", share: "34%", from: -1, to: 0, focus: -0.5 }),
  Object.freeze({ name: "Late majority", share: "34%", from: 0, to: 1, focus: 0.5 }),
  Object.freeze({ name: "Laggards", share: "16%", from: 1, to: 3, focus: 2 }),
]);
// The standard deviation the chasm opens at, between early adopters and the early majority.
const CHASM_AT = -1;

// The bell: one standard deviation's minimum width, the peak's height, curve samples per standard deviation, the
// hairline between segments and the chasm's width.
const CURVE = Object.freeze({ minSigma: 140, peak: 200, samples: 24, seam: 2, chasm: 20 });
// Pills above the bell: the gap between two pills and the drop to the curve.
const LABEL = Object.freeze({ gap: 10, drop: 14 });
// Where a pill sits on its stem: centered over it, or flagged to one side with the stem under its end cap.
const PILL_SIDES = Object.freeze({
  center: (label) => label.anchor - label.pill.width / 2,
  left: (label) => label.anchor + label.pill.height / 2 - label.pill.width,
  right: (label) => label.anchor - label.pill.height / 2,
});
// Side pairs to try, in order, when two centered pills would collide: one flagged away from the other, then both.
const FLAGGED_PAIRS = Object.freeze([["center", "right"], ["left", "center"], ["left", "right"], ["right", "right"], ["left", "left"]]);
// Caption cards under each segment: the gap to the baseline and between share, name and description.
const CARD = Object.freeze({ top: 14, line: 6, wordCap: 220 });

const density = (z) => Math.exp(-(z * z) / 2);

// Every pill keeps its stem: centered when it fits, flagged inward at an edge, and flagged apart when two collide.
function placeLabels(labels, width) {
  const sorted = [...labels].sort((a, b) => a.anchor - b.anchor);
  const fits = (label, side) => PILL_SIDES[side](label) >= 0 && PILL_SIDES[side](label) + label.pill.width <= width;
  const clear = (sides) => sorted.every((label, index) => fits(label, sides[index]))
    && (sorted.length < 2 || PILL_SIDES[sides[0]](sorted[0]) + sorted[0].pill.width + LABEL.gap <= PILL_SIDES[sides[1]](sorted[1]));
  const inward = sorted.map((label) => ["center", "right", "left"].find((side) => fits(label, side)) ?? "center");
  const sides = [inward, ...(sorted.length === 2 ? FLAGGED_PAIRS : [])].find(clear);
  if (!sides) throw new TextFitError("The chasm note and the highlight label cannot both sit above their points; shorten one of them");
  return sorted.map((label, index) => ({ ...label, x: roundCoordinate(PILL_SIDES[sides[index]](label)) }));
}

export function layoutAdoptionCurve({ segments, chasm, highlight }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const shadow = cardShadowReach(options);
  const names = ADOPTER_SEGMENTS.map((segment, index) => segments?.[index]?.name ?? localize(segment.name));
  const nameBlocks = names.map((name) => wrapLines(name, { style: style.title, maxWidth: CURVE.minSigma - treatment.padding * 2, wordCap: CARD.wordCap * treatment.textScale, measureText }));
  const descriptionBlocks = (segments ?? []).filter((segment) => segment.description !== undefined).map((segment) =>
    wrapLines(segment.description, { style: TYPE_SCALE.small, maxWidth: CURVE.minSigma - treatment.padding * 2, wordCap: CARD.wordCap * treatment.textScale, measureText }));
  const sigma = evenCeil(Math.max(CURVE.minSigma, ...[...nameBlocks, ...descriptionBlocks].map((block) => block.width + treatment.padding * 2 + CURVE.seam + shadow)));
  const gap = chasm === undefined ? 0 : CURVE.chasm;
  // A boundary at the chasm sits on its left edge for the segment before it and on its right edge for the one after.
  const xAt = (z, after = false) => roundCoordinate((z + 3) * sigma + (z > CHASM_AT || (after && z === CHASM_AT) ? gap : 0));
  const width = 6 * sigma + gap;

  const labels = [];
  if (chasm !== undefined) labels.push({ kind: "chasm", pill: measurePill(chasm, { measureText }), anchor: xAt(CHASM_AT) + gap / 2 });
  if (highlight) labels.push({ kind: "highlight", pill: measurePill(highlight.label, { measureText }), anchor: xAt(ADOPTER_SEGMENTS[highlight.segment].focus), segment: highlight.segment });
  const laneHeight = Math.max(0, ...labels.map((label) => label.pill.height));
  const peakTop = laneHeight ? laneHeight + LABEL.drop * 2 : 0;
  const baseline = peakTop + CURVE.peak;
  const yAt = (z) => roundCoordinate(baseline - CURVE.peak * density(z));

  const bands = ADOPTER_SEGMENTS.map((segment, index) => {
    const seamAt = (z) => (z === CHASM_AT && gap ? 0 : CURVE.seam / 2);
    const left = xAt(segment.from, true) + (index === 0 ? 0 : seamAt(segment.from));
    const right = xAt(segment.to) - (index === ADOPTER_SEGMENTS.length - 1 ? 0 : seamAt(segment.to));
    const steps = Math.round((segment.to - segment.from) * CURVE.samples);
    const curve = Array.from({ length: steps + 1 }, (_, step) => {
      const z = segment.from + ((segment.to - segment.from) * step) / steps;
      return [step === 0 ? left : step === steps ? right : xAt(z), yAt(z)];
    });
    const path = `M${left} ${baseline}${curve.map(([x, y]) => `L${x} ${y}`).join("")}L${right} ${baseline}Z`;
    const cardWidth = right - left;
    const textWidth = cardWidth - shadow - treatment.padding * 2;
    const share = measurePill(localize.decimal(segment.share), { measureText });
    const name = wrapLines(names[index], { style: style.title, maxWidth: textWidth, wordCap: textWidth, measureText });
    const description = segments?.[index]?.description === undefined ? null : wrapLines(segments[index].description, { style: TYPE_SCALE.small, maxWidth: textWidth, wordCap: textWidth, measureText });
    return { index, left, right, path, cardWidth, textWidth, share, name, description };
  });

  const cardTop = baseline + CARD.top;
  const contentHeight = Math.max(...bands.map((band) => band.share.height + CARD.line + band.name.height + (band.description ? CARD.line + band.description.height : 0)));
  const cardHeight = evenCeil(contentHeight + treatment.padding * 2 + shadow);
  const placed = placeLabels(labels, width);
  const chasmLabel = placed.find((label) => label.kind === "chasm");
  const highlightLabel = placed.find((label) => label.kind === "highlight");
  const marker = highlight && { x: highlightLabel.anchor, y: yAt(ADOPTER_SEGMENTS[highlight.segment].focus) };
  return { width, height: cardTop + cardHeight, treatment, baseline, peakTop, laneHeight, cardTop, cardHeight, bands, chasm: chasmLabel, highlight: highlightLabel && { ...highlightLabel, marker } };
}

function CaptionContent({ band, layout, color }) {
  const { treatment, cardTop } = layout;
  const textX = treatment.centered ? band.left + (band.cardWidth - cardShadowReach(treatment.options)) / 2 : band.left + treatment.padding;
  const anchor = treatment.centered ? "middle" : "start";
  const shareX = treatment.centered ? textX - band.share.width / 2 : textX;
  const shareY = cardTop + treatment.padding;
  const nameY = shareY + band.share.height + CARD.line;
  const theme = useTheme();
  return <g>
    <Pill variant="tint" pill={band.share} x={roundCoordinate(shareX)} y={shareY} color={color} />
    <TextLines textLines={band.name} x={roundCoordinate(textX)} y={nameY} anchor={anchor} />
    {band.description && <TextLines textLines={band.description} x={roundCoordinate(textX)} y={nameY + band.name.height + CARD.line} anchor={anchor} textColor={theme.colors.muted} />}
  </g>;
}

function CaptionCard({ band, layout, color }) {
  return <StyleCard x={band.left} y={layout.cardTop} width={band.cardWidth} height={layout.cardHeight} color={color} treatment={layout.treatment}>
    <CaptionContent band={band} layout={layout} color={color} />
  </StyleCard>;
}

export function AdoptionCurveBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent || theme.colors.accent;
  const colors = options.colors === "palette" ? itemColors(ADOPTER_SEGMENTS.length, { colors: "palette", accent, palette: options.palette || theme.colors.palette }) : rampColors(accent, ADOPTER_SEGMENTS.length, { faintest: 0.72, theme }).reverse();
  const { chasm, highlight } = layout;
  const markerReach = highlight && markerExtent("md");
  return <g>
    {layout.bands.map((band) => <path key={band.index} d={band.path} fill={colors[band.index]} data-segment={ADOPTER_SEGMENTS[band.index].name} />)}
    {chasm && <g>
      <Connector x1={chasm.anchor} y1={chasm.pill.height} x2={chasm.anchor} y2={layout.height} head={false} dash="dashed" />
      <Pill variant="tint" pill={chasm.pill} x={chasm.x} y={0} color={theme.colors.muted} />
    </g>}
    {highlight && <g>
      <Connector x1={highlight.anchor} y1={highlight.pill.height} x2={highlight.anchor} y2={highlight.marker.y - markerReach} head={false} />
      <Pill variant="solid" pill={highlight.pill} x={highlight.x} y={0} color={accent} />
      <Marker x={highlight.marker.x} y={highlight.marker.y} color={accent} />
    </g>}
    {layout.bands.map((band) => <CaptionCard key={band.index} band={band} layout={layout} color={colors[band.index]} />)}
  </g>;
}
