import React from "react";
import {
  BADGE_SIZES, Badge, Connector, Marker, Surface, TYPE_SCALE, TextLines, accentShade, contrastRatio, evenCeil, insidePolygon, itemColors, mixHex, offsetBand, rampColors, spreadLabels,
  roundCoordinate, scopedId, smoothPath, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The blade: length px from base to tip (grown by growth until every segment holds its number and badge), half as wide
// as width of the length at its widest. Its half width follows t^base (1 - t)^tip, rounded at the stem and pointed at
// the tip; the midrib bows up by bow and curls up by curl of the length, and the whole leaf turns by tilt radians.
// Cuts and veins sweep toward the tip by sweep at the blade edge, along |s|^bend across it.
const LEAF = Object.freeze({ length: 640, width: 0.2, base: 0.55, tip: 1.15, bow: 0.035, curl: 0.07, tilt: -0.08, sweep: 0.1, bend: 1.7, samples: 120, cutSamples: 24, growth: 0.05, maxScale: 2 });
// Equal segment areas are solved on a grid of t steps along the midrib and f steps across the blade.
const AREA = Object.freeze({ t: 400, f: 48 });
// The midrib tapers from base to tip px half width and stops at reach of the length; the stem curves back length of the
// leaf, drooping by droop, from base to end px half width.
const MIDRIB = Object.freeze({ base: 3, tip: 0.6, reach: 0.95, opacity: 0.6 });
const STEM = Object.freeze({ length: 0.17, droop: 0.06, base: 5, end: 3.2 });
// Secondary veins every pitch of the length, reaching across reach of the half width; the fold shades the lower half
// and the light lifts the upper half.
const VEIN = Object.freeze({ pitch: 0.06, start: 0.04, reach: 0.86, end: 0.97, width: 1, opacity: 0.26, samples: 16 });
const SHADE = Object.freeze({ fold: 0.1, lit: 0.12 });
// Hairline gap between segments, the badge each segment holds, its clearance from the cut, and the placement grid.
const GAP = 3;
const MARK = Object.freeze({ badge: "md", inset: 4, steps: 28, across: 10, from: 0.06, to: 0.96 });
// Labels: drop px clear of the blade, gap px between leader and text, at most text px wide, gutter px between labels on
// one side.
const LINK = Object.freeze({ drop: 28, gap: 6, text: 190, gutter: 20, titleGap: 3, line: 1.5, marker: "sm" });
// The default one-hue ramp runs from faintest at the stem to the accent at the tip. Display numbers take the light ink
// wherever it holds the large-text contrast.
const RAMP = Object.freeze({ faintest: 0.6 });
const NUMBER_CONTRAST = 3;

const range = (from, to, steps) => Array.from({ length: steps + 1 }, (_, index) => from + ((to - from) * index) / steps);
const cutT = (center, s) => Math.min(1, Math.max(0, center + LEAF.sweep * Math.abs(s) ** LEAF.bend));
const pathOf = (points, closed = true) => `M${points.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}${closed ? "Z" : ""}`;

function leafGeometry(scale) {
  const length = LEAF.length * scale, half = length * LEAF.width;
  const peak = LEAF.base / (LEAF.base + LEAF.tip), peakValue = peak ** LEAF.base * (1 - peak) ** LEAF.tip;
  const profile = (t) => (t <= 0 || t >= 1 ? 0 : (t ** LEAF.base * (1 - t) ** LEAF.tip) / peakValue);
  const cos = Math.cos(LEAF.tilt), sin = Math.sin(LEAF.tilt);
  const spine = (t) => {
    const x = length * t, y = -length * (LEAF.bow * Math.sin(Math.PI * t) + LEAF.curl * t ** 3);
    return [x * cos - y * sin, x * sin + y * cos];
  };
  const normal = (t) => {
    const a = spine(t - 1e-3), b = spine(t + 1e-3), size = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[1] - a[1]) / size, -(b[0] - a[0]) / size];
  };
  const at = (t, s) => {
    const center = spine(t), direction = normal(t), offset = s * half * profile(t);
    return [center[0] + direction[0] * offset, center[1] + direction[1] * offset];
  };
  return { length, profile, spine, normal, at };
}

