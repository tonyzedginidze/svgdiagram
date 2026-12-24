import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, LegendItem, Marker, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, boxFaces, contactShadow, evenCeil, flatFaceTransform,
  intersectParts, isometricPaintOrder, itemColors, measureLegendItem, mixHex, roundCoordinate, spreadLabels, styleGeometry, styleText, uprightFaceTransform, useTheme,
  measureBadgeLabel, visibleParts, wrapLines,
} from "svgdiagram-ai/kit";

// Corners of each layer's square, in the order its nodes are given: back, right, front, left, in frame-edge units.
const RING = Object.freeze([[0, 0], [1, 0], [1, 1], [0, 1]]);
export const CORNERS = RING.length;
// A raised three-quarter view: the frame turns azimuth degrees from corner-on and the eye looks down elevation degrees,
// so the far bottom corner and the near top corner, which a true isometric view stacks on one spot, stand apart.
const VIEW = Object.freeze({ azimuth: 24, elevation: 26 });
const RADIANS = Math.PI / 180;
const AXES = Object.freeze({
  ux: Math.cos(VIEW.azimuth * RADIANS), uy: Math.sin(VIEW.azimuth * RADIANS) * Math.sin(VIEW.elevation * RADIANS),
  vx: -Math.sin(VIEW.azimuth * RADIANS), vy: Math.cos(VIEW.azimuth * RADIANS) * Math.sin(VIEW.elevation * RADIANS),
  zz: Math.cos(VIEW.elevation * RADIANS),
});
// The frame's edge from cube center to cube center, a node cube's edge, a rod's square section, and how far each bottom
// cube's contact band reaches past its footprint, all in grid units.
const FRAME = Object.freeze({ edge: 232, cube: 64, rod: 18, shadowSpread: 4 });
// How far a rod moves from its color toward the theme's surface: lighter than the cubes it joins, so the nodes lead.
const ROD = Object.freeze({ layerTint: 0.3, linkTint: 0.45 });
// A cube's number lies in the nearest face it fits whole, clear of rods and nearer cubes by margin page pixels.
const NUMBER = Object.freeze({ margin: 6, faces: ["left", "right", "top"] });
// Labels: the text column's widest line and its word cap, the number badge on the column's inner side, the gaps between
// them, and the leader's stub out of the frame's outline, the gutter it crosses, and the level reach into the badge.
const LABEL = Object.freeze({ text: 210, badge: "md", textGap: 10, titleGap: 2, gap: 14, gutter: 56, stub: 8, reach: 12 });
// The key of the two layers under the frame, the gap between its items, and the note saying what a rod means.
const KEY = Object.freeze({ gap: 14, itemGap: 24, maxWidth: 180, noteGap: 8, note: "Each rod is a supplied link" });

const project = ([u, v, z]) => [roundCoordinate(u * AXES.ux + v * AXES.vx), roundCoordinate(u * AXES.uy + v * AXES.vy - z * AXES.zz)];

// Where each node stands: its layer (0 on top) and its corner on that layer's square, in the order given.
function nodePlaces(nodes, layerLabels) {
  const counts = layerLabels.map(() => 0);
  return nodes.map((node) => {
    const layer = layerLabels.indexOf(node.layer);
    return { layer, corner: counts[layer]++ };
  });
}

// Whether two node labels are neighbours on the frame: consecutive corners of one layer, or one corner in both layers.
export function latticeNeighbours(nodes, layerLabels) {
  const places = new Map(nodePlaces(nodes, layerLabels).map((place, index) => [nodes[index].label, place]));
  return (from, to) => {
    const a = places.get(from), b = places.get(to);
    if (a.layer === b.layer) return [1, CORNERS - 1].includes(Math.abs(a.corner - b.corner));
    return a.corner === b.corner;
  };
}

// A node's number as its cube and label show it.
const numberText = (index) => String(index + 1).padStart(2, "0");

const rangesOf = ({ at, size }) => at.map((low, axis) => [low, low + size[axis]]);

