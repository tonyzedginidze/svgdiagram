import React from "react";
import {
  englishLabels,
  Badge, BADGE_SIZES, Connector, SOLID_FACE_RADIUS, SolidShadow, StyleShape, StyleSolid, TYPE_SCALE, TextLines, boxFaces, castShadow, contactShadow, evenCeil,
  isometricPaintOrder, measureBadgeLabel, mixHex, prismFaceFills, rampColors, roundCoordinate, shadowFootprint, spreadLabels, styleGeometry, styleText, textOn,
  unionParts, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// Page px one grid unit moves along a row (u, right and a little down), toward the viewer (v, left and down) and up (z).
const VIEW = Object.freeze({ u: [0.9, 0.28], v: [-0.48, 0.42], z: 0.86 });
// A bay is width wide along the row and depth deep; painted lines are line thick; an open bay's dashed outline is inset
// from the bay's sides and back, and front from its open end.
const BAY = Object.freeze({ width: 50, depth: 96, line: 2.5, inset: 7, front: 12, dash: "5 4" });
// The drive aisle in front of each row, and the lot slab's margin past the outer bays and its thickness.
const AISLE = 46;
const LOT = Object.freeze({ margin: 16, thickness: 10 });
// A car is width wide and length long, parked nose gap from the bay's back line. Its body and cabin are side profiles
// [along the car from the nose, height] extruded across its width; the cabin is inset from both sides. Wheels stand at
// the listed points along the car, radius tall, tread wide and inset from each side; the hub covers hub of the radius.
const CAR = Object.freeze({
  width: 38, length: 80, nose: 6, height: 32,
  body: [[0, 9], [0, 16], [6, 21], [75, 21], [80, 17], [80, 9]],
  cabin: { inset: 4, profile: [[22, 21], [31, 32], [57, 32], [68, 21]], roof: 1, glass: [0, 2] },
  sideGlass: [[[26, 23], [31, 30], [43, 30], [43, 23]], [[46, 23], [46, 30], [55.5, 30], [62.5, 23]]],
  glassInset: { across: 3, along: 0.14 },
  wheel: { radius: 7.5, tread: 6, inset: 1, at: [17, 63], hub: 0.5, segments: 12 },
});
// Contact shadows spread this many grid units around each car.
const SHADOW = Object.freeze({ contact: 1.5 });
// Row lists sit gap px right of the lot, blockGap apart; labels wrap at text px, a badge and textGap before each label,
// the duration column columnGap after it, entries entryGap apart and headingGap under the row name; leaders end in a dot.
const LIST = Object.freeze({ gap: 44, blockGap: 18, text: 220, badge: "xs", textGap: 8, columnGap: 14, entryGap: 5, headingGap: 6, leaderGap: 8, dot: 3 });
// The key sits gap px under the lot: its heading, then small cars at scale, swatchGap before each range and itemGap
// between entries.
const KEY = Object.freeze({ gap: 14, headingGap: 8, scale: 0.42, swatchGap: 6, itemGap: 18, bands: 3, open: "Open bay" });

const DASH = "–";

const viewer = (() => {
  const a = [VIEW.u[0], VIEW.v[0], 0], b = [VIEW.u[1], VIEW.v[1], -VIEW.z];
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
})();

const projection = ([x, y]) => ([u, v, z]) => [roundCoordinate(x + u * VIEW.u[0] + v * VIEW.v[0]), roundCoordinate(y + u * VIEW.u[1] + v * VIEW.v[1] - z * VIEW.z)];

const signedArea = (ring) => ring.reduce((sum, [a, b], index) => {
  const [nextA, nextB] = ring[(index + 1) % ring.length];
  return sum + a * nextB - nextA * b;
}, 0);

// A side profile ([along, height] from the nose) extruded across the car from u0 to u1, its nose at v0: the faces the
// viewer sees, each "top" when it faces more up than toward the viewer and "front" otherwise, and the side cap at u1.
function extrudeProfile(project, profile, [u0, u1], v0, scale) {
  const ring = profile.map(([s, z]) => [s * scale, z * scale]);
  const sign = Math.sign(signedArea(ring));
  const faces = ring.flatMap(([s, z], index) => {
    const [nextS, nextZ] = ring[(index + 1) % ring.length];
    const normalV = sign * (nextZ - z), normalZ = -sign * (nextS - s);
    if (normalV * viewer[1] + normalZ * viewer[2] <= 1e-9) return [];
    const corner = (u, at, height) => project([u, v0 + at, height]);
    return [{ edge: index, kind: normalZ >= normalV ? "top" : "front", points: [corner(u0, s, z), corner(u1, s, z), corner(u1, nextS, nextZ), corner(u0, nextS, nextZ)], corners: [[s, z], [nextS, nextZ]] }];
  });
  return { faces, cap: ring.map(([s, z]) => project([u1, v0 + s, z])) };
}

function wheelOutline(project, [u0, u1], v0, center, scale) {
  const { radius, segments } = CAR.wheel;
  const circle = (r, u) => Array.from({ length: segments }, (_, index) => {
    const angle = (index * 2 * Math.PI) / segments;
    return project([u, v0 + (center + r * Math.cos(angle)) * scale, (radius + r * Math.sin(angle)) * scale]);
  });
  const near = circle(radius, u1), far = circle(radius, u0);
  const tread = near.map((point, index) => [point, near[(index + 1) % segments], far[(index + 1) % segments], far[index]]);
  return { tread: unionParts([near, far, ...tread])[0][0], cap: near, hub: circle(radius * CAR.wheel.hub, u1) };
}

// A pane inset on a sloped cabin face between its two profile corners, across the cabin's width.
function slopedPane(project, [[s0, z0], [s1, z1]], [u0, u1], v0) {
  const { across, along } = CAR.glassInset;
  const at = (t) => [s0 + (s1 - s0) * t, z0 + (z1 - z0) * t];
  const [a, b] = [at(along), at(1 - along)];
  return [[u0 + across, a], [u1 - across, a], [u1 - across, b], [u0 + across, b]].map(([u, [s, z]]) => project([u, v0 + s, z]));
}

// One car with its nose at [u, v] on the floor, scale times full size.
function buildCar(project, [u, v], scale) {
  const width = CAR.width * scale, { inset, tread } = CAR.wheel;
  const wheels = CAR.wheel.at.flatMap((center) => [
    wheelOutline(project, [u + inset * scale, u + (inset + tread) * scale], v, center, scale),
    wheelOutline(project, [u + width - (inset + tread) * scale, u + width - inset * scale], v, center, scale),
  ]);
  const body = extrudeProfile(project, CAR.body, [u, u + width], v, scale);
  const cabinSpan = [u + CAR.cabin.inset * scale, u + width - CAR.cabin.inset * scale];
  const cabin = extrudeProfile(project, CAR.cabin.profile, cabinSpan, v, scale);
  const panes = [
    ...cabin.faces.filter((face) => CAR.cabin.glass.includes(face.edge)).map((face) => slopedPane(project, face.corners, cabinSpan, v)),
    ...CAR.sideGlass.map((pane) => pane.map(([s, z]) => project([cabinSpan[1], v + s * scale, z * scale]))),
  ];
  const roof = cabin.faces.find((face) => face.edge === CAR.cabin.roof).points;
  const roofCenter = [0, 1].map((axis) => roof.reduce((sum, point) => sum + point[axis], 0) / roof.length);
  return { wheels, body, cabin, panes, roof, roofCenter };
}

const carPoints = (car) => [
  ...car.wheels.flatMap((wheel) => wheel.tread), ...car.body.cap, ...car.cabin.cap, ...[car.body, car.cabin].flatMap((part) => part.faces.flatMap((face) => face.points)),
];

const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

const floorRect = (project, [u0, u1], [v0, v1]) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => project([u, v, 0]));

