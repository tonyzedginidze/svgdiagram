import React from "react";
import {
  englishLabels,
  Badge, SOLID_FACE_RADIUS, SolidShadow, StyleShape, Surface, TYPE_SCALE, TextFitError, TextLines, amountFormatter, anyBoxesOverlap, badgeDimensions, evenCeil,
  insidePolygon, itemColors, measureLines, offsetBand, rampColors, roundCoordinate, scopedId, segmentBoxRange, shareTexts, sharesOf, styleGeometry, styleText,
  sumAmounts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Every branch needs at least this share of the total, or its stem leaves the source too thin to read.
export const MIN_SHARE = 0.04;

// The source disc: at least minRadius px, otherwise sized so its hub badge, title and total clear its white face by pad
// px; the outer ring px of the disc is the rim the stems pour from.
const SOURCE = Object.freeze({ minRadius: 62, ring: 11, pad: 8, text: 116, badge: "md", gap: 6, samples: 96 });
// The stems leave the source side by side along its lowest arc px wide, each its exact share of the arc: at most arc
// radians, narrower when the largest share's root would pass root of an end disc's diameter.
const PORT = Object.freeze({ arc: (80 * Math.PI) / 180, root: 0.55 });
// Each stem ends in a disc of radius px holding a badge of badge size.
const DISC = Object.freeze({ radius: 36, badge: "lg" });
// The end discs sit on an arc round the source center, spread over spread degrees (by branch count) from left to right
// through the bottom; the arc is at least reach px beyond the source's edge and leaves gap px between neighboring discs.
const FAN = Object.freeze({ spread: { 3: 110, 4: 130, 5: 150, 6: 170 }, reach: 120, gap: 28 });
// Below the source the stems gather into a loose bundle drop source radii below its edge, their centers overlap of their
// root widths apart, so neighbors run over one another before they fan out.
const BUNDLE = Object.freeze({ drop: 0.9, overlap: 0.5 });
// Cubic handle lengths as fractions of each segment's chord: leaving the source radially, through the bundle, and
// arriving along the disc's own radial direction.
const HANDLE = Object.freeze({ leave: 0.45, gather: 0.45, spread: 0.42, arrive: 0.36 });
// The width profile along a stem: from its root it grows by at most startRate px per px (and at most startShare of its
// whole growth spread evenly), then swells on a power curve into the disc, meeting the disc's circle tangentially at
// meet degrees from the disc's back; the power stays between softest and sharpest so the swell reads as a drop.
const PROFILE = Object.freeze({ meet: 60, startRate: 0.1, startShare: 0.4, softest: 2.4, sharpest: 5.5 });
// Inside the source disc each stem is the exact wedge of its arc, sampled at these fractions of the source radius.
const WEDGE = Object.freeze({ radii: [0.45, 0.7, 0.88] });
// Samples per cubic segment and the end disc's arc step in radians.
const SAMPLE = Object.freeze({ segment: 40, arc: Math.PI / 36 });
// A stem casts two flat shadows on the stems painted under it: a soft one cast px down and a darker contact contact px
// down; a seam of width px in the surface color traces where it lies over them.
const OVERLAP = Object.freeze({ cast: [0, 4], contact: [0, 1.5], seam: 1.5, seamOpacity: 0.85 });
// The source casts a shadow drop px down onto the stems and the panel.
const SOURCE_SHADOW = Object.freeze({ drop: 4 });
// Each branch's text: gap px beside its disc (or below it), title and description wrapped to width px, the amount
// and share valueGap px apart, lines gap px apart; clearance px from every stem, disc and other text.
const LABEL = Object.freeze({ gap: 12, width: 188, valueGap: 6, lineGap: 2, clearance: 6, attempts: 24 });
const NOTE = Object.freeze({ gap: 18, width: 360, scaled: "Stem width where it leaves the source is to scale", schematic: "Schematic: equal stems" });

const degrees = (value) => (value * Math.PI) / 180;
const direction = (angle) => [Math.sin(angle), -Math.cos(angle)];
const add = (point, vector, scale = 1) => [point[0] + vector[0] * scale, point[1] + vector[1] * scale];
const minus = (a, b) => [a[0] - b[0], a[1] - b[1]];
const length = ([x, y]) => Math.hypot(x, y);
const unit = (vector) => [vector[0] / length(vector), vector[1] / length(vector)];
const toPoints = (points) => points.map((point) => point.join(",")).join(" ");

function withoutRepeats(points) {
  return points.filter((point, index) => {
    const next = points[(index + 1) % points.length];
    return point[0] !== next[0] || point[1] !== next[1];
  });
}

function cubic([p0, p1, p2, p3], t) {
  const u = 1 - t;
  return [0, 1].map((axis) => u * u * u * p0[axis] + 3 * u * u * t * p1[axis] + 3 * u * t * t * p2[axis] + t * t * t * p3[axis]);
}

function circlePoints(center, radius, count) {
  return Array.from({ length: count }, (_, index) => add(center, direction((index / count) * Math.PI * 2), radius).map(roundCoordinate));
}

function ringSector(center, inner, outer, from, to) {
  const steps = Math.max(2, Math.ceil(Math.abs(to - from) / SAMPLE.arc) + 1);
  const arc = (radius) => Array.from({ length: steps }, (_, index) => add(center, direction(from + ((to - from) * index) / (steps - 1)), radius));
  return withoutRepeats([...arc(outer), ...arc(inner).reverse()].map((point) => point.map(roundCoordinate)));
}

function boxCorners(box) {
  return [[box.left, box.top], [box.right, box.top], [box.right, box.bottom], [box.left, box.bottom]];
}

function polygonBounds(polygon) {
  const [left, top] = [0, 1].map((axis) => Math.min(...polygon.map((point) => point[axis])));
  const [right, bottom] = [0, 1].map((axis) => Math.max(...polygon.map((point) => point[axis])));
  return { left, top, right, bottom };
}

function boxHitsPolygon(box, polygon, bounds) {
  if (box.right < bounds.left || box.left > bounds.right || box.bottom < bounds.top || box.top > bounds.bottom) return false;
  const rect = { x: box.left, y: box.top, width: box.right - box.left, height: box.bottom - box.top };
  return boxCorners(box).some((corner) => insidePolygon(corner, [polygon]))
    || polygon.some((point, index) => {
      const next = polygon[(index + 1) % polygon.length];
      if (Math.max(point[0], next[0]) < box.left || Math.min(point[0], next[0]) > box.right) return false;
      if (Math.max(point[1], next[1]) < box.top || Math.min(point[1], next[1]) > box.bottom) return false;
      return segmentBoxRange(point, next, rect);
    });
}

// The source's face content, stacked and centered on the source's center: the hub badge, its title and the derived total.
function sourceContent(hub, total, measureText, titleStyle) {
  const badge = badgeDimensions(SOURCE.badge).badgeSize;
  const title = wrapLines(hub.title, { style: titleStyle, maxWidth: SOURCE.text, wordCap: Infinity, measureText });
  const totalLines = total === undefined ? undefined : measureLines([total], { style: TYPE_SCALE.bodyStrong, measureText });
  const height = badge + SOURCE.gap + title.height + (totalLines ? SOURCE.gap / 2 + totalLines.height : 0);
  const top = -height / 2;
  const rows = [{ width: badge, top, height: badge }];
  let y = top + badge + SOURCE.gap;
  const titleTop = y;
  title.lines.forEach((line) => {
    rows.push({ width: measureLines([line], { style: titleStyle, measureText }).width, top: y, height: titleStyle.lineSpacing });
    y += titleStyle.lineSpacing;
  });
  const totalTop = titleTop + title.height + SOURCE.gap / 2;
  if (totalLines) rows.push({ width: totalLines.width, top: totalTop, height: totalLines.height });
  const reach = Math.max(...rows.flatMap((row) => [row.top, row.top + row.height].map((edge) => Math.hypot(row.width / 2, edge))));
  return { badge, badgeTop: top, title, titleTop, total: totalLines, totalTop, reach };
}

// One stem's centerline: from its port on the source's edge, leaving radially, through its bundle waypoint, to the point
// where its edges meet its end disc tangentially, arriving along the disc's radial direction.
function stemCenterline({ port, radial, waypoint, disc, arrival, meet }) {
  const junction = add(disc, arrival, -DISC.radius * Math.cos(meet));
  const first = length(minus(waypoint, port)), second = length(minus(junction, waypoint));
  const through = unit(add(unit(minus(waypoint, port)), unit(minus(junction, waypoint))));
  const segments = [
    [port, add(port, radial, HANDLE.leave * first), add(waypoint, through, -HANDLE.gather * first), waypoint],
    [waypoint, add(waypoint, through, HANDLE.spread * second), add(junction, arrival, -HANDLE.arrive * second), junction],
  ];
  const points = segments.flatMap((segment, index) => Array.from({ length: SAMPLE.segment + (index ? 0 : 1) }, (_, step) => cubic(segment, (step + (index ? 1 : 0)) / SAMPLE.segment)));
  const distances = points.reduce((sums, point, index) => [...sums, index ? sums.at(-1) + length(minus(point, points[index - 1])) : 0], []);
  return { points, distances, total: distances.at(-1) };
}

// The width profile: rootWidth at the source, growing by at most the start rate, then a power swell to the width at
// which both edges touch the disc's circle at meet, with the circle's own slope there.
function widthProfile(rootWidth, rootRate, total, meet) {
  const end = 2 * DISC.radius * Math.sin(meet), endRate = 2 / Math.tan(meet);
  const startRate = Math.min(rootRate, PROFILE.startRate, (PROFILE.startShare * (end - rootWidth)) / total);
  const swell = end - rootWidth - startRate * total;
  if (!(swell > 0)) throw new Error("A stem's root is as wide as its end disc");
  return { start: rootWidth, startRate, swell, power: ((endRate - startRate) * total) / swell, end, endRate };
}

function buildStem(stem, root) {
  const rootWidth = 2 * root.radius * Math.tan(stem.angle / 2), rootRate = 2 * Math.tan(stem.angle / 2);
  let meet = degrees(PROFILE.meet);
  let line = stemCenterline({ ...stem, meet });
  let profile = widthProfile(rootWidth, rootRate, line.total, meet);
  const power = Math.min(PROFILE.sharpest, Math.max(PROFILE.softest, profile.power));
  if (power !== profile.power) {
    meet = Math.atan2(2, profile.startRate + (power * profile.swell) / line.total);
    line = stemCenterline({ ...stem, meet });
    profile = widthProfile(rootWidth, rootRate, line.total, meet);
  }
  const halfWidths = line.distances.map((distance) => (profile.start + profile.startRate * distance + profile.swell * (distance / line.total) ** profile.power) / 2);
  const wedge = WEDGE.radii.map((fraction) => add(root.center, stem.radial, root.radius * fraction));
  const wedgeHalves = WEDGE.radii.map((fraction) => root.radius * fraction * Math.tan(stem.angle / 2));
  const band = offsetBand([...wedge, ...line.points], [...wedgeHalves, ...halfWidths]);
  const left = [stem.arrival[1], -stem.arrival[0]];
  const sweep = Math.PI - meet;
  const steps = Math.max(3, Math.ceil((2 * sweep) / SAMPLE.arc));
  const cap = Array.from({ length: steps - 1 }, (_, index) => {
    const angle = sweep - (2 * sweep * (index + 1)) / steps;
    return [0, 1].map((axis) => roundCoordinate(stem.disc[axis] + (stem.arrival[axis] * Math.cos(angle) + left[axis] * Math.sin(angle)) * DISC.radius));
  });
  const outline = withoutRepeats([...band.left, ...cap, ...[...band.right].reverse()]);
  return { outline, bounds: polygonBounds(outline), rootWidth };
}

function textBlock(branch, amount, share, measureText, titleStyle) {
  const title = wrapLines(branch.title, { style: titleStyle, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const value = amount === undefined ? undefined : measureLines([amount], { style: TYPE_SCALE.smallStrong, measureText });
  const shareLines = share === undefined ? undefined : measureLines([share], { style: TYPE_SCALE.small, measureText });
  const description = wrapLines(branch.description, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const valueWidth = value ? value.width + LABEL.valueGap + shareLines.width : 0;
  const valueHeight = value ? Math.max(value.height, shareLines.height) + LABEL.lineGap : 0;
  return {
    title, value, share: shareLines, description,
    valueWidth,
    width: Math.max(title.width, valueWidth, description.width),
    height: title.height + LABEL.lineGap + valueHeight + description.height,
  };
}

function layoutFan({ hub, branches, prefix, unit: valueUnit }, measureText, options, spacing, localize) {
  const { padding } = styleGeometry(options), titleStyle = styleText(options).title;
  const count = branches.length, scaled = branches[0].value !== undefined;
  const values = scaled ? branches.map((branch) => branch.value) : undefined;
  const total = scaled ? sumAmounts(values) : undefined;
  const format = scaled ? amountFormatter([...values, total], { prefix, suffix: valueUnit }, localize.language) : undefined;
  const shares = scaled ? sharesOf(values) : branches.map(() => 1 / count);
  const shareLabels = scaled ? shareTexts(values, localize.language) : undefined;

  const content = sourceContent(hub, scaled ? format(total) : undefined, measureText, titleStyle);
  const radius = Math.max(SOURCE.minRadius, content.reach + SOURCE.pad + SOURCE.ring);
  const root = { center: [0, 0], radius };
  const arc = Math.min(PORT.arc, (PORT.root * 2 * DISC.radius) / (radius * Math.max(...shares)));
  const spread = degrees(FAN.spread[count]), step = spread / (count - 1);
  const reach = spacing * Math.max(radius + DISC.radius + FAN.reach, (2 * DISC.radius + FAN.gap) / (2 * Math.sin(step / 2)));

  let swept = 0;
  const ports = shares.map((share) => {
    const angle = share * arc, middle = Math.PI + arc / 2 - (swept + angle / 2);
    const from = Math.PI + arc / 2 - swept;
    swept += angle;
    return { angle, middle, from, to: from - angle };
  });
  const rootWidths = ports.map((port) => 2 * radius * Math.tan(port.angle / 2));
  const gaps = rootWidths.slice(1).map((width, index) => (BUNDLE.overlap * (width + rootWidths[index])) / 2);
  const bundleSpan = gaps.reduce((sum, gap) => sum + gap, 0);
  const bundleY = radius * (1 + BUNDLE.drop);

  const stems = ports.map((port, index) => {
    const radial = direction(port.middle);
    const arrival = direction(Math.PI + spread / 2 - index * step);
    const waypoint = [-bundleSpan / 2 + gaps.slice(0, index).reduce((sum, gap) => sum + gap, 0), bundleY];
    const disc = add(root.center, arrival, reach);
    const geometry = buildStem({ angle: port.angle, radial, port: add(root.center, radial, radius), waypoint, disc, arrival }, root);
    return { ...geometry, port, disc: disc.map(roundCoordinate), arrival };
  });

  if (stems.some((stem, index) => stems.some((other, otherIndex) => otherIndex !== index
    && stem.outline.some((point) => length(minus(point, other.disc)) < DISC.radius + LABEL.clearance)))) return null;

  const sourcePolygon = circlePoints(root.center, radius, SOURCE.samples);
  const obstacles = [...stems.map((stem) => ({ polygon: stem.outline, bounds: stem.bounds })), { polygon: sourcePolygon, bounds: polygonBounds(sourcePolygon) }];
  const placed = [];
  const labels = branches.map((branch, index) => {
    const stem = stems[index];
    const block = textBlock(branch, scaled ? format(branch.value) : undefined, scaled ? shareLabels[index] : undefined, measureText, titleStyle);
    const [x, y] = stem.disc;
    const side = Math.abs(x) < 1 ? "below" : x < 0 ? "left" : "right";
    const boxAt = (offset) => {
      if (side === "below") {
        const top = y + DISC.radius + LABEL.gap + offset;
        return { left: x - block.width / 2, right: x + block.width / 2, top, bottom: top + block.height };
      }
      const top = y - block.height / 2;
      const edge = x + (side === "left" ? -1 : 1) * (DISC.radius + LABEL.gap + offset);
      return side === "left" ? { left: edge - block.width, right: edge, top, bottom: top + block.height } : { left: edge, right: edge + block.width, top, bottom: top + block.height };
    };
    for (let attempt = 0, offset = 0; attempt < LABEL.attempts; attempt++, offset += LABEL.gap) {
      const box = boxAt(offset);
      const padded = { left: box.left - LABEL.clearance, right: box.right + LABEL.clearance, top: box.top - LABEL.clearance, bottom: box.bottom + LABEL.clearance };
      if (!obstacles.some((obstacle) => boxHitsPolygon(padded, obstacle.polygon, obstacle.bounds)) && !anyBoxesOverlap([...placed, padded], 0)) {
        placed.push(padded);
        return { ...block, side, box };
      }
    }
    return null;
  });
  if (labels.some((label) => !label)) return null;

  const note = wrapLines(scaled ? localize(NOTE.scaled) : localize(NOTE.schematic), { style: TYPE_SCALE.small, maxWidth: NOTE.width, wordCap: Infinity, measureText });
  const lowest = Math.max(...stems.map((stem) => stem.bounds.bottom), ...labels.map((label) => label.box.bottom));
  const noteBox = { left: -note.width / 2, right: note.width / 2, top: lowest + NOTE.gap, bottom: lowest + NOTE.gap + note.height };

  const ink = [...stems.flatMap((stem) => stem.outline), ...sourcePolygon, ...[...labels.map((label) => label.box), noteBox].flatMap(boxCorners), [0, radius + SOURCE_SHADOW.drop]];
  const [left, top] = [0, 1].map((axis) => Math.min(...ink.map((point) => point[axis])));
  const [right, bottom] = [0, 1].map((axis) => Math.max(...ink.map((point) => point[axis])));
  return {
    width: evenCeil(right - left + padding * 2),
    height: evenCeil(bottom - top + padding * 2),
    origin: [roundCoordinate(padding - left), roundCoordinate(padding - top)],
    source: {
      radius, polygon: sourcePolygon,
      face: circlePoints(root.center, radius - SOURCE.ring, SOURCE.samples),
      rim: ports.map((port) => ringSector(root.center, radius - SOURCE.ring, radius, port.from, port.to)),
      shadow: sourcePolygon.map(([px, py]) => [px, roundCoordinate(py + SOURCE_SHADOW.drop)]),
      content,
    },
    stems, labels, scaled,
    paintOrder: stems.map((_, index) => index).sort((a, b) => Math.abs(b - (count - 1) / 2) - Math.abs(a - (count - 1) / 2) || a - b),
    note: { lines: note, top: roundCoordinate(noteBox.top) },
  };
}

function shifted(points, [dx, dy]) {
  return points.map(([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)]);
}

function BranchText({ label }) {
  const { colors } = useTheme();
  const anchor = label.side === "left" ? "end" : label.side === "right" ? "start" : "middle";
  const x = roundCoordinate(label.side === "left" ? label.box.right : label.side === "right" ? label.box.left : (label.box.left + label.box.right) / 2);
  const valueTop = label.box.top + label.title.height + LABEL.lineGap;
  const descriptionTop = valueTop + (label.value ? Math.max(label.value.height, label.share.height) + LABEL.lineGap : 0);
  const valueStart = anchor === "start" ? x : anchor === "end" ? x - label.valueWidth : x - label.valueWidth / 2;
  return <g>
    <TextLines textLines={label.title} x={x} y={roundCoordinate(label.box.top)} anchor={anchor} textColor={colors.strong} />
    {label.value && <>
      <TextLines textLines={label.value} x={roundCoordinate(valueStart)} y={roundCoordinate(valueTop)} textColor={colors.body} />
      <TextLines textLines={label.share} x={roundCoordinate(valueStart + label.value.width + LABEL.valueGap)} y={roundCoordinate(valueTop)} textColor={colors.muted} />
    </>}
    <TextLines textLines={label.description} x={x} y={roundCoordinate(descriptionTop)} anchor={anchor} textColor={colors.muted} />
  </g>;
}

export function layoutTaperedStemBranches(parameters, measureText, options, localize = englishLabels) {
  for (const spacing of [1, 1.1, 1.25, 1.5, 1.75, 2]) {
    const layout = layoutFan(parameters, measureText, options, spacing, localize);
    if (layout) return layout;
  }
  throw new TextFitError("The fan cannot keep its branch labels and discs apart; shorten the branch text");
}

export function TaperedStemBranchesBody({ layout, options, hubIcon, icons }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const count = layout.stems.length;
  const bases = options.colors === "palette"
    ? itemColors(count, { ...options, accent, palette: options.palette || colors.palette })
    : rampColors(accent, count, { faintest: 0.55, theme });
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const lit = theme.mode !== "dark";
  const { source } = layout;
  const badgeSize = badgeDimensions(DISC.badge).badgeSize;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
      {layout.paintOrder.map((index, order) => {
        const stem = layout.stems[index];
        const under = layout.paintOrder.slice(0, order);
        const clipId = scopedId("stem-under", [index, ...under, stem.outline.length, ...stem.outline[0], ...stem.disc]);
        return <g key={`stem-${index}`}>
          {under.length > 0 && <defs><clipPath id={clipId}>{under.map((other) => <polygon key={other} points={toPoints(layout.stems[other].outline)} />)}</clipPath></defs>}
          {under.length > 0 && lit && <g clipPath={`url(#${clipId})`}>
            <SolidShadow points={shifted(stem.outline, OVERLAP.cast)} kind="cast" />
            <SolidShadow points={shifted(stem.outline, OVERLAP.contact)} kind="contact" />
          </g>}
          <StyleShape points={stem.outline} color={bases[index]} treatment={paint} radius={SOLID_FACE_RADIUS} />
          {under.length > 0 && <g clipPath={`url(#${clipId})`}>
            <polygon points={toPoints(stem.outline)} fill="none" stroke={colors.surface} strokeWidth={OVERLAP.seam} strokeOpacity={OVERLAP.seamOpacity} strokeLinejoin="round" />
          </g>}
        </g>;
      })}
      {layout.stems.map((stem, index) => (
        <Badge key={`disc-${index}`} icon={icons[index]} size={DISC.badge} shape="square" radius="full" x={roundCoordinate(stem.disc[0] - badgeSize / 2)} y={roundCoordinate(stem.disc[1] - badgeSize / 2)} color={bases[index]} />
      ))}
      <SolidShadow points={source.shadow} kind="cast" />
      <StyleShape points={source.polygon} color={colors.line} treatment={paint} radius={0} />
      {source.rim.map((sector, index) => <StyleShape key={`rim-${index}`} points={sector} color={bases[index]} treatment={paint} radius={0} />)}
      <StyleShape points={source.face} color={colors.surface} treatment={paint} radius={0} />
      <Badge icon={hubIcon} size={SOURCE.badge} shape="square" radius="full" x={roundCoordinate(-source.content.badge / 2)} y={roundCoordinate(source.content.badgeTop)} color={accent} />
      <TextLines textLines={source.content.title} x={0} y={roundCoordinate(source.content.titleTop)} anchor="middle" textColor={colors.strong} />
      {source.content.total && <TextLines textLines={source.content.total} x={0} y={roundCoordinate(source.content.totalTop)} anchor="middle" textColor={colors.body} />}
      {layout.labels.map((label, index) => <BranchText key={`label-${index}`} label={label} />)}
      <TextLines textLines={layout.note.lines} x={0} y={layout.note.top} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}
