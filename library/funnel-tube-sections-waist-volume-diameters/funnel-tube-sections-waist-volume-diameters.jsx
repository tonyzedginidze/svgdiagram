import React from "react";
import {
  englishLabels,
  Connector, StyleShape, TYPE_SCALE, TextLines, accentShade, amountFormatter, evenCeil, itemColors, mixHex, prismFaceFills, roundCoordinate, styleGeometry, styleText,
  sumAmounts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Page pixels per unit of depth toward the viewer: how wide a cross-section's ellipse is drawn beside its height.
const VIEW = Object.freeze({ depth: 0.28 });
// The widest section's diameter; a conical joint's length; the points sampled along each half-ellipse; the inlet's wall
// around its open bore.
const TUBE = Object.freeze({ diameter: 112, joint: 36, samples: 24, wall: 4 });
// How far the arrowhead's base stands proud of the last section, and its length to the tip.
const HEAD = Object.freeze({ lip: 12, length: 46 });
// Stage labels wrap at width and stand gap above their section; a section is at least minLength long; change labels keep
// spread apart; the scale note sits noteGap under the change labels, at most noteWidth wide.
const LABEL = Object.freeze({ width: 108, minLength: 84, gap: 10, spread: 16, lineGap: 2, noteGap: 14, noteWidth: 560 });
// A change arrow starts gap under the tube, runs at least minimum long and stops labelGap above its label.
const ARROW = Object.freeze({ gap: 5, minimum: 24, labelGap: 6, lineWidth: 1.5 });
// How far the inlet's bore darkens toward the theme's ink, and the seam drawn where two parts of the tube meet.
const BORE_SHADE = 0.4;
const SEAM = Object.freeze({ width: 1, opacity: 0.7 });

// A point on the circle of radius r around the tube's axis at x, angle measured from the side facing the viewer upward.
const tubePoint = (origin, x, r, angle) => [roundCoordinate(origin.x + x + VIEW.depth * r * Math.cos(angle)), roundCoordinate(origin.y - r * Math.sin(angle))];

function arc(origin, x, r, from, to) {
  return Array.from({ length: TUBE.samples + 1 }, (_, step) => tubePoint(origin, x, r, from + ((to - from) * step) / TUBE.samples));
}

const distinct = (points) => points.filter((point, index) => {
  const previous = points[(index - 1 + points.length) % points.length];
  return point[0] !== previous[0] || point[1] !== previous[1];
});

// Where the silhouette leaves the circles of a frustum from x0 (radius r0) to x1 (radius r1): both ellipses are
// homothetic, so the outer tangents touch them at the same angle.
const tangentAngle = (x0, r0, x1, r1) => Math.acos((-VIEW.depth * (r1 - r0)) / (x1 - x0));

// The visible wall of a frustum seen from the inlet side: the far end's facing arc, the top tangent, the near end's
// facing arc back, and the bottom tangent. The near end's own face is the neighbour's, or the inlet's.
function frustumWall(origin, x0, r0, x1, r1) {
  const turn = tangentAngle(x0, r0, x1, r1);
  return {
    points: distinct([...arc(origin, x1, r1, -turn, turn), ...arc(origin, x0, r0, turn, -turn)]),
    seam: arc(origin, x0, r0, turn, -turn),
    bottom: [tubePoint(origin, x0, r0, -turn), tubePoint(origin, x1, r1, -turn)],
  };
}

const ellipse = (origin, x, r) => distinct(arc(origin, x, r, 0, 2 * Math.PI));

// The y of the segment [a, b] at x.
const yAt = ([[ax, ay], [bx, by]], x) => ay + ((by - ay) * (x - ax)) / (bx - ax);

function stack(blocks) {
  return { blocks, width: Math.ceil(Math.max(...blocks.map((block) => block.width))), height: blocks.reduce((sum, block) => sum + block.height, 0) + LABEL.lineGap * (blocks.length - 1) };
}

export function layoutTubeSections({ stages, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const values = stages.map((stage) => stage.value);
  const changes = values.slice(1).map((value, index) => sumAmounts([value, -values[index]]));
  const format = amountFormatter([...values, ...changes], { prefix, suffix }, localize.language);
  const scale = TUBE.diameter / 2 / Math.max(...values);
  const radii = values.map((value) => value * scale);
  const stageTexts = stages.map((stage) => stack([
    wrapLines(stage.name, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText }),
    wrapLines(format(stage.value), { style: TYPE_SCALE.bodyStrong, maxWidth: LABEL.width, wordCap: Infinity, measureText }),
  ]));
  const length = Math.max(LABEL.minLength, ...stageTexts.map((text) => text.width));
  const pitch = length + TUBE.joint;
  const changeWidth = pitch - LABEL.spread;
  const changeTexts = changes.map((change) => stack([
    wrapLines(change > 0 ? `+${format(change)}` : format(change), { style: TYPE_SCALE.bodyStrong, maxWidth: changeWidth, measureText }),
    wrapLines(change > 0 ? localize("joined") : localize("left"), { style: TYPE_SCALE.small, maxWidth: changeWidth, measureText }),
  ]));
  const starts = radii.map((_, index) => index * pitch);
  const end = starts.at(-1) + length, headRadius = radii.at(-1) + HEAD.lip;
  const tubeWidth = end + HEAD.length + VIEW.depth * radii[0];
  const note = wrapLines(localize("Section diameters drawn to scale with each stage's volume · changes are net differences between neighbouring stages"), {
    style: TYPE_SCALE.small, maxWidth: Math.min(LABEL.noteWidth, tubeWidth - LABEL.gap), measureText,
  });
  const widest = Math.max(...radii);

  const build = (origin) => {
    const sections = radii.map((radius, index) => ({ index, wall: frustumWall(origin, starts[index], radius, starts[index] + length, radius) }));
    const joints = changes.map((change, index) => {
      const x0 = starts[index] + length, x1 = starts[index + 1];
      const wall = frustumWall(origin, x0, radii[index], x1, radii[index + 1]);
      const arrowX = roundCoordinate(origin.x + (x0 + x1) / 2);
      return { index, change, wall, arrowX, tubeY: roundCoordinate(yAt(wall.bottom, arrowX) + ARROW.gap) };
    });
    const rowY = roundCoordinate(origin.y + widest + ARROW.gap + ARROW.minimum + ARROW.labelGap);
    const arrows = joints.map((joint) => {
      const text = changeTexts[joint.index], [near, far] = [joint.tubeY, rowY - ARROW.labelGap];
      return {
        ...joint, text, textY: rowY,
        from: joint.change < 0 ? [joint.arrowX, near] : [joint.arrowX, far],
        to: joint.change < 0 ? [joint.arrowX, far] : [joint.arrowX, near],
      };
    });
    const labels = radii.map((radius, index) => {
      const text = stageTexts[index];
      return { index, text, x: roundCoordinate(origin.x + starts[index] + length / 2), y: roundCoordinate(origin.y - radius - LABEL.gap - text.height) };
    });
    const inlet = { rim: ellipse(origin, 0, radii[0]), bore: ellipse(origin, 0, radii[0] - TUBE.wall) };
    const head = { base: ellipse(origin, end, headRadius), wall: frustumWall(origin, end, headRadius, end + HEAD.length, 0) };
    const noteY = roundCoordinate(rowY + Math.max(...changeTexts.map((text) => text.height)) + LABEL.noteGap);
    const notePlace = { x: roundCoordinate(origin.x - VIEW.depth * radii[0]), y: noteY };
    const points = [
      ...sections.flatMap((section) => section.wall.points), ...joints.flatMap((joint) => joint.wall.points), ...inlet.rim, ...head.base, ...head.wall.points,
      ...labels.flatMap((label) => [[label.x - label.text.width / 2, label.y], [label.x + label.text.width / 2, label.y]]),
      ...arrows.flatMap((arrow) => [[arrow.arrowX - arrow.text.width / 2, arrow.textY + arrow.text.height], [arrow.arrowX + arrow.text.width / 2, arrow.textY]]),
      [notePlace.x, notePlace.y], [notePlace.x + note.width, notePlace.y + note.height],
    ];
    const bounds = { minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)) };
    return { sections, joints, arrows, labels, inlet, head, note: { textLines: note, ...notePlace }, bounds };
  };
  const draft = build({ x: 0, y: 0 }).bounds;
  const scene = build({ x: Math.ceil(padding - draft.minX), y: Math.ceil(padding - draft.minY) });
  return { ...scene, width: evenCeil(scene.bounds.maxX + padding), height: evenCeil(scene.bounds.maxY + padding) };
}

