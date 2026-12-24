import React from "react";
import {
  englishLabels,
  Pill,
  PlotAnnotation,
  SolidShadow,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  boxFaces,
  castShadow,
  contactShadow,
  cylinderFaces,
  evenCeil,
  floorCirclePoint,
  isometricPaintOrder,
  isometricProjection,
  measurePill,
  mixHex,
  placePointLabels,
  plotAnnotationCorners,
  ringSectorFaces,
  ringSectorPaintOrder,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  useTheme,
  visibleParts,
  wrapEyebrow,
  wrapLines,
} from "svgdiagram-ai/kit";

// True isometric floor, one page pixel across per grid unit, so terrace sizes read as page sizes.
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
// The terraces: every ring is `width` grid units wide, widening by `grow` up to `maxWidth` until every entry's label
// finds clear room; the innermost disc's radius is `core` ring widths; each ring stands `step` pixels above the one
// outside it; sectors part by a `seam` grid units wide; a sector's color moves `tint` of the way toward the surface on
// the innermost ring and `ringTint` further on each ring outward, so the rings read apart where no wall shows.
const TERRACE = Object.freeze({ width: 68, grow: 6, maxWidth: 176, core: 1, step: 24, seam: 6, tint: 0.66, ringTint: 0.09 });
// Entries stand as equal true cubes `side` grid units square, in their group color moved `pastel` toward the surface,
// `clearance` grid units from seams and from each other; on the core disc they stand `coreRadius` of its radius out,
// on a ring `ringRadius` of its width out from its inner edge, far enough that the higher ring inside never hides them.
// Their contact shadow spreads `contactSpread` grid units.
const BLOCK = Object.freeze({ side: 13, pastel: 0.4, clearance: 5, coreRadius: 0.56, ringRadius: 0.6, contactSpread: 1.2 });
// Entry labels: their wrap width, how far one long word may widen it, and the gap they keep from blocks, pills, names
// and other labels.
const LABEL = Object.freeze({ maxWidth: 96, groupWidth: 170, captionWidth: 340, gap: 6 });
// Ring names stand as pills on the front axis, the innermost at the center of its disc; sector names sit `gap` pixels
// outside the terraces and their blocks, beside a key cube `glyph` pixels per grid unit, `glyphGap` pixels before the name.
const NAME = Object.freeze({ pillSize: "md", gap: 12, glyph: 6, glyphGap: 6 });
// The floor shadow's contact band under the outer ring, in grid units.
const FLOOR = Object.freeze({ contactSpread: 2.5 });
// A sector centered on the left or right of the floor names itself above the terraces, despite rounding in its angle.
const SIDE_TOLERANCE = 1e-9;
// Floor circles are traced every 7.5°, as the kit samples round solids.
const CIRCLE_POINTS = 48;

const trueCubeHeight = (side, unitX) => (2 * side * unitX) / Math.sqrt(3);
const floorCircle = (radius) => Array.from({ length: CIRCLE_POINTS }, (_, index) => floorCirclePoint([0, 0], radius, (index * 360) / CIRCLE_POINTS));
const turn = (angle) => ((angle % 360) + 360) % 360;

// The angles a cell's `count` blocks stand at, `standing` grid units out within its sweep: evenly spread, clear of the
// seams and, beside the front axis, of a pill that wide standing there (none on the innermost disc, whose pill stands at
// its center). Null when they do not fit.
function cellAngles(standing, count, sweep, pillWidth) {
  const degrees = (radians) => (radians * 180) / Math.PI;
  const seamKeep = degrees((TERRACE.seam / 2 + BLOCK.side / Math.SQRT2 + BLOCK.clearance) / standing);
  const aisle = (pillWidth / 2 + BLOCK.side * UNIT.unitX + BLOCK.clearance) / (standing * Math.SQRT2 * UNIT.unitX);
  if (aisle >= 1) return null;
  const frontKeep = Math.max(seamKeep, degrees(Math.asin(aisle)));
  const first = sweep.start + (turn(sweep.start) === 180 ? frontKeep : seamKeep);
  const last = sweep.end - (turn(sweep.end) === 180 ? frontKeep : seamKeep);
  const pitch = (last - first) / count;
  if (pitch <= 0 || (count > 1 && 2 * standing * Math.sin((pitch * Math.PI) / 360) < BLOCK.side * Math.SQRT2 + BLOCK.clearance)) return null;
  return Array.from({ length: count }, (_, order) => first + (order + 0.5) * pitch);
}

