import React from "react";
import {
  englishLabels,
  SolidShadow, StableIcon, StyleSolid, Surface, TYPE_SCALE, TextLines, amountFormatter, boxFaces, castShadow, contactShadow, evenCeil, mixHex, paletteColor, prismFaceFills, roundCoordinate,
  scopedId, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

export const TIME_UNITS = Object.freeze(["minute", "hour", "day"]);
// The wait a queue implies is painted in this unit: how many of it one timeUnit holds, and its short name.
const WAIT_UNITS = Object.freeze({ minute: [1, "min"], hour: [60, "min"], day: [24, "h"] });
// A wait below `whole` is painted to one decimal, from there on in whole units.
const WAIT_ROUNDING = Object.freeze({ whole: 10 });

// Page px one grid unit moves across the lanes (right), along a lane toward the viewer (down and a little right) and up.
const VIEW = Object.freeze({ across: 1, depth: [0.22, 0.6], z: 0.8 });
// A car is width across and length along its lane, queued gap apart from first past the stop line. Its body runs
// between the body heights; the cabin rises to cabin.z, inset side[0] at its foot and side[1] at its roof, its
// windscreen running from front[0] to front[1] along the car and its rear window from rear[0] to rear[1]. Tyres stand
// out of the near flank over the wheel spans, inset deep into the body and height tall. Lamps sit on the tail, inset
// from each side. Shadows spread shadow units round the car.
const CAR = Object.freeze({
  width: 34, length: 54, gap: 10, first: 12, body: [4, 18],
  cabin: { z: 28, side: [3, 6], front: [14, 20], rear: [42, 36] },
  wheel: { spans: [[8, 19], [35, 46]], out: 1.5, inset: 6, height: 11 },
  lamp: { width: 6, inset: 2, z: [12.5, 15.5] },
  panes: { rear: { s: [0.1, 0.9], t: [0.14, 0.86] }, side: [[0.07, 0.46], [0.54, 0.9]], sideT: [0.16, 0.84] },
  shadow: 1.5,
});
// Each lane leaves margin units either side of its cars; islands are width wide and height tall, from start to end
// along the lanes. Lane lines beyond the islands are line wide, dashed dash on and dashGap off.
const LANE = Object.freeze({ margin: 14, line: 2.5, dash: 14, dashGap: 12 });
const ISLAND = Object.freeze({ width: 26, height: 4, start: -40, end: 76 });
// A booth stands on every island, inset from its sides, between the depths, up to the canopy; its windows run between
// the window heights, inset from its corners.
const BOOTH = Object.freeze({ inset: 3, depth: [-34, -6], window: { z: [26, 50], inset: 3 } });
// The closed boom arm of each lane hangs from a post on the island to its left and stops reach short of the next island;
// it is painted in stripes stripe units long. The stop line is painted between the stop depths.
const ARM = Object.freeze({ post: { width: 5, depth: [0, 5], z: 22 }, depth: [1.5, 3.5], z: [16, 19.5], reach: 10, stripe: 9 });
const STOP = Object.freeze({ depth: [6, 8.5] });
// The canopy rests on the booths at height z, from back to front along the lanes and overhang past the outer islands;
// its fascia holds every lane's sign with pad page px above and below.
const CANOPY = Object.freeze({ z: 58, back: -40, front: 4, overhang: 6, pad: 6 });
// A sign stands depth units proud of the fascia; its text keeps padX and padY page px from its edges, its name wraps at
// text px beside an icon px icon, iconGap from it, and its rate sits lineGap under the name. Neighbouring signs keep gap
// page px apart.
const SIGN = Object.freeze({ depth: 2.5, padX: 9, padY: 6, text: 96, wordCap: 130, icon: 16, iconGap: 6, lineGap: 2, unitGap: 4, gap: 10 });
// The painted marking behind a queue starts gap units past its tail; its text keeps padX and padY page px from its
// painted edge and the wait sits lineGap under the count. The marking stays inset units inside its lane.
const MARK = Object.freeze({ gap: 10, padX: 8, padY: 6, lineGap: 1, inset: 4 });
// The road slab is height thick and runs side units past the outer islands, back units behind the canopy and front
// units past the farthest marking.
const ROAD = Object.freeze({ side: 18, back: 10, front: 18, height: 6 });
// The key sits gap px under the road, its entries itemGap apart in rows rowGap apart, each swatch a car at swatch scale
// swatchGap before its text.
const KEY = Object.freeze({ gap: 14, itemGap: 22, rowGap: 6, swatch: 0.5, swatchGap: 8 });

// The page point of [across, along, up] lane units, with the page origin at x, y.
const pageAt = (x, y) => ([a, d, z]) => [roundCoordinate(x + a * VIEW.across + d * VIEW.depth[0]), roundCoordinate(y + d * VIEW.depth[1] - z * VIEW.z)];
// The kit's solids take [u, v, z] with the viewer above +u and +v: u runs against the lanes' across axis.
const kitView = (page) => ([u, v, z]) => page([-u, v, z]);

function laneBox(project, [a0, a1], [d0, d1], [z0, z1]) {
  return boxFaces(project, [-a1, d0, z0], [a1 - a0, d1 - d0, z1 - z0]);
}

const floorQuad = (page, [a0, a1], [d0, d1], z = 0) => [[a0, d0, z], [a1, d0, z], [a1, d1, z], [a0, d1, z]].map(page);

// A point inside a quad of [across, along, up] corners [p00, p10, p11, p01], at s along its first edge and t up its side.
function quadPoint([p00, p10, p11, p01], s, t) {
  const lerp = (p, q, k) => p.map((value, index) => value + (q[index] - value) * k);
  return lerp(lerp(p00, p10, s), lerp(p01, p11, s), t);
}
const pane = (page, quad, [s0, s1], [t0, t1]) => [[s0, t0], [s1, t0], [s1, t1], [s0, t1]].map(([s, t]) => page(quadPoint(quad, s, t)));

// One car of `share` of a full car's length, its near rear corner at the origin: tyres, body, tail lamps, cabin and
// glass, in paint order, and its floor shadows.
function buildCar(share) {
  const page = pageAt(0, 0), project = kitView(page);
  const { width, cabin, wheel, lamp, panes } = CAR, length = CAR.length * share;
  const along = (value) => value * share;
  const [z0, z1] = [CAR.body[1], cabin.z];
  const foot = { a: [cabin.side[0], width - cabin.side[0]], front: along(cabin.front[0]), rear: along(cabin.rear[0]) };
  const roof = { a: [cabin.side[1], width - cabin.side[1]], front: along(cabin.front[1]), rear: along(cabin.rear[1]) };
  const rearQuad = [[foot.a[0], foot.rear, z0], [foot.a[1], foot.rear, z0], [roof.a[1], roof.rear, z1], [roof.a[0], roof.rear, z1]];
  const sideQuad = [[foot.a[0], foot.front, z0], [foot.a[0], foot.rear, z0], [roof.a[0], roof.rear, z1], [roof.a[0], roof.front, z1]];
  const footprint = [[-width, 0], [0, 0], [0, length], [-width, length]];
  return {
    share,
    tyres: wheel.spans.map(([d0, d1]) => laneBox(project, [-wheel.out, wheel.inset], [along(d0), along(d1)], [0, wheel.height])),
    body: laneBox(project, [0, width], [0, length], CAR.body),
    lamps: [[lamp.inset, lamp.inset + lamp.width], [width - lamp.inset - lamp.width, width - lamp.inset]]
      .map(([a0, a1]) => [[a0, length, lamp.z[0]], [a1, length, lamp.z[0]], [a1, length, lamp.z[1]], [a0, length, lamp.z[1]]].map(page)),
    cabin: {
      top: [[roof.a[0], roof.front, z1], [roof.a[1], roof.front, z1], [roof.a[1], roof.rear, z1], [roof.a[0], roof.rear, z1]].map(page),
      sides: [{ facing: "right", points: sideQuad.map(page) }, { facing: "left", points: rearQuad.map(page) }],
    },
    panes: [pane(page, rearQuad, panes.rear.s, panes.rear.t), ...panes.side.map((span) => pane(page, sideQuad, span, panes.sideT))],
    cast: castShadow(project, footprint, 0, cabin.z),
    contact: contactShadow(project, footprint, 0, CAR.shadow),
  };
}

const carPoints = (car) => [...car.cabin.top, ...car.cabin.sides.flatMap((side) => side.points), ...[car.body, ...car.tyres].flatMap((box) => [box.top, box.left, box.right].flat()), ...car.cast];
const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});
const boxPoints = (faces) => [faces.top, faces.left, faces.right].flat();

