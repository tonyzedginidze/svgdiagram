import React from "react";
import {
  englishLabels,
  Connector, Marker, Pill, SolidShadow, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, accentShade, amountFormatter, contactShadow, evenCeil, extrusionFaces,
  floorCirclePoint, isometricProjection, markerExtent, measureLines, measurePill, mixHex, paletteColor, readableInk, roundCoordinate, seededRandom, styleGeometry,
  styleText, sumAmounts, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The thinnest ring the stump draws, as a share of the total growth: thinner and its latewood lines merge.
export const MIN_RING_SHARE = 0.03;
// The stump: page pixels per grid unit of the grown wood's radius (the total growth), the bark wall's height in pixels,
// the bark's thickness as a share of that radius, the points sampled round each ring, and the contact shadow's spread.
const STUMP = Object.freeze({ unit: 132, height: 58, bark: 0.08, samples: 64, shadowSpread: 0.02 });
// The irregular outline every ring shares: its depth as a share of the radius, the seed of its phases, and the lobes
// (waves per turn) with their weights. Every ring scales the same outline, so widths stay to scale along any radius.
const WOBBLE = Object.freeze({ amplitude: 0.05, seed: 11, waves: [2, 3, 5], weights: [0.55, 0.3, 0.15] });
// The bark's vertical fissures: how many, the floor angles of the front wall they spread across, and their inset from
// the wall's top and floor in pixels.
const FISSURE = Object.freeze({ count: 11, from: 100, to: 260, inset: 6 });
// The year axis across the cut face: its floor angle (straight left on the page), the half-length of each ring's tick,
// the gap from the axis down to the year pills, and the least gap between two shown pills.
const AXIS = Object.freeze({ angle: 270, tick: 4, pillGap: 7, pillSize: "sm", between: 4 });
// The marked years' markers: the floor angle of the radius they sit on (down and right on the page, so later years sit
// lower and their labels stack in year order), and their size.
const EVENT = Object.freeze({ angle: 135, marker: "sm" });
// The leaders: how far right of the stump they turn, the run from there to the labels, the straight shoulder into each
// label, and the gap before its text.
const LEADER = Object.freeze({ exit: 14, run: 40, shoulder: 12, textGap: 8 });
// The marked-year labels right of the stump: their wrap width, widest single word, and the gap between labels.
const LABEL = Object.freeze({ maxWidth: 210, wordCap: 280, between: 12 });
const NOTE = Object.freeze({ gap: 14 });
// The cut face's mixes of amber wood toward the surface: the two alternating ring fills, a marked ring's deeper fill,
// and the latewood line closing every ring; the bark mixes the wood toward the ink.
const WOOD = Object.freeze({ early: 0.82, late: 0.7, marked: 0.45, latewood: 0.3, bark: 0.55 });
const INK_GUTTER = 8;

const radians = (degrees) => (degrees * Math.PI) / 180;

// The shared irregular outline: the radius multiplier at a floor angle, from seeded lobe phases.
function outline() {
  const random = seededRandom(WOBBLE.seed);
  const phases = WOBBLE.waves.map(() => random() * Math.PI * 2);
  return (angle) => 1 + WOBBLE.amplitude * WOBBLE.waves.reduce((sum, wave, index) => sum + WOBBLE.weights[index] * Math.sin(wave * radians(angle) + phases[index]), 0);
}

export function layoutGrowthRings({ rings, valueLabel, prefix = "", suffix = "" }, measureText, options = {}, localize = englishLabels) {
  const values = rings.map(({ value }) => value), total = sumAmounts(values);
  const format = amountFormatter([...values, total], { prefix, suffix }, localize.language);
  const textStyle = styleText(options);
  const shape = outline();
  const bounds = values.reduce((radii, value) => [...radii, radii.at(-1) + value / total], [0]);
  bounds[bounds.length - 1] = 1;
  const angles = Array.from({ length: STUMP.samples }, (_, step) => (360 * step) / STUMP.samples);
  const point = (radius, angle) => floorCirclePoint([0, 0], radius * shape(angle), angle);
  const ringOutline = (radius) => angles.map((angle) => point(radius, angle));
  const bark = ringOutline(1 + STUMP.bark);
  const random = seededRandom(WOBBLE.seed + 1);
  const fissureAngles = Array.from({ length: FISSURE.count }, (_, index) => {
    const slot = (FISSURE.to - FISSURE.from) / FISSURE.count;
    return FISSURE.from + slot * (index + 0.2 + random() * 0.6);
  });

  const pills = rings.map(({ year }) => measurePill(year, { size: AXIS.pillSize, measureText }));
  const labels = rings.map(({ year, description }, index) => description === undefined ? undefined : wrapTitleBlock(
    { title: `${year} · ${format(values[index])}`, description },
    { maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText, style: textStyle },
  ));

  const build = (x, y) => {
    const project = isometricProjection({ x, y, unitX: STUMP.unit, unitZ: 1 });
    const top = (uv) => project([...uv, STUMP.height]);
    const solid = extrusionFaces(project, [bark], 0, STUMP.height);
    const faces = bounds.slice(1).map((radius) => ringOutline(radius).map(top));
    const axis = bounds.map((radius) => top(point(radius, AXIS.angle)));
    const middles = bounds.slice(1).map((radius, index) => top(point((bounds[index] + radius) / 2, AXIS.angle)));
    const anchors = bounds.slice(1).map((radius, index) => top(point((bounds[index] + radius) / 2, EVENT.angle)));
    const fissures = fissureAngles.map((angle) => {
      const at = point(1 + STUMP.bark, angle);
      return [project([...at, FISSURE.inset]), project([...at, STUMP.height - FISSURE.inset])];
    });
    const shadow = contactShadow(project, bark, 0, STUMP.shadowSpread);
    const pillTop = roundCoordinate(axis[0][1] + AXIS.pillGap);
    const shown = [];
    const order = [rings.length - 1, 0, ...values.map((_, index) => index).slice(1, -1).sort((a, b) => values[b] - values[a] || a - b)];
    order.forEach((index) => {
      const left = roundCoordinate(middles[index][0] - pills[index].width / 2);
      const box = { left, right: left + pills[index].width };
      if (shown.every(({ box: other }) => box.right + AXIS.between <= other.left || other.right + AXIS.between <= box.left)) shown.push({ index, box });
    });
    const yearPills = shown.sort((a, b) => a.index - b.index).map(({ index, box }) => ({ index, pill: pills[index], x: box.left, y: pillTop }));
    const points = [...solid.top, ...solid.sides.flatMap((side) => side.points), ...shadow];
    const xs = [...points.map(([px]) => px), ...yearPills.flatMap(({ x: px, pill }) => [px, px + pill.width])];
    const ys = [...points.map(([, py]) => py), ...yearPills.map(({ pill }) => pillTop + pill.height)];
    return {
      solid, faces, axis, anchors, fissures, shadow, yearPills,
      box: { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) },
    };
  };

  const draft = build(0, 0);
  const placed = build(roundCoordinate(INK_GUTTER - draft.box.left), roundCoordinate(-draft.box.top));
  const exitX = roundCoordinate(placed.box.right + LEADER.exit);
  const labelX = roundCoordinate(exitX + LEADER.run);
  const marked = rings.map((_, index) => index).filter((index) => labels[index]);
  const lineY = (label) => label.title.style.lineSpacing / 2;
  const tops = marked.reduce((placedTops, index, order) => {
    const below = order ? placedTops[order - 1] + labels[marked[order - 1]].height + LABEL.between : 0;
    return [...placedTops, Math.max(below, placed.anchors[index][1] - lineY(labels[index]))];
  }, []);
  const reach = markerExtent(EVENT.marker);
  const events = marked.map((index, order) => {
    const y = roundCoordinate(tops[order]), textLine = roundCoordinate(y + lineY(labels[index]));
    const [anchorX, anchorY] = placed.anchors[index];
    return {
      index, anchor: placed.anchors[index], label: labels[index], y,
      leader: [[labelX - LEADER.textGap, textLine], [labelX - LEADER.textGap - LEADER.shoulder, textLine], [exitX, anchorY], [roundCoordinate(anchorX + reach), anchorY]],
    };
  });

  const note = measureLines([localize("Ring width = {0} per year · Total {1}", [valueLabel, format(total)])], { measureText, style: TYPE_SCALE.small });
  const contentBottom = Math.max(placed.box.bottom, ...events.map(({ y, label }) => y + label.height));
  const noteY = roundCoordinate(contentBottom + NOTE.gap);
  const labelsRight = events.length ? labelX + Math.max(...events.map(({ label }) => label.width)) : placed.box.right;
  const width = Math.max(labelsRight, INK_GUTTER + note.width) + INK_GUTTER;

  return {
    ...placed, events, marked, labelX, note, noteY,
    width: evenCeil(width), height: evenCeil(noteY + note.height),
  };
}

