import React from "react";
import {
  Connector, SOLID_FACE_RADIUS, SolidShadow, StyleShape, StyleSolid, TYPE_SCALE, TextLines, boxFaces, castShadow, contactShadow, evenCeil, mixHex, prismFaceFills,
  prismFaces, roundCoordinate, scopedId, spreadLabels, styleGeometry, styleText, unionParts, useTheme, visibleParts, wrapLines,
} from "svgdiagram-ai/kit";

// Page px one grid unit moves along a deck (u, right and a little down), toward the viewer (v, left and down) and up (z).
const VIEW = Object.freeze({ u: [0.9, 0.28], v: [-0.48, 0.42], z: 0.86 });
// A bay is width wide along the deck and depth deep from the back line; painted lines are line thick. Each bay has a
// wheel stop of the stop size, back from the bay's back line.
const BAY = Object.freeze({ width: 36, depth: 68, line: 2, stop: { width: 18, depth: 4, height: 4, back: 3 } });
// A deck is a slab thick and height from floor to floor, with a drive aisle in front of its bays, back of slab behind
// the back line for the columns and end of slab past its last bay.
const DECK = Object.freeze({ aisle: 30, back: 8, end: 10, height: 84, slab: 8 });
// The ramp bay runs run units along the decks before the first bay: its front lane, lane deep, holds a ramp up to the
// deck above, and the rest is a flat landing. The painted arrow up each ramp is shaft wide, head wide and long, and runs
// over the middle span of the ramp's length.
const RAMP = Object.freeze({ run: 112, lane: 46, arrow: { shaft: 4, head: 13, length: 12, span: [0.26, 0.74] } });
// Square columns size wide stand behind the back line every every bays, at the ramp's high corner and at the first bay's
// front corner, wherever a deck stands above.
const COLUMN = Object.freeze({ size: 6, every: 3 });
// A car is a side profile [along the car from the nose, height] extruded across its width at scale, parked nose gap from
// its bay's back line. The cabin is inset from both sides; panes sit on its sloped faces and its far side. Wheels stand at
// the listed points along the car, radius tall, tread wide and inset from each side; the hub covers hub of the radius.
const CAR = Object.freeze({
  scale: 0.7, width: 38, nose: 10,
  body: [[0, 9], [0, 16], [6, 21], [75, 21], [80, 17], [80, 9]],
  cabin: { inset: 4, profile: [[22, 21], [31, 32], [57, 32], [68, 21]], glass: [0, 2] },
  sideGlass: [[[26, 23], [31, 30], [43, 30], [43, 23]], [[46, 23], [46, 30], [55.5, 30], [62.5, 23]]],
  glassInset: { across: 3, along: 0.14 },
  wheel: { radius: 7.5, tread: 6, inset: 1, at: [17, 63], hub: 0.5, segments: 12 },
  length: 80, height: 32,
});
// Contact shadows spread this many grid units around each car.
const SHADOW = Object.freeze({ contact: 1.2 });
// Readouts sit gap px right of the garage, blockGap apart, wrapped at text px; the count sits lineGap under the name and
// the unit unitGap after the count. Leaders end leaderGap before the readouts in a dot.
const READOUT = Object.freeze({ gap: 34, blockGap: 10, text: 190, lineGap: 2, unitGap: 5, leaderGap: 8, dot: 3 });
// How strongly the decks' concrete leans from the theme's rule toward its muted ink.
const CONCRETE = 0.32;
// How much deeper than the concrete the wheel stops are, so an empty bay still reads as a bay.
const STOP_SHADE = 0.3;

const depth = BAY.depth + DECK.aisle;
const landingFront = depth - RAMP.lane;

const viewer = (() => {
  const a = [VIEW.u[0], VIEW.v[0], 0], b = [VIEW.u[1], VIEW.v[1], -VIEW.z];
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
})();

const project = ([u, v, z]) => [roundCoordinate(u * VIEW.u[0] + v * VIEW.v[0]), roundCoordinate(u * VIEW.u[1] + v * VIEW.v[1] - z * VIEW.z)];