// The cars standing for a queue: whole cars of markValue items, then a shorter one for the remainder.
function carShares(queue, markValue) {
  const whole = Math.floor(queue / markValue), remainder = queue % markValue;
  return [...Array.from({ length: whole }, () => 1), ...(remainder > 0 ? [remainder / markValue] : [])];
}

function waitText(queue, capacity, timeUnit, localize) {
  const [perUnit, name] = WAIT_UNITS[timeUnit], wait = (queue * perUnit) / capacity;
  const rounded = wait >= WAIT_ROUNDING.whole ? Math.round(wait) : Math.round(wait * 10) / 10;
  return { wait, text: `${localize.decimal(rounded)} ${localize(name)}` };
}

function measureSign(lane, format, timeUnit, measureText, localize) {
  const name = wrapLines(lane.name, { style: TYPE_SCALE.bodyStrong, maxWidth: SIGN.text, wordCap: SIGN.wordCap, measureText });
  const rate = wrapLines(format(lane.capacity), { style: TYPE_SCALE.bodyStrong, maxWidth: SIGN.wordCap, wordCap: Infinity, measureText });
  const per = wrapLines(`/ ${localize(timeUnit)}`, { style: TYPE_SCALE.body, maxWidth: SIGN.wordCap, wordCap: Infinity, measureText });
  const headWidth = SIGN.icon + SIGN.iconGap + name.width, rateWidth = rate.width + SIGN.unitGap + per.width;
  const width = evenCeil(Math.max(headWidth, rateWidth) + SIGN.padX * 2);
  const headHeight = Math.max(SIGN.icon, name.height);
  return { name, rate, per, headWidth, headHeight, rateWidth, width, height: evenCeil(headHeight + SIGN.lineGap + Math.max(rate.height, per.height) + SIGN.padY * 2) };
}

