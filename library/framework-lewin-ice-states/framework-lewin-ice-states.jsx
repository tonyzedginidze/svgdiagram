import React from "react";
import {
  englishLabels,
  BULLET, BULLET_GEOMETRY, Bullet, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, diagonalFloor, diagonalFloorPoint, evenCeil, extrusionFaces, floorCirclePoint,
  isometricProjection, measureBulletNumber, mixHex, paletteColor, prismFaces, roundCoordinate, shadowFootprint, styleGeometry, styleText, unionParts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

export const LEWIN_STAGES = Object.freeze(["Unfreeze", "Change", "Refreeze"]);

// One grid unit's projected half-width; a true cube rises 2 / sqrt(3) of it, so equal edges look equal.
const VIEW = Object.freeze({ unitX: 10 });
const unitZ = (2 * VIEW.unitX) / Math.sqrt(3);
// The established way: an L-shaped block (half its outer edge, its arm width, its height, in grid units) with gently
// rounded outer corners and a softer inner corner.
const OLD_SHAPE = Object.freeze({ half: 4.5, arm: 3.6, height: 6, convex: 0.45, concave: 1.3 });
// The new way: a plus-shaped block (half its reach, half its arm width), refrozen from exactly the first block's ice.
const NEW_SHAPE = Object.freeze({ half: 4.8, arm: 1.8, convex: 0.45, concave: 0.9 });
// The block slumped while it changes: two soft layers inset from the old outline, each rounder and lower.
const SLUMP = Object.freeze([
  { inset: 0.55, convex: 1.15, concave: 1.85, height: 1.3 },
  { inset: 1.15, convex: 0.6, concave: 1.6, height: 0.8 },
]);
// Samples per rounded corner, and per grid unit along a straight run where an outline ripples.
const OUTLINE = Object.freeze({ arcSteps: 6, density: 2.5 });
// The puddle that starts as the block unfreezes: its reach beyond the footprint, ripple share and waves, and height.
const PUDDLE = Object.freeze({ reach: 0.75, wobble: 0.3, waves: 13, thickness: 0.18 });
// The pool the slumped block sits in: its room beyond the slump, two ripple harmonics (share of radius, waves), its
// samples, height, and where the inner ripple line runs as a share of its radius.
const POOL = Object.freeze({ margin: 2.2, ripples: [[0.04, 5], [0.025, 9]], samples: 96, thickness: 0.22, ripple: 0.86 });
// Ice chips floating in the pool: edge, height, rounding, how far in from the pool's edge, and floor angles (front is 180).
const CHIPS = Object.freeze({ side: 0.9, height: 0.4, radius: 0.2, inset: 1.3, angles: [146, 194, 240] });
// Drips running down the unfreezing block's lit walls: width, lengths as shares of the block's height, the least
// straight run a wall needs to carry one, and where along that run they hang.
const DRIPS = Object.freeze({ width: 0.42, lengths: [0.3, 0.44, 0.24, 0.38], minRun: 2.2, shares: [0.36, 0.74] });
// Flat arrows painted on the floor between phases: length, shaft and head half-widths, head length, and the clear run
// kept on each side, all in grid units along the row.
const ARROW = Object.freeze({ length: 3.4, shaft: 0.36, head: 1.3, headHalf: 1, gap: 0.8 });
// The floor's room around solids and shadows (grid units) and the padding of its front text band.
const FLOOR = Object.freeze({ margin: { back: 1, front: 1.2, side: 1.2 }, labelPadding: 14 });
// Each phase's column on the floor's front face: wrap width, one long word's cap, the gap between neighbouring columns,
// the gap after the number badge, and the gaps under the heading, under the goal, and between points.
const COLUMN = Object.freeze({ maxWidth: 196, wordCap: 236, apart: 30, badgeGap: 8, headingGap: 6, descriptionGap: 8, pointGap: 3 });
// The note under the floor.
const NOTE = Object.freeze({ text: "Schematic shapes", gap: 10 });
// Ice material: the hue's mix toward the surface for ice, water and drips; edges seen through the ice; the light glint
// on the lit wall; how translucent the ice is; the contact band where it meets the floor.
const MATERIAL = Object.freeze({ ice: 0.7, water: 0.5, drip: 0.42, hidden: 0.32, hiddenOpacity: 0.55, glintOpacity: 0.85, glintWidth: 1.5, iceOpacity: 0.9, contact: 0.1 });

const signedArea = (points) => points.reduce((sum, [u, v], index) => {
  const [nextU, nextV] = points[(index + 1) % points.length];
  return sum + u * nextV - nextU * v;
}, 0) / 2;
const area = (points) => Math.abs(signedArea(points));
const unit = ([du, dv]) => {
  const length = Math.hypot(du, dv);
  return [du / length, dv / length];
};
const shift = (points, [du, dv]) => points.map(([u, v]) => [u + du, v + dv]);

function centroid(points) {
  const twice = 2 * signedArea(points);
  const sums = points.reduce(([su, sv], [u, v], index) => {
    const [nextU, nextV] = points[(index + 1) % points.length], cross = u * nextV - nextU * v;
    return [su + (u + nextU) * cross, sv + (v + nextV) * cross];
  }, [0, 0]);
  return [sums[0] / (3 * twice), sums[1] / (3 * twice)];
}

// Each corner of a right-angled outline: its incoming and outgoing directions and whether it turns outward (convex).
function corners(polygon) {
  const sign = Math.sign(signedArea(polygon));
  return polygon.map((point, index) => {
    const previous = polygon[(index - 1 + polygon.length) % polygon.length], next = polygon[(index + 1) % polygon.length];
    const incoming = unit([point[0] - previous[0], point[1] - previous[1]]), outgoing = unit([next[0] - point[0], next[1] - point[1]]);
    return { point, incoming, outgoing, convex: sign * (incoming[0] * outgoing[1] - incoming[1] * outgoing[0]) > 0, sign };
  });
}

// A right-angled outline moved inward by distance on every edge.
function insetPolygon(polygon, distance) {
  return corners(polygon).map(({ point, incoming, outgoing, sign }) => {
    const inward = ([du, dv]) => [-sign * dv, sign * du];
    const [a, b] = [inward(incoming), inward(outgoing)];
    return [point[0] + distance * (a[0] + b[0]), point[1] + distance * (a[1] + b[1])];
  });
}

// A right-angled outline with every corner rounded: outward corners by convex, inward corners by concave.
function roundedRing(polygon, convex, concave) {
  return corners(polygon).flatMap(({ point, incoming, outgoing, convex: outward }) => {
    const radius = outward ? convex : concave;
    const center = [point[0] + (outgoing[0] - incoming[0]) * radius, point[1] + (outgoing[1] - incoming[1]) * radius];
    const from = Math.atan2(point[1] - incoming[1] * radius - center[1], point[0] - incoming[0] * radius - center[0]);
    const to = Math.atan2(point[1] + outgoing[1] * radius - center[1], point[0] + outgoing[0] * radius - center[0]);
    const sweep = Math.atan2(Math.sin(to - from), Math.cos(to - from));
    return Array.from({ length: OUTLINE.arcSteps + 1 }, (_, step) => {
      const angle = from + (sweep * step) / OUTLINE.arcSteps;
      return [center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle)];
    });
  });
}

