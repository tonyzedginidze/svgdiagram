import React from "react";
import {
  englishLabels,
  StyleSolid, Surface, TYPE_SCALE, TextLines, TitleBlock, evenCeil, mixHex, offsetBand, paletteColor, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The hose's outer half width, its wall thickness (the water channel is the rest), and the centerline sample spacing.
const HOSE = Object.freeze({ half: 18, wall: 4, step: 4 });
// How far along the hose a kink's squeeze reaches either side of its fold, and the spacing of its crease lines.
const PINCH = Object.freeze({ reach: 20, crease: 7 });
// The hose winds between troughs and crests this far from its ground line, kinks at least pitch apart; a kink folds
// tighter than a free bend by its tangent scale.
const WAVE = Object.freeze({ amplitude: 36, pitch: 104, kinkTension: 0.55 });
// The wall's minimum front width, its inset text padding, its receding depth on the page, how far it stands into the
// lawn, and the brick course height and length.
const WALL = Object.freeze({ minWidth: 128, pad: 12, depth: [16, -11], sink: 14, course: 13, brick: 30 });
// The tap, measured from its wall plate's center: plate, body run, spout drop, coupling and handle.
const TAP = Object.freeze({ plate: [10, 28], run: 30, body: 12, spout: 22, coupling: [18, 9], stem: 12, handle: [28, 5], above: 18 });
// The nozzle's coupling and tapering body lengths and half widths, and the angle it points (degrees up from level).
const NOZZLE = Object.freeze({ collar: 10, body: 28, collarHalf: 17, rootHalf: 12, tipHalf: 6, angle: 30, lead: 74, rise: 28 });
// The full-flow spray's radius and spread; the drawn spray keeps the spread and scales its area to the remaining share.
const SPRAY = Object.freeze({ radius: 168, spread: 58, samples: 18, drop: 2, rows: [0.42, 0.66, 0.9] });
const LABEL = Object.freeze({ maxWidth: 128, gap: 10, between: 14 });
const LAWN = Object.freeze({ top: 14, bottom: 14, radius: 10 });
const NOTE = Object.freeze({ top: 16, maxWidth: 520 });

const innerHalf = HOSE.half - HOSE.wall;
// The water must stay at least about 3px wide at the nozzle.
export const MINIMUM_REMAINING_SHARE = 0.1;

// The exact flow after each kink as a share of the full flow: the product of what each kink lets through.
export function remainingShares(kinks) {
  let numerator = 1;
  return kinks.map((kink, index) => {
    numerator *= 100 - kink.lossPercent;
    return { numerator, decimals: 2 * index, share: numerator / 100 ** (index + 1) };
  });
}

// A remaining share as a percentage, exact when one decimal holds it, otherwise rounded to one decimal and said so.
function percentText({ numerator, decimals }, localize) {
  if (!decimals) return localize.decimal(`${numerator}%`);
  const digits = String(numerator).padStart(decimals + 1, "0");
  const whole = digits.slice(0, -decimals), fraction = digits.slice(-decimals).replace(/0+$/, "");
  if (fraction.length <= 1) return localize.decimal(`${whole}${fraction ? `.${fraction}` : ""}%`);
  return localize("about {0}%", [localize.decimal((Math.round(numerator / 10 ** (decimals - 1)) / 10).toFixed(1))]);
}

const add = ([x, y], [dx, dy], scale = 1) => [x + dx * scale, y + dy * scale];
const unitAt = (degrees) => [Math.cos((degrees * Math.PI) / 180), -Math.sin((degrees * Math.PI) / 180)];

// A smooth centerline through anchors (cubic Hermite, Catmull-Rom tangents scaled per anchor), sampled about every
// HOSE.step pixels; returns the samples and each anchor's sample index.
function sampleCenterline(anchors, startTangent, endTangent) {
  const tangents = anchors.map((anchor, index) => {
    if (index === 0) return startTangent;
    if (index === anchors.length - 1) return endTangent;
    const [px, py] = anchors[index - 1].point, [nx, ny] = anchors[index + 1].point;
    return [((nx - px) / 2) * anchor.tension, ((ny - py) / 2) * anchor.tension];
  });
  const points = [anchors[0].point], indices = [0];
  for (let index = 0; index < anchors.length - 1; index++) {
    const [x0, y0] = anchors[index].point, [x1, y1] = anchors[index + 1].point;
    const [m0x, m0y] = tangents[index], [m1x, m1y] = tangents[index + 1];
    const count = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / HOSE.step));
    for (let step = 1; step <= count; step++) {
      const t = step / count, t2 = t * t, t3 = t2 * t;
      const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
      points.push([h00 * x0 + h10 * m0x + h01 * x1 + h11 * m1x, h00 * y0 + h10 * m0y + h01 * y1 + h11 * m1y]);
    }
    indices.push(points.length - 1);
  }
  return { points, indices };
}

