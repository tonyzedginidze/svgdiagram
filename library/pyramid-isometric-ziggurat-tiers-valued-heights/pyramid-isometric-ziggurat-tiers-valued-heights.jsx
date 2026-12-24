import React from "react";
import {
  englishLabels,
  Connector, Marker, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, accentShade, amountFormatter, boxFaces, contactShadow, evenCeil, isometricProjection, itemColors,
  markerExtent, rampColors, readableInk, roundCoordinate, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The smallest value a level may have, as a share of the largest, so its tier stays a visible slab.
export const MIN_TIER_RATIO = 0.1;

// Page pixels per floor grid unit, in true isometric (30° edges); heights are in page pixels.
const VIEW = Object.freeze({ unitX: 0.84, unitZ: 1 });
// The base tier's square side and the top tier's, in grid units; the tiers between step in evenly, so each ledge is the
// same depth on both visible faces.
const FOOTPRINT = Object.freeze({ base: 250, top: 66 });
// The tallest tier stands at most tallest px and the whole stack at most stack px; every tier shares that one scale.
const HEIGHT = Object.freeze({ tallest: 104, stack: 300 });
// Contact shadow spread past the base, in grid units.
const SHADOW = Object.freeze({ spread: 6 });
// Text columns stand gap px beyond the pyramid, at most text px wide; a leader bends elbow px outside the pyramid and
// stops end px before its text; labels sit at least spread apart, their title, value and description lineGap apart.
const LABEL = Object.freeze({ gap: 44, elbow: 18, end: 8, text: 196, spread: 16, lineGap: 2, marker: "sm" });
// The scale note sits gap px below the pyramid's shadow.
const NOTE = Object.freeze({ gap: 16 });
// How far toward the card surface the top tier's shade moves in a one-accent ramp.
const RAMP = Object.freeze({ faintest: 0.62 });

const boundsOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
  minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

function measureLabel(level, valueText, measureText, style) {
  const title = wrapLines(level.title, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
  const value = wrapLines(valueText, { style: TYPE_SCALE.bodyStrong, maxWidth: LABEL.text, wordCap: Infinity, measureText });
  const description = wrapLines(level.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
  return {
    title, value, description,
    width: Math.ceil(Math.max(title.width, value.width, description.width)),
    height: title.height + LABEL.lineGap + value.height + LABEL.lineGap + description.height,
  };
}

export function layoutZiggurat({ levels, valueLabel, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const values = levels.map(({ value }) => value);
  const format = amountFormatter(values, { prefix, suffix }, localize.language);
  const scale = Math.min(HEIGHT.tallest / Math.max(...values), HEIGHT.stack / values.reduce((sum, value) => sum + value, 0));
  const ledge = (FOOTPRINT.base - FOOTPRINT.top) / (2 * (levels.length - 1));
  const project = isometricProjection({ x: 0, y: 0, ...VIEW });

  let floor = 0;
  const tiers = levels.map((level, index) => {
    const inset = index * ledge, side = FOOTPRINT.base - 2 * inset, height = level.value * scale, z = floor;
    floor += height;
    const top = z + height;
    // Half a ledge in from the left and right corners, on the tier's own exposed ledge.
    const anchors = {
      left: project([inset + ledge / 2, inset + side - ledge / 2, top]),
      right: project([inset + side - ledge / 2, inset + ledge / 2, top]),
    };
    return { index, faces: boxFaces(project, [inset, inset, z], [side, side, height]), anchors, side: index % 2 ? "right" : "left" };
  });
  const base = [[0, 0], [FOOTPRINT.base, 0], [FOOTPRINT.base, FOOTPRINT.base], [0, FOOTPRINT.base]];
  const shadow = contactShadow(project, base, 0, SHADOW.spread);
  const pyramid = boundsOf([...tiers.flatMap(({ faces }) => [...faces.top, ...faces.left, ...faces.right]), ...shadow]);

  const texts = levels.map((level) => measureLabel(level, format(level.value), measureText, style));
  const columnWidth = (side) => Math.max(...tiers.filter((tier) => tier.side === side).map((tier) => texts[tier.index].width));
  const reach = markerExtent(LABEL.marker);
  const labels = ["left", "right"].flatMap((side) => {
    const members = tiers.filter((tier) => tier.side === side);
    const titleCenter = (tier) => texts[tier.index].title.style.lineSpacing / 2;
    const tops = spreadLabels(members.map((tier) => ({ center: tier.anchors[side][1] - titleCenter(tier) + texts[tier.index].height / 2, height: texts[tier.index].height })), { top: -Infinity, gap: LABEL.spread });
    const sign = side === "left" ? -1 : 1;
    const textX = side === "left" ? pyramid.minX - LABEL.gap : pyramid.maxX + LABEL.gap;
    const elbowX = side === "left" ? pyramid.minX - LABEL.elbow : pyramid.maxX + LABEL.elbow;
    return members.map((tier, order) => {
      const [anchorX, anchorY] = tier.anchors[side], text = texts[tier.index], top = tops[order];
      const lineY = roundCoordinate(top + titleCenter(tier));
      const start = [roundCoordinate(anchorX + sign * reach), anchorY], end = [roundCoordinate(textX - sign * LABEL.end), lineY];
      const leader = anchorY === lineY ? [start, end] : [start, [elbowX, anchorY], [elbowX, lineY], end];
      return { index: tier.index, side, text, textX: roundCoordinate(textX), top: roundCoordinate(top), anchor: tier.anchors[side], leader };
    });
  });

  const noteText = wrapLines(localize("Tier heights to scale: {0}. Footprints step evenly and show order only.", [valueLabel]), {
    style: TYPE_SCALE.small, maxWidth: pyramid.maxX - pyramid.minX + 2 * LABEL.gap, measureText,
  });
  const noteY = pyramid.maxY + NOTE.gap;
  const content = {
    minX: pyramid.minX - LABEL.gap - columnWidth("left"), maxX: pyramid.maxX + LABEL.gap + columnWidth("right"),
    minY: Math.min(pyramid.minY, ...labels.map((label) => label.top)),
    maxY: Math.max(noteY + noteText.height, ...labels.map((label) => label.top + label.text.height)),
  };
  const shift = [roundCoordinate(padding - content.minX), roundCoordinate(padding - content.minY)];
  return {
    width: evenCeil(content.maxX - content.minX + 2 * padding), height: evenCeil(content.maxY - content.minY + 2 * padding),
    shift, tiers, shadow, labels, note: { text: noteText, x: roundCoordinate((pyramid.minX + pyramid.maxX) / 2), y: roundCoordinate(noteY) },
  };
}

export function ZigguratBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme, ground = theme.grounds[0].background;
  const accent = options.accent ?? colors.accent, count = layout.tiers.length;
  const fills = options.colors === "palette"
    ? itemColors(count, { ...options, accent, palette: options.palette || colors.palette })
    : rampColors(accent, count, { faintest: RAMP.faintest, theme }).reverse();
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const leaderColor = readableInk(colors.muted, colors.contrast, ground, 3);
  return <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
    <SolidShadow kind="contact" points={layout.shadow} />
    {layout.tiers.map(({ index, faces }) => <StyleSolid key={index} faces={faces} color={fills[index]} treatment={paint} />)}
    {layout.labels.map(({ index, side, text, textX, top, anchor, leader }) => {
      const textAnchor = side === "left" ? "end" : "start";
      const valueY = top + text.title.height + LABEL.lineGap, descriptionY = valueY + text.value.height + LABEL.lineGap;
      return <g key={index}>
        {leader.length === 2
          ? <Connector x1={leader[0][0]} y1={leader[0][1]} x2={leader[1][0]} y2={leader[1][1]} color={leaderColor} lineWidth={1} />
          : <Connector route="orthogonal" points={leader} radius={4} color={leaderColor} lineWidth={1} />}
        <Marker x={anchor[0]} y={anchor[1]} size={LABEL.marker} color={fills[index]} />
        <TextLines textLines={text.title} x={textX} y={top} anchor={textAnchor} textColor={colors.strong} />
        <TextLines textLines={text.value} x={textX} y={valueY} anchor={textAnchor} textColor={readableInk(accentShade(fills[index], theme), colors.contrast, ground)} />
        <TextLines textLines={text.description} x={textX} y={descriptionY} anchor={textAnchor} textColor={colors.muted} />
      </g>;
    })}
    <TextLines textLines={layout.note.text} x={layout.note.x} y={layout.note.y} anchor="middle" textColor={colors.muted} />
  </g>;
}