// A ring with points added along its straight runs, so an outline grown from it can ripple evenly.
function densified(ring) {
  return ring.flatMap((point, index) => {
    const next = ring[(index + 1) % ring.length], count = Math.max(1, Math.ceil(Math.hypot(next[0] - point[0], next[1] - point[1]) * OUTLINE.density));
    return Array.from({ length: count }, (_, step) => [point[0] + ((next[0] - point[0]) * step) / count, point[1] + ((next[1] - point[1]) * step) / count]);
  });
}

// A ring grown outward by reach(index, share) at each point of its densified outline.
function grownRing(ring, reach) {
  const points = densified(ring), sign = Math.sign(signedArea(points));
  return points.map((point, index) => {
    const previous = points[(index - 1 + points.length) % points.length], next = points[(index + 1) % points.length];
    const [du, dv] = unit([next[0] - previous[0], next[1] - previous[1]]), spread = reach(index / points.length);
    return [point[0] + sign * dv * spread, point[1] - sign * du * spread];
  });
}

const lShape = ({ half, arm }) => [[-half, -half], [half, -half], [half, arm - half], [arm - half, arm - half], [arm - half, half], [-half, half]];
const plusShape = ({ half, arm }) => [
  [half, -arm], [half, arm], [arm, arm], [arm, half], [-arm, half], [-arm, arm], [-half, arm], [-half, -arm], [-arm, -arm], [-arm, -half], [arm, -half], [arm, -arm],
];

