import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, Marker, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, boxFaces, contactShadow, evenCeil, flatFaceTransform, isometricPaintOrder,
  isometricProjection, roundCoordinate, seriesColors, spreadLabels, styleGeometry, styleText, uprightFaceTransform, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// True isometric view in grid pixels: a block's edges run at 30° and its upright edges keep their length.
const VIEW = Object.freeze({ unitX: Math.sqrt(3) / 2, unitY: 0.5, unitZ: 1 });
// The cube's edge in grid pixels, the seam left open between neighbouring blocks, how far each tier floats above the
// one below it, and how far the contact band reaches past the bottom tier.
const CUBE = Object.freeze({ size: 216, seam: 6, lift: 10, shadowSpread: 8 });
// The assembly for each count, top tier first: a tier is cut across u or v into parts, or stays whole, and is so many
// sixths of the cube tall. Neighbouring tiers cut crosswise so the blocks interlock, and every block reaches the cube's
// outline, where its leader leaves for the label column on its side.
const ASSEMBLIES = Object.freeze({
  3: [{ cut: "u", parts: 2, sixths: 3 }, { cut: "whole", side: "left", sixths: 3 }],
  4: [{ cut: "u", parts: 2, sixths: 3 }, { cut: "v", parts: 2, sixths: 3 }],
  5: [{ cut: "u", parts: 3, sixths: 2 }, { cut: "v", parts: 2, sixths: 4 }],
  6: [{ cut: "u", parts: 3, sixths: 2 }, { cut: "v", parts: 2, sixths: 2 }, { cut: "whole", side: "left", sixths: 2 }],
  7: [{ cut: "u", parts: 3, sixths: 2 }, { cut: "v", parts: 2, sixths: 2 }, { cut: "u", parts: 2, sixths: 2 }],
  8: [{ cut: "u", parts: 3, sixths: 2 }, { cut: "v", parts: 2, sixths: 2 }, { cut: "u", parts: 3, sixths: 2 }],
});
// Where a block's leader leaves the outline: the face that carries its number, the label column it runs to, and the
// point on the shrunken box ([low, high] per axis) where it starts.
const ANCHORS = Object.freeze({
  topLeft: { face: "top", side: "left", at: ([u, v, z]) => [u[0], (v[0] + v[1]) / 2, z[1]] },
  topBack: { face: "top", side: "right", at: ([u, v, z]) => [(u[0] + u[1]) / 2, v[0], z[1]] },
  leftEdge: { face: "left", side: "left", at: ([u, v, z]) => [u[0], v[1], (z[0] + z[1]) / 2] },
  rightEdge: { face: "right", side: "right", at: ([u, v, z]) => [u[1], v[0], (z[0] + z[1]) / 2] },
  bottomLeft: { face: "left", side: "left", at: ([u, v, z]) => [(u[0] + u[1]) / 2, v[1], z[0]] },
  bottomRight: { face: "right", side: "right", at: ([u, v, z]) => [u[1], (v[0] + v[1]) / 2, z[0]] },
});
// Labels: the text column's widest line, the icon badge on the column's inner side, and the gaps between them. A leader
// steps stub px out of the cube's outline, slants across the gutter and meets the badge level over its last reach px.
const LABEL = Object.freeze({ text: 220, wordCap: 340, badge: "md", textGap: 10, titleGap: 2, gap: 16, gutter: 60, stub: 8, reach: 12 });
// The block numbers lie in their faces with at least this margin to the face's edges.
const NUMBER = Object.freeze({ margin: 6 });
// The note under the cube saying the block sizes carry no value.
const NOTE = Object.freeze({ text: "Block sizes are schematic", gap: 14 });

// Which anchor a part takes: top tiers reach the upper outline, the bottom tier its lower edges, and a middle tier its
// two upright outline edges, which only a whole tier or its two halves touch.
function anchorKind({ cut, side }, index, parts, role) {
  if (cut === "whole") return side === "left" ? "leftEdge" : "rightEdge";
  const first = index === 0, last = index === parts - 1;
  if (role === "middle" && parts !== 2) throw new Error("A middle tier must be cut in two to reach the outline");
  if (cut === "u") return { top: first ? "topLeft" : "topBack", bottom: last ? "bottomRight" : "bottomLeft", middle: first ? "leftEdge" : "rightEdge" }[role];
  return { top: first ? "topBack" : "topLeft", bottom: last ? "bottomLeft" : "bottomRight", middle: first ? "rightEdge" : "leftEdge" }[role];
}

