import React from "react";
import {
  englishLabels,
  Bracket, Callout, SolidShadow, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, contactShadow, evenCeil, floorCirclePoint,
  isometricProjection, measureBracket, measureCallout, measureLines, readableInk, ringSectorFaces, roundCoordinate, seriesColors, shareTexts,
  spreadLabels, styleGeometry, styleText, sumAmounts, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The thinnest layer the slice draws, as a share of the whole: thinner and its band cannot hold its leader's marker.
export const MIN_LAYER_SHARE = 0.045;
// The slice: page pixels per grid unit of its radius, the floor angles of its two cut faces (the start cut faces the
// viewer, the crust curves round the left), its height in pixels, how far in from the tip each layer's marker sits (grid
// units), and how far its contact shadow spreads.
const SLICE = Object.freeze({ unit: 232, start: 235, end: 280, column: 264, markerInset: 0.055, shadowSpread: 0.018, arcSamples: 12 });
// The layer labels in a column right of the tip: their gap from the slice, the gap between labels, and their wrap width.
const LABEL = Object.freeze({ gap: 30, between: 10, maxWidth: 176, wordCap: 320 });
// The whole's height bracket left of the crust: its gap from the slice, the gap before its caption, and its wrap width.
const TOTAL = Object.freeze({ gap: 14, labelGap: 8, maxWidth: 150, wordCap: 260 });
const NOTE = Object.freeze({ gap: 12, text: "Each layer's thickness is its share of the whole" });
const INK_GUTTER = 8;

export function layoutCakeSlice({ segments, totalLabel, prefix = "", suffix = "" }, measureText, options = {}, localize = englishLabels) {
  const values = segments.map(({ value }) => value), total = sumAmounts(values);
  const format = amountFormatter([...values, total], { prefix, suffix }, localize.language), shares = shareTexts(values, localize.language);
  const textStyle = styleText(options);

  const build = (project) => {
    let floor = 0;
    const layers = segments.map((segment, index) => {
      const base = floor, rise = (values[index] / total) * SLICE.column;
      floor += rise;
      return {
        index, faces: ringSectorFaces(project, [0, 0, base], 0, 1, SLICE.start, SLICE.end, rise),
        anchor: project([...floorCirclePoint([0, 0], SLICE.markerInset, SLICE.start), base + rise / 2]),
      };
    });
    const arc = Array.from({ length: SLICE.arcSamples + 1 }, (_, step) => floorCirclePoint([0, 0], 1, SLICE.start + ((SLICE.end - SLICE.start) * step) / SLICE.arcSamples));
    const shadow = contactShadow(project, [[0, 0], ...arc], 0, SLICE.shadowSpread);
    // The crust's leftmost upright edge, floor angle 270, is where the slice's full height reads as one span.
    const crust = floorCirclePoint([0, 0], 1, 270);
    return { layers, shadow, crustBase: project([...crust, 0]), crustTop: project([...crust, SLICE.column]) };
  };

  const flat = build(isometricProjection({ x: 0, y: 0, unitX: SLICE.unit, unitZ: 1 }));
  const points = [...flat.layers.flatMap(({ faces }) => [faces.top, ...faces.sides.map((side) => side.points)].flat()), ...flat.shadow];
  const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  const solid = { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };

  const callouts = segments.map(({ label }, index) => measureCallout(
    { title: label, description: `${format(values[index])} · ${shares[index]}` },
    { maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText, style: textStyle },
  ));
  const totalBlock = wrapTitleBlock({ title: totalLabel, description: format(total) }, { measureText, style: textStyle, maxWidth: TOTAL.maxWidth, wordCap: TOTAL.wordCap });
  const bracketLength = flat.crustBase[1] - flat.crustTop[1];
  const bracket = measureBracket({}, { length: bracketLength, shape: "square", side: "left" });

  const leftReach = totalBlock.width + TOTAL.labelGap + bracket.reach + TOTAL.gap;
  const shiftX = roundCoordinate(INK_GUTTER + leftReach - solid.left);
  const labelX = roundCoordinate(solid.right + shiftX + LABEL.gap);
  const stackHeight = callouts.reduce((sum, { height }) => sum + height + LABEL.between, -LABEL.between);
  const solidHeight = solid.bottom - solid.top;
  const bodyHeight = Math.max(solidHeight, stackHeight, totalBlock.height);
  const shiftY = roundCoordinate(-solid.top + (bodyHeight - solidHeight) / 2);

  const placed = build(isometricProjection({ x: shiftX, y: shiftY, unitX: SLICE.unit, unitZ: 1 }));
  const tops = spreadLabels(
    placed.layers.map(({ anchor }, index) => ({ center: anchor[1] - callouts[index].lineY + callouts[index].height / 2, height: callouts[index].height })),
    { top: 0, bottom: bodyHeight, gap: LABEL.between },
  );
  const bracketX = roundCoordinate(solid.left + shiftX - TOTAL.gap);
  const bracketMiddle = (placed.crustTop[1] + placed.crustBase[1]) / 2;
  const note = measureLines([localize(NOTE.text)], { measureText, style: TYPE_SCALE.small });
  const noteY = roundCoordinate(bodyHeight + NOTE.gap);
  const width = Math.max(labelX + Math.max(...callouts.map(({ width }) => width)), INK_GUTTER + note.width) + INK_GUTTER;

  return {
    layers: placed.layers.map((layer, index) => ({ ...layer, callout: callouts[index], y: roundCoordinate(tops[index]) })),
    shadow: placed.shadow, labelX,
    bracket, bracketX, bracketY: placed.crustTop[1],
    totalBlock, totalX: roundCoordinate(bracketX - bracket.reach - TOTAL.labelGap), totalY: roundCoordinate(bracketMiddle - totalBlock.height / 2),
    note, noteY, width: evenCeil(width), height: evenCeil(noteY + note.height),
  };
}

export function CakeSliceBody({ layout }) {
  const theme = useTheme(), { colors } = theme, ground = theme.grounds[0].background;
  const fills = seriesColors(layout.layers.length, { palette: theme.options?.palette || colors.palette, theme });
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const leader = readableInk(colors.muted, colors.contrast, ground, 3);
  return <g>
    <SolidShadow kind="contact" points={layout.shadow} />
    {layout.layers.map(({ index, faces }) => <StyleSolid key={index} faces={faces} color={fills[index]} treatment={paint} />)}
    {layout.layers.map(({ index, anchor, callout, y }) => (
      <Callout key={index} callout={callout} x={layout.labelX} y={y} side="right" anchorX={anchor[0]} anchorY={anchor[1]} route="elbow" marker color={leader} lineColor={leader} />
    ))}
    <Bracket bracket={layout.bracket} x={layout.bracketX} y={layout.bracketY} lineColor={leader} />
    <TitleBlock titleBlock={layout.totalBlock} x={layout.totalX} y={layout.totalY} anchor="end" />
    <TextLines textLines={layout.note} x={INK_GUTTER} y={layout.noteY} textColor={colors.muted} />
  </g>;
}
