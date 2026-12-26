import React from "react";
import {
  englishLabels,
  Connector, MARKER_SIZES, Marker, STATUS_TONES, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, accentShade, accentTint, amountFormatter, boxFaces, contactShadow, evenCeil,
  roundCoordinate, scopedId, spreadLabels, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// The ziggurat is seen front-on from above and to the right: one grid unit across or up spans unit page px, and one
// unit of depth toward the viewer moves depthX px left and depthY px down, so fronts stay square and tops recede.
const VIEW = Object.freeze({ unit: 14, depthX: 5.6, depthY: 4 });
// One brick per member: width and height across a column pitch of one unit, so neighbors keep a seam between them and
// rows rest on each other; depth runs back from the front.
const BRICK = Object.freeze({ width: 0.82, height: 0.82, depth: 2 });
// The largest layer sets a shared row limit so no layer exceeds maxColumns.
// Smaller layers may occupy fewer rows. The brick count gives the exact number of members.
const COURSE = Object.freeze({ minRows: 3, maxColumns: 36 });
// Each layer stands on a slab thickness units thick that reaches margin units past its bricks on every side.
const SLAB = Object.freeze({ thickness: 0.3, margin: 0.3 });
// The base slab's contact shadow spreads this many grid units around its footprint.
const SHADOW = Object.freeze({ contact: 0.14 });
// Layer labels stand reach px right of whatever they sit beside, spread px apart; leaders start in a dot and stop
// leaderGap short of their text; names wrap at width (wordCap for one long word).
const LABEL = Object.freeze({ reach: 22, spread: 6, leaderGap: 6, dot: 2.5, width: 170, wordCap: 350 });
// The gauge column stands reach px left of the managing layers: each value right-aligned valueGap px before a track
// track px long, which runs to headroom times the larger of the target's end and the widest span; the target band is
// band px tall and its bound labels stand tickGap px above the first gauge.
const GAUGE = Object.freeze({ reach: 22, valueGap: 10, track: 128, headroom: 1.15, band: 8, tickGap: 6, headerGap: 4, labelGap: 6, spread: 6, line: 2, wordCap: 350 });
// The key sits gap px below the ziggurat, each swatch swatchGap before its text, entries itemGap apart, the note
// noteGap below them.
const KEY = Object.freeze({ gap: 18, swatchGap: 6, itemGap: 18, noteGap: 6, bandWidth: 22 });

const project = (x, y) => ([u, v, z]) => [roundCoordinate(x + u * VIEW.unit - v * VIEW.depthX), roundCoordinate(y + v * VIEW.depthY - z * VIEW.unit)];
const origin = project(0, 0);
const SLAB_DEPTH = BRICK.depth + 2 * SLAB.margin;

const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});
const facePoints = (faces) => [faces.top, faces.left, faces.right].flat();

// Average span of the layer at index: members one layer down per member in the layer, rounded half up to a tenth with
// integers; and whether it lies inside the target range, compared on the exact counts.
function spanOf(layers, index, zone) {
  const managers = layers[index].count, reports = layers[index + 1].count;
  const tenths = Number((20n * BigInt(reports) + BigInt(managers)) / (2n * BigInt(managers)));
  return { value: reports / managers, text: (tenths / 10).toFixed(1), inside: reports >= zone.start * managers && reports <= zone.end * managers };
}

// The bricks of one layer in rows from the bottom: full rows of `columns`, the remainder centered on top.
function courseCells(count, rows) {
  const columns = Math.ceil(count / rows), fullRows = Math.floor(count / columns), rest = count - fullRows * columns;
  const cells = Array.from({ length: fullRows * columns }, (_, index) => ({ row: Math.floor(index / columns), column: index % columns }));
  for (let index = 0; index < rest; index += 1) cells.push({ row: fullRows, column: (columns - rest) / 2 + index });
  return { columns, rows: fullRows + (rest > 0 ? 1 : 0), cells };
}

// Layers from the base up, each a slab and its bricks in back-to-front paint order, centered on u = 0.
function buildZiggurat(layers, rows) {
  let floor = 0;
  return [...layers].reverse().map((layer) => {
    const course = courseCells(layer.count, rows), left = -course.columns / 2, gap = (1 - BRICK.width) / 2;
    const slab = { at: [left - SLAB.margin, 0, floor], size: [course.columns + 2 * SLAB.margin, SLAB_DEPTH, SLAB.thickness] };
    const base = floor + SLAB.thickness, top = base + course.rows * BRICK.height;
    const bricks = course.cells
      .map((cell) => ({ at: [left + cell.column + gap, SLAB.margin, base + cell.row * BRICK.height], size: [BRICK.width, BRICK.depth, BRICK.height] }))
      .sort((a, b) => a.at[2] - b.at[2] || a.at[0] - b.at[0]);
    const placed = { slab, bricks, left: left + gap, right: left + course.columns - gap, bottom: floor, top, middle: (floor + top) / 2 };
    floor = top;
    return placed;
  }).reverse();
}