function assemblyBlocks(count) {
  const tiers = ASSEMBLIES[count], sixth = CUBE.size / 6, half = CUBE.seam / 2;
  let floor = 0;
  return [...tiers].reverse().flatMap((tier, fromBottom) => {
    const z = [floor, floor + tier.sixths * sixth], rise = fromBottom * CUBE.lift;
    floor = z[1];
    const role = fromBottom === tiers.length - 1 ? "top" : fromBottom === 0 ? "bottom" : "middle";
    const parts = tier.parts ?? 1, step = CUBE.size / parts;
    return Array.from({ length: parts }, (_, index) => {
      const cut = [index * step, (index + 1) * step], whole = [0, CUBE.size];
      const ranges = [tier.cut === "u" ? cut : whole, tier.cut === "v" ? cut : whole, z].map(([low, high], axis) => [low + half + (axis === 2 ? rise : 0), high - half + (axis === 2 ? rise : 0)]);
      return { ranges, at: ranges.map(([low]) => low), size: ranges.map(([low, high]) => high - low), anchor: ANCHORS[anchorKind(tier, index, parts, role)] };
    });
  });
}

// The transform that lays a face's own frame into its plane, and the frame's width and height.
function faceFrame(project, [u, v, z], face) {
  if (face === "top") return { transform: flatFaceTransform(project, [u[0], v[1], z[1]], [0, -1], [1, 0]), width: v[1] - v[0], height: u[1] - u[0] };
  if (face === "left") return { transform: uprightFaceTransform(project, [u[0], v[1], z[1]], [1, 0]), width: (u[1] - u[0]) * VIEW.unitX, height: (z[1] - z[0]) * VIEW.unitZ };
  return { transform: uprightFaceTransform(project, [u[1], v[1], z[1]], [0, -1]), width: (v[1] - v[0]) * VIEW.unitX, height: (z[1] - z[0]) * VIEW.unitZ };
}

const boundsOf = (points) => ({
  left: Math.min(...points.map(([x]) => x)), right: Math.max(...points.map(([x]) => x)),
  top: Math.min(...points.map(([, y]) => y)), bottom: Math.max(...points.map(([, y]) => y)),
});