// The straight runs of an outline's walls that face the lit +v or +u side, between their rounded corners.
function litRuns(polygon, convex, concave) {
  const turns = corners(polygon);
  return turns.flatMap(({ point, outgoing, sign }, index) => {
    const next = turns[(index + 1) % turns.length];
    const normal = [sign * outgoing[1], -sign * outgoing[0]];
    if (!(normal[0] > 0.5 || normal[1] > 0.5)) return [];
    const length = Math.hypot(next.point[0] - point[0], next.point[1] - point[1]);
    const start = turns[index].convex ? convex : concave, end = next.convex ? convex : concave;
    return [{ point, direction: outgoing, facing: normal[1] > 0.5 ? "left" : "right", from: start, to: length - end }];
  });
}

// The page-space shadow a solid of height standing on ring casts: every point of the ring swept away from the light.
function sweptShadow(ring, height, reachPerHeight) {
  const reach = height * reachPerHeight, moved = shift(ring, [0, -reach]);
  const sweeps = ring.flatMap((point, index) => {
    const next = ring[(index + 1) % ring.length];
    if (Math.abs(next[0] - point[0]) < 1e-9) return [];
    return [[point, next, moved[(index + 1) % ring.length], moved[index]]];
  });
  return unionParts([ring, moved, ...sweeps]).map((rings) => rings[0]);
}

// Each phase's standing parts around the floor origin, all in grid units.
function phaseParts(reachPerHeight) {
  const oldOutline = lShape(OLD_SHAPE), newOutline = plusShape(NEW_SHAPE);
  const oldRing = roundedRing(oldOutline, OLD_SHAPE.convex, OLD_SHAPE.concave);
  const newRing = roundedRing(newOutline, NEW_SHAPE.convex, NEW_SHAPE.concave);
  const ice = area(oldRing) * OLD_SHAPE.height;
  const newHeight = ice / area(newRing);

  const slumpRings = SLUMP.map((layer) => roundedRing(insetPolygon(oldOutline, layer.inset), layer.convex, layer.concave));
  const slumpHeight = SLUMP.reduce((sum, layer) => sum + layer.height, 0);
  const center = centroid(slumpRings[0]);
  const radius = Math.max(...slumpRings[0].map(([u, v]) => Math.hypot(u - center[0], v - center[1]))) + POOL.margin;
  const poolRing = (scale) => Array.from({ length: POOL.samples }, (_, index) => {
    const angle = (2 * Math.PI * index) / POOL.samples;
    const ripple = POOL.ripples.reduce((sum, [share, waves], at) => sum + share * Math.sin(waves * angle + at * 1.7), 1);
    return [center[0] + scale * radius * ripple * Math.cos(angle), center[1] + scale * radius * ripple * Math.sin(angle)];
  });
  const chips = CHIPS.angles.map((angle) => {
    const [u, v] = floorCirclePoint(center, radius - CHIPS.inset, angle), half = CHIPS.side / 2;
    return roundedRing([[u - half, v - half], [u + half, v - half], [u + half, v + half], [u - half, v + half]], CHIPS.radius, CHIPS.radius);
  });

  return [
    {
      solids: [{ ring: oldRing, z: 0, height: OLD_SHAPE.height }],
      water: { ring: grownRing(oldRing, (share) => PUDDLE.reach * (1 + PUDDLE.wobble * Math.sin(2 * Math.PI * PUDDLE.waves * share))), thickness: PUDDLE.thickness },
      drips: litRuns(oldOutline, OLD_SHAPE.convex, OLD_SHAPE.concave).filter((run) => run.to - run.from >= DRIPS.minRun),
      glint: litRuns(oldOutline, OLD_SHAPE.convex, OLD_SHAPE.concave).filter((run) => run.facing === "left").reduce((longest, run) => (run.to - run.from > longest.to - longest.from ? run : longest)),
      shadow: sweptShadow(oldRing, OLD_SHAPE.height, reachPerHeight),
    },
    {
      solids: slumpRings.map((ring, index) => ({ ring, z: SLUMP.slice(0, index).reduce((sum, layer) => sum + layer.height, 0), height: SLUMP[index].height })),
      water: { ring: poolRing(1), ripple: poolRing(POOL.ripple), thickness: POOL.thickness },
      chips,
      shadow: sweptShadow(slumpRings[0], slumpHeight, reachPerHeight),
    },
    {
      solids: [{ ring: newRing, z: 0, height: newHeight }],
      ghost: oldRing,
      glint: litRuns(newOutline, NEW_SHAPE.convex, NEW_SHAPE.concave).filter((run) => run.facing === "left").reduce((longest, run) => (run.to - run.from > longest.to - longest.from ? run : longest)),
      shadow: sweptShadow(newRing, newHeight, reachPerHeight),
    },
  ];
}

