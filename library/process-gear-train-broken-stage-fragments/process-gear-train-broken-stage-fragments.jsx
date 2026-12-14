import React from "react";
import {
  Badge, BADGE_SIZES, STATUS_TONES, StyleSolid, TYPE_SCALE, TextLines, cylinderFaces, evenCeil, extrusionFaces, intersectParts, isometricProjection, measureBadgeLabel, mixHex,
  roundCoordinate, styleGeometry, styleText, unionParts, useTheme, visibleParts, wrapLines,
} from "svgdiagram-ai/kit";

// The floor is seen from straight ahead and above: a floor circle draws as an ellipse 0.6 as tall as wide, and height
// shortens to 0.8, a true orthographic view tilted about 37 degrees down.
const VIEW = Object.freeze({ unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * 0.6, unitZ: 0.8 });
// Every gear has teeth involute teeth around pitchRadius at the pressure angle (degrees), with standard addendum and
// dedendum in modules and backlash px of play per flank; the hub hole and the raised collar around it are fractions of
// the pitch radius; flanks take flankPoints above the base circle, arcs a point every roundStep degrees, and the hole
// and collar circles their own point counts.
const GEAR = Object.freeze({
  teeth: 10, pitchRadius: 80, pressure: 20, addendum: 1, dedendum: 1.25, backlash: 0.8, hole: 0.2, collar: 0.4,
  thickness: 22, collarHeight: 8, flankPoints: 1, roundStep: 22.5, holePoints: 16, collarPoints: 20, pastel: 0.06,
});
// The empty axle where the broken gear sat: a post this much narrower than the hub hole, standing this tall.
const AXLE = Object.freeze({ inset: 3, height: 46 });
// The broken gear splits along cracks starting in these tooth gaps; each crack zigzags out from the hole through the
// collar edge and a midpoint to the root, offset sideways by its jag px at each. Each fragment then slides burst px
// outward along its own middle, turns by turn degrees, and the group lies in front of the train, clearance px clear of
// every standing gear, moved forward in step px.
const BREAK = Object.freeze({
  gaps: [0, 4, 7],
  jags: [[2, -5, 6], [-3, 6, -5], [4, -4, 5]],
  bursts: [26, 20, 30], turns: [-14, 12, -8], clearance: 16, step: 2,
});
// Stage labels stand above the train in one column per gear, gutter px narrower than the gear pitch, gap px above the
// tallest solid; the failure reason sits top px below the fragments, at most width px wide beside its alert badge.
const LABEL = Object.freeze({ gutter: 16, gap: 18, badge: "sm", badgeGap: 8, titleGap: 2 });
const FAILURE = Object.freeze({ top: 18, width: 230, badge: "xs", badgeGap: 8 });

const DEGREE = Math.PI / 180;
const polar = (radius, angle) => [radius * Math.cos(angle), radius * Math.sin(angle)];
// Floor points are [across, depth]: across runs right on the page, depth toward the viewer.
const toFloor = ([across, depth]) => [(across + depth) * Math.SQRT1_2, (depth - across) * Math.SQRT1_2];
const arcAngles = (from, to) => {
  const count = Math.max(1, Math.ceil(Math.abs(to - from) / (GEAR.roundStep * DEGREE)));
  return Array.from({ length: count - 1 }, (_, index) => from + ((to - from) * (index + 1)) / count);
};

function gearRadii() {
  const module = (2 * GEAR.pitchRadius) / GEAR.teeth;
  const base = GEAR.pitchRadius * Math.cos(GEAR.pressure * DEGREE);
  return {
    pitch: GEAR.pitchRadius, base, tip: GEAR.pitchRadius + GEAR.addendum * module, root: GEAR.pitchRadius - GEAR.dedendum * module,
    hole: GEAR.pitchRadius * GEAR.hole, collar: GEAR.pitchRadius * GEAR.collar,
  };
}

// Half a tooth's angular width at a radius: the involute flank above the base circle, a radial flank below it.
function halfToothAngle(radius, radii) {
  const involute = (r) => {
    const angle = Math.acos(Math.min(1, radii.base / r));
    return Math.tan(angle) - angle;
  };
  return Math.PI / (2 * GEAR.teeth) + involute(radii.pitch) - involute(Math.max(radius, radii.base)) - GEAR.backlash / radius;
}