function TextStack({ text, x, y, colors }) {
  let top = y;
  return <g>
    {text.blocks.map((block, index) => {
      const at = top;
      top += block.height + LABEL.lineGap;
      return <TextLines key={index} textLines={block} x={x} y={at} anchor="middle" textColor={colors[index]} />;
    })}
  </g>;
}

const polyline = (points) => points.map((point) => point.join(",")).join(" ");

export function TubeSectionsBody({ layout, options }) {
  const theme = useTheme();
  const tones = itemColors(layout.sections.length, { ...options, accent: theme.colors.accent, palette: options.palette || theme.colors.palette });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const steel = prismFaceFills(theme.colors.line, theme), first = prismFaceFills(tones[0], theme), last = prismFaceFills(tones.at(-1), theme);
  const seam = (points, key) => theme.mode !== "dark" && <polyline key={key} points={polyline(points)} fill="none" stroke={theme.colors.surface} strokeOpacity={SEAM.opacity} strokeWidth={SEAM.width} strokeLinecap="round" />;
  return <g>
    <StyleShape points={layout.head.wall.points} color={last.left} treatment={paint} radius={0} light="upright" />
    <StyleShape points={layout.head.base} color={last.top} treatment={paint} radius={0} />
    {layout.joints.map((joint) => <g key={`joint-${joint.index}`}>
      <StyleShape points={joint.wall.points} color={steel.left} treatment={paint} radius={0} light="upright" />
      {seam(joint.wall.seam)}
    </g>)}
    {layout.sections.map((section) => <g key={`section-${section.index}`}>
      <StyleShape points={section.wall.points} color={prismFaceFills(tones[section.index], theme).left} treatment={paint} radius={0} light="upright" />
      {section.index > 0 && seam(section.wall.seam)}
    </g>)}
    <StyleShape points={layout.inlet.rim} color={first.top} treatment={paint} radius={0} />
    <polygon points={polyline(layout.inlet.bore)} fill={mixHex(tones[0], theme.colors.strong, BORE_SHADE)} />
    {layout.labels.map((label) => <TextStack key={`label-${label.index}`} text={label.text} x={label.x} y={label.y} colors={[theme.colors.strong, accentShade(tones[label.index], theme)]} />)}
    {layout.arrows.map((arrow) => {
      const joined = arrow.change > 0, color = joined ? accentShade(theme.colors.accent, theme) : theme.colors.muted;
      return <g key={`arrow-${arrow.index}`}>
        <Connector x1={arrow.from[0]} y1={arrow.from[1]} x2={arrow.to[0]} y2={arrow.to[1]} color={color} lineWidth={ARROW.lineWidth} head />
        <TextStack text={arrow.text} x={arrow.arrowX} y={arrow.textY} colors={[joined ? color : theme.colors.strong, theme.colors.muted]} />
      </g>;
    })}
    <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} textColor={theme.colors.muted} />
  </g>;
}