const signedArea = (ring) => ring.reduce((sum, [a, b], index) => {
  const [nextA, nextB] = ring[(index + 1) % ring.length];
  return sum + a * nextB - nextA * b;
}, 0);

// A side profile extruded across the car from u0 to u1, its nose at v = 0: the faces the viewer sees, each "top" when it
// faces more up than toward the viewer and "front" otherwise, and the side cap at u1.
function extrudeProfile(profile, [u0, u1]) {
  const ring = profile.map(([s, z]) => [s * CAR.scale, z * CAR.scale]);
  const sign = Math.sign(signedArea(ring));
  const faces = ring.flatMap(([s, z], index) => {
    const [nextS, nextZ] = ring[(index + 1) % ring.length];
    const normalV = sign * (nextZ - z), normalZ = -sign * (nextS - s);
    if (normalV * viewer[1] + normalZ * viewer[2] <= 1e-9) return [];
    return [{ edge: index, kind: normalZ >= normalV ? "top" : "front", points: [[u0, s, z], [u1, s, z], [u1, nextS, nextZ], [u0, nextS, nextZ]].map(project), corners: [[s, z], [nextS, nextZ]] }];
  });
  return { faces, cap: ring.map(([s, z]) => project([u1, s, z])) };
}

function wheelOutline([u0, u1], center) {
  const { segments } = CAR.wheel, radius = CAR.wheel.radius * CAR.scale;
  const circle = (r, u) => Array.from({ length: segments }, (_, index) => {
    const angle = (index * 2 * Math.PI) / segments;
    return project([u, center * CAR.scale + r * Math.cos(angle), radius + r * Math.sin(angle)]);
  });
  const near = circle(radius, u1), far = circle(radius, u0);
  const tread = near.map((point, index) => [point, near[(index + 1) % segments], far[(index + 1) % segments], far[index]]);
  return { tread: unionParts([near, far, ...tread])[0][0], hub: circle(radius * CAR.wheel.hub, u1) };
}

// A pane inset on a sloped cabin face between its two profile corners, across the cabin's width.
function slopedPane([[s0, z0], [s1, z1]], [u0, u1]) {
  const { across, along } = CAR.glassInset;
  const at = (t) => [s0 + (s1 - s0) * t, z0 + (z1 - z0) * t];
  const [a, b] = [at(along), at(1 - along)];
  return [[u0 + across, a], [u1 - across, a], [u1 - across, b], [u0 + across, b]].map(([u, [s, z]]) => project([u, s, z]));
}

// One car with its nose at the origin, its width along u and its length along v; its floor shadows come first.
function buildCar() {
  const s = CAR.scale, width = CAR.width * s, { inset, tread } = CAR.wheel;
  const wheels = CAR.wheel.at.flatMap((center) => [
    wheelOutline([inset * s, (inset + tread) * s], center),
    wheelOutline([width - (inset + tread) * s, width - inset * s], center),
  ]);
  const cabinSpan = [CAR.cabin.inset * s, width - CAR.cabin.inset * s];
  const cabin = extrudeProfile(CAR.cabin.profile, cabinSpan);
  const panes = [
    ...cabin.faces.filter((face) => CAR.cabin.glass.includes(face.edge)).map((face) => slopedPane(face.corners, cabinSpan)),
    ...CAR.sideGlass.map((pane) => pane.map(([along, z]) => project([cabinSpan[1], along * s, z * s]))),
  ];
  const footprint = [[0, 0], [width, 0], [width, CAR.length * s], [0, CAR.length * s]];
  return {
    wheels, body: extrudeProfile(CAR.body, [0, width]), cabin, panes,
    cast: castShadow(project, footprint, 0, CAR.height * s), contact: contactShadow(project, footprint, 0, SHADOW.contact),
  };
}

const floorRect = ([u0, u1], [v0, v1], z) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => project([u, v, z]));
const rampTop = (level) => (u) => level * DECK.height + (DECK.height * (RAMP.run - u)) / RAMP.run;

