import React from "react";
import {
  englishLabels,
  Connector,
  LegendItem,
  SolidShadow,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  amountFormatter,
  boxFaces,
  castShadow,
  contactShadow,
  evenCeil,
  flatFaceTransform,
  isometricProjection,
  itemColors,
  legendColumns,
  measureLegendItem,
  measureLines,
  mixHex,
  roundCoordinate,
  shadowFootprint,
  shareTexts,
  sharesOf,
  squarify,
  styleGeometry,
  styleText,
  sumAmounts,
  useTheme,
  wrapEyebrow,
  wrapLines,
} from "svgdiagram-ai/kit";

// The floor every tile shares, in floor units (one page pixel along the projection's horizontal) at balanced type:
// groups are bands across its length, each as long as its share of the whole and the full depth deep, so a band's top
// and every tile's top have exactly their share of LENGTH × DEPTH. Bands stand GUTTER apart; all scale with the type.
const PLOT = Object.freeze({ length: 620, depth: 200, gutter: 10 });
// A group's low platform, in the group's color moved this far toward the surface.
const PLATFORM = Object.freeze({ height: 14, tint: 0.3 });
// Each group's name over its total hangs below the plinth's front edge, its right edge GAP left of a stem dropped from
// the band's front center; a label that would meet the previous one drops lower on a longer stem.
const LABEL = Object.freeze({ maxWidth: 150, stem: 8, gap: 6, rowGap: 6 });
// The shallow tiles standing on a platform, one uniform height that carries no data; their shades step from the
// largest tile's mix toward the surface to the smallest's. Tile text lies flat on the top, inset from its edges: the
// label over its amount and share, else the compact label over the amount, else both on one line, else a key number,
// else only the key.
const TILE = Object.freeze({ height: 12, pad: 8, compactPad: 6, valueGap: 2, lineGap: 6, deepest: 0.42, faintest: 0.74 });
// The neutral plinth under every platform, holding the platforms' cast shadows with room to spare on every side.
const BASE = Object.freeze({ height: 8, margin: 12, contactSpread: 2 });
// The seam between touching tiles: a fine lit line along every tile top's edge.
const SEAM = Object.freeze({ width: 1, opacity: 0.7 });
// The key of tiles too small to label, groups with nothing to draw and zero amounts; a label widens for
// one long word.
const KEY = Object.freeze({ labelWidth: 260, rowGap: 6 });
// The note under the floor stating what area and height encode.
const NOTE = Object.freeze({ maxWidth: 320 });

const SLOPE = 1 / Math.sqrt(3);
// How close a tile's edge must come to its band's edge to count as on it, against the partition's rounding.
const EDGE_TOLERANCE = 1e-6;

function fitting(measure) {
  try {
    return measure();
  } catch (error) {
    if (error instanceof TextFitError) return null;
    throw error;
  }
}

// Text parts stacked top-left in a width × height box, the first wrapped and a small gap under it; null when any part is
// wider or the stack taller than the box.
function stackText(parts, width, height, measureText) {
  if (width <= 0 || height <= 0) return null;
  const blocks = fitting(() => parts.map(({ text, style, wrap }) => (wrap
    ? wrapLines(text, { style, maxWidth: width, measureText })
    : measureLines([text], { style, measureText }))));
  if (!blocks || blocks.some((block) => block.width > width)) return null;
  let y = 0;
  const stacked = blocks.map((lines, index) => {
    const block = { lines, x: 0, y };
    y += lines.height + (index === 0 ? TILE.valueGap : 0);
    return block;
  });
  return y <= height ? stacked : null;
}

// A label and its amount side by side on one line in the box; null when the line is wider or taller than the box.
function lineText([label, amount], width, height, measureText) {
  const parts = [label, amount].map(({ text, style }) => measureLines([text], { style, measureText }));
  const lineHeight = Math.max(...parts.map((part) => part.height));
  if (parts[0].width + TILE.lineGap + parts[1].width > width || lineHeight > height) return null;
  return parts.map((lines, index) => ({ lines, x: index ? parts[0].width + TILE.lineGap : 0, y: roundCoordinate((lineHeight - lines.height) / 2) }));
}

