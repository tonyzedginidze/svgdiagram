import React from "react";
import {
  BADGE_SIZES,
  Badge,
  SolidShadow,
  StyleShape,
  StyleSolid,
  TextLines,
  castShadow,
  contactShadow,
  cylinderFaces,
  cutCornerBar,
  floorChannelOutline,
  diagonalFloorPoint,
  evenCeil,
  flatFaceTransform,
  intersectParts,
  isometricProjection,
  mixHex,
  prismFaceFills,
  prismFaces,
  roundCoordinate,
  shadowFootprint,
  styleGeometry,
  styleText,
  useTheme,
  visibleParts,
  wrapLines,
} from "svgdiagram-ai/kit";

// The floor is seen corner-on: along runs straight across the page and depth straight down it, so a face that faces
// the viewer squarely carries upright, unslanted text. A depth unit spans SLOPE page pixels.
const SLOPE = 1 / Math.sqrt(3);
// Satellite tablets: wrap width of the title and role, how far one long word may widen them, the badge left of the
// title, the gap between that row and the role, and the roof's depth, by which each front corner is also cut back so
// both ends show one slanted face the full depth of the tablet.
const TABLET = Object.freeze({ textWidth: 128, badge: "sm", badgeGap: 6, rowGap: 4, roof: 30 });
// The hub drum: wrap width of its title and description on the round front, how far one long word may widen them, and
// the badge lying on its roof with clear floor units around it.
const DRUM = Object.freeze({ textWidth: 176, badge: "lg", roofMargin: 6 });
// Floor channels cut into the plinth from the drum to each tablet: width in floor units, depth in pixels, and how far
// past the tablet's inner end each one turns to run straight across into the middle of that end's face.
const CHANNEL = Object.freeze({ width: 18, depth: 4, entry: 24 });
// The plinth: thickness, its floor margin behind the shadows, in front of the solids and beside them, and how far its
// corners are cut back, less than any two margins so no footprint or shadow is cut.
const FLOOR = Object.freeze({ thickness: 14, margin: Object.freeze({ back: 16, front: 22, side: 16 }), chamfer: 28 });
// How far a palette color moves toward the card surface: the drum deepest, tablets pastel, channel beds in between.
const TINT = Object.freeze({ hub: 0.3, satellite: 0.55, channel: 0.42 });
// How far each solid's contact shadow spreads past its footprint, in floor units.
const CONTACT_SPREAD = 5;
// Samples around the drum's foot, for its shadow, the plinth and the channel cut-outs.
const DRUM_SEGMENTS = 48;
// Room around the body for the faces' rounded corners.
const MARGIN = 2;

const point = (along, depth) => diagonalFloorPoint([along, depth]);

function satelliteLabel(satellite, text, wrap) {
  const badgeSize = satellite.icon ? BADGE_SIZES[TABLET.badge].badgeSize : 0,
    title = wrap(satellite.title, text.title, TABLET),
    description = wrap(satellite.description, text.description, TABLET),
    iconWidth = satellite.icon ? badgeSize + TABLET.badgeGap : 0,
    rowHeight = Math.max(title.height, badgeSize),
    rowWidth = iconWidth + title.width;
  return { title, description, icon: satellite.icon, badgeSize, iconWidth, rowWidth, rowHeight, width: Math.max(rowWidth, description.width), height: rowHeight + TABLET.rowGap + description.height };
}

// Satellites fill the left column first, top to bottom, then the right; the shorter right column sits between the left
// column's rows, so an odd count stays balanced.
function columnSlots(count) {
  const left = Math.ceil(count / 2);
  return Array.from({ length: count }, (_, index) => {
    const side = index < left ? -1 : 1, rows = side < 0 ? left : count - left, row = side < 0 ? index : index - left;
    return { side, offset: row - (rows - 1) / 2 };
  });
}

// The plinth: a bar holding every footprint and shadow, with its margins to spare.
function plinthOutline(covered, standing) {
  const along = ([u, v]) => u - v, depth = ([u, v]) => u + v;
  return cutCornerBar(
    Math.min(...covered.map(along)) - FLOOR.margin.side,
    Math.max(...covered.map(along)) + FLOOR.margin.side,
    Math.min(...covered.map(depth)) - FLOOR.margin.back,
    Math.max(...standing.map(depth)) + FLOOR.margin.front,
    { frontLeft: FLOOR.chamfer, frontRight: FLOOR.chamfer, backLeft: FLOOR.chamfer, backRight: FLOOR.chamfer },
  ).map(diagonalFloorPoint);
}

