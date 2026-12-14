import React from "react";
import {
  Badge, TYPE_SCALE, TextLines, TitleBlock, TextFitError, badgeDimensions, evenCeil, itemColors, mixHex, placeRadialLabel, pointOnCircle, roundCoordinate, scopedId,
  styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The three ring arrows: band is each arc band's width, ratio the ring radius per unit of center distance (fixed so the
// six crossings keep one proportion at every size), gap the ground-colored clearance where one band passes over
// another, shade the quiet band an over-passing arc casts on the arc beneath it, minDistance and step the search for
// the triangle's center distance, and fillMix how far each ring's palette color moves toward the card surface.
const RING = Object.freeze({ band: 44, ratio: 2.2, gap: 4, shade: 7, shadeOpacity: 0.1, minDistance: 78, step: 2, fillMix: 0.16 });
// Each arrowhead: halfWidth and length per band width, and opening the clear arc between the tip and its own tail.
const HEAD = Object.freeze({ halfWidth: 0.8, length: 0.95, opening: 18 });
// Arc sampling: the largest angle between outline points, and the badge search's angular step.
const SAMPLE = Object.freeze({ arcStep: 2, badgeStep: 0.5 });
// Each driver's icon badge on its band: its size and its clearance from its tail and from the other bands.
const BADGE = Object.freeze({ size: "md", tailClearance: 10, bandClearance: 6 });
// The aim in the central opening: badge over a wrapped title, its wrap width, long-word allowance, the gap between badge
// and title, and its clearance from every band.
const HUB = Object.freeze({ maxWidth: 116, wordCap: Infinity, badgeGap: 8, inset: 12 });
// Each driver's note beside its arrow: wrap width, long-word allowance, distance from the ring and clearance from every
// band and arrowhead.
const NOTE = Object.freeze({ maxWidth: 168, wordCap: Infinity, gap: 14, clearance: 14, descriptionGap: 4 });
const BODY = Object.freeze({ margin: 2 });

const radians = (degrees) => (degrees * Math.PI) / 180;
const degrees = (length, radius) => (length / radius) * (180 / Math.PI);
const distance = ([ax, ay], [bx, by]) => Math.hypot(ax - bx, ay - by);
const at = (center, radius, angle) => [center[0] + radius * Math.sin(radians(angle)), center[1] - radius * Math.cos(radians(angle))];
const arcAngles = (start, end) => {
  const steps = Math.max(1, Math.ceil((end - start) / SAMPLE.arcStep));
  return Array.from({ length: steps + 1 }, (_, index) => start + ((end - start) * index) / steps);
};

// One clockwise ring arrow around center: an arc band from its tail to the neck, a head flaring to halfWidth and closing
// at the tip on the band's center line, the opening between tip and tail centered on the ring's outward apex.
function arrowOutline(center, radius, apex) {
  const half = RING.band / 2, headHalf = RING.band * HEAD.halfWidth, headLength = RING.band * HEAD.length;
  const tail = apex + degrees(HEAD.opening, radius) / 2, tip = apex + 360 - degrees(HEAD.opening, radius) / 2, neck = tip - degrees(headLength, radius);
  const points = [
    ...arcAngles(tail, neck).map((angle) => at(center, radius + half, angle)),
    at(center, radius + headHalf, neck), at(center, radius, tip), at(center, radius - headHalf, neck),
    ...arcAngles(tail, neck).reverse().map((angle) => at(center, radius - half, angle)),
  ];
  return { points, tail, tip, neck, neckPoint: at(center, radius, neck), headReach: Math.hypot(headHalf, headLength) };
}

// The angle on the band, clockwise from the tail, at the middle of the first run where the badge clears its own tail
// and every other band with its over-under gap.
function badgeAngle(ring, rings, radius, badgeReach) {
  const clearOfBands = (point) => rings.every((other) => other === ring
    || Math.abs(distance(point, other.center) - radius) >= RING.band / 2 + RING.gap + badgeReach + BADGE.bandClearance);
  const first = ring.arrow.tail + degrees(badgeReach + BADGE.tailClearance, radius);
  let end = first;
  while (end < ring.apex + 180 && clearOfBands(at(ring.center, radius, end + SAMPLE.badgeStep))) end += SAMPLE.badgeStep;
  if (!clearOfBands(at(ring.center, radius, first)) || end === first) throw new Error("A driver badge has no clear stretch of its band between the tail and the first crossing");
  return (first + end) / 2;
}

export function layoutBorromeanRings({ hub, drivers }, measureText, options = {}) {
  const titleStyle = styleText(options).title;
  const badgeSize = badgeDimensions(BADGE.size).badgeSize;
  const notes = drivers.map((driver) => wrapTitleBlock(driver, {
    maxWidth: NOTE.maxWidth, wordCap: NOTE.wordCap, measureText, style: { title: titleStyle, description: TYPE_SCALE.body, gap: NOTE.descriptionGap },
  }));
  const hubTitle = wrapLines(hub.title, { style: titleStyle, maxWidth: HUB.maxWidth, wordCap: HUB.wordCap, measureText });
  const hubWidth = Math.max(badgeSize, hubTitle.width), hubHeight = badgeSize + HUB.badgeGap + hubTitle.height;
  const hubCorners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => [sx * (hubWidth / 2 + HUB.inset), sy * (hubHeight / 2 + HUB.inset)]);

  let centerDistance = RING.minDistance, radius, centers;
  for (; ; centerDistance += RING.step) {
    radius = centerDistance * RING.ratio;
    centers = [0, 120, 240].map((angle) => at([0, 0], centerDistance, angle));
    if (centers.every((center) => hubCorners.every((corner) => distance(corner, center) <= radius - RING.band / 2))) break;
    if (centerDistance > 2000) throw new TextFitError("The aim cannot fit the shared opening of the three rings");
  }

  const rings = centers.map((center, index) => {
    const apex = index * 120;
    return { center, apex, arrow: arrowOutline(center, radius, apex) };
  });
  const badgeReach = (badgeSize / 2) * Math.SQRT2;
  rings.forEach((ring) => { ring.badge = at(ring.center, radius, badgeAngle(ring, rings, radius, badgeReach)); });

  const discs = [
    ...rings.map(({ center }) => ({ x: center[0], y: center[1], radius: radius + RING.band / 2 + NOTE.clearance })),
    ...rings.map(({ arrow }) => ({ x: arrow.neckPoint[0], y: arrow.neckPoint[1], radius: arrow.headReach + NOTE.clearance })),
  ];
  const boxes = rings.map((ring, index) => {
    const [x, y] = at(ring.center, radius + RING.band / 2, ring.apex);
    return placeRadialLabel({ x, y, angle: ring.apex, offset: NOTE.gap, width: notes[index].width, height: notes[index].height, discs });
  });

  const points = [...rings.flatMap(({ arrow }) => arrow.points), ...hubCorners];
  const left = Math.min(...points.map(([x]) => x), ...boxes.map((box) => box.left)) - BODY.margin;
  const top = Math.min(...points.map(([, y]) => y), ...boxes.map((box) => box.top)) - BODY.margin;
  const right = Math.max(...points.map(([x]) => x), ...boxes.map((box) => box.right)) + BODY.margin;
  const bottom = Math.max(...points.map(([, y]) => y), ...boxes.map((box) => box.bottom)) + BODY.margin;
  const shift = ([x, y]) => [roundCoordinate(x - left), roundCoordinate(y - top)];
  const origin = shift([0, 0]);

  return {
    width: evenCeil(right - left),
    height: evenCeil(bottom - top),
    rings: rings.map((ring, index) => ({ points: ring.arrow.points.map(shift), badge: shift(ring.badge), note: notes[index], box: { anchor: boxes[index].anchor, textX: roundCoordinate(boxes[index].textX - left), top: roundCoordinate(boxes[index].top - top) } })),
    hub: { title: hubTitle, x: origin[0], top: roundCoordinate(origin[1] - hubHeight / 2), badgeSize },
    key: [radius, centerDistance, left, top],
  };
}