function withShare(amount, share) {
  return share ? `${amount} · ${share}` : amount;
}

// The text a tile's top holds, in floor units: the full label and amount with share, else the compact label and amount,
// else both on one compact line, each running along the tile's length (u) or, when only that fits, along its depth
// (toward -v, rising to the right).
function fitTileText(tile, amount, share, [du, dv], style, measureText) {
  const inset = (pad, fit, parts, along) => {
    const [width, height] = along === "depth" ? [dv, du] : [du, dv];
    const blocks = fit(parts, width - 2 * pad, height - 2 * pad, measureText);
    return blocks && { pad, blocks, along };
  };
  const full = [{ text: tile.label, style: style.label, wrap: true }, { text: withShare(amount, share), style: style.value }];
  const compact = [{ text: tile.label, style: TYPE_SCALE.smallStrong, wrap: true }, { text: amount, style: TYPE_SCALE.small, wrap: true }];
  return [[TILE.pad, stackText, full], [TILE.compactPad, stackText, compact], [TILE.compactPad, lineText, compact]]
    .flatMap(([pad, fit, parts]) => ["length", "depth"].map((along) => () => inset(pad, fit, parts, along)))
    .reduce((found, attempt) => found ?? attempt(), null);
}

function fitNumber(number, [du, dv], style, measureText) {
  const text = measureLines([String(number)], { style, measureText });
  return text.width + 2 * TILE.compactPad <= du && text.height + 2 * TILE.compactPad <= dv ? text : null;
}

const rectFootprint = ([u, v], [du, dv]) => [[u, v], [u + du, v], [u + du, v + dv], [u, v + dv]];

// Group labels hanging below the plinth's front edge, left to right: each right-aligned beside its stem, and dropped
// below any earlier label whose span it would meet.
function hangLabels(labels) {
  const placed = [];
  for (const label of labels) {
    const left = label.x - LABEL.gap - label.width;
    const clear = placed.filter((other) => other.left < label.x && left < other.x).map((other) => other.y + other.height + LABEL.rowGap);
    const y = Math.max(label.anchorY + LABEL.stem, ...clear);
    placed.push({ ...label, left, y });
  }
  return placed;
}

