import React from "react";
import {
  englishLabels,
  Connector, Surface, TYPE_SCALE, TextLines, TitleBlock, amountFormatter, decimalIntegerGrid, evenCeil, itemColors, mixHex, pointOnCircle, roundCoordinate,
  scopedId, sectorPath, styleGeometry, styleText, useTheme, valuePosition, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The scale sweeps 270° clockwise from the lower left (225°, clock angles) over the top to the lower right, leaving the
// bottom quarter of the face open for the readout.
const SWEEP = Object.freeze({ start: 225, angle: 270 });
// Ten equal segments: a tenth of a decimal span is still an exact decimal, so every boundary number is exact.
const SEGMENTS = 10;
// The segment boundaries that carry a scale number on the bezel: both ends and the middle.
const NUMBERED = Object.freeze([0, 5, 10]);
// A dial: the least face radius, how much larger the focus dial is, the shaded inner wall between face and bezel, and
// the clear room kept outside the outermost scale number.
const DIAL = Object.freeze({ face: 78, focusScale: 1.24, wall: 5, margin: 5 });
// The segment wedges: their outer edge's inset from the face rim, their inner edge as a share of the face radius, and
// the constant width of the hairline gap cut between neighbours.
const WEDGE = Object.freeze({ inset: 6, inner: 0.26, gap: 1.5 });
// Tick marks on the bezel: their gap from the inner wall, the length of a boundary and a half-segment tick, their
// widths, and the gap between the ticks and the scale numbers.
const TICK = Object.freeze({ offset: 2, major: 7, minor: 4, majorWidth: 1.5, minorWidth: 1, numberGap: 3 });
// The tapered needle at unit scale: half-width at the hub and at the tip, how short of the wedges' outer edge the tip
// stops, the tail behind the hub and its half-width, and the offset of its flat cast shadow.
const NEEDLE = Object.freeze({ base: 4.5, tip: 0.9, reach: 2, tail: 16, tailWidth: 3, shadowX: 1.5, shadowY: 2.5 });
// The hub cap at unit scale: its disc, the lit cap on it as a share of the disc, and the centre pin.
const HUB = Object.freeze({ radius: 11, cap: 0.64, pin: 1.6 });
// The readout in the open bottom of the face: clear room around it, the gap between value and target rows, and the
// widest a value may wrap to.
const READOUT = Object.freeze({ pad: 7, rowGap: 2, maxWidth: 400 });
// The target notch on the bezel and its key in the readout: depth, half-width, and the key's gap before its text.
const TARGET = Object.freeze({ depth: 9, halfWidth: 5, keyDepth: 7, keyHalfWidth: 4.5, keyGap: 5 });
// Label columns under the dials: their least wrap width, and the room a long word may widen them to.
const COLUMN = Object.freeze({ minWidth: 168, wordCap: 2 });
// The flat contact shadow under each dial: how far below the bezel it falls.
const CONTACT = Object.freeze({ drop: 3 });
// How strongly lit and shaded parts move toward the theme's light and shade roles.
const SHADE = Object.freeze({ bezelTop: 0.6, bezelBottom: 0.1, bezelStroke: 0.22, wallTop: 0.28, wallBottom: 0.5, faceRim: 0.45, wedgeInner: 0.16, needleLit: 0.32, hubCap: 0.5 });

const angleAt = (fraction) => SWEEP.start + SWEEP.angle * fraction;
const radial = (angle) => [Math.sin((angle * Math.PI) / 180), -Math.cos((angle * Math.PI) / 180)];
const toPoints = (points) => points.map(([x, y]) => `${roundCoordinate(x)},${roundCoordinate(y)}`).join(" ");

// The exact decimal at segment boundary index between start and end.
function boundaryValue(start, end, index) {
  const { exponent, values: [low, high] } = decimalIntegerGrid([start, end]);
  return Number(`${low * BigInt(SEGMENTS) + BigInt(index) * (high - low)}e${exponent - 1}`);
}

function measureReadout(metric, targetLabel, measureText, localize) {
  const format = amountFormatter([metric.start, metric.end, metric.value, ...(metric.target === undefined ? [] : [metric.target])], metric, localize.language);
  const value = wrapLines(format(metric.value), { style: TYPE_SCALE.display, maxWidth: READOUT.maxWidth, wordCap: Infinity, measureText });
  const target = metric.target === undefined
    ? undefined
    : wrapLines(`${targetLabel}: ${format(metric.target)}`, { style: TYPE_SCALE.small, maxWidth: READOUT.maxWidth, wordCap: Infinity, measureText });
  const targetWidth = target ? TARGET.keyHalfWidth * 2 + TARGET.keyGap + target.width : 0;
  return { value, target, targetWidth, width: Math.max(value.width, targetWidth), height: value.height + (target ? READOUT.rowGap + target.height : 0) };
}

// Where the readout's top sits below the hub, clear of the hub, the needle's tail and both 45° rays that bound the open
// bottom of the scale, and the face radius that holds it.
function readoutFit(readout, scale) {
  const top = Math.max(Math.max(HUB.radius, NEEDLE.tail) * scale + READOUT.pad, readout.width / 2 + READOUT.pad * Math.SQRT2);
  return { top, face: Math.hypot(readout.width / 2, top + readout.height) + READOUT.pad };
}

function measureNumbers(metric, measureText, localize) {
  const values = NUMBERED.map((index) => boundaryValue(metric.start, metric.end, index));
  const format = amountFormatter(values, undefined, localize.language);
  return NUMBERED.map((index, order) => ({ index, lines: wrapLines(format(values[order]), { style: TYPE_SCALE.small, maxWidth: READOUT.maxWidth, wordCap: Infinity, measureText }) }));
}

// The distance from the dial's centre to the nearest point of a box of halfWidth and halfHeight centred at x, y.
const boxNearest = (x, y, halfWidth, halfHeight) => Math.hypot(Math.max(0, Math.abs(x) - halfWidth), Math.max(0, Math.abs(y) - halfHeight));

// Each scale number upright at its boundary, moved out along it until its nearest point clears the ticks by the number
// gap, and the bezel radius that holds them all.
function placeNumbers(face, numbers) {
  const tickOuter = face + DIAL.wall + TICK.offset + TICK.major, clear = tickOuter + TICK.numberGap;
  let reach = tickOuter;
  const placed = numbers.map(({ index, lines }) => {
    const [ux, uy] = radial(angleAt(index / SEGMENTS));
    let [low, high] = [clear, clear + Math.hypot(lines.width, lines.height)];
    while (high - low > 0.25) {
      const middle = (low + high) / 2;
      if (boxNearest(ux * middle, uy * middle, lines.width / 2, lines.height / 2) >= clear) high = middle;
      else low = middle;
    }
    const [x, y] = [ux * high, uy * high];
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) reach = Math.max(reach, Math.hypot(x + (sx * lines.width) / 2, y + (sy * lines.height) / 2));
    return { lines, dx: x, dy: y - lines.height / 2 };
  });
  return { numbers: placed, radius: reach + DIAL.margin };
}