// One tooth's outline in angle order, from the gap center before it up to (not including) the gap center after it.
function toothOutline(center, radii) {
  const gap = Math.PI / GEAR.teeth;
  const from = Math.max(radii.root, radii.base);
  const flank = [radii.root, ...(radii.base > radii.root ? [radii.base] : []), ...Array.from({ length: GEAR.flankPoints }, (_, index) => from + ((radii.tip - from) * (index + 1)) / GEAR.flankPoints)];
  const rising = flank.map((radius) => polar(radius, center - halfToothAngle(radius, radii)));
  const falling = [...flank].reverse().map((radius) => polar(radius, center + halfToothAngle(radius, radii)));
  const rootFrom = center - halfToothAngle(radii.root, radii), rootTo = center + halfToothAngle(radii.root, radii);
  return [
    polar(radii.root, center - gap), ...arcAngles(center - gap, rootFrom).map((angle) => polar(radii.root, angle)),
    ...rising, polar(radii.tip, center), ...falling,
    ...arcAngles(rootTo, center + gap).map((angle) => polar(radii.root, angle)),
  ];
}

const toothCenter = (phase, tooth) => phase + (tooth * 2 * Math.PI) / GEAR.teeth;
const gapAngle = (phase, gap) => phase + ((gap + 0.5) * 2 * Math.PI) / GEAR.teeth;
const circleRing = (radius, count) => Array.from({ length: count }, (_, index) => polar(radius, (index * 2 * Math.PI) / count));

// The outline from one tooth gap's center to a later one's (gap indices may run past the tooth count).
function outlineBetween(phase, fromGap, toGap, radii) {
  return [
    ...Array.from({ length: toGap - fromGap }, (_, index) => toothOutline(toothCenter(phase, fromGap + 1 + index), radii)).flat(),
    polar(radii.root, gapAngle(phase, toGap)),
  ];
}

// A crack from the hole out to the root at a gap's center, inner end first: [hole, collar, middle, root] points.
function crackPoints(angle, jags, radii) {
  const middle = (radii.collar + radii.root) / 2;
  return [radii.hole, radii.collar, middle, radii.root].map((radius, index) => polar(radius, angle + (jags[index] ?? 0) / radius));
}

const angleOf = ([x, y]) => Math.atan2(y, x);
const unwrapAfter = (angle, after) => angle + 2 * Math.PI * Math.ceil((after - angle) / (2 * Math.PI) - 1e-9);

// The broken gear's fragments in gear-centered floor points: each gear piece with its collar piece.
function brokenPieces(phase, radii) {
  return BREAK.gaps.map((gap, index) => {
    const nextGap = BREAK.gaps[(index + 1) % BREAK.gaps.length] + (index + 1 === BREAK.gaps.length ? GEAR.teeth : 0);
    const first = crackPoints(gapAngle(phase, gap), BREAK.jags[index], radii);
    const second = crackPoints(gapAngle(phase, nextGap), BREAK.jags[(index + 1) % BREAK.jags.length], radii);
    const outline = outlineBetween(phase, gap, nextGap, radii).slice(1, -1);
    const collarFrom = angleOf(first[1]), collarTo = unwrapAfter(angleOf(second[1]), collarFrom);
    return {
      gear: [...first, ...outline, ...[...second].reverse(), ...holeArc(second[0], first[0], radii)],
      collar: [...first.slice(0, 2), ...arcAngles(collarFrom, collarTo).map((angle) => polar(radii.collar, angle)), ...second.slice(0, 2).reverse(), ...holeArc(second[0], first[0], radii)],
      middle: (angleOf(first[3]) + unwrapAfter(angleOf(second[3]), angleOf(first[3]))) / 2,
    };
  });
}

// The hole's edge running back from the second crack's inner end to the first's.
function holeArc(from, to, radii) {
  const start = angleOf(from), end = unwrapAfter(angleOf(to), start) - 2 * Math.PI;
  return arcAngles(start, end).map((angle) => polar(radii.hole, angle));
}