function measureMark(queue, wait, style, measureText) {
  const count = wrapLines(queue, { style: TYPE_SCALE.small, maxWidth: SIGN.wordCap, wordCap: Infinity, measureText });
  const value = wrapLines(wait.text, { style: style.title, maxWidth: SIGN.wordCap, wordCap: Infinity, measureText });
  const width = Math.max(count.width, value.width) + MARK.padX * 2, height = count.height + MARK.lineGap + value.height + MARK.padY * 2;
  // An upright text box of this size fits the sheared floor marking when the marking is this much wider.
  const floorWidth = Math.ceil(width + (height * VIEW.depth[0]) / VIEW.depth[1]);
  return { count, value, width, height, floorWidth, depth: height / VIEW.depth[1] };
}

// Every lane's geometry in lane units: islands, lanes, queued cars and the marking behind each queue.
function buildPlaza(parameters, signs, marks, waits) {
  const { lanes, markValue } = parameters;
  const laneWidth = evenCeil(Math.max(
    CAR.width + LANE.margin * 2,
    Math.max(...signs.map((sign) => sign.width)) + SIGN.gap - ISLAND.width,
    Math.max(...marks.map((mark) => mark.floorWidth)) + MARK.inset * 2,
  ));
  const pitch = laneWidth + ISLAND.width, across = lanes.length * pitch + ISLAND.width;
  const longest = Math.max(...waits.map((wait) => wait.wait));
  const plazaLanes = lanes.map((lane, index) => {
    const left = ISLAND.width + index * pitch, carLeft = left + (laneWidth - CAR.width) / 2;
    const cars = carShares(lane.queue, markValue).map((share, slot) => ({ share, a: carLeft, d: CAR.first + slot * (CAR.length + CAR.gap) }));
    const tail = cars.length ? cars.at(-1).d + CAR.length * cars.at(-1).share : STOP.depth[1];
    const mark = marks[index], markStart = tail + MARK.gap, markLeft = left + (laneWidth - mark.floorWidth) / 2;
    return {
      ...lane, left, right: left + laneWidth, center: left + laneWidth / 2, cars,
      highlight: longest > 0 && waits[index].wait === longest,
      mark: { a: [markLeft, markLeft + mark.floorWidth], d: [markStart, markStart + mark.depth] },
    };
  });
  const front = Math.max(...plazaLanes.map((lane) => lane.mark.d[1])) + ROAD.front;
  return { laneWidth, pitch, across, lanes: plazaLanes, front, islands: Array.from({ length: lanes.length + 1 }, (_, index) => index * pitch) };
}