export function layoutTreemapPlatforms({ groups, tiles, prefix, suffix }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), { padding, gap, textScale } = geometry;
  const style = { label: styleText(options).title, value: TYPE_SCALE.small };
  const values = tiles.map((tile) => tile.value);
  const groupTotals = groups.map((group) => sumAmounts(tiles.filter((tile) => tile.group === group.name).map((tile) => tile.value)));
  const total = sumAmounts(values);
  const format = amountFormatter([...values, ...groupTotals, total], { prefix, suffix }, localize.language);
  const percentages = suffix === "%";
  const positive = tiles.map((tile, index) => ({ ...tile, index })).filter((tile) => tile.value > 0);
  const tileShares = sharesOf(positive.map((tile) => tile.value));
  const tileShareTexts = percentages ? [] : shareTexts(positive.map((tile) => tile.value), localize.language);
  const shareOf = new Map(positive.map((tile, i) => [tile.index, { share: tileShares[i], text: tileShareTexts[i] }]));
  const drawnGroups = groups.map((group, index) => ({
    ...group, index, total: groupTotals[index], totalText: format(groupTotals[index]),
    tiles: positive.filter((tile) => tile.group === group.name && shareOf.get(tile.index).share > 0),
  })).map((group) => ({ ...group, share: group.tiles.reduce((sum, tile) => sum + shareOf.get(tile.index).share, 0) }));
  const groupShareTexts = percentages ? [] : shareTexts(groupTotals, localize.language);
  const placed = drawnGroups.filter((group) => group.share > 0);

  const length = PLOT.length * textScale, depth = PLOT.depth * textScale, gutter = PLOT.gutter * textScale;
  const thickness = PLATFORM.height, rise = thickness + TILE.height;
  const wrapLabel = (text, textStyle) => wrapLines(text, { style: textStyle, maxWidth: LABEL.maxWidth * textScale, wordCap: Infinity, measureText });
  const keyed = [];
  let start = 0;
  const bands = placed.map((group) => {
    const width = group.share * length;
    const rects = squarify(group.tiles.map((tile) => shareOf.get(tile.index).share * length * depth), { x: start, y: 0, width, height: depth });
    const order = group.tiles.map((tile, i) => i).sort((a, b) => group.tiles[b].value - group.tiles[a].value || a - b);
    const cells = group.tiles.map((tile, i) => {
      const { x, y, width: du, height: dv } = rects[i];
      const share = shareOf.get(tile.index).text;
      const text = fitTileText(tile, format(tile.value), share, [du, dv], style, measureText);
      const cell = {
        tile, share, text, at: [x, y, thickness], size: [du, dv, TILE.height], rank: order.indexOf(i),
        front: y + dv >= depth - EDGE_TOLERANCE * depth, end: x + du >= start + width - EDGE_TOLERANCE * length,
      };
      if (!text) keyed.push({ kind: "tile", cell, group });
      return cell;
    });
    const name = wrapLabel(group.name, style.label);
    const amount = wrapLabel(withShare(group.totalText, groupShareTexts[group.index]), TYPE_SCALE.small);
    const label = { name, amount, width: Math.max(name.width, amount.width), height: name.height + amount.height };
    const band = { group, label, at: [start, 0, 0], size: [width, depth, thickness], footprint: rectFootprint([start, 0], [width, depth]), cells };
    start += width + gutter;
    return band;
  });

  let number = 0;
  for (const { cell } of keyed) {
    const numberText = fitNumber(number + 1, [cell.size[0], cell.size[1]], TYPE_SCALE.smallStrong, measureText);
    if (numberText) Object.assign(cell, { number: ++number, numberText });
  }
  const groupOf = (tile) => drawnGroups.find((group) => group.name === tile.group);
  const emptyGroups = drawnGroups.filter((group) => group.share === 0).map((group) => ({ kind: "group", group }));
  const undrawn = positive.filter((tile) => shareOf.get(tile.index).share === 0).map((tile) => ({ kind: "tile", cell: { tile, share: shareOf.get(tile.index).text }, group: groupOf(tile) }));
  const zeros = tiles.filter((tile) => tile.value === 0).map((tile) => ({ kind: "zero", tile, group: groupOf(tile) }));
  const entries = [...keyed, ...emptyGroups, ...undrawn, ...zeros].map((entry) => {
    const legend = entry.kind === "group"
      ? { label: entry.group.name, value: entry.group.totalText, secondary: percentages ? undefined : localize.decimal("0%") }
      : entry.kind === "tile"
        ? { label: entry.cell.number ? `${entry.cell.number}. ${entry.cell.tile.label}` : entry.cell.tile.label, value: format(entry.cell.tile.value), secondary: entry.cell.share }
        : { label: entry.tile.label, value: format(0), secondary: localize("Not drawn") };
    return { ...entry, item: measureLegendItem(legend, { size: "sm", maxWidth: KEY.labelWidth * textScale, wordCap: Infinity, measureText }) };
  });

  const draft = isometricProjection({ x: 0, y: 0, unitX: 1, unitY: SLOPE, unitZ: 1 });
  const shadows = bands.map((band) => shadowFootprint(draft, band.footprint, rise));
  const floorPoints = [...bands.flatMap((band) => band.footprint), ...shadows.flat()];
  const [uMin, vMin] = [0, 1].map((axis) => Math.min(...floorPoints.map((point) => point[axis])) - BASE.margin);
  const [uMax, vMax] = [0, 1].map((axis) => Math.max(...floorPoints.map((point) => point[axis])) + BASE.margin);
  const base = { at: [uMin, vMin, -BASE.height], size: [uMax - uMin, vMax - vMin, BASE.height] };

  const place = (project) => ({
    base: boxFaces(project, base.at, base.size),
    shadows: bands.flatMap((band) => [
      { kind: "cast", points: castShadow(project, band.footprint, 0, rise) },
      { kind: "contact", points: contactShadow(project, band.footprint, 0, BASE.contactSpread) },
    ]),
    bands: bands.map((band) => placeBand(band, project)),
    labels: hangLabels(bands.map((band) => {
      const [x, anchorY] = project([band.at[0] + band.size[0] / 2, vMax, -BASE.height]);
      return { ...band.label, x, anchorY };
    })),
  });
  const sketch = place(draft);
  const solidPoints = [
    ...Object.values(sketch.base).flat(),
    ...sketch.bands.flatMap((band) => [...Object.values(band.faces).flat(), ...band.cells.flatMap((cell) => cell.faces.top)]),
  ];
  const labelPoints = sketch.labels.flatMap((label) => [[label.left, label.y], [label.x, label.y + label.height]]);
  const points = [...solidPoints, ...labelPoints];
  const left = Math.min(...points.map(([x]) => x)), right = Math.max(...points.map(([x]) => x));
  const top = Math.min(...points.map(([, y]) => y)), bottom = Math.max(...points.map(([, y]) => y));
  // The solids' upper-right edge runs along u at SLOPE: the corner beyond it stays empty for the key and note.
  const upperEdge = Math.min(...solidPoints.map(([x, y]) => y - x * SLOPE));

  const note = wrapLines(percentages
    ? localize("Tile top area is proportional to each percentage of the whole; block height carries no data")
    : localize("Tile top area is proportional to amount and block height carries no data; shares are rounded, total {0}", [format(total)]), {
    style: TYPE_SCALE.small, maxWidth: NOTE.maxWidth * textScale, measureText,
  });
  const keyCaption = entries.length ? wrapEyebrow(localize("Keyed amounts"), { maxWidth: KEY.labelWidth * textScale, measureText }) : null;
  const columns = entries.length ? legendColumns(entries.map((entry) => entry.item)) : null;
  const keyWidth = entries.length ? Math.max(columns.width, keyCaption.width) : 0;
  const keyHeight = entries.length ? keyCaption.height + gap / 2 + entries.reduce((sum, entry) => sum + entry.item.height + KEY.rowGap, 0) - KEY.rowGap : 0;
  // The key, then the note under it, sit right-aligned in that corner when they clear the edge; otherwise the key stands
  // right of the solids and the note under everything.
  const cornerWidth = Math.max(keyWidth, note.width);
  const cornerHeight = keyHeight + (entries.length ? gap : 0) + note.height;
  const inCorner = top + cornerHeight + gap <= (right - cornerWidth) * SLOPE + upperEdge;
  const keyX = inCorner ? right - keyWidth : right + gap;
  let keyY = top + (keyCaption ? keyCaption.height + gap / 2 : 0);
  for (const entry of entries) {
    entry.y = keyY;
    keyY += entry.item.height + KEY.rowGap;
  }
  const noteX = inCorner ? right - note.width : left;
  const noteY = inCorner ? top + cornerHeight - note.height : bottom + gap;
  const maxX = Math.max(right, entries.length ? keyX + keyWidth : right, noteX + note.width);
  const maxY = Math.max(bottom, noteY + note.height, entries.length ? keyY - KEY.rowGap : bottom);
  const shift = (x, y) => [roundCoordinate(x + padding - left), roundCoordinate(y + padding - top)];
  const project = isometricProjection({ x: roundCoordinate(padding - left), y: roundCoordinate(padding - top), unitX: 1, unitY: SLOPE, unitZ: 1 });
  return {
    width: evenCeil(maxX - left + padding * 2),
    height: evenCeil(maxY - top + padding * 2),
    groupCount: groups.length,
    geometry,
    ...place(project),
    entries: entries.map((entry) => ({ ...entry, y: shift(0, entry.y)[1] })),
    columns, keyCaption,
    key: shift(keyX, top),
    note, noteAt: shift(noteX, noteY),
  };
}

