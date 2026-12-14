import React from "react";
import {
  PlotAnnotation,
  plotAnnotationCorners,
  boxFaces,
  contactShadow,
  diagonalFloor,
  evenCeil,
  flowRows,
  isometricProjection,
  mixHex,
  prismFaces,
  roundCoordinate,
  seriesColors,
  shadowFootprint,
  SolidShadow,
  styleGeometry,
  StyleSolid,
  styleText,
  Surface,
  TextLines,
  TYPE_SCALE,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// Every initiative is one equal block: side grid units square, at least a true cube tall and tall enough for its title
// beside it, unitX page pixels per grid unit; blocks stand on their period's tile in supplied order, first at the bottom.
const BLOCK = Object.freeze({ unitX: 14, side: 2.2, pastel: 0.4, contactSpread: 0.06 });
// A period is a square floor tile of this height with its stack at the center; touching tiles meet corner to corner in
// one row across the page, so each stack's titles hover in the gap before the next stack.
const TILE = Object.freeze({ height: 8, tint: 0.55 });
// Each period's count of initiatives stands countGap pixels above its stack.
const COUNT = Object.freeze({ gap: 6 });
// Titles sit gap pixels right of their block's right edge, wrap at maxWidth and widen for complete words;
// a block is at least padding pixels taller than its title on each side.
const TITLE = Object.freeze({ maxWidth: 100, keyWidth: 150, gap: 6, padding: 4 });
// The plinth's room behind the cast shadows, in front of and beside the tiles (in grid units), the padding of the
// period names on its front face, and the least gap between neighbouring period names.
const FLOOR = Object.freeze({ margin: { back: 0.4, front: 0.6, side: 0.4 }, labelPadding: 7, nameGap: 12 });
// The stream key under the plinth: one small block per stream, its projected half-width, and the spacing.
const KEY = Object.freeze({ unitX: 7, gap: 12, glyphGap: 6, entryGap: 16, rowGap: 6 });

const trueCubeHeight = (side, unitX) => (2 * side * unitX) / Math.sqrt(3);

export function layoutPeriodTileStacks({ periods, groups, initiatives }, measureText, options) {
  const geometry = styleGeometry(options), style = styleText(options);
  const titles = initiatives.map((initiative) => wrapLines(initiative.title, { style: TYPE_SCALE.small, maxWidth: TITLE.maxWidth * geometry.textScale, wordCap: Infinity, measureText }));
  const names = periods.map((period) => wrapLines(period, { style: style.description, maxWidth: TITLE.keyWidth * geometry.textScale, wordCap: Infinity, measureText }));
  const counts = periods.map((period) => wrapLines(String(initiatives.filter((initiative) => initiative.period === period).length), { style: style.title, maxWidth: TITLE.keyWidth, measureText }));
  const keyNames = groups.map((group) => wrapLines(group.name, { style: style.description, maxWidth: TITLE.keyWidth * geometry.textScale, wordCap: Infinity, measureText }));
  const { unitX, side } = BLOCK;
  const blockHeight = evenCeil(Math.max(trueCubeHeight(side, unitX), ...titles.map((title) => title.height + TITLE.padding * 2)));
  const titleWidth = Math.max(...titles.map((title) => title.width));
  // Neighbouring stacks stand one tile diagonal apart, room for a stack and its titles with a gap on each side, and the
  // diagonal holds the period name.
  const tile = Math.max(side + (2 * TITLE.gap + titleWidth) / (2 * unitX), (Math.max(...names.map((name) => name.width)) + FLOOR.nameGap) / (2 * unitX));
  const band = evenCeil(Math.max(...names.map((name) => name.height)) + FLOOR.labelPadding * 2);
  const stacks = periods.map((period, index) => {
    const origin = [tile * index, -tile * index];
    const at = [origin[0] + (tile - side) / 2, origin[1] + (tile - side) / 2];
    const members = initiatives.flatMap((initiative, member) => (initiative.period === period ? [member] : []));
    return {
      origin,
      at,
      members,
      footprint: [at, [at[0] + side, at[1]], [at[0] + side, at[1] + side], [at[0], at[1] + side]],
      height: members.length * blockHeight,
    };
  });
  const floorProjection = isometricProjection({ x: 0, y: 0, unitX, unitZ: 1 });
  const shadows = stacks.map((stack) => shadowFootprint(floorProjection, stack.footprint, stack.height));
  const tileCorners = stacks.flatMap(({ origin: [u, v] }) => [[u, v], [u + tile, v], [u + tile, v + tile], [u, v + tile]]);
  const floorOutline = diagonalFloor(tileCorners, shadows.flat(), FLOOR.margin);
  const groupIndex = (name) => groups.findIndex((group) => group.name === name);

  const place = (project) => {
    const floor = prismFaces(project, floorOutline, -band, band);
    const frontY = Math.max(...floor.top.map(([, y]) => y));
    const frontXs = floor.top.filter(([, y]) => y === frontY).map(([x]) => x);
    const keyY = roundCoordinate(frontY + band + KEY.gap);
    const keyEntries = keyNames.map((name, group) => ({ group, name, width: 2 * KEY.unitX + KEY.glyphGap + name.width }));
    const keyHeight = Math.max(...keyNames.map((name) => name.height), 2 * trueCubeHeight(1, KEY.unitX));
    const keyRows = flowRows(keyEntries, { maxWidth: Math.max(...frontXs) - Math.min(...frontXs), gap: KEY.entryGap, rowGap: KEY.rowGap, rowHeight: keyHeight });
    const layout = {
      floor,
      names: stacks.map((stack, index) => ({
        textLines: names[index],
        x: project([stack.origin[0] + tile / 2, stack.origin[1] + tile / 2, 0])[0],
        y: roundCoordinate(frontY + (band - names[index].height) / 2),
      })),
      tiles: stacks.map((stack) => boxFaces(project, [...stack.origin, 0], [tile, tile, TILE.height])),
      stacks: stacks.map((stack, index) => ({
        count: {
          textLines: counts[index],
          x: project([stack.at[0] + side / 2, stack.at[1] + side / 2, 0])[0],
          y: roundCoordinate(project([...stack.at, TILE.height + stack.height])[1] - COUNT.gap - counts[index].height),
        },
        shadows: stack.members.length > 0 && {
          cast: shadows[index].map(([u, v]) => project([u, v, TILE.height])),
          contact: contactShadow(project, stack.footprint, TILE.height, BLOCK.contactSpread),
        },
        blocks: stack.members.map((member, level) => {
          const base = TILE.height + level * blockHeight;
          const [edgeX, edgeY] = project([stack.at[0] + side, stack.at[1], base + blockHeight / 2]);
          return {
            group: groupIndex(initiatives[member].group),
            faces: boxFaces(project, [...stack.at, base], [side, side, blockHeight]),
            title: { textLines: titles[member], x: roundCoordinate(edgeX + TITLE.gap), y: roundCoordinate(edgeY - titles[member].height / 2) },
          };
        }),
      })),
      key: keyRows.lines.flatMap((line) => line.items.map(({ item, x }) => {
        const left = Math.min(...frontXs) + x, center = keyY + line.y + keyHeight / 2;
        const glyphProject = isometricProjection({ x: roundCoordinate(left + KEY.unitX), y: roundCoordinate(center + trueCubeHeight(1, KEY.unitX) / 2), unitX: KEY.unitX, unitZ: 1 });
        return {
          group: item.group,
          glyph: boxFaces(glyphProject, [0, 0, 0], [1, 1, trueCubeHeight(1, KEY.unitX)]),
          textLines: item.name,
          x: roundCoordinate(left + 2 * KEY.unitX + KEY.glyphGap),
          y: roundCoordinate(center - item.name.height / 2),
        };
      })),
    };
    for (const stack of layout.stacks) {
      stack.count.annotation = { x: stack.count.x - stack.count.textLines.width / 2, y: stack.count.y, width: stack.count.textLines.width, height: stack.count.textLines.height };
      for (const block of stack.blocks) block.title.annotation = { x: block.title.x, y: block.title.y, width: block.title.textLines.width, height: block.title.textLines.height };
    }
    layout.annotations = layout.stacks.flatMap((stack) => [stack.count.annotation, ...stack.blocks.map((block) => block.title.annotation)]);
    return layout;
  };

  const draft = place(isometricProjection({ x: 0, y: 0, unitX, unitZ: 1 }));
  const points = [
    ...draft.annotations.flatMap(plotAnnotationCorners),
    ...draft.floor.top,
    ...draft.floor.sides.flatMap((side) => side.points),
    ...draft.stacks.flatMap((stack) => stack.blocks.flatMap((block) => Object.values(block.faces).flat())),
    ...draft.key.flatMap((entry) => [...Object.values(entry.glyph).flat(), [entry.x + entry.textLines.width, entry.y + entry.textLines.height]]),
  ];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  const pad = geometry.padding;
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    ...place(isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), unitX, unitZ: 1 })),
  };
}

