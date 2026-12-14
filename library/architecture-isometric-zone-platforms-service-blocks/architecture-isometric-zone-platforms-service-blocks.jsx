import React from "react";
import {
  BADGE_SIZES,
  Badge,
  Connector,
  SolidShadow,
  StyleSolid,
  TYPE_SCALE,
  TextLines,
  boxFaces,
  castShadow,
  contactShadow,
  cylinderFaces,
  evenCeil,
  isometricPaintOrder,
  isometricProjection,
  itemColors,
  layoutColumns,
  mixHex,
  orderColumns,
  roundCoordinate,
  shadowFootprint,
  styleGeometry,
  styleText,
  uprightFaceTransform,
  useTheme,
  wrapEyebrow,
  wrapLines,
  flatFaceTransform,
} from "svgdiagram-ai/kit";

// A service draws as a solid block; a store (a database, cache or index that keeps data) as a cylinder, by convention.
export const NODE_KINDS = Object.freeze(["service", "store"]);

// The floor plane: u runs right and down along each zone, v left and down from the last zone to the first, so a
// link runs up and to the right from one zone into the visible front face of a solid in the next.
const SLOPE = 1 / Math.sqrt(3);
const BLOCK = Object.freeze({
  // Widest a service label or description wraps to on the solid's front face, and how far one long word may widen it.
  textWidth: 112,
  wordCap: 160,
  // The roof icon, and the clear floor-unit margin around it on the roof.
  badge: "md",
  roofMargin: 9,
  // How far a solid moves from its zone color toward the theme's surface: deeper than its platform, so it stands out.
  tint: 0.4,
});
const PLATFORM = Object.freeze({
  // How far a platform moves from its zone color toward the theme's surface: a pale floor under its solids.
  tint: 0.7,
  // Vertical room around the zone name on the platform's end cap.
  padY: 7,
});
// How far a solid's contact shadow spreads past its footprint on the platform.
const CONTACT_SPREAD = 3;
// Room around the floor for the faces' rounded corners.
const MARGIN = 2;
// Links are the diagram's relationships, so they draw at full regular weight on the pale floor.
const LINK_WIDTH = 2;

// A solid hides the floor behind it up to this far along v, since the viewer looks down the (+u, +v, +z) diagonal;
// links keep out of that band so no route runs unseen.
const hiddenDepth = (height) => evenCeil(height / (2 * SLOPE));

const square = ([u, v], [du, dv]) => [[u, v], [u + du, v], [u + du, v + dv], [u, v + dv]];
const circle = ([u, v], radius) => Array.from({ length: 24 }, (_, index) => [u + radius * Math.cos((index * Math.PI) / 12), v + radius * Math.sin((index * Math.PI) / 12)]);

