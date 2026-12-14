import React from "react";
import {
  Badge, BADGE_SIZES, Connector, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, isometricProjection, measureBadgeLabel, mixHex, ringSectorFaces,
  roundCoordinate, seriesColors, spreadLabels, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

const VIEW = Object.freeze({ unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * 0.5, unitZ: 1 });
// Treads are ring sectors between inner and outer radius, span degrees each, starting at start (floor degrees, 180 is the
// front) and climbing rise per tread; each is thickness tall.
const TREAD = Object.freeze({ inner: 46, outer: 190, span: 33, start: 125, rise: 30, thickness: 30, pastel: 0.06 });
// Labels stand gap px beyond the stair, a numbered badge then the text textGap past it, spread at least spread apart.
const LABEL = Object.freeze({ gap: 46, badge: "sm", textGap: 10, text: 220, titleGap: 2, spread: 14, dot: 3 });

export function layoutSpiralStaircase({ steps }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;
  const texts = steps.map((step, index) => {
    const title = wrapLines(step.title, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const description = wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    return {
      title, description, height: Math.max(badgeSize, title.height + LABEL.titleGap + description.height), width: Math.ceil(Math.max(title.width, description.width)),
      number: measureBadgeLabel(String(index + 1).padStart(2, "0"), { size: LABEL.badge, measureText }),
    };
  });
  const sideWidth = Math.max(...texts.map((text) => text.width)) + badgeSize + LABEL.textGap + LABEL.gap;
  const draft = isometricProjection({ x: 0, y: 0, ...VIEW });
  const treads = steps.map((step, index) => ({
    index, start: TREAD.start + index * TREAD.span, end: TREAD.start + (index + 1) * TREAD.span, z: index * TREAD.rise,
  }));
  const extent = treads.flatMap((tread) => ringSectorFaces(draft, [0, 0, tread.z], TREAD.inner, TREAD.outer, tread.start, tread.end, TREAD.thickness)).flatMap((faces) => [faces.top, ...faces.sides.map((side) => side.points)]).flat();
  const minX = Math.min(...extent.map(([x]) => x)), maxX = Math.max(...extent.map(([x]) => x));
  const minY = Math.min(...extent.map(([, y]) => y)), maxY = Math.max(...extent.map(([, y]) => y));
  const originX = padding + sideWidth - minX, originY = padding - minY;
  const project = isometricProjection({ x: originX, y: originY, ...VIEW });

  const solids = treads.map((tread) => {
    const faces = ringSectorFaces(project, [0, 0, tread.z], TREAD.inner, TREAD.outer, tread.start, tread.end, TREAD.thickness);
    const xs = faces.top.map(([x]) => x), ys = faces.top.map(([, y]) => y);
    const centroid = [xs.reduce((sum, x) => sum + x, 0) / xs.length, ys.reduce((sum, y) => sum + y, 0) / ys.length];
    return { ...tread, faces, centroid };
  });
  const stairCenter = project([0, 0, 0])[0];
  const sides = [-1, 1].map((side) => {
    const members = solids.filter((solid) => (solid.centroid[0] < stairCenter ? -1 : 1) === side);
    const tops = spreadLabels(members.map((solid) => ({ center: solid.centroid[1], height: texts[solid.index].height })), { top: padding, gap: LABEL.spread });
    return members.map((solid, order) => {
      const text = texts[solid.index];
      return { solid, text, side, y: tops[order] + text.height / 2 };
    });
  });
  const stairLeft = originX + minX, stairRight = originX + maxX;
  const labels = sides.flat().map(({ solid, text, side, y }) => {
    const badgeX = side < 0 ? stairLeft - LABEL.gap - badgeSize : stairRight + LABEL.gap;
    const textX = side < 0 ? badgeX - LABEL.textGap : badgeX + badgeSize + LABEL.textGap;
    return {
      index: solid.index, text, side, anchor: side < 0 ? "end" : "start",
      leader: { from: solid.centroid.map(roundCoordinate), to: [roundCoordinate(side < 0 ? badgeX + badgeSize : badgeX), roundCoordinate(y)] },
      badgeX: roundCoordinate(badgeX), badgeY: roundCoordinate(y - badgeSize / 2), textX: roundCoordinate(textX),
      titleY: roundCoordinate(y - (text.title.height + LABEL.titleGap + text.description.height) / 2), bottom: y + text.height / 2,
    };
  });
  const bottom = Math.max(originY + maxY, ...labels.map((label) => label.bottom));
  return {
    width: evenCeil(stairRight + LABEL.gap + sideWidth - LABEL.gap + padding), height: evenCeil(bottom + padding),
    solids, labels,
  };
}

export function SpiralStaircaseBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const tones = seriesColors(layout.solids.length, { palette: options.palette || colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    {layout.solids.map((solid) => {
      const fill = mixHex(tones[solid.index], colors.surface, TREAD.pastel);
      return <g key={solid.index}>
        <StyleSolid faces={solid.faces} color={fill} treatment={paint} />
        <circle cx={roundCoordinate(solid.centroid[0])} cy={roundCoordinate(solid.centroid[1])} r={LABEL.dot} fill={textOn(fill)} />
      </g>;
    })}
    {layout.labels.map((label) => <Connector key={label.index} x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={colors.muted} lineWidth={1} />)}
    {layout.labels.map((label) => {
      const tone = tones[label.index];
      return <g key={label.index}>
        <Badge label={label.text.number} size={LABEL.badge} x={label.badgeX} y={label.badgeY} color={tone} variant="solid" />
        <TextLines textLines={label.text.title} x={label.textX} y={label.titleY} anchor={label.anchor} textColor={accentShade(tone, theme)} />
        <TextLines textLines={label.text.description} x={label.textX} y={label.titleY + label.text.title.height + LABEL.titleGap} anchor={label.anchor} textColor={colors.muted} />
      </g>;
    })}
  </g>;
}