export function PeriodTileStacksBody({ layout, groupCount, options }) {
  const theme = useTheme();
  const colors = seriesColors(groupCount, { palette: options.palette || theme.colors.palette, theme }).map((color) => mixHex(color, theme.colors.surface, BLOCK.pastel));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const tileColor = mixHex(theme.colors.edge, theme.colors.surface, TILE.tint);
  const names = <g>{layout.names.map((name, index) => <TextLines key={index} textLines={name.textLines} x={name.x} y={name.y} anchor="middle" />)}</g>;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.floor} color={theme.colors.edge} treatment={paint} labels={{ left: names }} />
    {layout.tiles.map((faces, index) => <StyleSolid key={index} faces={faces} color={tileColor} treatment={paint} />)}
    {layout.stacks.map((stack, index) => stack.shadows && <SolidShadow key={index} kind="cast" points={stack.shadows.cast} />)}
    {layout.stacks.map((stack, index) => stack.shadows && <SolidShadow key={index} kind="contact" points={stack.shadows.contact} />)}
    {layout.stacks.map((stack, index) => <g key={index}>
      {stack.blocks.map((block, level) => <StyleSolid key={level} faces={block.faces} color={colors[block.group]} treatment={paint} />)}
      <PlotAnnotation {...stack.count.annotation}>
        <TextLines textLines={stack.count.textLines} x={stack.count.x} y={stack.count.y} anchor="middle" />
      </PlotAnnotation>
    </g>)}
    {layout.stacks.flatMap((stack, index) => stack.blocks.map((block, level) => (
      <PlotAnnotation key={`${index}-${level}`} {...block.title.annotation}>
        <TextLines textLines={block.title.textLines} x={block.title.x} y={block.title.y} />
      </PlotAnnotation>
    )))}
    {layout.key.map((entry, index) => <g key={index}>
      <StyleSolid faces={entry.glyph} color={colors[entry.group]} treatment={paint} />
      <TextLines textLines={entry.textLines} x={entry.x} y={entry.y} textColor={theme.colors.muted} />
    </g>)}
  </g>;
}