const standingPoints = (part) => [...part.solids.flatMap((solid) => solid.ring), ...(part.water?.ring ?? []), ...(part.ghost ?? [])];
const alongReach = (points) => [Math.min(...points.map(([u, v]) => u - v)), Math.max(...points.map(([u, v]) => u - v))];

function measureColumns(stages, stageNames, measureText, options) {
  const style = styleText(options), badge = BULLET_GEOMETRY.number.width;
  const pointIndent = BULLET_GEOMETRY.dot.width + BULLET.gap;
  const wrap = (text, type, maxWidth) => wrapLines(text, { style: type, maxWidth, wordCap: COLUMN.wordCap, measureText });
  return stages.map((stage, index) => {
    const name = wrap(stageNames[index], style.title, COLUMN.maxWidth - badge - COLUMN.badgeGap);
    const description = wrap(stage.description, style.description, COLUMN.maxWidth);
    const points = stage.points.map((point) => wrap(point, TYPE_SCALE.small, COLUMN.maxWidth - pointIndent));
    const headingHeight = Math.max(name.height, badge);
    const pointsHeight = points.reduce((sum, point) => sum + point.height, 0) + COLUMN.pointGap * (points.length - 1);
    return {
      number: measureBulletNumber(index + 1, { measureText }),
      name, description, points, headingHeight, pointIndent,
      width: Math.max(badge + COLUMN.badgeGap + name.width, description.width, pointIndent + Math.max(...points.map((point) => point.width))),
      height: headingHeight + COLUMN.headingGap + description.height + COLUMN.descriptionGap + pointsHeight,
    };
  });
}

function placeColumn(column, left, top) {
  const nameY = top + (column.headingHeight - column.name.height) / 2;
  const descriptionY = top + column.headingHeight + COLUMN.headingGap;
  let y = descriptionY + column.description.height + COLUMN.descriptionGap;
  const points = column.points.map((textLines) => {
    const placed = { textLines, y: roundCoordinate(y) };
    y += textLines.height + COLUMN.pointGap;
    return placed;
  });
  return {
    ...column,
    left: roundCoordinate(left),
    badgeY: roundCoordinate(top + (column.headingHeight - BULLET_GEOMETRY.number.width) / 2),
    nameX: roundCoordinate(left + BULLET_GEOMETRY.number.width + COLUMN.badgeGap),
    nameY: roundCoordinate(nameY),
    descriptionY: roundCoordinate(descriptionY),
    pointsAt: points,
  };
}