// Dashes of a lane line at `a` from d0 to d1.
function dashes(a, [d0, d1]) {
  const runs = [];
  for (let d = d0; d + LANE.dash <= d1; d += LANE.dash + LANE.dashGap) runs.push([d, d + LANE.dash]);
  return runs.map((span) => [[a - LANE.line / 2, a + LANE.line / 2], span]);
}

function projectPlaza(plaza, signs, page) {
  const project = kitView(page);
  const fascia = (Math.max(...signs.map((sign) => sign.height)) + CANOPY.pad * 2) / VIEW.z;
  const road = laneBox(project, [-ROAD.side, plaza.across + ROAD.side], [CANOPY.back - ROAD.back, plaza.front], [-ROAD.height, 0]);
  const canopy = laneBox(project, [-CANOPY.overhang, plaza.across + CANOPY.overhang], [CANOPY.back, CANOPY.front], [CANOPY.z, CANOPY.z + fascia]);
  const islands = [...plaza.islands].reverse().map((a) => page([a, 0, 0]));
  const arms = [...plaza.lanes].reverse().map((lane) => page([lane.left, 0, 0]));
  const paint = [
    ...plaza.lanes.map((lane) => floorQuad(page, [lane.left, lane.right], STOP.depth)),
    ...plaza.islands.slice(1, -1).flatMap((a) => dashes(a + ISLAND.width / 2, [ISLAND.end + LANE.dashGap, plaza.front - ROAD.front / 2])).map(([across, along]) => floorQuad(page, across, along)),
    ...[plaza.islands[0] + ISLAND.width / 2, plaza.islands.at(-1) + ISLAND.width / 2].map((a) => floorQuad(page, [a - LANE.line / 2, a + LANE.line / 2], [ISLAND.end, plaza.front - ROAD.front / 2])),
  ];
  const signFront = CANOPY.front + SIGN.depth, signBottom = CANOPY.z + CANOPY.pad / VIEW.z;
  const signBoxes = plaza.lanes.map((lane, index) => {
    const sign = signs[index], a0 = lane.center - sign.width / 2;
    const faces = laneBox(project, [a0, a0 + sign.width], [CANOPY.front, signFront], [signBottom, signBottom + sign.height / VIEW.z]);
    const [x, y] = page([a0, signFront, signBottom + sign.height / VIEW.z]);
    return { faces, x, y, sign, highlight: lane.highlight, icon: lane.icon };
  });
  const cars = plaza.lanes.flatMap((lane) => lane.cars.map((car) => ({ ...car, highlight: lane.highlight, origin: page([car.a, car.d, 0]) })))
    .sort((p, q) => p.d - q.d || q.a - p.a);
  const marks = plaza.lanes.map((lane) => ({ points: floorQuad(page, lane.mark.a, lane.mark.d), center: page([(lane.mark.a[0] + lane.mark.a[1]) / 2, (lane.mark.d[0] + lane.mark.d[1]) / 2, 0]), highlight: lane.highlight }));
  return { road, canopy, islands, arms, paint, signs: signBoxes, cars, marks };
}

