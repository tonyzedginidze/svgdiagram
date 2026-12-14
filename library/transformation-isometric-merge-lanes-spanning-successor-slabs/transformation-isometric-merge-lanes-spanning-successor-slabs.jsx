import React from "react";
import {
  BADGE_SIZES,
  Badge,
  Connector,
  Pill,
  SolidShadow,
  StyleSolid,
  TextLines,
  boxFaces,
  castShadow,
  contactShadow,
  evenCeil,
  flatFaceTransform,
  isometricPaintOrder,
  isometricProjection,
  itemColors,
  measurePill,
  mixHex,
  roundCoordinate,
  shadowFootprint,
  styleGeometry,
  styleText,
  uprightFaceTransform,
  useTheme,
  wrapEyebrow,
  wrapLines,
} from "svgdiagram-ai/kit";

// The floor plane: u runs right and down along both rows, v left and down from the successor row at the back to the
// current row in front, so every lane runs up and to the right into the visible front face of its successor slab.
const SLOPE = 1 / Math.sqrt(3);
const BLOCK = Object.freeze({
  // Widest a block title wraps to on a front face; one longer word widens every block, which share one width.
  textWidth: 76,
  // The roof icon, and the clear floor-unit margin around it, which also sets each block's depth.
  badge: "sm",
  roofMargin: 5,
  // Floor units between neighbouring current blocks that fold into the same successor, and between successor groups,
  // so each group reads as one run above its slab.
  gap: 8,
  groupGap: 20,
  // How far a current block and a successor slab move from their successor's color toward the theme's surface: the
  // current blocks paler, the slab deeper, so the slab reads as what they become.
  currentTint: 0.62,
  successorTint: 0.36,
  // How far a retired block's neutral moves toward the surface.
  retiredTint: 0.25,
});
// The lanes between the rows: how much of each stays in view between the current block hiding its start and the slab
// it enters, and their weight.
const LANE = Object.freeze({ visible: 30, width: 2 });
const PLATFORM = Object.freeze({
  // Floor units of platform beside the rows and beyond the front row, and behind the back row's shadows.
  side: 8,
  front: 10,
  back: 6,
  // Vertical room around a heading on a platform's end cap.
  padY: 7,
  // How far each platform's neutral moves toward the surface: the current platform paler than the successor one.
  currentTint: 0.55,
  successorTint: 0.15,
});
// How far a solid's contact shadow spreads past its footprint.
const CONTACT_SPREAD = 3;
// Room around the floor for the faces' rounded corners and lit rims.
const MARGIN = 2;

// A solid hides the floor behind it up to this far along v, since the viewer looks down the (+u, +v, +z) diagonal.
const hiddenDepth = (height) => evenCeil(height / (2 * SLOPE));
const square = ([u, v], [du, dv]) => [[u, v], [u + du, v], [u + du, v + dv], [u, v + dv]];

// Current blocks in the order the slabs take them: each successor's blocks together, in supplied order, then the retired.
function mappedOrder(groups, nodes) {
  return [...groups.map((group) => nodes.filter((node) => node.group === group.name)), nodes.filter((node) => node.group === undefined)];
}

