import React from "react";
import {
  englishLabels,
  LegendItem, Surface, TYPE_SCALE, TextFitError, TextLines, amountFormatter, evenCeil, itemColors, legendColumns, measureLegendItem,
  measureLines, rampColors, roundCoordinate, sharesOf, shareTexts, squarify, stripRows, styleGeometry, styleText, sumAmounts, textOn, useTheme, wrapEyebrow,
  wrapLines,
} from "svgdiagram-ai/kit";

// The plot's width and the area its tiles share, before gutters and group bands; both scale with the typography.
const PLOT = Object.freeze({ width: 680, tileArea: 680 * 340, gutter: 4 });
// The band over each group: its name and total on one line, else the name over the total, else the name alone, else a
// letter keying the group; every band in a row takes the row's tallest content.
const BAND = Object.freeze({ padX: 8, padY: 5, nameGap: 8, nameLines: 2 });
// Text inside a tile, inset from its edges, with the value under the label. A tile too small for the regular text
// tries the compact text, its wrapped amount over its share, before it is numbered into the key. Percentages of the
// whole are their own shares, so they show no second share.
const TILE = Object.freeze({ pad: 8, compactPad: 6, valueGap: 2 });
// Tile shades step from this mix toward the card surface (smallest) to the group's color (largest).
const RAMP = Object.freeze({ faintest: 0.72 });
// The side key of tiles too small to label, groups whose band cannot hold their name or total, and zero amounts; a
// label column widens up to wordCap for one long word.
const KEY = Object.freeze({ labelWidth: 320, wordCap: 400, rowGap: 6 });

function fitting(measure) {
  try {
    return measure();
  } catch (error) {
    if (error instanceof TextFitError) return null;
    throw error;
  }
}

// Stacks text parts top-left in a tile, the label wrapped to the tile's width and a small gap under it; null when any
// part is wider or the stack taller than the tile.
function stackTileText(parts, rect, pad, measureText) {
  const width = rect.width - 2 * pad, height = rect.height - 2 * pad;
  if (width <= 0 || height <= 0) return null;
  const blocks = fitting(() => parts.map(({ text, style, wrap }) => (wrap
    ? wrapLines(text, { style, maxWidth: width, measureText })
    : measureLines([text], { style, measureText }))));
  if (!blocks || blocks.some((block) => block.width > width)) return null;
  let y = 0;
  const stacked = blocks.map((lines, index) => {
    const block = { lines, y };
    y += lines.height + (index === 0 ? TILE.valueGap : 0);
    return block;
  });
  return y <= height ? { pad, blocks: stacked } : null;
}

function withShare(amount, share) {
  return share ? `${amount} · ${share}` : amount;
}

function fitTileText(label, amount, share, rect, style, measureText) {
  return stackTileText([{ text: label, style: style.label, wrap: true }, { text: withShare(amount, share), style: style.value }], rect, TILE.pad, measureText)
    ?? stackTileText([
      { text: label, style: TYPE_SCALE.smallStrong, wrap: true }, { text: amount, style: TYPE_SCALE.small, wrap: true },
      ...(share ? [{ text: share, style: TYPE_SCALE.small }] : []),
    ], rect, TILE.compactPad, measureText);
}

function fitNumber(number, rect, style, measureText) {
  const text = measureLines([String(number)], { style: style.label, measureText });
  return text.width + 2 * TILE.pad <= rect.width && text.height + TILE.pad <= rect.height ? text : null;
}

function fitBand(group, totalText, width, style, measureText) {
  const usable = width - 2 * BAND.padX;
  const total = measureLines([totalText], { style: style.value, measureText });
  const line = measureLines([group.name], { style: style.label, measureText });
  if (line.width + BAND.nameGap + total.width <= usable) return { name: line, total, inline: true, height: Math.max(line.height, total.height) };
  const name = usable > 0 && fitting(() => wrapLines(group.name, { style: style.label, maxWidth: usable, measureText }));
  if (name && name.lines.length <= BAND.nameLines) {
    return total.width <= usable ? { name, total, inline: false, height: name.height + total.height } : { name, total: null, height: name.height };
  }
  return null;
}

function fitBandMarker(letter, width, style, measureText) {
  const marker = measureLines([letter], { style: style.label, measureText });
  return marker.width <= width - 2 * BAND.padX ? { marker, height: marker.height } : { height: 0 };
}

