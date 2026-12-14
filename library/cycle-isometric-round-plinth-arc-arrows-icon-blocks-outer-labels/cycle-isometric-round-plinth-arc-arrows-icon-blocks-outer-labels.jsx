import React from "react";
import {
  BADGE_SIZES,
  Badge,
  SOLID_FACE_RADIUS,
  SolidShadow,
  StyleShape,
  StyleSolid,
  Surface,
  TextLines,
  TitleBlock,
  boxFaces,
  boxesOverlap,
  castShadow,
  contactShadow,
  cylinderFaces,
  evenAngles,
  evenCeil,
  flatFaceTransform,
  floorCirclePoint,
  isometricProjection,
  mixHex,
  placeRadialLabel,
  ringSectorFaces,
  roundCoordinate,
  seriesColors,
  shadowFootprint,
  styleGeometry,
  styleText,
  useTheme,
  visibleParts,
  wrapLines,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Equal stage blocks stand evenly around a round plinth, the first at the back, in clockwise cycle order; a raised
// arc channel runs from each block to the next and carries a painted head pointing on, so the floor itself reads the
// loop's direction. An optional low hub dais in the middle carries the loop's name upright on its top, and every
// stage's title and description stand upright outside the plinth beside its block.
const BLOCK = Object.freeze({
  // The roof icon and the clear floor margin around it, which set the block's square footprint.
  badge: "sm",
  roofMargin: 7,
  // How tall a block stands, and how far its stage color moves toward the theme's surface.
  height: 30,
  pastel: 0.4,
  // How far a block's contact shadow spreads past its footprint.
  contactSpread: 3,
});
const CHANNEL = Object.freeze({
  // Width of an arc channel on the floor and how high it stands.
  width: 16,
  height: 6,
  // Clear floor between a block and the channel ends beside it, past the block's half diagonal: the farthest its corner
  // reaches along the ring.
  gap: 6,
  // The shortest arc a channel runs between its blocks, so its direction always shows.
  minArc: 60,
  // How far a channel's stage color moves toward the theme's surface.
  pastel: 0.62,
});
// The head painted on each channel's top: its length along the arc, half its width, its inset from the channel's end,
// and how far its stage color moves toward the theme's surface (deeper than the channel).
const HEAD = Object.freeze({ length: 18, halfWidth: 6, inset: 4, pastel: 0.15 });
// The plinth's thickness and its margin past every block, channel and shadow on its top.
const PLINTH = Object.freeze({ height: 14, margin: 12 });
// The hub dais: its name's normal wrap width on top and its padding inside
// the top's ellipse, how high the dais stands, and how far its neutral color moves from the theme's edge toward the surface.
const HUB = Object.freeze({ textWidth: 112, padX: 8, padY: 4, height: 12, pastel: 0.55 });
// Normal wrap width of a stage's title and description outside the plinth.
const LABEL = Object.freeze({ width: 140 });
// The smallest ring radius tried, and the step it grows by until every part clears.
const RING = Object.freeze({ minRadius: 96, step: 4 });
// Degrees a channel's end steps back from the next block until a nearer solid no longer covers its head.
const HEAD_CLEAR_STEP = 1;
// The share of a part's area that must stay in view: the rest is rounding at shared edges.
const VISIBLE_SHARE = 0.995;
const SLOPE = 1 / Math.sqrt(3);
// Page y times this maps the floor's projected ellipses back to circles, where radial label placement works.
const ROUND = Math.sqrt(3);
// Spacing of the discs that cover the plinth's silhouette in that circular space.
const DISC_STEP = 3;
const DEGREES = 180 / Math.PI;
const UNIT = Object.freeze({ unitX: 1, unitY: SLOPE, unitZ: 1 });

const square = ([u, v], side) => [[u - side / 2, v - side / 2], [u + side / 2, v - side / 2], [u + side / 2, v + side / 2], [u - side / 2, v + side / 2]];
const circle = (center, radius) => evenAngles(24).map((angle) => floorCirclePoint(center, radius, angle));
const facesOf = (faces) => [faces.top, ...(faces.sides ? faces.sides.map((side) => side.points) : [faces.left, faces.right])];
const ringArea = (ring) => Math.abs(ring.reduce((sum, [x, y], index) => {
  const [nextX, nextY] = ring[(index + 1) % ring.length];
  return sum + x * nextY - nextX * y;
}, 0)) / 2;
const partsArea = (parts) => parts.reduce((sum, [outer, ...holes]) => sum + ringArea(outer) - holes.reduce((total, hole) => total + ringArea(hole), 0), 0);
// Whether covers leave a polygon in view.
const inView = (polygon, covers) => !covers.length || partsArea(visibleParts(polygon, covers)) >= ringArea(polygon) * VISIBLE_SHARE;
// How near the viewer a floor footprint's nearest point stands: solids paint from the farthest nearest point forward.
const nearness = (footprint) => Math.max(...footprint.map(([u, v]) => u + v));
const arcPoints = (radius, from, to) => {
  const steps = Math.max(2, Math.ceil(to - from));
  return Array.from({ length: steps + 1 }, (_, index) => floorCirclePoint([0, 0], radius, from + ((to - from) * index) / steps));
};
// The angle a chord of length spans on a circle of radius.
const chordAngle = (length, radius) => 2 * Math.asin(Math.min(1, length / (2 * radius))) * DEGREES;

export function layoutRoundPlinth(p, measureText, options) {
  const text = styleText(options),
    geometry = styleGeometry(options),
    pad = geometry.padding,
    gap = geometry.gap,
    badgeSize = BADGE_SIZES[BLOCK.badge].badgeSize,
    side = evenCeil(badgeSize + BLOCK.roofMargin * 2),
    labels = p.stages.map((stage) => wrapTitleBlock(stage, { maxWidth: LABEL.width, wordCap: Infinity, measureText, style: text })),
    hub = p.center === undefined ? undefined : measureHub(p.center, text, measureText),
    angles = evenAngles(p.stages.length),
    span = 360 / p.stages.length,
    draft = isometricProjection({ x: 0, y: 0, ...UNIT });
  let radius = evenCeil(Math.max(RING.minRadius, hub ? hub.radius + side / Math.SQRT2 + CHANNEL.gap : 0));
  let arranged = arrange(radius);
  while (!arranged) {
    radius += RING.step;
    arranged = arrange(radius);
  }

  // Every part at this ring radius, or null when a channel is too short to show its direction, a nearer solid covers a
  // head, the hub covers anything behind it, or two stage labels touch.
  function arrange(ringRadius, project = draft) {
    const startClear = chordAngle(side / Math.SQRT2 + CHANNEL.gap, ringRadius);
    for (let endClear = startClear; ringRadius * (span - startClear - endClear) / DEGREES >= CHANNEL.minArc; endClear += HEAD_CLEAR_STEP) {
      const scene = build(ringRadius, startClear, endClear, project);
      if (!scene.heads.every((head) => inView(head.points, scene.coversAfter(head.order)))) continue;
      if (scene.hub && !scene.behindHub.every((polygon) => inView(polygon, scene.hub.covers))) return null;
      const placed = placeLabels(scene, project);
      if (placed.some((box, index) => placed.slice(index + 1).some((other) => boxesOverlap(box, other, gap)))) return null;
      return { ...scene, labels: placed };
    }
    return null;
  }

  function build(ringRadius, startClear, endClear, project) {
    const blocks = angles.map((angle, index) => {
        const footprint = square(floorCirclePoint([0, 0], ringRadius, angle), side);
        return { kind: "block", index, angle, footprint, near: nearness(footprint), faces: boxFaces(project, [footprint[0][0], footprint[0][1], 0], [side, side, BLOCK.height]) };
      }),
      inner = ringRadius - CHANNEL.width / 2,
      outer = ringRadius + CHANNEL.width / 2,
      channels = angles.map((angle, index) => {
        const start = angle + startClear, end = angle + span - endClear;
        return { kind: "channel", index, start, end, near: nearness(arcPoints(outer, start, end)), faces: ringSectorFaces(project, [0, 0, 0], inner, outer, start, end, CHANNEL.height) };
      }),
      hubSolid = hub && {
        kind: "hub",
        near: nearness(circle([0, 0], hub.radius)),
        faces: cylinderFaces(project, [0, 0, 0], hub.radius, hub.height),
      },
      solids = [...blocks, ...channels, ...(hubSolid ? [hubSolid] : [])].sort((a, b) => a.near - b.near).map((solid, order) => ({ ...solid, order })),
      heads = solids.filter((solid) => solid.kind === "channel").map((channel) => {
        const tip = channel.end - chordAngle(HEAD.inset, ringRadius), base = tip - chordAngle(HEAD.length, ringRadius);
        return {
          index: channel.index,
          order: channel.order,
          points: [floorCirclePoint([0, 0], ringRadius - HEAD.halfWidth, base), floorCirclePoint([0, 0], ringRadius, tip), floorCirclePoint([0, 0], ringRadius + HEAD.halfWidth, base)].map(([u, v]) => project([u, v, CHANNEL.height])),
        };
      }),
      placedHub = hubSolid && solids.find((solid) => solid.kind === "hub");
    return {
      ringRadius,
      blocks,
      solids,
      heads,
      coversAfter: (order) => solids.filter((solid) => solid.order > order).flatMap((solid) => facesOf(solid.faces)),
      hub: placedHub && { ...placedHub, covers: facesOf(placedHub.faces) },
      behindHub: placedHub ? solids.filter((solid) => solid.order < placedHub.order).flatMap((solid) => facesOf(solid.faces)) : [],
    };
  }

  // The plinth's radius: past every block corner, channel edge and cast shadow by the margin.
  function plinthRadius(scene) {
    const reach = scene.blocks.flatMap((block) => [...block.footprint, ...shadowFootprint(draft, block.footprint, BLOCK.height)]);
    const hubReach = hub ? shadowFootprint(draft, circle([0, 0], hub.radius), hub.height) : [];
    return evenCeil(Math.max(scene.ringRadius + CHANNEL.width / 2, ...[...reach, ...hubReach].map(([u, v]) => Math.hypot(u, v))) + PLINTH.margin);
  }

  // Stage labels pushed out from their blocks until they clear the plinth and every block, placed where the floor's
  // ellipses are circles (page y times ROUND) and mapped back to the page.
  function placeLabels(scene, project) {
    const plinth = plinthRadius(scene),
      [cx, cy] = project([0, 0, 0]),
      halfWidth = plinth * Math.SQRT2,
      discs = Array.from({ length: Math.ceil((PLINTH.height * ROUND) / DISC_STEP) + 1 }, (_, index) => ({
        x: cx,
        y: Math.min(cy + PLINTH.height, cy + (index * DISC_STEP) / ROUND) * ROUND,
        radius: halfWidth + gap,
      })),
      blockDiscs = scene.blocks.map((block) => {
        const points = facesOf(block.faces).flat().map(([x, y]) => [x, y * ROUND]),
          xs = points.map(([x]) => x), ys = points.map(([, y]) => y),
          x = (Math.min(...xs) + Math.max(...xs)) / 2, y = (Math.min(...ys) + Math.max(...ys)) / 2;
        return { x, y, radius: Math.max(...points.map(([px, py]) => Math.hypot(px - x, py - y))) + gap / 2 };
      }),
      all = [...discs, ...blockDiscs];
    return scene.blocks.map((block, index) => {
      const label = labels[index],
        box = placeRadialLabel({ x: blockDiscs[index].x, y: blockDiscs[index].y, angle: block.angle, offset: 0, width: label.width, height: label.height * ROUND, discs: all });
      return { anchor: box.anchor, textX: box.textX, left: box.left, right: box.right, top: roundCoordinate(box.top / ROUND), bottom: roundCoordinate(box.top / ROUND + label.height) };
    });
  }

  function frame(scene, project) {
    const plinth = plinthRadius(scene);
    return {
      plinth: cylinderFaces(project, [0, 0, -PLINTH.height], plinth, PLINTH.height),
      shadows: [
        ...scene.blocks.flatMap((block) => [
          { kind: "cast", points: castShadow(project, block.footprint, 0, BLOCK.height) },
          { kind: "contact", points: contactShadow(project, block.footprint, 0, BLOCK.contactSpread) },
        ]),
        ...(hub ? [{ kind: "cast", points: castShadow(project, circle([0, 0], hub.radius), 0, hub.height) }] : []),
      ],
    };
  }

  const draftFrame = frame(arranged, draft),
    points = [
      ...facesOf(draftFrame.plinth).flat(),
      ...arranged.solids.flatMap((solid) => facesOf(solid.faces).flat()),
      ...arranged.labels.flatMap((box) => [[box.left, box.top], [box.right, box.bottom]]),
    ],
    minX = Math.min(...points.map(([x]) => x)),
    minY = Math.min(...points.map(([, y]) => y)),
    maxX = Math.max(...points.map(([x]) => x)),
    maxY = Math.max(...points.map(([, y]) => y)),
    // Whole-pixel offsets move every projected point exactly, so the arrangement found in draft holds in place.
    project = isometricProjection({ x: Math.ceil(pad - minX), y: Math.ceil(pad - minY), ...UNIT }),
    scene = arrange(radius, project);
  if (!scene) throw new Error("The ring arrangement changed when moved into place");
  return {
    width: evenCeil(Math.ceil(pad - minX) + maxX + pad),
    height: evenCeil(Math.ceil(pad - minY) + maxY + pad),
    count: p.stages.length,
    geometry,
    ...frame(scene, project),
    solids: scene.solids.map((solid) => ({
      ...solid,
      ...(solid.kind === "block" && { roof: { transform: flatFaceTransform(project, [solid.footprint[0][0], solid.footprint[0][1], BLOCK.height]), offset: roundCoordinate((side - badgeSize) / 2) } }),
      ...(solid.kind === "hub" && { name: placeHubName(hub, project) }),
    })),
    heads: scene.heads,
    labels: scene.labels.map((box, index) => ({ ...box, titleBlock: labels[index] })),
  };
}

// The hub dais around its name: the smallest disc whose top ellipse holds the name and its padding.
function measureHub(center, text, measureText) {
  const name = wrapLines(center, { style: text.title, maxWidth: HUB.textWidth, wordCap: Infinity, measureText }),
    halfWidth = Math.hypot(name.width / 2 + HUB.padX, (name.height / 2 + HUB.padY) * ROUND);
  return { name, radius: evenCeil(halfWidth / Math.SQRT2), height: HUB.height };
}

function placeHubName(hub, project) {
  const [x, y] = project([0, 0, hub.height]);
  return { textLines: hub.name, x, y: roundCoordinate(y - hub.name.height / 2) };
}

export function RoundPlinthBody({ stages, layout, options }) {
  const theme = useTheme(),
    colors = seriesColors(layout.count, { palette: options.palette || theme.colors.palette, theme }),
    paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } },
    paintOf = (solid) => {
      if (solid.kind === "hub") return mixHex(theme.colors.edge, theme.colors.surface, HUB.pastel);
      return mixHex(colors[solid.index], theme.colors.surface, solid.kind === "block" ? BLOCK.pastel : CHANNEL.pastel);
    },
    labelsOf = (solid) => {
      if (solid.kind === "block") {
        return {
          top: (
            <g transform={solid.roof.transform}>
              <Badge icon={stages[solid.index].icon} size={BLOCK.badge} x={solid.roof.offset} y={solid.roof.offset} color={colors[solid.index]} />
            </g>
          ),
        };
      }
      if (solid.kind === "hub") return { top: <TextLines textLines={solid.name.textLines} x={solid.name.x} y={solid.name.y} anchor="middle" /> };
      return {};
    };
  return (
    <g>
      <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
      <StyleSolid faces={layout.plinth} color={theme.colors.edge} treatment={paint} />
      {layout.shadows.map((shadow, index) => <SolidShadow key={index} kind={shadow.kind} points={shadow.points} />)}
      {layout.solids.map((solid, index) => (
        <g key={index}>
          <StyleSolid faces={solid.faces} color={paintOf(solid)} treatment={paint} labels={labelsOf(solid)} />
          {solid.kind === "channel" && (
            <StyleShape points={layout.heads.find((head) => head.index === solid.index).points} color={mixHex(colors[solid.index], theme.colors.surface, HEAD.pastel)} treatment={paint} radius={SOLID_FACE_RADIUS} />
          )}
        </g>
      ))}
      {layout.labels.map((label, index) => (
        <TitleBlock key={index} titleBlock={label.titleBlock} x={label.textX} y={label.top} anchor={label.anchor} />
      ))}
    </g>
  );
}