// The flat arrow painted on the floor from along to along + ARROW.length, as [along, depth] points.
function arrowOutline(start) {
  const neck = start + ARROW.length - ARROW.head, tip = start + ARROW.length;
  return [[start, -ARROW.shaft], [neck, -ARROW.shaft], [neck, -ARROW.headHalf], [tip, 0], [neck, ARROW.headHalf], [neck, ARROW.shaft], [start, ARROW.shaft]];
}

export function layoutLewinIce({ stages, stageNames }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options);
  const reachPerHeight = (() => {
    const probe = shadowFootprint(isometricProjection({ x: 0, y: 0, unitX: VIEW.unitX, unitZ }), [[0, 0], [1, 0], [1, 1], [0, 1]], 1);
    return -Math.min(...probe.map(([, v]) => v));
  })();
  const parts = phaseParts(reachPerHeight);
  const columns = measureColumns(stages, stageNames ?? LEWIN_STAGES.map((name) => localize(name)), measureText, options);
  const columnWidth = Math.ceil(Math.max(...columns.map((column) => column.width)));
  const reaches = parts.map((part) => alongReach([...standingPoints(part), ...part.shadow.flat()]));
  const pitch = Math.max(
    (columnWidth + COLUMN.apart) / VIEW.unitX,
    ...reaches.slice(1).map((reach, index) => reaches[index][1] - reach[0] + ARROW.length + ARROW.gap * 2),
  );
  const offsets = parts.map((_, index) => diagonalFloorPoint([pitch * index, 0]));
  const slots = parts.map((part, index) => {
    const move = (ring) => shift(ring, offsets[index]);
    return {
      ...part,
      solids: part.solids.map((solid) => ({ ...solid, ring: move(solid.ring) })),
      water: part.water && { ...part.water, ring: move(part.water.ring), ripple: part.water.ripple && move(part.water.ripple) },
      chips: part.chips?.map(move),
      ghost: part.ghost && move(part.ghost),
      shadow: part.shadow.map(move),
      drips: part.drips?.map((run) => ({ ...run, point: [run.point[0] + offsets[index][0], run.point[1] + offsets[index][1]] })),
      glint: part.glint && { ...part.glint, point: [part.glint.point[0] + offsets[index][0], part.glint.point[1] + offsets[index][1]] },
    };
  });
  const arrows = reaches.slice(1).map((reach, index) => {
    const start = (pitch * index + reaches[index][1] + pitch * (index + 1) + reach[0] - ARROW.length) / 2;
    return arrowOutline(start).map(([along, depth]) => diagonalFloorPoint([along, depth]));
  });

  const standing = slots.flatMap(standingPoints);
  const front = Math.max(...standing.map(([u, v]) => u + v));
  const columnEnds = slots.flatMap((_, index) => [-1, 1].map((side) => diagonalFloorPoint([pitch * index + (side * columnWidth) / 2 / VIEW.unitX, front])));
  const floorOutline = diagonalFloor([...standing, ...arrows.flat(), ...columnEnds], slots.flatMap((slot) => slot.shadow.flat()), FLOOR.margin);
  const band = evenCeil(Math.max(...columns.map((column) => column.height)) + FLOOR.labelPadding * 2);
  const note = wrapLines(localize(NOTE.text), { style: TYPE_SCALE.small, maxWidth: COLUMN.maxWidth, measureText });

  const place = (project) => {
    const floor = prismFaces(project, floorOutline, -band / unitZ, band / unitZ);
    const frontY = Math.max(...floor.top.map(([, y]) => y));
    const frontLeft = Math.min(...floor.top.filter(([, y]) => y === frontY).map(([x]) => x));
    const flat = (ring, z = 0) => ring.map(([u, v]) => project([u, v, z]));
    const phases = slots.map((slot, index) => {
      const [x] = project([...offsets[index], 0]);
      const solids = slot.solids.map((solid) => {
        const back = solid.ring.reduce((farthest, point) => (point[0] + point[1] < farthest[0] + farthest[1] ? point : farthest));
        return {
          faces: extrusionFaces(project, [solid.ring], solid.z, solid.height),
          bottom: flat(solid.ring, solid.z),
          back: [project([...back, solid.z]), project([...back, solid.z + solid.height])],
        };
      });
      const main = slot.solids[0];
      const along = (run, s, z) => project([run.point[0] + run.direction[0] * s, run.point[1] + run.direction[1] * s, z]);
      const glint = slot.glint && (() => {
        const { from, to } = slot.glint, span = to - from, h = main.height, start = slot.glint.direction[0] < 0 ? to : from, step = slot.glint.direction[0] < 0 ? -span : span;
        return [
          [along(slot.glint, start + 0.1 * step, 0.84 * h), along(slot.glint, start + 0.34 * step, 0.6 * h)],
          [along(slot.glint, start + 0.24 * step, 0.87 * h), along(slot.glint, start + 0.34 * step, 0.77 * h)],
        ];
      })();
      let dripIndex = 0;
      const drips = (slot.drips ?? []).flatMap((run) => DRIPS.shares.filter((share, at) => at === 0 || run.to - run.from >= DRIPS.minRun * 2).map((share) => {
        const s = run.from + (run.to - run.from) * share, half = DRIPS.width / 2;
        const length = main.height * DRIPS.lengths[dripIndex++ % DRIPS.lengths.length], top = main.z + main.height, round = top - length + half;
        const arc = Array.from({ length: OUTLINE.arcSteps + 1 }, (_, step) => {
          const angle = Math.PI + (Math.PI * step) / OUTLINE.arcSteps;
          return along(run, s + half * Math.cos(angle), round + half * Math.sin(angle));
        });
        return [along(run, s - half, top), ...arc, along(run, s + half, top)];
      }));
      return {
        x,
        solids,
        water: slot.water && { faces: extrusionFaces(project, [slot.water.ring], 0, slot.water.thickness), ripple: slot.water.ripple && flat(slot.water.ripple, slot.water.thickness) },
        chips: slot.chips?.map((ring) => extrusionFaces(project, [ring], slot.water.thickness * 0.4, CHIPS.height)),
        ghost: slot.ghost && flat(slot.ghost),
        shadow: slot.shadow.map((ring) => flat(ring)),
        contact: slot.solids.filter((solid) => solid.z === 0).map((solid) => flat(grownRing(solid.ring, () => MATERIAL.contact))),
        glint,
        drips,
        column: placeColumn(columns[index], x - columnWidth / 2, frontY + FLOOR.labelPadding),
      };
    });
    return {
      floor,
      phases,
      arrows: arrows.map((outline) => flat(outline)),
      note: { textLines: note, x: roundCoordinate(frontLeft), y: roundCoordinate(frontY + band + NOTE.gap) },
    };
  };

  const extent = (layout) => {
    const points = [
      ...layout.floor.top, ...layout.floor.sides.flatMap((side) => side.points),
      ...layout.phases.flatMap((phase) => [
        ...phase.solids.flatMap((solid) => [solid.faces.top, ...solid.faces.sides.map((side) => side.points)].flat()),
        ...(phase.water ? [phase.water.faces.top, ...phase.water.faces.sides.map((side) => side.points)].flat() : []),
        ...phase.shadow.flat(),
      ]),
      [layout.note.x + layout.note.textLines.width, layout.note.y + layout.note.textLines.height],
    ];
    return {
      minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
      minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
    };
  };
  const draft = extent(place(isometricProjection({ x: 0, y: 0, unitX: VIEW.unitX, unitZ })));
  const pad = geometry.padding;
  return {
    width: evenCeil(draft.maxX - draft.minX + pad * 2),
    height: evenCeil(draft.maxY - draft.minY + pad * 2),
    ...place(isometricProjection({ x: roundCoordinate(pad - draft.minX), y: roundCoordinate(pad - draft.minY), unitX: VIEW.unitX, unitZ })),
  };
}

