import React from "react";
import {
  Badge, BADGE_SIZES, Connector, Pill, SolidShadow, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, boxFaces, contactShadow, evenCeil,
  isometricProjection, measureBadgeLabel, measurePill, mixHex, prismFaces, roundCoordinate, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

export const DOOR_KINDS = Object.freeze(["closed", "ajar", "open"]);

const VIEW = Object.freeze({ unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * 0.5, unitZ: 1 });
// Every step is a solid block from the floor: width across the stair, run deep along the climb, rise taller than the last.
const STAIR = Object.freeze({ width: 118, run: 66, rise: 44, contact: 3, neutral: 0.7 });
// A door stands back from each tread's back edge, left from the stair's left side: a frame of jamb-thick posts and head
// depth deep around an opening width wide and height tall, holding a leaf thick, hinged on its left post.
const DOOR = Object.freeze({ back: 6, left: 40, width: 40, height: 76, jamb: 6, depth: 9, leaf: 4, knobAlong: 0.84, knobHeight: 0.47, knob: 2.4 });
// How far each kind of door turns open, in degrees toward the viewer.
const SWING = Object.freeze({ closed: 0, ajar: 24, open: 106 });
// Light comes from a point away grid units behind the middle of each doorway, stops margin short of the tread's front,
// and is the accent washed this far toward the card surface.
const LIGHT = Object.freeze({ away: 46, margin: 6, wash: 0.74 });
// Labels stand gap px left of the stair, a numbered badge then text textGap past it: a title with its status pill pillGap
// to its right, the description rowGap below, blocks spread apart. Leaders start at each door head's top left corner.
const LABEL = Object.freeze({ gap: 34, badge: "sm", textGap: 10, text: 250, pillGap: 8, rowGap: 4, spread: 12, dot: 3, pill: "sm" });

const outline = (points) => points.map((point) => point.join(",")).join(" ");

// The floor wedge a doorway lights: rays from a point behind the opening's middle through the opening, cut off on the
// hinge side by the ray that grazes the leaf's free edge, running forward until reach. Null when the door is shut.
function lightWedge([u0, v0], turn, reach) {
  if (turn === 0) return null;
  const source = [u0 + DOOR.width / 2, v0 - LIGHT.away];
  const free = [u0 + DOOR.width * Math.cos(turn), v0 + DOOR.width * Math.sin(turn)];
  const along = (through, v) => {
    const t = (v - source[1]) / (through[1] - source[1]);
    return [source[0] + (through[0] - source[0]) * t, v];
  };
  const latch = [u0 + DOOR.width, v0];
  return [along(free, v0), latch, along(latch, reach), along(free, reach)];
}

// The leaf's floor footprint: a thin rectangle from the hinge along the swing, its thickness behind the face that shows
// when closed.
function leafFootprint([u0, v0], turn) {
  const along = [Math.cos(turn), Math.sin(turn)], behind = [Math.sin(turn), -Math.cos(turn)];
  const at = (s, t) => [u0 + along[0] * s + behind[0] * t, v0 + along[1] * s + behind[1] * t];
  return [at(0, 0), at(DOOR.width, 0), at(DOOR.width, DOOR.leaf), at(0, DOOR.leaf)];
}

// The handle sits on whichever face of the leaf turns toward the viewer.
function knobPoint([u0, v0], turn, z) {
  const along = [Math.cos(turn), Math.sin(turn)], behind = [Math.sin(turn), -Math.cos(turn)];
  const depth = Math.cos(turn) - Math.sin(turn) > 0 ? 0 : DOOR.leaf;
  const s = DOOR.width * DOOR.knobAlong;
  return [u0 + along[0] * s + behind[0] * depth, v0 + along[1] * s + behind[1] * depth, z + DOOR.height * DOOR.knobHeight];
}

function stairAt(project, steps) {
  return steps.map((step, index) => {
    const back = -(index + 1) * STAIR.run, z = (index + 1) * STAIR.rise;
    const hinge = [DOOR.left, back + DOOR.back + DOOR.depth];
    const turn = (SWING[step.kind] * Math.PI) / 180;
    const frameBack = hinge[1] - DOOR.depth;
    const posts = [
      boxFaces(project, [DOOR.left - DOOR.jamb, frameBack, z], [DOOR.jamb, DOOR.depth, DOOR.height]),
      boxFaces(project, [DOOR.left + DOOR.width, frameBack, z], [DOOR.jamb, DOOR.depth, DOOR.height]),
      boxFaces(project, [DOOR.left - DOOR.jamb, frameBack, z + DOOR.height], [DOOR.width + 2 * DOOR.jamb, DOOR.depth, DOOR.jamb]),
    ];
    const opening = [[DOOR.left, frameBack, z], [DOOR.left + DOOR.width, frameBack, z], [DOOR.left + DOOR.width, frameBack, z + DOOR.height], [DOOR.left, frameBack, z + DOOR.height]].map(project);
    const wedge = lightWedge(hinge, turn, back + STAIR.run - LIGHT.margin);
    return {
      index, kind: step.kind,
      block: boxFaces(project, [0, back, 0], [STAIR.width, STAIR.run, z]),
      posts, opening, leaf: prismFaces(project, leafFootprint(hinge, turn), z, DOOR.height),
      light: wedge && wedge.map(([u, v]) => project([u, v, z])),
      knob: project(knobPoint(hinge, turn, z)),
      anchor: project([DOOR.left - DOOR.jamb, hinge[1], z + DOOR.height + DOOR.jamb]),
    };
  });
}

const solidPoints = (faces) => [faces.top, ...(faces.sides ? faces.sides.map((side) => side.points) : [faces.left, faces.right])].flat();

export function layoutStairDoors({ steps }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;
  const texts = steps.map((step, index) => {
    const pill = measurePill(step.status, { size: LABEL.pill, measureText });
    const title = wrapLines(step.title, { style: style.title, maxWidth: LABEL.text - pill.width - LABEL.pillGap, wordCap: Infinity, measureText });
    const description = wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const head = Math.max(title.height, pill.height);
    return {
      title, pill, description, head, height: Math.max(badgeSize, head + LABEL.rowGap + description.height),
      width: Math.ceil(Math.max(title.width + LABEL.pillGap + pill.width, description.width)),
      number: measureBadgeLabel(String(index + 1).padStart(2, "0"), { size: LABEL.badge, measureText }),
    };
  });
  const sideWidth = Math.max(...texts.map((text) => text.width)) + LABEL.textGap + badgeSize + LABEL.gap;
  const footprint = [[0, -steps.length * STAIR.run], [STAIR.width, -steps.length * STAIR.run], [STAIR.width, 0], [0, 0]];
  const extentOf = (project) => {
    const flights = stairAt(project, steps);
    const points = [...flights.flatMap((flight) => [flight.block, ...flight.posts, flight.leaf].flatMap(solidPoints)), ...contactShadow(project, footprint, 0, STAIR.contact)];
    return { minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)) };
  };
  const draft = extentOf(isometricProjection({ x: 0, y: 0, ...VIEW }));
  const project = isometricProjection({ x: padding + sideWidth - draft.minX, y: padding - draft.minY, ...VIEW });
  const flights = stairAt(project, steps);
  const stairLeft = padding + sideWidth, stairBottom = padding + draft.maxY - draft.minY;

  const tops = spreadLabels(flights.map((flight) => ({ center: flight.anchor[1], height: texts[flight.index].height })), { top: padding, gap: LABEL.spread });
  const labels = flights.map((flight) => {
    const text = texts[flight.index], top = tops[flight.index], y = top + text.height / 2;
    const badgeX = stairLeft - LABEL.gap - badgeSize, textX = badgeX - LABEL.textGap;
    return {
      index: flight.index, text, leader: { from: flight.anchor, to: [roundCoordinate(badgeX + badgeSize), roundCoordinate(y)] },
      badgeX: roundCoordinate(badgeX), badgeY: roundCoordinate(y - badgeSize / 2), pillX: roundCoordinate(textX - text.pill.width),
      pillY: roundCoordinate(top + (text.title.style.lineSpacing - text.pill.height) / 2), titleX: roundCoordinate(textX - text.pill.width - LABEL.pillGap), titleY: roundCoordinate(top),
      textX: roundCoordinate(textX), descriptionY: roundCoordinate(top + text.head + LABEL.rowGap),
      bottom: top + text.height,
    };
  });
  return {
    width: evenCeil(stairLeft + draft.maxX - draft.minX + padding), height: evenCeil(Math.max(stairBottom, ...labels.map((label) => label.bottom)) + padding),
    flights, labels, contact: contactShadow(project, footprint, 0, STAIR.contact),
  };
}