function cutCenters(profile, count) {
  const cumulative = [0];
  for (let index = 1; index <= AREA.t; index += 1) cumulative.push(cumulative[index - 1] + (profile((index - 1) / AREA.t) + profile(index / AREA.t)) / (2 * AREA.t));
  const integral = (t) => {
    const position = t * AREA.t, low = Math.floor(position);
    return low >= AREA.t ? cumulative[AREA.t] : cumulative[low] + (cumulative[low + 1] - cumulative[low]) * (position - low);
  };
  const behind = (center) => range(0.5 / AREA.f, 1 - 0.5 / AREA.f, AREA.f - 1).reduce((sum, f) => sum + integral(cutT(center, f)), 0) / AREA.f;
  return range(1, count - 1, count - 2).map((cut) => {
    const target = (cumulative[AREA.t] * cut) / count;
    let low = -LEAF.sweep, high = 1;
    for (let step = 0; step < 40; step += 1) {
      const middle = (low + high) / 2;
      if (behind(middle) < target) low = middle; else high = middle;
    }
    return (low + high) / 2;
  });
}

function segmentRing(geometry, back, front) {
  const cut = (center) => range(1, -1, LEAF.cutSamples).map((s) => geometry.at(cutT(center, s), s));
  const backEdge = cutT(back, 1), frontEdge = cutT(front, 1);
  const steps = Math.max(2, Math.ceil((frontEdge - backEdge) * LEAF.samples));
  const points = [...cut(back), ...range(backEdge, frontEdge, steps).map((t) => geometry.at(t, -1)), ...cut(front).reverse(), ...range(frontEdge, backEdge, steps).map((t) => geometry.at(t, 1))];
  return points.filter((point, index) => index === 0 || Math.hypot(point[0] - points[index - 1][0], point[1] - points[index - 1][1]) > 0.01);
}

function distanceToRing([x, y], ring) {
  return Math.min(...ring.map(([ax, ay], index) => {
    const [bx, by] = ring[(index + 1) % ring.length], dx = bx - ax, dy = by - ay, size = dx * dx + dy * dy;
    const along = size ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / size)) : 0;
    return Math.hypot(x - ax - along * dx, y - ay - along * dy);
  }));
}

// The point of one half of a segment (side 1 above the midrib, -1 below) farthest from its outline and the midrib.
function roomiest(geometry, ring, midrib, back, front, side) {
  let best = { clearance: -Infinity };
  for (const t of range(Math.max(0, back), Math.min(1, front + LEAF.sweep), MARK.steps)) {
    for (const s of range(MARK.from, MARK.to, MARK.across)) {
      const point = geometry.at(t, side * s);
      if (!insidePolygon(point, [ring])) continue;
      const clearance = Math.min(distanceToRing(point, ring), distanceToRing(point, midrib));
      if (clearance > best.clearance) best = { point, clearance };
    }
  }
  return best;
}

function edgeCrossing(edge, x) {
  const index = edge.findIndex((point, position) => position < edge.length - 1 && (point[0] - x) * (edge[position + 1][0] - x) <= 0);
  const [a, b] = [edge[index], edge[index + 1]];
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / ((b[0] - a[0]) || 1);
}

