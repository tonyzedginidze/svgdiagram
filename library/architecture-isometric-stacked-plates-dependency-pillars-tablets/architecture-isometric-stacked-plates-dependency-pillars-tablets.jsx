import React from "react";
import {
  BADGE_SIZES,
  Badge,
  SolidShadow,
  StyleSolid,
  TYPE_SCALE,
  TextLines,
  boxFaces,
  contactShadow,
  diagonalFloor,
  diagonalFloorPoint,
  evenCeil,
  isometricProjection,
  itemColors,
  mixHex,
  prismFaces,
  roundCoordinate,
  styleGeometry,
  styleText,
  useTheme,
  wrapEyebrow,
  wrapLines,
} from "svgdiagram-ai/kit";

// Plates and tablets stand corner-on, so a row runs straight across the page (along) and depth runs down it; a tablet's
// front face is upright and faces the viewer, and a dependency drops straight down the page from one tablet to the
// tablet under it in the next plate.
const SLOPE = 1 / Math.sqrt(3);
const TABLET = Object.freeze({
  // Widest a component's label or description wraps to, and how far one long word may widen it.
  textWidth: 124,
  // The icon left of the text on the front face, and the room between them.
  badge: "sm",
  iconGap: 8,
  // How far each pointed end reaches past the front face, which is also half the tablet's depth.
  end: 26,
  // How far a tablet moves from its layer color toward the theme's surface: deeper than its plate, so it stands out.
  tint: 0.4,
});
const PLATE = Object.freeze({
  // Depth of plate in front of the tablets, room beside their ends, and room behind them. Tablets stand at the front
  // of their plate, so a cast shadow would fall hidden behind them; only their contact band shows, and the plate stays
  // no deeper than its row.
  front: 10,
  side: 10,
  back: 6,
  // Room around the layer name on the plate's front face.
  padX: 12,
  padY: 5,
  // How far a plate moves from its layer color toward the theme's surface: a pale floor under its tablets.
  tint: 0.72,
});
const PILLAR = Object.freeze({
  // Side of a dependency pillar's square section, in floor units (twice that across the page).
  size: 5,
  // Visible pillar between the upper plate's front face and the lower tablet's roof.
  reach: 40,
  // How far a pillar moves from its dependent layer's color toward the surface: a little deeper than its tablet.
  tint: 0.2,
  // How far the pillar's contact shadow spreads on the roof it rests on.
  spread: 1.5,
});
// How far a tablet's contact shadow spreads past its footprint on the plate (within PLATE.side and PLATE.back).
const CONTACT_SPREAD = 3;
// Room around the body for the faces' rounded corners.
const MARGIN = 2;

// Tablets sit on a grid of half pitches along each plate: neighbors in a plate are at least one pitch apart, and a
// tablet and the tablet it depends on are at most half a pitch apart, so their fronts overlap and the dependency drops
// straight down inside both. A straight drop needs the pair aligned; a tablet with two dependencies straddles them.
export const MAX_DEPENDENCIES = 2;