// One island with its booth, and one lane's closed boom arm on its post, each drawn once at the page origin (the island's
// or the lane's left edge) and placed at every island and lane.
function buildStation(laneWidth) {
  const page = pageAt(0, 0), project = kitView(page);
  const span = [BOOTH.inset, ISLAND.width - BOOTH.inset], [z0, z1] = BOOTH.window.z, inset = BOOTH.window.inset, [d0, d1] = BOOTH.depth;
  const postRight = -1, end = laneWidth - ARM.reach, [armBack, armFront] = ARM.depth, [armLow, armHigh] = ARM.z;
  const stripes = [];
  for (let a = end; a > postRight; a -= ARM.stripe * 2) stripes.push([Math.max(postRight, a - ARM.stripe), a]);
  return {
    island: laneBox(project, [0, ISLAND.width], [ISLAND.start, ISLAND.end], [0, ISLAND.height]),
    islandShadow: contactShadow(project, [[-ISLAND.width, ISLAND.start], [0, ISLAND.start], [0, ISLAND.end], [-ISLAND.width, ISLAND.end]], 0, CAR.shadow),
    booth: laneBox(project, span, BOOTH.depth, [ISLAND.height, CANOPY.z]),
    windows: [
      [[span[0] + inset, d1, z0], [span[1] - inset, d1, z0], [span[1] - inset, d1, z1], [span[0] + inset, d1, z1]].map(page),
      [[span[0], d0 + inset, z0], [span[0], d1 - inset, z0], [span[0], d1 - inset, z1], [span[0], d0 + inset, z1]].map(page),
    ],
    post: laneBox(project, [postRight - ARM.post.width, postRight], ARM.post.depth, [ISLAND.height, ARM.post.z]),
    arm: laneBox(project, [postRight, end], ARM.depth, ARM.z),
    stripes: stripes.map(([a0, a1]) => ({
      top: [[a0, armBack, armHigh], [a1, armBack, armHigh], [a1, armFront, armHigh], [a0, armFront, armHigh]].map(page),
      front: [[a0, armFront, armLow], [a1, armFront, armLow], [a1, armFront, armHigh], [a0, armFront, armHigh]].map(page),
    })),
  };
}

function plazaExtent(scene, prototypes) {
  const carExtents = scene.cars.map((car) => {
    const box = prototypes.get(car.share).extent;
    return [[car.origin[0] + box.minX, car.origin[1] + box.minY], [car.origin[0] + box.maxX, car.origin[1] + box.maxY]];
  });
  return extentOf([...boxPoints(scene.road), ...boxPoints(scene.canopy), ...scene.signs.flatMap((sign) => boxPoints(sign.faces)), ...carExtents.flat()]);
}

export function layoutTollPlaza(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const { unit, timeUnit, markValue, lanes } = parameters;
  const format = amountFormatter([markValue, ...lanes.flatMap((lane) => [lane.queue, lane.capacity])], undefined, localize.language);
  const waits = lanes.map((lane) => waitText(lane.queue, lane.capacity, timeUnit, localize));
  const signs = lanes.map((lane) => measureSign(lane, format, timeUnit, measureText, localize));
  const counted = localize.countedUnit(unit);
  const marks = lanes.map((lane, index) => measureMark(counted.format(format(lane.queue)), waits[index], style, measureText));
  const plaza = buildPlaza(parameters, signs, marks, waits);

  const shares = [...new Set([1, ...plaza.lanes.flatMap((lane) => lane.cars.map((car) => car.share))])];
  const prototypes = new Map(shares.map((share) => {
    const car = buildCar(share);
    return [share, { car, extent: extentOf(carPoints(car)) }];
  }));

  const station = buildStation(plaza.laneWidth);
  const draft = plazaExtent(projectPlaza(plaza, signs, pageAt(0, 0)), prototypes);
  const scene = projectPlaza(plaza, signs, pageAt(padding - draft.minX, padding - draft.minY));
  const extent = plazaExtent(scene, prototypes);

  const partial = plaza.lanes.some((lane) => lane.cars.some((car) => car.share < 1));
  const highlighted = plaza.lanes.some((lane) => lane.highlight);
  const swatch = prototypes.get(1).extent;
  const swatchSize = [(swatch.maxX - swatch.minX) * KEY.swatch, (swatch.maxY - swatch.minY) * KEY.swatch];
  const keyText = (text) => wrapLines(text, { style: TYPE_SCALE.small, maxWidth: 360, wordCap: Infinity, measureText });
  const entries = [
    { swatch: "neutral", lines: keyText(counted.legend(format(markValue))) },
    ...(partial ? [{ lines: keyText(localize("Shorter car = part of {0}", [format(markValue)])) }] : []),
    ...(highlighted ? [{ swatch: "highlight", lines: keyText(localize("Longest wait")) }] : []),
    { lines: keyText(localize("Sign = {0} handled per {1}", [unit, localize(timeUnit)])) },
    { lines: keyText(localize("Painted wait = waiting / rate, rounded")) },
  ];
  const keyWidth = extent.maxX - extent.minX, rowHeight = Math.max(swatchSize[1], TYPE_SCALE.small.lineSpacing);
  let x = 0, row = 0;
  const placed = entries.map((entry) => {
    const width = (entry.swatch ? swatchSize[0] + KEY.swatchGap : 0) + entry.lines.width;
    if (x > 0 && x + width > keyWidth) { x = 0; row += 1; }
    const at = { ...entry, x: extent.minX + x, row };
    x += width + KEY.itemGap;
    return at;
  });
  const keyTop = extent.maxY + KEY.gap;
  const key = placed.map((entry) => {
    const top = keyTop + entry.row * (rowHeight + KEY.rowGap);
    const textX = entry.x + (entry.swatch ? swatchSize[0] + KEY.swatchGap : 0);
    return {
      ...entry,
      swatchAt: entry.swatch && [roundCoordinate(entry.x - swatch.minX * KEY.swatch), roundCoordinate(top + (rowHeight - swatchSize[1]) / 2 - swatch.minY * KEY.swatch)],
      textAt: [roundCoordinate(textX), roundCoordinate(top + (rowHeight - entry.lines.height) / 2)],
    };
  });
  const rows = Math.max(...placed.map((entry) => entry.row)) + 1;
  return {
    width: evenCeil(extent.maxX + padding), height: evenCeil(keyTop + rows * rowHeight + (rows - 1) * KEY.rowGap + padding),
    scene, prototypes, station, key, marks, signs,
  };
}