// Where a face's own frame sits: its transform for drawn content, its width and height, and the page point of a local
// point, so a number's whole rectangle can be checked against what covers the face.
function faceFrame([u, v, z], face) {
  if (face === "left") {
    return {
      transform: uprightFaceTransform(project, [u[0], v[1], z[1]], [1, 0]), width: (u[1] - u[0]) * AXES.ux, height: (z[1] - z[0]) * AXES.zz,
      point: ([x, y]) => project([u[0] + x / AXES.ux, v[1], z[1] - y / AXES.zz]),
    };
  }
  if (face === "right") {
    return {
      transform: uprightFaceTransform(project, [u[1], v[1], z[1]], [0, -1]), width: (v[1] - v[0]) * -AXES.vx, height: (z[1] - z[0]) * AXES.zz,
      point: ([x, y]) => project([u[1], v[1] + x / AXES.vx, z[1] - y / AXES.zz]),
    };
  }
  return {
    transform: flatFaceTransform(project, [u[0], v[0], z[1]], [1, 0], [0, 1]), width: u[1] - u[0], height: v[1] - v[0],
    point: ([x, y]) => project([u[0] + x, v[0] + y, z[1]]),
  };
}

// The first face, nearest the viewer first, whose number rectangle (grown by the margin) lies inside the face and clear
// of every solid painted after the cube; null when every face is covered there.
function numberFace(cube, number, covers) {
  const ranges = rangesOf(cube);
  for (const face of NUMBER.faces) {
    const frame = faceFrame(ranges, face);
    const x = (frame.width - number.width) / 2, y = (frame.height - number.height) / 2;
    const [left, top, right, bottom] = [x - NUMBER.margin, y - NUMBER.margin, x + number.width + NUMBER.margin, y + number.height + NUMBER.margin];
    const grown = [[left, top], [right, top], [right, bottom], [left, bottom]].map(frame.point);
    if (visibleParts(grown, [cube.faces[face]]).length) continue;
    if (covers.some((cover) => intersectParts(grown, cover).length)) continue;
    return { face, transform: frame.transform, x: roundCoordinate(frame.width / 2), y: roundCoordinate(y) };
  }
  return null;
}

const boundsOf = (points) => ({
  left: Math.min(...points.map(([x]) => x)), right: Math.max(...points.map(([x]) => x)),
  top: Math.min(...points.map(([, y]) => y)), bottom: Math.max(...points.map(([, y]) => y)),
});