export function layoutDrumHub(p, measureText, options) {
  const text = styleText(options),
    geometry = styleGeometry(options),
    padX = evenCeil(geometry.padding * 0.75),
    padY = evenCeil(geometry.padding * 0.6),
    wrap = (value, style, part) => wrapLines(value, { style, maxWidth: part.textWidth * geometry.textScale, wordCap: Infinity, measureText }),
    labels = p.satellites.map((satellite) => satelliteLabel(satellite, text, wrap)),
    roof = TABLET.roof,
    face = evenCeil(Math.max(...labels.map((label) => label.width)) + padX * 2),
    length = face + roof * 2,
    rise = evenCeil(Math.max(...labels.map((label) => label.height)) + padY * 2),
    hubTitle = wrap(p.hub.title, text.title, DRUM),
    hubDescription = wrap(p.hub.description, text.description, DRUM),
    hubWidth = Math.max(hubTitle.width, hubDescription.width),
    hubHeight = hubTitle.height + text.gap + hubDescription.height,
    hubBadge = p.hub.icon ? BADGE_SIZES[DRUM.badge].badgeSize : 0,
    // The drum's page half-width: wide enough for its text and for its badge lying on the roof.
    halfWidth = evenCeil(Math.max(hubWidth / 2 + padX, p.hub.icon ? hubBadge + DRUM.roofMargin * 2 : 0)),
    radius = halfWidth / Math.SQRT2,
    // The front's top edge curves down toward its middle, so the drum stands taller by how far it falls across the text.
    curve = SLOPE * (halfWidth - Math.sqrt(halfWidth ** 2 - (hubWidth / 2) ** 2)),
    drumHeight = evenCeil(Math.max(hubHeight + padY * 2 + curve, rise)),
    // Rows in a column sit one pitch apart in depth: a nearer tablet's roof stays clear below the farther one's front.
    pitch = roof + (rise + geometry.gap) / SLOPE,
    // Each column's inner ends stand this far from the drum's center, leaving each channel room to turn.
    inner = halfWidth + CHANNEL.entry + geometry.gap * 2,
    drumFoot = Array.from({ length: DRUM_SEGMENTS }, (_, index) => {
      const angle = (index * 2 * Math.PI) / DRUM_SEGMENTS;
      return [radius * Math.cos(angle), radius * Math.sin(angle)];
    }),
    tablets = columnSlots(labels.length).map(({ side, offset }, index) => {
      const middle = offset * pitch,
        [start, end] = side < 0 ? [-inner - length, -inner] : [inner, inner + length],
        // The inner end's face crosses the tablet's middle depth half a roof in from its back corner.
        [corner, inward] = side < 0 ? [end, -1] : [start, 1];
      return {
        index,
        middle,
        start,
        end,
        footprint: cutCornerBar(start, end, middle - roof / 2, middle + roof / 2, { frontLeft: roof, frontRight: roof, backLeft: 0, backRight: 0 }).map(diagonalFloorPoint),
        // From the drum's center the channel heads to a turn just past the inner end, then runs straight across into
        // the middle of that end's face, ending under the tablet.
        path: [[0, 0], [corner - inward * CHANNEL.entry, middle], [corner + inward * roof, middle]].map(([along, depth]) => point(along, depth)),
      };
    }),
    solids = [
      { kind: "hub", depth: 0, footprint: drumFoot, height: drumHeight },
      ...tablets.map((tablet) => ({ kind: "satellite", depth: tablet.middle, footprint: tablet.footprint, height: rise, tablet })),
    ],
    channels = tablets.map((tablet) => ({
      index: tablet.index,
      outlines: visibleParts(floorChannelOutline(tablet.path, CHANNEL.width), [drumFoot, tablet.footprint]).map(([outline]) => outline),
    })),
    unit = { unitX: 1, unitY: SLOPE, unitZ: 1 },
    draft = isometricProjection({ x: 0, y: 0, ...unit }),
    floor = plinthOutline([
      ...solids.flatMap((solid) => solid.footprint),
      ...solids.flatMap((solid) => shadowFootprint(draft, solid.footprint, solid.height)),
    ], solids.flatMap((solid) => solid.footprint)),
    place = (project) => placeAll({ project, floor, solids, channels, labels, hub: { title: hubTitle, description: hubDescription, height: hubHeight, badge: hubBadge, icon: p.hub.icon }, radius, halfWidth, curve, drumHeight, rise, roof, gap: text.gap }),
    sketch = place(draft),
    points = [...sketch.floor.top, ...sketch.floor.sides.flatMap((side) => side.points)],
    [minX, minY] = [0, 1].map((axis) => Math.min(...points.map((pagePoint) => pagePoint[axis]))),
    [maxX, maxY] = [0, 1].map((axis) => Math.max(...points.map((pagePoint) => pagePoint[axis]))),
    highest = Math.min(minY, ...sketch.solids.flatMap((solid) => solid.faces.top.map(([, y]) => y)));
  return {
    width: evenCeil(maxX - minX + MARGIN * 2),
    height: evenCeil(maxY - highest + MARGIN * 2),
    geometry,
    hub: { title: hubTitle, description: hubDescription },
    ...place(isometricProjection({ x: MARGIN - minX, y: MARGIN - highest, ...unit })),
  };
}

