import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, STATUS_TONES, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextFitError, TextLines, evenCeil, extrusionFaces, mixHex, prismFaceFills,
  roundCoordinate, spreadLabels, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The door faces the viewer; each unit of depth toward the viewer moves a point x and y px on the page, so the walls
// facing up and right show.
const VIEW = Object.freeze({ x: -0.4, y: 0.3 });
// The frame: a backing plate plate units deep (inset so its walls hide behind the collar), and a square collar depth
// units deep reaching margin units past the sockets, with a nameplate band units tall below the opening.
const FRAME = Object.freeze({ plate: 8, inset: 14, depth: 34, margin: 22, band: 46 });
// The door: its main disc, flush with the collar, then each step of its edge inset and depth units proud of the last;
// the opening around it leaves a gap this wide.
const DOOR = Object.freeze({ radius: 120, gap: 24, steps: [{ inset: 14, depth: 10 }, { inset: 30, depth: 6 }] });
// A socket cut into the collar for each bolt: width across, depth outward from the opening.
const SOCKET = Object.freeze({ width: 28, depth: 28 });
// A bolt: width across, depth units thick, recess units behind the collar's front; it starts root units inside the door
// and, thrown, stops clearance units short of its socket's end; retracted, it shows retracted units past the door.
const BOLT = Object.freeze({ width: 16, depth: 12, recess: 3, root: 4, clearance: 8, retracted: 7 });
// The handle wheel on the door's face: spokes of length, width and depth, a knob at each end, a hub and its cap.
const WHEEL = Object.freeze({ spokes: 3, length: 74, width: 10, depth: 8, knob: 10, knobDepth: 14, hub: 24, hubDepth: 18, cap: 12, capDepth: 6 });
// Points around a large circle (door, opening) and a small one (knob, hub).
const SAMPLES = Object.freeze({ large: 64, small: 24 });
// Labels: text columns up to maxText wide, gap px clear of the frame, badge then text badgeGap apart, spread px apart;
// the leader starts dot px out from its socket's end.
const LABEL = Object.freeze({ maxText: 150, gap: 24, badge: "xs", badgeGap: 8, spread: 10, dot: 3, reach: 9 });
// The nameplate's entries, gap px apart, each a badge then its text badgeGap away.
const NAMEPLATE = Object.freeze({ gap: 18, badgeGap: 6, maxText: 200 });
// Material mixes of the theme's muted role toward the surface (steel, door, wheel, retracted bolt) or the strong role
// (the recess behind the door); thrown bolts mix the accent and open sockets the negative tone toward the surface.
const TONE = Object.freeze({ steel: 0.55, door: 0.68, wheel: 0.4, retracted: 0.3, recess: 0.25, bolt: 0.1, socket: 0.55 });

const polar = (radius, angle) => [radius * Math.sin(angle), radius * Math.cos(angle)];
const along = (angle, radius, across) => [radius * Math.sin(angle) + across * Math.cos(angle), radius * Math.cos(angle) - across * Math.sin(angle)];
const circle = (radius, samples, [a, b] = [0, 0]) => Array.from({ length: samples }, (_, index) => {
  const [x, y] = polar(radius, (2 * Math.PI * index) / samples);
  return [roundCoordinate(a + x), roundCoordinate(b + y)];
});
const bar = (angle, from, to, width) => [along(angle, from, -width / 2), along(angle, to, -width / 2), along(angle, to, width / 2), along(angle, from, width / 2)];
// How near the viewer a floor point stands: the view looks along +a and +b.
const nearness = ([a, b]) => -VIEW.x * a + VIEW.y * b;

// The opening in the collar: a circle with a rectangular socket cut outward at each bolt angle.
function openingRing(radius, angles) {
  const half = Math.asin(SOCKET.width / 2 / radius), step = (2 * Math.PI) / SAMPLES.large, outer = radius + SOCKET.depth;
  return angles.flatMap((angle, index) => {
    const start = angle + half, end = (angles[index + 1] ?? angles[0] + 2 * Math.PI) - half;
    const arc = [];
    for (let at = Math.ceil(start / step) * step; at < end; at += step) if (at > start) arc.push(polar(radius, at));
    return [polar(radius, angle - half), along(angle, outer, -SOCKET.width / 2), along(angle, outer, SOCKET.width / 2), polar(radius, start), ...arc];
  });
}

function boundsOf(points) {
  return {
    left: Math.min(...points.map(([x]) => x)), right: Math.max(...points.map(([x]) => x)),
    top: Math.min(...points.map(([, y]) => y)), bottom: Math.max(...points.map(([, y]) => y)),
  };
}
const facePoints = (faces) => [faces.top, ...(faces.holes ?? []), ...faces.sides.map((side) => side.points)].flat();