export function layoutMergeLanes(p, measureText, options) {
  const text = styleText(options),
    geometry = styleGeometry(options),
    padX = evenCeil(geometry.padding * 0.4),
    padY = evenCeil(geometry.padding * 0.4),
    wrap = (value, maxWidth) => wrapLines(value, { style: text.title, maxWidth, wordCap: Infinity, measureText }),
    runs = mappedOrder(p.groups, p.nodes),
    currentTexts = runs.map((run) => run.map((node) => wrap(node.label, BLOCK.textWidth))),
    // A slab's name needs its longest word to fit across the run of blocks it spans.
    longestWords = p.groups.map((group) => wrap(group.name, 1).width),
    badgeSize = BADGE_SIZES[BLOCK.badge].badgeSize,
    width = evenCeil(Math.max(
      ...currentTexts.flat().map((lines) => lines.width + padX * 2),
      ...p.groups.map((group, index) => (longestWords[index] + padX * 2 + BLOCK.gap) / runs[index].length - BLOCK.gap),
    )),
    depth = evenCeil(badgeSize + BLOCK.roofMargin * 2),
    retiredCount = runs.at(-1).length,
    pill = retiredCount ? measurePill(p.removedLabel, { measureText }) : undefined,
    runLength = (count) => count * (width + BLOCK.gap) - BLOCK.gap,
    // The retired run stands far enough from the last slab that its pill, centered over the run, clears that slab.
    retiredGap = pill ? Math.max(BLOCK.groupGap, evenCeil((pill.width - runLength(retiredCount)) / 2) + BLOCK.gap) : 0,
    spans = runs.reduce((placed, run, index) => {
      const start = index === 0 ? 0 : placed.at(-1).start + placed.at(-1).length + (index === p.groups.length ? retiredGap : BLOCK.groupGap);
      return [...placed, { start, length: runLength(run.length) }];
    }, []),
    slabTexts = p.groups.map((group, index) => wrap(group.name, spans[index].length - padX * 2)),
    currentHeight = evenCeil(Math.max(...currentTexts.flat().map((lines) => lines.height)) + padY * 2),
    slabHeight = evenCeil(Math.max(...slabTexts.map((lines) => lines.height)) + padY * 2),
    frontRow = depth + hiddenDepth(currentHeight) + LANE.visible,
    current = runs.flatMap((run, runIndex) => run.map((node, index) => ({
      kind: runIndex < p.groups.length ? "current" : "retired",
      group: runIndex,
      icon: node.icon,
      label: currentTexts[runIndex][index],
      at: [spans[runIndex].start + index * (width + BLOCK.gap), frontRow, 0],
      size: [width, depth, currentHeight],
    }))),
    slabs = p.groups.map((group, index) => ({
      kind: "successor",
      group: index,
      icon: group.icon,
      label: slabTexts[index],
      at: [spans[index].start, 0, 0],
      size: [spans[index].length, depth, slabHeight],
    })),
    unit = { unitX: 1, unitY: SLOPE, unitZ: 1 },
    draft = isometricProjection({ x: 0, y: 0, ...unit }),
    shadowBack = Math.min(...slabs.flatMap((slab) => shadowFootprint(draft, square(slab.at, slab.size), slab.size[2]).map(([, v]) => v))),
    seam = depth + roundCoordinate(LANE.visible / 2),
    floorStart = -PLATFORM.side,
    floorRun = Math.max(...current.map((block) => block.at[0] + width)) + PLATFORM.side * 2,
    contentBack = Math.min(-PLATFORM.side, shadowBack - PLATFORM.back),
    contentFront = frontRow + depth + PLATFORM.front,
    // Each heading wraps across its platform's end cap, which deepens only when one word is longer than the cap.
    headings = [[p.afterLabel, seam - contentBack], [p.beforeLabel, contentFront - seam]].map(([heading, cap]) => wrapEyebrow(heading, { maxWidth: cap - padX * 2, wordCap: Infinity, measureText })),
    endCap = (label) => evenCeil(label.width + padX * 2),
    floorBack = Math.min(contentBack, seam - endCap(headings[0])),
    floorFront = Math.max(contentFront, seam + endCap(headings[1])),
    sections = [
      { label: headings[0], back: floorBack, front: seam, tint: PLATFORM.successorTint },
      { label: headings[1], back: seam, front: floorFront, tint: PLATFORM.currentTint },
    ],
    thickness = evenCeil(Math.max(...headings.map((label) => label.height)) + PLATFORM.padY * 2),
    lift = (box) => ({ ...box, at: [box.at[0], box.at[1], thickness] }),
    solids = [...slabs, ...current].map(lift),
    lanes = current.map((block) => ({
      retired: block.kind === "retired",
      u: roundCoordinate(block.at[0] + width / 2),
      from: frontRow,
      to: depth,
    })),
    platforms = sections.map((section) => ({
      tint: section.tint,
      label: section.label,
      at: [floorStart, section.back, 0],
      size: [floorRun, section.front - section.back, thickness],
    })),
    place = (project) => ({
      platforms: platforms.map((platform) => placePlatform(platform, project)),
      floor: flatFaceTransform(project, [0, 0, thickness]),
      shadows: solids.flatMap((solid) => solidShadows(solid, project)),
      slabs: isometricPaintOrder(solids.filter((solid) => solid.kind === "successor")).map((solid) => placeSolid(solid, project)),
      current: isometricPaintOrder(solids.filter((solid) => solid.kind !== "successor")).map((solid) => placeSolid(solid, project)),
      pill: pill && placePill(pill, project([spans.at(-1).start + spans.at(-1).length / 2, depth, thickness])),
    }),
    layout = place(draft),
    points = [
      ...layout.platforms.flatMap((platform) => Object.values(platform.faces).flat()),
      ...[...layout.slabs, ...layout.current].flatMap((solid) => Object.values(solid.faces).flat()),
      ...layout.shadows.flatMap((shadow) => shadow.points),
      ...(layout.pill ? [[layout.pill.x, layout.pill.y], [layout.pill.x + pill.width, layout.pill.y + pill.height]] : []),
    ],
    [minX, minY] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis]))),
    [maxX, maxY] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
  return {
    width: evenCeil(maxX - minX + MARGIN * 2),
    height: evenCeil(maxY - minY + MARGIN * 2),
    count: p.groups.length,
    geometry,
    lanes,
    ...place(isometricProjection({ x: MARGIN - minX, y: MARGIN - minY, ...unit })),
  };
}

