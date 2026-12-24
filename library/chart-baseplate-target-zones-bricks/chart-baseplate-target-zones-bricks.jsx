import React from "react";
import {
  englishLabels,
  CALLOUT, Callout, Connector, DESIGN_STYLE_OPTIONS, SolidShadow, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextLines, TitleBlock, accentShade, boxFaces,
  contactShadow, countShareText, cylinderFaces, evenCeil, extrusionFaces, isometricPaintOrder, isometricProjection, measureCallout, mixHex, prismFaceFills,
  roundCoordinate, scopedId, seriesColors, spreadLabels, styleGeometry, sumAmounts, unionParts, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// One stud pitch is one grid unit, projected in true isometric (every axis equally foreshortened). A plate is a thin
// slab; a brick stands brick units tall, the toy's own height-to-pitch ratio; studs are short round posts centered on
// each cell. Neighboring bricks stand inset apart so their seams show.
const GRID = Object.freeze({ unitX: 17, plate: 0.36, brick: 1.2, studRadius: 0.3, studHeight: 0.24, inset: 0.035 });
// The plate's width in studs is chosen from this range, preferring a whole rectangle (a divisor of the capacity) whose
// depth is closest to aspect times its width.
const PLATE = Object.freeze({ minColumns: 6, maxColumns: 16, aspect: 0.68, shadowSpread: 0.22 });
// Bricks are at most maxLength studs long; every other run starts and ends with a shift-long brick so seams stagger like
// a bonded wall.
const BRICK = Object.freeze({ maxLength: 4, shift: 2 });
// A target zone's open studs and floor are its color washed this far toward the card surface; its outline is dashed.
const ZONE = Object.freeze({ wash: 0.66, outlineWidth: 1.5 });
// The callout column stands columnGap right of the plate, its labels wrap to labelWidth, and the summary sits
// summaryGap above them.
const COLUMN = Object.freeze({ columnGap: 26, labelWidth: 184, wordCap: 260, labelGap: 10, summaryGap: 16 });
// The key row sits keyGap below the drawing; each glyph is drawn at glyphScale with textGap before its text and
// entryGap after it.
const KEY = Object.freeze({ keyGap: 18, glyphScale: 0.8, textGap: 8, entryGap: 22 });
const PADDING = 16;

const FIXED = Object.freeze(Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).map(([name, specification]) => [name, specification.default])));
const unitY = GRID.unitX / Math.sqrt(3);
const projection = (x, y) => isometricProjection({ x, y, unitX: GRID.unitX, unitY, unitZ: 2 * unitY });

// The plate's width in studs: a whole rectangle when the capacity divides evenly, otherwise the nearest proportion with
// a shorter front row, so the plate holds exactly the capacity.
export function plateColumns(capacity) {
  const candidates = Array.from({ length: PLATE.maxColumns - PLATE.minColumns + 1 }, (_, index) => PLATE.minColumns + index)
    .map((columns) => ({ columns, rows: Math.ceil(capacity / columns), whole: capacity % columns === 0 }));
  const fit = ({ columns, rows }) => Math.abs(rows - PLATE.aspect * columns);
  const whole = candidates.filter((candidate) => candidate.whole);
  return (whole.length ? whole : candidates).reduce((best, candidate) => (fit(candidate) < fit(best) ? candidate : best)).columns;
}

const cellOf = (index, columns) => [index % columns, Math.floor(index / columns)];

// The row runs ([u start, u end) in row v) of consecutive cells start..start+count in row-major order.
function rowRuns(start, count, columns) {
  const runs = [];
  for (let index = start, end = start + count; index < end;) {
    const [u, v] = cellOf(index, columns), length = Math.min(columns - u, end - index);
    runs.push({ v, from: u, to: u + length });
    index += length;
  }
  return runs;
}

// Brick lengths filling a run of length studs, as even as possible, none longer than maxLength.
function evenLengths(length) {
  const count = Math.ceil(length / BRICK.maxLength), base = Math.floor(length / count);
  return Array.from({ length: count }, (_, index) => base + (index < length % count ? 1 : 0));
}

