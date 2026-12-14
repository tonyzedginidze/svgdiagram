import React from "react";
import {
  Icon,
  SolidShadow,
  StyleSolid,
  TextLines,
  TYPE_SCALE,
  accentShade,
  castShadow,
  contactShadow,
  evenCeil,
  isometricProjection,
  mixHex,
  prismFaces,
  styleGeometry,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// The hex grid in doubled columns: a row's tiles sit two columns apart and the next row's tiles one column to either
// side, so (row + column) is always even. The hub stands at the grid's center.
export const GRID = Object.freeze({ rows: 5, columns: 9, hub: Object.freeze({ row: 2, column: 4 }) });
// Side-face height of every prism, and how much higher the hub prism stands than the rest.
const PRISM = Object.freeze({ height: 44, raise: 22 });
// Clearance between a label block and the edges of its top face. Labels sit half the hub's raise back from the face
// center, so a label just behind the hub clears the hub's raised front edge by the same margin as every other edge.
const FACE = Object.freeze({ inset: 8, shift: PRISM.raise / 2 });
// Label wrap width, and how far one long word may widen it.
const LABEL = Object.freeze({ maxWidth: 92 });
// Inline icon left of a label.
const ICON = Object.freeze({ size: 18, gap: 6 });
// The page half-width each tile gives up to the seam between touching tiles, so the side of the tile behind shows in it.
const SEAM = 3;
// How far each tile's contact shadow spreads past its foot on the floor.
const CONTACT_SPREAD = 6;
// How far a tile's palette color moves toward the card surface before shading: cells pastel, the hub deeper.
const TINT = Object.freeze({ cell: 0.55, hub: 0.3 });
// Room around the cluster for the faces' rounded corners.
const MARGIN = 2;

// A pointy-top hexagon around a tile center in projected units: a counts tile half-widths, b quarter tile heights.
const HEXAGON = Object.freeze([[0, -2], [1, -1], [1, 1], [0, 2], [-1, 1], [-1, -1]]);

export function touching(first, second) {
  const rows = Math.abs(first.row - second.row), columns = Math.abs(first.column - second.column);
  return (rows === 0 && columns === 2) || (rows === 1 && columns === 1);
}

function labelBlock(label, icon, style, measureText) {
  const text = wrapLines(label, { style, maxWidth: LABEL.maxWidth, wordCap: 20 * style.size, measureText });
  const iconWidth = icon ? ICON.size + ICON.gap : 0;
  return { text, icon, width: iconWidth + text.width, height: Math.max(text.height, icon ? ICON.size : 0) };
}

// The tile half-width a centered label block needs on a top face whose slanted edges rise one third of a half-width per
// half-width, shifted back by FACE.shift.
function halfWidthFor(block) {
  return Math.max(block.width / 2 + FACE.inset, 1.5 * (block.height / 2 + FACE.inset + FACE.shift) + block.width / 4);
}

export function layoutHoneycomb(p, measureText) {
  const { hub } = GRID;
  const tiles = [
    { ...hub, isHub: true, top: PRISM.height + PRISM.raise, block: labelBlock(p.hub.label, p.hub.icon, TYPE_SCALE.title, measureText) },
    ...p.cells.map((cell) => ({
      row: cell.row,
      column: cell.column,
      isHub: false,
      top: PRISM.height,
      block: labelBlock(cell.label, cell.icon, TYPE_SCALE.bodyStrong, measureText),
    })),
  ];
  const half = evenCeil(Math.max(...tiles.map((tile) => halfWidthFor(tile.block))) + SEAM);
  const unit = { unitX: half, unitY: half / 3, unitZ: 1 };
  const scale = (half - SEAM) / half;
  const floor = ([a, b]) => [(a + b) / 2, (b - a) / 2];
  const placed = tiles
    .map((tile) => {
      const footprint = HEXAGON.map(([a, b]) => floor([tile.column + a * scale, 3 * tile.row + b * scale]));
      return { ...tile, footprint, middle: [...floor([tile.column, 3 * tile.row]), tile.top] };
    })
    .sort((first, second) => first.row - second.row || first.column - second.column);
  const shadowsOf = (project) => placed.flatMap((tile) => [
    { kind: "cast", points: castShadow(project, tile.footprint, 0, tile.top) },
    { kind: "contact", points: contactShadow(project, tile.footprint, 0, CONTACT_SPREAD / half) },
  ]);
  const draft = isometricProjection({ x: 0, y: 0, ...unit });
  const points = [
    ...placed.flatMap((tile) => { const faces = prismFaces(draft, tile.footprint, 0, tile.top); return [faces.top, ...faces.sides.map((side) => side.points)].flat(); }),
    ...shadowsOf(draft).flatMap((shadow) => shadow.points),
  ];
  const [minX, minY] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis])));
  const [maxX, maxY] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
  const project = isometricProjection({ x: MARGIN - minX, y: MARGIN - minY, ...unit });
  return {
    tiles: placed.map((tile) => {
      const [centerX, centerY] = project(tile.middle);
      return { ...tile, faces: prismFaces(project, tile.footprint, 0, tile.top), center: [centerX, centerY - FACE.shift] };
    }),
    shadows: shadowsOf(project),
    width: evenCeil(maxX - minX + MARGIN * 2),
    height: evenCeil(maxY - minY + MARGIN * 2),
  };
}

// The hub takes the palette's first color. Cells take the next three by their lattice class, which differs between any
// two touching tiles, so neighbors never share a color however the cluster is shaped.
function tileColor(tile, palette) {
  if (tile.isHub) return palette[0];
  const latticeClass = ((((tile.column - 3 * tile.row) / 2) % 3) + 3) % 3;
  return palette[(1 + latticeClass) % palette.length];
}

function TileLabel({ tile, iconColor }) {
  const { block } = tile;
  const left = tile.center[0] - block.width / 2, topY = tile.center[1] - block.height / 2;
  const textX = left + (block.icon ? ICON.size + ICON.gap : 0);
  return (
    <g>
      {block.icon && <Icon icon={block.icon} x={left} y={tile.center[1] - ICON.size / 2} size={ICON.size} color={iconColor} />}
      <TextLines textLines={block.text} x={textX} y={topY + (block.height - block.text.height) / 2} />
    </g>
  );
}

export function HoneycombBody({ layout, options }) {
  const theme = useTheme();
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return (
    <g>
      {layout.shadows.map((shadow, index) => <SolidShadow key={index} kind={shadow.kind} points={shadow.points} />)}
      {layout.tiles.map((tile) => {
        const color = tileColor(tile, theme.colors.palette);
        return (
          <StyleSolid
            key={`${tile.row}-${tile.column}`}
            faces={tile.faces}
            color={mixHex(color, theme.colors.surface, tile.isHub ? TINT.hub : TINT.cell)}
            treatment={paint}
            labels={{ top: <TileLabel tile={tile} iconColor={accentShade(color, theme)} /> }}
          />
        );
      })}
    </g>
  );
}