const pointsAttribute = (points) => points.map((point) => point.join(",")).join(" ");

function PhaseColumns({ phases }) {
  const { colors } = useTheme();
  return <g>{phases.map(({ column }, index) => <g key={index}>
    <Bullet kind="number" number={column.number} x={column.left} y={column.badgeY} lineSpacing={BULLET_GEOMETRY.number.width} />
    <TextLines textLines={column.name} x={column.nameX} y={column.nameY} textColor={colors.strong} />
    <TextLines textLines={column.description} x={column.left} y={column.descriptionY} textColor={colors.body} />
    {column.pointsAt.map((point, at) => <g key={at}>
      <Bullet kind="dot" x={column.left} y={point.y} lineSpacing={TYPE_SCALE.small.lineSpacing} color={colors.muted} />
      <TextLines textLines={point.textLines} x={column.left + column.pointIndent} y={point.y} textColor={colors.muted} />
    </g>)}
  </g>)}</g>;
}

function IceSolid({ solid, ice, hidden, treatment }) {
  return <g>
    <polygon points={pointsAttribute(solid.bottom)} fill="none" stroke={hidden} strokeOpacity={MATERIAL.hiddenOpacity} strokeWidth={1} />
    <line x1={solid.back[0][0]} y1={solid.back[0][1]} x2={solid.back[1][0]} y2={solid.back[1][1]} stroke={hidden} strokeOpacity={MATERIAL.hiddenOpacity} strokeWidth={1} />
    <g opacity={MATERIAL.iceOpacity}><StyleSolid faces={solid.faces} color={ice} treatment={treatment} /></g>
  </g>;
}

