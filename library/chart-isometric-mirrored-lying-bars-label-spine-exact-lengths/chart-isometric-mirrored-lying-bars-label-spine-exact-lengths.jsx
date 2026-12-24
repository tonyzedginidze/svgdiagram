import React from "react";
import {
  englishLabels,
  amountFormatter,
  boxFaces,
  contactShadow,
  evenCeil,
  isometricProjection,
  measurePill,
  mixHex,
  prismFaceFills,
  textOn,
  Pill,
  roundCoordinate,
  seriesColors,
  shadowFootprint,
  SolidShadow,
  styleGeometry,
  StyleSolid,
  styleText,
  Surface,
  TextLines,
  uprightFaceTransform,
  useTheme,
  valuePosition,
  wrapLines,
} from "svgdiagram-ai/kit";

const SQRT3 = Math.sqrt(3);
// One grid unit of u or v moves one page pixel across, so lengths along v read in pixels on one scale for both sides.
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / SQRT3, unitZ: 1 });
// Bars lie along v, the first side's toward the viewer and the second side's away from it, each as wide (along u) and
// as tall as every other; the longest amount spans plotLength grid units. contactSpread grows the contact band.
const BAR = Object.freeze({ width: 44, height: 16, plotLength: 140, pastel: 0.4, contactSpread: 1.5 });
// The spine's depth along v and the padding around the category names on its front face, above the near bars.
const SPINE = Object.freeze({ thickness: 14, labelPadding: 5 });
// The plinth's thickness and the floor left beyond what stands or lies on it, in grid units.
const FLOOR = Object.freeze({ thickness: 10, margin: 10 });
// How long a category name may run before wrapping, how far one long word may widen it, the least room between two
// neighbouring names on the spine, and the gap between a bar's end and its value.
const LABEL = Object.freeze({ maxWidth: 76, inset: 8, valueGap: 6 });
// The gap between the plinth's back edge and a side's heading.
const HEADING_GAP = 10;

const corners = ({ x, y, width, height }) => [[x, y], [x + width, y], [x + width, y + height], [x, y + height]];
// The [u, v] floor point under a page point, on the floor plane at height z, for the draft projection at the origin.
const floorPoint = ([x, y], z) => {
  const across = SQRT3 * (y + z);
  return [(across + x) / 2, (across - x) / 2];
};
// The lowest (Math.max) or highest (Math.min) page y at which the polygons' outlines cross the strip from x0 to x1.
function stripEdge(polygons, [x0, x1], pick) {
  return pick(...polygons.flatMap((polygon) => polygon.flatMap((point, index) => {
    const next = polygon[(index + 1) % polygon.length];
    const [a, b] = point[0] <= next[0] ? [point, next] : [next, point];
    const from = Math.max(a[0], x0), to = Math.min(b[0], x1);
    if (from > to) return [];
    if (a[0] === b[0]) return [a[1], b[1]];
    const at = (x) => a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
    return [at(from), at(to)];
  })));
}
const faceList = (faces) => [faces.top, faces.left, faces.right];

