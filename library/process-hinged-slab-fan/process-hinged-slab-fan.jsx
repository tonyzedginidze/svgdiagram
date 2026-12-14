import React from "react";
import {
  Badge, BADGE_SIZES, Connector, StyleSolid, TYPE_SCALE, TextLines, accentShade, evenCeil, extrusionFaces, isometricProjection, measureBadgeLabel, mixHex,
  roundCoordinate, seriesColors, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

const VIEW = Object.freeze({ unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * 0.55, unitZ: 1 });
// Every slab is length long, thick and deep along the hinge; slabs turn from first (lying flat) to last degrees
// (nearly upright), and each starts clear of the hinge far enough that neighbours never touch, plus clearance.
const SLAB = Object.freeze({ length: 250, thickness: 22, depth: 150, first: 0, last: 84, clearance: 10, pastel: 0.06 });
// Labels stand gap px beyond the fan, a numbered badge then the text textGap past it, spread at least spread apart;
// slabs turned less than split degrees label on the left.
const LABEL = Object.freeze({ gap: 40, badge: "sm", textGap: 10, text: 210, titleGap: 2, spread: 14, split: 70, dot: 3 });

const turnOf = (index, count) => ((SLAB.first + ((SLAB.last - SLAB.first) * index) / (count - 1)) * Math.PI) / 180;

// A slab's cross-section across the hinge, in [u, z]: a rectangle along the ray at angle turn, rising to the left
// from the hinge line, which runs along v at half a thickness above the floor.
function slabProfile(turn, start) {
  const along = [-Math.cos(turn), Math.sin(turn)], across = [Math.sin(turn), Math.cos(turn)], half = SLAB.thickness / 2;
  const at = (reach, side) => [along[0] * reach + across[0] * side, half + along[1] * reach + across[1] * side];
  return [at(start, -half), at(start + SLAB.length, -half), at(start + SLAB.length, half), at(start, half)];
}

// Slabs are extruded along v, toward the viewer: the profile plane is [u, z] and the cap the slab's front end.
const slabView = (project) => ([u, z, v]) => project([u, v, z]);

// The lit roles of a slab's faces: the extrusion tags sides by whether they face up (its "left") or right, and its cap
// is the slab's front. The largest upward face is the slab's top; the front takes the base color.
function slabFaces(faces) {
  const upward = faces.sides.filter((side) => side.facing === "left");
  const topCandidates = upward.length ? upward : faces.sides;
  const area = (points) => Math.abs(points.reduce((sum, [x, y], index) => {
    const [nextX, nextY] = points[(index + 1) % points.length];
    return sum + x * nextY - nextX * y;
  }, 0));
  const top = topCandidates.reduce((largest, side) => (area(side.points) > area(largest.points) ? side : largest));
  return {
    top: top.points,
    sides: [{ facing: "left", points: faces.top }, ...faces.sides.filter((side) => side !== top).map((side) => ({ facing: side.facing === "left" ? "left" : "right", points: side.points }))],
  };
}

export function layoutHingedSlabFan({ steps }, measureText, options) {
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
  const step = turnOf(1, steps.length) - turnOf(0, steps.length);
  const start = SLAB.thickness / (2 * Math.tan(step / 2)) + SLAB.clearance;
  const slabsAt = (project) => steps.map((_, index) => {
    const turn = turnOf(index, steps.length);
    const faces = slabFaces(extrusionFaces(slabView(project), [slabProfile(turn, start)], 0, SLAB.depth));
    const reach = start + SLAB.length;
    const end = project([-Math.cos(turn) * reach, SLAB.depth, SLAB.thickness / 2 + Math.sin(turn) * reach]);
    return { index, turn, faces, end };
  });
  const extentOf = (slabs) => {
    const points = slabs.flatMap((slab) => [slab.faces.top, ...slab.faces.sides.map((side) => side.points)]).flat();
    return { minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)) };
  };
  const side = (slab) => ((slab.turn * 180) / Math.PI < LABEL.split ? -1 : 1);
  const sideWidth = (sign) => {
    const widths = slabsAt(isometricProjection({ x: 0, y: 0, ...VIEW })).filter((slab) => side(slab) === sign).map((slab) => texts[slab.index].width);
    return widths.length ? Math.max(...widths) + badgeSize + LABEL.textGap + LABEL.gap : 0;
  };
  const draft = extentOf(slabsAt(isometricProjection({ x: 0, y: 0, ...VIEW })));
  const leftWidth = sideWidth(-1), rightWidth = sideWidth(1);
  const project = isometricProjection({ x: padding + leftWidth - draft.minX, y: padding - draft.minY, ...VIEW });
  const slabs = slabsAt(project);
  const fan = extentOf(slabs);

  const labels = [-1, 1].flatMap((sign) => {
    const members = slabs.filter((slab) => side(slab) === sign);
    const tops = spreadLabels(members.map((slab) => ({ center: slab.end[1], height: texts[slab.index].height })), { top: padding, gap: LABEL.spread });
    return members.map((slab, order) => {
      const text = texts[slab.index], y = tops[order] + text.height / 2;
      const badgeX = sign < 0 ? fan.minX - LABEL.gap - badgeSize : fan.maxX + LABEL.gap;
      const textX = sign < 0 ? badgeX - LABEL.textGap : badgeX + badgeSize + LABEL.textGap;
      return {
        index: slab.index, text, anchor: sign < 0 ? "end" : "start",
        leader: { from: slab.end.map(roundCoordinate), to: [roundCoordinate(sign < 0 ? badgeX + badgeSize : badgeX), roundCoordinate(y)] },
        badgeX: roundCoordinate(badgeX), badgeY: roundCoordinate(y - badgeSize / 2), textX: roundCoordinate(textX),
        titleY: roundCoordinate(y - (text.title.height + LABEL.titleGap + text.description.height) / 2), bottom: y + text.height / 2,
      };
    });
  });
  return {
    width: evenCeil(fan.maxX + rightWidth + padding), height: evenCeil(Math.max(fan.maxY, ...labels.map((label) => label.bottom)) + padding),
    slabs, labels,
  };
}

export function HingedSlabFanBody({ layout, options }) {
  const theme = useTheme();
  const tones = seriesColors(layout.slabs.length, { palette: options.palette || theme.colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    {layout.slabs.map((slab) => <StyleSolid key={slab.index} faces={slab.faces} color={mixHex(tones[slab.index], theme.colors.surface, SLAB.pastel)} treatment={paint} />)}
    {layout.labels.map((label) => <Connector key={label.index} x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={theme.colors.muted} lineWidth={1} />)}
    {layout.labels.map((label) => <circle key={label.index} cx={label.leader.from[0]} cy={label.leader.from[1]} r={LABEL.dot} fill={theme.colors.muted} />)}
    {layout.labels.map((label) => {
      const tone = tones[label.index];
      return <g key={label.index}>
        <Badge label={label.text.number} size={LABEL.badge} x={label.badgeX} y={label.badgeY} color={tone} variant="solid" />
        <TextLines textLines={label.text.title} x={label.textX} y={label.titleY} anchor={label.anchor} textColor={accentShade(tone, theme)} />
        <TextLines textLines={label.text.description} x={label.textX} y={label.titleY + label.text.title.height + LABEL.titleGap} anchor={label.anchor} textColor={theme.colors.muted} />
      </g>;
    })}
  </g>;
}
