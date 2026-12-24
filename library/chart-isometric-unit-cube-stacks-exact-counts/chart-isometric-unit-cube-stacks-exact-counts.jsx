import React from "react";
import {
  englishLabels,
  boxFaces,
  contactShadow,
  diagonalFloor,
  diagonalFloorPoint,
  evenCeil,
  isometricPaintOrder,
  isometricProjection,
  itemColors,
  mixHex,
  prismFaces,
  roundCoordinate,
  shadowFootprint,
  SolidShadow,
  styleGeometry,
  StyleSolid,
  styleText,
  Surface,
  TextLines,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// Every count is that many unit cubes packed into one block: FOOTPRINT.u along the lit left face by FOOTPRINT.v deep,
// filled layer by layer from the back row, so each full layer is ten and the partial top layer shows the ones.
export const FOOTPRINT = Object.freeze({ u: 5, v: 2 });
export const LAYER_SIZE = FOOTPRINT.u * FOOTPRINT.v;
// Projected half-width of one cube edge; a true cube rises 2 / sqrt(3) of it. Seams between cubes are surface lines.
const CUBE = Object.freeze({ unitX: 13, seam: 1, pastel: 0.4 });
// Blocks stand corner-on along the floor's diagonal, never covering each other; the least empty run between neighbors
// across the page, in cube units, the gap above each block's count, and how far its contact shadow spreads.
const BLOCK = Object.freeze({ gap: 3, countGap: 6, contactSpread: 0.08 });
// The floor's room behind the cast shadows, in front of and beside the blocks and names (in cube units), and the
// padding of its label band.
const FLOOR = Object.freeze({ margin: { back: 0.8, front: 0.8, side: 0.8 }, labelPadding: 7 });
// How long a category name may run before wrapping, and how far one long word may widen it.
const LABEL = Object.freeze({ maxWidth: 104, wordCap: 150, gap: 12 });
// The key under the floor: its one-cube glyph and spacing.
const KEY = Object.freeze({ gap: 10, glyphGap: 6, maxWidth: 420 });

const unitZ = (2 * CUBE.unitX) / Math.sqrt(3);

// A block's cubes as at most three boxes, back to front: its full layers, then the top layer's full rows and the cubes
// left over in its next row.
function blockBoxes(count, [u0, v0]) {
  const layers = Math.floor(count / LAYER_SIZE), rest = count % LAYER_SIZE;
  const rows = Math.floor(rest / FOOTPRINT.u), loose = rest % FOOTPRINT.u;
  return isometricPaintOrder([
    layers && { at: [u0, v0, 0], size: [FOOTPRINT.u, FOOTPRINT.v, layers] },
    rows && { at: [u0, v0, layers], size: [FOOTPRINT.u, rows, 1] },
    loose && { at: [u0, v0 + rows, layers], size: [loose, 1, 1] },
  ].filter(Boolean));
}

// The edges between a box's unit cubes on each of its visible faces, as page segments.
function unitSeams(project, [u0, v0, z0], [du, dv, dz]) {
  const inner = (from, size) => Array.from({ length: size - 1 }, (_, index) => from + index + 1);
  const u1 = u0 + du, v1 = v0 + dv, z1 = z0 + dz;
  const segment = (from, to) => [project(from), project(to)];
  return {
    top: [...inner(u0, du).map((u) => segment([u, v0, z1], [u, v1, z1])), ...inner(v0, dv).map((v) => segment([u0, v, z1], [u1, v, z1]))],
    left: [...inner(u0, du).map((u) => segment([u, v1, z0], [u, v1, z1])), ...inner(z0, dz).map((z) => segment([u0, v1, z], [u1, v1, z]))],
    right: [...inner(v0, dv).map((v) => segment([u1, v, z0], [u1, v, z1])), ...inner(z0, dz).map((z) => segment([u1, v0, z], [u1, v1, z]))],
  };
}

export function layoutUnitCubeStacks({ bars, unit }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options);
  const counts = bars.map((bar) => wrapLines(String(bar.value), { style: style.title, maxWidth: LABEL.wordCap, measureText }));
  const names = bars.map((bar) => wrapLines(bar.label, { style: style.description, maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText }));
  const key = wrapLines(localize("= 1 {0}, {1} per full layer", [unit, LAYER_SIZE]), { style: style.description, maxWidth: KEY.maxWidth, measureText });
  const nameWidth = Math.max(...names.map((name) => name.width));
  const pitch = Math.max(FOOTPRINT.u, FOOTPRINT.v, (FOOTPRINT.u + FOOTPRINT.v + BLOCK.gap) / 2, (nameWidth + LABEL.gap) / (2 * CUBE.unitX));
  const band = evenCeil(Math.max(...names.map((name) => name.height)) + FLOOR.labelPadding * 2);
  const stacks = bars.map((bar, index) => {
    const at = [pitch * index, -pitch * index];
    const footprint = [at, [at[0] + FOOTPRINT.u, at[1]], [at[0] + FOOTPRINT.u, at[1] + FOOTPRINT.v], [at[0], at[1] + FOOTPRINT.v]];
    const along = 2 * pitch * index + (FOOTPRINT.u - FOOTPRINT.v) / 2, reach = names[index].width / 2 / CUBE.unitX;
    return {
      at,
      footprint,
      layers: Math.ceil(bar.value / LAYER_SIZE),
      nameEnds: [diagonalFloorPoint([along - reach, FOOTPRINT.u + FOOTPRINT.v]), diagonalFloorPoint([along + reach, FOOTPRINT.u + FOOTPRINT.v])],
    };
  });
  const floorProjection = isometricProjection({ x: 0, y: 0, unitX: CUBE.unitX, unitZ });
  const shadows = stacks.map((stack) => shadowFootprint(floorProjection, stack.footprint, stack.layers));
  const floorOutline = diagonalFloor(stacks.flatMap((stack) => [...stack.footprint, ...stack.nameEnds]), shadows.flat(), FLOOR.margin);

  const place = (project) => {
    const floor = prismFaces(project, floorOutline, -band / unitZ, band / unitZ);
    const frontY = Math.max(...floor.top.map(([, y]) => y));
    const keyX = Math.min(...floor.top.filter(([, y]) => y === frontY).map(([x]) => x));
    const blocks = bars.map((bar, index) => {
      const { at, footprint, layers } = stacks[index];
      const [center] = project([at[0] + FOOTPRINT.u / 2, at[1] + FOOTPRINT.v / 2, 0]);
      const peak = project([...at, layers])[1];
      return {
        boxes: blockBoxes(bar.value, at).map((box) => ({ faces: boxFaces(project, box.at, box.size), seams: unitSeams(project, box.at, box.size) })),
        shadows: bar.value > 0 && { cast: shadows[index].map(([u, v]) => project([u, v, 0])), contact: contactShadow(project, footprint, 0, BLOCK.contactSpread) },
        footprint: bar.value ? undefined : boxFaces(project, [...at, 0], [FOOTPRINT.u, FOOTPRINT.v, 0]).top,
        count: { textLines: counts[index], x: center, y: roundCoordinate(peak - BLOCK.countGap - counts[index].height) },
        name: { textLines: names[index], x: center, y: roundCoordinate(frontY + (band - names[index].height) / 2) },
      };
    });
    const keyY = roundCoordinate(frontY + band + KEY.gap);
    const glyphProject = isometricProjection({ x: keyX + CUBE.unitX, y: roundCoordinate(keyY + key.height / 2 + unitZ / 2), unitX: CUBE.unitX, unitZ });
    return {
      floor,
      blocks,
      key: { glyph: boxFaces(glyphProject, [0, 0, 0], [1, 1, 1]), textLines: key, x: roundCoordinate(keyX + CUBE.unitX * 2 + KEY.glyphGap), y: keyY },
    };
  };

  const draft = place(isometricProjection({ x: 0, y: 0, unitX: CUBE.unitX, unitZ }));
  const points = [
    ...draft.floor.top,
    ...draft.floor.sides.flatMap((side) => side.points),
    ...draft.blocks.flatMap((block) => [...block.boxes.flatMap((box) => Object.values(box.faces).flat()), [block.count.x - block.count.textLines.width / 2, block.count.y], [block.count.x + block.count.textLines.width / 2, block.count.y]]),
    ...Object.values(draft.key.glyph).flat(),
    [draft.key.x + draft.key.textLines.width, draft.key.y + draft.key.textLines.height],
  ];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  const pad = geometry.padding;
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    ...place(isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), unitX: CUBE.unitX, unitZ })),
  };
}