export function layoutLeafBlade({ stages }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const count = stages.length, badgeSize = BADGE_SIZES[MARK.badge].badgeSize;
  const numbers = stages.map((_, index) => wrapLines(String(index + 1).padStart(2, "0"), { style: TYPE_SCALE.display, maxWidth: LINK.text, measureText }));
  const sides = stages.map((_, index) => (index % 2 ? -1 : 1));
  const centers = [-LEAF.sweep, ...cutCenters(leafGeometry(1).profile, count), 1];

  let scale = 1, geometry, segments;
  for (;;) {
    geometry = leafGeometry(scale);
    const midrib = range(0, 1, LEAF.samples).map((t) => geometry.spine(t));
    segments = stages.map((_, index) => {
      const ring = segmentRing(geometry, centers[index], centers[index + 1]);
      const place = (side) => roomiest(geometry, ring, midrib, centers[index], centers[index + 1], side);
      return { ring, badge: place(sides[index]), number: place(-sides[index]) };
    });
    const fits = segments.every((segment, index) => segment.badge.clearance >= badgeSize / 2 + MARK.inset + GAP / 2
      && segment.number.clearance >= Math.hypot(numbers[index].width, numbers[index].height) / 2 + GAP / 2);
    if (fits) break;
    if (scale >= LEAF.maxScale) throw new Error(`Leaf blade cannot hold ${count} stages`);
    scale += LEAF.growth;
  }

  const upper = range(0, 1, LEAF.samples).map((t) => geometry.at(t, 1)), lower = range(0, 1, LEAF.samples).map((t) => geometry.at(t, -1));
  const spine = range(0, 1, LEAF.samples).map((t) => geometry.spine(t));
  const outline = [...upper, ...[...lower].reverse()];
  const midribTs = range(0, MIDRIB.reach, LEAF.samples);
  const midrib = offsetBand(midribTs.map((t) => geometry.spine(t)), midribTs.map((t) => MIDRIB.base + ((MIDRIB.tip - MIDRIB.base) * t) / MIDRIB.reach)).points;
  const root = geometry.spine(0), ahead = geometry.spine(0.01), toward = Math.hypot(ahead[0] - root[0], ahead[1] - root[1]);
  const back = [(root[0] - ahead[0]) / toward, (root[1] - ahead[1]) / toward], down = geometry.normal(0).map((value) => -value);
  const stemUs = range(-0.06, 1, 24);
  const stemLine = stemUs.map((u) => [0, 1].map((axis) => root[axis] + back[axis] * geometry.length * STEM.length * u + down[axis] * geometry.length * STEM.droop * u * u));
  const stem = offsetBand(stemLine, stemUs.map((u) => STEM.base + (STEM.end - STEM.base) * Math.max(0, u))).points;
  const stemEnd = stemLine[stemLine.length - 1];
  const veins = [];
  for (let tv = VEIN.start; tv + LEAF.sweep * VEIN.reach ** LEAF.bend < VEIN.end; tv += VEIN.pitch) {
    veins.push(smoothPath(range(-VEIN.reach, VEIN.reach, VEIN.samples).map((s) => geometry.at(cutT(tv, s), s))));
  }

  const bladeTop = Math.min(...outline.map((point) => point[1])), bladeBottom = Math.max(...outline.map((point) => point[1]));
  const anchors = segments.map((segment) => segment.badge.point);
  const links = segments.map((segment, index) => {
    const side = sides[index], [x, y] = anchors[index];
    const neighbors = anchors.filter((_, other) => other !== index && sides[other] === side).map((point) => Math.abs(point[0] - x));
    const maxWidth = Math.min(LINK.text, ...neighbors.map((distance) => distance - LINK.gutter));
    const title = wrapLines(stages[index].title, { style: style.title, maxWidth, wordCap: Infinity, measureText });
    const description = wrapLines(stages[index].description, { style: TYPE_SCALE.small, maxWidth, wordCap: Infinity, measureText });
    const block = { title, description, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + LINK.titleGap + description.height };
    const titleY = side > 0 ? bladeTop - LINK.drop - block.height : bladeBottom + LINK.drop;
    return {
      index, side, x, textX: x, block, titleY,
      start: y - side * badgeSize / 2, exit: edgeCrossing(side > 0 ? upper : lower, x),
      end: side > 0 ? titleY + block.height + LINK.gap : titleY - LINK.gap,
    };
  });

  for (const side of [-1, 1]) {
    const column = links.filter((link) => link.side === side);
    const lefts = spreadLabels(column.map((link) => ({ center: link.x, height: link.block.width })), { top: -Infinity, gap: LINK.gutter });
    column.forEach((link, index) => {
      const naturalLeft = roundCoordinate(link.x - link.block.width / 2);
      link.textX = link.x + lefts[index] - naturalLeft;
    });
  }
  const xs = [...outline.map((point) => point[0]), ...stem.map((point) => point[0]), stemEnd[0] - STEM.end, ...links.flatMap((link) => [link.textX - link.block.width / 2, link.textX + link.block.width / 2])];
  const ys = [...outline.map((point) => point[1]), ...stem.map((point) => point[1]), stemEnd[1] + STEM.end, ...links.flatMap((link) => [link.titleY, link.titleY + link.block.height])];
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const dx = roundCoordinate(padding - minX), dy = roundCoordinate(padding - minY);
  const outlinePath = pathOf(outline);

  return {
    width: evenCeil(Math.max(...xs) + dx + padding), height: evenCeil(Math.max(...ys) + dy + padding), dx, dy,
    outline: outlinePath, clip: scopedId("leaf-blade", [outlinePath]),
    segments: segments.map((segment) => pathOf(segment.ring)),
    upperHalf: pathOf([...spine, ...[...upper].reverse()]), lowerHalf: pathOf([...spine, ...[...lower].reverse()]),
    midrib: pathOf(midrib), stem: pathOf(stem), stemEnd: stemEnd.map(roundCoordinate), veins,
    numbers: segments.map((segment, index) => ({ lines: numbers[index], x: roundCoordinate(segment.number.point[0]), y: roundCoordinate(segment.number.point[1] - numbers[index].height / 2) })),
    links: links.map((link) => ({
      ...link, x: roundCoordinate(link.x), textX: roundCoordinate(link.textX), titleY: roundCoordinate(link.titleY), start: roundCoordinate(link.start), exit: roundCoordinate(link.exit), end: roundCoordinate(link.end),
      badgeX: roundCoordinate(link.x - badgeSize / 2), badgeY: roundCoordinate(anchors[link.index][1] - badgeSize / 2), icon: stages[link.index].icon,
    })),
  };
}

