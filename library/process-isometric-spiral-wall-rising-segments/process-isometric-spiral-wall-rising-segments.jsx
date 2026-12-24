import React from "react";
import {
  englishLabels,
  Badge, BADGE_SIZES, Connector, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, evenCeil, extrusionFaces, floorCirclePoint, interiorLabelPoint,
  isometricProjection, measureBadgeLabel, mixHex, roundCoordinate, seriesColors, spreadLabels, styleGeometry, styleText, textOn, useTheme, visibleParts, wrapLines,
} from "svgdiagram-ai/kit";

// A steep view, so the inner turns show above the taller outer wall in front of them.
const VIEW = Object.freeze({ unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * 0.56, unitZ: 0.88 });
// The wall's centerline starts core grid units from the middle and moves out pitch units per turn over turns turns,
// ending at the floor angle end (90 is the page's right, 180 the front). It is thickness thick and the largest value
// stands height tall; it is sampled at least every sample degrees.
const SPIRAL = Object.freeze({ core: 24, pitch: 62, turns: 2.25, end: 125, thickness: 12, height: 118, sample: 4, lengthStep: 0.5, pastel: 0.06 });
// Labels stand gap px beyond the spiral, a numbered badge then the text textGap past it, spread at least spread apart;
// lines stack lineGap apart, and the key sits keyGap below everything.
const LABEL = Object.freeze({ gap: 40, badge: "sm", textGap: 10, text: 200, lineGap: 2, spread: 14, dot: 3, keyGap: 18 });

const sweep = SPIRAL.turns * 360;
const floorAngle = (theta) => SPIRAL.end - sweep + theta;
const radiusAt = (theta) => SPIRAL.core + (SPIRAL.pitch * theta) / 360;

// The spiral angle at each stage boundary, so that every segment's length along the centerline is its share of the
// summed durations.
function stageBoundaries(durations) {
  const slope = SPIRAL.pitch / (2 * Math.PI), step = SPIRAL.lengthStep;
  const lengths = [0];
  for (let theta = step; theta <= sweep + 1e-9; theta += step) {
    const middle = radiusAt(theta - step / 2);
    lengths.push(lengths.at(-1) + Math.hypot(middle, slope) * (step * Math.PI) / 180);
  }
  const total = durations.reduce((sum, duration) => sum + duration, 0);
  let elapsed = 0;
  return [0, ...durations.map((duration, index) => {
    elapsed += duration;
    if (index === durations.length - 1) return sweep;
    const target = (elapsed / total) * lengths.at(-1);
    const at = lengths.findIndex((length) => length >= target);
    return (at - 1 + (target - lengths[at - 1]) / (lengths[at] - lengths[at - 1])) * step;
  })];
}

// The wall's floor outline between two spiral angles: its outer edge forward, its inner edge back.
function wallRing(from, to) {
  const count = Math.max(1, Math.ceil((to - from) / SPIRAL.sample));
  const thetas = Array.from({ length: count + 1 }, (_, index) => from + ((to - from) * index) / count);
  const edge = (offset) => thetas.map((theta) => floorCirclePoint([0, 0], radiusAt(theta) + offset, floorAngle(theta)));
  return [...edge(SPIRAL.thickness / 2), ...edge(-SPIRAL.thickness / 2).reverse()];
}

// Each stage's wall cut at the page's left and right silhouette (floor angles 90 + 180k), so every piece is one half
// turn's front or back arc. Back arcs paint first, outer turns before inner, each from its farthest piece; then front
// arcs, inner turns before outer, each ending with its nearest piece.
function wallPieces(boundaries, heights) {
  const pieces = heights.flatMap((height, stage) => {
    const from = boundaries[stage], to = boundaries[stage + 1];
    const cuts = [];
    for (let half = Math.ceil((floorAngle(from) - 90) / 180); 90 + half * 180 < floorAngle(to); half++) {
      const theta = 90 + half * 180 - floorAngle(0);
      if (theta > from) cuts.push(theta);
    }
    return [from, ...cuts, to].slice(0, -1).map((start, index, starts) => {
      const end = [...starts.slice(1), to][index];
      const half = Math.floor((floorAngle((start + end) / 2) - 90) / 180), middle = 180 + half * 180;
      return { stage, height, start, end, half, front: half % 2 === 0, distance: Math.max(0, floorAngle(start) - middle, middle - floorAngle(end)) };
    });
  });
  const back = pieces.filter((piece) => !piece.front).sort((a, b) => b.half - a.half || a.distance - b.distance);
  const front = pieces.filter((piece) => piece.front).sort((a, b) => a.half - b.half || b.distance - a.distance);
  return [...back, ...front];
}

const facePolygons = (faces) => [...faces.sides.map((side) => side.points), faces.top];

function extentOf(points) {
  return {
    minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
    minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
  };
}