export async function layoutZonePlatforms(p, measureText, options) {
  const text = styleText(options),
    geometry = styleGeometry(options),
    padX = evenCeil(geometry.padding * 0.75),
    padY = evenCeil(geometry.padding * 0.6),
    wrap = (value, style) => wrapLines(value, { style, maxWidth: BLOCK.textWidth, wordCap: BLOCK.wordCap * style.size / TYPE_SCALE.small.size, measureText }),
    texts = new Map(p.nodes.map((node) => [node.id, {
      label: wrap(node.label, text.title),
      description: node.description === undefined ? undefined : wrap(node.description, TYPE_SCALE.small),
    }])),
    textHeight = ({ label, description }) => label.height + (description ? text.gap + description.height : 0),
    textWidth = Math.max(...[...texts.values()].flatMap(({ label, description }) => [label.width, description?.width ?? 0])),
    roof = evenCeil(BADGE_SIZES[BLOCK.badge].badgeSize + BLOCK.roofMargin * 2),
    run = evenCeil(Math.max(textWidth + padX * 2, roof)),
    height = evenCeil(Math.max(...[...texts.values()].map(textHeight)) + padY * 2),
    // A store's front is as wide on the page as a block's, so its text fits the same width; the round front curves up
    // toward its sides, so the store stands taller by how far its front rises under the text's outer edge.
    storeRadius = evenCeil(Math.max(run / (2 * Math.SQRT2), BADGE_SIZES[BLOCK.badge].badgeSize / Math.SQRT2 + BLOCK.roofMargin)),
    rim = storeRadius * Math.SQRT2 * SLOPE,
    store = {
      radius: storeRadius,
      height: evenCeil(height + rim * (1 - Math.sqrt(1 - (textWidth / (2 * Math.SQRT2 * storeRadius)) ** 2))),
    },
    footprints = new Map(p.nodes.map((node) => [node.id, (node.kind ?? "service") === "store"
      ? { kind: "store", length: store.radius * 2, depth: store.radius * 2, height: store.height }
      : { kind: "service", length: run, depth: roof, height }])),
    depthOf = (id) => footprints.get(id).depth + hiddenDepth(footprints.get(id).height),
    groupIndex = new Map(p.groups.map((group, index) => [group.name, index])),
    members = p.groups.map((group) => p.nodes.filter((node) => node.group === group.name).map((node) => node.id)),
    ordered = orderColumns(members, p.edges.map(({ from, to }) => [from, to])).columns;
  const graph = await layoutColumns({
    columns: ordered.map((ids) => ids.map((id) => ({ id, width: depthOf(id), height: footprints.get(id).length }))),
    links: p.edges,
    spacing: { node: geometry.gap * 2, layer: geometry.gap * 3, edgeNode: geometry.gap, link: evenCeil(geometry.gap * 0.75) },
  });
  const zoneFront = ordered.map((ids) => -graph.nodes.get(ids[0]).x),
    zoneDepth = ordered.map((ids) => Math.max(...ids.map(depthOf))),
    labels = p.groups.map((group, index) => wrapEyebrow(group.name, { maxWidth: zoneDepth[index] - padX * 2, wordCap: zoneDepth[index], measureText })),
    thickness = evenCeil(Math.max(...labels.map((label) => label.height)) + PLATFORM.padY * 2),
    floorStart = -geometry.gap,
    floorRun = Math.max(...[...graph.nodes.entries()].map(([id, { y }]) => y + footprints.get(id).length)) + geometry.gap * 2,
    solids = p.nodes.map((node) => {
      const { x, y } = graph.nodes.get(node.id),
        { kind, length, depth, height: rise } = footprints.get(node.id);
      return { ...texts.get(node.id), kind, icon: node.icon, index: groupIndex.get(node.group), at: [y, -x - depth, thickness], size: [length, depth, rise] };
    }),
    unit = { unitX: 1, unitY: SLOPE, unitZ: 1 },
    draft = isometricProjection({ x: 0, y: 0, ...unit }),
    shadowBack = Math.min(...solids.flatMap((solid) => shadowFootprint(draft, solidFootprint(solid), solid.size[2]).map(([, v]) => v))),
    last = p.groups.length - 1,
    edgeOf = (index) => (index === 0 ? zoneFront[0] + geometry.gap : (zoneFront[index - 1] - zoneDepth[index - 1] + zoneFront[index]) / 2),
    platforms = p.groups.map((group, index) => {
      const front = edgeOf(index),
        back = index === last
          ? Math.min(shadowBack - geometry.gap, front - labels[index].width - padX * 2)
          : edgeOf(index + 1);
      return { index, at: [floorStart, back, 0], size: [floorRun, front - back, thickness], label: labels[index] };
    }),
    centerOf = (solid) => [solid.at[0] + solid.size[0] / 2, solid.at[1] + solid.size[1] / 2],
    routes = graph.links.map(([start, ...rest], index) => {
      const { from, to } = p.edges[index],
        source = solids[p.nodes.findIndex((node) => node.id === from)],
        target = solids[p.nodes.findIndex((node) => node.id === to)],
        points = [[start[1], centerOf(source)[1]], ...rest.map(([x, y]) => [y, -x])];
      const attached = target.kind === "store" ? arriveAtRound(points, centerOf(target), target.size[0] / 2) : points;
      return attached.map(([u, v]) => [roundCoordinate(u), roundCoordinate(v)]).filter((point, i, route) => !i || point[0] !== route[i - 1][0] || point[1] !== route[i - 1][1]);
    }),
    points = [
      ...platforms.flatMap((box) => Object.values(boxFaces(draft, box.at, box.size)).flat()),
      ...solids.flatMap((solid) => solidPoints(solidFaces(solid, draft))),
      ...solidShadows(solids, draft, thickness).flatMap((shadow) => shadow.points),
    ],
    [minX, minY] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis]))),
    [maxX, maxY] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis]))),
    project = isometricProjection({ x: MARGIN - minX, y: MARGIN - minY, ...unit });
  return {
    width: evenCeil(maxX - minX + MARGIN * 2),
    height: evenCeil(maxY - minY + MARGIN * 2),
    count: p.groups.length,
    geometry,
    platforms: isometricPaintOrder(platforms).map((platform) => placePlatform(platform, project)),
    floor: flatFaceTransform(project, [0, 0, thickness]),
    routes,
    shadows: solidShadows(solids, project, thickness),
    solids: isometricPaintOrder(solids).map((solid) => placeSolid(solid, project, textHeight(solid), text.gap)),
  };
}

function solidFootprint({ kind, at: [u, v], size: [du, dv] }) {
  return kind === "store" ? circle([u + du / 2, v + dv / 2], du / 2) : square([u, v], [du, dv]);
}

function solidShadows(solids, project, thickness) {
  return solids.flatMap((solid) => {
    const footprint = solidFootprint(solid);
    return [
      { kind: "cast", points: castShadow(project, footprint, thickness, solid.size[2]) },
      { kind: "contact", points: contactShadow(project, footprint, thickness, CONTACT_SPREAD) },
    ];
  });
}

// A link into a store runs on along v until it meets the store's round foot, where it reaches the visible front.
function arriveAtRound(points, [centerU, centerV], radius) {
  const [u] = points.at(-1);
  return [...points.slice(0, -1), [u, roundCoordinate(centerV + Math.sqrt(radius ** 2 - (u - centerU) ** 2))]];
}

