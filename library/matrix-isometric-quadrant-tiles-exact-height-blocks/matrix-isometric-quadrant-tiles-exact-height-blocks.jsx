import React from "react";
import {
  englishLabels,
  PlotAnnotation,
  plotAnnotationCorners,
  Axis,
  SolidShadow,
  StyleSolid,
  Surface,
  TextLines,
  amountFormatter,
  boxFaces,
  castShadow,
  contactShadow,
  evenCeil,
  isometricPaintOrder,
  isometricProjection,
  itemColors,
  measureMatrixAxis,
  mixHex,
  prismFaceFills,
  textOn,
  roundCoordinate,
  shadowFootprint,
  spreadLabels,
  styleGeometry,
  styleText,
  uprightFaceTransform,
  useTheme,
  valuePosition,
  wrapEyebrow,
  wrapLines,
} from "svgdiagram-ai/kit";

// Reading order of the matrix: high y is the back of the floor, high x its right; the palette follows this order.
export const QUADRANT_POSITIONS = Object.freeze(["top-left", "top-right", "bottom-left", "bottom-right"]);

// The floor plane: u runs right and down along the x axis, v left and down from high y to low y, so the plinth's two
// front faces carry the axes, low x at the left corner and low y at the front corner.
const SLOPE = 1 / Math.sqrt(3);
const UNIT = Object.freeze({ unitX: 1, unitY: SLOPE, unitZ: 1 });
// Each quadrant's blocks stand in one corner-on row across the page, and every quadrant owns its own run of page
// columns, in this order from left to right: low-x quadrants on the left, high-x on the right, so no block, label or
// name ever stands in front of another quadrant's.
const COLUMN_ORDER = Object.freeze(["bottom-left", "top-left", "bottom-right", "top-right"]);
const BLOCK = Object.freeze({
  // Least half-width of a block's footprint, and the room its label keeps from the footprint's sides.
  minHalfWidth: 24,
  labelInset: 10,
  // Height of the largest amount: every block rises from the tile at this many pixels per largest amount.
  plotHeight: 150,
  // Gap between a block's top corner and its value, and how far its contact shadow spreads on the tile.
  valueGap: 6,
  contactSpread: 2,
  // How far a block moves from its quadrant color toward the theme's surface.
  pastel: 0.4,
});
// How long an item name may run before wrapping, and how far one long word may widen it.
const LABEL = Object.freeze({ maxWidth: 72, nameWidth: 140 });
const TILE = Object.freeze({
  // A tile's slab height, its pale tint, and the floor units it keeps clear inside its edges.
  height: 4,
  tint: 0.72,
  margin: 10,
  // The plinth showing between tiles, drawing the matrix's split lines.
  gutter: 12,
  // Gap below a row's front corners before its quadrant name.
  nameGap: 10,
});
// The plinth's rim around the tiles, the room below its axis labels, how far shadows keep from its edges, and how far
// each axis stops short of the face's ends, so the two axes' end labels part at the shared front corner.
const PLINTH = Object.freeze({ margin: 14, padBottom: 8, shadowInset: 2, axisInset: 16 });
// The key under the plinth's left corner: a small block, the gap from the plinth, and the gap to its text.
const KEY = Object.freeze({ halfWidth: 7, height: 18, gap: 12, glyphGap: 8 });
// Largest tile side tried before the layout gives up; a fit is always found far below it.
const MAX_TILE = 4000;

const project0 = isometricProjection({ x: 0, y: 0, ...UNIT });
const toUv = ([x, d]) => [(x + d) / 2, (d - x) / 2];
const inside = ([u, v], [u0, v0, u1, v1]) => u >= u0 && u <= u1 && v >= v0 && v <= v1;
const square = ([u, v], side) => [[u, v], [u + side, v], [u + side, v + side], [u, v + side]];