export function layoutDialBank({ metrics, focus, targetLabel }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), text = styleText(options);
  const focusIndex = focus === undefined ? -1 : metrics.findIndex((metric) => metric.label === focus);
  const scales = metrics.map((_, index) => (index === focusIndex ? DIAL.focusScale : 1));
  const readouts = metrics.map((metric) => measureReadout(metric, targetLabel, measureText, localize));
  const peers = metrics.map((_, index) => index).filter((index) => index !== focusIndex);
  const faceFor = (index) => Math.max(DIAL.face * scales[index], readoutFit(readouts[index], scales[index]).face);
  const peerFace = Math.max(...peers.map(faceFor));
  const faces = metrics.map((_, index) => (index === focusIndex ? Math.max(peerFace * DIAL.focusScale, faceFor(index)) : peerFace));
  const bezels = metrics.map((metric, index) => placeNumbers(faces[index], measureNumbers(metric, measureText, localize)));
  const peerRadius = Math.max(...peers.map((index) => bezels[index].radius));
  const radii = metrics.map((_, index) => (index === focusIndex ? bezels[index].radius : peerRadius));

  const wrapWidth = Math.max(COLUMN.minWidth * geometry.textScale, 2 * peerRadius);
  const blocks = metrics.map((metric) => wrapTitleBlock({ title: metric.label, description: metric.description }, {
    maxWidth: wrapWidth, wordCap: wrapWidth * COLUMN.wordCap, measureText, style: text,
  }));
  const columns = metrics.map((_, index) => Math.max(2 * radii[index], wrapWidth, blocks[index].width));
  const columnGap = geometry.gap * 2;
  const dialBottom = geometry.padding + 2 * Math.max(...radii);
  const textTop = dialBottom + CONTACT.drop + geometry.gap;

  let left = geometry.padding;
  const dials = metrics.map((metric, index) => {
    const cx = roundCoordinate(left + columns[index] / 2);
    left += columns[index] + columnGap;
    const cy = roundCoordinate(dialBottom - radii[index]);
    const face = faces[index], scale = scales[index];
    return {
      index, cx, cy, scale, face, radius: radii[index],
      wedge: { inner: roundCoordinate(face * WEDGE.inner), outer: roundCoordinate(face - WEDGE.inset) },
      fraction: valuePosition(metric.value, metric.start, metric.end),
      targetFraction: metric.target === undefined ? undefined : valuePosition(metric.target, metric.start, metric.end),
      readout: { ...readouts[index], top: roundCoordinate(cy + readoutFit(readouts[index], scale).top) },
      numbers: bezels[index].numbers.map((number) => ({ lines: number.lines, x: roundCoordinate(cx + number.dx), y: roundCoordinate(cy + number.dy) })),
      block: blocks[index], textY: roundCoordinate(textTop),
    };
  });
  return {
    dials,
    width: evenCeil(left - columnGap + geometry.padding),
    height: evenCeil(textTop + Math.max(...blocks.map((block) => block.height)) + geometry.padding),
  };
}