const centroid = (points) => [points.reduce((sum, [x]) => sum + x, 0) / points.length, points.reduce((sum, [, y]) => sum + y, 0) / points.length];
const turnAbout = ([cx, cy], angle) => ([x, y]) => [cx + (x - cx) * Math.cos(angle) - (y - cy) * Math.sin(angle), cy + (x - cx) * Math.sin(angle) + (y - cy) * Math.cos(angle)];
const moved = ([dx, dy]) => ([x, y]) => [x + dx, y + dy];

// The fragments scattered flat on the floor: each slid outward along its middle and turned about its own center.
function scatteredPieces(pieces) {
  return pieces.map((piece, index) => {
    const turn = turnAbout(centroid(piece.gear), BREAK.turns[index] * DEGREE), slide = moved(polar(BREAK.bursts[index], piece.middle));
    return { gear: piece.gear.map((point) => slide(turn(point))), collar: piece.collar.map((point) => slide(turn(point))) };
  });
}

// The view on whole pixels: a gear's many outline points would otherwise outgrow the markup budget in decimals.
const wholePixels = (x, y) => {
  const project = isometricProjection({ x, y, ...VIEW });
  return (point) => project(point).map(Math.round);
};

const placed = (rings, [across, depth]) => rings.map((ring) => ring.map(([x, y]) => toFloor([x + across, y + depth])));

// The lit half of a solid's walls runs this far under its shaded half, so their rounded corners leave no gap at the seam.
const SEAM = 2;
const pointKey = ([x, y]) => `${x},${y}`;

// An extruded solid's walls as two faces, its lit left half and shaded right half: a face per run of a toothed outline
// outgrows the markup budget. Each half is the solid's whole silhouette (top swept down by drop px) on that side of its
// center (half a pixel off it, so the cut never joins two outline points into a lit rim), which its own top then covers, opened where its hole is and cut back by covers (tops of solids that stand in
// front of its walls); the hole's far wall stays as extruded.
function wallFaces(faces, drop, centerX, covers) {
  const holePoints = new Set((faces.holes ?? []).flat().map(pointKey));
  const top = faces.top, bottom = top.map(([x, y]) => [x, Math.round(y + drop)]);
  const sweeps = top.map((point, index) => [point, top[(index + 1) % top.length], bottom[(index + 1) % top.length], bottom[index]]);
  const [silhouette, ...rest] = unionParts([top, bottom, ...sweeps]);
  if (rest.length || silhouette.length > 1) throw new Error("A solid's silhouette must be one simple polygon");
  const xs = silhouette[0].map(([x]) => x), ys = silhouette[0].map(([, y]) => y);
  const [minX, maxX, minY, maxY] = [Math.min(...xs) - 1, Math.max(...xs) + 1, Math.min(...ys) - 1, Math.max(...ys) + 1];
  const split = centerX + 0.5, halves = [["left", minX, split + SEAM], ["right", split, maxX]].flatMap(([facing, from, to]) => intersectParts(silhouette[0], [[from, minY], [to, minY], [to, maxY], [from, maxY]])
    .flatMap(([ring]) => visibleParts(ring, [...(faces.holes ?? []), ...covers]))
    .map((rings) => {
      if (rings.length > 1) throw new Error("A wall half must be one simple polygon");
      return { facing, points: rings[0].map((point) => point.map(roundCoordinate)) };
    }));
  return { ...faces, sides: [...halves, ...faces.sides.filter((side) => side.points.some((point) => holePoints.has(pointKey(point))))] };
}

// Meshing gears are equally tall, so no wall ever rises over a neighbour's top: each gear's walls are cut back to what
// its neighbours' tops leave in view, and the teeth interlock whatever order the gears paint in.
function meshedWalls(solids) {
  const body = GEAR.thickness * VIEW.unitZ, collar = GEAR.collarHeight * VIEW.unitZ;
  const gears = solids.gears.map((gear) => {
    const tops = solids.gears.filter((other) => Math.abs(other.index - gear.index) === 1).map((other) => other.body.top);
    return { ...gear, body: wallFaces(gear.body, body, gear.centerX, tops), collar: wallFaces(gear.collar, collar, gear.centerX, []) };
  });
  const fragments = solids.fragments.map((piece) => ({ ...piece, body: wallFaces(piece.body, body, piece.centerX, []), collar: wallFaces(piece.collar, collar, piece.centerX, []) }));
  return { ...solids, gears, fragments };
}

