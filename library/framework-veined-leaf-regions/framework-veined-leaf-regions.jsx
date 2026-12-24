import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, Marker, Surface, TYPE_SCALE, TextLines, accentShade, anyBoxesOverlap, evenCeil, interiorLabelPoint, markerExtent, mixHex, roundCoordinate,
  scopedId, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The blade in px: its midrib is a cubic from the base (P0) to the upturned apex (P3); each margin stands off the midrib
// by width * sin(pi * u^skew)^power, the power rising from basePower to tipPower so the blade swells near the base and
// tapers to one acuminate apex. samples sets how finely margins, the midrib and veins are traced.
const LEAF = Object.freeze({
  midrib: [[-190, 56], [-64, 12], [78, -12], [208, -74]],
  upper: Object.freeze({ width: 118, skew: 0.74, basePower: 0.78, tipPower: 1.24 }),
  lower: Object.freeze({ width: 112, skew: 0.78, basePower: 0.8, tipPower: 1.24 }),
  samples: 40,
  veinSamples: 24,
});

// The secondary veins that split the blade into lobes, per part count: each leaves the midrib at from and arches out to
// meet its margin at to (fractions along the midrib), on the upper (+1) or lower (-1) side. The midrib channel runs
// from midribStart to midribEnd; past midribEnd the apex lobe is whole.
const VEINS = Object.freeze({
  5: Object.freeze({
    upper: [Object.freeze({ from: 0.34, to: 0.5 }), Object.freeze({ from: 0.65, to: 0.77 })],
    lower: [Object.freeze({ from: 0.39, to: 0.55 }), Object.freeze({ from: 0.65, to: 0.78 })],
    midribEnd: 0.65,
  }),
  4: Object.freeze({
    upper: [Object.freeze({ from: 0.44, to: 0.59 })],
    lower: [Object.freeze({ from: 0.46, to: 0.61 })],
    midribEnd: 1,
  }),
});

// The pale negative-space channels: the midrib tapers from base to tip half-width, starting midribStart along the
// midrib so the stem meets solid blade; veins taper from base to rim and run overshoot px past the margin so each cuts
// a clean notch in the silhouette.
const CHANNEL = Object.freeze({ midribStart: 0.04, midribLead: 0.06, midribBase: 5.2, midribTip: 1.6, veinBase: 4.2, veinRim: 2.6, overshoot: 4 });

// The petiole: it leaves the blade along the midrib's base tangent from entry along the midrib, runs length px back,
// bending bend px upward so its far end lies level, and tapers from entryRadius through waistRadius to a rounded butt of
// buttRadius. A lit line runs sheenInset px inside its upper edge.
const STEM = Object.freeze({ entry: 0.03, length: 86, bend: 16, samples: 24, entryRadius: 4.4, waistRadius: 3, buttRadius: 4.2, capSteps: 8, sheenInset: 1.4 });

// Light on the blade from the upper left: upper lobes lit, lower lobes darkening toward their margin, the apex lit at
// its shoulder. On Dark, solid fills carry the lobes with upper ones lifted slightly. A repeated palette hue goes to the
// lobe repeatShift ahead in the palette, which never touches its source, shifted repeatMix toward strong ink so every
// lobe stays a peer. rimSheen is a thin lit line just inside the lit margins.
const SHADE = Object.freeze({
  upper: Object.freeze({ lit: 0.3, mid: 0.08, deep: 0.12 }),
  tip: Object.freeze({ lit: 0.32, mid: 0.08, deep: 0.16 }),
  lower: Object.freeze({ lit: 0.14, mid: 0.02, deep: 0.24 }),
  darkLift: Object.freeze({ upper: 0.08, tip: 0.04, lower: 0 }),
  repeatShift: 2,
  repeatMix: 0.22,
  stem: 0.16,
  stemLit: 0.24,
  stemShade: 0.26,
  rimInset: 2.2,
  rimTrim: 10,
  rimOpacity: 0.36,
});

// Perimeter callouts: left of the upper-base lobe (kept stemClearance above the stem), above the upper-middle lobe,
// stacked right of the apex and lower-right lobes, and below the lower-base lobe. Markers sit on each lobe's outer rim at
// rim of the way along it; badges keep inset px clear of the lobe's channels.
const CALLOUT = Object.freeze({
  sideGap: 52,
  stemClearance: 18,
  verticalLeader: 36,
  verticalClearance: 28,
  verticalTextGap: 8,
  columnGap: 28,
  elbow: 18,
  text: 196,
  centeredText: 212,
  wordCap: 240,
  lineGap: 3,
  spread: 16,
  marker: "sm",
  textGap: 10,
  badge: "md",
  inset: 6,
});