export function layoutSpiralWall({ stages, valueLabel, unit, durationUnit }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;
  const valueText = amountFormatter(stages.map((stage) => stage.value), { suffix: unit }, localize.language);
  const durationText = amountFormatter(stages.map((stage) => stage.duration), { suffix: durationUnit }, localize.language);
  const texts = stages.map((stage, index) => {
    const title = wrapLines(stage.title, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const figures = wrapLines(`${valueText(stage.value)} · ${durationText(stage.duration)}`, { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const description = wrapLines(stage.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const textHeight = title.height + figures.height + description.height + 2 * LABEL.lineGap;
    return {
      title, figures, description, textHeight, height: Math.max(badgeSize, textHeight), width: Math.ceil(Math.max(title.width, figures.width, description.width)),
      number: measureBadgeLabel(String(index + 1).padStart(2, "0"), { size: LABEL.badge, measureText }),
    };
  });

  const tallest = Math.max(...stages.map((stage) => stage.value));
  const heights = stages.map((stage) => (stage.value / tallest) * SPIRAL.height);
  const pieces = wallPieces(stageBoundaries(stages.map((stage) => stage.duration)), heights);
  const solidsAt = (project) => pieces.map((piece) => ({ ...piece, faces: extrusionFaces(project, [wallRing(piece.start, piece.end)], 0, piece.height) }));
  const draft = solidsAt(isometricProjection({ x: 0, y: 0, ...VIEW }));
  const draftExtent = extentOf(draft.flatMap((solid) => facePolygons(solid.faces).flat()));
  const center = isometricProjection({ x: 0, y: 0, ...VIEW })([0, 0, 0])[0];

  // Each stage's leader starts at the roomiest point of what its wall leaves in view once nearer pieces are painted.
  const anchorsOf = (solids) => stages.map((_, stage) => interiorLabelPoint(solids.flatMap((solid, order) => solid.stage !== stage ? [] : facePolygons(solid.faces).flatMap((polygon) => (
    visibleParts(polygon, solids.slice(order + 1).flatMap((later) => facePolygons(later.faces)))
  )))));
  const sideOf = anchorsOf(draft).map((anchor) => (anchor.x < center ? -1 : 1));
  const sideWidth = (sign) => {
    const widths = texts.filter((_, index) => sideOf[index] === sign).map((text) => text.width);
    return widths.length ? Math.max(...widths) + badgeSize + LABEL.textGap + LABEL.gap : 0;
  };
  const leftWidth = sideWidth(-1), rightWidth = sideWidth(1);
  const project = isometricProjection({ x: Math.ceil(padding + leftWidth - draftExtent.minX), y: Math.ceil(padding - draftExtent.minY), ...VIEW });
  const solids = solidsAt(project);
  const anchors = anchorsOf(solids);
  const spiral = extentOf(solids.flatMap((solid) => facePolygons(solid.faces).flat()));

  const labels = [-1, 1].flatMap((sign) => {
    const members = stages.map((_, index) => index).filter((index) => sideOf[index] === sign);
    const tops = spreadLabels(members.map((index) => ({ center: anchors[index].y, height: texts[index].height })), { top: padding, gap: LABEL.spread });
    return members.map((index, order) => {
      const text = texts[index], y = tops[order] + text.height / 2;
      const badgeX = sign < 0 ? spiral.minX - LABEL.gap - badgeSize : spiral.maxX + LABEL.gap;
      const textX = sign < 0 ? badgeX - LABEL.textGap : badgeX + badgeSize + LABEL.textGap;
      const titleY = roundCoordinate(y - text.textHeight / 2);
      const figuresY = roundCoordinate(titleY + text.title.height + LABEL.lineGap);
      return {
        index, text, anchor: sign < 0 ? "end" : "start",
        leader: { from: [anchors[index].x, anchors[index].y], to: [roundCoordinate(sign < 0 ? badgeX + badgeSize : badgeX), roundCoordinate(y)] },
        badgeX: roundCoordinate(badgeX), badgeY: roundCoordinate(y - badgeSize / 2), textX: roundCoordinate(textX),
        titleY, figuresY, descriptionY: roundCoordinate(figuresY + text.figures.height + LABEL.lineGap), bottom: y + text.height / 2,
      };
    });
  });

  const width = evenCeil(spiral.maxX + rightWidth + padding);
  const key = wrapLines(localize("Wall height: {0}, drawn from zero · Length along the spiral: {1}", [valueLabel, durationUnit]), { style: TYPE_SCALE.small, maxWidth: width - 2 * padding, measureText });
  const keyY = roundCoordinate(Math.max(spiral.maxY, ...labels.map((label) => label.bottom)) + LABEL.keyGap);
  return {
    width, height: evenCeil(keyY + key.height + padding),
    solids, labels, key: { lines: key, x: roundCoordinate(width / 2), y: keyY },
  };
}

export function SpiralWallBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const tones = seriesColors(layout.labels.length, { palette: options.palette || colors.palette, theme });
  const fills = tones.map((tone) => mixHex(tone, colors.surface, SPIRAL.pastel));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    {layout.solids.map((solid, index) => <StyleSolid key={index} faces={solid.faces} color={fills[solid.stage]} treatment={paint} />)}
    {layout.labels.map((label) => <Connector key={label.index} x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={colors.muted} lineWidth={1} />)}
    {layout.labels.map((label) => <circle key={label.index} cx={label.leader.from[0]} cy={label.leader.from[1]} r={LABEL.dot} fill={textOn(fills[label.index])} />)}
    {layout.labels.map((label) => {
      const tone = tones[label.index];
      return <g key={label.index}>
        <Badge label={label.text.number} size={LABEL.badge} x={label.badgeX} y={label.badgeY} color={tone} variant="solid" />
        <TextLines textLines={label.text.title} x={label.textX} y={label.titleY} anchor={label.anchor} textColor={accentShade(tone, theme)} />
        <TextLines textLines={label.text.figures} x={label.textX} y={label.figuresY} anchor={label.anchor} textColor={colors.strong} />
        <TextLines textLines={label.text.description} x={label.textX} y={label.descriptionY} anchor={label.anchor} textColor={colors.muted} />
      </g>;
    })}
    <TextLines textLines={layout.key.lines} x={layout.key.x} y={layout.key.y} anchor="middle" textColor={colors.muted} />
  </g>;
}