export function layoutTreemap({ groups, tiles, prefix, suffix }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options), { padding, gap, textScale } = treatment;
  const style = { label: styleText(options).title, value: TYPE_SCALE.body };
  const values = tiles.map((tile) => tile.value);
  const groupTotals = groups.map((group) => sumAmounts(tiles.filter((tile) => tile.group === group.name).map((tile) => tile.value)));
  const total = sumAmounts(values);
  const format = amountFormatter([...values, ...groupTotals, total], { prefix, suffix }, localize.language);
  const positive = tiles.map((tile, index) => ({ ...tile, index })).filter((tile) => tile.value > 0);
  const tileShares = sharesOf(positive.map((tile) => tile.value));
  const percentages = suffix === "%";
  const tileShareTexts = percentages ? [] : shareTexts(positive.map((tile) => tile.value), localize.language);
  const shareOf = new Map(positive.map((tile, i) => [tile.index, { share: tileShares[i], text: tileShareTexts[i] }]));
  const drawnGroups = groups.map((group, index) => ({
    ...group, index, total: groupTotals[index], totalText: format(groupTotals[index]),
    tiles: positive.filter((tile) => tile.group === group.name && shareOf.get(tile.index).share > 0),
  })).map((group) => ({ ...group, share: group.tiles.reduce((sum, tile) => sum + shareOf.get(tile.index).share, 0) }));
  const groupShareTexts = percentages ? [] : shareTexts(groupTotals, localize.language);
  const placed = drawnGroups.filter((group) => group.share > 0);

  const plotWidth = PLOT.width * textScale, unitArea = PLOT.tileArea * textScale * textScale;
  const rows = stripRows(placed.map((group) => group.share), { width: plotWidth, unitArea, gutter: PLOT.gutter });
  const keyed = [];
  const regions = [];
  let top = padding, letters = 0;
  for (const row of rows) {
    const bands = row.widths.map((width, offset) => {
      const group = placed[row.start + offset];
      const band = fitBand(group, withShare(group.totalText, groupShareTexts[group.index]), width, style, measureText)
        ?? fitBandMarker(String.fromCharCode(65 + letters), width, style, measureText);
      if (band.marker) letters += 1;
      return band;
    });
    const bandHeight = Math.max(style.label.lineSpacing, ...bands.map((band) => band.height)) + 2 * BAND.padY;
    let left = padding;
    row.widths.forEach((width, offset) => {
      const group = placed[row.start + offset], band = bands[offset];
      if (!band.total) keyed.push({ kind: "group", group, letter: band.marker?.lines[0] });
      const area = { x: left, y: top + bandHeight, width, height: row.height };
      const rects = squarify(group.tiles.map((tile) => shareOf.get(tile.index).share / group.share * width * row.height), area);
      const order = group.tiles.map((tile, i) => i).sort((a, b) => group.tiles[b].value - group.tiles[a].value || a - b);
      const shades = shadeIndexes(group.tiles.length);
      const cells = group.tiles.map((tile, i) => {
        const rect = rects[i];
        const share = shareOf.get(tile.index).text;
        const text = fitTileText(tile.label, format(tile.value), share, rect, style, measureText);
        const cell = { tile, rect, text, shade: shades[order.indexOf(i)], share };
        if (!text) keyed.push({ kind: "tile", cell, group });
        return cell;
      });
      regions.push({ group, band, bandHeight, x: left, y: top, width, cells });
      left += width + PLOT.gutter;
    });
    top += bandHeight + row.height + PLOT.gutter;
  }
  const plotBottom = top - PLOT.gutter;

  let number = 0;
  for (const { kind, cell } of keyed) {
    const numberText = kind === "tile" && fitNumber(number + 1, cell.rect, style, measureText);
    if (numberText) Object.assign(cell, { number: ++number, numberText });
  }
  const groupOf = (tile) => drawnGroups.find((group) => group.name === tile.group);
  const emptyGroups = drawnGroups.filter((group) => group.share === 0).map((group) => ({ kind: "group", group }));
  const undrawn = positive.filter((tile) => shareOf.get(tile.index).share === 0).map((tile) => ({ kind: "tile", cell: { tile, share: shareOf.get(tile.index).text }, group: groupOf(tile) }));
  const zeros = tiles.filter((tile) => tile.value === 0).map((tile) => ({ kind: "zero", tile, group: groupOf(tile) }));
  const entries = [...keyed, ...emptyGroups, ...undrawn, ...zeros].map((entry) => {
    const legend = entry.kind === "group"
      ? { label: entry.letter ? `${entry.letter}. ${entry.group.name}` : entry.group.name, value: entry.group.totalText, secondary: percentages ? undefined : entry.group.total > 0 ? groupShareTexts[entry.group.index] : localize.decimal("0%") }
      : entry.kind === "tile"
        ? { label: entry.cell.number ? `${entry.cell.number}. ${entry.cell.tile.label}` : entry.cell.tile.label, value: format(entry.cell.tile.value), secondary: entry.cell.share }
        : { label: entry.tile.label, value: format(0), secondary: localize("Not drawn") };
    return { ...entry, item: measureLegendItem(legend, { size: "sm", maxWidth: KEY.labelWidth * textScale, wordCap: KEY.wordCap * textScale, measureText }) };
  });
  const keyCaption = entries.length ? wrapEyebrow(localize("Keyed amounts"), { maxWidth: KEY.labelWidth * textScale, measureText }) : null;
  const columns = entries.length ? legendColumns(entries.map((entry) => entry.item)) : null;
  const keyX = padding + plotWidth + gap;
  let keyY = padding + (keyCaption ? keyCaption.height + gap / 2 : 0);
  for (const entry of entries) {
    entry.y = keyY;
    keyY += entry.item.height + KEY.rowGap;
  }
  const note = wrapLines(percentages ? localize("Tile area is proportional to each percentage of the whole") : localize("Tile area is proportional to amount and shares are rounded; total {0}", [format(total)]), {
    style: TYPE_SCALE.small, maxWidth: plotWidth, measureText,
  });
  const noteY = plotBottom + gap;
  const keyWidth = entries.length ? Math.max(columns.width, keyCaption.width) : 0;
  return {
    width: evenCeil(padding + plotWidth + (entries.length ? gap + keyWidth : 0) + padding),
    height: evenCeil(Math.max(noteY + note.height, entries.length ? keyY - KEY.rowGap : 0) + padding),
    groupCount: groups.length, regions, entries, columns, keyCaption, keyX, note, noteY, treatment,
  };
}