const NOTE = Object.freeze({ text: "Lobe areas are schematic", gap: 18, width: 260 });

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const pointText = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const ringPath = (points) => `M${points.map(pointText).join("L")}Z`;
const linePath = (points) => `M${points.map(pointText).join("L")}`;
const range = (from, to, count) => Array.from({ length: count + 1 }, (_, index) => from + ((to - from) * index) / count);

function cubicPoint([p0, p1, p2, p3], t) {
  const m = 1 - t;
  return [0, 1].map((axis) => m ** 3 * p0[axis] + 3 * m ** 2 * t * p1[axis] + 3 * m * t ** 2 * p2[axis] + t ** 3 * p3[axis]);
}

function cubicTangent([p0, p1, p2, p3], t) {
  const m = 1 - t;
  return [0, 1].map((axis) => 3 * m ** 2 * (p1[axis] - p0[axis]) + 6 * m * t * (p2[axis] - p1[axis]) + 3 * t ** 2 * (p3[axis] - p2[axis]));
}

function unit([dx, dy]) {
  const length = Math.hypot(dx, dy);
  if (!(length > 0)) throw new RangeError("Leaf geometry needs a non-zero direction");
  return [dx / length, dy / length];
}

// The midrib point at u with its unit tangent and the normal toward the upper margin (SVG y runs down).
function midribFrame(u) {
  const tangent = unit(cubicTangent(LEAF.midrib, u));
  return { point: cubicPoint(LEAF.midrib, u), tangent, normal: [tangent[1], -tangent[0]] };
}

function bladeWidth(u, side) {
  if (u <= 0 || u >= 1) return 0;
  const { width, skew, basePower, tipPower } = side > 0 ? LEAF.upper : LEAF.lower;
  return width * Math.sin(Math.PI * u ** skew) ** (basePower + (tipPower - basePower) * u * u);
}

// The point a fraction across the blade at u: 0 on the midrib, 1 on the margin of side.
function bladePoint(u, side, across = 1) {
  const { point, normal } = midribFrame(u);
  const offset = side * across * bladeWidth(u, side);
  return [point[0] + normal[0] * offset, point[1] + normal[1] * offset];
}

const midribTrace = (from, to) => range(from, to, Math.max(2, Math.round(LEAF.samples * Math.abs(to - from)))).map((u) => midribFrame(u).point);
const marginTrace = (side, from, to) => range(from, to, Math.max(2, Math.round(LEAF.samples * Math.abs(to - from) * 1.5))).map((u) => bladePoint(u, side));

// A vein from the midrib at from to the margin at to: across rises linearly while u eases forward, so it leaves the
// midrib steeply and sweeps toward the apex as it nears the rim, ending exactly on the margin.
function veinTrace(side, { from, to }) {
  return range(0, 1, LEAF.veinSamples).map((across) => bladePoint(from + (to - from) * (0.25 * across + 0.75 * across * across), side, across));
}

function dedupe(points) {
  return points.filter((point, index) => {
    const previous = points[index === 0 ? points.length - 1 : index - 1];
    return index === 0 ? Math.hypot(point[0] - points.at(-1)[0], point[1] - points.at(-1)[1]) > 0.01 : Math.hypot(point[0] - previous[0], point[1] - previous[1]) > 0.01;
  });
}

const join = (...traces) => dedupe(traces.flat());

function traceLength(points) {
  return points.slice(1).reduce((sum, point, index) => sum + Math.hypot(point[0] - points[index][0], point[1] - points[index][1]), 0);
}

function pointAlong(points, fraction) {
  let remaining = traceLength(points) * clamp(fraction, 0, 1);
  for (let index = 1; index < points.length; index += 1) {
    const [a, b] = [points[index - 1], points[index]];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (remaining <= length && length > 0) return [a[0] + ((b[0] - a[0]) * remaining) / length, a[1] + ((b[1] - a[1]) * remaining) / length];
    remaining -= length;
  }
  return points.at(-1);
}