// Real toy bricks (1 or 2 studs deep, 1 to 4 long) covering exactly the cells start..start+count of one course: pairs of
// whole rows take two-deep bricks, other runs one-deep ones, with alternate runs shifted so their seams stagger.
function courseBricks(start, count, columns, z) {
  if (!count) return [];
  const runs = rowRuns(start, count, columns), bricks = [];
  for (let index = 0; index < runs.length; index++) {
    const run = runs[index], next = runs[index + 1];
    const whole = (candidate) => candidate && candidate.from === 0 && candidate.to === columns;
    const depth = whole(run) && whole(next) && next.v === run.v + 1 ? 2 : 1;
    const length = run.to - run.from;
    const lengths = run.v % 2 && length >= 2 * BRICK.shift + 2 ? [BRICK.shift, ...evenLengths(length - 2 * BRICK.shift), BRICK.shift] : evenLengths(length);
    let u = run.from;
    for (const brickLength of lengths) {
      bricks.push({ u, v: run.v, length: brickLength, depth, z });
      u += brickLength;
    }
    if (depth === 2) index++;
  }
  return bricks;
}

// Drops repeated and collinear corners from a [u, v] ring.
function simplifyRing(ring) {
  const distinct = ring.filter((point, index) => {
    const previous = ring[(index + ring.length - 1) % ring.length];
    return point[0] !== previous[0] || point[1] !== previous[1];
  });
  return distinct.filter((point, index) => {
    const previous = distinct[(index + distinct.length - 1) % distinct.length], next = distinct[(index + 1) % distinct.length];
    return (point[0] - previous[0]) * (next[1] - point[1]) !== (point[1] - previous[1]) * (next[0] - point[0]);
  });
}

// The [u, v] outline rings of the cells start..start+count, one per connected piece.
function cellOutlines(start, count, columns) {
  const squares = rowRuns(start, count, columns).map(({ v, from, to }) => [[from, v], [to, v], [to, v + 1], [from, v + 1]]);
  return unionParts(squares).map(([outer]) => simplifyRing(outer));
}

// Everything the plate draws under one projection: the slab, each zone's floor and outline, and every brick and stud in
// back-to-front order, with each zone's leader anchor.
function buildPlate(project, zones, capacity, columns) {
  const fullRows = Math.floor(capacity / columns), rest = capacity % columns;
  const ring = rest
    ? [[0, 0], [columns, 0], [columns, fullRows], [rest, fullRows], [rest, fullRows + 1], [0, fullRows + 1]]
    : [[0, 0], [columns, 0], [columns, fullRows], [0, fullRows]];
  const plate = extrusionFaces(project, [ring], -GRID.plate, GRID.plate);
  const shadow = contactShadow(project, [[0, 0], [columns, 0], [columns, fullRows + (rest ? 1 : 0)], [0, fullRows + (rest ? 1 : 0)]], -GRID.plate, PLATE.shadowSpread);
  const courses = new Array(capacity).fill(0), owner = new Array(capacity).fill(0);
  const solids = [];
  zones.forEach((zone) => {
    for (let index = zone.start; index < zone.start + zone.planned; index++) owner[index] = zone.index;
    [[zone.courseOne, 0], [zone.excess, GRID.brick]].forEach(([count, z]) => {
      for (let index = zone.start; index < zone.start + count; index++) courses[index] += 1;
      courseBricks(zone.start, count, columns, z).forEach((brick) => solids.push({
        kind: "brick", zone: zone.index,
        at: [brick.u + GRID.inset, brick.v + GRID.inset, brick.z],
        size: [brick.length - 2 * GRID.inset, brick.depth - 2 * GRID.inset, GRID.brick],
      }));
    });
  });
  courses.forEach((course, index) => {
    const [u, v] = cellOf(index, columns), z = course * GRID.brick;
    const point = project([u + 0.5, v + 0.5, z]);
    solids.push({
      kind: "stud", zone: owner[index], open: course === 0,
      at: [u + 0.5 - GRID.studRadius, v + 0.5 - GRID.studRadius, z], size: [2 * GRID.studRadius, 2 * GRID.studRadius, GRID.studHeight],
      translation: point,
    });
  });
  const ordered = isometricPaintOrder(solids).map((solid) => (solid.kind === "brick" ? { ...solid, translation: project(solid.at) } : solid));
  const placed = zones.map((zone) => {
    const outlines = cellOutlines(zone.start, zone.planned, columns).map((outline) => outline.map(([u, v]) => project([u, v, 0])));
    const cells = Array.from({ length: zone.planned }, (_, offset) => zone.start + offset);
    const edgeCells = cells.filter((index) => cellOf(index, columns)[0] === columns - 1 || index === capacity - 1);
    const anchorIndex = edgeCells.length ? edgeCells[Math.floor((edgeCells.length - 1) / 2)] : cells.at(-1);
    const [u, v] = cellOf(anchorIndex, columns);
    return { ...zone, outlines, anchor: project([u + 0.5, v + 0.5, courses[anchorIndex] * GRID.brick + GRID.studHeight]) };
  });
  const points = [...plate.top, ...plate.sides.flatMap((side) => side.points), ...shadow,
    ...ordered.filter((solid) => solid.kind === "brick").flatMap((solid) => Object.values(boxFaces(project, solid.at, solid.size)).flat()),
    ...ordered.filter((solid) => solid.kind === "stud").flatMap((solid) => [solid.at, [solid.at[0] + solid.size[0], solid.at[1] + solid.size[1], solid.at[2] + solid.size[2]]].map(project))];
  return { plate, shadow, solids: ordered, zones: placed, points };
}