export function layoutQuadrantBlocks({ xAxis, yAxis, quadrants, valueLabel, nodes, prefix, suffix }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options);
  const format = amountFormatter(nodes.map((node) => node.value), { prefix, suffix }, localize.language);
  const wrap = (text, textStyle) => wrapLines(text, { style: textStyle, maxWidth: LABEL.maxWidth * geometry.textScale, wordCap: Infinity, measureText });
  const items = nodes.map((node) => ({ ...node, name: wrap(node.label, style.description), amount: wrap(format(node.value), style.title) }));
  const half = evenCeil(Math.max(BLOCK.minHalfWidth, ...items.map((item) => (Math.max(item.name.width, item.amount.width) + BLOCK.labelInset) / 2)));
  const highest = Math.max(...nodes.map((node) => node.value));
  const groups = COLUMN_ORDER.map((position) => {
    const quadrant = quadrants.find((entry) => entry.position === position);
    const members = items.filter((item) => item.quadrant === position);
    const name = wrapEyebrow(quadrant.title, { maxWidth: Math.max(LABEL.nameWidth, members.length * half * 2), wordCap: Infinity, measureText });
    return {
      position,
      index: QUADRANT_POSITIONS.indexOf(position),
      name,
      width: Math.max(members.length * half * 2, name.width),
      blocks: members.map((item) => ({ ...item, height: highest === 0 ? 0 : roundCoordinate(valuePosition(item.value, 0, highest) * BLOCK.plotHeight) })),
    };
  });

  const axisNeed = Math.max(...[xAxis, yAxis].map((axis) => measureMatrixAxis(axis, { minLength: 1, measureText }).length));
  const plinthTop = (axes) => evenCeil(Math.max(...axes.map((axis) => axis.reach)) + PLINTH.padBottom);
  let tile = evenCeil(Math.max(half * 2 + TILE.margin * 2, (axisNeed + PLINTH.axisInset * 2 - PLINTH.margin * 2 - TILE.gutter) / 2)), placed;
  while (!(placed = placeGroups(groups, tile, half, geometry.gap))) {
    tile += 2;
    if (tile > MAX_TILE) throw new Error("Quadrant blocks found no floor that holds every row");
  }

  const floor = tile * 2 + TILE.gutter;
  const faceLength = floor + PLINTH.margin * 2;
  const axisLength = faceLength - PLINTH.axisInset * 2 - 2;
  const axes = { x: measureMatrixAxis(xAxis, { minLength: axisLength, measureText }), y: measureMatrixAxis(yAxis, { minLength: axisLength, measureText }) };
  const thickness = plinthTop([axes.x, axes.y]);
  const base = thickness + TILE.height;
  const keyText = wrapLines(localize("Block height: {0}", [valueLabel]), { style: style.description, maxWidth: LABEL.nameWidth * 3, wordCap: Infinity, measureText });

  const place = (project) => {
    const plinth = { at: [-PLINTH.margin, -PLINTH.margin, 0], size: [faceLength, faceLength, thickness] };
    const tiles = QUADRANT_POSITIONS.map((position, index) => {
      const [u0, v0] = tileOrigin(position, tile);
      return { index, at: [u0, v0, thickness], size: [tile, tile, TILE.height] };
    });
    const blocks = placed.flatMap((group) => group.blocks.map((block) => ({ ...block, index: group.index, at: [block.uv[0], block.uv[1], base], size: [half, half, block.height] })));
    const [leftX, leftY] = project([-PLINTH.margin, floor + PLINTH.margin, 0]);
    const keyTop = roundCoordinate(leftY + (KEY.halfWidth * 2 + keyText.width + KEY.glyphGap) * SLOPE + KEY.gap);
    const glyphProject = isometricProjection({ x: leftX + KEY.halfWidth, y: roundCoordinate(keyTop + keyText.height / 2 + KEY.height / 2 - KEY.halfWidth * SLOPE), unitX: 1, unitZ: 1 });
    const layout = {
      plinth: {
        faces: boxFaces(project, plinth.at, plinth.size),
        xFace: uprightFaceTransform(project, [-PLINTH.margin, floor + PLINTH.margin, thickness], [1, 0]),
        yFace: uprightFaceTransform(project, [floor + PLINTH.margin, floor + PLINTH.margin, thickness], [0, -1]),
      },
      tiles: isometricPaintOrder(tiles).map((entry) => ({ ...entry, faces: boxFaces(project, entry.at, entry.size) })),
      shadows: blocks.filter((block) => block.height > 0).flatMap((block) => {
        const footprint = square(block.uv, half);
        return [
          { kind: "cast", points: castShadow(project, footprint, base, block.height) },
          { kind: "contact", points: contactShadow(project, footprint, base, BLOCK.contactSpread) },
        ];
      }),
      names: placed.map((group) => {
        const [x, y] = project([...toUv(group.nameAt), base]);
        return { index: group.index, textLines: group.name, x, y: roundCoordinate(y - (group.blocks.length ? 0 : group.name.height / 2)) };
      }),
      blocks: isometricPaintOrder(blocks).map((block) => {
        const faces = boxFaces(project, block.at, block.size);
        const [center, top] = project([block.uv[0], block.uv[1], base + block.height]);
        const valueY = roundCoordinate(top - BLOCK.valueGap - block.amount.height);
        return { ...block, faces, center, valueY, nameY: roundCoordinate(valueY - block.name.height) };
      }),
      key: {
        glyph: boxFaces(glyphProject, [0, 0, 0], [KEY.halfWidth, KEY.halfWidth, KEY.height]),
        textLines: keyText,
        x: roundCoordinate(leftX + KEY.halfWidth * 2 + KEY.glyphGap),
        y: keyTop,
      },
    };
    for (const block of layout.blocks) block.annotation = { x: block.center - Math.max(block.name.width, block.amount.width) / 2, y: block.nameY, width: Math.max(block.name.width, block.amount.width), height: block.valueY + block.amount.height - block.nameY };
    layout.annotations = layout.blocks.map((block) => block.annotation);
    return layout;
  };

  const draft = place(project0);
  const points = [
    ...draft.annotations.flatMap(plotAnnotationCorners),
    ...Object.values(draft.plinth.faces).flat(),
    ...draft.shadows.flatMap((shadow) => shadow.points),
    ...draft.blocks.flatMap((block) => [...Object.values(block.faces).flat()]),
    ...Object.values(draft.key.glyph).flat(),
    [draft.key.x + draft.key.textLines.width, draft.key.y + draft.key.textLines.height],
  ];
  const [minX, minY] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis])));
  const [maxX, maxY] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
  const pad = geometry.padding;
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    axes,
    ...place(isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), ...UNIT })),
  };
}