const bump = (distance) => (distance >= PINCH.reach ? 0 : 0.5 * (1 + Math.cos((Math.PI * distance) / PINCH.reach)));

// Half widths along the hose: the outer wall pinches at each kink to its wall plus the water that gets through, and the
// water narrows into each kink from the flow arriving to the flow leaving.
function hoseWidths(lengths, kinkAt, shares) {
  return lengths.map((s) => {
    let outer = HOSE.half, channel = innerHalf, water = innerHalf;
    kinkAt.forEach((at, index) => {
      const after = shares[index] * innerHalf, before = index ? shares[index - 1] * innerHalf : innerHalf;
      const squeeze = bump(Math.abs(s - at));
      channel = Math.min(channel, innerHalf - (innerHalf - after) * squeeze);
      outer = Math.min(outer, HOSE.wall + innerHalf - (innerHalf - after) * squeeze);
      if (s >= at) water = Math.min(water, after);
      else if (at - s < PINCH.reach) water = Math.min(water, after + (before - after) * (1 - squeeze));
    });
    return { outer, channel, water };
  });
}

function tapParts(plate) {
  const [px, py] = plate, bodyTop = py - TAP.body / 2, spoutX = px + TAP.run;
  const spoutHalf = TAP.body / 2, spoutBottom = py + TAP.spout;
  const rect = (x, y, w, h) => ({ x: roundCoordinate(x), y: roundCoordinate(y), width: w, height: h });
  return {
    plate: rect(px - TAP.plate[0] / 2, py - TAP.plate[1] / 2, TAP.plate[0], TAP.plate[1]),
    body: [[px, bodyTop], [spoutX + spoutHalf, bodyTop], [spoutX + spoutHalf, spoutBottom], [spoutX - spoutHalf, spoutBottom], [spoutX - spoutHalf, py + TAP.body / 2], [px, py + TAP.body / 2]],
    shine: rect(px + 2, bodyTop + 2, TAP.run + spoutHalf - 4, 3),
    coupling: rect(spoutX - TAP.coupling[0] / 2, spoutBottom, TAP.coupling[0], TAP.coupling[1]),
    stem: rect(px + TAP.run / 2 - 2, bodyTop - TAP.stem, 4, TAP.stem),
    handle: rect(px + TAP.run / 2 - TAP.handle[0] / 2, bodyTop - TAP.stem - TAP.handle[1], TAP.handle[0], TAP.handle[1]),
    outlet: [spoutX, spoutBottom + TAP.coupling[1]],
    top: bodyTop - TAP.stem - TAP.handle[1],
  };
}

function nozzleParts(end, direction) {
  const normal = [-direction[1], direction[0]];
  const at = (along, across) => add(add(end, direction, along), normal, across);
  const collarEnd = NOZZLE.collar, tip = NOZZLE.collar + NOZZLE.body;
  return {
    collar: [at(-2, -NOZZLE.collarHalf + 3), at(collarEnd, -NOZZLE.collarHalf + 3), at(collarEnd, NOZZLE.collarHalf - 3), at(-2, NOZZLE.collarHalf - 3)],
    body: [at(collarEnd, -NOZZLE.rootHalf), at(tip, -NOZZLE.tipHalf), at(tip, NOZZLE.tipHalf), at(collarEnd, NOZZLE.rootHalf)],
    shine: [at(collarEnd + 2, -NOZZLE.rootHalf + 3), at(tip - 2, -NOZZLE.tipHalf + 2), at(tip - 2, -NOZZLE.tipHalf + 4), at(collarEnd + 2, -NOZZLE.rootHalf + 6)],
    tip: at(tip, 0),
  };
}

function sprayFan(apex, radius, angle) {
  const half = SPRAY.spread / 2;
  return [apex, ...Array.from({ length: SPRAY.samples + 1 }, (_, index) => add(apex, unitAt(angle - half + (SPRAY.spread * index) / SPRAY.samples), radius))];
}

function sprayDrops(apex, radius, angle) {
  return SPRAY.rows.flatMap((row, rowIndex) => {
    const count = 3 + rowIndex * 2, reach = radius * row;
    if (reach < 24) return [];
    return Array.from({ length: count }, (_, index) => add(apex, unitAt(angle - SPRAY.spread / 2 + (SPRAY.spread * (index + 0.5)) / count), reach));
  });
}