// The key's three glyphs at one projection: an open stud on its plate tile, an allocated brick, and a brick stacked over
// target.
function keyGlyphs(project) {
  const tile = { faces: boxFaces(project, [0, 0, -GRID.plate], [1, 1, GRID.plate]), stud: cylinderFaces(project, [0.5, 0.5, 0], GRID.studRadius, GRID.studHeight) };
  const brick = { faces: boxFaces(project, [0, 0, 0], [1, 1, GRID.brick]), stud: cylinderFaces(project, [0.5, 0.5, GRID.brick], GRID.studRadius, GRID.studHeight) };
  const stacked = {
    lower: boxFaces(project, [0, 0, 0], [1, 1, GRID.brick]),
    faces: boxFaces(project, [0, 0, GRID.brick], [1, 1, GRID.brick]),
    stud: cylinderFaces(project, [0.5, 0.5, 2 * GRID.brick], GRID.studRadius, GRID.studHeight),
  };
  return { tile, brick, stacked };
}

const bounds = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
  minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

const statusText = (planned, actual, localize) => {
  if (actual > planned) return localize("{0} over target", [actual - planned]);
  if (actual < planned) return localize("{0} open", [planned - actual]);
  return localize("on target");
};

export function layoutBaseplate({ capacityLabel, unit, parts }, measureText, localize = englishLabels) {
  const capacity = sumAmounts(parts.map((part) => part.plannedCount));
  const allocated = sumAmounts(parts.map((part) => part.actualCount));
  const columns = plateColumns(capacity);
  let start = 0;
  const zones = parts.map((part, index) => {
    const zone = {
      index, start, planned: part.plannedCount, actual: part.actualCount,
      courseOne: Math.min(part.actualCount, part.plannedCount), excess: Math.max(0, part.actualCount - part.plannedCount),
    };
    start += part.plannedCount;
    return zone;
  });

  const draft = buildPlate(projection(0, 0), zones, capacity, columns);
  const plateBox = bounds(draft.points);
  const ox = roundCoordinate(PADDING - plateBox.minX);

  const balance = allocated <= capacity ? localize("{0} unallocated", [capacity - allocated]) : localize("{0} overcommitted", [allocated - capacity]);
  const summary = wrapTitleBlock(
    { title: capacityLabel, description: localize("{0} studs, each {1} · {2} allocated · {3}", [capacity, unit, allocated, balance]) },
    { maxWidth: COLUMN.labelWidth, wordCap: COLUMN.wordCap, measureText },
  );
  const callouts = parts.map((part) => measureCallout(
    { title: part.label, description: localize("Target {0} ({1}) · {2} allocated · {3}", [part.plannedCount, countShareText(part.plannedCount, capacity, localize.language), part.actualCount, statusText(part.plannedCount, part.actualCount, localize)]) },
    { maxWidth: COLUMN.labelWidth, wordCap: COLUMN.wordCap, measureText },
  ));
  const calloutsHeight = sumAmounts(callouts.map((callout) => callout.height)) + COLUMN.labelGap * (callouts.length - 1);
  const columnHeight = summary.height + COLUMN.summaryGap + calloutsHeight;
  const plateHeight = plateBox.maxY - plateBox.minY;
  const drawingHeight = Math.max(plateHeight, columnHeight);
  const oy = roundCoordinate(PADDING - plateBox.minY + (drawingHeight - plateHeight) / 2);
  const placed = buildPlate(projection(ox, oy), zones, capacity, columns);

  const columnX = roundCoordinate(ox + plateBox.maxX + COLUMN.columnGap);
  const summaryY = roundCoordinate(PADDING + Math.max(0, (drawingHeight - columnHeight) / 2));
  const calloutsTop = summaryY + summary.height + COLUMN.summaryGap;
  const tops = spreadLabels(
    placed.zones.map((zone, index) => ({ center: zone.anchor[1] - callouts[index].lineY + callouts[index].height / 2, height: callouts[index].height })),
    { top: calloutsTop, gap: COLUMN.labelGap },
  );
  const labels = placed.zones.map((zone, index) => ({ callout: callouts[index], x: columnX, y: tops[index], anchorX: zone.anchor[0], anchorY: zone.anchor[1] }));
  const columnBottom = Math.max(...labels.map((label) => label.y + label.callout.height));
  const columnRight = columnX + Math.max(CALLOUT.gap + summary.width, ...callouts.map((callout) => callout.width));

  const keyTexts = [localize("Open target point"), localize("Allocated point"), localize("Allocated over target")].map((text) => wrapLines(text, { style: TYPE_SCALE.small, maxWidth: 200, measureText }));
  const glyphProbe = keyGlyphs(projection(0, 0));
  const glyphBox = (glyph) => bounds([...Object.values(glyph).flatMap((part) => (part.top ? [...part.top, ...(part.left ?? []), ...(part.right ?? []), ...(part.sides ?? []).flatMap((side) => side.points)] : []))]);
  const glyphBoxes = [glyphProbe.tile, glyphProbe.brick, glyphProbe.stacked].map(glyphBox);
  const keyHeight = Math.max(...glyphBoxes.map((box) => (box.maxY - box.minY) * KEY.glyphScale), ...keyTexts.map((text) => text.height));
  const keyTop = roundCoordinate(Math.max(PADDING + drawingHeight, columnBottom) + KEY.keyGap);
  let keyX = PADDING;
  const keyEntries = glyphBoxes.map((box, index) => {
    const width = (box.maxX - box.minX) * KEY.glyphScale, height = (box.maxY - box.minY) * KEY.glyphScale;
    const entry = {
      index,
      glyphX: roundCoordinate(keyX - box.minX * KEY.glyphScale), glyphY: roundCoordinate(keyTop + (keyHeight - height) / 2 - box.minY * KEY.glyphScale),
      text: keyTexts[index], textX: roundCoordinate(keyX + width + KEY.textGap), textY: roundCoordinate(keyTop + (keyHeight - keyTexts[index].height) / 2),
    };
    keyX += width + KEY.textGap + keyTexts[index].width + KEY.entryGap;
    return entry;
  });
  const keyRight = keyX - KEY.entryGap;

  return {
    width: evenCeil(Math.max(columnRight, keyRight) + PADDING),
    height: evenCeil(keyTop + keyHeight + PADDING),
    plate: placed, summary: { text: summary, x: columnX + CALLOUT.gap, y: summaryY }, labels, glyphs: glyphProbe, keyEntries,
  };
}