export function layoutCubeBlocks({ components }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const project = isometricProjection({ x: 0, y: 0, ...VIEW });
  const blocks = assemblyBlocks(components.length).map((block) => {
    const faces = boxFaces(project, block.at, block.size);
    const [x, y] = project(block.anchor.at(block.ranges));
    return { ...block, faces, anchorX: x, anchorY: y, frame: faceFrame(project, block.ranges, block.anchor.face) };
  });
  const sides = ["left", "right"].map((side) => blocks.filter((block) => block.anchor.side === side).sort((first, second) => first.anchorY - second.anchorY));
  const ordered = sides.flat();
  const cube = boundsOf(blocks.flatMap((block) => Object.values(block.faces).flat()));
  const shadow = contactShadow(project, [[0, 0], [CUBE.size, 0], [CUBE.size, CUBE.size], [0, CUBE.size]], 0, CUBE.shadowSpread);
  const ground = boundsOf(shadow);
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;

  const labels = ordered.map((block, index) => {
    const component = components[index];
    const number = wrapLines(String(index + 1).padStart(2, "0"), { style: TYPE_SCALE.display, maxWidth: block.frame.width, measureText });
    if (number.width > block.frame.width - NUMBER.margin * 2 || number.height > block.frame.height - NUMBER.margin * 2) throw new Error(`Block ${index + 1}'s face is too small for its number`);
    const title = wrapLines(component.title, { style: style.title, maxWidth: LABEL.text, wordCap: LABEL.wordCap, measureText });
    const description = wrapLines(component.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: LABEL.wordCap, measureText });
    const textHeight = title.height + LABEL.titleGap + description.height;
    return { block, component, number, title, description, textHeight, height: Math.max(badgeSize, textHeight) };
  });
  const tops = sides.map((column) => {
    const entries = labels.filter((label) => column.includes(label.block));
    return spreadLabels(entries.map((label) => ({ center: label.block.anchorY, height: label.height })), { top: -Infinity, gap: LABEL.gap });
  }).flat();

  const placed = labels.map((label, index) => {
    const { block } = label, left = block.anchor.side === "left", out = left ? -1 : 1;
    const top = tops[index], y = roundCoordinate(top + label.height / 2);
    const edge = left ? cube.left - LABEL.gutter : cube.right + LABEL.gutter;
    const badgeX = left ? edge - badgeSize : edge, textX = left ? badgeX - LABEL.textGap : badgeX + badgeSize + LABEL.textGap;
    const textWidth = Math.max(label.title.width, label.description.width);
    const stubX = (left ? cube.left : cube.right) + out * LABEL.stub;
    const leader = [[block.anchorX, block.anchorY], [stubX, block.anchorY], [edge - out * LABEL.reach, y], [edge, y]].map((point) => point.map(roundCoordinate));
    return {
      ...label, index, leader, anchor: left ? "end" : "start",
      badgeX: roundCoordinate(badgeX), badgeY: roundCoordinate(y - badgeSize / 2), textX: roundCoordinate(textX), textY: roundCoordinate(y - label.textHeight / 2),
      numberX: roundCoordinate(block.frame.width / 2), numberY: roundCoordinate((block.frame.height - label.number.height) / 2),
      box: { left: left ? textX - textWidth : badgeX, right: left ? badgeX + badgeSize : textX + textWidth, top, bottom: top + label.height },
    };
  });

  const note = wrapLines(localize(NOTE.text), { style: TYPE_SCALE.small, maxWidth: LABEL.text, measureText });
  const noteX = roundCoordinate((cube.left + cube.right) / 2), noteY = roundCoordinate(Math.max(cube.bottom, ground.bottom) + NOTE.gap);
  const extent = {
    left: Math.min(ground.left, ...placed.map(({ box }) => box.left)), right: Math.max(ground.right, ...placed.map(({ box }) => box.right)),
    top: Math.min(cube.top, ...placed.map(({ box }) => box.top)), bottom: Math.max(noteY + note.height, ...placed.map(({ box }) => box.bottom)),
  };
  return {
    width: evenCeil(extent.right - extent.left + padding * 2), height: evenCeil(extent.bottom - extent.top + padding * 2),
    shiftX: roundCoordinate(padding - extent.left), shiftY: roundCoordinate(padding - extent.top),
    painted: isometricPaintOrder(placed.map((label) => ({ at: label.block.at, size: label.block.size, label }))).map(({ label }) => label),
    labels: placed, shadow, note, noteX, noteY,
  };
}

// A block's number in the strongest ink its face's colors allow.
function FaceNumber(props) {
  return <TextLines {...props} anchor="middle" textColor={useTheme().colors.strong} />;
}

export function CubeBlocksBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const fills = seriesColors(layout.labels.length, { palette: options.palette || colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      <SolidShadow kind="contact" points={layout.shadow} />
      {layout.painted.map((label) => (
        <StyleSolid key={label.index} faces={label.block.faces} color={fills[label.index]} treatment={paint} labels={{
          [label.block.anchor.face]: <g transform={label.block.frame.transform}><FaceNumber textLines={label.number} x={label.numberX} y={label.numberY} /></g>,
        }} />
      ))}
      {layout.labels.map((label) => <g key={label.index}>
        {label.leader.slice(1).map((point, segment) => {
          const [x1, y1] = label.leader[segment], [x2, y2] = point;
          return x1 === x2 && y1 === y2 ? null : <Connector key={segment} x1={x1} y1={y1} x2={x2} y2={y2} route="straight" lineWidth={1} cap="round" color={colors.muted} />;
        })}
        <Marker x={label.leader[0][0]} y={label.leader[0][1]} size="sm" color={fills[label.index]} />
        <Badge icon={label.component.icon} size={LABEL.badge} x={label.badgeX} y={label.badgeY} radius="full" color={fills[label.index]} variant="solid" />
        <TextLines textLines={label.title} x={label.textX} y={label.textY} anchor={label.anchor} textColor={colors.strong} />
        <TextLines textLines={label.description} x={label.textX} y={label.textY + label.title.height + LABEL.titleGap} anchor={label.anchor} textColor={colors.muted} />
      </g>)}
      <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}