export function StairDoorsBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const stone = mixHex(colors.surface, colors.edge, STAIR.neutral), light = mixHex(accent, colors.surface, LIGHT.wash);
  const backToFront = [...layout.flights].reverse();
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <SolidShadow points={layout.contact} kind="contact" />
    {backToFront.map((flight) => <StyleSolid key={flight.index} faces={flight.block} color={stone} treatment={paint} />)}
    {backToFront.map((flight) => <g key={flight.index}>
      {flight.light && <polygon points={outline(flight.light)} fill={light} />}
      <StyleShape points={flight.opening} color={flight.kind === "closed" ? colors.surface : light} treatment={paint} radius={0} />
      {flight.posts.map((post, index) => <StyleSolid key={index} faces={post} color={colors.surface} treatment={paint} />)}
      <StyleSolid faces={flight.leaf} color={accent} treatment={paint} />
      <circle cx={flight.knob[0]} cy={flight.knob[1]} r={DOOR.knob} fill={colors.surface} />
    </g>)}
    {layout.labels.map((label) => <Connector key={label.index} x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={colors.muted} lineWidth={1} />)}
    {layout.labels.map((label) => <circle key={label.index} cx={label.leader.from[0]} cy={label.leader.from[1]} r={LABEL.dot} fill={colors.muted} />)}
    {layout.labels.map((label) => {
      const kind = layout.flights[label.index].kind;
      return <g key={label.index}>
        <Badge label={label.text.number} size={LABEL.badge} x={label.badgeX} y={label.badgeY} color={accent} variant="solid" />
        <TextLines textLines={label.text.title} x={label.titleX} y={label.titleY} anchor="end" textColor={accentShade(accent, theme)} />
        <Pill pill={label.text.pill} x={label.pillX} y={label.pillY} color={accent} variant={{ open: "solid", ajar: "tint", closed: "outline" }[kind]} />
        <TextLines textLines={label.text.description} x={label.textX} y={label.descriptionY} anchor="end" textColor={colors.muted} />
      </g>;
    })}
  </g>;
}
