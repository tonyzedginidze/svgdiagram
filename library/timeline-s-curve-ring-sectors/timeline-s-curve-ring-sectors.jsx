import React from "react";
import {
  Badge, CALLOUT_MARKER, Callout, SolidShadow, StyleSolid, Surface, TITLE_BLOCK_STYLE, TYPE_SCALE, TextFitError, TextLines, accentTint, badgeDimensions,
  castShadow, contactShadow, cylinderFaces, evenCeil, floorCirclePoint, intersectParts, isometricProjection, markerExtent, measureCallout, measureLines, rampColors,
  ringSectorFaces, roundCoordinate, styleGeometry, styleText, unionParts, useTheme, visibleParts, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// The floor seen from above at a fixed tilt: a floor circle of radius r shows r across and TILT times r tall on the page,
// so the S keeps its true curvature while the band's walls and the hubs' rims show their thickness.
const TILT = 0.76;
const UNIT = Object.freeze({ unitX: Math.SQRT1_2, unitY: TILT * Math.SQRT1_2, unitZ: 1 });
// The band: its width across, its wall height, the floor angle every step's sector takes round its hub (gap included),
// the straight gap cut through the band between neighbouring sectors, measured on the centerline, and how far the band
// may move out from its hub, in steps, until every step number fits its sector.
const BAND = Object.freeze({ width: 80, height: 22, sweep: 58, gap: 8, step: 4, maxGrowth: 64 });
// The floor angle from the first hub to the second. Both arcs have the same centerline radius, half the distance between
// the hubs, so they touch on this line with a common tangent and the band reverses its turn there without a kink.
const INFLECTION = 45;
// The raised hubs: a tinted plinth and a lighter cap set in from its rim by the ledge, the floor gap between the plinth
// and the band, the clear room round the cap's content, the phase name's wrap width, the icon badge and its gap above
// the name.
const HUB = Object.freeze({ height: 22, capHeight: 9, ledge: 7, clearance: 14, pad: 6, labelWidth: 104, badge: "md", iconGap: 5 });
// Step numbers on the sectors' top faces, and the clear room kept round each inside its face.
const NUMBER = Object.freeze({ style: TYPE_SCALE.display, pad: 4 });
// Step notes: their wrap width, the leader lengths tried from shortest, the turns tried away from the sector's own
// outward direction in degrees, the clear room kept round a note, and the band a leader keeps clear of other parts.
const NOTE = Object.freeze({ maxWidth: 176, reaches: [16, 26, 38, 52, 68, 86, 108], turns: [0, 15, -15, 30, -30, 45, -45, 60, -60], clearance: 6, leaderWidth: 4 });
const ARC_STEP = 7.5;
const CONTACT_SPREAD = 2;

const toRadians = (degrees) => (degrees * Math.PI) / 180;
const depthOf = ([u, v]) => u + v;
const boxPolygon = ({ left, top, right, bottom }) => [[left, top], [right, top], [right, bottom], [left, bottom]];
const grown = (box, by) => ({ left: box.left - by, top: box.top - by, right: box.right + by, bottom: box.bottom + by });

function boundsOf(points) {
  const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
}

const obstacle = (points) => ({ points, box: boundsOf(points) });
const boxesTouch = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

function hits(polygon, obstacles) {
  const box = boundsOf(polygon);
  return obstacles.some((other) => boxesTouch(box, other.box) && intersectParts(polygon, other.points).length > 0);
}

function segmentPolygon([ax, ay], [bx, by], width) {
  const length = Math.hypot(bx - ax, by - ay), nx = (-(by - ay) / length) * (width / 2), ny = ((bx - ax) / length) * (width / 2);
  return [[ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny], [ax - nx, ay - ny]];
}

function arcAngles(from, to) {
  const angles = [from];
  for (let index = Math.floor(from / ARC_STEP) + 1; index * ARC_STEP < to; index += 1) angles.push(index * ARC_STEP);
  return [...angles, to];
}

// A sector's floor footprint as convex quads between neighbouring arc samples, so the kit's shadows, which take convex
// footprints, follow the curved band.
function sectorQuads(center, inner, outer, startAngle, endAngle) {
  const angles = arcAngles(startAngle, endAngle);
  return angles.slice(1).map((angle, index) => [
    floorCirclePoint(center, outer, angles[index]), floorCirclePoint(center, outer, angle),
    floorCirclePoint(center, inner, angle), floorCirclePoint(center, inner, angles[index]),
  ]);
}

const circlePoints = (center, radius) => Array.from({ length: 360 / ARC_STEP }, (_, index) => floorCirclePoint(center, radius, index * ARC_STEP));
const outerRings = (polygons) => unionParts(polygons).map((rings) => rings[0]);

// Each step's sector: the arc of its phase, and its floor angles. The first phase runs toward the inflection, so its last
// step meets the second phase's first step across the gap cut on the line between the hubs.
function placeSectors(steps, counts, centers, radius) {
  const gapAngle = (BAND.gap / radius) * (180 / Math.PI);
  return steps.map((step, index) => {
    const phase = index < counts[0] ? 0 : 1;
    const from = phase === 0 ? INFLECTION + (counts[0] - 1 - index) * BAND.sweep : INFLECTION + 180 + (index - counts[0]) * BAND.sweep;
    const startAngle = from + gapAngle / 2, endAngle = from + BAND.sweep - gapAngle / 2;
    return { index, phase, order: phase === 0 ? index : index - counts[0], center: centers[phase], startAngle, endAngle, middle: (startAngle + endAngle) / 2 };
  });
}

export function layoutSCurveTimeline({ phases, steps }, measureText, options) {
  const geometry = styleGeometry(options), nameStyle = styleText(options).title;
  const { badgeSize } = badgeDimensions(HUB.badge);
  const hubContents = phases.map((phase) => {
    const name = wrapLines(phase.name, { style: nameStyle, maxWidth: HUB.labelWidth * geometry.textScale, wordCap: Infinity, measureText });
    return { name, width: Math.max(badgeSize, name.width), height: badgeSize + HUB.iconGap + name.height };
  });
  const capRadius = Math.ceil(Math.max(...hubContents.map((content) => Math.hypot(content.width / 2 + HUB.pad, (content.height / 2 + HUB.pad) / TILT))));
  const hubRadius = capRadius + HUB.ledge;
  const counts = phases.map((phase) => steps.filter((step) => step.group === phase.name).length);
  const numbers = steps.map((_, index) => measureLines([String(index + 1).padStart(2, "0")], { style: NUMBER.style, measureText }));
  const band = (inner) => {
    const outer = inner + BAND.width, radius = inner + BAND.width / 2;
    const centers = [[0, 0], floorCirclePoint([0, 0], radius * 2, INFLECTION)];
    return { inner, outer, radius, centers, sectors: placeSectors(steps, counts, centers, radius) };
  };
  const numberAt = (project, { inner, outer, radius }, sector) => {
    const faces = ringSectorFaces(project, [...sector.center, 0], inner, outer, sector.startAngle, sector.endAngle, BAND.height);
    if (!faces) throw new Error("A step sector is too thin to draw");
    const [x, y] = project([...floorCirclePoint(sector.center, radius, sector.middle), BAND.height]), number = numbers[sector.index];
    const box = { left: x - number.width / 2 - NUMBER.pad, right: x + number.width / 2 + NUMBER.pad, top: y - number.height / 2 - NUMBER.pad, bottom: y + number.height / 2 + NUMBER.pad };
    return { faces, fits: visibleParts(boxPolygon(box), [faces.top]).length === 0, number: { lines: number, x, y: roundCoordinate(y - number.height / 2) } };
  };
  const sketch = isometricProjection({ x: 0, y: 0, ...UNIT });
  let growth = 0, ring = band(hubRadius + HUB.clearance);
  while (!ring.sectors.every((sector) => numberAt(sketch, ring, sector).fits)) {
    growth += BAND.step;
    if (growth > BAND.maxGrowth) throw new Error("The step numbers do not fit their sectors");
    ring = band(hubRadius + HUB.clearance + growth);
  }
  const { inner, outer, centers, sectors } = ring;
  const notes = steps.map((step) => {
    const maxWidth = NOTE.maxWidth * geometry.textScale;
    const wordCap = Math.max(maxWidth, wordFitWidth(step.description, TITLE_BLOCK_STYLE.description, { maxWidth, wordCap: Infinity, measureText }),
      wordFitWidth(step.title, TITLE_BLOCK_STYLE.title, { maxWidth, wordCap: Infinity, measureText }));
    return measureCallout({ title: step.title, description: step.description }, { maxWidth, wordCap, measureText });
  });
  const markerReach = markerExtent(CALLOUT_MARKER.size);

  const place = (project) => {
    const solids = sectors.map((sector) => {
      const { faces, number } = numberAt(project, ring, sector);
      return { ...sector, kind: "sector", faces, number, depth: depthOf(floorCirclePoint(sector.center, ring.radius, sector.middle)) };
    });
    const hubs = centers.map((center, phase) => {
      const [x, y] = project([...center, HUB.height + HUB.capHeight]), content = hubContents[phase];
      const top = roundCoordinate(y - content.height / 2);
      return {
        kind: "hub", phase, depth: depthOf(center),
        base: cylinderFaces(project, [...center, 0], hubRadius, HUB.height),
        cap: cylinderFaces(project, [...center, HUB.height], capRadius, HUB.capHeight),
        badge: { x: roundCoordinate(x - badgeSize / 2), y: top },
        name: { lines: content.name, x, y: top + badgeSize + HUB.iconGap },
      };
    });

    const bandQuads = sectors.flatMap((sector) => sectorQuads(sector.center, inner, outer, sector.startAngle, sector.endAngle));
    const shadows = [
      ...outerRings(bandQuads.map((quad) => castShadow(project, quad, 0, BAND.height))).map((points) => ({ kind: "cast", points })),
      ...centers.map((center) => ({ kind: "cast", points: castShadow(project, circlePoints(center, hubRadius), 0, HUB.height + HUB.capHeight) })),
      ...outerRings(bandQuads.map((quad) => contactShadow(project, quad, 0, CONTACT_SPREAD))).map((points) => ({ kind: "contact", points })),
      ...centers.map((center) => ({ kind: "contact", points: contactShadow(project, circlePoints(center, hubRadius), 0, CONTACT_SPREAD) })),
    ];

    const faceObstacles = (except) => [
      ...solids.filter((solid) => solid.index !== except).flatMap((solid) => [solid.faces.top, ...solid.faces.sides.map((side) => side.points)]),
      ...hubs.flatMap((hub) => [hub.base.top, ...hub.base.sides.map((side) => side.points), hub.cap.top, ...hub.cap.sides.map((side) => side.points)]),
    ].map(obstacle);

    // Each note's anchor sits where its sector's outer rim meets the page: the foot of the wall where the wall faces the
    // viewer, the top edge where it turns away.
    const anchors = solids.map((solid) => {
      const rim = floorCirclePoint(solid.center, outer, solid.middle);
      const [cx, cy] = project([...solid.center, 0]), [rx, ry] = project([...rim, 0]);
      const length = Math.hypot(rx - cx, ry - cy), direction = [(rx - cx) / length, (ry - cy) / length];
      const [x, y] = project([...rim, direction[1] > 0 ? 0 : BAND.height]);
      return { x, y, direction };
    });
    const markerBox = ({ x, y }) => ({ left: x - markerReach, top: y - markerReach, right: x + markerReach, bottom: y + markerReach });
    const allFaces = faceObstacles(null);
    const shadowObstacles = shadows.map((shadow) => obstacle(shadow.points));
    const placed = [];
    const labels = solids.map((solid) => {
      const anchor = anchors[solid.index], callout = notes[solid.index];
      const otherMarkers = anchors.filter((_, index) => index !== solid.index).map((other) => obstacle(boxPolygon(grown(markerBox(other), NOTE.clearance))));
      const leaderObstacles = [...faceObstacles(solid.index), ...otherMarkers, ...placed.map((label) => obstacle(boxPolygon(label.box)))];
      const boxObstacles = [...allFaces, ...shadowObstacles, ...otherMarkers, ...placed.flatMap((label) => [obstacle(boxPolygon(label.box)), obstacle(label.leader)])];
      for (const reach of NOTE.reaches) {
        for (const turn of NOTE.turns) {
          const [dx, dy] = anchor.direction, cos = Math.cos(toRadians(turn)), sin = Math.sin(toRadians(turn));
          const direction = [dx * cos - dy * sin, dx * sin + dy * cos];
          const start = [anchor.x + direction[0] * markerReach, anchor.y + direction[1] * markerReach];
          const end = [roundCoordinate(anchor.x + direction[0] * (markerReach + reach)), roundCoordinate(anchor.y + direction[1] * (markerReach + reach))];
          const side = direction[0] >= 0 ? "right" : "left";
          const y = roundCoordinate(end[1] - callout.lineY);
          const box = side === "right"
            ? { left: end[0], top: y, right: end[0] + callout.width, bottom: y + callout.height }
            : { left: end[0] - callout.width, top: y, right: end[0], bottom: y + callout.height };
          const leader = segmentPolygon(start, end, NOTE.leaderWidth);
          if (hits(boxPolygon(grown(box, NOTE.clearance)), boxObstacles) || hits(leader, leaderObstacles)) continue;
          const label = { index: solid.index, callout, side, x: end[0], y, anchorX: anchor.x, anchorY: anchor.y, box, leader };
          placed.push(label);
          return label;
        }
      }
      throw new TextFitError(`The note of step "${steps[solid.index].title}" has no clear room beside its sector; shorten the step descriptions`);
    });

    return {
      shadows,
      solids: [...solids, ...hubs].sort((a, b) => a.depth - b.depth),
      labels,
      markers: anchors.map(markerBox),
    };
  };

  const ink = (scene) => [
    ...scene.shadows.flatMap((shadow) => shadow.points),
    ...scene.solids.flatMap((solid) => (solid.kind === "sector"
      ? [...solid.faces.top, ...solid.faces.sides.flatMap((side) => side.points)]
      : [...solid.base.top, ...solid.base.sides.flatMap((side) => side.points), ...solid.cap.top])),
    ...scene.labels.flatMap((label) => boxPolygon(label.box)),
    ...scene.markers.flatMap(boxPolygon),
  ];
  const draft = boundsOf(ink(place(sketch)));
  const pad = geometry.padding;
  return {
    width: evenCeil(draft.right - draft.left + pad * 2),
    height: evenCeil(draft.bottom - draft.top + pad * 2),
    geometry,
    counts,
    phases,
    ...place(isometricProjection({ x: Math.ceil(pad - draft.left), y: Math.ceil(pad - draft.top), ...UNIT })),
  };
}

// Text on a face reads its ink inside that face's own contrast context.
function FaceLabel({ lines, x, y }) {
  const { colors } = useTheme();
  return <TextLines textLines={lines} x={x} y={y} anchor="middle" textColor={colors.strong} />;
}

function HubContent({ hub, icon, color }) {
  return <g>
    <Badge icon={icon} x={hub.badge.x} y={hub.badge.y} size={HUB.badge} radius="full" color={color} />
    <FaceLabel lines={hub.name.lines} x={hub.name.x} y={hub.name.y} />
  </g>;
}

export function SCurveTimelineBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accents = options.accents;
  const ramps = layout.counts.map((count, phase) => rampColors(accents[phase], count, { faintest: 0.42, theme }));
  const stepColor = (solid) => ramps[solid.phase][solid.order];
  const colorOf = Object.fromEntries(layout.solids.filter((solid) => solid.kind === "sector").map((solid) => [solid.index, stepColor(solid)]));
  const paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" />
    {layout.shadows.map((shadow, index) => <SolidShadow key={index} kind={shadow.kind} points={shadow.points} />)}
    {layout.solids.map((solid) => (solid.kind === "sector"
      ? <StyleSolid key={`step-${solid.index}`} faces={solid.faces} color={colorOf[solid.index]} treatment={paint}
        labels={{ top: <FaceLabel lines={solid.number.lines} x={solid.number.x} y={solid.number.y} /> }} />
      : <g key={`hub-${solid.phase}`}>
        <StyleSolid faces={solid.base} color={accentTint(accents[solid.phase], theme)} treatment={paint} />
        <StyleSolid faces={solid.cap} color={colors.edge} treatment={paint}
          labels={{ top: <HubContent hub={solid} icon={layout.phases[solid.phase].icon} color={accents[solid.phase]} /> }} />
      </g>))}
    {layout.labels.map((label) => (
      <Callout key={label.index} callout={label.callout} x={label.x} y={label.y} side={label.side} anchorX={label.anchorX} anchorY={label.anchorY} marker color={colorOf[label.index]} />
    ))}
  </g>;
}