// The half-pitch slot of every component, or null when no arrangement within maxSpan half pitches holds every
// dependency. Each plate's order is free; among the narrowest arrangements, the one with the most aligned pairs wins,
// then the one whose plates center best on each other, then the one nearest the supplied order.
export function arrangeComponents(layers, edges, maxSpan) {
  const layerOf = new Map(layers.flatMap((ids, layer) => ids.map((id) => [id, layer])));
  const rank = new Map(layers.flatMap((ids) => ids.map((id, at) => [id, at])));
  const neighbors = new Map([...layerOf.keys()].map((id) => [id, []]));
  for (const { from, to } of edges) {
    neighbors.get(from).push(to);
    neighbors.get(to).push(from);
  }
  const order = [], seen = new Set();
  for (const start of layers.flat().filter((id) => neighbors.get(id).length)) {
    const queue = [start];
    while (queue.length) {
      const id = queue.shift();
      if (seen.has(id)) continue;
      seen.add(id);
      order.push(id);
      queue.push(...neighbors.get(id).filter((next) => !seen.has(next)));
    }
  }
  const loose = layers.flat().filter((id) => !neighbors.get(id).length);
  order.push(...loose);
  const previousLoose = new Map(loose.map((id) => [id, loose.filter((other) => layerOf.get(other) === layerOf.get(id) && rank.get(other) < rank.get(id)).at(-1)]));
  const narrowest = Math.max(...layers.map((ids) => 2 * (ids.length - 1)));
  for (let span = narrowest; span <= maxSpan; span++) {
    const best = bestArrangement(span);
    if (best) return best;
  }
  return null;

  function bestArrangement(span) {
    const slot = new Map();
    let best = null;
    const cost = (offsets) => {
      const balance = layers.reduce((sum, ids) => {
        const slots = ids.map((id) => slot.get(id));
        return sum + Math.abs(Math.min(...slots) + Math.max(...slots) - span);
      }, 0);
      const inversions = layers.reduce((sum, ids) => sum + ids.reduce((count, id, at) => count + ids.slice(at + 1).filter((other) => slot.get(other) < slot.get(id)).length, 0), 0);
      return [offsets, balance, inversions];
    };
    const better = (a, b) => {
      for (let index = 0; index < a.length; index++) if (a[index] !== b[index]) return a[index] < b[index];
      return false;
    };
    const visit = (at, offsets) => {
      if (best && offsets > best.cost[0]) return;
      if (at === order.length) {
        const total = cost(offsets);
        if (!best || better(total, best.cost)) best = { cost: total, slots: new Map(slot) };
        return;
      }
      const id = order[at], placed = neighbors.get(id).filter((other) => slot.has(other)).map((other) => slot.get(other));
      const sameLayer = layers[layerOf.get(id)].filter((other) => slot.has(other)).map((other) => slot.get(other));
      let low = 0, high = span;
      for (const other of placed) {
        low = Math.max(low, other - 1);
        high = Math.min(high, other + 1);
      }
      const before = previousLoose.get(id);
      if (before !== undefined) low = Math.max(low, slot.get(before) + 2);
      for (let value = low; value <= high; value++) {
        if (sameLayer.some((other) => Math.abs(other - value) < 2)) continue;
        slot.set(id, value);
        visit(at + 1, offsets + placed.filter((other) => other !== value).length);
        slot.delete(id);
      }
    };
    visit(0, 0);
    return best && { slots: best.slots, span };
  }
}

// The widest an arrangement may spread: one pitch past the fullest plate's own row on each side.
export const spanLimit = (layers) => Math.max(...layers.map((ids) => 2 * (ids.length - 1))) + 4;

// A tablet's footprint, in [along, depth] with its front face at depth 0: a front face `front` wide whose two ends
// turn back at square corners to points `end` past it.
const tabletOutline = (center, front, end) => [
  [center - front / 2, 0],
  [center + front / 2, 0],
  [center + front / 2 + end, -end],
  [center + front / 2, -2 * end],
  [center - front / 2, -2 * end],
  [center - front / 2 - end, -end],
].map(diagonalFloorPoint);

const square = ([u, v], size) => [[u - size / 2, v - size / 2], [u + size / 2, v - size / 2], [u + size / 2, v + size / 2], [u - size / 2, v + size / 2]];
const along = (project, point) => project([...point, 0])[0];