// The ramp from a level to the next: its sloped top, its front edge face (resting on the ground slab on the ground
// level) and the arrow painted up its lane.
function buildRamp(level) {
  const top = rampTop(level), { run, lane } = RAMP, floor = level === 0 ? 0 : level * DECK.height - DECK.slab;
  const lowEnd = level === 0 ? run - (DECK.slab * run) / DECK.height : run;
  const front = [[run, top(run)], [0, top(0)], [0, top(0) - DECK.slab], [lowEnd, floor]];
  const { shaft, head, length, span } = RAMP.arrow, middle = landingFront + lane / 2;
  const [tip, tail] = span.map((share) => run * share);
  const arrow = [[tail, -shaft / 2], [tip + length, -shaft / 2], [tip + length, -head / 2], [tip, 0], [tip + length, head / 2], [tip + length, shaft / 2], [tail, shaft / 2]];
  return {
    top: [[run, landingFront, top(run)], [run, depth, top(run)], [0, depth, top(0)], [0, landingFront, top(0)]].map(project),
    front: front.map(([u, z]) => project([u, depth, z])),
    arrow: arrow.map(([u, offset]) => project([u, middle + offset, top(u)])),
  };
}

// A column's two visible sides between a bottom and a top height, each given per end along u (sloped under a ramp).
function columnSides([u0, v0], bottom, top) {
  const u1 = u0 + COLUMN.size, v1 = v0 + COLUMN.size;
  return [
    { facing: "left", points: [[u0, v1, bottom(u0)], [u1, v1, bottom(u1)], [u1, v1, top(u1)], [u0, v1, top(u0)]].map(project) },
    { facing: "right", points: [[u1, v0, bottom(u1)], [u1, v1, bottom(u1)], [u1, v1, top(u1)], [u1, v0, top(u1)]].map(project) },
  ];
}

const flat = (z) => () => z;

function buildDeck(group, level, above, levels) {
  const { run } = RAMP, z = level * DECK.height, span = group.capacity * BAY.width, end = run + span + DECK.end;
  const outline = level === 0
    ? [[0, -DECK.back], [end, -DECK.back], [end, depth], [0, depth]]
    : [[0, -DECK.back], [end, -DECK.back], [end, depth], [run, depth], [run, landingFront], [0, landingFront]];
  const half = BAY.line / 2;
  const lines = [
    floorRect([run - half, run + span + half], [-half, half], z),
    ...Array.from({ length: group.capacity + 1 }, (_, bay) => floorRect([run + bay * BAY.width - half, run + bay * BAY.width + half], [0, BAY.depth], z)),
  ];
  const stops = Array.from({ length: group.capacity }, (_, bay) => project([run + bay * BAY.width + (BAY.width - BAY.stop.width) / 2, BAY.stop.back, z]));
  const carWidth = CAR.width * CAR.scale;
  const cars = Array.from({ length: group.activeCount }, (_, bay) => project([run + bay * BAY.width + (BAY.width - carWidth) / 2, CAR.nose, z]));
  const columns = [];
  if (above) {
    const shared = Math.min(group.capacity, above.capacity), underside = flat(z + DECK.height - DECK.slab);
    const bays = [...new Set([...Array.from({ length: Math.floor(shared / COLUMN.every) + 1 }, (_, index) => index * COLUMN.every), shared])];
    columns.push(
      ...[[0, -DECK.back + 1], [0, landingFront - COLUMN.size - 1], ...bays.map((bay) => [run + bay * BAY.width - COLUMN.size / 2, -DECK.back + 1])]
        .map((at) => ({ kind: "back", sides: columnSides(at, flat(z), underside) })),
      { kind: "front", sides: columnSides([run, depth - COLUMN.size], flat(z), underside) },
      { kind: "ramp", sides: columnSides([0, depth - COLUMN.size], level === 0 ? flat(0) : rampTop(level - 1), (u) => rampTop(level)(u) - DECK.slab) },
    );
  }
  return {
    level, group, slab: prismFaces(project, outline, z - DECK.slab, DECK.slab), lines, stops, cars, columns,
    ramp: level < levels - 1 ? buildRamp(level) : null,
    anchor: project([end, (depth - DECK.back) / 2, z - DECK.slab / 2]),
  };
}

const slabPolygons = (slab) => [slab.top, ...slab.sides.map((side) => side.points)];