function tileOrigin(position, tile) {
  const column = position.endsWith("right") ? 1 : 0, row = position.startsWith("bottom") ? 1 : 0;
  return [column * (tile + TILE.gutter), row * (tile + TILE.gutter)];
}

// Spreads the quadrants' column runs across the page as near their tiles' centers as the gap allows, then stands each
// run's blocks on its tile's center row with its name in front of them; null when a block, its shadow or a name would
// leave its tile or the plinth, so the caller tries a larger tile.
function placeGroups(groups, tile, half, gap) {
  const floor = tile * 2 + TILE.gutter;
  const centerOf = (position) => {
    const [u0, v0] = tileOrigin(position, tile);
    return [u0 + tile / 2, v0 + tile / 2];
  };
  const starts = spreadLabels(groups.map((group) => {
    const [u, v] = centerOf(group.position);
    return { center: u - v, height: group.width };
  }), { top: -floor, bottom: floor, gap });
  const plinth = [-PLINTH.margin + PLINTH.shadowInset, -PLINTH.margin + PLINTH.shadowInset, floor + PLINTH.margin - PLINTH.shadowInset, floor + PLINTH.margin - PLINTH.shadowInset];
  const placed = [];
  for (const [index, group] of groups.entries()) {
    const [u0, v0] = tileOrigin(group.position, tile);
    const room = [u0 + TILE.margin, v0 + TILE.margin, u0 + tile - TILE.margin, v0 + tile - TILE.margin];
    const [cu, cv] = centerOf(group.position), depth = cu + cv;
    const runStart = starts[index] + (group.width - group.blocks.length * half * 2) / 2;
    const blocks = group.blocks.map((block, order) => {
      const [u, v] = toUv([runStart + half + order * half * 2, depth]);
      return { ...block, uv: [roundCoordinate(u - half / 2), roundCoordinate(v - half / 2)] };
    });
    const nameX = starts[index] + group.width / 2;
    const nameTop = blocks.length ? depth + half + TILE.nameGap / SLOPE : depth - group.name.height / (2 * SLOPE);
    const nameCorners = [[nameX - group.name.width / 2, nameTop], [nameX + group.name.width / 2, nameTop], [nameX - group.name.width / 2, nameTop + group.name.height / SLOPE], [nameX + group.name.width / 2, nameTop + group.name.height / SLOPE]];
    const fits = blocks.every((block) => {
      const footprint = square(block.uv, half);
      return footprint.every((point) => inside(point, room)) && shadowFootprint(project0, footprint, block.height).every((point) => inside(point, plinth));
    }) && nameCorners.every((corner) => inside(toUv(corner), room));
    if (!fits) return null;
    placed.push({ ...group, blocks, nameAt: [nameX, nameTop] });
  }
  return placed;
}