const rounded = (points) => points.map(([x, y]) => [roundCoordinate(x), roundCoordinate(y)]);

export function layoutGardenHoseKinks({ sourceLabel, remainingLabel, kinks }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const shares = remainingShares(kinks), finalShare = shares.at(-1);
  const block = (title, description) => wrapTitleBlock({ title, description }, { maxWidth: LABEL.maxWidth, wordCap: Infinity, measureText, style: { title: style.title } });
  const kinkLabels = kinks.map((kink, index) => block(kink.label, localize("Loses {0}% · {1} flows on", [kink.lossPercent, percentText(shares[index], localize)])));
  const source = block(sourceLabel, localize("100% of the flow"));
  const remaining = block(remainingLabel, localize("{0} of the full flow, dashed", [percentText(finalShare, localize)]));

  // Kinks alternate trough and crest on a ground line at y 0; troughs carry their labels below, crests above.
  const pitch = Math.max(WAVE.pitch, (Math.max(...kinkLabels.map((label) => label.width)) + LABEL.between) / 2);
  const kinkPoints = kinks.map((_, index) => [index * pitch, index % 2 ? -WAVE.amplitude : WAVE.amplitude]);
  const crestLabelTop = Math.min(...kinkLabels.map((label, index) => (index % 2 ? -WAVE.amplitude - HOSE.half - LABEL.gap - label.height : Infinity)));
  const lawnTop = crestLabelTop - LAWN.top;

  const spout = [-0.62 * pitch, lawnTop - 4];
  const plate = [spout[0] - TAP.run, spout[1] - TAP.coupling[1] - TAP.spout];
  const tap = tapParts(plate);
  const wallRight = plate[0] + TAP.plate[0] / 2 + 6;
  const wallWidth = Math.max(WALL.minWidth, source.width + 2 * WALL.pad);
  const wallBottom = lawnTop + WALL.sink;
  const wallTop = tap.top - TAP.above - source.height - WALL.pad;
  const wallLeft = wallRight - wallWidth;
  const front = [[wallLeft, wallTop], [wallRight, wallTop], [wallRight, wallBottom], [wallLeft, wallBottom]];
  const back = (point) => add(point, WALL.depth);
  const wall = {
    left: rounded(front),
    top: rounded([[wallLeft, wallTop], back([wallLeft, wallTop]), back([wallRight, wallTop]), [wallRight, wallTop]]),
    right: rounded([[wallRight, wallTop], back([wallRight, wallTop]), back([wallRight, wallBottom]), [wallRight, wallBottom]]),
  };

  const last = kinkPoints.at(-1), lastIsCrest = (kinks.length - 1) % 2 === 1;
  const turn = lastIsCrest ? [last[0] + 0.55 * pitch, 0.8 * WAVE.amplitude] : null;
  const before = turn ?? last;
  const direction = unitAt(NOZZLE.angle);
  const end = [before[0] + NOZZLE.lead, before[1] - NOZZLE.rise];
  const anchors = [
    { point: tap.outlet },
    { point: [tap.outlet[0] + 6, tap.outlet[1] + 0.45 * (kinkPoints[0][1] - tap.outlet[1])], tension: 1 },
    ...kinkPoints.map((point) => ({ point, tension: WAVE.kinkTension, kink: true })),
    ...(turn ? [{ point: turn, tension: 1 }] : []),
    { point: end },
  ];
  const { points, indices } = sampleCenterline(anchors, [0, 90], [direction[0] * 90, direction[1] * 90]);
  const lengths = points.reduce((list, point, index) => [...list, index ? list[index - 1] + Math.hypot(point[0] - points[index - 1][0], point[1] - points[index - 1][1]) : 0], []);
  const kinkIndices = anchors.flatMap((anchor, index) => (anchor.kink ? [indices[index]] : []));
  const widths = hoseWidths(lengths, kinkIndices.map((index) => lengths[index]), shares.map((entry) => entry.share));
  const centerline = rounded(points);
  const hose = {
    outer: offsetBand(centerline, widths.map((width) => width.outer)),
    channel: offsetBand(centerline, widths.map((width) => width.channel)),
    water: offsetBand(centerline, widths.map((width) => width.water)),
    shine: offsetBand(centerline, widths.map((width) => width.channel + HOSE.wall / 2)).left,
    gleam: offsetBand(centerline, widths.map((width) => width.water * 0.45)).left,
  };
  const creases = kinkIndices.flatMap((index) => [-1, 1].map((side) => {
    const at = Math.min(centerline.length - 1, Math.max(0, index + side * Math.round(PINCH.crease / HOSE.step)));
    return [hose.outer.left[at], hose.outer.right[at]];
  }));

  const nozzle = nozzleParts(end, direction);
  const apex = nozzle.tip;
  const sprayRadius = SPRAY.radius * Math.sqrt(finalShare.share);
  const spray = {
    full: rounded(sprayFan(apex, SPRAY.radius, NOZZLE.angle)),
    water: rounded(sprayFan(apex, sprayRadius, NOZZLE.angle)),
    jets: [-0.3, 0, 0.3].map((share) => rounded([apex, ...[-1, 1].map((side) => add(apex, unitAt(NOZZLE.angle + share * SPRAY.spread + side * 2.5), sprayRadius * 0.96))])),
    drops: rounded(sprayDrops(apex, sprayRadius, NOZZLE.angle)),
  };

  const labelBoxes = kinkPoints.map(([x, y], index) => {
    const label = kinkLabels[index];
    const top = index % 2 ? y - HOSE.half - LABEL.gap - label.height : y + HOSE.half + LABEL.gap;
    return { label, x, top, left: x - label.width / 2, right: x + label.width / 2, bottom: top + label.height };
  });
  const remainingLeft = Math.max(apex[0] + 6, ...labelBoxes.map((box) => box.right + LABEL.between));
  const remainingBox = { label: remaining, x: remainingLeft, top: apex[1] + HOSE.half + LABEL.gap, right: remainingLeft + remaining.width };
  remainingBox.bottom = remainingBox.top + remaining.height;

  const note = wrapLines(localize("Hose openings and water share one width scale; spray area is to scale. Kink spacing shows order only."), { style: TYPE_SCALE.small, maxWidth: NOTE.maxWidth, measureText });
  const allPoints = [...Object.values(wall).flat(), [tap.handle.x, tap.handle.y], [tap.body[1][0], tap.body[1][1]], ...hose.outer.points, ...spray.full, ...nozzle.collar, ...nozzle.body];
  const minX = Math.min(...allPoints.map(([x]) => x), ...labelBoxes.map((box) => box.left));
  const maxX = Math.max(...allPoints.map(([x]) => x), ...labelBoxes.map((box) => box.right), remainingBox.right);
  const minY = Math.min(...allPoints.map(([, y]) => y));
  const contentBottom = Math.max(...hose.outer.points.map(([, y]) => y), ...labelBoxes.map((box) => box.bottom), remainingBox.bottom);
  const noteY = contentBottom + NOTE.top;
  const shiftX = padding + LAWN.radius - minX, shiftY = padding - minY;
  const move = ([x, y]) => [roundCoordinate(x + shiftX), roundCoordinate(y + shiftY)];
  const moveAll = (list) => list.map(move);
  const moveRect = (rect) => ({ ...rect, x: roundCoordinate(rect.x + shiftX), y: roundCoordinate(rect.y + shiftY) });
  const width = evenCeil(Math.max(maxX + shiftX, padding + LAWN.radius + note.width) + padding + LAWN.radius);
  const height = evenCeil(noteY + note.height + LAWN.bottom + shiftY + padding);

  const courses = [];
  for (let y = wallBottom - WALL.course, row = 0; y > wallTop + 2; y -= WALL.course, row++) {
    courses.push([[wallLeft, y], [wallRight, y]]);
    for (let x = wallLeft + (row % 2 ? WALL.brick / 2 : WALL.brick); x < wallRight - 4; x += WALL.brick) courses.push([[x, y], [x, Math.min(wallBottom, y + WALL.course)]]);
  }

  return {
    width, height,
    lawn: { x: padding / 2, y: roundCoordinate(lawnTop + shiftY), width: width - padding, height: roundCoordinate(height - padding / 2 - (lawnTop + shiftY)) },
    wall: Object.fromEntries(Object.entries(wall).map(([key, face]) => [key, moveAll(face)])),
    courses: courses.map(moveAll),
    source: { label: source, x: roundCoordinate(wallLeft + WALL.pad + shiftX), y: roundCoordinate(wallTop + WALL.pad + shiftY) },
    tap: { ...Object.fromEntries(["plate", "shine", "coupling", "stem", "handle"].map((key) => [key, moveRect(tap[key])])), body: moveAll(tap.body) },
    hose: { outer: moveAll(hose.outer.points), channel: moveAll(hose.channel.points), water: moveAll(hose.water.points), shine: moveAll(hose.shine), gleam: moveAll(hose.gleam) },
    creases: creases.map(moveAll),
    nozzle: { collar: moveAll(nozzle.collar), body: moveAll(nozzle.body), shine: moveAll(nozzle.shine) },
    spray: { full: moveAll(spray.full), water: moveAll(spray.water), jets: spray.jets.map(moveAll), drops: moveAll(spray.drops) },
    labels: labelBoxes.map((box) => ({ label: box.label, x: roundCoordinate(box.x + shiftX), y: roundCoordinate(box.top + shiftY) })),
    remaining: { label: remaining, x: roundCoordinate(remainingBox.x + shiftX), y: roundCoordinate(remainingBox.top + shiftY) },
    note: { textLines: note, x: padding + LAWN.radius, y: roundCoordinate(noteY + shiftY) },
  };
}