// The trace with distance px cut from each end.
function trimmed(points, distance) {
  const length = traceLength(points);
  if (length <= distance * 2) return [];
  const steps = Math.max(2, points.length);
  return range(distance / length, 1 - distance / length, steps).map((fraction) => pointAlong(points, fraction));
}

// Unit normals along a trace, turned left of travel.
function traceNormals(points) {
  return points.map((_, index) => {
    const [a, b] = [points[Math.max(0, index - 1)], points[Math.min(points.length - 1, index + 1)]];
    const [tx, ty] = unit([b[0] - a[0], b[1] - a[1]]);
    return [-ty, tx];
  });
}

// A closed band around a trace whose half-width follows halfWidth(fraction along the trace).
function taperedBand(points, halfWidth) {
  const normals = traceNormals(points);
  const last = points.length - 1;
  const left = points.map((point, index) => [point[0] + normals[index][0] * halfWidth(index / last), point[1] + normals[index][1] * halfWidth(index / last)]);
  const right = points.map((point, index) => [point[0] - normals[index][0] * halfWidth(index / last), point[1] - normals[index][1] * halfWidth(index / last)]);
  return ringPath([...left, ...right.reverse()]);
}

// The trace extended distance px straight past its end.
function overshoot(points, distance) {
  const end = points.at(-1);
  const [tx, ty] = unit([end[0] - points.at(-2)[0], end[1] - points.at(-2)[1]]);
  return [...points, [end[0] + tx * distance, end[1] + ty * distance]];
}

// A thin lit line inset just inside a margin trace that runs clockwise around the blade.
function rimSheen(margin) {
  const inner = trimmed(margin, SHADE.rimTrim);
  if (inner.length < 3) return null;
  const normals = traceNormals(inner);
  return linePath(inner.map((point, index) => [point[0] - normals[index][0] * SHADE.rimInset, point[1] - normals[index][1] * SHADE.rimInset]));
}

function buildStem() {
  const { point: entry, tangent, normal } = midribFrame(STEM.entry);
  const butt = [entry[0] - tangent[0] * STEM.length + normal[0] * STEM.bend, entry[1] - tangent[1] * STEM.length + normal[1] * STEM.bend];
  const curve = [butt, [butt[0] + STEM.length * 0.34, butt[1]], [entry[0] - tangent[0] * STEM.length * 0.36, entry[1] - tangent[1] * STEM.length * 0.36], entry];
  const radius = (t) => (t < 0.5
    ? STEM.buttRadius + (STEM.waistRadius - STEM.buttRadius) * (0.5 - 0.5 * Math.cos(2 * Math.PI * t))
    : STEM.waistRadius + (STEM.entryRadius - STEM.waistRadius) * (0.5 - 0.5 * Math.cos(2 * Math.PI * (t - 0.5))));
  const frames = range(0, 1, STEM.samples).map((t) => {
    const [tx, ty] = unit(cubicTangent(curve, t));
    return { point: cubicPoint(curve, t), normal: [ty, -tx], radius: radius(t) };
  });
  const side = (sign) => frames.map(({ point, normal, radius: r }) => [point[0] + normal[0] * r * sign, point[1] + normal[1] * r * sign]);
  const [bx, by] = unit(cubicTangent(curve, 0));
  const buttNormal = [by, -bx];
  const cap = range(0, Math.PI, STEM.capSteps).slice(1, -1).map((angle) => [
    butt[0] - buttNormal[0] * Math.cos(angle) * STEM.buttRadius - bx * Math.sin(angle) * STEM.buttRadius,
    butt[1] - buttNormal[1] * Math.cos(angle) * STEM.buttRadius - by * Math.sin(angle) * STEM.buttRadius,
  ]);
  const ring = join(side(1), side(-1).reverse(), cap);
  const upper = side(1);
  const xs = ring.map(([x]) => x), ys = ring.map(([, y]) => y);
  return {
    path: ringPath(ring),
    sheen: linePath(upper.slice(2, -4).map((point, index) => {
      const { normal } = frames[index + 2];
      return [point[0] - normal[0] * STEM.sheenInset, point[1] - normal[1] * STEM.sheenInset];
    })),
    bounds: { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) },
    shade: { x1: roundCoordinate(upper[0][0]), y1: roundCoordinate(upper[0][1] - STEM.buttRadius), x2: roundCoordinate(upper[0][0]), y2: roundCoordinate(upper[0][1] + STEM.buttRadius * 2) },
  };
}