function Car({ car, color, glass, lamp, tyre, paint }) {
  return <g>
    {car.tyres.map((faces, index) => <StyleSolid key={index} faces={faces} color={tyre} treatment={paint} />)}
    <StyleSolid faces={car.body} color={color} treatment={paint} />
    {car.lamps.map((points, index) => <polygon key={index} points={points.join(" ")} fill={lamp} />)}
    <StyleSolid faces={car.cabin} color={color} treatment={paint} />
    {car.panes.map((points, index) => <polygon key={index} points={points.join(" ")} fill={glass} strokeLinejoin="round" />)}
  </g>;
}

export function TollPlazaBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { scene, prototypes, station, key, marks, signs } = layout;
  const asphalt = mixHex(colors.rule, colors.muted, 0.22), roadPaint = mixHex(colors.surface, asphalt, 0.08);
  const concrete = mixHex(colors.edge, colors.rule, 0.35), neutralCar = mixHex(paletteColor("slate"), colors.surface, 0.22);
  const glass = mixHex(colors.strong, neutralCar, 0.2), boothGlass = mixHex(paletteColor("cyan"), colors.surface, 0.55);
  const tyre = mixHex(colors.strong, colors.muted, 0.25), lamp = paletteColor("amber"), stripe = paletteColor("amber");
  const carColor = (highlight) => (highlight ? accent : neutralCar);
  const carIds = new Map([false, true].flatMap((highlight) => [...prototypes.keys()].map((share) => [`${highlight}-${share}`, scopedId("toll-car", [carColor(highlight), theme.mode, share])])));
  const shadowIds = new Map([...prototypes.keys()].map((share) => [share, scopedId("toll-car-shadow", [theme.mode, share])]));
  const accentInk = textOn(accent), stripeFills = prismFaceFills(stripe, theme);
  const stationIds = Object.fromEntries(["island", "booth", "arm"].map((part) => [part, scopedId(`toll-${part}`, [theme.mode, station.arm.top[1][0]])]));
  return <g>
    <defs>
      {[...prototypes].map(([share, { car }]) => <g key={`shadow-${share}`} id={shadowIds.get(share)}>
        <SolidShadow points={car.cast} kind="cast" />
        <SolidShadow points={car.contact} kind="contact" />
      </g>)}
      {[false, true].flatMap((highlight) => [...prototypes].map(([share, { car }]) => <g key={`${highlight}-${share}`} id={carIds.get(`${highlight}-${share}`)}>
        <Car car={car} color={carColor(highlight)} glass={highlight ? mixHex(colors.strong, accent, 0.25) : glass} lamp={lamp} tyre={tyre} paint={paint} />
      </g>))}
      <g id={stationIds.island}>
        <SolidShadow points={station.islandShadow} kind="contact" />
        <StyleSolid faces={station.island} color={concrete} treatment={paint} />
      </g>
      <g id={stationIds.booth}>
        <StyleSolid faces={station.booth} color={colors.surface} treatment={paint} />
        {station.windows.map((points, index) => <polygon key={index} points={points.join(" ")} fill={boothGlass} />)}
      </g>
      <g id={stationIds.arm}>
        <StyleSolid faces={station.post} color={concrete} treatment={paint} />
        <StyleSolid faces={station.arm} color={colors.surface} treatment={paint} />
        {station.stripes.map((part, index) => <g key={index}>
          <polygon points={part.top.join(" ")} fill={stripeFills.top} />
          <polygon points={part.front.join(" ")} fill={stripeFills.left} />
        </g>)}
      </g>
    </defs>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <StyleSolid faces={scene.road} color={asphalt} treatment={paint} />
    {scene.paint.map((points, index) => <polygon key={`paint-${index}`} points={points.join(" ")} fill={roadPaint} />)}
    {scene.cars.map((car, index) => <use key={`car-shadow-${index}`} href={`#${shadowIds.get(car.share)}`} x={car.origin[0]} y={car.origin[1]} />)}
    {scene.marks.map((mark, index) => {
      const { count, value, height } = marks[index];
      const ink = mark.highlight ? accentInk : colors.strong, top = roundCoordinate(mark.center[1] - height / 2);
      return <g key={`mark-${index}`}>
        <polygon points={mark.points.join(" ")} fill={mark.highlight ? accent : roadPaint} strokeLinejoin="round" />
        <TextLines textLines={count} x={roundCoordinate(mark.center[0])} y={top + MARK.padY} anchor="middle" textColor={mark.highlight ? accentInk : colors.muted} />
        <TextLines textLines={value} x={roundCoordinate(mark.center[0])} y={top + MARK.padY + count.height + MARK.lineGap} anchor="middle" textColor={ink} />
      </g>;
    })}
    {scene.islands.map(([x, y], index) => <use key={`island-${index}`} href={`#${stationIds.island}`} x={x} y={y} />)}
    {scene.islands.map(([x, y], index) => <use key={`booth-${index}`} href={`#${stationIds.booth}`} x={x} y={y} />)}
    {scene.arms.map(([x, y], index) => <use key={`arm-${index}`} href={`#${stationIds.arm}`} x={x} y={y} />)}
    <StyleSolid faces={scene.canopy} color={concrete} treatment={paint} />
    {scene.signs.map((placed, index) => {
      const sign = signs[index], fill = placed.highlight ? accent : colors.surface;
      const ink = placed.highlight ? accentInk : colors.strong, quiet = placed.highlight ? accentInk : colors.muted;
      const center = placed.x + sign.width / 2, headLeft = roundCoordinate(center - sign.headWidth / 2), headTop = placed.y + SIGN.padY;
      const rateLeft = roundCoordinate(center - sign.rateWidth / 2), rateTop = headTop + sign.headHeight + SIGN.lineGap;
      return <g key={`sign-${index}`}>
        <StyleSolid faces={placed.faces} color={fill} treatment={paint} />
        <StableIcon icon={placed.icon} x={headLeft} y={roundCoordinate(headTop + (sign.headHeight - SIGN.icon) / 2)} size={SIGN.icon} color={placed.highlight ? accentInk : accent} />
        <TextLines textLines={sign.name} x={headLeft + SIGN.icon + SIGN.iconGap} y={roundCoordinate(headTop + (sign.headHeight - sign.name.height) / 2)} textColor={ink} />
        <TextLines textLines={sign.rate} x={rateLeft} y={rateTop} textColor={ink} />
        <TextLines textLines={sign.per} x={roundCoordinate(rateLeft + sign.rate.width + SIGN.unitGap)} y={rateTop} textColor={quiet} />
      </g>;
    })}
    {scene.cars.map((car, index) => <use key={`car-${index}`} href={`#${carIds.get(`${car.highlight}-${car.share}`)}`} x={car.origin[0]} y={car.origin[1]} />)}
    {key.map((entry, index) => <g key={`key-${index}`}>
      {entry.swatch && <use href={`#${carIds.get(`${entry.swatch === "highlight"}-1`)}`} transform={`translate(${entry.swatchAt[0]} ${entry.swatchAt[1]}) scale(${KEY.swatch})`} />}
      <TextLines textLines={entry.lines} x={entry.textAt[0]} y={entry.textAt[1]} textColor={colors.muted} />
    </g>)}
  </g>;
}