export function layoutMirroredLyingBars({ beforeLabel, afterLabel, changes, prefix, suffix }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options);
  const format = amountFormatter(changes.flatMap((change) => [change.before, change.after]), { prefix, suffix }, localize.language);
  const wrap = (text, textStyle) => wrapLines(text, { style: textStyle, maxWidth: LABEL.maxWidth * geometry.textScale, wordCap: Infinity, measureText });
  const names = changes.map((change) => wrap(change.aspect, style.description));
  const values = changes.map((change) => [wrap(format(change.before), style.title), wrap(format(change.after), style.title)]);
  // Neighbouring rows sit a pitch apart along u, which moves a value as far across the page and pitch / sqrt(3) down it:
  // enough that no two values of one side meet, however their bars' lengths differ.
  const pitch = evenCeil(Math.max(
    Math.max(BAR.width, ...names.map((name) => name.width)) + LABEL.inset * 2,
    ...values.flat().map((text) => (text.width + SQRT3 * text.height) / 2 + LABEL.valueGap),
  ));
  const band = evenCeil(Math.max(...names.map((name) => name.height)) + SPINE.labelPadding * 2);
  const spineHeight = band + BAR.height;
  const highest = Math.max(...changes.flatMap((change) => [change.before, change.after]));
  const length = (value) => (highest === 0 ? 0 : roundCoordinate(valuePosition(value, 0, highest) * BAR.plotLength));
  const draft = isometricProjection({ x: 0, y: 0, ...UNIT });

  // The near side lies on the plinth from the spine's front face (v = 0); the far side lies on a deck raised to the
  // spine's label band, from its back face (v = -thickness), so its bars' tops meet the spine's top and nothing hides
  // them. Each value sits just beyond its bar's end, below a near bar and above a far one, clear of the bar and of the
  // stretch of spine a value that wide can reach.
  const rows = changes.map((change, index) => {
    const center = index * pitch + pitch / 2, start = center - BAR.width / 2;
    const spine = faceList(boxFaces(draft, [center - pitch, -SPINE.thickness, 0], [pitch * 2, SPINE.thickness, spineHeight]));
    const side = (value, text, base, direction, z) => {
      const reach = length(value), near = direction > 0;
      const from = near ? base : base - reach, end = near ? base + reach : base - reach;
      const footprint = [[start, from], [start + BAR.width, from], [start + BAR.width, from + reach], [start, from + reach]];
      const obstacles = [...(reach > 0 ? faceList(boxFaces(draft, [start, from, z], [BAR.width, reach, BAR.height])) : []), ...spine];
      const [x] = draft([center, end, z + BAR.height / 2]), strip = [x - text.width / 2, x + text.width / 2];
      const y = near ? stripEdge(obstacles, strip, Math.max) + LABEL.valueGap : stripEdge(obstacles, strip, Math.min) - LABEL.valueGap - text.height;
      return { reach, from, footprint, z, value: { text, x: roundCoordinate(x), y: roundCoordinate(y) } };
    };
    return { center, start, near: side(change.before, values[index][0], 0, 1, 0), far: side(change.after, values[index][1], -SPINE.thickness, -1, band) };
  });
  const box = ({ text, x, y }) => ({ x: x - text.width / 2, y, width: text.width, height: text.height });
  const all = [
    ...rows.flatMap((row) => corners(box(row.near.value)).map((point) => floorPoint(point, 0))),
    ...rows.flatMap((row) => corners(box(row.far.value)).map((point) => floorPoint(point, band))),
    ...rows.flatMap((row) => (row.far.reach > 0 ? shadowFootprint(draft, row.far.footprint, BAR.height) : [])),
    ...rows.flatMap((row) => [...row.near.footprint, ...row.far.footprint]),
  ];
  const uMin = Math.min(0, ...all.map(([u]) => u)) - FLOOR.margin;
  const uMax = Math.max(rows.length * pitch, ...all.map(([u]) => u)) + FLOOR.margin;
  const vMin = Math.min(-SPINE.thickness, ...all.map(([, v]) => v)) - FLOOR.margin;
  const vMax = Math.max(0, ...all.map(([, v]) => v)) + FLOOR.margin;
  const pills = [beforeLabel, afterLabel].map((label) => measurePill(label, { dot: true, measureText }));

  const place = (offset) => {
    const project = isometricProjection({ ...offset, ...UNIT });
    const shift = ({ text, x, y }) => ({ text, x: roundCoordinate(x + offset.x), y: roundCoordinate(y + offset.y) });
    // A heading sits beyond the plinth's back edge (u = uMin), centered on its side's stretch of that edge.
    const heading = (pill, v, z) => {
      const [x, y] = project([uMin, v, z]), reach = pill.width / 4 + (pill.height * SQRT3) / 4 + HEADING_GAP;
      return { pill, x: roundCoordinate(x - reach / 2 - pill.width / 2), y: roundCoordinate(y - (reach * SQRT3) / 2 - pill.height / 2) };
    };
    const bar = (side) => ({
      solid: side.reach > 0 && {
        faces: boxFaces(project, [side.footprint[0][0], side.from, side.z], [BAR.width, side.reach, BAR.height]),
        cast: shadowFootprint(project, side.footprint, BAR.height).map(([u, v]) => project([u, v, side.z])),
        contact: contactShadow(project, side.footprint, side.z, BAR.contactSpread),
      },
      value: shift(side.value),
    });
    return {
      plinth: boxFaces(project, [uMin, vMin, -FLOOR.thickness], [uMax - uMin, vMax - vMin, FLOOR.thickness]),
      deck: boxFaces(project, [uMin, vMin, 0], [uMax - uMin, -SPINE.thickness - vMin, band]),
      spine: boxFaces(project, [uMin, -SPINE.thickness, 0], [uMax - uMin, SPINE.thickness, spineHeight]),
      names: {
        transform: uprightFaceTransform(project, [uMin, 0, spineHeight], [1, 0]),
        lines: rows.map((row, index) => ({ textLines: names[index], x: roundCoordinate(row.center - uMin), y: roundCoordinate((band - names[index].height) / 2) })),
      },
      near: rows.map((row) => bar(row.near)),
      far: rows.map((row) => bar(row.far)),
      headings: [heading(pills[0], vMax / 2, 0), heading(pills[1], (vMin - SPINE.thickness) / 2, band)],
    };
  };

  const placed = place({ x: 0, y: 0 });
  const points = [
    ...[placed.plinth, placed.deck, placed.spine].flatMap((faces) => faceList(faces).flat()),
    ...[...placed.near, ...placed.far].flatMap((row) => corners(box(row.value))),
    ...placed.headings.flatMap(({ pill, x, y }) => [[x, y], [x + pill.width, y + pill.height]]),
  ];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  const pad = geometry.padding;
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    ...place({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY) }),
  };
}

export function MirroredLyingBarsBody({ layout, options }) {
  const theme = useTheme();
  const sideColors = seriesColors(2, { palette: options.palette || theme.colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const names = <g transform={layout.names.transform}>
    {layout.names.lines.map((line, index) => <TextLines key={index} textLines={line.textLines} x={line.x} y={line.y} anchor="middle" />)}
  </g>;
  const shadows = (rows) => ["cast", "contact"].flatMap((kind) => rows.map((row, index) => row.solid && <SolidShadow key={`${kind}${index}`} kind={kind} points={row.solid[kind]} />));
  const bars = (rows, color) => rows.map((row, index) => row.solid && <StyleSolid key={index} faces={row.solid.faces} color={mixHex(color, theme.colors.surface, BAR.pastel)} treatment={paint} />);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.plinth} color={theme.colors.edge} treatment={paint} />
    <StyleSolid faces={layout.deck} color={theme.colors.edge} treatment={paint} />
    {shadows(layout.far)}
    {bars(layout.far, sideColors[1])}
    {shadows(layout.near)}
    <StyleSolid faces={layout.spine} color={theme.colors.rule} treatment={paint} labels={{ left: names }} />
    {bars(layout.near, sideColors[0])}
    {[...layout.near, ...layout.far].map((row, index) => <TextLines key={index} textLines={row.value.text} x={row.value.x} y={row.value.y} anchor="middle" textColor={textOn(prismFaceFills(theme.colors.edge, theme).top)} />)}
    {layout.headings.map((heading, index) => <Pill key={index} pill={heading.pill} x={heading.x} y={heading.y} color={sideColors[index]} />)}
  </g>;
}