// Duration bands: up to KEY.bands equal whole-unit ranges from the shortest supplied duration to the longest.
function durationBands(durations) {
  const low = Math.min(...durations), high = Math.max(...durations), span = high - low + 1;
  const width = Math.ceil(span / Math.min(KEY.bands, span)), count = Math.ceil(span / width);
  return Array.from({ length: count }, (_, index) => {
    const from = low + index * width, to = Math.min(high, from + width - 1);
    return { from, to, label: from === to ? String(from) : `${from}${DASH}${to}` };
  });
}

function buildLot({ groups, entries }, bandOf) {
  const project = projection([0, 0]);
  const pitch = BAY.depth + AISLE, maxCapacity = Math.max(...groups.map((group) => group.capacity));
  let number = 0;
  const rows = groups.map((group, rowIndex) => {
    const back = rowIndex * pitch, parked = entries.filter((entry) => entry.group === group.name);
    const cars = parked.map((entry) => {
      number += 1;
      const bay = parked.indexOf(entry), u = bay * BAY.width + (BAY.width - CAR.width) / 2, v = back + CAR.nose;
      return { number, entry, band: bandOf(entry.duration), box: { at: [u, v, 0], size: [CAR.width, CAR.length, CAR.height] }, car: buildCar(project, [u, v], 1) };
    });
    const span = group.capacity * BAY.width, half = BAY.line / 2;
    const lines = [
      floorRect(project, [-half, span + half], [back - half, back + half]),
      ...Array.from({ length: group.capacity + 1 }, (_, bay) => floorRect(project, [bay * BAY.width - half, bay * BAY.width + half], [back, back + BAY.depth])),
    ];
    const open = Array.from({ length: group.capacity - parked.length }, (_, offset) => {
      const left = (parked.length + offset) * BAY.width;
      return floorRect(project, [left + BAY.inset, left + BAY.width - BAY.inset], [back + BAY.inset, back + BAY.depth - BAY.front]);
    });
    return { group, cars, lines, open, anchor: project([span, back + BAY.depth / 2, 0]) };
  });
  const cars = rows.flatMap((row) => row.cars);
  const footprint = ({ box }) => [[box.at[0], box.at[1]], [box.at[0] + box.size[0], box.at[1]], [box.at[0] + box.size[0], box.at[1] + box.size[1]], [box.at[0], box.at[1] + box.size[1]]];
  const shadowBack = Math.min(...cars.flatMap((car) => shadowFootprint(project, footprint(car), CAR.height).map(([, v]) => v)));
  const back = Math.min(-LOT.margin, shadowBack - LOT.margin);
  const slab = boxFaces(project, [-LOT.margin, back, -LOT.thickness], [maxCapacity * BAY.width + LOT.margin * 2, groups.length * pitch - back, LOT.thickness]);
  const cast = unionParts(cars.map((car) => castShadow(project, footprint(car), 0, CAR.height))).map((rings) => rings[0]);
  const contact = cars.map((car) => contactShadow(project, footprint(car), 0, SHADOW.contact));
  const order = isometricPaintOrder(cars.map((car) => ({ ...car.box, car })));
  return {
    slab, cast, contact, rows, cars: order.map((box) => box.car),
    extent: extentOf([slab.top, slab.left, slab.right, ...cars.map((car) => carPoints(car.car))].flat()),
  };
}

