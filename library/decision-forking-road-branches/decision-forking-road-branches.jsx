import React from "react";
import {
  BADGE_SIZES, Badge, Connector, Marker, Surface, TYPE_SCALE, TextLines, evenCeil, markerExtent, mixHex, offsetBand, roundCoordinate, seriesColors, styleGeometry, styleText, useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// The road lies on a ground plane seen from a camera eyeHeight px above it and depth px behind the near edge, so a point
// depth z away is drawn at depth / (depth + z) of its size. The trunk runs straight from z 0 to split, where every branch
// leaves it heading away, turns over bend of the remaining depth and runs straight on to its own end at far. Widths, thickness, lines and dashes are ground sizes, so they
// all narrow with distance.
const GROUND = Object.freeze({ depth: 620, eyeHeight: 520, split: 380, far: 1400, bend: 0.4, trunkSamples: 10, branchSamples: 48 });
// halfWidth of every road, its slab thickness, the shoulder outside each edge line and the edge line's width; branch
// center dashes start once a branch clears every neighbour by clearance.
const ROAD = Object.freeze({ halfWidth: 64, thickness: 12, shoulder: 5, edgeLine: 6, clearance: 12, dash: 64, dashGap: 52, dashHalf: 3.5, endMargin: 30, asphaltShade: 0.3 });
// Signpost cards: one width, side by side at pitch, at least span apart end to end; the post rises post px from a branch
// end to its card.
const CARD = Object.freeze({ width: 184, gap: 14, span: 520, pad: 12, iconGap: 8, textGap: 4, post: 40, postWidth: 2, wordCap: 360 });
const ICON = Object.freeze({ size: "md" });
const FOOT = Object.freeze({ size: "sm" });
// The current-situation plate overlaps the trunk's near edge by overlap px.
const PLATE = Object.freeze({ maxWidth: 300, wordCap: 420, padX: 14, padY: 9, overlap: 14 });

const polygonPath = (points) => `M${points.map((point) => point.map(roundCoordinate).join(" ")).join("L")}Z`;

function cubicPoint(t, p0, p1, p2, p3) {
  const u = 1 - t;
  return p0.map((_, axis) => u * u * u * p0[axis] + 3 * u * u * t * p1[axis] + 3 * u * t * t * p2[axis] + t * t * t * p3[axis]);
}

function cumulativeLengths(points) {
  const lengths = [0];
  points.slice(1).forEach((point, index) => lengths.push(lengths[index] + Math.hypot(point[0] - points[index][0], point[1] - points[index][1])));
  return lengths;
}

function pointAtLength(points, lengths, at) {
  const index = Math.max(0, lengths.findIndex((length) => length >= at) - 1);
  const span = lengths[index + 1] - lengths[index], share = (at - lengths[index]) / span;
  return [points[index][0] + (points[index + 1][0] - points[index][0]) * share, points[index][1] + (points[index + 1][1] - points[index][1]) * share];
}

function stretch(points, lengths, from, to) {
  return [pointAtLength(points, lengths, from), ...points.filter((_, index) => lengths[index] > from && lengths[index] < to), pointAtLength(points, lengths, to)];
}

// Dash quads along a ground centerline between from and to.
function dashes(points, from, to) {
  const lengths = cumulativeLengths(points), list = [];
  for (let at = from; at + ROAD.dash <= to; at += ROAD.dash + ROAD.dashGap) list.push(offsetBand(stretch(points, lengths, at, at + ROAD.dash), ROAD.dashHalf).points);
  return list;
}

function distanceToPolyline(point, polyline) {
  return Math.min(...polyline.slice(1).map((end, index) => {
    const start = polyline[index], dx = end[0] - start[0], dy = end[1] - start[1];
    const share = Math.max(0, Math.min(1, ((point[0] - start[0]) * dx + (point[1] - start[1]) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(point[0] - start[0] - dx * share, point[1] - start[1] - dy * share);
  }));
}

function measureCard(option, measureText, options) {
  const badgeSize = BADGE_SIZES[ICON.size].badgeSize, inner = CARD.width - 2 * CARD.pad;
  const title = wrapLines(option.title, { style: styleText(options).title, maxWidth: inner - badgeSize - CARD.iconGap, wordCap: CARD.wordCap, measureText });
  const description = wrapLines(option.description, { style: TYPE_SCALE.small, maxWidth: inner, wordCap: CARD.wordCap, measureText });
  const head = Math.max(badgeSize, title.height);
  const width = evenCeil(Math.max(CARD.width, title.width + badgeSize + CARD.iconGap + CARD.pad * 2, description.width + CARD.pad * 2));
  return { option, title, description, badgeSize, head, width, height: CARD.pad * 2 + head + CARD.textGap + description.height };
}

export function layoutForkingRoad({ options: choices, currentLabel }, measureText, options) {
  const { padding } = styleGeometry(options);
  const scaleAt = (z) => GROUND.depth / (GROUND.depth + z);
  const project = ([x, z], below = 0) => [x * scaleAt(z), (GROUND.eyeHeight + below) * scaleAt(z)];
  const farScale = scaleAt(GROUND.far);

  const cards = choices.map((option) => measureCard(option, measureText, options));
  const cardHeight = Math.max(...cards.map((card) => card.height));
  const cardWidth = Math.max(...cards.map((card) => card.width));
  const pitch = Math.max(cardWidth + CARD.gap, CARD.span / (choices.length - 1));
  const endXs = choices.map((_, index) => (index - (choices.length - 1) / 2) * pitch);

  const trunk = Array.from({ length: GROUND.trunkSamples }, (_, step) => [0, GROUND.split * step / GROUND.trunkSamples]);
  const bend = (GROUND.far - GROUND.split) * GROUND.bend;
  const centerlines = endXs.map((endX) => {
    const end = [endX / farScale, GROUND.far], reach = Math.hypot(end[0], end[1] - GROUND.split);
    const approach = [end[0] - bend * end[0] / reach, end[1] - bend * (end[1] - GROUND.split) / reach];
    const branch = Array.from({ length: GROUND.branchSamples + 1 }, (_, step) => cubicPoint(step / GROUND.branchSamples, [0, GROUND.split], [0, GROUND.split + bend], approach, end));
    return [...trunk, ...branch];
  });

  const branchDashes = centerlines.map((centerline, index) => {
    const lengths = cumulativeLengths(centerline);
    const neighbours = centerlines.filter((_, other) => other !== index);
    const clear = centerline.findIndex((point, step) => step >= GROUND.trunkSamples && neighbours.every((other) => distanceToPolyline(point, other) > 2 * ROAD.halfWidth + ROAD.clearance));
    return dashes(centerline, lengths[clear] + ROAD.dashGap / 2, lengths.at(-1) - ROAD.endMargin);
  });
  const trunkDashes = dashes(trunk.concat([[0, GROUND.split]]), ROAD.dashGap / 2, GROUND.split - ROAD.dashGap);

  const band = (halfWidth, below) => centerlines.map((centerline) => offsetBand(centerline, halfWidth).points.map((point) => project(point, below)));
  const layers = {
    slab: band(ROAD.halfWidth, ROAD.thickness),
    road: band(ROAD.halfWidth, 0),
    line: band(ROAD.halfWidth - ROAD.shoulder, 0),
    lane: band(ROAD.halfWidth - ROAD.shoulder - ROAD.edgeLine, 0),
  };
  const projectAll = (quads) => quads.map((quad) => quad.map((point) => project(point)));

  const farY = GROUND.eyeHeight * farScale, cardTop = farY - CARD.post - cardHeight;
  const nearBottom = GROUND.eyeHeight + ROAD.thickness;
  const plate = currentLabel === undefined ? undefined : (() => {
    const text = wrapLines(currentLabel, { style: TYPE_SCALE.bodyStrong, maxWidth: PLATE.maxWidth - 2 * PLATE.padX, wordCap: PLATE.wordCap, measureText });
    const width = evenCeil(text.width + 2 * PLATE.padX), height = evenCeil(text.height + 2 * PLATE.padY);
    return { text, width, height, x: -width / 2, y: nearBottom - PLATE.overlap };
  })();

  const painted = [...layers.slab.flat(), ...cards.flatMap((_, index) => [[endXs[index] - cardWidth / 2, cardTop], [endXs[index] + cardWidth / 2, cardTop]]),
    ...(plate ? [[plate.x, plate.y + plate.height], [plate.x + plate.width, plate.y]] : [])];
  const left = Math.min(...painted.map(([x]) => x)), right = Math.max(...painted.map(([x]) => x));
  const bottom = Math.max(...painted.map(([, y]) => y));
  const dx = padding - left, dy = padding - cardTop;
  const place = (points) => points.map(([x, y]) => [x + dx, y + dy]);

  return {
    width: evenCeil(right - left + 2 * padding),
    height: evenCeil(bottom - cardTop + 2 * padding),
    layers: Object.fromEntries(Object.entries(layers).map(([name, polygons]) => [name, polygons.map((polygon) => polygonPath(place(polygon)))])),
    trunkDashes: projectAll(trunkDashes).map((quad) => polygonPath(place(quad))),
    branchDashes: branchDashes.map((quads) => projectAll(quads).map((quad) => polygonPath(place(quad)))),
    cards: cards.map((card, index) => {
      const x = roundCoordinate(endXs[index] - cardWidth / 2 + dx), y = roundCoordinate(cardTop + dy);
      const titleY = y + CARD.pad + (card.head - card.title.height) / 2;
      return {
        ...card, x, y, width: cardWidth, height: cardHeight,
        badge: [x + CARD.pad, roundCoordinate(y + CARD.pad + (card.head - card.badgeSize) / 2)],
        titleAt: [x + CARD.pad + card.badgeSize + CARD.iconGap, roundCoordinate(titleY)],
        descriptionAt: [x + CARD.pad, roundCoordinate(y + CARD.pad + card.head + CARD.textGap)],
        post: { x: roundCoordinate(endXs[index] + dx), top: roundCoordinate(y + cardHeight), foot: roundCoordinate(farY + dy) },
      };
    }),
    plate: plate && { ...plate, x: roundCoordinate(plate.x + dx), y: roundCoordinate(plate.y + dy), center: roundCoordinate(dx) },
  };
}

export function ForkingRoadBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const fills = seriesColors(layout.cards.length, { palette: options.palette || colors.palette, theme });
  const asphalt = mixHex(colors.strong, colors.muted, ROAD.asphaltShade);
  const footReach = markerExtent(FOOT.size);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g fill={colors.strong}>{layout.layers.slab.map((d, index) => <path key={index} d={d} />)}</g>
    <g fill={asphalt}>{layout.layers.road.map((d, index) => <path key={index} d={d} />)}</g>
    <g fill={colors.surface}>{layout.layers.line.map((d, index) => <path key={index} d={d} />)}</g>
    <g fill={asphalt}>{layout.layers.lane.map((d, index) => <path key={index} d={d} />)}</g>
    <g fill={colors.surface}>{layout.trunkDashes.map((d, index) => <path key={index} d={d} />)}</g>
    {layout.branchDashes.map((quads, branch) => <g key={branch} fill={fills[branch]}>{quads.map((d, index) => <path key={index} d={d} />)}</g>)}
    {layout.cards.map((card, index) => <g key={index}>
      <Connector x1={card.post.x} y1={card.post.top} x2={card.post.x} y2={card.post.foot - footReach} color={colors.muted} lineWidth={CARD.postWidth} />
      <Marker x={card.post.x} y={card.post.foot} size={FOOT.size} color={fills[index]} />
      <Surface x={card.x} y={card.y} width={card.width} height={card.height} />
      <Badge icon={card.option.icon} size={ICON.size} x={card.badge[0]} y={card.badge[1]} color={fills[index]} variant="tint" />
      <TextLines textLines={card.title} x={card.titleAt[0]} y={card.titleAt[1]} textColor={colors.strong} />
      <TextLines textLines={card.description} x={card.descriptionAt[0]} y={card.descriptionAt[1]} textColor={colors.muted} />
    </g>)}
    {layout.plate && <g>
      <Surface x={layout.plate.x} y={layout.plate.y} width={layout.plate.width} height={layout.plate.height} />
      <TextLines textLines={layout.plate.text} x={layout.plate.center} y={layout.plate.y + PLATE.padY} anchor="middle" textColor={colors.strong} />
    </g>}
  </g>;
}
