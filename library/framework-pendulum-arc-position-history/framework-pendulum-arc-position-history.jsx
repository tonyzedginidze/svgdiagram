import React from "react";
import {
  englishLabels,
  Connector, Pill, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, arcPath, boxFaces, boxesOverlap, evenCeil, measurePill, mixHex, roundCoordinate, scopedId, styleGeometry,
  styleText, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// The bob's center swings rod px from the pivot; a position of ±scale turns it maxAngle degrees from straight down.
const SWING = Object.freeze({ rod: 280, maxAngle: 60, scale: 100 });
// Every bob is a sphere of radius px; the rod is width px thick and ends in a nut of nut px under the bob.
const BOB = Object.freeze({ radius: 24, rod: 6, nut: Object.freeze({ width: 12, height: 8 }) });
// The eye around the pivot pin and the pin's cap, as radii.
const PIVOT = Object.freeze({ eye: 10, pin: 4 });
// Earlier bobs are ghosted from oldest (opacity oldest) to the one before the current (newest).
const GHOST = Object.freeze({ oldest: 0.16, newest: 0.42 });
// The bracket is drawn looking down at it from the front and above: each unit of depth rises squash px and moves
// shear px left. The beam is at least minHalf px either side of the pivot, inset px wider than its name plate, depth
// deep and height tall above the hanger; the hanger is half px either side, from back to front in depth, reaching
// drop px below the pivot.
const BRACKET = Object.freeze({
  shear: 0.5, squash: 0.42,
  beam: Object.freeze({ minHalf: 110, inset: 18, depth: 34, bottom: 30, height: 26 }),
  hanger: Object.freeze({ half: 15, back: 8, front: 26, drop: 16 }),
});
// The groove the bobs ride in is width px wide; tick marks step every step units of position, minor px long, major
// px at the poles and the center, gap px outside the bobs.
const TRACK = Object.freeze({ width: 8, step: 25, minor: 5, major: 10, gap: 4 });
// Each swing is an arc first px inside the bobs' inner edge, each later swing step px further in; an arc shorter
// than headRoom px is drawn without its arrowhead.
const TRAIL = Object.freeze({ first: 12, step: 8, headRoom: 18, lineWidth: 1.5 });
// Labels wrap at width px and start gap px outside the ticks; a label that has to move further out steps step px at a
// time, at most attempts times, and keeps clear px from other labels and parts; a label moved more than leader px from
// its bob gets a leader.
const LABEL = Object.freeze({ width: 132, gap: 8, step: 4, attempts: 120, clear: 6, leader: 14, lineGap: 2 });
// Pole pills stand gap px above the arc's ends.
const POLE = Object.freeze({ gap: 12 });
// The note stands gap px below everything else.
const NOTE = Object.freeze({ gap: 16 });

const radians = (degrees) => (degrees * Math.PI) / 180;
const swingAngle = (value) => (value / SWING.scale) * SWING.maxAngle;
// A point radius px from the pivot along a swing angle in degrees (positive swings right).
const onSwing = (radius, angle) => [radius * Math.sin(radians(angle)), radius * Math.cos(radians(angle))];
// The same direction as an arc angle: degrees clockwise from the top, as arcPath reads them.
const arcAngle = (angle) => 180 - angle;
const extent = (points) => ({
  left: Math.min(...points.map(([x]) => x)), right: Math.max(...points.map(([x]) => x)),
  top: Math.min(...points.map(([, y]) => y)), bottom: Math.max(...points.map(([, y]) => y)),
});
const merge = (boxes) => ({
  left: Math.min(...boxes.map((box) => box.left)), right: Math.max(...boxes.map((box) => box.right)),
  top: Math.min(...boxes.map((box) => box.top)), bottom: Math.max(...boxes.map((box) => box.bottom)),
});
const nearestPoint = ([x, y], box) => [Math.min(Math.max(x, box.left), box.right), Math.min(Math.max(y, box.top), box.bottom)];

function bracketSolids(plate) {
  const { beam, hanger } = BRACKET;
  // The pivot pin sits on the hanger's front face at z = 0 and lands on the page origin.
  const project = ([u, v, z]) => [roundCoordinate(u + (hanger.front - v) * BRACKET.shear), roundCoordinate((v - hanger.front) * BRACKET.squash - z)];
  const half = Math.max(beam.minHalf, Math.ceil(plate.width / 2) + beam.inset);
  const hangerFaces = boxFaces(project, [-hanger.half, hanger.back, -hanger.drop], [2 * hanger.half, hanger.front - hanger.back, beam.bottom + hanger.drop]);
  const beamFaces = boxFaces(project, [-half, 0, beam.bottom], [2 * half, beam.depth, beam.height]);
  const front = extent(beamFaces.left);
  return {
    hanger: hangerFaces, beam: beamFaces,
    plate: { x: roundCoordinate((front.left + front.right) / 2), y: roundCoordinate(front.top + (front.bottom - front.top - plate.height) / 2) },
    box: extent([hangerFaces, beamFaces].flatMap((faces) => [faces.top, faces.left, faces.right].flat())),
  };
}

// Each label starts just outside the ticks along its bob's swing direction and moves outward until it clears the
// labels already placed and every other part; the latest period is placed first, then back in time.
function placeLabels(bobs, texts, obstacles) {
  const inner = SWING.rod + BOB.radius + TRACK.gap + TRACK.major + LABEL.gap;
  const placed = [];
  [...bobs].reverse().forEach((bob) => {
    const text = texts[bob.index], [dx, dy] = onSwing(1, bob.angle);
    const boxAt = (radius) => {
      const [x, y] = onSwing(radius, bob.angle);
      const left = x - text.width / 2 + (dx * text.width) / 2, top = y - text.height / 2 + (dy * text.height) / 2;
      return { left, top, right: left + text.width, bottom: top + text.height };
    };
    const clear = (box) => Math.hypot(...nearestPoint([0, 0], box)) >= inner
      && [...placed.map((label) => label.box), ...obstacles.filter((obstacle) => obstacle.owner !== bob.index)].every((other) => !boxesOverlap(box, other, LABEL.clear));
    let radius = inner;
    for (let attempt = 0; !clear(boxAt(radius)); attempt++) {
      if (attempt === LABEL.attempts) throw new Error(`The label of period ${bob.index + 1} could not be placed clear of the others`);
      radius += LABEL.step;
    }
    const box = boxAt(radius);
    const near = nearestPoint(bob.center, box);
    const reach = Math.hypot(near[0] - bob.center[0], near[1] - bob.center[1]) - BOB.radius;
    const toward = (offset) => bob.center[offset] + ((near[offset] - bob.center[offset]) * BOB.radius) / (reach + BOB.radius);
    placed.push({ index: bob.index, box, leader: reach > LABEL.leader + TRACK.gap + TRACK.major ? { from: [toward(0), toward(1)], to: near } : null });
  });
  return placed;
}

export function layoutPendulum({ axis, entries }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const plate = wrapEyebrow(axis.label, { maxWidth: 2 * BRACKET.beam.minHalf, wordCap: Infinity, measureText });
  const bracket = bracketSolids(plate);
  const bobs = entries.map((entry, index) => {
    const angle = swingAngle(entry.value);
    return { index, angle, center: onSwing(SWING.rod, angle), latest: index === entries.length - 1 };
  });
  const texts = entries.map((entry) => {
    const label = wrapLines(entry.label, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const description = entry.description === undefined ? null : wrapLines(entry.description, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const width = Math.ceil(Math.max(label.width, description?.width ?? 0));
    return { label, description, width, height: label.height + (description ? LABEL.lineGap + description.height : 0) };
  });

  const poles = [[axis.low, -SWING.maxAngle], [axis.high, SWING.maxAngle]].map(([name, angle]) => {
    const pill = measurePill(name, { measureText });
    const [x, y] = onSwing(SWING.rod, angle);
    const top = y - BOB.radius - POLE.gap - pill.height;
    return { pill, x: x - pill.width / 2, y: top, box: { left: x - pill.width / 2, right: x + pill.width / 2, top, bottom: top + pill.height } };
  });
  const bobBoxes = bobs.map((bob) => ({
    owner: bob.index, left: bob.center[0] - BOB.radius, right: bob.center[0] + BOB.radius, top: bob.center[1] - BOB.radius, bottom: bob.center[1] + BOB.radius,
  }));
  const labels = placeLabels(bobs, texts, [...bobBoxes, ...poles.map((pole) => pole.box), bracket.box]);

  const swings = bobs.slice(1).map((bob, step) => {
    const from = bobs[step], radius = SWING.rod - BOB.radius - TRAIL.first - step * TRAIL.step;
    if (from.angle === bob.angle) return null;
    const leftward = bob.angle < from.angle;
    const [start, end] = leftward ? [arcAngle(from.angle), arcAngle(bob.angle)] : [arcAngle(bob.angle), arcAngle(from.angle)];
    const headed = radians(end - start) * radius >= TRAIL.headRoom;
    return { step, radius, start, end, head: headed && leftward, startHead: headed && !leftward };
  }).filter(Boolean);
  const drops = bobs.map((bob) => {
    const step = Math.min(bob.index, bobs.length - 2);
    return { index: bob.index, from: onSwing(SWING.rod - BOB.radius, bob.angle), to: onSwing(SWING.rod - BOB.radius - TRAIL.first - step * TRAIL.step, bob.angle) };
  });
  const ticks = Array.from({ length: (2 * SWING.scale) / TRACK.step + 1 }, (_, index) => {
    const value = -SWING.scale + index * TRACK.step, angle = swingAngle(value);
    const major = value === 0 || Math.abs(value) === SWING.scale;
    const inner = SWING.rod + BOB.radius + TRACK.gap;
    return { from: onSwing(inner, angle), to: onSwing(inner + (major ? TRACK.major : TRACK.minor), angle) };
  });

  const arcReach = SWING.rod + TRACK.width / 2;
  const content = merge([
    bracket.box, ...bobBoxes, ...poles.map((pole) => pole.box), ...labels.map((label) => label.box),
    extent([...ticks.map((tick) => tick.to), onSwing(arcReach, -SWING.maxAngle), onSwing(arcReach, SWING.maxAngle), [0, arcReach]]),
  ]);
  const note = wrapLines(localize("Swing angle proportional to position, -{0} at {1} to +{2} at {3} · faded bobs are earlier periods", [SWING.scale, axis.low, SWING.scale, axis.high]), {
    style: TYPE_SCALE.small, maxWidth: content.right - content.left, measureText,
  });
  const shiftX = padding - content.left, shiftY = padding - content.top;
  const at = ([x, y]) => [roundCoordinate(x + shiftX), roundCoordinate(y + shiftY)];
  const shiftBox = (box) => ({ left: roundCoordinate(box.left + shiftX), top: roundCoordinate(box.top + shiftY), right: roundCoordinate(box.right + shiftX), bottom: roundCoordinate(box.bottom + shiftY) });
  const shiftFaces = (faces) => Object.fromEntries(Object.entries(faces).map(([key, points]) => [key, points.map(at)]));
  const pivot = at([0, 0]);
  const noteY = roundCoordinate(content.bottom + shiftY + NOTE.gap);

  return {
    width: evenCeil(content.right - content.left + 2 * padding),
    height: evenCeil(noteY + note.height + padding),
    pivot,
    bracket: { beam: shiftFaces(bracket.beam), hanger: shiftFaces(bracket.hanger), plate, plateAt: at([bracket.plate.x, bracket.plate.y]) },
    track: arcPath({ cx: pivot[0], cy: pivot[1], radius: SWING.rod, start: arcAngle(SWING.maxAngle), end: arcAngle(-SWING.maxAngle) }),
    ticks: ticks.map((tick) => ({ from: at(tick.from), to: at(tick.to) })),
    bobs: bobs.map((bob) => ({ index: bob.index, angle: roundCoordinate(bob.angle), center: at(bob.center), latest: bob.latest })),
    swings: swings.map((swing) => ({ ...swing, radius: roundCoordinate(swing.radius) })),
    drops: drops.map((drop) => ({ index: drop.index, from: at(drop.from), to: at(drop.to) })),
    poles: poles.map((pole) => ({ pill: pole.pill, ...shiftBox(pole.box) })),
    labels: labels.map((label) => ({ index: label.index, text: texts[label.index], ...shiftBox(label.box), leader: label.leader && { from: at(label.leader.from), to: at(label.leader.to) } })),
    note: { lines: note, x: padding, y: noteY },
    ghostCount: bobs.length - 1,
  };
}

function Rod({ pivot, angle, gradient }) {
  const length = SWING.rod - BOB.radius;
  const { width, height } = BOB.nut;
  return <g transform={`translate(${pivot[0]} ${pivot[1]}) rotate(${roundCoordinate(-angle)})`}>
    <rect x={-BOB.rod / 2} y={0} width={BOB.rod} height={length + 2} rx={BOB.rod / 2} fill={`url(#${gradient})`} />
    <rect x={-width / 2} y={length - height + 2} width={width} height={height} rx={2} fill={`url(#${gradient})`} />
  </g>;
}

function Bob({ center: [x, y], gradient, outline, shine }) {
  const r = BOB.radius, hx = roundCoordinate(x - r * 0.34), hy = roundCoordinate(y - r * 0.4);
  return <g>
    <circle cx={x} cy={y} r={r} fill={`url(#${gradient})`} stroke={outline} strokeWidth={0.8} />
    <ellipse cx={hx} cy={hy} rx={roundCoordinate(r * 0.3)} ry={roundCoordinate(r * 0.17)} transform={`rotate(-30 ${hx} ${hy})`} fill={shine} fillOpacity={0.7} />
  </g>;
}

export function PendulumBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const ink = theme.mode === "dark" ? colors.soft : colors.strong;
  const steel = colors.muted;
  const sphere = [[0, mixHex(accent, colors.surface, 0.62)], [0.45, accent], [0.85, mixHex(accent, ink, 0.22)], [1, mixHex(accent, ink, 0.38)]];
  const metal = [[0, mixHex(steel, colors.surface, 0.55)], [0.4, mixHex(steel, colors.surface, 0.2)], [1, mixHex(steel, ink, 0.3)]];
  const bobGradient = scopedId("pendulum-bob", sphere.flat()), rodGradient = scopedId("pendulum-rod", metal.flat());
  const outline = mixHex(accent, ink, 0.45), trail = accentShade(accent, theme);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const ghostOpacity = (index) => roundCoordinate(layout.ghostCount > 1
    ? GHOST.oldest + ((GHOST.newest - GHOST.oldest) * index) / (layout.ghostCount - 1)
    : GHOST.newest);
  const { pivot, bracket } = layout;

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <defs>
      <radialGradient id={bobGradient} cx="0.4" cy="0.36" r="0.68" fx="0.32" fy="0.26">
        {sphere.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
      </radialGradient>
      <linearGradient id={rodGradient} x1="0" y1="0" x2="1" y2="0">
        {metal.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
      </linearGradient>
    </defs>
    <path d={layout.track} fill="none" stroke={colors.edge} strokeWidth={TRACK.width} strokeLinecap="round" />
    <path d={layout.track} fill="none" stroke={colors.line} strokeWidth={1} />
    {layout.ticks.map((tick, index) => <Connector key={index} x1={tick.from[0]} y1={tick.from[1]} x2={tick.to[0]} y2={tick.to[1]} lineWidth={1} />)}

    {layout.bobs.filter((bob) => !bob.latest).map((bob) => <g key={bob.index} opacity={ghostOpacity(bob.index)}>
      <Rod pivot={pivot} angle={bob.angle} gradient={rodGradient} />
      <Bob center={bob.center} gradient={bobGradient} outline={outline} shine={colors.surface} />
    </g>)}

    {layout.drops.map((drop) => <Connector key={drop.index} x1={drop.from[0]} y1={drop.from[1]} x2={drop.to[0]} y2={drop.to[1]} color={trail} lineWidth={1} dash="dotted" />)}
    {layout.swings.map((swing) => <Connector key={swing.step} route="arc" arc={{ cx: pivot[0], cy: pivot[1], radius: swing.radius, start: swing.start, end: swing.end }}
      color={trail} lineWidth={TRAIL.lineWidth} head={swing.head} startHead={swing.startHead} />)}

    <StyleSolid faces={bracket.hanger} color={steel} treatment={paint} />
    <StyleSolid faces={bracket.beam} color={steel} treatment={paint}
      labels={{ left: <TextLines textLines={bracket.plate} x={bracket.plateAt[0]} y={bracket.plateAt[1]} anchor="middle" /> }} />

    {layout.bobs.filter((bob) => bob.latest).map((bob) => <g key={bob.index}>
      <Rod pivot={pivot} angle={bob.angle} gradient={rodGradient} />
      <Bob center={bob.center} gradient={bobGradient} outline={outline} shine={colors.surface} />
    </g>)}
    <circle cx={pivot[0]} cy={pivot[1]} r={PIVOT.eye} fill={`url(#${rodGradient})`} stroke={mixHex(steel, ink, 0.3)} strokeWidth={0.8} />
    <circle cx={pivot[0]} cy={pivot[1]} r={PIVOT.pin} fill={colors.surface} stroke={mixHex(steel, ink, 0.3)} strokeWidth={0.8} />

    {layout.poles.map((pole, index) => <Pill key={index} pill={pole.pill} x={pole.left} y={pole.top} color={accent} />)}
    {layout.labels.map((label) => {
      const bob = layout.bobs[label.index], { text } = label;
      const anchor = bob.angle < -20 ? "end" : bob.angle > 20 ? "start" : "middle";
      const x = anchor === "end" ? label.right : anchor === "start" ? label.left : roundCoordinate((label.left + label.right) / 2);
      return <g key={label.index}>
        {label.leader && <Connector x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} lineWidth={1} />}
        <TextLines textLines={text.label} x={x} y={label.top} anchor={anchor} textColor={bob.latest ? trail : colors.strong} />
        {text.description && <TextLines textLines={text.description} x={x} y={label.top + text.label.height + LABEL.lineGap} anchor={anchor} textColor={colors.muted} />}
      </g>;
    })}
    <TextLines textLines={layout.note.lines} x={layout.note.x} y={layout.note.y} textColor={colors.muted} />
  </g>;
}