function solidFaces({ kind, at: [u, v, z], size: [du, dv, dz] }, project) {
  return kind === "store" ? cylinderFaces(project, [u + du / 2, v + dv / 2, z], du / 2, dz) : boxFaces(project, [u, v, z], [du, dv, dz]);
}

const solidPoints = (faces) => [faces.top, ...(faces.sides ?? [faces.left, faces.right]).map((side) => side.points ?? side)].flat();

// A platform's faces and its zone name centered on its end cap, the face toward +u.
function placePlatform({ index, at, size, label }, project) {
  const [u, v, z] = at,
    [du, dv, dz] = size;
  return {
    index,
    faces: boxFaces(project, at, size),
    end: uprightFaceTransform(project, [u + du, v + dv, z + dz], [0, -1]),
    label: { textLines: label, x: roundCoordinate(dv / 2), y: roundCoordinate((dz - label.height) / 2) },
  };
}

// A solid's faces, its icon on its roof, and its label and description centered on its front: a block's face toward
// +v, or a store's round front, where the text stands upright below the front of its roof.
function placeSolid(solid, project, textHeight, gap) {
  const [u, v, z] = solid.at,
    [du, dv, dz] = solid.size,
    badgeSize = BADGE_SIZES[BLOCK.badge].badgeSize,
    faces = solidFaces(solid, project),
    roof = { transform: flatFaceTransform(project, [u, v, z + dz]), x: roundCoordinate((du - badgeSize) / 2), y: roundCoordinate((dv - badgeSize) / 2) };
  if (solid.kind === "service") {
    const top = (dz - textHeight) / 2;
    return {
      ...solid,
      faces,
      roof,
      front: {
        face: "left",
        transform: uprightFaceTransform(project, [u, v + dv, z + dz], [1, 0]),
        label: { x: roundCoordinate(du / 2), y: roundCoordinate(top) },
        description: { x: roundCoordinate(du / 2), y: roundCoordinate(top + solid.label.height + gap) },
      },
    };
  }
  const [frontX, frontY] = project([u + du / 2 + du / (2 * Math.SQRT2), v + dv / 2 + dv / (2 * Math.SQRT2), z + dz]),
    halfWidth = du / Math.SQRT2,
    textWidth = Math.max(solid.label.width, solid.description?.width ?? 0),
    rise = (halfWidth * SLOPE) * (1 - Math.sqrt(1 - (textWidth / (2 * halfWidth)) ** 2)),
    top = frontY + (dz - rise - textHeight) / 2;
  return {
    ...solid,
    faces,
    roof,
    front: {
      face: "round",
      label: { x: frontX, y: roundCoordinate(top) },
      description: { x: frontX, y: roundCoordinate(top + solid.label.height + gap) },
    },
  };
}

function FrontText({ solid }) {
  const { colors } = useTheme(),
    { label, description } = solid.front;
  return (
    <>
      <TextLines textLines={solid.label} x={label.x} y={label.y} anchor="middle" textColor={colors.strong} />
      {solid.description && <TextLines textLines={solid.description} x={description.x} y={description.y} anchor="middle" textColor={colors.muted} />}
    </>
  );
}

export function ZonePlatformsBody({ layout, options }) {
  const theme = useTheme(),
    colors = itemColors(layout.count, { colors: "palette", palette: options.palette || theme.colors.palette }),
    paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return (
    <g>
      {layout.platforms.map((platform) => (
        <StyleSolid
          key={`platform-${platform.index}`}
          faces={platform.faces}
          color={mixHex(colors[platform.index], theme.colors.surface, PLATFORM.tint)}
          treatment={paint}
          labels={{
            right: (
              <g transform={platform.end}>
                <TextLines textLines={platform.label.textLines} x={platform.label.x} y={platform.label.y} anchor="middle" />
              </g>
            ),
          }}
        />
      ))}
      <g transform={layout.floor}>
        {layout.routes.map((points, index) => (
          <Connector key={index} route="orthogonal" points={points} head color={theme.colors.muted} lineWidth={LINK_WIDTH} />
        ))}
      </g>
      {layout.shadows.map((shadow, index) => <SolidShadow key={`shadow-${index}`} kind={shadow.kind} points={shadow.points} />)}
      {layout.solids.map((solid, index) => {
        const text = <FrontText solid={solid} />;
        return (
          <StyleSolid
            key={`solid-${index}`}
            faces={solid.faces}
            color={mixHex(colors[solid.index], theme.colors.surface, BLOCK.tint)}
            treatment={paint}
            labels={{
              top: (
                <g transform={solid.roof.transform}>
                  <Badge icon={solid.icon} size={BLOCK.badge} x={solid.roof.x} y={solid.roof.y} color={colors[solid.index]} />
                </g>
              ),
              [solid.front.face]: solid.front.transform ? <g transform={solid.front.transform}>{text}</g> : text,
            }}
          />
        );
      })}
    </g>
  );
}