export function layoutGearTrain({ stages, focus, failure }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options), radii = gearRadii();
  const pitch = 2 * GEAR.pitchRadius, broken = stages.findIndex((stage) => stage.title === focus);
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize, columnWidth = pitch - LABEL.gutter;
  const texts = stages.map((stage) => {
    const title = wrapLines(stage.title, { style: style.title, maxWidth: columnWidth, wordCap: Infinity, measureText });
    const description = wrapLines(stage.description, { style: TYPE_SCALE.small, maxWidth: columnWidth, wordCap: Infinity, measureText });
    return { title, description, width: Math.max(columnWidth, title.width, description.width), height: badgeSize + LABEL.badgeGap + title.height + LABEL.titleGap + description.height };
  });
  const failureBadge = BADGE_SIZES[FAILURE.badge].badgeSize;
  const failureText = wrapLines(failure, { style: TYPE_SCALE.body, maxWidth: FAILURE.width, wordCap: Infinity, measureText });

  const phases = stages.map((_, index) => (index % 2 ? Math.PI / GEAR.teeth : 0));
  const centers = stages.map((_, index) => [index * pitch, 0]);
  const gearRing = (phase) => outlineBetween(phase, 0, GEAR.teeth, radii).slice(0, -1);
  const standing = stages.map((_, index) => index).filter((index) => index !== broken);

  const fragments = scatteredPieces(brokenPieces(phases[broken], radii));
  const neighbours = standing.map((index) => circleRing(radii.tip + BREAK.clearance, GEAR.collarPoints).map(moved(centers[index])));
  const clearOf = (depth) => fragments.every((piece) => neighbours.every((ring) => !intersectParts(piece.gear.map(moved([centers[broken][0], depth])), ring).length));
  let depth = 0;
  while (!clearOf(depth)) depth += BREAK.step;
  fragments.forEach((piece, index) => fragments.slice(index + 1).forEach((other) => {
    if (intersectParts(piece.gear, other.gear).length) throw new Error("Broken gear fragments overlap; widen their bursts");
  }));
  const fallen = [centers[broken][0], depth];

  const solidsAt = (project) => ({
    gears: standing.map((index) => ({
      index, depth: 0, centerX: project([...toFloor(centers[index]), 0])[0],
      body: extrusionFaces(project, placed([gearRing(phases[index]), circleRing(radii.hole, GEAR.holePoints)], centers[index]), 0, GEAR.thickness),
      collar: extrusionFaces(project, placed([circleRing(radii.collar, GEAR.collarPoints), circleRing(radii.hole, GEAR.holePoints)], centers[index]), GEAR.thickness, GEAR.collarHeight),
    })),
    fragments: fragments.map((piece, index) => ({
      index, depth: fallen[1] + centroid(piece.gear)[1], centerX: project([...placed([[centroid(piece.gear)]], fallen)[0][0], 0])[0],
      body: extrusionFaces(project, placed([piece.gear], fallen), 0, GEAR.thickness),
      collar: extrusionFaces(project, placed([piece.collar], fallen), GEAR.thickness, GEAR.collarHeight),
    })),
    axle: cylinderFaces(project, [...toFloor(centers[broken]), 0], radii.hole - AXLE.inset, AXLE.height),
  });
  const extent = (solids) => {
    const points = [...solids.gears, ...solids.fragments].flatMap((solid) => [solid.body, solid.collar]).flatMap((faces) => [faces.top, ...faces.sides.map((side) => side.points)])
      .concat([solids.axle.top, solids.axle.sides[0].points]).flat();
    return { minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)) };
  };
  const draft = extent(solidsAt(wholePixels(0, 0)));
  const lanes = [];
  const labelLanes = texts.map(({ width, height }, index) => {
    const left = centers[index][0] - width / 2, right = left + width;
    let lane = lanes.findIndex((candidate) => left - candidate.right >= LABEL.gutter);
    if (lane === -1) lane = lanes.push({ right, height }) - 1;
    else lanes[lane] = { right, height: Math.max(lanes[lane].height, height) };
    return { lane, left, right };
  });
  const laneTops = [];
  const bandHeight = lanes.reduce((height, lane, index) => {
    laneTops[index] = height;
    return height + lane.height + (index === lanes.length - 1 ? 0 : LABEL.gap);
  }, 0);
  const failureWidth = failureBadge + FAILURE.badgeGap + failureText.width;
  const failureLeft = centers[broken][0] - failureWidth / 2;
  const left = Math.min(draft.minX, ...labelLanes.map((label) => label.left), failureLeft);
  const right = Math.max(draft.maxX, ...labelLanes.map((label) => label.right), failureLeft + failureWidth);
  const x = padding - left, y = padding + bandHeight + LABEL.gap - draft.minY;
  const solids = meshedWalls(solidsAt(wholePixels(x, y)));
  const train = extent(solids);

  const labels = stages.map((stage, index) => ({
    index, broken: index === broken, text: texts[index], x: roundCoordinate(centers[index][0] + x),
    badgeY: padding + laneTops[labelLanes[index].lane], number: measureBadgeLabel(String(index + 1).padStart(2, "0"), { size: LABEL.badge, measureText }),
  }));
  const failureTop = train.maxY + FAILURE.top;
  const failureBox = {
    badgeX: roundCoordinate(failureLeft + x), badgeY: roundCoordinate(failureTop + (TYPE_SCALE.body.lineSpacing - failureBadge) / 2),
    textX: roundCoordinate(failureLeft + x + failureBadge + FAILURE.badgeGap), textY: roundCoordinate(failureTop), text: failureText,
  };
  return {
    width: evenCeil(right - left + 2 * padding), height: evenCeil(failureTop + Math.max(failureText.height, failureBadge) + padding),
    solids, labels, failure: failureBox,
  };
}