export function GrowthRingsBody({ layout, accent }) {
  const theme = useTheme(), { colors } = theme;
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const timber = paletteColor("amber");
  const barkColor = mixHex(timber, colors.strong, WOOD.bark);
  const fissure = accentShade(barkColor, theme);
  const wood = (mix) => mixHex(timber, colors.surface, mix);
  const latewood = wood(WOOD.latewood);
  const fills = layout.faces.map((_, index) => layout.marked.includes(index) ? wood(WOOD.marked) : wood(index % 2 ? WOOD.late : WOOD.early));
  const axisInk = readableInk(latewood, colors.contrast, wood(WOOD.marked), 3);
  const ground = theme.grounds[0].background;
  const leader = readableInk(colors.muted, colors.contrast, ground, 3);
  const [pith, ...ticks] = layout.axis;
  return <g>
    <SolidShadow kind="contact" points={layout.shadow} />
    <StyleSolid faces={layout.solid} color={barkColor} treatment={paint} />
    {layout.fissures.map(([from, to], index) => <line key={index} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={fissure} strokeWidth={1.5} strokeLinecap="round" />)}
    {layout.faces.map((points, index) => index).reverse().map((index) => (
      <polygon key={index} points={layout.faces[index].map((point) => point.join(",")).join(" ")} fill={fills[index]} stroke={latewood} strokeWidth={1} strokeLinejoin="round" />
    ))}
    <Connector x1={pith[0]} y1={pith[1]} x2={ticks.at(-1)[0]} y2={ticks.at(-1)[1]} color={axisInk} />
    {ticks.map(([x, y], index) => <Connector key={index} x1={x} y1={y - AXIS.tick} x2={x} y2={y + AXIS.tick} color={axisInk} />)}
    <circle cx={pith[0]} cy={pith[1]} r={2.5} fill={axisInk} />
    {layout.yearPills.map(({ index, pill, x, y }) => <Pill key={index} pill={pill} x={x} y={y} color={accent} />)}
    {layout.events.map(({ index, leader: points, anchor }) => <g key={index}>
      {points.slice(1).map(([x2, y2], step) => <Connector key={step} x1={points[step][0]} y1={points[step][1]} x2={x2} y2={y2} color={leader} />)}
      <Marker x={anchor[0]} y={anchor[1]} size={EVENT.marker} color={accent} />
    </g>)}
    {layout.events.map(({ index, label, y }) => <TitleBlock key={index} titleBlock={label} x={layout.labelX} y={y} />)}
    <TextLines textLines={layout.note} x={INK_GUTTER} y={layout.noteY} textColor={colors.muted} />
  </g>;
}