// Whether blocks standing at these floor angles, `standing` grid units out, keep clear of a pill at the floor's center.
function clearOfCenter(standing, angles, pill) {
  const cubeHeight = trueCubeHeight(BLOCK.side, UNIT.unitX);
  return angles.every((angle) => {
    const radians = (angle * Math.PI) / 180;
    const x = standing * Math.SQRT2 * UNIT.unitX * Math.sin(radians), y = -standing * Math.SQRT2 * UNIT.unitY * Math.cos(radians) - cubeHeight / 2;
    return Math.abs(x) >= pill.width / 2 + BLOCK.side * UNIT.unitX + BLOCK.clearance || Math.abs(y) >= pill.height / 2 + cubeHeight + BLOCK.clearance;
  });
}

// Each ring's radii, height and the radius its entries stand at, innermost first: the innermost is a disc, highest,
// `core` ring widths across or wider when its cells need the room around the pill at its center. `crowds` are the
// innermost cells' entry counts with their sweeps.
function ringBands(count, width, crowds, pill) {
  let core = width * TERRACE.core;
  const fits = (crowd) => {
    const angles = cellAngles(core * BLOCK.coreRadius, crowd.count, crowd.sweep, 0);
    return angles && clearOfCenter(core * BLOCK.coreRadius, angles, pill);
  };
  while (!crowds.every(fits)) core += 1;
  return Array.from({ length: count }, (_, ring) => ({
    inner: ring === 0 ? 0 : core + (ring - 1) * width,
    outer: core + ring * width,
    height: (count - ring) * TERRACE.step,
    standing: ring === 0 ? core * BLOCK.coreRadius : core + (ring - 1 + BLOCK.ringRadius) * width,
  }));
}

// Equal sectors in the supplied order, clockwise from the upper left: one seam always lies on the front axis, where the
// ring names stand, and the first sector is the one starting nearest the left of the floor.
function sectorSweeps(count) {
  const span = 360 / count;
  const starts = Array.from({ length: count }, (_, index) => turn(180 + index * span)).filter((start) => start >= 180);
  const first = starts.reduce((best, start) => (Math.abs(start - 270) < Math.abs(best - 270) ? start : best));
  return Array.from({ length: count }, (_, index) => {
    const start = turn(first + index * span);
    return { start, end: start + span, middle: start + span / 2 };
  });
}

// The part of a sweep on the front half of the floor (90° to 270°, where a ring covers the foot of the ring inside it),
// or null.
function frontPart(start, end) {
  for (const offset of [0, 360]) {
    const low = Math.max(start, 90 + offset), high = Math.min(end, 270 + offset);
    if (high > low) return [low, high];
  }
  return null;
}

// The four edges and the middle line of a box, so no label crosses, covers or sits inside it.
function boxSegments({ x, y, width, height }) {
  const corners = [[x, y], [x + width, y], [x + width, y + height], [x, y + height]];
  return [...corners.map((first, index) => ({ first, last: corners[(index + 1) % 4] })), { first: [x, y + height / 2], last: [x + width, y + height / 2] }];
}