function buildGarage(groups) {
  const levels = groups.length;
  const decks = groups.map((group, index) => {
    const level = levels - 1 - index;
    return buildDeck(group, level, index > 0 ? groups[index - 1] : null, levels);
  }).reverse();
  // A front column stands in front of the ramp below the next deck, so it is painted after that deck and clipped to what
  // the deck's slab leaves in view.
  decks.forEach((deck, level) => deck.columns.filter((column) => column.kind === "front").forEach((column) => {
    column.sides = column.sides.flatMap((side) => visibleParts(side.points, slabPolygons(decks[level + 1].slab)).map((rings) => ({ ...side, points: rings[0] })));
  }));
  const car = buildCar();
  const stop = boxFaces(project, [0, 0, 0], [BAY.stop.width, BAY.stop.depth, BAY.stop.height]);
  const carPoints = [...car.wheels.flatMap((wheel) => wheel.tread), ...car.body.cap, ...car.cabin.cap, ...[car.body, car.cabin].flatMap((part) => part.faces.flatMap((face) => face.points))];
  const points = decks.flatMap((deck) => [
    ...slabPolygons(deck.slab).flat(), ...(deck.ramp ? [...deck.ramp.top, ...deck.ramp.front] : []),
    ...deck.cars.flatMap(([x, y]) => carPoints.map(([px, py]) => [x + px, y + py])),
  ]);
  return {
    decks, car, stop,
    extent: { minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)) },
  };
}

function measureReadout(group, unit, style, measureText) {
  const name = wrapLines(group.name, { style: style.title, maxWidth: READOUT.text, wordCap: Infinity, measureText });
  const count = wrapLines(`${group.activeCount} / ${group.capacity}`, { style: TYPE_SCALE.bodyStrong, maxWidth: READOUT.text, wordCap: Infinity, measureText });
  const unitText = wrapLines(unit, { style: TYPE_SCALE.small, maxWidth: READOUT.text - count.width - READOUT.unitGap, wordCap: Infinity, measureText });
  const line = Math.max(count.height, unitText.height);
  return { name, count, unit: unitText, line, width: Math.max(name.width, count.width + READOUT.unitGap + unitText.width), height: name.height + READOUT.lineGap + line };
}

export function layoutGarage(parameters, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const garage = buildGarage(parameters.groups);
  const offset = [Math.round(padding - garage.extent.minX), Math.round(padding - garage.extent.minY)];
  const listX = roundCoordinate(garage.extent.maxX + offset[0] + READOUT.gap);
  const readouts = garage.decks.map((deck) => measureReadout(deck.group, parameters.unit, style, measureText));
  const anchors = garage.decks.map((deck) => [deck.anchor[0] + offset[0], deck.anchor[1] + offset[1]]);
  const tops = spreadLabels(readouts.map((readout, index) => ({ center: anchors[index][1] - readout.name.height / 2 + readout.height / 2, height: readout.height })), { top: padding, gap: READOUT.blockGap });
  const placed = readouts.map((readout, index) => {
    const top = tops[index], lineTop = top + readout.name.height + READOUT.lineGap;
    return {
      ...readout, top: roundCoordinate(top),
      countY: roundCoordinate(lineTop + (readout.line - readout.count.height) / 2), unitY: roundCoordinate(lineTop + (readout.line - readout.unit.height) / 2),
      unitX: roundCoordinate(listX + readout.count.width + READOUT.unitGap),
      leader: { from: anchors[index], to: [listX - READOUT.leaderGap, roundCoordinate(top + readout.name.height / 2)] },
    };
  });
  const right = Math.max(...placed.map((readout) => listX + readout.width));
  const bottom = Math.max(garage.extent.maxY + offset[1], ...placed.map((readout) => readout.top + readout.height));
  return { width: evenCeil(right + padding), height: evenCeil(bottom + padding), offset, garage, listX, readouts: placed };
}

const pointsAttribute = (points) => points.map((point) => point.join(",")).join(" ");