// One segment between boundary angles a0 and a1 as a ring wedge whose radial sides run parallel to the boundary, half the
// gap off it, so every hairline gap keeps one width from hub to rim.
function wedgePath(cx, cy, inner, outer, a0, a1) {
  const offset = (radius) => (Math.asin(WEDGE.gap / 2 / radius) * 180) / Math.PI;
  const at = (radius, angle) => pointOnCircle({ cx, cy, radius, angle }).join(" ");
  return `M${at(outer, a0 + offset(outer))}A${outer} ${outer} 0 0 1 ${at(outer, a1 - offset(outer))}`
    + `L${at(inner, a1 - offset(inner))}A${inner} ${inner} 0 0 0 ${at(inner, a0 + offset(inner))}Z`;
}

// A triangle whose tip sits at tipRadius on angle and whose base lies depth further out: the target notch on the bezel.
function notchPoints(cx, cy, angle, tipRadius, depth, halfWidth) {
  const [ux, uy] = radial(angle), [nx, ny] = [-uy, ux], base = tipRadius + depth;
  return [[cx + ux * tipRadius, cy + uy * tipRadius], [cx + ux * base + nx * halfWidth, cy + uy * base + ny * halfWidth], [cx + ux * base - nx * halfWidth, cy + uy * base - ny * halfWidth]];
}

function VerticalGradient({ id, top, bottom }) {
  return <linearGradient id={id} x1={0} y1={0} x2={0} y2={1}>
    <stop offset={0} stopColor={top} />
    <stop offset={1} stopColor={bottom} />
  </linearGradient>;
}

function Needle({ dial, lit, light, shade }) {
  const { colors } = useTheme();
  const { cx, cy, scale } = dial;
  const angle = angleAt(dial.fraction);
  const [ux, uy] = radial(angle), [nx, ny] = [-uy, ux];
  const at = (along, across) => [cx + ux * along + nx * across, cy + uy * along + ny * across];
  const length = dial.wedge.outer - NEEDLE.reach;
  const tail = -NEEDLE.tail * scale;
  // The needle is a ridge: the half facing up toward the light is lit, the other keeps the strong ink.
  const side = ny < 0 ? 1 : -1;
  const litHalf = [at(length, side * NEEDLE.tip), at(0, side * NEEDLE.base * scale), at(tail, side * NEEDLE.tailWidth * scale), at(tail, 0), at(length, 0)];
  const darkHalf = [at(length, -side * NEEDLE.tip), at(0, -side * NEEDLE.base * scale), at(tail, -side * NEEDLE.tailWidth * scale), at(tail, 0), at(length, 0)];
  const outline = [at(length, NEEDLE.tip), at(0, NEEDLE.base * scale), at(tail, NEEDLE.tailWidth * scale), at(tail, -NEEDLE.tailWidth * scale), at(0, -NEEDLE.base * scale), at(length, -NEEDLE.tip)];
  const shadowOffset = [NEEDLE.shadowX * scale, NEEDLE.shadowY * scale];
  return <g>
    {lit && <polygon points={toPoints(outline.map(([x, y]) => [x + shadowOffset[0], y + shadowOffset[1]]))} fill={shade} fillOpacity={0.14} />}
    <polygon points={toPoints(darkHalf)} fill={colors.strong} />
    <polygon points={toPoints(litHalf)} fill={lit ? mixHex(colors.strong, light, SHADE.needleLit) : colors.strong} />
  </g>;
}