export function layoutRingTerraces({ rings, groups, entries }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), scale = geometry.textScale;
  const labels = entries.map((entry) => wrapLines(entry.label, { style: TYPE_SCALE.small, maxWidth: LABEL.maxWidth * scale, wordCap: Infinity, measureText }));
  const labelFrames = labels.map((label) => {
    const [[left, top], [right, bottom]] = plotAnnotationCorners({ ...label, x: 0, y: 0 });
    return { width: right - left, height: bottom - top, insetX: -left, insetY: -top };
  });
  const pills = rings.map((ring) => measurePill(ring, { size: NAME.pillSize, measureText }));
  const names = groups.map((group) => wrapLines(group, { style: TYPE_SCALE.bodyStrong, maxWidth: LABEL.groupWidth * scale, wordCap: Infinity, measureText }));
  const caption = wrapEyebrow(localize("Schematic areas and heights"), { maxWidth: LABEL.captionWidth * scale, measureText });
  const sweeps = sectorSweeps(groups.length);
  const glyph = { width: 2 * NAME.glyph, height: 2 * trueCubeHeight(1, NAME.glyph) };
  const cubeHeight = trueCubeHeight(BLOCK.side, UNIT.unitX);
  const cells = groups.flatMap((group, sector) => rings.map((_, ring) => ({
    sector, ring, members: entries.flatMap((entry, index) => (entry.group === group && entry.ring === ring ? [index] : [])),
  })));

  const place = (project, width) => {
    const crowds = cells.filter((cell) => cell.ring === 0 && cell.members.length).map((cell) => ({ count: cell.members.length, sweep: sweeps[cell.sector] }));
    const bands = ringBands(rings.length, width, crowds, pills[0]), outer = bands.at(-1);
    const [centerX, centerY] = project([0, 0, 0]);
    const at = (radius, angle, z) => project([...floorCirclePoint([0, 0], radius, angle), z]);
    const seamAngle = (band) => (TERRACE.seam / 2 / band.standing) * (180 / Math.PI);
    const sectors = bands.flatMap((band, ring) => sweeps.map((sweep, sector) => {
      const startAngle = sweep.start + seamAngle(band), endAngle = sweep.end - seamAngle(band);
      const front = frontPart(startAngle, endAngle);
      const whole = front && front[0] === startAngle && front[1] === endAngle;
      return {
        ring, sector, startAngle, endAngle,
        faces: ringSectorFaces(project, [0, 0, 0], band.inner, band.outer, startAngle, endAngle, band.height),
        front: front && (whole ? "whole" : ringSectorFaces(project, [0, 0, 0], band.inner, band.outer, front[0], front[1], band.height)),
      };
    })).filter((sector) => sector.faces);
    const ofRing = (ring) => ringSectorPaintOrder(sectors.filter((sector) => sector.ring === ring));
    const outlines = (faces) => [faces.top, ...faces.sides.map((side) => side.points)];
    // Outer rings paint first, so each ring covers the back of the ring outside it; then, from the inside out, every
    // ring's front half paints again over the foot of the ring inside it.
    const terraces = [
      ...bands.map((_, ring) => bands.length - 1 - ring).flatMap((ring) => ofRing(ring).filter((sector) => ring === 0 || sector.front !== "whole")
        .map((sector) => ({ ...sector, clip: null }))),
      ...bands.slice(1).flatMap((_, index) => ofRing(index + 1).filter((sector) => sector.front)
        .map((sector) => ({ ...sector, clip: sector.front === "whole" ? null : outlines(sector.front) }))),
    ];

    const pillBoxes = bands.map((band, ring) => {
      const [x, y] = at(ring === 0 ? 0 : band.standing, 180, band.height);
      return { ring, x: roundCoordinate(x - pills[ring].width / 2), y: roundCoordinate(y - pills[ring].height / 2), width: pills[ring].width, height: pills[ring].height };
    });

    const blocks = cells.flatMap((cell) => {
      if (!cell.members.length) return [];
      const band = bands[cell.ring], sweep = sweeps[cell.sector];
      const angles = cellAngles(band.standing, cell.members.length, sweep, cell.ring === 0 ? 0 : pills[cell.ring].width);
      if (!angles) throw new TextFitError(`${groups[cell.sector]} in ${rings[cell.ring]} has no room for ${cell.members.length} entries`);
      return cell.members.map((member, order) => {
        const [u, v] = floorCirclePoint([0, 0], band.standing, angles[order]);
        const corner = [u - BLOCK.side / 2, v - BLOCK.side / 2];
        const footprint = [corner, [corner[0] + BLOCK.side, corner[1]], [corner[0] + BLOCK.side, corner[1] + BLOCK.side], [corner[0], corner[1] + BLOCK.side]];
        const faces = boxFaces(project, [...corner, band.height], [BLOCK.side, BLOCK.side, cubeHeight]);
        const points = Object.values(faces).flat();
        const [left, top] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis])));
        const [right, bottom] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
        return {
          member, sector: cell.sector, ring: cell.ring, at: [...corner, band.height], size: [BLOCK.side, BLOCK.side, cubeHeight], faces,
          shadows: [
            { kind: "cast", points: castShadow(project, footprint, band.height, cubeHeight) },
            { kind: "contact", points: contactShadow(project, footprint, band.height, BLOCK.contactSpread) },
          ],
          mark: { x: (left + right) / 2, y: (top + bottom) / 2, reach: Math.max(right - left, bottom - top) / 2 },
        };
      });
    });

    const across = outer.outer * Math.SQRT2 * UNIT.unitX, down = outer.outer * Math.SQRT2 * UNIT.unitY;
    const blockTop = Math.min(...blocks.map((block) => block.mark.y - block.mark.reach));
    const nameSpots = sweeps.map((sweep, sector) => {
      const block = { width: glyph.width + NAME.glyphGap + names[sector].width, height: Math.max(glyph.height, names[sector].height) };
      const back = Math.cos((sweep.middle * Math.PI) / 180) > -SIDE_TOLERANCE;
      const [anchorX] = at(outer.outer, sweep.middle, 0);
      const left = Math.min(Math.max(anchorX - block.width / 2, centerX - across), centerX + across - block.width);
      const nearest = Math.max(0, left - centerX, centerX - left - block.width);
      const rise = nearest >= across ? 0 : down * Math.sqrt(1 - (nearest / across) ** 2);
      const y = back ? Math.min(centerY - outer.height - rise, blockTop) - NAME.gap - block.height : centerY + rise + NAME.gap;
      return { sector, back, ...block, x: roundCoordinate(left), y };
    });
    // Names above the terraces share one row, as do names below them.
    const sectorNames = nameSpots.map(({ back, ...name }) => {
      const row = nameSpots.filter((other) => other.back === back).map((other) => other.y);
      return { ...name, y: roundCoordinate(back ? Math.min(...row) : Math.max(...row)) };
    });

    const cake = { left: centerX - across, right: centerX + across, top: centerY - outer.height - down, bottom: centerY + down };
    const spare = LABEL.maxWidth * scale;
    const bounds = { x: cake.left - spare, y: cake.top, width: cake.right - cake.left + spare * 2, height: cake.bottom - cake.top };
    // Labels place innermost ring first, where blocks stand closest, each preferring the side away from the center: a
    // segment just inside its block steers it outward unless only that side is clear.
    const placed = [];
    for (const block of [...blocks].sort((a, b) => a.ring - b.ring)) {
      const { x, y, reach } = block.mark, inward = x < centerX ? reach + LABEL.gap / 2 : -reach - LABEL.gap / 2;
      const [label] = placePointLabels(blocks.map((other) => ({ key: entries[other.member].label, ...other.mark, ...(other === block && { text: labelFrames[block.member] }) })), {
        bounds,
        gap: LABEL.gap,
        obstacles: [...pillBoxes, ...sectorNames, ...placed.map((other) => other.label)].flatMap(boxSegments),
        avoid: [{ first: [x + inward, y - reach], last: [x + inward, y + reach] }],
      });
      placed.push({ member: block.member, label: label.label });
    }

    const tierShadows = bands.slice(0, -1).map((band, ring) => {
      const lower = bands[ring + 1];
      const covers = bands.slice(0, ring + 1).flatMap((cover) => outlines(cylinderFaces(project, [0, 0, 0], cover.outer, cover.height)));
      const parts = visibleParts(castShadow(project, floorCircle(band.outer), lower.height, band.height - lower.height), covers);
      return { parts: parts.map((rings) => rings[0]), clip: sectors.filter((sector) => sector.ring === ring + 1).map((sector) => sector.faces.top) };
    });

    const bottom = Math.max(cake.bottom, ...placed.map((label) => label.label.y + label.label.height));
    return {
      cake,
      terraces,
      tierShadows,
      floorShadows: [
        { kind: "cast", points: castShadow(project, floorCircle(outer.outer), 0, outer.height) },
        { kind: "contact", points: contactShadow(project, floorCircle(outer.outer), 0, FLOOR.contactSpread) },
      ],
      blocks: isometricPaintOrder(blocks),
      pills: pillBoxes.map((box) => ({ ...box, pill: pills[box.ring] })),
      labels: placed.map(({ member, label }) => ({
        member, textLines: labels[member], x: label.x + labelFrames[member].insetX, y: label.y + labelFrames[member].insetY,
        width: labels[member].width, height: labels[member].height,
      })),
      sectorNames: sectorNames.map((name) => ({ ...name, textLines: names[name.sector] })),
      caption: { textLines: caption, x: centerX, y: roundCoordinate(bottom + geometry.gap) },
    };
  };

  for (let width = TERRACE.width; width <= TERRACE.maxWidth; width += TERRACE.grow) {
    let sketch;
    try {
      sketch = place(isometricProjection({ x: 0, y: 0, ...UNIT }), width);
    } catch (error) {
      if (error instanceof TextFitError) continue;
      throw error;
    }
    const points = [
      ...sketch.terraces.flatMap((terrace) => terrace.faces.top),
      ...sketch.blocks.flatMap((block) => Object.values(block.faces).flat()),
      ...sketch.floorShadows.flatMap((shadow) => shadow.points),
      ...sketch.labels.flatMap(plotAnnotationCorners),
      ...[...sketch.pills, ...sketch.sectorNames].flatMap((box) => [[box.x, box.y], [box.x + box.width, box.y + box.height]]),
      [sketch.cake.left, sketch.cake.bottom], [sketch.cake.right, sketch.cake.bottom],
      [sketch.caption.x - caption.width / 2, sketch.caption.y], [sketch.caption.x + caption.width / 2, sketch.caption.y + caption.height],
    ];
    const [minX, minY] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis])));
    const [maxX, maxY] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
    const pad = geometry.padding;
    return {
      width: evenCeil(maxX - minX + pad * 2),
      height: evenCeil(maxY - minY + pad * 2),
      groupCount: groups.length,
      geometry,
      glyph,
      ...place(isometricProjection({ x: Math.ceil(pad - minX), y: Math.ceil(pad - minY), ...UNIT }), width),
    };
  }
  throw new TextFitError(`The entries' labels need more room than the terraces give; shorten labels or put fewer entries in one ring and group`);
}