function Seams({ segments, color }) {
  return <g>{segments.map(([[x1, y1], [x2, y2]], index) => <line key={index} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={CUBE.seam} />)}</g>;
}

const seamLabels = (seams, color) => Object.fromEntries(Object.entries(seams).filter(([, segments]) => segments.length).map(([face, segments]) => [face, <Seams segments={segments} color={color} />]));

export function UnitCubeStacksBody({ layout, options }) {
  const theme = useTheme();
  const colors = itemColors(layout.blocks.length, { colors: "palette", palette: options.palette || theme.colors.palette });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const names = <g>{layout.blocks.map((block, index) => <TextLines key={index} textLines={block.name.textLines} x={block.name.x} y={block.name.y} anchor="middle" />)}</g>;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.floor} color={theme.colors.edge} treatment={paint} labels={{ left: names }} />
    {layout.blocks.map((block, index) => block.shadows && <SolidShadow key={index} kind="cast" points={block.shadows.cast} />)}
    {layout.blocks.map((block, index) => block.shadows && <SolidShadow key={index} kind="contact" points={block.shadows.contact} />)}
    {layout.blocks.map((block, index) => <g key={index}>
      {block.footprint && <polygon points={block.footprint.join(" ")} fill="none" stroke={theme.colors.line} strokeWidth={1} strokeDasharray="3 3" />}
      {block.boxes.map((box, boxIndex) => (
        <StyleSolid key={boxIndex} faces={box.faces} color={mixHex(colors[index], theme.colors.surface, CUBE.pastel)} treatment={paint} labels={seamLabels(box.seams, theme.colors.surface)} />
      ))}
      <TextLines textLines={block.count.textLines} x={block.count.x} y={block.count.y} anchor="middle" />
    </g>)}
    <StyleSolid faces={layout.key.glyph} color={mixHex(theme.colors.muted, theme.colors.surface, CUBE.pastel)} treatment={paint} />
    <TextLines textLines={layout.key.textLines} x={layout.key.x} y={layout.key.y} textColor={theme.colors.muted} />
  </g>;
}