function Piece({ id, translation }) {
  return <use href={`#${id}`} transform={`translate(${translation[0]} ${translation[1]})`} />;
}

export function BaseplateBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const treatment = styleGeometry({ ...FIXED, ...options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const { plate } = layout;
  const fills = seriesColors(plate.zones.length, { palette: options.palette || colors.palette, theme });
  const washes = fills.map((color) => mixHex(color, colors.surface, ZONE.wash));
  const studShape = cylinderFaces(projection(0, 0), [0, 0, 0], GRID.studRadius, GRID.studHeight);
  const studIds = fills.map((color, index) => ({
    solid: scopedId("baseplate-stud", [color, theme.mode, colors.surface, colors.strong, GRID.unitX]),
    open: scopedId("baseplate-open-stud", [washes[index], theme.mode, colors.surface, colors.strong, GRID.unitX]),
  }));
  const bricks = new Map();
  const pieces = plate.solids.map((solid) => {
    if (solid.kind === "stud") return solid.open ? studIds[solid.zone].open : studIds[solid.zone].solid;
    const color = fills[solid.zone];
    const id = scopedId("baseplate-brick", [color, theme.mode, colors.surface, colors.strong, GRID.unitX, ...solid.size]);
    if (!bricks.has(id)) bricks.set(id, { color, faces: boxFaces(projection(0, 0), [0, 0, 0], solid.size) });
    return id;
  });
  const keyBrick = colors.muted, keyWash = mixHex(colors.muted, colors.surface, ZONE.wash);
  const { glyphs } = layout;
  return <g>
    <defs>
      {Array.from(bricks, ([id, brick]) => <g key={id} id={id}><StyleSolid {...brick} treatment={treatment} /></g>)}
      {fills.map((color, index) => <React.Fragment key={index}>
        <g id={studIds[index].solid}><StyleSolid faces={studShape} color={color} treatment={treatment} /></g>
        <g id={studIds[index].open}><StyleSolid faces={studShape} color={washes[index]} treatment={treatment} /></g>
      </React.Fragment>)}
    </defs>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <SolidShadow kind="contact" points={plate.shadow} />
    <StyleSolid faces={plate.plate} color={colors.edge} treatment={treatment} />
    {plate.zones.map((zone) => zone.outlines.map((outline, index) => <StyleShape key={`${zone.index}-${index}`} points={outline}
      color={prismFaceFills(washes[zone.index], theme).top} treatment={treatment} radius={0} />))}
    {plate.zones.map((zone) => zone.outlines.map((outline, index) => outline.map((point, at) => {
      const next = outline[(at + 1) % outline.length];
      return <Connector key={`${zone.index}-${index}-${at}`} x1={point[0]} y1={point[1]} x2={next[0]} y2={next[1]}
        color={accentShade(fills[zone.index], theme)} lineWidth={ZONE.outlineWidth} dash="dashed" />;
    })))}
    {plate.solids.map((solid, index) => <Piece key={index} id={pieces[index]} translation={solid.translation} />)}
    {layout.labels.map((label, index) => <Callout key={index} callout={label.callout} x={label.x} y={label.y} side="right"
      anchorX={label.anchorX} anchorY={label.anchorY} marker color={fills[index]} />)}
    <TitleBlock titleBlock={layout.summary.text} x={layout.summary.x} y={layout.summary.y} />
    {layout.keyEntries.map((entry) => {
      const glyph = [glyphs.tile, glyphs.brick, glyphs.stacked][entry.index];
      return <g key={entry.index}>
        <g transform={`translate(${entry.glyphX} ${entry.glyphY}) scale(${KEY.glyphScale})`}>
          {glyph.lower && <StyleSolid faces={glyph.lower} color={keyBrick} treatment={treatment} />}
          <StyleSolid faces={glyph.faces} color={entry.index === 0 ? colors.edge : keyBrick} treatment={treatment} />
          {entry.index === 0 && <StyleShape points={glyph.faces.top} color={prismFaceFills(keyWash, theme).top} treatment={treatment} radius={0} />}
          <StyleSolid faces={glyph.stud} color={entry.index === 0 ? keyWash : keyBrick} treatment={treatment} />
        </g>
        <TextLines textLines={entry.text} x={entry.textX} y={entry.textY} textColor={colors.body} />
      </g>;
    })}
  </g>;
}