function Car({ car, color, paint }) {
  const theme = useTheme(), { colors } = theme;
  const fills = prismFaceFills(color, theme);
  const glass = mixHex(color, colors.contrast, 0.6), tire = mixHex(colors.strong, colors.surface, 0.12), hub = mixHex(colors.rule, colors.surface, 0.3);
  const part = (solid) => <>
    {solid.faces.map((face) => <StyleShape key={face.edge} points={face.points} color={face.kind === "top" ? fills.top : fills.left} treatment={paint} radius={SOLID_FACE_RADIUS} light={face.kind === "top" ? undefined : "upright"} />)}
    <StyleShape points={solid.cap} color={fills.right} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />
  </>;
  return <g>
    <SolidShadow points={car.cast} kind="cast" />
    <SolidShadow points={car.contact} kind="contact" />
    {car.wheels.map((wheel, index) => <g key={index}>
      <polygon points={pointsAttribute(wheel.tread)} fill={tire} />
      <polygon points={pointsAttribute(wheel.hub)} fill={hub} />
    </g>)}
    {part(car.body)}
    {part(car.cabin)}
    {car.panes.map((pane, index) => <polygon key={index} points={pointsAttribute(pane)} fill={glass} strokeLinejoin="round" />)}
  </g>;
}

function Column({ column, fills }) {
  return <>{column.sides.map((side, index) => <polygon key={index} points={pointsAttribute(side.points)} fill={side.facing === "right" ? fills.right : fills.left} />)}</>;
}

export function GarageBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const concrete = mixHex(colors.rule, colors.muted, CONCRETE), concreteFills = prismFaceFills(concrete, theme);
  const stopFills = prismFaceFills(mixHex(concrete, colors.muted, STOP_SHADE), theme);
  const { garage, readouts } = layout;
  const carId = scopedId("garage-car", [accent, CAR.scale]), stopId = scopedId("garage-wheel-stop", [concrete, BAY.stop.width]);
  return <g>
    <defs>
      <g id={carId}><Car car={garage.car} color={accent} paint={paint} /></g>
      <g id={stopId}>{["top", "left", "right"].map((facing) => <polygon key={facing} points={pointsAttribute(garage.stop[facing])} fill={stopFills[facing]} />)}</g>
    </defs>
    <g transform={`translate(${layout.offset[0]} ${layout.offset[1]})`}>
      {garage.decks.map((deck, level) => {
        const below = level > 0 ? garage.decks[level - 1] : null;
        return <g key={level}>
          <StyleSolid faces={deck.slab} color={concrete} treatment={paint} />
          {below?.ramp && <>
            <StyleShape points={below.ramp.top} color={concreteFills.top} treatment={paint} radius={SOLID_FACE_RADIUS} />
            <StyleShape points={below.ramp.front} color={concreteFills.left} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />
            <polygon points={pointsAttribute(below.ramp.arrow)} fill={colors.surface} strokeLinejoin="round" />
          </>}
          {below?.columns.filter((column) => column.kind === "front").map((column, index) => <Column key={index} column={column} fills={concreteFills} />)}
          {deck.lines.map((points, index) => <polygon key={index} points={pointsAttribute(points)} fill={colors.surface} />)}
          {deck.columns.filter((column) => column.kind !== "front").map((column, index) => <Column key={index} column={column} fills={concreteFills} />)}
          {deck.stops.map(([x, y], index) => <use key={index} href={`#${stopId}`} x={x} y={y} />)}
          {deck.cars.map(([x, y], index) => <use key={index} href={`#${carId}`} x={x} y={y} />)}
        </g>;
      })}
    </g>
    {readouts.map((readout, index) => <g key={index}>
      <Connector x1={readout.leader.from[0]} y1={readout.leader.from[1]} x2={readout.leader.to[0]} y2={readout.leader.to[1]} color={colors.muted} lineWidth={1} />
      <circle cx={readout.leader.from[0]} cy={readout.leader.from[1]} r={READOUT.dot} fill={colors.strong} />
      <TextLines textLines={readout.name} x={layout.listX} y={readout.top} textColor={colors.strong} />
      <TextLines textLines={readout.count} x={layout.listX} y={readout.countY} textColor={colors.body} />
      <TextLines textLines={readout.unit} x={readout.unitX} y={readout.unitY} textColor={colors.muted} />
    </g>)}
  </g>;
}