export function GearTrainBody({ layout, options }) {
  const theme = useTheme();
  const accent = mixHex(options.accent ?? theme.colors.accent, theme.colors.surface, GEAR.pastel);
  const negative = mixHex(STATUS_TONES.negative, theme.colors.surface, GEAR.pastel);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const solids = [
    ...layout.solids.gears.map((solid) => ({ ...solid, key: `gear-${solid.index}`, color: accent })),
    ...layout.solids.fragments.map((solid) => ({ ...solid, key: `piece-${solid.index}`, color: negative })),
  ].sort((a, b) => a.depth - b.depth);
  // Bodies back to front, then the collars that stand on their tops above every wall.
  return <g>
    <StyleSolid faces={layout.solids.axle} color={STATUS_TONES.neutral} treatment={paint} />
    {solids.map((solid) => <StyleSolid key={solid.key} faces={solid.body} color={solid.color} treatment={paint} />)}
    {solids.map((solid) => <StyleSolid key={solid.key} faces={solid.collar} color={solid.color} treatment={paint} />)}
    {layout.labels.map((label) => {
      const tone = label.broken ? STATUS_TONES.negative : options.accent ?? theme.colors.accent;
      const titleY = label.badgeY + BADGE_SIZES[LABEL.badge].badgeSize + LABEL.badgeGap;
      return <g key={label.index}>
        <Badge label={label.number} size={LABEL.badge} x={label.x - BADGE_SIZES[LABEL.badge].badgeSize / 2} y={label.badgeY} color={tone} variant="solid" />
        <TextLines textLines={label.text.title} x={label.x} y={titleY} anchor="middle" textColor={theme.colors.strong} />
        <TextLines textLines={label.text.description} x={label.x} y={titleY + label.text.title.height + LABEL.titleGap} anchor="middle" textColor={theme.colors.muted} />
      </g>;
    })}
    <Badge icon="tabler:alert-triangle" size={FAILURE.badge} x={layout.failure.badgeX} y={layout.failure.badgeY} color={STATUS_TONES.negative} variant="solid" />
    <TextLines textLines={layout.failure.text} x={layout.failure.textX} y={layout.failure.textY} textColor={theme.colors.strong} />
  </g>;
}