// Each value rank's position in a group's ramp of count + 2 shades: the largest tile takes the deepest shade below the
// band's full color, the smallest the faintest above the surface.
function shadeIndexes(count) {
  return Array.from({ length: count }, (_, rank) => count - rank);
}

function BandText({ band, x, y, width, ink }) {
  const left = roundCoordinate(x + BAND.padX);
  if (band.marker) return <TextLines textLines={band.marker} x={left} y={y} textColor={ink} />;
  if (!band.name) return null;
  return <>
    <TextLines textLines={band.name} x={left} y={y} textColor={ink} />
    {band.total && (band.inline
      ? <TextLines textLines={band.total} x={roundCoordinate(x + width - BAND.padX)} y={roundCoordinate(y + (band.name.height - band.total.height) / 2)} anchor="end" textColor={ink} />
      : <TextLines textLines={band.total} x={left} y={roundCoordinate(y + band.name.height)} textColor={ink} />)}
  </>;
}

export function TreemapBody({ layout, options }) {
  const theme = useTheme();
  const { width, height, groupCount, regions, entries, columns, keyCaption, keyX, note, noteY, treatment } = layout;
  const colors = itemColors(groupCount, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette || theme.colors.palette });
  const shadesOf = (color, count) => rampColors(color, count + 2, { faintest: RAMP.faintest, theme });
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={theme.colors.soft} border={false} finish="flat" />
    {regions.map((region) => {
      const color = colors[region.group.index], ink = textOn(color), shades = shadesOf(color, region.cells.length);
      return <g key={region.group.index}>
        <rect x={roundCoordinate(region.x)} y={roundCoordinate(region.y)} width={roundCoordinate(region.width)} height={region.bandHeight} fill={color} />
        <BandText band={region.band} x={region.x} y={region.y + BAND.padY} width={region.width} ink={ink} />
        {region.cells.map((cell) => {
          const fill = shades[cell.shade], tileInk = textOn(fill), { rect } = cell;
          return <g key={cell.tile.index}>
            <rect x={roundCoordinate(rect.x)} y={roundCoordinate(rect.y)} width={roundCoordinate(rect.width)} height={roundCoordinate(rect.height)} fill={fill} />
            {cell.text?.blocks.map((block, index) => (
              <TextLines key={index} textLines={block.lines} x={roundCoordinate(rect.x + cell.text.pad)} y={roundCoordinate(rect.y + cell.text.pad + block.y)} textColor={tileInk} />
            ))}
            {cell.numberText && <TextLines textLines={cell.numberText} x={roundCoordinate(rect.x + TILE.pad)} y={roundCoordinate(rect.y + TILE.pad / 2)} textColor={tileInk} />}
          </g>;
        })}
      </g>;
    })}
    {keyCaption && <TextLines textLines={keyCaption} x={keyX} y={treatment.padding} textColor={theme.colors.muted} />}
    {entries.map((entry, index) => {
      const color = colors[entry.group.index];
      const swatch = entry.cell?.rect ? shadesOf(color, regions.find((region) => region.group.index === entry.group.index).cells.length)[entry.cell.shade] : color;
      return <LegendItem key={index} legendItem={entry.item} x={keyX} y={entry.y} color={swatch} swatchBorder columns={columns} />;
    })}
    <TextLines textLines={note} x={treatment.padding} y={noteY} textColor={theme.colors.muted} />
  </g>;
}