export function RingTerracesBody({ layout, options }) {
  const theme = useTheme();
  const colors = seriesColors(layout.groupCount, { palette: options.palette || theme.colors.palette, theme });
  const terraceColor = (sector, ring) => mixHex(colors[sector], theme.colors.surface, TERRACE.tint + ring * TERRACE.ringTint);
  const blockColors = colors.map((color) => mixHex(color, theme.colors.surface, BLOCK.pastel));
  const paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const pathOf = (polygons) => polygons.map((points) => `M${points.map((point) => point.join(" ")).join("L")}Z`).join("");
  const clipped = (polygons, key, children) => {
    const clipId = scopedId(key, [pathOf(polygons)]);
    return <g key={clipId}>
      <defs><clipPath id={clipId}><path d={pathOf(polygons)} /></clipPath></defs>
      <g clipPath={`url(#${clipId})`}>{children}</g>
    </g>;
  };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    {layout.floorShadows.map((shadow) => <SolidShadow key={shadow.kind} kind={shadow.kind} points={shadow.points} />)}
    {layout.terraces.map((terrace, index) => {
      const solid = <StyleSolid key={index} faces={terrace.faces} color={terraceColor(terrace.sector, terrace.ring)} treatment={paint} />;
      return terrace.clip ? clipped(terrace.clip, "terrace-front", solid) : solid;
    })}
    {layout.tierShadows.map((shadow) => clipped(shadow.clip, "tier-shadow", shadow.parts.map((points, index) => <SolidShadow key={index} kind="cast" points={points} />)))}
    {layout.blocks.map((block) => <g key={block.member}>{block.shadows.map((shadow) => <SolidShadow key={shadow.kind} kind={shadow.kind} points={shadow.points} />)}</g>)}
    {layout.blocks.map((block) => <StyleSolid key={block.member} faces={block.faces} color={blockColors[block.sector]} treatment={paint} />)}
    {layout.pills.map((pill) => <Pill key={pill.ring} pill={pill.pill} x={pill.x} y={pill.y} variant="outline" color={theme.colors.muted} />)}
    {layout.labels.map((label) => <PlotAnnotation key={label.member} x={label.x} y={label.y} width={label.width} height={label.height}>
      <TextLines textLines={label.textLines} x={label.x} y={label.y} textColor={theme.colors.strong} />
    </PlotAnnotation>)}
    {layout.sectorNames.map((name) => {
      const glyphProject = isometricProjection({ x: roundCoordinate(name.x + NAME.glyph), y: roundCoordinate(name.y + name.height / 2), unitX: NAME.glyph, unitZ: 1 });
      return <g key={name.sector}>
        <StyleSolid faces={boxFaces(glyphProject, [0, 0, 0], [1, 1, trueCubeHeight(1, NAME.glyph)])} color={blockColors[name.sector]} treatment={paint} />
        <TextLines textLines={name.textLines} x={roundCoordinate(name.x + layout.glyph.width + NAME.glyphGap)} y={roundCoordinate(name.y + (name.height - name.textLines.height) / 2)} textColor={theme.colors.strong} />
      </g>;
    })}
    <TextLines textLines={layout.caption.textLines} x={layout.caption.x} y={layout.caption.y} anchor="middle" textColor={theme.colors.muted} />
  </g>;
}