// The lobes in clockwise reading order. Each is bounded by margin, vein and midrib centerlines, so neighbors share exact
// edges and tile the blade; the channels painted over them are the only gaps. Each lobe records its placement around
// the leaf, its lit margin, and its marker point on the outer rim.
function buildLobes(count) {
  const { upper, lower, midribEnd } = VEINS[count];
  const upperVeins = upper.map((vein) => veinTrace(1, vein));
  const lowerVeins = lower.map((vein) => veinTrace(-1, vein));
  const lobe = (role, placement, ring, rim, markerAt, sheen) => ({ role, placement, ring: dedupe(ring), rim, markerPoint: pointAlong(rim, markerAt), sheen });

  if (count === 5) {
    const [u1, u2] = upper, [l1, l2] = lower;
    const [uv1, uv2] = upperVeins, [lv1, lv2] = lowerVeins;
    const upperBase = marginTrace(1, 0, u1.to), upperMiddle = marginTrace(1, u1.to, u2.to);
    const apexTop = marginTrace(1, u2.to, 1), apexBottom = marginTrace(-1, 1, l2.to);
    const lowerRight = marginTrace(-1, l2.to, l1.to), lowerBase = marginTrace(-1, l1.to, 0);
    return {
      lobes: [
        lobe("upper", "left", join(upperBase, [...uv1].reverse(), midribTrace(u1.from, 0)), upperBase, 0.44, upperBase),
        lobe("upper", "top", join(upperMiddle, [...uv2].reverse(), midribTrace(u2.from, u1.from), uv1), upperMiddle, 0.5, upperMiddle),
        lobe("tip", "right", join(apexTop, apexBottom, [...lv2].reverse(), uv2), [...apexTop, ...apexBottom], 0.5, apexTop),
        lobe("lower", "right", join(lowerRight, [...lv1].reverse(), midribTrace(l1.from, l2.from), lv2), lowerRight, 0.5, null),
        lobe("lower", "bottom", join(lowerBase, midribTrace(0, l1.from), lv1), lowerBase, 0.6, null),
      ],
      veins: [...upperVeins, ...lowerVeins],
      midribEnd,
    };
  }
  const [u1] = upper, [l1] = lower;
  const [uv1] = upperVeins, [lv1] = lowerVeins;
  const upperBase = marginTrace(1, 0, u1.to), upperApex = marginTrace(1, u1.to, 1);
  const lowerApex = marginTrace(-1, 1, l1.to), lowerBase = marginTrace(-1, l1.to, 0);
  return {
    lobes: [
      lobe("upper", "left", join(upperBase, [...uv1].reverse(), midribTrace(u1.from, 0)), upperBase, 0.42, upperBase),
      lobe("tip", "right", join(upperApex, midribTrace(1, u1.from), uv1), upperApex, 0.5, upperApex),
      lobe("lower", "right", join(lowerApex, [...lv1].reverse(), midribTrace(l1.from, 1)), lowerApex, 0.5, null),
      lobe("lower", "bottom", join(lowerBase, midribTrace(0, l1.from), lv1), lowerBase, 0.6, null),
    ],
    veins: [...upperVeins, ...lowerVeins],
    midribEnd,
  };
}

