import React from "react";
import {
  BADGE_SIZES, Badge, Callout, SolidShadow, StyleSolid, contactShadow, cylinderFaces, evenCeil, floorCirclePoint, isometricProjection, measureCallout,
  readableInk, ringSectorFaces, roundCoordinate, seriesColors, spreadLabels, styleGeometry, styleText, unionParts, useTheme,
} from "svgdiagram-ai/kit";

// Page pixels per grid unit: a floor radius of one unit spans one pixel across the page, and heights are in pixels.
const UNIT = Object.freeze({ unitX: Math.SQRT1_2, unitZ: 1 });
// The raised hub at the core: its floor radius, how far it rises above the innermost ring, and its icon badge, centered
// on the front wall the slot exposes. The radius keeps the badge inside the slot's mouth at the hub (radius × sin of the
// slot's half angle).
const HUB = Object.freeze({ radius: 52, rise: 30, badge: "lg" });
// Each level is a ring slab width units across; the outermost stands base px tall and each level inside it step px taller,
// so its riser shows all round the front.
const RING = Object.freeze({ width: 44, base: 30, step: 12 });
// The keyhole: a wedge cut from the front of the floor (floor angle 180) to the hub, halfAngle degrees to each side, so
// both walls face the viewer, the right one lit and the left one shaded. Each ring is drawn as a back piece (its top
// only: its walls there face away or sit inside the taller ring within) and two front pieces beside the slot; the back
// piece runs seam degrees under each front piece so their shared tops meet without a crack.
const SLOT = Object.freeze({ halfAngle: 35, seam: 6 });
// The contact shadow round the base, in floor units: the union of the hub's and of wedges at most step degrees wide
// that follow the cut solid, so the slot's floor stays clear but for the band along its walls.
const SHADOW = Object.freeze({ spread: 4, step: 7.5, hubSamples: 48 });
// The labels: columns gap px beside the solid, between px apart, wrapped to maxWidth (wordCap for one long word).
const LABEL = Object.freeze({ gap: 28, between: 14, maxWidth: 184, wordCap: 300 });
const INK_GUTTER = 8;

const bounds = (points) => {
  const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
};
const facePoints = (faces) => [faces.top, ...(faces.sides ?? []).map((side) => side.points)].flat();

function buildSolid(project, count) {
  const radius = (index) => HUB.radius + index * RING.width;
  const height = (index) => RING.base + (count - 1 - index) * RING.step;
  const hubHeight = height(0) + HUB.rise;
  const left = 180 + SLOT.halfAngle, right = 540 - SLOT.halfAngle;
  const rings = Array.from({ length: count }, (_, index) => {
    const inner = radius(index), outer = radius(index + 1), rise = height(index), middle = (inner + outer) / 2;
    const sector = (start, end) => ringSectorFaces(project, [0, 0, 0], inner, outer, start, end, rise);
    return {
      index,
      back: { top: sector(270 - SLOT.seam, 450 + SLOT.seam).top, sides: [] },
      front: [sector(left, 270), sector(450, right)],
      anchors: {
        left: project([...floorCirclePoint([0, 0], middle, left), rise / 2]),
        right: project([...floorCirclePoint([0, 0], middle, right), rise / 2]),
      },
    };
  });
  const hub = cylinderFaces(project, [0, 0, 0], HUB.radius, hubHeight);
  const wedges = Math.ceil((right - left) / SHADOW.step);
  const wedgeShadows = Array.from({ length: wedges }, (_, step) => {
    const from = left + ((right - left) * step) / wedges, to = left + ((right - left) * (step + 1)) / wedges;
    return contactShadow(project, [[0, 0], floorCirclePoint([0, 0], radius(count), from), floorCirclePoint([0, 0], radius(count), to)], 0, SHADOW.spread);
  });
  const hubFootprint = Array.from({ length: SHADOW.hubSamples }, (_, step) => floorCirclePoint([0, 0], HUB.radius, (360 * step) / SHADOW.hubSamples));
  const shadow = unionParts([contactShadow(project, hubFootprint, 0, SHADOW.spread), ...wedgeShadows]);
  if (shadow.length !== 1 || shadow[0].length !== 1) throw new Error("The keyhole solid's contact shadow must be one polygon without holes");
  const badgeCenter = project([...floorCirclePoint([0, 0], HUB.radius, 180), hubHeight / 2]);
  return {
    rings, hub,
    hubAnchor: project([0, 0, hubHeight]),
    badgeCenter,
    shadow: shadow[0][0].map((point) => point.map(roundCoordinate)),
  };
}

