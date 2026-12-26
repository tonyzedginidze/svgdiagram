import React from "react";
import {
  englishLabels,
  LegendItem, StyleSolid, TYPE_SCALE, TextLines, accentTint, boxFaces, countShareText, evenCeil, extrusionFaces, measureLegendItem, mixHex, monotoneTangents,
  roundCoordinate, seededRandom, seriesColors, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Every unit is a circle of radius r; neighbours sit pitch apart center to center, rows of a column pitch apart and
// alternate columns a hexagonal step apart; circles keep inset from the channel wall and clear from a gate post.
const UNIT = Object.freeze({ radius: 6, pitch: 14, inset: 3, clear: 5 });
// The channel's height is perUnit px per counted unit, at most maxHeight for the first stage; it recedes depth px
// along the oblique view, sampled every step px along its length.
const CHANNEL = Object.freeze({ perUnit: 14, maxHeight: 288, depth: 14, step: 4 });
// The oblique view: a unit of depth moves the page right by slantX and up by slantY. A segment is at least run times
// as long as its wall drops, so the steepest part of the curve stays shallower than the view and its top wall in sight.
const VIEW = Object.freeze({ slantX: 0.62, slantY: 0.46, run: 2.4 });
// Gate posts are width px wide and reach overhang px past the first stage's mouth, above and below.
const POST = Object.freeze({ width: 12, overhang: 26 });
// Stage headers wrap at header px and sit gap px over the posts; gate labels wrap at gate px, gap px under them;
// neighbouring labels keep spread px apart; the key sits keyGap px under the gate labels, entries keyItemGap apart.
const LABEL = Object.freeze({ header: 150, gate: 124, gap: 12, spread: 16, lineGap: 2, keyGap: 18, keyItemGap: 22 });
// Shuffles each stage's series colors over its circles with a seed per stage, so the mix repeats exactly.
const SHUFFLE_SEED = 17;
// The lengthening search adds step px to a segment that cannot hold its circles, at most limit times.
const SEARCH = Object.freeze({ step: 4, limit: 600 });

const HEX_STEP = (UNIT.pitch * Math.sqrt(3)) / 2;

// A monotone cubic through the gate heights, level at the mouth and the outlet: the channel's half height at x.
function channelProfile(xs, halves) {
  const tangents = monotoneTangents(xs, halves).map((tangent, index) => (index && index < xs.length - 1 ? tangent : 0));
  return (x) => {
    if (x <= xs[0]) return halves[0];
    if (x >= xs.at(-1)) return halves.at(-1);
    const at = xs.findIndex((gate, index) => x >= gate && x <= xs[index + 1]);
    const span = xs[at + 1] - xs[at], t = (x - xs[at]) / span;
    return (2 * t ** 3 - 3 * t ** 2 + 1) * halves[at] + (t ** 3 - 2 * t ** 2 + t) * span * tangents[at]
      + (-2 * t ** 3 + 3 * t ** 2) * halves[at + 1] + (t ** 3 - t ** 2) * span * tangents[at + 1];
  };
}

// The circle centers' heights a column at x can hold: on the shared lattice through the axis (offset 0) or half a
// pitch off it (offset 0.5), every circle inset from the wall over the column's whole width.
function columnRows(half, x, offset) {
  const room = Math.min(half(x - UNIT.radius), half(x), half(x + UNIT.radius)) - UNIT.inset - UNIT.radius;
  if (room < 0) return [];
  const steps = Math.floor(room / UNIT.pitch - offset);
  const rows = offset ? [] : [0];
  for (let k = offset ? 0 : 1; k <= steps; k++) rows.push((k + offset) * UNIT.pitch, -(k + offset) * UNIT.pitch);
  return rows;
}

// count circles packed column by column from start: each next column either steps a hexagonal step on the other
// lattice offset or a full pitch on the same one, whichever holds more per pixel; the last column keeps the rows
// nearest the axis. Returns the circles and the right edge of the last.
function packSegment(half, start, count) {
  const units = [];
  let x = start + UNIT.radius, offset = columnRows(half, x, 0.5).length > columnRows(half, x, 0).length ? 0.5 : 0;
  for (let column = 0; units.length < count; column++) {
    if (column) {
      const turned = columnRows(half, x + HEX_STEP, 0.5 - offset).length / HEX_STEP, kept = columnRows(half, x + UNIT.pitch, offset).length / UNIT.pitch;
      if (turned >= kept) { x += HEX_STEP; offset = 0.5 - offset; } else x += UNIT.pitch;
    }
    const rows = columnRows(half, x, offset);
    if (!rows.length && column > count * 4) throw new Error("A channel opening is too narrow for one circle");
    rows.slice(0, count - units.length).forEach((y) => units.push({ x, y }));
  }
  return { units, right: x + UNIT.radius };
}

const shuffled = (list, seed) => {
  const random = seededRandom(seed), result = [...list];
  for (let index = result.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
};

export function layoutStageGateUnits({ unit, stages, gates, series }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const totals = stages.map((stage, index) => stage.value ?? series.reduce((sum, entry) => sum + entry.values[index], 0));
  const perUnit = Math.min(CHANNEL.perUnit, CHANNEL.maxHeight / totals[0]);
  const counted = localize.countedUnit(unit);

  const headers = stages.map((stage, index) => {
    const title = wrapLines(stage.title, { style: style.title, maxWidth: LABEL.header, wordCap: Infinity, measureText });
    const count = wrapLines(counted.format(totals[index]), { style: TYPE_SCALE.body, maxWidth: LABEL.header, wordCap: Infinity, measureText });
    return { title, count, width: Math.ceil(Math.max(title.width, count.width)), height: title.height + LABEL.lineGap + count.height };
  });
  const gateLabels = gates.map((gate, index) => {
    const title = wrapLines(gate.title, { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.gate, wordCap: Infinity, measureText });
    const rate = wrapLines(localize("{0} passed", [countShareText(totals[index + 1], totals[index], localize.language)]), { style: TYPE_SCALE.small, maxWidth: LABEL.gate, wordCap: Infinity, measureText });
    return { title, rate, width: Math.ceil(Math.max(title.width, rate.width)), height: title.height + LABEL.lineGap + rate.height };
  });
  const gateHalf = (index) => (index >= 0 && index < gateLabels.length ? gateLabels[index].width / 2 : 0);
  const halves = [...totals, totals.at(-1)].map((total) => (total * perUnit) / 2);
  const lengths = stages.map((_, index) => Math.max(headers[index].width + LABEL.spread, gateHalf(index - 1) + gateHalf(index) + LABEL.spread, (halves[index] - halves[index + 1]) * VIEW.run));

  const clear = POST.width / 2 + UNIT.clear;
  let packed;
  for (let attempt = 0; ; attempt++) {
    if (attempt > SEARCH.limit) throw new Error("The channel segments could not hold their circles");
    const gatesX = lengths.reduce((xs, length) => [...xs, xs.at(-1) + length], [0]);
    const half = channelProfile(gatesX, halves);
    const fits = stages.map((_, index) => {
      const start = gatesX[index] + (index ? clear : UNIT.clear), end = gatesX[index + 1] - (index < stages.length - 1 ? clear : UNIT.clear);
      const left = packSegment(half, start, totals[index]);
      if (left.right > end) return null;
      const centered = packSegment(half, start + (end - left.right) / 2, totals[index]);
      return centered.right <= end ? centered : left;
    });
    const failed = fits.findIndex((fit) => !fit);
    if (failed < 0) { packed = { gatesX, half, segments: fits }; break; }
    lengths[failed] += SEARCH.step;
  }

  const { gatesX, half, segments } = packed;
  const length = gatesX.at(-1), frame = halves[0] + POST.overhang;
  const rise = CHANNEL.depth * VIEW.slantY, run = CHANNEL.depth * VIEW.slantX;
  const headerHeight = Math.max(...headers.map((header) => header.height));
  const originX = padding, originY = padding + headerHeight + LABEL.gap + rise + frame;
  const project = ([u, v, z]) => [roundCoordinate(originX + u - v * VIEW.slantX), roundCoordinate(originY - z + v * VIEW.slantY)];

  const samples = Math.ceil(length / CHANNEL.step);
  const edge = Array.from({ length: samples + 1 }, (_, index) => {
    const x = (length * index) / samples;
    return [x, half(x)];
  });
  const outline = [...edge, ...[...edge].reverse().map(([x, h]) => [x, -h])];
  const channelView = ([u, z, v]) => project([u, v, z]);
  const extruded = extrusionFaces(channelView, [outline], -CHANNEL.depth, CHANNEL.depth);
  const upward = extruded.sides.filter((side) => side.facing === "left");
  const wall = upward.reduce((largest, side) => (spanOf(side.points) > spanOf(largest.points) ? side : largest), upward[0]);
  const channel = {
    top: wall.points,
    sides: [...extruded.sides.filter((side) => side !== wall).map((side) => ({ facing: side.facing === "left" ? "left" : "right", points: side.points })), { facing: "left", points: extruded.top }],
  };

  const posts = gatesX.slice(1, -1).flatMap((x, index) => {
    const u = x - POST.width / 2, opening = half(u);
    return [
      { gate: index, above: true, faces: boxFaces(project, [u, -CHANNEL.depth, opening], [POST.width, CHANNEL.depth, frame - opening]) },
      { gate: index, above: false, faces: boxFaces(project, [u, -CHANNEL.depth, -frame], [POST.width, CHANNEL.depth, frame - opening]) },
    ];
  });

  const colorsOf = (index) => (series
    ? shuffled(series.flatMap((entry, at) => Array.from({ length: entry.values[index] }, () => at)), SHUFFLE_SEED + index)
    : Array.from({ length: totals[index] }, () => null));
  const units = segments.flatMap((segment, index) => {
    const tones = colorsOf(index);
    return segment.units.map((point, at) => {
      const [cx, cy] = project([point.x, 0, point.y]);
      return { key: `${index}-${at}`, cx, cy, series: tones[at] };
    });
  });

  const headerTop = padding;
  const headerItems = headers.map((header, index) => ({ ...header, x: roundCoordinate(originX + (gatesX[index] + gatesX[index + 1]) / 2), y: headerTop + headerHeight - header.height }));
  const gateTop = originY + frame + LABEL.gap;
  const gateItems = gateLabels.map((label, index) => ({ ...label, x: roundCoordinate(originX + gatesX[index + 1] + run / 2), y: gateTop }));
  const gateBottom = gateTop + Math.max(0, ...gateLabels.map((label) => label.height));

  const keyItems = series ? series.map((entry) => measureLegendItem({ label: entry.name }, { size: "sm", shape: "circle", maxWidth: LABEL.header, wordCap: Infinity, measureText })) : [];
  let keyX = originX;
  const key = keyItems.map((item, index) => {
    const placed = { index, item, x: keyX, y: gateBottom + LABEL.keyGap };
    keyX += item.width + LABEL.keyItemGap;
    return placed;
  });
  const keyBottom = key.length ? gateBottom + LABEL.keyGap + Math.max(...keyItems.map((item) => item.height)) : gateBottom;

  const right = Math.max(originX + length + run, ...gateItems.map((item) => item.x + item.width / 2), ...headerItems.map((item) => item.x + item.width / 2), keyX - LABEL.keyItemGap);
  return {
    width: evenCeil(right + padding), height: evenCeil(keyBottom + padding),
    channel, posts, units, headers: headerItems, gates: gateItems, key, seriesCount: series?.length ?? 0,
  };
}

function spanOf(points) {
  const xs = points.map(([x]) => x);
  return Math.max(...xs) - Math.min(...xs);
}

export function StageGateUnitsBody({ layout, options }) {
  const theme = useTheme();
  const accent = theme.colors.accent;
  const tones = layout.seriesCount ? seriesColors(layout.seriesCount, { palette: options.palette || theme.colors.palette, theme }) : [];
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const postColor = mixHex(theme.colors.muted, theme.colors.surface, 0.45);
  const drawPosts = (above) => layout.posts.filter((post) => post.above === above).map((post) => (
    <StyleSolid key={`${post.gate}-${above}`} faces={post.faces} color={postColor} treatment={paint} />
  ));
  return <g>
    {drawPosts(false)}
    <StyleSolid faces={layout.channel} color={accentTint(accent, theme)} treatment={paint} />
    {layout.units.map((unit) => (
      <circle key={unit.key} cx={unit.cx} cy={unit.cy} r={UNIT.radius} fill={unit.series === null ? accent : tones[unit.series]} stroke={theme.colors.surface} strokeWidth={1} />
    ))}
    {drawPosts(true)}
    {layout.headers.map((header, index) => <g key={index}>
      <TextLines textLines={header.title} x={header.x} y={header.y} anchor="middle" textColor={theme.colors.strong} />
      <TextLines textLines={header.count} x={header.x} y={header.y + header.title.height + LABEL.lineGap} anchor="middle" textColor={theme.colors.muted} />
    </g>)}
    {layout.gates.map((gate, index) => <g key={index}>
      <TextLines textLines={gate.title} x={gate.x} y={gate.y} anchor="middle" textColor={theme.colors.strong} />
      <TextLines textLines={gate.rate} x={gate.x} y={gate.y + gate.title.height + LABEL.lineGap} anchor="middle" textColor={theme.colors.muted} />
    </g>)}
    {layout.key.map((entry) => <LegendItem key={entry.index} legendItem={entry.item} x={entry.x} y={entry.y} color={tones[entry.index]} />)}
  </g>;
}