// A band's platform and its tiles: each top with its flat text, and the outer sides of the tile layer (the front and
// the end of the band), which are all of it a viewer sees.
function placeBand(band, project) {
  return {
    ...band,
    faces: boxFaces(project, band.at, band.size),
    cells: band.cells.map((cell) => {
      const faces = boxFaces(project, cell.at, cell.size);
      return {
        ...cell,
        faces: { top: faces.top, sides: [...(cell.front ? [{ facing: "left", points: faces.left }] : []), ...(cell.end ? [{ facing: "right", points: faces.right }] : [])] },
        roof: cell.text?.along === "depth"
          ? flatFaceTransform(project, [cell.at[0], cell.at[1] + cell.size[1], cell.at[2] + cell.size[2]], [0, -1], [1, 0])
          : flatFaceTransform(project, [cell.at[0], cell.at[1], cell.at[2] + cell.size[2]]),
      };
    }),
  };
}

function GroupLabel({ label }) {
  const { colors } = useTheme(), textRight = roundCoordinate(label.x - LABEL.gap);
  const nameMiddle = roundCoordinate(label.y + label.name.height / 2);
  return <g>
    <Connector x1={label.x} y1={label.anchorY} x2={label.x} y2={nameMiddle} />
    <TextLines textLines={label.name} x={textRight} y={roundCoordinate(label.y)} anchor="end" />
    <TextLines textLines={label.amount} x={textRight} y={roundCoordinate(label.y + label.name.height)} anchor="end" textColor={colors.muted} />
  </g>;
}