export function layoutVaultDoor({ controls, placedLabel, missingLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;
  const project = ([a, b, h]) => [roundCoordinate(a + VIEW.x * h), roundCoordinate(-b + VIEW.y * h)];
  const count = controls.length;
  const angles = controls.map((_, index) => (2 * Math.PI * index) / count + (count % 2 ? 0 : Math.PI / count));
  const opening = DOOR.radius + DOOR.gap, socketEnd = opening + SOCKET.depth, half = socketEnd + FRAME.margin;
  const front = FRAME.plate + FRAME.depth;

  const outline = [[-half, half], [half, half], [half, -half - FRAME.band], [-half, -half - FRAME.band]];
  const plate = extrusionFaces(project, [outline.map(([a, b]) => [a - Math.sign(a) * FRAME.inset, b - Math.sign(b) * FRAME.inset])], 0, FRAME.plate);
  const collar = extrusionFaces(project, [outline, openingRing(opening, angles)], FRAME.plate, FRAME.depth);
  const sockets = controls.flatMap((control, index) => (control.placed ? [] : [{
    index, points: bar(angles[index], DOOR.radius, socketEnd, SOCKET.width).map(([a, b]) => project([a, b, FRAME.plate])),
  }]));
  const door = extrusionFaces(project, [circle(DOOR.radius, SAMPLES.large)], FRAME.plate, FRAME.depth);
  const boltBack = front - BOLT.recess - BOLT.depth;
  const bolts = controls.map((control, index) => ({
    index, placed: control.placed,
    faces: extrusionFaces(project, [bar(angles[index], DOOR.radius - BOLT.root, control.placed ? socketEnd - BOLT.clearance : DOOR.radius + BOLT.retracted, BOLT.width)], boltBack, BOLT.depth),
  })).sort((a, b) => nearness(polar(1, angles[a.index])) - nearness(polar(1, angles[b.index])));
  let stepFront = front, stepRadius = DOOR.radius;
  const steps = DOOR.steps.map((step) => {
    stepRadius = DOOR.radius - step.inset;
    const faces = extrusionFaces(project, [circle(stepRadius, SAMPLES.large)], stepFront, step.depth);
    stepFront += step.depth;
    return faces;
  });

  const spokeAngles = Array.from({ length: WHEEL.spokes }, (_, index) => (2 * Math.PI * index) / WHEEL.spokes);
  const byNearness = (angle) => nearness(polar(1, angle));
  const ordered = [...spokeAngles].sort((a, b) => byNearness(a) - byNearness(b));
  const wheel = [
    ...ordered.map((angle) => extrusionFaces(project, [bar(angle, 0, WHEEL.length, WHEEL.width)], stepFront, WHEEL.depth)),
    ...ordered.map((angle) => extrusionFaces(project, [circle(WHEEL.knob, SAMPLES.small, polar(WHEEL.length, angle))], stepFront, WHEEL.knobDepth)),
    extrusionFaces(project, [circle(WHEEL.hub, SAMPLES.small)], stepFront, WHEEL.hubDepth),
    extrusionFaces(project, [circle(WHEEL.cap, SAMPLES.small)], stepFront + WHEEL.hubDepth, WHEEL.capDepth),
  ];

  const frame = boundsOf(facePoints(collar));
  const centerX = project([0, 0, front])[0];
  const labels = controls.map((control, index) => {
    const text = wrapLines(control.label, { style: style.title, maxWidth: LABEL.maxText, wordCap: Infinity, measureText });
    const anchor = project([...polar(socketEnd + LABEL.reach, angles[index]), front]);
    return { index, placed: control.placed, text, anchor, side: anchor[0] >= centerX ? 1 : -1, height: Math.max(badgeSize, text.height) };
  });
  [-1, 1].forEach((side) => {
    const members = labels.filter((label) => label.side === side);
    const tops = spreadLabels(members.map((label) => ({ center: label.anchor[1], height: label.height })), { top: frame.top, gap: LABEL.spread });
    members.forEach((label, order) => {
      const top = tops[order], middle = top + label.height / 2;
      const edge = side > 0 ? frame.right + LABEL.gap : frame.left - LABEL.gap;
      const badgeX = side > 0 ? edge : edge - badgeSize;
      const textX = side > 0 ? edge + badgeSize + LABEL.badgeGap : edge - badgeSize - LABEL.badgeGap;
      Object.assign(label, {
        top, badgeX, badgeY: roundCoordinate(middle - badgeSize / 2), textX, anchorText: side > 0 ? "start" : "end",
        textY: roundCoordinate(middle - label.text.height / 2), leaderEnd: [edge, roundCoordinate(middle)],
        reach: side > 0 ? textX + label.text.width : textX - label.text.width,
      });
    });
  });

  const placed = controls.filter((control) => control.placed).length;
  const entries = [
    { placed: true, text: wrapLines(localize("{0} {1} of {2}", [placedLabel, placed, count]), { style: TYPE_SCALE.smallStrong, maxWidth: NAMEPLATE.maxText, measureText }) },
    { placed: false, text: wrapLines(`${missingLabel} ${count - placed}`, { style: TYPE_SCALE.smallStrong, maxWidth: NAMEPLATE.maxText, measureText }) },
  ];
  const entryWidth = (entry) => badgeSize + NAMEPLATE.badgeGap + entry.text.width;
  const plateWidth = entries.reduce((sum, entry) => sum + entryWidth(entry), 0) + NAMEPLATE.gap;
  if (plateWidth > 2 * (half - FRAME.margin)) throw new TextFitError(`The state labels need ${Math.ceil(plateWidth)}px on the nameplate, more than ${2 * (half - FRAME.margin)}px`);
  const [plateCenterX, plateCenterY] = project([0, -half - FRAME.band / 2, front]);
  let entryX = plateCenterX - plateWidth / 2;
  const nameplate = entries.map((entry) => {
    const x = entryX;
    entryX += entryWidth(entry) + NAMEPLATE.gap;
    return {
      ...entry, badgeX: roundCoordinate(x), badgeY: roundCoordinate(plateCenterY - badgeSize / 2),
      textX: roundCoordinate(x + badgeSize + NAMEPLATE.badgeGap), textY: roundCoordinate(plateCenterY - entry.text.height / 2),
    };
  });

  const drawn = boundsOf([
    ...facePoints(collar), ...facePoints(plate),
    ...labels.flatMap((label) => [[label.reach, label.top], [label.side > 0 ? label.badgeX : label.badgeX + badgeSize, label.top + label.height]]),
  ]);
  const shift = [Math.ceil(padding - drawn.left), Math.ceil(padding - drawn.top)];
  return {
    width: evenCeil(drawn.right - drawn.left + 2 * padding), height: evenCeil(drawn.bottom - drawn.top + 2 * padding), shift,
    plate, sockets, collar, door, bolts, steps, wheel, labels, nameplate,
  };
}

export function VaultDoorBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent, open = STATUS_TONES.negative;
  const steel = mixHex(colors.muted, colors.surface, TONE.steel);
  const materials = {
    steel, door: mixHex(colors.muted, colors.surface, TONE.door), wheel: mixHex(colors.muted, colors.surface, TONE.wheel),
    retracted: mixHex(colors.muted, colors.surface, TONE.retracted), recess: mixHex(colors.muted, colors.strong, TONE.recess),
    bolt: mixHex(accent, colors.surface, TONE.bolt), socket: mixHex(open, colors.surface, TONE.socket),
  };
  const plateInk = textOn(prismFaceFills(steel, theme).top);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
      <StyleSolid faces={layout.plate} color={materials.recess} treatment={paint} />
      {layout.sockets.map((socket) => <StyleShape key={socket.index} points={socket.points} color={materials.socket} treatment={paint} radius={0} />)}
      <StyleSolid faces={layout.collar} color={materials.steel} treatment={paint} />
      <StyleSolid faces={layout.door} color={materials.door} treatment={paint} />
      {layout.bolts.map((bolt) => <StyleSolid key={bolt.index} faces={bolt.faces} color={bolt.placed ? materials.bolt : materials.retracted} treatment={paint} />)}
      <StyleSolid faces={{ top: layout.door.top, sides: [] }} color={materials.door} treatment={paint} />
      {layout.steps.map((faces, index) => <StyleSolid key={index} faces={faces} color={materials.door} treatment={paint} />)}
      {layout.wheel.map((faces, index) => <StyleSolid key={index} faces={faces} color={materials.wheel} treatment={paint} />)}
      {layout.labels.map((label) => <g key={label.index}>
        <Connector x1={label.anchor[0]} y1={label.anchor[1]} x2={label.leaderEnd[0]} y2={label.leaderEnd[1]} color={colors.muted} lineWidth={1} />
        <circle cx={label.anchor[0]} cy={label.anchor[1]} r={LABEL.dot} fill={label.placed ? accent : open} />
        <Badge icon={label.placed ? "tabler:lock" : "tabler:lock-open"} size={LABEL.badge} x={label.badgeX} y={label.badgeY} color={label.placed ? accent : open} />
        <TextLines textLines={label.text} x={label.textX} y={label.textY} anchor={label.anchorText} textColor={colors.strong} />
      </g>)}
      {layout.nameplate.map((entry, index) => <g key={index}>
        <Badge icon={entry.placed ? "tabler:lock" : "tabler:lock-open"} size={LABEL.badge} x={entry.badgeX} y={entry.badgeY} color={entry.placed ? accent : open} />
        <TextLines textLines={entry.text} x={entry.textX} y={entry.textY} textColor={plateInk} />
      </g>)}
    </g>
  </g>;
}