export function layoutPlateStack(p, measureText, options) {
  const text = styleText(options),
    geometry = styleGeometry(options),
    padX = evenCeil(geometry.padding * 0.7),
    padY = evenCeil(geometry.padding * 0.6),
    badge = BADGE_SIZES[TABLET.badge].badgeSize,
    wrap = (value, style) => wrapLines(value, { style, maxWidth: TABLET.textWidth, wordCap: Infinity, measureText }),
    texts = new Map(p.nodes.map((node) => [node.id, {
      label: wrap(node.label, text.title),
      description: node.description === undefined ? undefined : wrap(node.description, TYPE_SCALE.small),
    }])),
    textHeight = ({ label, description }) => label.height + (description ? text.gap + description.height : 0),
    textWidth = Math.max(...[...texts.values()].flatMap(({ label, description }) => [label.width, description?.width ?? 0])),
    front = evenCeil(padX * 2 + badge + TABLET.iconGap + textWidth),
    rise = evenCeil(Math.max(badge, ...[...texts.values()].map(textHeight)) + padY * 2),
    pitch = front + TABLET.end * 2 + geometry.gap,
    members = p.layers.map((layer) => p.nodes.filter((node) => node.layer === layer.label).map((node) => node.id)),
    arrangement = arrangeComponents(members, p.edges, spanLimit(members));
  if (!arrangement) throw new Error("Validated dependencies have no arrangement");
  const labels = p.layers.map((layer) => wrapEyebrow(layer.label, { maxWidth: front * 2, wordCap: Infinity, measureText })),
    thickness = evenCeil(Math.max(...labels.map((label) => label.height)) + PLATE.padY * 2),
    lift = evenCeil(thickness + rise + (PLATE.front + TABLET.end) * SLOPE + PILLAR.reach),
    last = p.layers.length - 1,
    plateTop = (layer) => thickness + (last - layer) * lift,
    unit = { unitX: 1, unitY: SLOPE, unitZ: 1 },
    draft = isometricProjection({ x: 0, y: 0, ...unit }),
    layerIndex = new Map(p.layers.map((layer, index) => [layer.label, index])),
    tablets = p.nodes.map((node) => {
      const layer = layerIndex.get(node.layer), center = (arrangement.slots.get(node.id) * pitch) / 2;
      return { id: node.id, icon: node.icon, ...texts.get(node.id), layer, center, footprint: tabletOutline(center, front, TABLET.end), z: plateTop(layer) };
    }),
    plates = p.layers.map((layer, index) => {
      const own = tablets.filter((tablet) => tablet.layer === index),
        standing = own.flatMap((tablet) => tablet.footprint),
        margin = { back: PLATE.back, front: PLATE.front, side: PLATE.side },
        outline = diagonalFloor(standing, [], margin),
        frontLeft = along(draft, outline[2]),
        needed = frontLeft + labels[index].width + PLATE.padX * 2;
      return {
        index,
        label: labels[index],
        outline: needed <= along(draft, outline[3]) ? outline : diagonalFloor([...standing, diagonalFloorPoint([needed - PLATE.side, 0])], [], margin),
        z: plateTop(index) - thickness,
      };
    }),
    byId = new Map(tablets.map((tablet) => [tablet.id, tablet])),
    pillars = p.edges.map(({ from, to }) => {
      const upper = byId.get(from), lower = byId.get(to),
        base = diagonalFloorPoint([(upper.center + lower.center) / 2, -TABLET.end]),
        bottom = lower.z + rise;
      return { layer: upper.layer, target: lower.layer, base, bottom, height: plateTop(upper.layer) - thickness - bottom };
    }),
    build = (project) => ({
      plates: plates.map((plate) => placePlate(plate, project, thickness)),
      tablets: tablets.map((tablet) => placeTablet(tablet, project, rise, badge, padX, text.gap)),
      pillars: pillars.map((pillar) => ({
        ...pillar,
        faces: boxFaces(project, [pillar.base[0] - PILLAR.size / 2, pillar.base[1] - PILLAR.size / 2, pillar.bottom], [PILLAR.size, PILLAR.size, pillar.height]),
        contact: contactShadow(project, square(pillar.base, PILLAR.size), pillar.bottom, PILLAR.spread),
      })),
    }),
    sketch = build(draft),
    points = [
      ...sketch.plates.flatMap((plate) => [plate.faces.top, ...plate.faces.sides.map((side) => side.points)].flat()),
      ...sketch.tablets.flatMap((tablet) => [tablet.faces.top, ...tablet.faces.sides.map((side) => side.points), tablet.shadow].flat()),
    ],
    [minX, minY] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis]))),
    [maxX, maxY] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis]))),
    placed = build(isometricProjection({ x: MARGIN - minX, y: MARGIN - minY, ...unit }));
  return {
    width: evenCeil(maxX - minX + MARGIN * 2),
    height: evenCeil(maxY - minY + MARGIN * 2),
    count: p.layers.length,
    geometry,
    // Painted from the bottom plate up: each plate, its tablets' shadows and tablets, then the pillars resting on them,
    // which the plate above then covers where they meet its underside.
    levels: p.layers.map((_, index) => last - index).map((index) => ({
      index,
      plate: placed.plates[index],
      tablets: placed.tablets.filter((tablet) => tablet.layer === index),
      pillars: placed.pillars.filter((pillar) => pillar.target === index),
    })),
  };
}