export function QuadrantBlocksBody({ layout, options }) {
  const theme = useTheme();
  const colors = itemColors(QUADRANT_POSITIONS.length, { colors: "palette", palette: options.palette || theme.colors.palette });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const axisLine = theme.colors.muted;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid
      faces={layout.plinth.faces}
      color={theme.colors.edge}
      treatment={paint}
      labels={{
        left: <g transform={layout.plinth.xFace}><Axis axis={layout.axes.x} x={PLINTH.axisInset} y={0} side="bottom" lineColor={axisLine} /></g>,
        right: <g transform={layout.plinth.yFace}><Axis axis={layout.axes.y} x={PLINTH.axisInset} y={0} side="bottom" lineColor={axisLine} /></g>,
      }}
    />
    {layout.tiles.map((entry) => <StyleSolid key={entry.index} faces={entry.faces} color={mixHex(colors[entry.index], theme.colors.surface, TILE.tint)} treatment={paint} />)}
    {layout.shadows.map((shadow, index) => <SolidShadow key={index} kind={shadow.kind} points={shadow.points} />)}
    {layout.names.map((name) => <TextLines key={name.index} textLines={name.textLines} x={name.x} y={name.y} anchor="middle" textColor={textOn(prismFaceFills(mixHex(colors[name.index], theme.colors.surface, TILE.tint), theme).top)} />)}
    {layout.blocks.map((block, index) => <g key={index}>
      {block.height > 0
        ? <StyleSolid faces={block.faces} color={mixHex(colors[block.index], theme.colors.surface, BLOCK.pastel)} treatment={paint} />
        : <polygon points={block.faces.top.join(" ")} fill="none" stroke={theme.colors.muted} strokeWidth={1} strokeDasharray="3 3" />}
      <PlotAnnotation {...block.annotation}>
        <TextLines textLines={block.name} x={block.center} y={block.nameY} anchor="middle" textColor={theme.colors.body} />
        <TextLines textLines={block.amount} x={block.center} y={block.valueY} anchor="middle" />
      </PlotAnnotation>
    </g>)}
    <StyleSolid faces={layout.key.glyph} color={mixHex(theme.colors.muted, theme.colors.surface, BLOCK.pastel)} treatment={paint} />
    <TextLines textLines={layout.key.textLines} x={layout.key.x} y={layout.key.y} textColor={theme.colors.muted} />
  </g>;
}
