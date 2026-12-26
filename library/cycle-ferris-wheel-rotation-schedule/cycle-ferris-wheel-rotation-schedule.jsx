import React from "react";
import {
  Connector, LegendItem, Pill, StyleSolid, TextLines, englishLabels, evenCeil, extrusionFaces, measureLegendItem, measurePill, mixHex, prismFaceFills, roundCoordinate, scopedId, styleGeometry,
  styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The wheel stands face-on in the page plane (a right, b up); depth d comes toward the viewer, down and left on the
// page, so every solid shows its front, its upper walls and its right walls.
const VIEW = Object.freeze({ x: 0.45, y: 0.3 });
// Round outlines are sampled this many times around.
const SEGMENTS = 72;
// The rim: band width across the circle, its back plane and depth.
const RIM = Object.freeze({ width: 12, back: 14, depth: 14 });
// The inner ring: its radius as a share of the rim's, band width.
const RING = Object.freeze({ ratio: 0.58, width: 8 });
// The hub disc's radius, back plane and depth (it stands proud of the rim on both sides).
const HUB = Object.freeze({ radius: 22, back: 6, depth: 34 });
// A-frame legs: beam width, depth, and how far out each foot stands as a share of the rim radius.
const LEG = Object.freeze({ width: 14, depth: 10, spread: 0.74 });
// Gondolas: text padding, roof rise, bottom corner radius, hanger length, back plane and depth, the gap kept between
// neighbours, and the widest a name may run before it wraps.
const CABIN = Object.freeze({ padX: 14, padY: 9, roof: 10, corner: 8, hang: 18, back: 36, depth: 26, gap: 12, minWidth: 80, text: 150 });
// The boarding deck under the current gondola: height, overhang past the gondola, back plane and depth.
const DECK = Object.freeze({ height: 34, overhang: 22, back: 30, depth: 46 });
// The base slab under legs and deck: height, overhang past the feet, depth.
const BASE = Object.freeze({ height: 12, overhang: 26, depth: 84 });
// The turning arrow: how far inside the inner ring it runs, and how far further in its shift pill sits.
const TURN = Object.freeze({ inset: 22, pillInset: 24, lineWidth: 2 });
// Smallest rim radius, the key's gap below the base and between its entries, and the pins gondolas hang from.
const WHEEL = Object.freeze({ minRadius: 150, keyGap: 18, keyItemGap: 22, pin: 3.5, spoke: 2, hanger: 2 });

const radians = (angle) => (angle * Math.PI) / 180;
const circlePoint = (radius, angle) => [radius * Math.sin(radians(angle)), radius * Math.cos(radians(angle))];
const circle = (radius, segments = SEGMENTS) => Array.from({ length: segments }, (_, index) => circlePoint(radius, (index * 360) / segments));

// A gondola's outline in the wheel plane: a shallow arched roof over a body with rounded bottom corners, hanging from
// [a, top].
function cabinOutline(a, top, width, height) {
  const half = width / 2, eaves = top - CABIN.roof, bottom = top - height, roof = Array.from({ length: 9 }, (_, index) => {
    const turn = (Math.PI * index) / 8;
    return [a - half * Math.cos(turn), eaves + CABIN.roof * Math.sin(turn)];
  });
  const corner = (cx, cy, from) => Array.from({ length: 5 }, (_, index) => {
    const turn = radians(from + (index * 90) / 4);
    return [cx + CABIN.corner * Math.cos(turn), cy + CABIN.corner * Math.sin(turn)];
  });
  return [...roof, ...corner(a + half - CABIN.corner, bottom + CABIN.corner, 0).reverse(), ...corner(a - half + CABIN.corner, bottom + CABIN.corner, 270).reverse()];
}

const rectangle = (left, right, bottom, top) => [[left, bottom], [right, bottom], [right, top], [left, top]];

// A straight beam of width from one wheel-plane point to another.
function beam([a1, b1], [a2, b2], width) {
  const length = Math.hypot(a2 - a1, b2 - b1), [na, nb] = [(-(b2 - b1) / length) * (width / 2), ((a2 - a1) / length) * (width / 2)];
  return [[a1 + na, b1 + nb], [a2 + na, b2 + nb], [a2 - na, b2 - nb], [a1 - na, b1 - nb]];
}

// The smallest rim radius at which no two gondolas, with their depth, come within CABIN.gap of each other.
function wheelRadius(angles, width, height) {
  const boxWidth = width + CABIN.depth * VIEW.x + CABIN.gap, boxHeight = height + CABIN.depth * VIEW.y + CABIN.gap;
  const clear = (radius) => angles.every((angle, index) => angles.slice(index + 1).every((other) => {
    const [a1, b1] = circlePoint(radius, angle), [a2, b2] = circlePoint(radius, other);
    return Math.abs(a1 - a2) >= boxWidth || Math.abs(b1 - b2) >= boxHeight;
  }));
  let radius = Math.max(WHEEL.minRadius, HUB.radius + CABIN.hang + height + CABIN.gap * 3);
  while (!clear(radius)) radius += 2;
  return radius;
}

const pointsOf = (faces) => [faces.top, ...(faces.holes ?? []), ...faces.sides.map((side) => side.points)].flat();

export function layoutFerrisWheel({ members, currentMember, duration, durationUnit, currentLabel, availableLabel, awayLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const names = members.map((member) => wrapLines(member.name, { style: style.title, maxWidth: CABIN.text, wordCap: Infinity, measureText }));
  const width = evenCeil(Math.max(CABIN.minWidth, ...names.map((name) => name.width + CABIN.padX * 2)));
  const height = evenCeil(CABIN.roof + Math.max(...names.map((name) => name.height)) + CABIN.padY * 2);
  const count = members.length, step = 360 / count, current = members.findIndex((member) => member.name === currentMember);
  // Members follow the current one up the wheel's right side, so the clockwise turn brings each to the deck in order.
  const angles = members.map((_, index) => 180 - ((index - current + count) % count) * step);
  const radius = wheelRadius(angles, width, height);
  const deckTop = -radius - CABIN.hang - height, ground = deckTop - DECK.height, foot = radius * LEG.spread;
  const turnRadius = radius * RING.ratio - RING.width / 2 - TURN.inset;
  const shift = measurePill(`${localize.decimal(duration)} ${durationUnit}`, { measureText });
  const status = measurePill(currentLabel, { measureText });
  const keys = [availableLabel, awayLabel].map((label) => measureLegendItem({ label }, { maxWidth: CABIN.text, wordCap: Infinity, measureText }));

  const projection = (x, y) => ([a, b, d]) => [x + a - d * VIEW.x, y - b + d * VIEW.y];
  const scene = (project) => {
    const solid = (rings, back, depth) => extrusionFaces(project, rings, back, depth);
    const flat = (point, depth) => project([...point, depth]).map(roundCoordinate);
    const cabinFront = CABIN.back + CABIN.depth;
    const cabins = members.map((member, index) => {
      const pivot = circlePoint(radius, angles[index]), top = pivot[1] - CABIN.hang;
      const middle = [pivot[0], top - CABIN.roof - (height - CABIN.roof) / 2];
      const [x, y] = flat(middle, cabinFront);
      return {
        index, kind: member.kind, at: project([...pivot, 0]).map(roundCoordinate),
        pin: flat(pivot, RIM.back + RIM.depth), hook: flat([pivot[0], top], CABIN.back + CABIN.depth / 2),
        text: { lines: names[index], x, y: roundCoordinate(y - names[index].height / 2) },
      };
    });
    const hubCenter = flat([0, 0], RIM.back + RIM.depth / 2);
    const middleAngle = 180 - step / 2, [pillA, pillB] = circlePoint(turnRadius - TURN.pillInset, middleAngle);
    const [pillX, pillY] = flat([pillA, pillB], RIM.back + RIM.depth / 2);
    const deckFace = flat([0, deckTop - DECK.height / 2], DECK.back + DECK.depth);
    return {
      cabin: extrusionFaces(projection(0, 0), [cabinOutline(0, -CABIN.hang, width, height)], CABIN.back, CABIN.depth),
      base: solid([rectangle(-foot - BASE.overhang, foot + BASE.overhang, ground - BASE.height, ground)], 0, BASE.depth),
      legs: [-1, 1].map((side) => solid([beam([0, 0], [side * foot, ground], LEG.width)], 0, LEG.depth)),
      spokes: angles.map((angle) => [hubCenter, flat(circlePoint(radius, angle), RIM.back + RIM.depth / 2)]),
      ring: solid([circle(radius * RING.ratio + RING.width / 2), circle(radius * RING.ratio - RING.width / 2)], RIM.back, RIM.depth),
      rim: solid([circle(radius + RIM.width / 2), circle(radius - RIM.width / 2)], RIM.back, RIM.depth),
      hub: solid([circle(HUB.radius, 36)], HUB.back, HUB.depth),
      deck: solid([rectangle(-width / 2 - DECK.overhang, width / 2 + DECK.overhang, ground, deckTop)], DECK.back, DECK.depth),
      cabins,
      turn: { cx: hubCenter[0], cy: hubCenter[1], radius: roundCoordinate(turnRadius), start: 180 - step, end: 180 },
      shift: { x: roundCoordinate(pillX - shift.width / 2), y: roundCoordinate(pillY - shift.height / 2) },
      status: { x: roundCoordinate(deckFace[0] - status.width / 2), y: roundCoordinate(deckFace[1] - status.height / 2) },
    };
  };

  const solids = (built) => [built.base, ...built.legs, built.ring, built.rim, built.hub, built.deck].flatMap(pointsOf)
    .concat(built.cabins.flatMap((cabin) => pointsOf(built.cabin).map(([x, y]) => [x + cabin.at[0], y + cabin.at[1]])));
  const draft = solids(scene(projection(0, 0)));
  const minX = Math.min(...draft.map(([x]) => x)), minY = Math.min(...draft.map(([, y]) => y));
  const built = scene(projection(padding - minX, padding - minY));
  const points = solids(built);
  const right = Math.max(...points.map(([x]) => x)), bottom = Math.max(...points.map(([, y]) => y));
  let keyX = padding;
  const key = keys.map((entry, index) => {
    const placed = { entry, kind: ["available", "away"][index], x: keyX, y: roundCoordinate(bottom + WHEEL.keyGap) };
    keyX += entry.width + WHEEL.keyItemGap;
    return placed;
  });
  return {
    ...built, shiftPill: shift, statusPill: status, key,
    width: evenCeil(Math.max(right, keyX - WHEEL.keyItemGap) + padding),
    height: evenCeil(bottom + WHEEL.keyGap + Math.max(...keys.map((entry) => entry.height)) + padding),
  };
}

export function FerrisWheelBody({ layout, options }) {
  const theme = useTheme();
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const steel = mixHex(theme.colors.muted, theme.colors.surface, 0.55), stone = mixHex(theme.colors.muted, theme.colors.surface, 0.72);
  const tones = { available: theme.colors.accent, away: mixHex(theme.colors.muted, theme.colors.surface, 0.2) };
  const cabinId = (kind) => scopedId("ferris-cabin", [tones[kind], ...layout.cabin.top.flat()]);
  return <g>
    <defs>
      {Object.keys(tones).map((kind) => <g key={kind} id={cabinId(kind)}><StyleSolid faces={layout.cabin} color={tones[kind]} treatment={paint} /></g>)}
    </defs>
    <StyleSolid faces={layout.base} color={stone} treatment={paint} />
    {layout.legs.map((leg, index) => <StyleSolid key={index} faces={leg} color={steel} treatment={paint} />)}
    {layout.spokes.map(([from, to], index) => <Connector key={index} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} color={steel} lineWidth={WHEEL.spoke} />)}
    <StyleSolid faces={layout.ring} color={steel} treatment={paint} />
    <StyleSolid faces={layout.rim} color={steel} treatment={paint} />
    <StyleSolid faces={layout.hub} color={steel} treatment={paint} />
    <Connector route="arc" arc={layout.turn} head color={theme.colors.muted} lineWidth={TURN.lineWidth} />
    <Pill pill={layout.shiftPill} x={layout.shift.x} y={layout.shift.y} />
    <StyleSolid faces={layout.deck} color={stone} treatment={paint} />
    <Pill pill={layout.statusPill} x={layout.status.x} y={layout.status.y} variant="solid" />
    {layout.cabins.map((cabin) => <g key={cabin.index}>
      <Connector x1={cabin.pin[0]} y1={cabin.pin[1]} x2={cabin.hook[0]} y2={cabin.hook[1]} color={theme.colors.muted} lineWidth={WHEEL.hanger} />
      <circle cx={cabin.pin[0]} cy={cabin.pin[1]} r={WHEEL.pin} fill={theme.colors.muted} />
    </g>)}
    {layout.cabins.map((cabin) => <g key={cabin.index}>
      <use href={`#${cabinId(cabin.kind)}`} x={cabin.at[0]} y={cabin.at[1]} />
      <TextLines textLines={cabin.text.lines} x={cabin.text.x} y={cabin.text.y} anchor="middle" textColor={textOn(prismFaceFills(tones[cabin.kind], theme).top)} />
    </g>)}
    {layout.key.map((item) => <LegendItem key={item.kind} legendItem={item.entry} x={item.x} y={item.y} color={tones[item.kind]} />)}
  </g>;
}