// The core and every level as a callout, alternating sides from the core outward: the core left, the first level right.
export function layoutKeyholeLevels({ hub, rings }, measureText, options = {}) {
  const style = styleText(options);
  const measure = ({ label, description }) => measureCallout(
    { title: label, ...(description !== undefined && { description }) },
    { maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText, style },
  );
  const flat = buildSolid(isometricProjection({ x: 0, y: 0, ...UNIT }), rings.length);
  const solid = bounds([...flat.shadow, ...facePoints(flat.hub), ...flat.rings.flatMap((ring) => [ring.back, ...ring.front].flatMap(facePoints))]);

  const labels = [
    { callout: measure(hub), side: "left", anchor: (built) => built.hubAnchor, color: 0 },
    ...rings.map((ring, index) => {
      const side = index % 2 === 0 ? "right" : "left";
      return { callout: measure(ring), side, anchor: (built) => built.rings[index].anchors[side], color: index + 1 };
    }),
  ];
  const sides = ["left", "right"].map((side) => labels.filter((label) => label.side === side));
  const stackHeight = (group) => group.reduce((sum, { callout }) => sum + callout.height + LABEL.between, -LABEL.between);
  const reach = (group) => Math.max(...group.map(({ callout }) => callout.width));

  const solidHeight = solid.bottom - solid.top;
  const bodyHeight = Math.max(solidHeight, ...sides.map(stackHeight));
  const shiftX = roundCoordinate(INK_GUTTER + reach(sides[0]) + LABEL.gap - solid.left);
  const shiftY = roundCoordinate((bodyHeight - solidHeight) / 2 - solid.top);
  const placed = buildSolid(isometricProjection({ x: shiftX, y: shiftY, ...UNIT }), rings.length);
  const columns = { left: roundCoordinate(solid.left + shiftX - LABEL.gap), right: roundCoordinate(solid.right + shiftX + LABEL.gap) };

  const callouts = sides.flatMap((group) => {
    const anchors = group.map((label) => label.anchor(placed));
    const tops = spreadLabels(
      group.map(({ callout }, index) => ({ center: anchors[index][1] - callout.lineY + callout.height / 2, height: callout.height })),
      { top: 0, bottom: bodyHeight, gap: LABEL.between },
    );
    return group.map((label, index) => ({ ...label, anchor: anchors[index], x: columns[label.side], y: tops[index] }));
  });

  return {
    rings: placed.rings, hub: placed.hub, shadow: placed.shadow, callouts,
    badge: { size: HUB.badge, x: roundCoordinate(placed.badgeCenter[0] - BADGE_SIZES[HUB.badge].badgeSize / 2), y: roundCoordinate(placed.badgeCenter[1] - BADGE_SIZES[HUB.badge].badgeSize / 2) },
    width: evenCeil(columns.right + reach(sides[1]) + INK_GUTTER),
    height: evenCeil(bodyHeight),
  };
}

// Painted back to front: the floor contact, the back tops from the outermost in (each taller ring covers the one outside
// it), the hub, then the front pieces from the innermost out (each lower ring covers the foot of the riser inside it).
export function KeyholeLevelsBody({ layout, hubIcon }) {
  const theme = useTheme(), { colors } = theme, ground = theme.grounds[0].background;
  const fills = seriesColors(layout.rings.length + 1, { palette: theme.options?.palette || colors.palette, theme });
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const leader = readableInk(colors.muted, colors.contrast, ground, 3);
  const outsideIn = [...layout.rings].reverse();
  return <g>
    <SolidShadow kind="contact" points={layout.shadow} />
    {outsideIn.map((ring) => <StyleSolid key={`back-${ring.index}`} faces={ring.back} color={fills[ring.index + 1]} treatment={paint} />)}
    <StyleSolid faces={layout.hub} color={fills[0]} treatment={paint} />
    {layout.rings.map((ring) => ring.front.map((faces, part) => (
      <StyleSolid key={`front-${ring.index}-${part}`} faces={faces} color={fills[ring.index + 1]} treatment={paint} />
    )))}
    <Badge icon={hubIcon} size={layout.badge.size} x={layout.badge.x} y={layout.badge.y} color={fills[0]} />
    {layout.callouts.map(({ callout, side, anchor, x, y }, index) => (
      <Callout key={index} callout={callout} x={x} y={y} side={side} anchorX={anchor[0]} anchorY={anchor[1]} marker color={leader} lineColor={leader} />
    ))}
  </g>;
}