const shift = ([dx, dy]) => (points) => points.map(([x, y]) => [x + dx, y + dy]);

function measureRow(row, style, measureText) {
  const heading = wrapLines(row.group.name, { style: style.title, maxWidth: LIST.text + BADGE_SIZES[LIST.badge].badgeSize + LIST.textGap, wordCap: Infinity, measureText });
  const lines = row.cars.map((car) => {
    const label = wrapLines(car.entry.label, { style: TYPE_SCALE.body, maxWidth: LIST.text, wordCap: Infinity, measureText });
    const duration = wrapLines(String(car.entry.duration), { style: TYPE_SCALE.smallStrong, maxWidth: LIST.text, wordCap: Infinity, measureText });
    return { car, label, duration, number: measureBadgeLabel(String(car.number), { size: LIST.badge, measureText }), height: Math.max(BADGE_SIZES[LIST.badge].badgeSize, label.height) };
  });
  const textWidth = Math.max(...lines.map((line) => line.label.width));
  const height = heading.height + LIST.headingGap + lines.reduce((sum, line) => sum + line.height, 0) + LIST.entryGap * (lines.length - 1);
  return { heading, lines, textWidth, height };
}

export function layoutParkingLot(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const bands = durationBands(parameters.entries.map((entry) => entry.duration));
  const bandOf = (duration) => bands.findIndex((band) => duration >= band.from && duration <= band.to);
  const lot = buildLot(parameters, bandOf);
  const badgeSize = BADGE_SIZES[LIST.badge].badgeSize;
  const numberWidth = Math.max(...parameters.entries.map((entry) => wrapLines(String(entry.duration), { style: TYPE_SCALE.smallStrong, maxWidth: LIST.text, wordCap: Infinity, measureText }).width));
  const blocks = lot.rows.map((row) => measureRow(row, style, measureText));
  const textWidth = Math.max(...blocks.map((block) => block.textWidth));
  const roofLabels = Object.fromEntries(lot.cars.map((car) => [car.number, wrapLines(String(car.number), { style: TYPE_SCALE.smallStrong, maxWidth: LIST.text, wordCap: Infinity, measureText })]));

  const offset = [Math.round(padding - lot.extent.minX), Math.round(padding - lot.extent.minY)];
  const move = shift(offset);
  const lotRight = lot.extent.maxX + offset[0], lotBottom = lot.extent.maxY + offset[1];
  const listX = roundCoordinate(lotRight + LIST.gap);
  const anchors = lot.rows.map((row) => move([row.anchor])[0]);
  const tops = spreadLabels(blocks.map((block, index) => ({ center: anchors[index][1] + block.heading.height / 2 - block.height / 2, height: block.height })), { top: padding, gap: LIST.blockGap });
  const lists = blocks.map((block, index) => {
    let y = tops[index] + block.heading.height + LIST.headingGap;
    const entries = block.lines.map((line) => {
      const center = y + line.height / 2;
      y += line.height + LIST.entryGap;
      return {
        ...line, badgeY: roundCoordinate(center - badgeSize / 2), labelY: roundCoordinate(center - line.label.height / 2), durationY: roundCoordinate(center - line.duration.height / 2),
      };
    });
    return {
      ...block, top: roundCoordinate(tops[index]), entries,
      leader: { from: anchors[index], to: [listX - LIST.leaderGap, roundCoordinate(tops[index] + block.heading.height / 2)] },
    };
  });
  const textX = listX + badgeSize + LIST.textGap, durationRight = textX + textWidth + LIST.columnGap + numberWidth;

  const keyTop = lotBottom + KEY.gap;
  const heading = wrapEyebrow(parameters.durationLabel, { maxWidth: 400, measureText });
  const swatchTop = keyTop + heading.height + KEY.headingGap;
  const mini = buildCar(projection([0, 0]), [0, 0], KEY.scale), miniExtent = extentOf(carPoints(mini));
  const miniWidth = miniExtent.maxX - miniExtent.minX, miniHeight = miniExtent.maxY - miniExtent.minY;
  let keyX = padding;
  const keyEntries = [...bands.map((band) => band.label), localize(KEY.open)].map((label, index) => {
    const text = wrapLines(label, { style: TYPE_SCALE.small, maxWidth: 200, measureText });
    const open = index === bands.length;
    const swatch = open
      ? floorRect(projection([keyX - miniExtent.minX, swatchTop - miniExtent.minY]), [0, CAR.width * KEY.scale], [0, CAR.length * KEY.scale])
      : buildCar(projection([keyX - miniExtent.minX, swatchTop - miniExtent.minY]), [0, 0], KEY.scale);
    const entry = { band: open ? null : index, swatch, text, x: roundCoordinate(keyX + miniWidth + KEY.swatchGap), y: roundCoordinate(swatchTop + (miniHeight - text.height) / 2) };
    keyX += miniWidth + KEY.swatchGap + text.width + KEY.itemGap;
    return entry;
  });
  const bottom = Math.max(swatchTop + miniHeight, ...lists.map((list) => list.top + list.height));
  return {
    width: evenCeil(Math.max(durationRight, keyX - KEY.itemGap, padding + heading.width) + padding), height: evenCeil(bottom + padding),
    offset, lot, roofLabels, lists, textX, listX, durationRight, bandCount: bands.length,
    key: { heading, x: padding, y: roundCoordinate(keyTop), entries: keyEntries },
  };
}