const outlinePath = (points) => `M${points.map((point) => point.join(" ")).join("L")}Z`;

// Each ring passes over the next at both of their crossings (0 over 1, 1 over 2, 2 over 0): no two rings link, yet the
// three cannot come apart. A ring is cut by the ring above it plus the gap, and carries that ring's shade beside the cut.
export function BorromeanRingsBody({ layout: l, hub, icons, options = {} }) {
  const theme = useTheme(), geometry = styleGeometry(options);
  const colors = itemColors(3, { colors: "palette", palette: options.palette || theme.colors.palette });
  const paths = l.rings.map((ring) => outlinePath(ring.points));
  const above = (index) => (index + 2) % 3;
  const maskId = (index) => scopedId("borromean-under", [...l.key, index]);
  const clipId = (index) => scopedId("borromean-ring", [...l.key, index]);
  const shaded = theme.mode !== "dark";
  const badgeHalf = l.hub.badgeSize / 2;
  return <g>
    <defs>
      {paths.map((path, index) => <mask key={`m${index}`} id={maskId(index)} maskUnits="userSpaceOnUse" x={0} y={0} width={l.width} height={l.height}>
        <rect width={l.width} height={l.height} fill="white" />
        <path d={paths[above(index)]} fill="black" stroke="black" strokeWidth={RING.gap * 2} strokeLinejoin="round" />
      </mask>)}
      {paths.map((path, index) => <clipPath key={`c${index}`} id={clipId(index)}><path d={path} /></clipPath>)}
    </defs>
    {paths.map((path, index) => <g key={index} mask={`url(#${maskId(index)})`}>
      <path d={path} fill={mixHex(colors[index], theme.colors.surface, RING.fillMix)} />
      {shaded && <g clipPath={`url(#${clipId(index)})`}>
        <path d={paths[above(index)]} fill="none" stroke={theme.colors.strong} strokeOpacity={RING.shadeOpacity} strokeWidth={(RING.gap + RING.shade) * 2} strokeLinejoin="round" />
      </g>}
    </g>)}
    {l.rings.map((ring, index) => <Badge key={index} icon={icons[index]} size={BADGE.size} x={roundCoordinate(ring.badge[0] - badgeHalf)} y={roundCoordinate(ring.badge[1] - badgeHalf)} color={colors[index]} shape={geometry.iconShape} radius={geometry.iconRadius} shell={geometry.shell} />)}
    <Badge icon={hub.icon} size={BADGE.size} x={roundCoordinate(l.hub.x - badgeHalf)} y={l.hub.top} shape={geometry.iconShape} radius={geometry.iconRadius} shell={geometry.shell} />
    <TextLines textLines={l.hub.title} x={l.hub.x} y={l.hub.top + l.hub.badgeSize + HUB.badgeGap} anchor="middle" textColor={theme.colors.strong} />
    {l.rings.map((ring, index) => <TitleBlock key={index} titleBlock={ring.note} x={ring.box.textX} y={ring.box.top} anchor={ring.box.anchor} />)}
  </g>;
}
