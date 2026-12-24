import React from "react";
import {
  englishLabels,
  CALLOUT, Callout, Surface, TextLines, TYPE_SCALE, amountFormatter, evenCeil, itemColors, measureCallout, mixHex, rampColors, roundCoordinate, scopedId, shareTexts,
  sumAmounts, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// The glass: each bulb's half-width at its plate and at the neck, its height, the radius rounding it into the plate,
// the wall between the outline and the sand, and how sharply the waist flares.
const GLASS = Object.freeze({ halfWidth: 96, neck: 8, height: 156, corner: 26, wall: 3.5, waist: 1.45 });
// The share of a bulb's inner area the whole capacity fills, so a full bulb still shows glass above its sand.
const FILL = 0.8;
// Sand at rest: the rise of a poured pile per pixel from its peak, and the funnel sinking into the upper sand.
const SAND = Object.freeze({ slope: 0.45, dipHalfWidth: 22, dipDepth: 13, step: 0.5, stream: 2, anchorOffset: 44 });
// The plates closing both ends: how far they overhang the glass, their thickness, corner radius and glass collar.
const PLATE = Object.freeze({ overhang: 20, thickness: 16, radius: 8, collar: 5 });
// Callout text widths, the run of each leader beyond the plates, and the gaps between stacked blocks.
const LABEL = Object.freeze({ maxWidth: 190, wordCap: 260, reach: 34, gap: 12, headingGap: 4, sectionGap: 16 });
const NOTE = Object.freeze({ top: 14, maxWidth: 300 });
const PADDING = 24;

// A bulb's outer half-width at distance from the neck (0) to its plate (1): a smooth waist widening to a flat end
// rounded into the plate.
function outerHalfWidth(distance) {
  const flare = GLASS.neck + (GLASS.halfWidth - GLASS.neck) * Math.sin((Math.PI / 2) * distance) ** GLASS.waist;
  const intoCorner = distance * GLASS.height - (GLASS.height - GLASS.corner);
  return intoCorner > 0 ? flare - (GLASS.corner - Math.sqrt(GLASS.corner ** 2 - intoCorner ** 2)) : flare;
}

const INNER_HEIGHT = GLASS.height - GLASS.wall;
const innerHalfWidth = (distance) => Math.max(0, outerHalfWidth(distance) - GLASS.wall);
// Inner half-widths at a height above the neck (upper bulb) and above the base (lower bulb).
const upperWidth = (height) => innerHalfWidth(height / GLASS.height);
const lowerWidth = (height) => innerHalfWidth((INNER_HEIGHT - height) / GLASS.height);
const HEIGHTS = Array.from({ length: Math.round(INNER_HEIGHT / SAND.step) + 1 }, (_, index) => index * SAND.step);

const sampledHeights = (top) => HEIGHTS.filter((height, index) => index % 3 === 0 && height < top).concat(top);
const sampledArea = (halfWidthAt, top) => {
  const heights = sampledHeights(top);
  return heights.slice(1).reduce((area, height, index) => area + (halfWidthAt(heights[index]) + halfWidthAt(height)) * (height - heights[index]), 0);
};
const BULB_AREA = sampledArea(upperWidth, INNER_HEIGHT);

// A poured pile in the lower bulb: sand out to the glass, or to the slope falling from its peak.
const pileHalfWidth = (peak) => (height) => Math.max(0, Math.min(lowerWidth(height), (peak - height) / SAND.slope));
// Sand resting on the neck of the upper bulb up to a level, less the funnel sinking toward the neck.
function funnel(level) {
  const depth = Math.min(SAND.dipDepth, level / 2);
  const halfWidth = Math.min(SAND.dipHalfWidth, upperWidth(level - depth) * 0.6);
  return { depth, halfWidth };
}
export function hourglassUpperArea(level) {
  const dip = funnel(level);
  return sampledArea(upperWidth, level) - dip.depth * dip.halfWidth;
}
export const hourglassPileArea = (peak) => sampledArea(pileHalfWidth(peak), Math.min(peak, INNER_HEIGHT));

// The value at which an increasing area function reaches a target area.
function solve(areaAt, target, high) {
  let low = 0;
  for (let round = 0; round < 48; round += 1) {
    const middle = (low + high) / 2;
    if (areaAt(middle) < target) low = middle; else high = middle;
  }
  return (low + high) / 2;
}

export const minimumSandBand = 3;
export const minimumRemainingLevel = 2;

export function hourglassSandGeometry(capacity, values) {
  const remaining = sumAmounts([capacity, ...values.map((value) => -value)]);
  const areaOf = (amount) => (amount / capacity) * FILL * BULB_AREA;
  const level = remaining > 0 ? solve(hourglassUpperArea, areaOf(remaining), INNER_HEIGHT) : 0;
  // The first supplied part is the outermost pile; each later part is what remains after the parts above it.
  const peakLimit = INNER_HEIGHT + GLASS.halfWidth * SAND.slope;
  const peaks = values.map((_, index) => solve(hourglassPileArea, areaOf(sumAmounts(values.slice(index))), peakLimit));
  const anchorOffset = Math.min(SAND.anchorOffset, peaks[peaks.length - 1] / SAND.slope / 2);
  const surfaces = [...peaks.map((peak) => Math.min(peak - anchorOffset * SAND.slope, INNER_HEIGHT)), 0];
  return { remaining, level, peaks, anchorOffset, surfaces };
}

export function layoutHourglass({ prefix, suffix, capacityLabel, capacity, valueLabel, remainingLabel, segments }, measureText, localize = englishLabels) {
  const values = segments.map((segment) => segment.value);
  const spent = sumAmounts(values);
  const { remaining, level, peaks, anchorOffset, surfaces } = hourglassSandGeometry(capacity, values);
  const format = amountFormatter([capacity, spent, remaining, ...values], { prefix, suffix }, localize.language);
  const shares = shareTexts([...values, remaining], localize.language);
  const [spentShare] = shareTexts([spent, remaining], localize.language);

  const text = (content, style) => wrapLines(content, { style, maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText });
  const callout = (title, description) => measureCallout({ title, description }, { maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText });
  const heading = (label, amount, detail) => {
    const lines = [wrapEyebrow(label, { maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText }), text(amount, TYPE_SCALE.display), ...(detail ? [text(detail, TYPE_SCALE.small)] : [])];
    return { lines, width: Math.max(...lines.map((line) => line.width)), height: lines.reduce((sum, line) => sum + line.height, 0) + LABEL.headingGap * (lines.length - 1) };
  };
  const remainingCallout = callout(remainingLabel, localize("{0} · {1} of {2}", [format(remaining), shares[segments.length], format(capacity)]));
  const strataCallouts = segments.map((segment, index) => callout(segment.label, `${format(segment.value)} · ${shares[index]}`));
  const capacityHeading = heading(capacityLabel, format(capacity));
  const spentHeading = heading(valueLabel, format(spent), localize("{0} of {1}", [spentShare, format(capacity)]));

  const plateHalf = GLASS.halfWidth + PLATE.overhang;
  const centerX = roundCoordinate(PADDING + remainingCallout.width + LABEL.reach + plateHalf);
  const glassTop = PADDING + PLATE.thickness;
  const neckY = glassTop + GLASS.height;
  const glassBottom = neckY + GLASS.height;
  const baseY = neckY + INNER_HEIGHT;

  const labelX = centerX + plateHalf + LABEL.reach;
  const anchorHeight = remaining > 0 ? level / 2 : INNER_HEIGHT * 0.35;
  const left = {
    callout: remainingCallout,
    x: centerX - plateHalf - LABEL.reach,
    anchorX: roundCoordinate(centerX - outerHalfWidth(anchorHeight / GLASS.height)),
    anchorY: roundCoordinate(neckY - anchorHeight),
  };
  left.y = roundCoordinate(left.anchorY - remainingCallout.lineY);

  const textX = labelX + CALLOUT.gap;
  const capacityBlock = { ...capacityHeading, x: textX, y: PADDING };
  const spentBlock = { ...spentHeading, x: textX, y: capacityBlock.y + capacityHeading.height + LABEL.sectionGap };
  // Each callout points into its own band of the pile, on one vertical through the right slope.
  const anchors = segments.map((_, index) => ({ x: roundCoordinate(centerX + anchorOffset), y: roundCoordinate(baseY - (surfaces[index] + surfaces[index + 1]) / 2) }));
  const stackHeight = strataCallouts.reduce((sum, block) => sum + block.height, 0) + LABEL.gap * (segments.length - 1);
  const anchorMiddle = (anchors[0].y + anchors[anchors.length - 1].y) / 2;
  let cursor = Math.max(spentBlock.y + spentHeading.height + LABEL.sectionGap, anchorMiddle - stackHeight / 2);
  const callouts = strataCallouts.map((block, index) => {
    const y = roundCoordinate(cursor);
    cursor += block.height + LABEL.gap;
    return { index, callout: block, y, anchorX: anchors[index].x, anchorY: anchors[index].y };
  });

  const note = wrapLines(localize("Sand areas are drawn to scale"), { style: TYPE_SCALE.small, maxWidth: NOTE.maxWidth, measureText });
  const noteY = glassBottom + PLATE.thickness + NOTE.top;
  const rightWidth = Math.max(capacityHeading.width, spentHeading.width, ...strataCallouts.map((block) => block.width - CALLOUT.gap));

  return {
    width: evenCeil(textX + rightWidth + PADDING),
    height: evenCeil(Math.max(noteY + note.height, cursor - LABEL.gap) + PADDING),
    centerX, glassTop, neckY, glassBottom, baseY, plateHalf,
    level, dip: funnel(level), peaks, hasRemaining: remaining > 0,
    left, labelX, callouts, capacityBlock, spentBlock,
    note: { textLines: note, x: centerX, y: noteY },
  };
}

const pathOf = (points) => `M${points.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}Z`;

// Both bulbs as one outline at a half-width profile, from the upper plate down one side and back up the other.
function glassPath(centerX, neckY, halfWidth, end) {
  const stations = Array.from({ length: 121 }, (_, index) => (end * index) / 120);
  const side = (sign) => [
    ...stations.slice().reverse().map((distance) => [centerX + sign * halfWidth(distance), neckY - distance * GLASS.height]),
    ...stations.slice(1).map((distance) => [centerX + sign * halfWidth(distance), neckY + distance * GLASS.height]),
  ];
  return pathOf([...side(1), ...side(-1).reverse()]);
}

// A shape symmetric about the center line, from its half-width at each height above a floor.
function mirroredPath(centerX, floorY, direction, halfWidthAt, top, crown = []) {
  const heights = sampledHeights(top);
  const right = heights.map((height) => [centerX + halfWidthAt(height), floorY + direction * height]);
  const leftSide = heights.map((height) => [centerX - halfWidthAt(height), floorY + direction * height]).reverse();
  return pathOf([...right, ...crown, ...leftSide]);
}

// A streak of light following the left wall of one bulb.
function sheenPath(centerX, neckY, direction) {
  const stations = Array.from({ length: 41 }, (_, index) => 0.2 + (0.62 * index) / 40);
  const edge = (inset) => stations.map((distance) => [centerX - innerHalfWidth(distance) * inset, neckY + direction * distance * GLASS.height]);
  return pathOf([...edge(0.9), ...edge(0.78).reverse()]);
}

function Plate({ x, y, width, glint, gradient }) {
  return <g>
    <rect x={x} y={y} width={width} height={PLATE.thickness} rx={PLATE.radius} fill={`url(#${gradient})`} />
    <rect x={x + PLATE.radius} y={y + 1} width={width - 2 * PLATE.radius} height={1.5} fill={glint} opacity={0.7} />
  </g>;
}

function Heading({ block, colors }) {
  let y = block.y;
  return <g>{block.lines.map((line, index) => {
    const lineY = y;
    y += line.height + LABEL.headingGap;
    return <TextLines key={index} textLines={line} x={block.x} y={lineY} textColor={index === 1 ? colors.strong : colors.muted} />;
  })}</g>;
}

export function HourglassBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const [light, dark] = theme.mode === "dark" ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const { centerX, glassTop, neckY, glassBottom, baseY, plateHalf, peaks, level, dip } = layout;

  const strataFills = options.colors === "palette"
    ? itemColors(peaks.length, { ...options, accent, palette: options.palette || colors.palette })
    : rampColors(accent, peaks.length, { faintest: 0.66, theme }).reverse();
  const remainingFill = mixHex(colors.line, colors.muted, 0.35);
  const glassFill = mixHex(colors.soft, colors.surface, 0.3);
  const plateBase = mixHex(colors.line, colors.muted, 0.45);
  const plateTop = mixHex(plateBase, light, 0.4), plateBottom = mixHex(plateBase, dark, 0.22);

  const outline = glassPath(centerX, neckY, outerHalfWidth, 1);
  const interiorClip = scopedId("hourglass-interior", [centerX, neckY]);
  const plateGradient = scopedId("hourglass-plate", [plateTop, plateBottom]);
  const roundGradient = scopedId("hourglass-round", [light, dark, centerX]);
  const plateX = centerX - plateHalf, plateWidth = 2 * plateHalf;
  const collar = { x: centerX - GLASS.halfWidth + GLASS.corner - 6, width: 2 * (GLASS.halfWidth - GLASS.corner + 6) };
  const upperSand = mirroredPath(centerX, neckY, -1, upperWidth, level, [
    [centerX + dip.halfWidth, neckY - level], [centerX, neckY - level + dip.depth], [centerX - dip.halfWidth, neckY - level],
  ]);
  const streamEnd = baseY - Math.min(peaks[0], INNER_HEIGHT);

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <defs>
      <clipPath id={interiorClip}><path d={glassPath(centerX, neckY, innerHalfWidth, INNER_HEIGHT / GLASS.height)} /></clipPath>
      <linearGradient id={plateGradient} x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} stopColor={plateTop} /><stop offset={1} stopColor={plateBottom} />
      </linearGradient>
      <linearGradient id={roundGradient} gradientUnits="userSpaceOnUse" x1={centerX - GLASS.halfWidth} y1={0} x2={centerX + GLASS.halfWidth} y2={0}>
        <stop offset={0} stopColor={light} stopOpacity={0.34} />
        <stop offset={0.35} stopColor={light} stopOpacity={0.1} />
        <stop offset={0.62} stopColor={dark} stopOpacity={0} />
        <stop offset={1} stopColor={dark} stopOpacity={0.2} />
      </linearGradient>
    </defs>

    {theme.mode === "dark" ? null : <ellipse cx={centerX} cy={glassBottom + PLATE.thickness + 2} rx={plateHalf - 6} ry={5} fill={dark} opacity={0.07} />}
    <path d={outline} fill={glassFill} />
    <g clipPath={`url(#${interiorClip})`}>
      {layout.hasRemaining ? <path d={upperSand} fill={remainingFill} stroke={light} strokeOpacity={0.5} strokeWidth={1} /> : null}
      {layout.hasRemaining ? <rect x={centerX - SAND.stream / 2} y={neckY - 2} width={SAND.stream} height={roundCoordinate(streamEnd - neckY + 2)} fill={remainingFill} /> : null}
      {peaks.map((peak, index) => <path key={index} d={mirroredPath(centerX, baseY, -1, pileHalfWidth(peak), Math.min(peak, INNER_HEIGHT))} fill={strataFills[index]} stroke={light} strokeOpacity={0.6} strokeWidth={1} strokeLinejoin="round" />)}
      <rect x={centerX - GLASS.halfWidth} y={glassTop} width={2 * GLASS.halfWidth} height={2 * GLASS.height} fill={`url(#${roundGradient})`} />
      <path d={sheenPath(centerX, neckY, -1)} fill={light} opacity={0.3} />
      <path d={sheenPath(centerX, neckY, 1)} fill={light} opacity={0.3} />
    </g>
    <path d={outline} fill="none" stroke={colors.line} strokeWidth={1.5} strokeLinejoin="round" />

    <rect x={collar.x} y={glassTop} width={collar.width} height={PLATE.collar} fill={plateBottom} />
    <rect x={collar.x} y={glassBottom - PLATE.collar} width={collar.width} height={PLATE.collar} fill={plateBottom} />
    <Plate x={plateX} y={glassTop - PLATE.thickness} width={plateWidth} glint={light} gradient={plateGradient} />
    <Plate x={plateX} y={glassBottom} width={plateWidth} glint={light} gradient={plateGradient} />

    <Callout callout={layout.left.callout} x={layout.left.x} y={layout.left.y} side="left" anchorX={layout.left.anchorX} anchorY={layout.left.anchorY} route="elbow" />
    <Heading block={layout.capacityBlock} colors={colors} />
    <Heading block={layout.spentBlock} colors={colors} />
    {layout.callouts.map((entry) => <Callout key={entry.index} callout={entry.callout} x={layout.labelX} y={entry.y} side="right" anchorX={entry.anchorX} anchorY={entry.anchorY} />)}
    <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} anchor="middle" textColor={colors.muted} />
  </g>;
}