const pointsAttribute = (points) => points.map((point) => point.join(",")).join(" ");

function Car({ car, color, paint, number }) {
  const theme = useTheme(), { colors } = theme;
  const fills = prismFaceFills(color, theme);
  const glass = mixHex(color, colors.contrast, 0.6), tire = mixHex(colors.strong, colors.surface, 0.12), hub = mixHex(colors.rule, colors.surface, 0.3);
  const part = (solid) => <>
    {solid.faces.map((face) => <StyleShape key={face.edge} points={face.points} color={face.kind === "top" ? fills.top : fills.left} treatment={paint} radius={SOLID_FACE_RADIUS} light={face.kind === "top" ? undefined : "upright"} />)}
    <StyleShape points={solid.cap} color={fills.right} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />
  </>;
  return <g>
    {car.wheels.map((wheel, index) => <g key={index}>
      <polygon points={pointsAttribute(wheel.tread)} fill={tire} />
      <polygon points={pointsAttribute(wheel.hub)} fill={hub} />
    </g>)}
    {part(car.body)}
    {part(car.cabin)}
    {car.panes.map((pane, index) => <polygon key={index} points={pointsAttribute(pane)} fill={glass} strokeLinejoin="round" />)}
    {number && <TextLines textLines={number} x={roundCoordinate(car.roofCenter[0])} y={roundCoordinate(car.roofCenter[1] - number.height / 2)} anchor="middle" textColor={textOn(fills.top)} />}
  </g>;
}