const pointsText = (points) => points.map((point) => point.join(",")).join(" ");

export function GardenHoseKinksBody({ layout, options }) {
  const { colors } = useTheme();
  const emerald = paletteColor("emerald"), cyan = paletteColor("cyan"), amber = paletteColor("amber");
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const hoseWall = mixHex(emerald, colors.contrast, 0.3);
  const hoseInside = mixHex(emerald, colors.surface, 0.4);
  const hoseShine = mixHex(emerald, colors.surface, 0.6);
  const water = mixHex(cyan, colors.contrast, 0.08);
  const waterLight = mixHex(cyan, colors.surface, 0.55);
  const lawn = mixHex(emerald, colors.surface, 0.9);
  const brass = mixHex(amber, colors.contrast, 0.18), brassLight = mixHex(amber, colors.surface, 0.5), brassDark = mixHex(amber, colors.contrast, 0.45);
  const stone = mixHex(colors.surface, colors.muted, 0.28);
  const { tap, hose, nozzle, spray } = layout;
  const rect = (part, fill, radius = 2) => <rect x={part.x} y={part.y} width={part.width} height={part.height} rx={radius} fill={fill} />;

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <rect x={layout.lawn.x} y={layout.lawn.y} width={layout.lawn.width} height={layout.lawn.height} rx={LAWN.radius} fill={lawn} />

    <StyleSolid faces={layout.wall} color={stone} treatment={paint} />
    {layout.courses.map((line, index) => <polyline key={index} points={pointsText(line)} fill="none" stroke={mixHex(stone, colors.strong, 0.1)} strokeWidth={1} />)}
    <TitleBlock titleBlock={layout.source.label} x={layout.source.x} y={layout.source.y} />

    {rect(tap.plate, brassDark, 3)}
    {rect(tap.stem, brassDark, 1)}
    {rect(tap.handle, brass, 2.5)}
    <polygon points={pointsText(tap.body)} fill={brass} strokeLinejoin="round" />
    {rect(tap.shine, brassLight, 1.5)}

    <polygon points={pointsText(hose.outer)} fill={hoseWall} />
    <polygon points={pointsText(hose.channel)} fill={hoseInside} />
    <polygon points={pointsText(hose.water)} fill={water} />
    <polyline points={pointsText(hose.gleam)} fill="none" stroke={waterLight} strokeWidth={1.5} strokeLinecap="round" />
    <polyline points={pointsText(hose.shine)} fill="none" stroke={hoseShine} strokeWidth={1.5} strokeLinecap="round" />
    {layout.creases.map((line, index) => <polyline key={index} points={pointsText(line)} fill="none" stroke={hoseWall} strokeWidth={1.5} strokeLinecap="round" />)}
    {rect(tap.coupling, brassDark, 2)}

    <polygon points={pointsText(spray.full)} fill="none" stroke={water} strokeWidth={1.25} strokeDasharray="5 4" strokeLinejoin="round" />
    <polygon points={pointsText(spray.water)} fill={waterLight} fillOpacity={0.55} />
    {spray.jets.map((jet, index) => <polygon key={index} points={pointsText(jet)} fill={water} fillOpacity={0.55} />)}
    {spray.drops.map(([x, y], index) => <circle key={index} cx={x} cy={y} r={SPRAY.drop} fill={water} />)}
    <polygon points={pointsText(nozzle.collar)} fill={brassDark} />
    <polygon points={pointsText(nozzle.body)} fill={brass} />
    <polygon points={pointsText(nozzle.shine)} fill={brassLight} />

    {layout.labels.map((entry, index) => <TitleBlock key={index} titleBlock={entry.label} x={entry.x} y={entry.y} anchor="middle" />)}
    <TitleBlock titleBlock={layout.remaining.label} x={layout.remaining.x} y={layout.remaining.y} />
    <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} textColor={colors.muted} />
  </g>;
}