function projectTier(tier, at) {
  const slab = boxFaces(at, tier.slab.at, tier.slab.size);
  const bricks = tier.bricks.map((brick) => at(brick.at));
  const brickFaces = tier.bricks.map((brick) => boxFaces(at, brick.at, brick.size));
  return {
    slab, bricks,
    extent: extentOf([...facePoints(slab), ...brickFaces.flatMap(facePoints)]),
    rightAnchor: at([tier.right, SLAB.margin + BRICK.depth / 2, tier.middle]),
    leftAnchor: at([tier.left, SLAB.margin + BRICK.depth, tier.middle]),
    center: at([0, SLAB.margin + BRICK.depth, tier.middle])[1],
  };
}

export function layoutSpanZiggurat(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const { layers, unit, valueLabel, zone } = parameters;
  const rows = Math.max(COURSE.minRows, Math.ceil(Math.max(...layers.map((layer) => layer.count)) / COURSE.maxColumns));
  const total = layers.reduce((sum, layer) => sum + layer.count, 0);
  const format = amountFormatter([...layers.map((layer) => layer.count), total], undefined, localize.language);
  const spans = layers.slice(0, -1).map((_, index) => spanOf(layers, index, zone));
  const kinds = layers.map((_, index) => (index === layers.length - 1 ? "base" : spans[index].inside ? "inside" : "outside"));

  const ziggurat = buildZiggurat(layers, rows);
  const tiers = ziggurat.map((tier) => projectTier(tier, origin));
  const base = tiers.at(-1);
  const contact = contactShadow(origin, [[ziggurat.at(-1).slab.at[0], 0], [ziggurat.at(-1).slab.at[0] + ziggurat.at(-1).slab.size[0], 0], [ziggurat.at(-1).slab.at[0] + ziggurat.at(-1).slab.size[0], SLAB_DEPTH], [ziggurat.at(-1).slab.at[0], SLAB_DEPTH]], 0, SHADOW.contact);
  const solids = extentOf([...contact, ...tiers.flatMap((tier) => [[tier.extent.minX, tier.extent.minY], [tier.extent.maxX, tier.extent.maxY]])]);

  // Layer names and headcounts beside each step, clear of every lower step they would overlap.
  const wrap = (text, textStyle, maxWidth, wordCap) => wrapLines(text, { style: textStyle, maxWidth, wordCap, measureText });
  const names = layers.map((layer, index) => {
    const name = wrap(layer.label, style.title, LABEL.width, LABEL.wordCap), count = wrap(localize("{0} of {1} {2}", [format(layer.count), format(total), unit]), TYPE_SCALE.small, LABEL.width, LABEL.wordCap);
    return { name, count, height: name.height + count.height, width: Math.max(name.width, count.width), tier: tiers[index] };
  });
  const nameTops = spreadLabels(names.map((label) => ({ center: label.tier.center, height: label.height })), { top: -Infinity, gap: LABEL.spread });
  const labels = names.map((label, index) => {
    const top = nameTops[index], bottom = top + label.height;
    const beside = tiers.slice(index).filter((tier) => tier.extent.minY < bottom && tier.extent.maxY > top);
    const x = Math.ceil(Math.max(label.tier.extent.maxX, ...beside.map((tier) => tier.extent.maxX)) + LABEL.reach);
    return { ...label, x, top, leaderY: roundCoordinate(top + label.name.lines.length * style.title.lineSpacing / 2) };
  });

  // One gauge per managing layer, in a column left of every managing layer and above the base.
  const scaleEnd = Math.max(zone.end, ...spans.map((span) => span.value)) * GAUGE.headroom;
  const trackRight = Math.floor(Math.min(...tiers.slice(0, -1).map((tier) => tier.extent.minX)) - GAUGE.reach);
  const trackLeft = trackRight - GAUGE.track;
  const at = (value) => roundCoordinate(trackLeft + (value / scaleEnd) * GAUGE.track);
  const values = spans.map((span) => wrap(localize.decimal(span.text), TYPE_SCALE.bodyStrong, LABEL.width, LABEL.wordCap));
  const gaugeHeight = Math.max(TYPE_SCALE.bodyStrong.lineSpacing, MARKER_SIZES.sm.discRadius * 2, GAUGE.band);
  const gaugeTops = spreadLabels(spans.map((_, index) => ({ center: tiers[index].center, height: gaugeHeight })), { top: -Infinity, bottom: base.extent.minY - GAUGE.spread, gap: GAUGE.spread });
  const gauges = spans.map((span, index) => {
    const y = roundCoordinate(gaugeTops[index] + gaugeHeight / 2);
    return { ...span, y, value: values[index], valueTop: roundCoordinate(y - values[index].height / 2), marker: at(span.value), anchor: tiers[index].leftAnchor };
  });
  const valueRight = trackLeft - GAUGE.valueGap;
  const valueLeft = valueRight - Math.max(...values.map((value) => value.width));

  const tickStyle = TYPE_SCALE.small;
  const startText = amountFormatter([zone.start, zone.end], undefined, localize.language)(zone.start), endText = amountFormatter([zone.start, zone.end], undefined, localize.language)(zone.end);
  const startTick = wrap(startText, tickStyle, LABEL.width, LABEL.wordCap), endTick = wrap(endText, tickStyle, LABEL.width, LABEL.wordCap);
  const bandLeft = at(zone.start), bandRight = at(zone.end);
  const ticksMeet = bandLeft + startTick.width / 2 + GAUGE.labelGap > bandRight - endTick.width / 2;
  const ticks = ticksMeet
    ? [{ lines: wrap(localize("{0} to {1}", [startText, endText]), tickStyle, LABEL.wordCap, LABEL.wordCap), x: roundCoordinate((bandLeft + bandRight) / 2) }]
    : [{ lines: startTick, x: bandLeft }, { lines: endTick, x: bandRight }];
  const zero = wrap("0", tickStyle, LABEL.width, LABEL.wordCap);
  const firstGaugeTop = Math.min(...gauges.map((gauge) => gauge.y - gaugeHeight / 2));
  const tickTop = roundCoordinate(firstGaugeTop - GAUGE.tickGap - tickStyle.lineSpacing);
  const header = wrapEyebrow(valueLabel, { maxWidth: trackRight - valueLeft, wordCap: GAUGE.wordCap, measureText });
  const headerTop = roundCoordinate(tickTop - GAUGE.headerGap - header.height);
  const tickLabels = [{ lines: zero, x: trackLeft, anchor: "start" }, ...ticks.map((tick) => ({ ...tick, anchor: "middle" }))];

  // The key: a swatch per brick kind and for the target band, then the note on what a brick and a span are.
  const keyTop = Math.max(solids.maxY, ...labels.map((label) => label.top + label.height)) + KEY.gap;
  const swatchFaces = boxFaces(origin, [0, 0, 0], [BRICK.width, BRICK.depth, BRICK.height]), swatchExtent = extentOf(facePoints(swatchFaces));
  const keyStyle = TYPE_SCALE.small, keyRow = Math.max(keyStyle.lineSpacing, swatchExtent.maxY - swatchExtent.minY);
  const left = Math.min(valueLeft, solids.minX);
  let keyX = left;
  const entry = (swatch, text, swatchWidth) => {
    const lines = wrap(text, keyStyle, LABEL.wordCap * 2, Infinity), placed = { swatch, lines, swatchX: roundCoordinate(keyX), x: roundCoordinate(keyX + swatchWidth + KEY.swatchGap), y: roundCoordinate(keyTop + (keyRow - lines.height) / 2) };
    keyX += swatchWidth + KEY.swatchGap + lines.width + KEY.itemGap;
    return placed;
  };
  const brickWidth = swatchExtent.maxX - swatchExtent.minX;
  const keyEntries = [
    entry("band", localize("{0}: {1} to {2}", [zone.label, startText, endText]), KEY.bandWidth),
    entry("inside", localize("Span inside the range"), brickWidth),
    entry("outside", localize("Span outside the range"), brickWidth),
    entry("base", localize("Base layer"), brickWidth),
  ];
  const right = Math.max(keyX - KEY.itemGap, ...labels.map((label) => label.x + label.width), solids.maxX);
  const note = wrap(localize("Each brick is one of the {0} {1}, {2} rows to a layer, so width is headcount; layer height is schematic. Span = {3} one layer down divided by {4} in the layer, rounded to 0.1.", [format(total), unit, rows, unit, unit]), keyStyle, (right - left) * 0.9, Infinity);
  const noteTop = keyTop + keyRow + KEY.noteGap;
  const swatchAt = (entryX) => [roundCoordinate(entryX - swatchExtent.minX), roundCoordinate(keyTop + (keyRow - (swatchExtent.maxY - swatchExtent.minY)) / 2 - swatchExtent.minY)];

  const top = Math.min(headerTop, solids.minY, ...labels.map((label) => label.top));
  const bottom = noteTop + note.height;
  return {
    width: evenCeil(right - left + 2 * padding), height: evenCeil(bottom - top + 2 * padding),
    offset: [roundCoordinate(padding - left), roundCoordinate(padding - top)],
    ziggurat, tiers, kinds, contact, labels, gauges, trackLeft, trackRight, bandLeft, bandRight, valueRight, header, headerTop, valueLeft, tickLabels, tickTop,
    swatchFaces, keyEntries: keyEntries.map((item) => ({ ...item, swatchAt: swatchAt(item.swatchX) })), keyRow, keyTop, note, noteLeft: left, noteTop,
  };
}