export function ParkingLotBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const tones = layout.bandCount > 1 ? rampColors(accent, layout.bandCount, { faintest: 0.62, theme }) : [accent];
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const asphalt = mixHex(colors.rule, colors.muted, 0.3);
  const { lot, lists, key } = layout;
  return <g>
    <g transform={`translate(${layout.offset[0]} ${layout.offset[1]})`}>
      <StyleSolid faces={lot.slab} color={asphalt} treatment={paint} />
      {lot.rows.flatMap((row, rowIndex) => row.lines.map((points, index) => <polygon key={`${rowIndex}-${index}`} points={pointsAttribute(points)} fill={colors.surface} />))}
      {lot.rows.flatMap((row, rowIndex) => row.open.map((points, index) => <polygon key={`${rowIndex}-${index}`} points={pointsAttribute(points)} fill="none" stroke={colors.surface} strokeWidth={1.5} strokeDasharray={BAY.dash} strokeLinejoin="round" />))}
      {lot.cast.map((points, index) => <SolidShadow key={`cast-${index}`} points={points} kind="cast" />)}
      {lot.contact.map((points, index) => <SolidShadow key={`contact-${index}`} points={points} kind="contact" />)}
      {lot.cars.map((parked) => <Car key={parked.number} car={parked.car} color={tones[parked.band]} paint={paint} number={layout.roofLabels[parked.number]} />)}
    </g>
    {lists.map((list, index) => <g key={index}>
      <Connector x1={list.leader.from[0]} y1={list.leader.from[1]} x2={list.leader.to[0]} y2={list.leader.to[1]} color={colors.muted} lineWidth={1} />
      <circle cx={list.leader.from[0]} cy={list.leader.from[1]} r={LIST.dot} fill={colors.strong} />
      <TextLines textLines={list.heading} x={layout.listX} y={list.top} textColor={colors.strong} />
      {list.entries.map((entry) => <g key={entry.car.number}>
        <Badge label={entry.number} size={LIST.badge} x={layout.listX} y={entry.badgeY} color={tones[entry.car.band]} variant="solid" />
        <TextLines textLines={entry.label} x={layout.textX} y={entry.labelY} textColor={colors.body} />
        <TextLines textLines={entry.duration} x={layout.durationRight} y={entry.durationY} anchor="end" textColor={colors.muted} />
      </g>)}
    </g>)}
    <TextLines textLines={key.heading} x={key.x} y={key.y} textColor={colors.muted} />
    {key.entries.map((entry, index) => <g key={index}>
      {entry.band === null
        ? <polygon points={pointsAttribute(entry.swatch)} fill="none" stroke={colors.muted} strokeWidth={1.5} strokeDasharray={BAY.dash} strokeLinejoin="round" />
        : <Car car={entry.swatch} color={tones[entry.band]} paint={paint} />}
      <TextLines textLines={entry.text} x={entry.x} y={entry.y} textColor={colors.body} />
    </g>)}
  </g>;
}