function buildLeaf(count) {
  const { lobes, veins, midribEnd } = buildLobes(count);
  const midrib = midribTrace(CHANNEL.midribStart, midribEnd);
  const midribSpan = midribEnd - CHANNEL.midribStart;
  const lead = CHANNEL.midribLead / midribSpan;
  const midribHalf = (t) => {
    const taper = CHANNEL.midribBase + (CHANNEL.midribTip - CHANNEL.midribBase) * t;
    return t < lead ? taper * Math.sin((Math.PI / 2) * (t / lead)) : taper;
  };
  const channels = [
    taperedBand(midribEnd < 1 ? midrib : overshoot(midrib, CHANNEL.overshoot), midribHalf),
    ...veins.map((vein) => taperedBand(overshoot(vein, CHANNEL.overshoot), (t) => CHANNEL.veinBase + (CHANNEL.veinRim - CHANNEL.veinBase) * t)),
  ];
  return {
    lobes: lobes.map((item, index) => {
      const xs = item.ring.map(([x]) => x), ys = item.ring.map(([, y]) => y);
      const bounds = { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
      return {
        ...item,
        index,
        path: ringPath(item.ring),
        sheen: item.sheen && rimSheen(item.sheen),
        bounds,
        shade: {
          x1: roundCoordinate(bounds.left + (bounds.right - bounds.left) * 0.16), y1: roundCoordinate(bounds.top),
          x2: roundCoordinate(bounds.left + (bounds.right - bounds.left) * 0.84), y2: roundCoordinate(bounds.bottom),
        },
      };
    }),
    channels,
    midribJoint: midribEnd < 1 ? { point: midribFrame(midribEnd).point, radius: midribHalf(1) + CHANNEL.veinBase / 2 } : null,
  };
}

function measureCallout(part, maxWidth, wordCap, style, measureText) {
  const title = wrapLines(part.title, { style: style.title, maxWidth, wordCap, measureText });
  const description = wrapLines(part.description, { style: TYPE_SCALE.small, maxWidth, wordCap, measureText });
  return { title, description, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + CALLOUT.lineGap + description.height };
}

function textRows(block, top) {
  return { titleY: roundCoordinate(top), descriptionY: roundCoordinate(top + block.title.height + CALLOUT.lineGap) };
}

export function layoutVeinedLeaf({ parts }, measureText, options = {}, localize = englishLabels) {
  const { padding, spacing, textScale } = styleGeometry(options);
  const style = styleText(options);
  const count = parts.length;
  const badgeSize = BADGE_SIZES[CALLOUT.badge].badgeSize;
  const markerReach = markerExtent(CALLOUT.marker);

  const stem = buildStem();
  const leaf = buildLeaf(count);
  const { lobes } = leaf;

  const badges = lobes.map((item) => {
    const pole = interiorLabelPoint([[item.ring]]);
    const needed = badgeSize / 2 + CALLOUT.inset + CHANNEL.midribBase;
    if (pole.clearance < needed) throw new Error(`Leaf lobe ${item.index + 1} leaves ${pole.clearance}px around its badge; it needs ${needed}px`);
    return { x: roundCoordinate(pole.x - badgeSize / 2), y: roundCoordinate(pole.y - badgeSize / 2) };
  });

  const leafBounds = {
    left: Math.min(...lobes.map((item) => item.bounds.left)),
    right: Math.max(...lobes.map((item) => item.bounds.right)),
    top: Math.min(...lobes.map((item) => item.bounds.top)),
    bottom: Math.max(...lobes.map((item) => item.bounds.bottom)),
  };

  const wordCap = Math.round(CALLOUT.wordCap * Math.max(1, textScale));
  const blocks = parts.map((part, index) => {
    const centered = ["top", "bottom"].includes(lobes[index].placement);
    return measureCallout(part, centered ? CALLOUT.centeredText : CALLOUT.text, wordCap, style, measureText);
  });

  const rowGap = CALLOUT.spread + spacing * 4;
  const sideGap = CALLOUT.sideGap + spacing * 6;
  const verticalLeader = CALLOUT.verticalLeader + spacing * 4;
  const topLobe = lobes.find((item) => item.placement === "top");
  const bottomLobe = lobes.find((item) => item.placement === "bottom");
  const leftLobe = lobes.find((item) => item.placement === "left");
  const rightLobes = lobes.filter((item) => item.placement === "right");
  const marker = (item) => ({ x: roundCoordinate(item.markerPoint[0]), y: roundCoordinate(item.markerPoint[1]) });
  const labels = [];

  let topBox = null;
  if (topLobe) {
    const block = blocks[topLobe.index], at = marker(topLobe);
    const bottom = Math.min(at.y - verticalLeader, leafBounds.top - CALLOUT.verticalClearance);
    const top = roundCoordinate(bottom - block.height);
    topBox = { left: at.x - block.width / 2, right: at.x + block.width / 2, top, bottom };
    labels.push({
      index: topLobe.index, block, anchor: "middle", textX: at.x, ...textRows(block, top), box: topBox, marker: at,
      leader: { x1: at.x, y1: roundCoordinate(at.y - markerReach), x2: at.x, y2: roundCoordinate(bottom + CALLOUT.verticalTextGap) },
    });
  }

  let bottomBox = null;
  if (bottomLobe) {
    const block = blocks[bottomLobe.index], at = marker(bottomLobe);
    const top = roundCoordinate(Math.max(at.y + verticalLeader, leafBounds.bottom + CALLOUT.verticalClearance));
    bottomBox = { left: at.x - block.width / 2, right: at.x + block.width / 2, top, bottom: top + block.height };
    labels.push({
      index: bottomLobe.index, block, anchor: "middle", textX: at.x, ...textRows(block, top), box: bottomBox, marker: at,
      leader: { x1: at.x, y1: roundCoordinate(at.y + markerReach), x2: at.x, y2: roundCoordinate(top - CALLOUT.verticalTextGap) },
    });
  }

  const sideLeader = (at, textX, centerY, side) => {
    const startX = roundCoordinate(at.x + side * markerReach), endX = roundCoordinate(textX - side * CALLOUT.textGap);
    const elbowX = roundCoordinate(endX - side * CALLOUT.elbow);
    return Math.abs(centerY - at.y) >= 1
      ? { points: [[startX, at.y], [elbowX, at.y], [elbowX, centerY], [endX, centerY]] }
      : { x1: startX, y1: at.y, x2: endX, y2: at.y };
  };

  if (leftLobe) {
    const block = blocks[leftLobe.index], at = marker(leftLobe);
    const top = roundCoordinate(Math.min(at.y - block.height / 2, stem.bounds.top - CALLOUT.stemClearance - block.height));
    let edge = leafBounds.left - sideGap;
    if (topBox && top < topBox.bottom + CALLOUT.columnGap) edge = Math.min(edge, topBox.left - CALLOUT.columnGap);
    if (bottomBox && top + block.height > bottomBox.top - CALLOUT.columnGap) edge = Math.min(edge, bottomBox.left - CALLOUT.columnGap);
    const textX = roundCoordinate(edge);
    labels.push({
      index: leftLobe.index, block, anchor: "end", textX, ...textRows(block, top), marker: at,
      box: { left: textX - block.width, right: textX, top, bottom: top + block.height },
      leader: sideLeader(at, textX, roundCoordinate(top + block.height / 2), -1),
    });
  }

  if (rightLobes.length) {
    const tops = spreadLabels(rightLobes.map((item) => ({ center: item.markerPoint[1], height: blocks[item.index].height })), { top: -Infinity, gap: rowGap });
    let edge = leafBounds.right + sideGap;
    rightLobes.forEach((item, order) => {
      const bottom = tops[order] + blocks[item.index].height;
      if (topBox && tops[order] < topBox.bottom + CALLOUT.columnGap) edge = Math.max(edge, topBox.right + CALLOUT.columnGap);
      if (bottomBox && bottom > bottomBox.top - CALLOUT.columnGap) edge = Math.max(edge, bottomBox.right + CALLOUT.columnGap);
    });
    const textX = roundCoordinate(edge);
    rightLobes.forEach((item, order) => {
      const block = blocks[item.index], at = marker(item), top = roundCoordinate(tops[order]);
      labels.push({
        index: item.index, block, anchor: "start", textX, ...textRows(block, top), marker: at,
        box: { left: textX, right: textX + block.width, top, bottom: top + block.height },
        leader: sideLeader(at, textX, roundCoordinate(top + block.height / 2), 1),
      });
    });
  }

  labels.sort((a, b) => a.index - b.index);

  const note = wrapLines(localize(NOTE.text), { style: TYPE_SCALE.small, maxWidth: NOTE.width, measureText });
  const noteY = roundCoordinate(Math.max(leafBounds.bottom, stem.bounds.bottom, ...labels.map((label) => label.box.bottom)) + NOTE.gap);
  const noteX = roundCoordinate(bottomLobe.markerPoint[0]);
  const noteBox = { left: noteX - note.width / 2, right: noteX + note.width / 2, top: noteY, bottom: noteY + note.height };

  if (anyBoxesOverlap([...labels.map((label) => label.box), stem.bounds, noteBox])) throw new Error("Leaf callouts overlap each other, the stem or the note");

  const minX = Math.min(leafBounds.left - markerReach, stem.bounds.left, noteBox.left, ...labels.map((label) => label.box.left));
  const maxX = Math.max(leafBounds.right + markerReach, stem.bounds.right, noteBox.right, ...labels.map((label) => label.box.right));
  const minY = Math.min(leafBounds.top - markerReach, stem.bounds.top, ...labels.map((label) => label.box.top));
  const maxY = Math.max(noteBox.bottom, leafBounds.bottom + markerReach);

  return {
    width: evenCeil(maxX - minX + padding * 2),
    height: evenCeil(maxY - minY + padding * 2),
    shiftX: roundCoordinate(padding - minX),
    shiftY: roundCoordinate(padding - minY),
    stem,
    leaf,
    badges,
    labels,
    note,
    noteX,
    noteY,
    icons: parts.map((part) => part.icon),
    count,
  };
}

function lobeTones(count, palette, strong) {
  return Array.from({ length: count }, (_, index) => (index < palette.length
    ? palette[index]
    : mixHex(palette[(index + SHADE.repeatShift) % palette.length], strong, SHADE.repeatMix)));
}

function lobeStops(tone, role, light, ink) {
  const { lit, mid, deep } = SHADE[role];
  return [[0, mixHex(tone, light, lit)], [0.54, role === "lower" ? mixHex(tone, ink, mid) : mixHex(tone, light, mid)], [1, mixHex(tone, ink, deep)]];
}

function Gradient({ id, area, stops }) {
  return <linearGradient id={id} gradientUnits="userSpaceOnUse" {...area}>
    {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
  </linearGradient>;
}

export function VeinedLeafBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong;
  const light = dark ? colors.strong : colors.surface;
  const tones = lobeTones(layout.count, options.palette || colors.palette, colors.strong);
  const { stem, leaf } = layout;

  const stemTone = mixHex(tones[layout.count - 1], ink, SHADE.stem);
  const stemStops = [[0, mixHex(stemTone, light, SHADE.stemLit)], [0.5, stemTone], [1, mixHex(stemTone, ink, SHADE.stemShade)]];
  const stemId = scopedId("leaf-stem", [...stemStops.map(([, color]) => color), ...Object.values(stem.shade)]);
  const fills = leaf.lobes.map((item) => {
    const tone = tones[item.index];
    const stops = lobeStops(tone, item.role, light, ink);
    return {
      id: scopedId("leaf-lobe", [...stops.map(([, color]) => color), ...Object.values(item.shade)]),
      stops,
      flat: mixHex(tone, light, SHADE.darkLift[item.role]),
    };
  });

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} radius={0} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      {!dark && <defs>
        <Gradient id={stemId} area={stem.shade} stops={stemStops} />
        {fills.map((fill, index) => <Gradient key={fill.id} id={fill.id} area={leaf.lobes[index].shade} stops={fill.stops} />)}
      </defs>}

      <path d={stem.path} fill={dark ? stemTone : `url(#${stemId})`} />
      {!dark && <path d={stem.sheen} fill="none" stroke={light} strokeOpacity={SHADE.rimOpacity} strokeWidth={1} strokeLinecap="round" />}

      {leaf.lobes.map((item) => <path key={item.index} d={item.path} fill={dark ? fills[item.index].flat : `url(#${fills[item.index].id})`} />)}
      {!dark && leaf.lobes.map((item) => item.sheen && <path key={item.index} d={item.sheen} fill="none" stroke={light} strokeOpacity={SHADE.rimOpacity} strokeWidth={1.2} strokeLinecap="round" />)}
      {leaf.channels.map((channel, index) => <path key={index} d={channel} fill={colors.soft} />)}
      {leaf.midribJoint && <circle cx={roundCoordinate(leaf.midribJoint.point[0])} cy={roundCoordinate(leaf.midribJoint.point[1])} r={roundCoordinate(leaf.midribJoint.radius)} fill={colors.soft} />}

      {layout.badges.map((badge, index) => <Badge key={index} icon={layout.icons[index]} size={CALLOUT.badge} x={badge.x} y={badge.y} radius="full" color={tones[index]} />)}

      {layout.labels.map((label) => (label.leader.points
        ? <Connector key={label.index} route="orthogonal" points={label.leader.points} cap="round" />
        : <Connector key={label.index} {...label.leader} cap="round" />))}

      {layout.labels.map((label) => <g key={label.index}>
        <Marker x={label.marker.x} y={label.marker.y} size={CALLOUT.marker} color={tones[label.index]} backdrop={tones[label.index]} />
        <TextLines textLines={label.block.title} x={label.textX} y={label.titleY} anchor={label.anchor} textColor={accentShade(tones[label.index], theme)} />
        <TextLines textLines={label.block.description} x={label.textX} y={label.descriptionY} anchor={label.anchor} textColor={colors.muted} />
      </g>)}

      <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}