export function layoutCubeLattice({ layers, nodes, edges }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const { edge, cube: size, rod } = FRAME, half = size / 2;
  const layerLabels = layers.map((layer) => layer.label);
  const places = nodePlaces(nodes, layerLabels);
  const centerOf = ({ layer, corner }) => [RING[corner][0] * edge, RING[corner][1] * edge, half + (layers.length - 1 - layer) * edge];

  const cubes = nodes.map((node, index) => {
    const center = centerOf(places[index]);
    const at = center.map((value) => value - half);
    return { kind: "cube", index, node, place: places[index], center, at, size: [size, size, size], faces: boxFaces(project, at, [size, size, size]) };
  });
  const byLabel = new Map(cubes.map((cube) => [cube.node.label, cube]));
  const rods = edges.map(({ from, to }, index) => {
    const [a, b] = [byLabel.get(from), byLabel.get(to)];
    const axis = a.center.findIndex((value, dimension) => value !== b.center[dimension]);
    const [low, high] = [a, b].map((cube) => cube.center[axis]).sort((first, second) => first - second);
    const at = a.center.map((value, dimension) => (dimension === axis ? low + half : value - rod / 2));
    const extent = [rod, rod, rod].map((value, dimension) => (dimension === axis ? high - low - size : value));
    const sameLayer = a.place.layer === b.place.layer;
    return { kind: "rod", index, layer: sameLayer ? a.place.layer : null, at, size: extent, faces: boxFaces(project, at, extent) };
  });

  const painted = isometricPaintOrder([...rods, ...cubes]);
  const numbers = new Map(cubes.map((cube) => [cube.index, wrapLines(numberText(cube.index), { style: TYPE_SCALE.display, maxWidth: size, measureText })]));
  const faceNumbers = new Map(painted.flatMap((solid, order) => {
    if (solid.kind !== "cube") return [];
    const covers = painted.slice(order + 1).flatMap((nearer) => Object.values(nearer.faces));
    const placed = numberFace(solid, numbers.get(solid.index), covers);
    return placed ? [[solid.index, placed]] : [];
  }));

  const frame = boundsOf([...cubes, ...rods].flatMap((solid) => Object.values(solid.faces).flat()));
  const middle = (frame.left + frame.right) / 2;
  const anchored = cubes.map((cube) => {
    const [u, v] = rangesOf(cube);
    const left = project([cube.center[0], cube.center[1], 0])[0] < middle;
    const [x, y] = project(left ? [u[0], v[1], cube.center[2]] : [u[1], v[0], cube.center[2]]);
    return { cube, side: left ? "left" : "right", anchorX: x, anchorY: y };
  });

  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;
  const labels = anchored.map((entry) => {
    const { node } = entry.cube;
    const title = wrapLines(node.label, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const description = wrapLines(node.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const textHeight = title.height + LABEL.titleGap + description.height;
    return { ...entry, number: measureBadgeLabel(numberText(entry.cube.index), { size: LABEL.badge, measureText }), title, description, textHeight, height: Math.max(badgeSize, textHeight) };
  });
  const tops = new Map(["left", "right"].flatMap((side) => {
    const column = labels.filter((label) => label.side === side).sort((first, second) => first.anchorY - second.anchorY);
    const placed = spreadLabels(column.map((label) => ({ center: label.anchorY, height: label.height })), { top: -Infinity, gap: LABEL.gap });
    return column.map((label, index) => [label, placed[index]]);
  }));

  const placed = labels.map((label) => {
    const left = label.side === "left", out = left ? -1 : 1;
    const top = tops.get(label), y = roundCoordinate(top + label.height / 2);
    const edgeX = left ? frame.left - LABEL.gutter : frame.right + LABEL.gutter;
    const badgeX = left ? edgeX - badgeSize : edgeX, textX = left ? badgeX - LABEL.textGap : badgeX + badgeSize + LABEL.textGap;
    const textWidth = Math.max(label.title.width, label.description.width);
    const stubX = (left ? frame.left : frame.right) + out * LABEL.stub;
    const leader = [[label.anchorX, label.anchorY], [stubX, label.anchorY], [edgeX - out * LABEL.reach, y], [edgeX, y]].map((point) => point.map(roundCoordinate));
    return {
      ...label, leader, anchor: left ? "end" : "start",
      badgeX: roundCoordinate(badgeX), badgeY: roundCoordinate(y - badgeSize / 2), textX: roundCoordinate(textX), textY: roundCoordinate(y - label.textHeight / 2),
      box: { left: left ? textX - textWidth : badgeX, right: left ? badgeX + badgeSize : textX + textWidth, top, bottom: top + label.height },
    };
  });

  const shadows = cubes.filter((cube) => cube.at[2] === 0).map((cube) => {
    const [u, v] = rangesOf(cube);
    return contactShadow(project, [[u[0], v[0]], [u[1], v[0]], [u[1], v[1]], [u[0], v[1]]], 0, FRAME.shadowSpread);
  });
  const ground = boundsOf(shadows.flat());
  const keyItems = layers.map((layer) => measureLegendItem({ label: layer.label }, { maxWidth: KEY.maxWidth, measureText }));
  const keyWidth = keyItems.reduce((sum, item) => sum + item.width, 0) + KEY.itemGap * (keyItems.length - 1);
  const keyTop = roundCoordinate(Math.max(frame.bottom, ground.bottom) + KEY.gap);
  const keyHeight = Math.max(...keyItems.map((item) => item.height));
  let keyX = roundCoordinate(middle - keyWidth / 2);
  const key = keyItems.map((item, index) => {
    const entry = { item, layer: index, x: keyX, y: keyTop };
    keyX = roundCoordinate(keyX + item.width + KEY.itemGap);
    return entry;
  });
  const note = wrapLines(localize(KEY.note), { style: TYPE_SCALE.small, maxWidth: LABEL.text, measureText });
  const noteX = roundCoordinate(middle), noteY = roundCoordinate(keyTop + keyHeight + KEY.noteGap);

  const extent = {
    left: Math.min(frame.left, ground.left, middle - keyWidth / 2, middle - note.width / 2, ...placed.map(({ box }) => box.left)),
    right: Math.max(frame.right, ground.right, middle + keyWidth / 2, middle + note.width / 2, ...placed.map(({ box }) => box.right)),
    top: Math.min(frame.top, ...placed.map(({ box }) => box.top)),
    bottom: Math.max(noteY + note.height, ...placed.map(({ box }) => box.bottom)),
  };
  return {
    width: evenCeil(extent.right - extent.left + padding * 2), height: evenCeil(extent.bottom - extent.top + padding * 2),
    shiftX: roundCoordinate(padding - extent.left), shiftY: roundCoordinate(padding - extent.top),
    painted, faceNumbers, numbers, labels: placed, shadows, key, note, noteX, noteY,
  };
}

// A cube's number in the strongest ink its face's colors allow.
function FaceNumber(props) {
  return <TextLines {...props} anchor="middle" textColor={useTheme().colors.strong} />;
}

export function CubeLatticeBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const fills = itemColors(2, { colors: "palette", palette: options.palette || colors.palette });
  const rodFills = [...fills.map((fill) => mixHex(fill, colors.surface, ROD.layerTint)), mixHex(colors.muted, colors.surface, ROD.linkTint)];
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      {layout.shadows.map((points, index) => <SolidShadow key={index} kind="contact" points={points} />)}
      {layout.painted.map((solid) => {
        if (solid.kind === "rod") return <StyleSolid key={`rod-${solid.index}`} faces={solid.faces} color={rodFills[solid.layer ?? fills.length]} treatment={paint} />;
        const placed = layout.faceNumbers.get(solid.index);
        return <StyleSolid key={`cube-${solid.index}`} faces={solid.faces} color={fills[solid.place.layer]} treatment={paint} labels={placed ? {
          [placed.face]: <g transform={placed.transform}><FaceNumber textLines={layout.numbers.get(solid.index)} x={placed.x} y={placed.y} /></g>,
        } : {}} />;
      })}
      {layout.labels.map((label) => {
        const color = fills[label.cube.place.layer];
        return <g key={label.cube.index}>
          {label.leader.slice(1).map((point, segment) => {
            const [x1, y1] = label.leader[segment], [x2, y2] = point;
            return x1 === x2 && y1 === y2 ? null : <Connector key={segment} x1={x1} y1={y1} x2={x2} y2={y2} route="straight" lineWidth={1} cap="round" color={colors.muted} />;
          })}
          <Marker x={label.leader[0][0]} y={label.leader[0][1]} size="sm" color={color} />
          <Badge label={label.number} size={LABEL.badge} x={label.badgeX} y={label.badgeY} radius="full" color={color} variant="solid" />
          <TextLines textLines={label.title} x={label.textX} y={label.textY} anchor={label.anchor} textColor={colors.strong} />
          <TextLines textLines={label.description} x={label.textX} y={label.textY + label.title.height + LABEL.titleGap} anchor={label.anchor} textColor={colors.muted} />
        </g>;
      })}
      {layout.key.map((entry) => <LegendItem key={entry.layer} legendItem={entry.item} x={entry.x} y={entry.y} color={fills[entry.layer]} />)}
      <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}