export function LewinIceBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const cyan = paletteColor("cyan"), light = theme.mode === "dark" ? colors.strong : colors.surface;
  const ice = mixHex(cyan, colors.surface, MATERIAL.ice), water = mixHex(cyan, colors.surface, MATERIAL.water), drip = mixHex(cyan, colors.surface, MATERIAL.drip);
  const hidden = mixHex(ice, colors.strong, MATERIAL.hidden);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.floor} color={colors.edge} treatment={treatment} labels={{ left: <PhaseColumns phases={layout.phases} /> }} />
    {layout.arrows.map((arrow, index) => <polygon key={index} points={pointsAttribute(arrow)} fill={colors.line} />)}
    {layout.phases.map((phase, index) => <g key={index}>
      {phase.ghost && <polygon points={pointsAttribute(phase.ghost)} fill="none" stroke={mixHex(colors.line, colors.muted, 0.35)} strokeWidth={1} strokeDasharray="4 3" />}
      {phase.water && <g>
        <StyleSolid faces={phase.water.faces} color={water} treatment={treatment} />
        {phase.water.ripple && <polygon points={pointsAttribute(phase.water.ripple)} fill="none" stroke={light} strokeOpacity={0.65} strokeWidth={1} />}
      </g>}
      {phase.shadow.map((points, at) => <SolidShadow key={at} kind="cast" points={points} />)}
      {phase.contact.map((points, at) => <SolidShadow key={at} kind="contact" points={points} />)}
      {phase.solids.map((solid, at) => <IceSolid key={at} solid={solid} ice={ice} hidden={hidden} treatment={treatment} />)}
      {phase.drips.map((points, at) => <polygon key={at} points={pointsAttribute(points)} fill={drip} fillOpacity={0.75} />)}
      {phase.glint && phase.glint.map(([[x1, y1], [x2, y2]], at) => <line key={at} x1={x1} y1={y1} x2={x2} y2={y2} stroke={light} strokeOpacity={MATERIAL.glintOpacity} strokeWidth={MATERIAL.glintWidth} strokeLinecap="round" />)}
      {phase.chips && phase.chips.map((faces, at) => <StyleSolid key={at} faces={faces} color={ice} treatment={treatment} />)}
    </g>)}
    <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} textColor={colors.muted} />
  </g>;
}