function placeAll({ project, floor, solids, channels, labels, hub, radius, halfWidth, curve, drumHeight, rise, roof, gap }) {
  const lift = (outline, z) => outline.map(([u, v]) => project([u, v, z]));
  return {
    floor: prismFaces(project, floor, -FLOOR.thickness, FLOOR.thickness),
    channels: channels.map(({ index, outlines }) => ({
      index,
      cuts: outlines.map((outline) => {
        const opening = lift(outline, 0), bed = lift(outline, -CHANNEL.depth);
        return { opening, beds: intersectParts(bed, opening).map(([ring]) => ring) };
      }),
    })),
    shadows: solids.flatMap((solid) => [
      { kind: "cast", points: castShadow(project, solid.footprint, 0, solid.height) },
      { kind: "contact", points: contactShadow(project, solid.footprint, 0, CONTACT_SPREAD) },
    ]),
    // Columns stand clear of the drum and of each other across the page, so within a column nearer rows paint last.
    solids: [...solids].sort((a, b) => a.depth - b.depth).map((solid) => {
      if (solid.kind === "hub") {
        const [centerX, frontBottom] = project([...point(0, halfWidth), 0]);
        return {
          kind: "hub",
          faces: cylinderFaces(project, [0, 0, 0], radius, drumHeight),
          roof: flatFaceTransform(project, [-hub.badge / 2, -hub.badge / 2, drumHeight]),
          label: { x: centerX, y: roundCoordinate(frontBottom - drumHeight + (drumHeight - curve - hub.height) / 2), gap },
        };
      }
      const { tablet } = solid, label = labels[tablet.index],
        [left, base] = project([...point(tablet.start + roof, tablet.middle + roof / 2), 0]),
        [right] = project([...point(tablet.end - roof, tablet.middle + roof / 2), 0]),
        top = base - rise + (rise - label.height) / 2,
        rowLeft = (left + right - label.rowWidth) / 2;
      return {
        kind: "satellite",
        index: tablet.index,
        faces: prismFaces(project, tablet.footprint, 0, rise),
        label: {
          ...label,
          badgeAt: [roundCoordinate(rowLeft), roundCoordinate(top + (label.rowHeight - label.badgeSize) / 2)],
          titleAt: [roundCoordinate(rowLeft + label.iconWidth), roundCoordinate(top + (label.rowHeight - label.title.height) / 2)],
          descriptionAt: [roundCoordinate((left + right) / 2), roundCoordinate(top + label.rowHeight + TABLET.rowGap)],
        },
      };
    }),
  };
}

function SatelliteText({ label, color }) {
  const { colors } = useTheme();
  return (
    <g>
      {label.icon && <Badge icon={label.icon} size={TABLET.badge} color={color} x={label.badgeAt[0]} y={label.badgeAt[1]} />}
      <TextLines textLines={label.title} x={label.titleAt[0]} y={label.titleAt[1]} textColor={colors.strong} />
      <TextLines textLines={label.description} x={label.descriptionAt[0]} y={label.descriptionAt[1]} anchor="middle" textColor={colors.muted} />
    </g>
  );
}

function HubText({ label, hub }) {
  const { colors } = useTheme();
  return (
    <g>
      <TextLines textLines={hub.title} x={label.x} y={label.y} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={hub.description} x={label.x} y={label.y + hub.title.height + label.gap} anchor="middle" textColor={colors.muted} />
    </g>
  );
}

export function DrumHubBody({ layout, hub, options }) {
  const theme = useTheme(),
    palette = options.palette || theme.colors.palette,
    paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } },
    // The drum keeps the palette's first color; satellites and their channels cycle through the rest.
    colorOf = (index) => palette[1 + (index % (palette.length - 1))],
    wall = prismFaceFills(theme.colors.edge, theme).right;
  return (
    <g>
      <StyleSolid faces={layout.floor} color={theme.colors.edge} treatment={paint} />
      {layout.channels.flatMap((channel) => channel.cuts.map((cut, cutIndex) => (
        <g key={`channel-${channel.index}-${cutIndex}`}>
          <StyleShape points={cut.opening} color={wall} treatment={paint} radius={0} />
          {cut.beds.map((bed, bedIndex) => (
            <StyleShape key={bedIndex} points={bed} color={mixHex(colorOf(channel.index), theme.colors.surface, TINT.channel)} treatment={paint} radius={0} />
          ))}
        </g>
      )))}
      {layout.shadows.map((shadow, index) => <SolidShadow key={`shadow-${index}`} kind={shadow.kind} points={shadow.points} />)}
      {layout.solids.map((solid) => {
        if (solid.kind === "hub") {
          return (
            <StyleSolid
              key="hub"
              faces={solid.faces}
              color={mixHex(palette[0], theme.colors.surface, TINT.hub)}
              treatment={paint}
              labels={{
                round: <HubText label={solid.label} hub={layout.hub} />,
                ...(hub.icon && { top: <g transform={solid.roof}><Badge icon={hub.icon} size={DRUM.badge} color={palette[0]} x={0} y={0} /></g> }),
              }}
            />
          );
        }
        const color = colorOf(solid.index);
        return (
          <StyleSolid
            key={`satellite-${solid.index}`}
            faces={solid.faces}
            color={mixHex(color, theme.colors.surface, TINT.satellite)}
            treatment={paint}
            labels={{ left: <SatelliteText label={solid.label} color={color} /> }}
          />
        );
      })}
    </g>
  );
}