function Hub({ dial, lit, light, shade }) {
  const { colors } = useTheme();
  const { cx, cy, scale } = dial;
  const radius = roundCoordinate(HUB.radius * scale), cap = roundCoordinate(HUB.radius * HUB.cap * scale);
  const id = scopedId("dial-hub", [colors.strong, light, cap]);
  return <g>
    <defs><VerticalGradient id={id} top={mixHex(colors.strong, light, SHADE.hubCap)} bottom={colors.strong} /></defs>
    {lit && <circle cx={cx + NEEDLE.shadowX * scale} cy={cy + NEEDLE.shadowY * scale} r={radius} fill={shade} fillOpacity={0.14} />}
    <circle cx={cx} cy={cy} r={radius} fill={colors.strong} />
    <circle cx={cx} cy={cy} r={cap} fill={lit ? `url(#${id})` : colors.strong} stroke={light} strokeOpacity={lit ? 0.35 : 0} strokeWidth={1} />
    <circle cx={cx} cy={cy} r={roundCoordinate(HUB.pin * scale)} fill={light} />
  </g>;
}

function Dial({ dial, color }) {
  const theme = useTheme(), { colors } = theme;
  const lit = theme.mode !== "dark";
  const [light, shade] = lit ? [colors.surface, colors.strong] : [colors.strong, colors.surface];
  const { cx, cy, face, radius, wedge } = dial;
  const wallOuter = face + DIAL.wall;
  const valueAngle = angleAt(dial.fraction);
  const ids = {
    bezel: scopedId("dial-bezel", [colors.edge, light, shade]),
    wall: scopedId("dial-wall", [colors.edge, light, shade]),
    face: scopedId("dial-face", [cx, cy, face, colors.surface, colors.edge]),
    filled: scopedId("dial-filled", [cx, cy, wedge.inner, wedge.outer, color]),
    open: scopedId("dial-open", [cx, cy, wedge.inner, wedge.outer, colors.edge]),
    value: scopedId("dial-value", [cx, cy, radius, roundCoordinate(valueAngle)]),
  };
  const boundaries = Array.from({ length: SEGMENTS + 1 }, (_, index) => angleAt(index / SEGMENTS));
  const segments = boundaries.slice(0, -1).map((angle, index) => wedgePath(cx, cy, wedge.inner, wedge.outer, angle, boundaries[index + 1]));
  const tick = (angle, length, width, tickColor, key) => {
    const [x1, y1] = pointOnCircle({ cx, cy, radius: wallOuter + TICK.offset, angle });
    const [x2, y2] = pointOnCircle({ cx, cy, radius: wallOuter + TICK.offset + length, angle });
    return <Connector key={key} x1={x1} y1={y1} x2={x2} y2={y2} color={tickColor} lineWidth={width} />;
  };
  const radialGradient = (id, inner, outer) => <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r={wedge.outer}>
    <stop offset={roundCoordinate(wedge.inner / wedge.outer)} stopColor={inner} />
    <stop offset={1} stopColor={outer} />
  </radialGradient>;
  const readout = dial.readout;
  const targetRowLeft = cx - readout.targetWidth / 2;
  const targetRowTop = readout.top + readout.value.height + READOUT.rowGap;
  return <g>
    <defs>
      <VerticalGradient id={ids.bezel} top={mixHex(colors.edge, light, SHADE.bezelTop)} bottom={mixHex(colors.edge, shade, SHADE.bezelBottom)} />
      <VerticalGradient id={ids.wall} top={mixHex(colors.edge, shade, SHADE.wallTop)} bottom={mixHex(colors.edge, light, SHADE.wallBottom)} />
      <radialGradient id={ids.face} gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r={face}>
        <stop offset={0.55} stopColor={colors.surface} />
        <stop offset={1} stopColor={mixHex(colors.surface, colors.edge, SHADE.faceRim)} />
      </radialGradient>
      {radialGradient(ids.filled, mixHex(color, shade, SHADE.wedgeInner), color)}
      {radialGradient(ids.open, mixHex(colors.edge, shade, SHADE.wedgeInner / 2), colors.edge)}
      {dial.fraction > 0 && <clipPath id={ids.value}><path d={sectorPath({ cx, cy, inner: 0, outer: radius, start: SWEEP.start, end: valueAngle })} /></clipPath>}
    </defs>
    <circle cx={cx} cy={cy + CONTACT.drop} r={radius} fill={shade} fillOpacity={lit ? 0.08 : 0.3} />
    <circle cx={cx} cy={cy} r={radius - 0.5} fill={lit ? `url(#${ids.bezel})` : colors.edge} stroke={mixHex(colors.edge, shade, SHADE.bezelStroke)} strokeWidth={1} />
    {lit && <path d={`M${pointOnCircle({ cx, cy, radius: radius - 1.5, angle: 300 }).join(" ")}A${radius - 1.5} ${radius - 1.5} 0 0 1 ${pointOnCircle({ cx, cy, radius: radius - 1.5, angle: 60 }).join(" ")}`}
      fill="none" stroke={light} strokeOpacity={0.9} strokeWidth={1.5} strokeLinecap="round" />}
    <circle cx={cx} cy={cy} r={wallOuter} fill={lit ? `url(#${ids.wall})` : mixHex(colors.edge, shade, SHADE.wallTop)} />
    <circle cx={cx} cy={cy} r={face} fill={lit ? `url(#${ids.face})` : colors.surface} />
    {boundaries.map((angle, index) => tick(angle, TICK.major, TICK.majorWidth, colors.body, `major-${index}`))}
    {boundaries.slice(0, -1).map((angle, index) => tick((angle + boundaries[index + 1]) / 2, TICK.minor, TICK.minorWidth, colors.muted, `minor-${index}`))}
    {dial.numbers.map((number, index) => <TextLines key={index} textLines={number.lines} x={number.x} y={number.y} anchor="middle" textColor={colors.body} />)}
    {dial.targetFraction !== undefined && <polygon points={toPoints(notchPoints(cx, cy, angleAt(dial.targetFraction), wallOuter + 0.5, TARGET.depth, TARGET.halfWidth))}
      fill={colors.strong} stroke={light} strokeWidth={1} strokeLinejoin="round" />}
    {segments.map((path, index) => <path key={index} d={path} fill={lit ? `url(#${ids.open})` : colors.edge} />)}
    {dial.fraction > 0 && <g clipPath={`url(#${ids.value})`}>
      {segments.map((path, index) => <path key={index} d={path} fill={lit ? `url(#${ids.filled})` : color} />)}
    </g>}
    <TextLines textLines={readout.value} x={cx} y={readout.top} anchor="middle" textColor={colors.strong} />
    {readout.target && <g>
      <polygon points={toPoints(notchPoints(targetRowLeft + TARGET.keyHalfWidth, targetRowTop + readout.target.height / 2 + TARGET.keyDepth / 2, 0, 0, TARGET.keyDepth, TARGET.keyHalfWidth))} fill={colors.strong} />
      <TextLines textLines={readout.target} x={targetRowLeft + TARGET.keyHalfWidth * 2 + TARGET.keyGap} y={targetRowTop} textColor={colors.body} />
    </g>}
    <Needle dial={dial} lit={lit} light={light} shade={shade} />
    <Hub dial={dial} lit={lit} light={light} shade={shade} />
    <TitleBlock titleBlock={dial.block} x={cx} y={dial.textY} anchor="middle" />
  </g>;
}

export function DialBankBody({ layout, options }) {
  const { colors } = useTheme();
  const accents = itemColors(layout.dials.length, { ...options, accent: options.accent ?? colors.accent, palette: options.palette || colors.palette });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" />
    {layout.dials.map((dial) => <Dial key={dial.index} dial={dial} color={accents[dial.index]} />)}
  </g>;
}