export function SpanZigguratBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent, warning = STATUS_TONES.warning;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const brickColors = { inside: accent, outside: warning, base: colors.muted };
  const brickId = (kind) => scopedId("span-ziggurat-brick", [kind, brickColors[kind], BRICK.width, BRICK.depth, BRICK.height, VIEW.unit, VIEW.depthX, VIEW.depthY]);
  const bandFill = accentTint(STATUS_TONES.positive, theme);
  const { gauges, trackLeft, trackRight, bandLeft, bandRight } = layout;
  return <g transform={`translate(${layout.offset[0]} ${layout.offset[1]})`}>
    <defs>
      {Object.keys(brickColors).map((kind) => <g key={kind} id={brickId(kind)}><StyleSolid faces={layout.swatchFaces} color={brickColors[kind]} treatment={paint} /></g>)}
    </defs>
    <SolidShadow points={layout.contact} kind="contact" />
    {layout.tiers.slice().reverse().map((tier, reversed) => {
      const index = layout.tiers.length - 1 - reversed, kind = layout.kinds[index];
      return <g key={index}>
        <StyleSolid faces={tier.slab} color={colors.edge} treatment={paint} />
        {tier.bricks.map((point, brick) => <use key={brick} href={`#${brickId(kind)}`} x={point[0]} y={point[1]} />)}
      </g>;
    })}
    {layout.labels.map((label, index) => <g key={index}>
      <Connector x1={label.tier.rightAnchor[0] + LABEL.dot} y1={label.tier.rightAnchor[1]} x2={label.x - LABEL.leaderGap} y2={label.leaderY} color={colors.muted} lineWidth={1} />
      <circle cx={label.tier.rightAnchor[0]} cy={label.tier.rightAnchor[1]} r={LABEL.dot} fill={colors.strong} />
      <TextLines textLines={label.name} x={label.x} y={label.top} textColor={colors.strong} />
      <TextLines textLines={label.count} x={label.x} y={label.top + label.name.height} textColor={colors.muted} />
    </g>)}
    <TextLines textLines={layout.header} x={layout.valueLeft} y={layout.headerTop} textColor={colors.muted} />
    {layout.tickLabels.map((tick, index) => <TextLines key={index} textLines={tick.lines} x={tick.x} y={layout.tickTop} anchor={tick.anchor} textColor={colors.muted} />)}
    {gauges.map((gauge, index) => {
      const tone = gauge.inside ? accent : warning;
      return <g key={index}>
        <Connector x1={trackRight + LABEL.leaderGap} y1={gauge.y} x2={gauge.anchor[0] - LABEL.dot} y2={gauge.anchor[1]} color={colors.muted} lineWidth={1} />
        <circle cx={gauge.anchor[0]} cy={gauge.anchor[1]} r={LABEL.dot} fill={colors.strong} />
        <Connector x1={trackLeft} y1={gauge.y} x2={trackRight} y2={gauge.y} lineWidth={GAUGE.line} cap="round" />
        <rect x={bandLeft} y={gauge.y - GAUGE.band / 2} width={bandRight - bandLeft} height={GAUGE.band} rx={GAUGE.band / 2} fill={bandFill} />
        <Marker x={gauge.marker} y={gauge.y} size="sm" color={tone} />
        <TextLines textLines={gauge.value} x={layout.valueRight} y={gauge.valueTop} anchor="end" textColor={gauge.inside ? colors.strong : accentShade(warning, theme)} />
      </g>;
    })}
    {layout.keyEntries.map((item, index) => <g key={index}>
      {item.swatch === "band"
        ? <rect x={item.swatchX} y={layout.keyTop + (layout.keyRow - GAUGE.band) / 2} width={KEY.bandWidth} height={GAUGE.band} rx={GAUGE.band / 2} fill={bandFill} />
        : <use href={`#${brickId(item.swatch)}`} x={item.swatchAt[0]} y={item.swatchAt[1]} />}
      <TextLines textLines={item.lines} x={item.x} y={item.y} textColor={colors.muted} />
    </g>)}
    <TextLines textLines={layout.note} x={layout.noteLeft} y={layout.noteTop} textColor={colors.muted} />
  </g>;
}