function solidShadows({ at, size }, project) {
  const footprint = square(at, size);
  return [
    { kind: "cast", points: castShadow(project, footprint, at[2], size[2]) },
    { kind: "contact", points: contactShadow(project, footprint, at[2], CONTACT_SPREAD) },
  ];
}

// The pill naming where retired blocks go stands on the back row's front edge, centered over their run.
function placePill(pill, [x, y]) {
  return { pill, x: roundCoordinate(x - pill.width / 2), y: roundCoordinate(y - pill.height) };
}

// A platform's faces and its heading centered on its end cap, the face toward +u.
function placePlatform({ tint, label, at, size }, project) {
  const [u, v, z] = at,
    [du, dv, dz] = size;
  return {
    tint,
    faces: boxFaces(project, at, size),
    end: uprightFaceTransform(project, [u + du, v + dv, z + dz], [0, -1]),
    label: { textLines: label, x: roundCoordinate(dv / 2), y: roundCoordinate((dz - label.height) / 2) },
  };
}

// A block's faces, its icon flat on its roof and its title centered on its front face, the face toward +v.
function placeSolid(solid, project) {
  const [u, v, z] = solid.at,
    [du, dv, dz] = solid.size,
    badgeSize = BADGE_SIZES[BLOCK.badge].badgeSize;
  return {
    ...solid,
    faces: boxFaces(project, solid.at, solid.size),
    roof: { transform: flatFaceTransform(project, [u, v, z + dz]), x: roundCoordinate((du - badgeSize) / 2), y: roundCoordinate((dv - badgeSize) / 2) },
    front: { transform: uprightFaceTransform(project, [u, v + dv, z + dz], [1, 0]), x: roundCoordinate(du / 2), y: roundCoordinate((dz - solid.label.height) / 2) },
  };
}

function FrontTitle({ solid }) {
  const { colors } = useTheme();
  return <g transform={solid.front.transform}><TextLines textLines={solid.label} x={solid.front.x} y={solid.front.y} anchor="middle" textColor={colors.strong} /></g>;
}

function Block({ solid, colors, treatment }) {
  const theme = useTheme(),
    hue = solid.kind === "retired" ? theme.colors.rule : colors[solid.group],
    tint = { current: BLOCK.currentTint, successor: BLOCK.successorTint, retired: BLOCK.retiredTint }[solid.kind];
  return (
    <StyleSolid
      faces={solid.faces}
      color={mixHex(hue, theme.colors.surface, tint)}
      treatment={treatment}
      labels={{
        ...(solid.icon && {
          top: <g transform={solid.roof.transform}><Badge icon={solid.icon} size={BLOCK.badge} x={solid.roof.x} y={solid.roof.y} color={solid.kind === "retired" ? theme.colors.muted : colors[solid.group]} /></g>,
        }),
        left: <FrontTitle solid={solid} />,
      }}
    />
  );
}

export function MergeLanesBody({ layout, options }) {
  const theme = useTheme(),
    colors = itemColors(layout.count, { colors: "palette", palette: options.palette || theme.colors.palette }),
    treatment = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return (
    <g>
      {layout.platforms.map((platform, index) => (
        <StyleSolid
          key={`platform-${index}`}
          faces={platform.faces}
          color={mixHex(theme.colors.edge, theme.colors.surface, platform.tint)}
          treatment={treatment}
          labels={{
            right: <g transform={platform.end}><TextLines textLines={platform.label.textLines} x={platform.label.x} y={platform.label.y} anchor="middle" /></g>,
          }}
        />
      ))}
      <g transform={layout.floor}>
        {layout.lanes.map((lane, index) => (
          <Connector
            key={index}
            x1={lane.u}
            y1={lane.from}
            x2={lane.u}
            y2={lane.to}
            head={!lane.retired}
            dash={lane.retired ? "dashed" : undefined}
            color={theme.colors.muted}
            lineWidth={LANE.width}
          />
        ))}
      </g>
      {layout.shadows.map((shadow, index) => <SolidShadow key={`shadow-${index}`} kind={shadow.kind} points={shadow.points} />)}
      {layout.slabs.map((solid, index) => <Block key={`slab-${index}`} solid={solid} colors={colors} treatment={treatment} />)}
      {layout.pill && <Pill pill={layout.pill.pill} x={layout.pill.x} y={layout.pill.y} color={theme.colors.muted} />}
      {layout.current.map((solid, index) => <Block key={`block-${index}`} solid={solid} colors={colors} treatment={treatment} />)}
    </g>
  );
}