// A plate's faces and its layer name at the left of its front face, the face straight across the page.
function placePlate({ index, label, outline, z }, project, thickness) {
  const faces = prismFaces(project, outline, z, thickness),
    [left, top] = project([...outline[2], z + thickness]);
  return { index, faces, label: { textLines: label, x: roundCoordinate(left + PLATE.padX), y: roundCoordinate(top + (thickness - label.height) / 2) } };
}

// A tablet's faces, shadows, and its icon and text centered down its front face.
function placeTablet(tablet, project, rise, badge, padX, gap) {
  const faces = prismFaces(project, tablet.footprint, tablet.z, rise),
    [left, top] = project([...tablet.footprint[0], tablet.z + rise]),
    content = Math.max(badge, tablet.label.height + (tablet.description ? gap + tablet.description.height : 0)),
    contentTop = top + (rise - content) / 2,
    textTop = contentTop + (content - (tablet.label.height + (tablet.description ? gap + tablet.description.height : 0))) / 2,
    textX = roundCoordinate(left + padX + badge + TABLET.iconGap);
  return {
    ...tablet,
    faces,
    shadow: contactShadow(project, tablet.footprint, tablet.z, CONTACT_SPREAD),
    badge: { x: roundCoordinate(left + padX), y: roundCoordinate(contentTop + (content - badge) / 2) },
    labelAt: { x: textX, y: roundCoordinate(textTop) },
    descriptionAt: tablet.description && { x: textX, y: roundCoordinate(textTop + tablet.label.height + gap) },
  };
}

function FrontText({ tablet, color }) {
  const { colors } = useTheme();
  return (
    <>
      <Badge icon={tablet.icon} size={TABLET.badge} x={tablet.badge.x} y={tablet.badge.y} color={color} />
      <TextLines textLines={tablet.label} x={tablet.labelAt.x} y={tablet.labelAt.y} textColor={colors.strong} />
      {tablet.description && <TextLines textLines={tablet.description} x={tablet.descriptionAt.x} y={tablet.descriptionAt.y} textColor={colors.muted} />}
    </>
  );
}

export function PlateStackBody({ layout, options }) {
  const theme = useTheme(),
    colors = itemColors(layout.count, { colors: "palette", palette: options.palette || theme.colors.palette }),
    paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return (
    <g>
      {layout.levels.map(({ index, plate, tablets, pillars }) => (
        <g key={index}>
          <StyleSolid
            faces={plate.faces}
            color={mixHex(colors[index], theme.colors.surface, PLATE.tint)}
            treatment={paint}
            labels={{ left: <TextLines textLines={plate.label.textLines} x={plate.label.x} y={plate.label.y} /> }}
          />
          {tablets.map((tablet) => <SolidShadow key={`shadow-${tablet.id}`} kind="contact" points={tablet.shadow} />)}
          {tablets.map((tablet) => (
            <StyleSolid
              key={tablet.id}
              faces={tablet.faces}
              color={mixHex(colors[index], theme.colors.surface, TABLET.tint)}
              treatment={paint}
              labels={{ left: <FrontText tablet={tablet} color={colors[index]} /> }}
            />
          ))}
          {pillars.map((pillar, at) => (
            <g key={at}>
              <SolidShadow kind="contact" points={pillar.contact} />
              <StyleSolid faces={pillar.faces} color={mixHex(colors[pillar.layer], theme.colors.surface, PILLAR.tint)} treatment={paint} />
            </g>
          ))}
        </g>
      ))}
    </g>
  );
}