export function LeafBladeBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong, light = dark ? colors.strong : colors.surface;
  const count = layout.segments.length, accent = options.accent ?? colors.accent;
  const palette = options.colors === "palette";
  const tones = palette ? itemColors(count, { colors: "palette", palette: options.palette || colors.palette }) : rampColors(accent, count, { faintest: RAMP.faintest, theme });
  const marks = palette ? tones : tones.map(() => accent);
  const stemColor = mixHex(marks[0], ink, 0.3);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.dx} ${layout.dy})`}>
      <defs><clipPath id={layout.clip}><path d={layout.outline} /></clipPath></defs>
      <path d={layout.stem} fill={stemColor} />
      <circle cx={layout.stemEnd[0]} cy={layout.stemEnd[1]} r={STEM.end} fill={stemColor} />
      {layout.segments.map((path, index) => <path key={index} d={path} fill={tones[index]} />)}
      <g clipPath={`url(#${layout.clip})`}>
        {!dark && <path d={layout.upperHalf} fill={light} fillOpacity={SHADE.lit} />}
        <path d={layout.lowerHalf} fill={ink} fillOpacity={SHADE.fold} />
        {layout.veins.map((path, index) => <path key={index} d={path} fill="none" stroke={light} strokeOpacity={VEIN.opacity} strokeWidth={VEIN.width} strokeLinecap="round" />)}
      </g>
      <path d={layout.midrib} fill={light} fillOpacity={MIDRIB.opacity} />
      {layout.segments.map((path, index) => <path key={index} d={path} fill="none" stroke={colors.soft} strokeWidth={GAP} strokeLinejoin="round" />)}
      {layout.links.map((link) => {
        const tone = tones[link.index], mark = marks[link.index], number = layout.numbers[link.index];
        const numberInk = contrastRatio(tone, light) >= NUMBER_CONTRAST ? light : ink;
        return <g key={link.index}>
          <Connector x1={link.x} y1={link.start} x2={link.x} y2={link.exit} color={textOn(tone)} lineWidth={LINK.line} />
          <Connector x1={link.x} y1={link.exit} x2={link.textX} y2={link.end} color={mark} lineWidth={LINK.line} />
          <Marker x={link.x} y={link.exit} size={LINK.marker} color={mark} />
          <Badge icon={link.icon} size={MARK.badge} x={link.badgeX} y={link.badgeY} radius="full" color={mark} variant="tint" />
          <TextLines textLines={number.lines} x={number.x} y={number.y} anchor="middle" textColor={numberInk} />
          <TextLines textLines={link.block.title} x={link.textX} y={link.titleY} anchor="middle" textColor={accentShade(mark, theme)} />
          <TextLines textLines={link.block.description} x={link.textX} y={link.titleY + link.block.title.height + LINK.titleGap} anchor="middle" textColor={colors.muted} />
        </g>;
      })}
    </g>
  </g>;
}