function TileText({ cell }) {
  const { colors } = useTheme();
  if (cell.numberText) return <TextLines textLines={cell.numberText} x={TILE.compactPad} y={TILE.compactPad} />;
  return cell.text?.blocks.map((block, index) => (
    <TextLines key={index} textLines={block.lines} x={roundCoordinate(cell.text.pad + block.x)} y={roundCoordinate(cell.text.pad + block.y)} {...(index > 0 && { textColor: colors.body })} />
  )) ?? null;
}

// Each tile's shade from its value rank in the group: the largest deepest, the smallest faintest.
function tileShade(color, rank, count, theme) {
  const mix = count === 1 ? TILE.deepest : TILE.deepest + (TILE.faintest - TILE.deepest) * (rank / (count - 1));
  return mixHex(color, theme.colors.surface, mix);
}

export function TreemapPlatformsBody({ layout, options }) {
  const theme = useTheme();
  const colors = itemColors(layout.groupCount, { colors: "palette", palette: options.palette || theme.colors.palette });
  const paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const shadeOf = (group, rank) => tileShade(colors[group.index], rank, group.tiles.length, theme);
  const platformColor = (group) => mixHex(colors[group.index], theme.colors.surface, PLATFORM.tint);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.base} color={theme.colors.edge} treatment={paint} />
    {layout.shadows.map((shadow, index) => <SolidShadow key={index} kind={shadow.kind} points={shadow.points} />)}
    {layout.bands.map((band) => <g key={band.group.index}>
      <StyleSolid faces={band.faces} color={platformColor(band.group)} treatment={paint} />
      {band.cells.map((cell) => <StyleSolid
        key={cell.tile.index}
        faces={cell.faces}
        color={shadeOf(band.group, cell.rank)}
        treatment={paint}
        labels={{ top: <g transform={cell.roof}><TileText cell={cell} /></g> }}
      />)}
      {band.cells.map((cell) => <polygon key={cell.tile.index} points={cell.faces.top.join(" ")} fill="none" stroke={theme.colors.surface} strokeOpacity={SEAM.opacity} strokeWidth={SEAM.width} strokeLinejoin="round" />)}
    </g>)}
    {layout.labels.map((label, index) => <GroupLabel key={index} label={label} />)}
    {layout.keyCaption && <TextLines textLines={layout.keyCaption} x={layout.key[0]} y={layout.key[1]} textColor={theme.colors.muted} />}
    {layout.entries.map((entry, index) => {
      const swatch = entry.kind === "tile" && entry.cell.rank !== undefined ? shadeOf(entry.group, entry.cell.rank) : platformColor(entry.group);
      return <LegendItem key={index} legendItem={entry.item} x={layout.key[0]} y={entry.y} color={swatch} swatchBorder columns={layout.columns} />;
    })}
    <TextLines textLines={layout.note} x={layout.noteAt[0]} y={layout.noteAt[1]} textColor={theme.colors.muted} />
  </g>;
}
