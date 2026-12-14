import React from "react";
import {
  BADGE_SIZES, Badge, Divider, Pill, StyleCard, TYPE_SCALE, TextFitError, TextLines, cardShadowReach, evenCeil, itemColors, measurePill, styleGeometry, styleText,
  useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A member tile: its badge over its name, the name wrapped to nameWidth (widened to nameWordCap for one long word), at
// least minWidth wide, nameGap below the badge, and gapX and gapY between neighboring tiles.
const TILE = Object.freeze({ nameWidth: 92, nameWordCap: 132, minWidth: 76, nameGap: 6, gapX: 8, gapY: 14 });
// A panel header: the category's badge size, the space between badge, title and count, and the most title lines a
// panel's width may leave it; below it, a rule ruleGap from the header and the tiles.
const HEADER = Object.freeze({ icon: "sm", gap: 8, maxLines: 2, ruleGap: 12 });
// The packing search: at most maxRows rows of at most maxPerRow panels, each panel at most maxTileRows tiles tall. The
// score weighs empty tile cells against a body shaped like a slide, width over height near aspect.
const PACK = Object.freeze({ maxRows: 4, maxPerRow: 4, maxTileRows: 6, aspect: 1.8, aspectWeight: 0.6 });

const NAME_STYLE = TYPE_SCALE.smallStrong;

function contiguousRows(count, maxRows, maxPerRow) {
  if (count === 0) return [[]];
  if (maxRows === 0) return [];
  return Array.from({ length: Math.min(count, maxPerRow) }, (_, at) => at + 1)
    .flatMap((size) => contiguousRows(count - size, maxRows - 1, maxPerRow).map((rest) => [size, ...rest]));
}

function cartesian(lists) {
  return lists.reduce((combos, list) => combos.flatMap((combo) => list.map((item) => [...combo, item])), [[]]);
}

// The title wrapped to the room a panel of width leaves beside its badge and count, or undefined when it takes more than
// HEADER.maxLines lines or a word does not fit.
function headerTitle(panel, width, { padding, titleStyle, measureText }) {
  const room = width - padding * 2 - panel.shadow - panel.iconWidth - panel.pill.width - HEADER.gap;
  if (room <= 0) return undefined;
  try {
    const block = wrapLines(panel.name, { style: titleStyle, maxWidth: room, measureText });
    return block.lines.length <= HEADER.maxLines ? block : undefined;
  } catch (error) {
    if (error instanceof TextFitError || error instanceof RangeError) return undefined;
    throw error;
  }
}

// Fits one row of panels, each tileRows tiles tall, into width: every panel takes the fewest columns its members and
// header need, the most crowded panel takes each spare whole column, and the last pixels widen every panel evenly.
function fillRow(row, tileRows, width, metrics) {
  const { pitchX, frame, panelGap } = metrics;
  const columns = row.map((panel) => Math.max(panel.minColumns, Math.ceil(Math.max(panel.entries.length, 1) / tileRows)));
  if (Math.max(...row.map((panel, at) => Math.ceil(panel.entries.length / columns[at]))) !== tileRows && row.some((panel) => panel.entries.length)) return undefined;
  const used = () => columns.reduce((sum, count) => sum + count * pitchX, 0) + row.length * frame + (row.length - 1) * panelGap;
  if (width === undefined) return { columns, width: used() };
  if (used() > width) return undefined;
  while (width - used() >= pitchX) {
    const crowded = row.reduce((best, panel, at) => (panel.entries.length / columns[at] > row[best].entries.length / columns[best] ? at : best), 0);
    columns[crowded] += 1;
  }
  const spare = width - used();
  const extras = row.map((_, at) => Math.floor(spare / row.length) + (at < spare % row.length ? 1 : 0));
  const empty = row.reduce((sum, panel, at) => sum + columns[at] * tileRows - panel.entries.length, 0) + (spare / pitchX) * tileRows;
  return { columns, extras, empty };
}

// The packing with the best score: contiguous rows in the supplied order, every row the same width, its panels the same
// height.
function packPanels(panels, metrics) {
  const { pitchX, pitchY, frame, headerEstimate } = metrics;
  const cells = panels.reduce((sum, panel) => sum + Math.max(panel.entries.length, 1), 0);
  let best;
  for (const sizes of contiguousRows(panels.length, PACK.maxRows, PACK.maxPerRow)) {
    const rows = sizes.map((size, at) => panels.slice(sizes.slice(0, at).reduce((sum, n) => sum + n, 0), sizes.slice(0, at + 1).reduce((sum, n) => sum + n, 0)));
    const tileRowChoices = rows.map((row) => Array.from({ length: PACK.maxTileRows }, (_, at) => at + 1).filter((tileRows) => fillRow(row, tileRows, undefined, metrics)));
    for (const tileRows of cartesian(tileRowChoices)) {
      const width = Math.max(...rows.map((row, at) => fillRow(row, tileRows[at], undefined, metrics).width));
      const fills = rows.map((row, at) => fillRow(row, tileRows[at], width, metrics));
      if (fills.some((fill) => !fill)) continue;
      const height = tileRows.reduce((sum, count) => sum + headerEstimate + frame + count * pitchY, 0);
      const empty = fills.reduce((sum, fill) => sum + fill.empty, 0);
      const score = empty / (empty + cells) + PACK.aspectWeight * Math.abs(Math.log(width / height / PACK.aspect));
      if (!best || score < best.score) best = { score, width, rows, tileRows, fills };
    }
  }
  if (!best) throw new TextFitError("The landscape's categories do not pack into rows; shorten the longest category names");
  return best;
}

// A short last tile row centers under the full rows above it.
function partialRowShift(count, index, columns, pitchX) {
  const lastRowStart = Math.floor((count - 1) / columns) * columns;
  return index < lastRowStart ? 0 : Math.round(((columns - (count - lastRowStart)) * pitchX) / 2);
}

export function layoutLandscape(groups, measureText, options) {
  const geometry = styleGeometry(options);
  const { padding, gap } = geometry;
  const titleStyle = styleText(options).title;
  const hasIcons = groups.some((group) => group.entries.some((entry) => entry.icon !== undefined));
  const badgeSize = hasIcons ? BADGE_SIZES[geometry.icon].badgeSize : 0;
  const nameGap = hasIcons ? TILE.nameGap : 0;
  const shadow = cardShadowReach(options);
  const headerIcon = BADGE_SIZES[HEADER.icon].badgeSize;
  const names = new Map(groups.flatMap((group) => group.entries.map((entry) => [entry, wrapLines(entry.name, { style: NAME_STYLE, maxWidth: TILE.nameWidth, wordCap: TILE.nameWordCap, measureText })])));
  const tileWidth = evenCeil(Math.max(TILE.minWidth, badgeSize, ...[...names.values()].map((block) => block.width)));
  const nameHeight = Math.max(...[...names.values()].map((block) => block.height));
  const tileHeight = badgeSize + nameGap + nameHeight;
  const metrics = {
    pitchX: tileWidth + TILE.gapX,
    pitchY: tileHeight + TILE.gapY,
    // A panel's width beyond its columns' pitch: its two paddings, less the gap after its last tile.
    frame: padding * 2 - TILE.gapX + shadow,
    panelGap: gap,
    headerEstimate: Math.max(headerIcon, titleStyle.lineSpacing) + HEADER.ruleGap * 2,
  };
  const panelWidth = (columns, extra = 0) => columns * metrics.pitchX + metrics.frame + extra;
  const sized = groups.map((group) => {
    const panel = { ...group, shadow, iconWidth: group.icon ? headerIcon + HEADER.gap : 0, pill: measurePill(String(group.entries.length), { size: "sm", measureText }) };
    const minColumns = Array.from({ length: 12 }, (_, at) => at + 1).find((columns) => headerTitle(panel, panelWidth(columns), { padding, titleStyle, measureText }));
    if (!minColumns) throw new TextFitError(`Category "${group.name}" is too long for a panel header; shorten it`);
    return { ...panel, minColumns };
  });
  const packing = packPanels(sized, metrics);

  let top = 0;
  const placed = [];
  packing.rows.forEach((row, rowAt) => {
    const { columns, extras } = packing.fills[rowAt];
    const widths = row.map((_, at) => panelWidth(columns[at], extras[at]));
    const titles = row.map((panel, at) => headerTitle(panel, widths[at], { padding, titleStyle, measureText }));
    const headerHeight = Math.max(headerIcon, ...titles.map((block) => block.height));
    const tileTop = padding + headerHeight + HEADER.ruleGap * 2;
    const height = tileTop + packing.tileRows[rowAt] * metrics.pitchY - TILE.gapY + padding + shadow;
    let left = 0;
    row.forEach((panel, at) => {
      const gridWidth = columns[at] * metrics.pitchX - TILE.gapX;
      const gridLeft = left + Math.round((widths[at] - shadow - gridWidth) / 2);
      placed.push({
        panel,
        x: left, y: top, width: widths[at], height,
        title: titles[at],
        headerHeight,
        ruleY: top + padding + headerHeight + HEADER.ruleGap,
        tiles: panel.entries.map((entry, index) => ({
          entry,
          name: names.get(entry),
          x: gridLeft + (index % columns[at]) * metrics.pitchX + partialRowShift(panel.entries.length, index, columns[at], metrics.pitchX),
          y: top + tileTop + Math.floor(index / columns[at]) * metrics.pitchY,
        })),
      });
      left += widths[at] + gap;
    });
    top += height + gap;
  });
  return { width: packing.width, height: top - gap, placed, geometry, badgeSize, headerIcon, tileWidth, nameGap, shadow };
}

function Tile({ tile, layout, color }) {
  const { geometry, badgeSize, tileWidth } = layout;
  const center = tile.x + tileWidth / 2;
  return <g>
    {tile.entry.icon && <Badge icon={tile.entry.icon} size={geometry.icon} x={center - badgeSize / 2} y={tile.y} radius={geometry.iconRadius} shape={geometry.iconShape} shell={geometry.shell} color={color} />}
    <TextLines textLines={tile.name} x={center} y={tile.y + badgeSize + layout.nameGap} anchor="middle" textColor={useTheme().colors.strong} />
  </g>;
}

function PanelHeader({ item, layout, color }) {
  const { padding } = layout.geometry;
  const { panel, headerHeight } = item;
  const top = item.y + padding;
  const left = item.x + padding;
  const middle = top + headerHeight / 2;
  return <g>
    {panel.icon && <Badge icon={panel.icon} size={HEADER.icon} x={left} y={middle - layout.headerIcon / 2} color={color} />}
    <TextLines textLines={item.title} x={left + panel.iconWidth} y={middle - item.title.height / 2} textColor={useTheme().colors.strong} />
    <Pill pill={panel.pill} x={item.x + item.width - layout.shadow - padding - panel.pill.width} y={middle - panel.pill.height / 2} color={color} />
    <Divider x={left} y={item.ruleY} length={item.width - layout.shadow - padding * 2} />
  </g>;
}

export function LandscapeBody({ panels, layout, options }) {
  const theme = useTheme();
  const colors = itemColors(panels.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette || theme.colors.palette });
  return <g>
    {layout.placed.map((item, at) => (
      <StyleCard key={item.panel.name} x={item.x} y={item.y} width={item.width} height={item.height} color={colors[at]} treatment={layout.geometry}>
        <PanelHeader item={item} layout={layout} color={colors[at]} />
        {item.tiles.map((tile, index) => <Tile key={index} tile={tile} layout={layout} color={colors[at]} />)}
      </StyleCard>
    ))}
  </g>;
}
