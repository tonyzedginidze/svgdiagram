import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Callout, Pill, SolidShadow, StyleShape, Surface, TYPE_SCALE, TextLines, accentShade, accentTint, amountFormatter, evenCeil,
  interiorLabelPoint, intersectParts, measureCallout, measurePill, mixHex, roundCoordinate, scopedId, seriesColors, spreadLabels, styleGeometry, styleText, unionParts,
  useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// The shield faces the page, halfWidth either side of its axis and height tall. Its top edge dips dip px at the axis and
// rises to pointed shoulders; its flanks fall from the shoulders, swelling out to belly of the height before curving in
// to the point (toe sets how far in the curve turns at toeAt of the height). A rim rim px wide runs round the field, its
// inner bevel the last bevel of it; the field's point sits tipInset rims above the shield's, since the outline narrows
// there. The shield is a solid thickness px deep, seen a little from above, and casts its shadow castX, castY away from
// the light.
const SHIELD = Object.freeze({ halfWidth: 168, height: 412, dip: 22, rim: 15, bevel: 0.55, tipInset: 1.7, thickness: 14, castX: 10, castY: 12 });
const FLANK = Object.freeze({ belly: 0.5, toe: 0.5, toeAt: 0.84, shoulderPull: 0.55 });
// Samples along the top edge and each flank.
const SAMPLES = Object.freeze({ top: 14, flank: 40, corner: 5 });
// The field is a recessed tray: the plates stand gutter px in from its edge and are split by a cross channel gap px wide,
// its arm at `at` of the plates' height so the tapering lower plates keep room.
const CROSS = Object.freeze({ gap: 12, at: 0.42, gutter: 5 });
// Each plate is a slab rise px thick with corners rounded by radius where they turn more than minTurn radians; its lit top
// edge is lit px, its contact shadow falls contact px past its foot, and its fill level carries a lit line levelLine px.
const PLATE = Object.freeze({ radius: 8, minTurn: 0.35, rise: 5, lit: 1, contact: 3, levelLine: 1.5 });
// On each plate: an icon badge over the value pill, gap apart, kept margin px inside the plate's outline.
const MARK = Object.freeze({ badge: "md", pill: "md", gap: 6, margin: 6 });
// Callouts stand gap px beside the shield, wrapped to maxWidth with room to widen for a long word, spread apart; the
// leader ends inset px inside the plate's outer edge at a marker of size marker.
const LABEL = Object.freeze({ gap: 40, maxWidth: 196, spread: 18, inset: 18, marker: "sm" });
// The key under the shield: a swatch px plate glyph filled from its base to fill, then the value label, top px below the
// shadow.
const KEY = Object.freeze({ top: 20, swatch: 14, radius: 3, fill: 0.55, gap: 8, maxWidth: 320 });
// Bisection steps when solving a plate's fill level for its exact share of the plate's area.
const LEVEL_STEPS = 60;

const quadratic = (a, b, c, t) => a.map((part, index) => (1 - t) ** 2 * part + 2 * (1 - t) * t * b[index] + t ** 2 * c[index]);
const cubic = (a, b, c, d, t) => a.map((part, index) => (1 - t) ** 3 * part + 3 * (1 - t) ** 2 * t * b[index] + 3 * (1 - t) * t ** 2 * c[index] + t ** 3 * d[index]);
const steps = (count, from = 1) => Array.from({ length: count - from + 1 }, (_, index) => (index + from) / count);
const roundPoint = (point) => point.map(roundCoordinate);
const shifted = (points, dx, dy) => points.map(([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)]);
const ringPath = (ring) => `M${ring.map((point) => point.join(" ")).join("L")}Z`;
const partsPath = (parts) => parts.map((rings) => rings.map(ringPath).join("")).join("");
const ringArea = (ring) => Math.abs(ring.reduce((sum, [x, y], index) => {
  const [nextX, nextY] = ring[(index + 1) % ring.length];
  return sum + x * nextY - nextX * y;
}, 0)) / 2;
const partsArea = (parts) => parts.reduce((sum, [outer, ...holes]) => sum + ringArea(outer) - holes.reduce((total, hole) => total + ringArea(hole), 0), 0);
const boundsOf = (points) => {
  const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
};
const rectRing = (left, top, right, bottom) => [[left, top], [right, top], [right, bottom], [left, bottom]];

// The right half of the shield from the top of its axis to its point: the dipping top edge out to the shoulder, then the
// flank down to the point.
function shieldHalf({ cx, top, halfWidth, height }) {
  const axisTop = [cx, top + SHIELD.dip], shoulder = [cx + halfWidth, top], tip = [cx, top + height];
  const edge = steps(SAMPLES.top, 0).map((t) => quadratic(axisTop, [cx + halfWidth * FLANK.shoulderPull, top + SHIELD.dip], shoulder, t));
  const flank = steps(SAMPLES.flank).map((t) => cubic(shoulder, [cx + halfWidth, top + height * FLANK.belly], [cx + halfWidth * FLANK.toe, top + height * FLANK.toeAt], tip, t));
  return [...edge, ...flank];
}

// The shield's outline moved inset px inward all round, clockwise from the top of the axis.
function shieldOutline(shape, inset) {
  const half = shieldHalf({ cx: shape.cx, top: shape.top + inset, halfWidth: shape.halfWidth - inset, height: shape.height - inset * (1 + SHIELD.tipInset) });
  const mirrored = half.slice(1, -1).reverse().map(([x, y]) => [2 * shape.cx - x, y]);
  return [...half, ...mirrored].map(roundPoint);
}

// A ring with adjacent duplicate points dropped, as clipping and rounding can leave them.
function cleanRing(ring) {
  return ring.map(roundPoint).filter((point, index, all) => {
    const previous = all[(index + all.length - 1) % all.length];
    return point[0] !== previous[0] || point[1] !== previous[1];
  });
}

// The ring with every corner that turns more than minTurn replaced by sampled quadratic rounding of up to radius, never
// more than half of either side, so drawing, area and clipping all use the one outline that is painted.
function roundedRing(ring, radius) {
  return cleanRing(ring.flatMap((point, index) => {
    const previous = ring[(index + ring.length - 1) % ring.length], next = ring[(index + 1) % ring.length];
    const into = [point[0] - previous[0], point[1] - previous[1]], out = [next[0] - point[0], next[1] - point[1]];
    const inLength = Math.hypot(...into), outLength = Math.hypot(...out);
    const turn = Math.acos(Math.max(-1, Math.min(1, (into[0] * out[0] + into[1] * out[1]) / (inLength * outLength))));
    if (turn < PLATE.minTurn) return [point];
    const distance = Math.min(radius, inLength / 2, outLength / 2);
    const enter = [point[0] - (into[0] * distance) / inLength, point[1] - (into[1] * distance) / inLength];
    const leave = [point[0] + (out[0] * distance) / outLength, point[1] + (out[1] * distance) / outLength];
    return steps(SAMPLES.corner, 0).map((t) => quadratic(enter, point, leave, t));
  }));
}

// What a flat outline sweeps when pushed depth px down the page: its silhouette as a solid of that thickness.
function extrudedSilhouette(ring, depth) {
  const sweeps = ring.flatMap((point, index) => {
    const next = ring[(index + 1) % ring.length];
    return next[0] === point[0] ? [] : [[point, next, [next[0], next[1] + depth], [point[0], point[1] + depth]]];
  });
  const parts = unionParts([ring, shifted(ring, 0, depth), ...sweeps]);
  return cleanRing(parts.map(([outer]) => outer).reduce((largest, outer) => (ringArea(outer) > ringArea(largest) ? outer : largest)));
}

// Where a level line at y meets the ring's outline: its leftmost crossing for side -1, its rightmost for side 1.
function edgeX(ring, y, side) {
  const crossings = ring.flatMap(([x1, y1], index) => {
    const [x2, y2] = ring[(index + 1) % ring.length];
    if ((y1 - y) * (y2 - y) > 0 || y1 === y2) return [];
    return [x1 + ((x2 - x1) * (y - y1)) / (y2 - y1)];
  });
  return side < 0 ? Math.min(...crossings) : Math.max(...crossings);
}

// The part of the ring below a level line at y.
function partBelow(ring, y) {
  const { minX, maxX, maxY } = boundsOf(ring);
  return intersectParts(ring, rectRing(minX - 1, y, maxX + 1, maxY + 1));
}

// The level at which the part of the plate below it is exactly share (0 to 1) of the plate's area, solved against the
// plate's painted outline; null when nothing is filled and the plate's top when all of it is.
function fillLevel(ring, share) {
  if (share === 0) return null;
  const { minY, maxY } = boundsOf(ring);
  if (share === 1) return { y: minY, parts: [[ring]] };
  const target = ringArea(ring) * share;
  let high = minY, low = maxY;
  for (let step = 0; step < LEVEL_STEPS; step++) {
    const middle = (high + low) / 2;
    if (partsArea(partBelow(ring, middle)) > target) high = middle;
    else low = middle;
  }
  const y = roundCoordinate((high + low) / 2);
  return { y, parts: partBelow(ring, y).map((rings) => rings.map(cleanRing)) };
}

function shieldTray(shape) {
  const tray = shieldOutline(shape, SHIELD.rim + CROSS.gutter);
  const box = boundsOf(tray), crossY = roundCoordinate(box.minY + (box.maxY - box.minY) * CROSS.at), gap = CROSS.gap / 2;
  const quarters = [
    rectRing(box.minX - 2, box.minY - 2, shape.cx - gap, crossY - gap), rectRing(shape.cx + gap, box.minY - 2, box.maxX + 2, crossY - gap),
    rectRing(box.minX - 2, crossY + gap, shape.cx - gap, box.maxY + 2), rectRing(shape.cx + gap, crossY + gap, box.maxX + 2, box.maxY + 2),
  ];
  return quarters.map((quarter) => {
    const ring = roundedRing(cleanRing(intersectParts(tray, quarter)[0][0]), PLATE.radius);
    return { ring, pole: interiorLabelPoint([[ring]]) };
  });
}

function fitShield(left, top, keyWidth, reaches) {
  let scale = Math.max(1, keyWidth / (2 * SHIELD.halfWidth));
  while (true) {
    const halfWidth = Math.ceil(SHIELD.halfWidth * scale);
    const shape = { cx: roundCoordinate(left + halfWidth), top, halfWidth, height: Math.ceil(SHIELD.height * scale) };
    const tray = shieldTray(shape);
    const growth = Math.max(...tray.map(({ pole }, index) => reaches[index] / pole.clearance));
    if (growth <= 1) return { shape, tray };
    scale *= growth + 1 / SHIELD.halfWidth;
  }
}

export function layoutQuarteredShield({ valueLabel, pillars }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const sideOf = (index) => (index % 2 === 0 ? -1 : 1);
  const callouts = pillars.map((pillar) => {
    const fit = { maxWidth: LABEL.maxWidth, wordCap: Infinity, measureText };
    const wordCap = Math.max(wordFitWidth(pillar.title, style.title, fit), wordFitWidth(pillar.description, TYPE_SCALE.small, fit));
    return measureCallout(pillar, { ...fit, wordCap, measureText, style: { title: style.title } });
  });
  const sideWidth = (side) => Math.max(...callouts.filter((_, index) => sideOf(index) === side).map((callout) => callout.width));
  const keyText = wrapLines(valueLabel, { style: TYPE_SCALE.small, maxWidth: KEY.maxWidth, wordCap: Infinity, measureText });
  const keyWidth = KEY.swatch + KEY.gap + keyText.width;
  const format = amountFormatter(pillars.map((pillar) => pillar.value), { suffix: "%" }, localize.language);
  const badgeSize = BADGE_SIZES[MARK.badge].badgeSize;
  const marks = pillars.map(({ value }) => {
    const pill = measurePill(format(value), { size: MARK.pill, measureText });
    const height = badgeSize + MARK.gap + pill.height;
    const reach = Math.hypot(Math.max(badgeSize, pill.width) / 2, height / 2) + MARK.margin;
    return { pill, height, reach };
  });
  const { shape, tray } = fitShield(padding + sideWidth(-1) + LABEL.gap, padding, keyWidth, marks.map(({ reach }) => reach));
  const { cx, halfWidth: half } = shape;
  const outer = shieldOutline(shape, 0);
  const silhouette = extrudedSilhouette(outer, SHIELD.thickness);
  const cast = shifted(silhouette, SHIELD.castX, SHIELD.castY);

  const plates = pillars.map((pillar, index) => {
    const { ring, pole } = tray[index];
    const { pill, height: markHeight } = marks[index];
    const level = fillLevel(ring, pillar.value / 100);
    const badgeY = roundCoordinate(pole.y - markHeight / 2), pillY = roundCoordinate(badgeY + badgeSize + MARK.gap);
    const side = sideOf(index), anchorY = roundCoordinate(badgeY + badgeSize / 2);
    const anchorX = roundCoordinate(edgeX(ring, anchorY, side) - side * LABEL.inset);
    const isFilledAt = (y) => level !== null && y >= level.y;
    return {
      ring, path: ringPath(ring), wallPath: ringPath(extrudedSilhouette(ring, PLATE.rise)), contact: shifted(ring, 0, PLATE.rise + PLATE.contact),
      fillPath: level && partsPath(level.parts), filledFoot: level !== null,
      levelLine: level && pillar.value < 100 && { y: level.y, x1: roundCoordinate(edgeX(ring, level.y, -1)), x2: roundCoordinate(edgeX(ring, level.y, 1)) },
      badge: { icon: pillar.icon, x: roundCoordinate(pole.x - badgeSize / 2), y: badgeY },
      pill: { pill, x: roundCoordinate(pole.x - pill.width / 2), y: pillY, onFill: isFilledAt(pillY + pill.height / 2) },
      anchor: { x: anchorX, y: anchorY, onFill: isFilledAt(anchorY) }, side,
    };
  });

  const labels = [-1, 1].flatMap((side) => {
    const members = plates.map((plate, index) => ({ plate, index })).filter(({ plate }) => plate.side === side);
    const wanted = members.map(({ plate, index }) => plate.anchor.y - callouts[index].lineY);
    const tops = spreadLabels(members.map(({ index }, order) => ({ center: wanted[order] + callouts[index].height / 2, height: callouts[index].height })), { top: padding, gap: LABEL.spread });
    return members.map(({ index }, order) => ({
      index, callout: callouts[index], side: side < 0 ? "left" : "right", x: roundCoordinate(cx + side * (half + LABEL.gap)), y: roundCoordinate(tops[order]),
      route: Math.abs(tops[order] - wanted[order]) < 0.5 ? "straight" : "elbow", bottom: tops[order] + callouts[index].height,
    }));
  }).sort((first, second) => first.index - second.index);

  const keyTop = boundsOf(cast).maxY + KEY.top, keyHeight = Math.max(KEY.swatch, keyText.height);
  const keyX = roundCoordinate(cx - keyWidth / 2);
  return {
    width: evenCeil(cx + half + LABEL.gap + sideWidth(1) + padding),
    height: evenCeil(Math.max(keyTop + keyHeight, ...labels.map((label) => label.bottom)) + padding),
    cx, plates, labels,
    outerPath: ringPath(outer), wallPath: ringPath(silhouette), cast,
    sheenPath: ringPath(shieldOutline(shape, 1.5)), slopePath: ringPath(shieldOutline(shape, SHIELD.rim * SHIELD.bevel)), fieldPath: ringPath(shieldOutline(shape, SHIELD.rim)),
    key: {
      text: keyText, textX: roundCoordinate(keyX + KEY.swatch + KEY.gap), textY: roundCoordinate(keyTop + (keyHeight - keyText.height) / 2),
      swatch: { x: keyX, y: roundCoordinate(keyTop + (keyHeight - KEY.swatch) / 2) },
    },
  };
}

function Gradient({ id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1 }) {
  return <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
    {stops.map(([offset, color, opacity = 1]) => <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />)}
  </linearGradient>;
}

// The key's glyph: a small plate filled from its base, as every plate is filled to its value.
function KeyGlyph({ x, y, empty, filled }) {
  const size = KEY.swatch, radius = KEY.radius, level = roundCoordinate(y + size * (1 - KEY.fill)), bottom = y + size, right = x + size;
  return <g>
    <rect x={x} y={y} width={size} height={size} rx={radius} fill={empty} />
    <path d={`M${x} ${level}H${right}V${bottom - radius}Q${right} ${bottom} ${right - radius} ${bottom}H${x + radius}Q${x} ${bottom} ${x} ${bottom - radius}Z`} fill={filled} />
  </g>;
}

export function QuarteredShieldBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const [light, shade] = dark ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const tones = seriesColors(layout.plates.length, { palette: options.palette || colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const steel = mixHex(colors.edge, colors.muted, 0.45);
  const rimStops = [[0, mixHex(steel, light, 0.78)], [0.5, mixHex(steel, light, 0.5)], [1, mixHex(steel, light, 0.12)]];
  const slopeStops = [[0, mixHex(steel, shade, 0.22)], [0.6, steel], [1, mixHex(steel, light, 0.62)]];
  const wallStops = [[0, mixHex(steel, light, 0.2)], [0.45, mixHex(steel, shade, 0.08)], [1, mixHex(steel, shade, 0.32)]];
  const sheenStops = [[0, light, 0.95], [0.35, light, 0]];
  const plateLightStops = [[0, light, dark ? 0.06 : 0.2], [0.5, light, 0], [1, shade, dark ? 0.12 : 0.07]];
  const floor = mixHex(steel, shade, 0.34);
  const ids = Object.fromEntries(Object.entries({ rim: rimStops, slope: slopeStops, wall: wallStops, sheen: sheenStops, plateLight: plateLightStops })
    .map(([part, stops]) => [part, scopedId(`quartered-shield-${part}`, stops.flat())]));
  return <g>
    <defs>
      <Gradient id={ids.rim} stops={rimStops} x2={0.7} y2={1} />
      <Gradient id={ids.slope} stops={slopeStops} />
      <Gradient id={ids.wall} stops={wallStops} x2={1} y2={0} />
      <Gradient id={ids.sheen} stops={sheenStops} />
      <Gradient id={ids.plateLight} stops={plateLightStops} />
    </defs>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} radius={0} />
    <SolidShadow kind="cast" points={layout.cast} />
    <path d={layout.wallPath} fill={`url(#${ids.wall})`} />
    <path d={layout.outerPath} fill={`url(#${ids.rim})`} stroke={mixHex(steel, shade, 0.1)} strokeWidth={1} />
    {!dark && <path d={layout.sheenPath} fill="none" stroke={`url(#${ids.sheen})`} strokeWidth={1.5} />}
    <path d={layout.slopePath} fill={`url(#${ids.slope})`} />
    <path d={layout.fieldPath} fill={floor} stroke={mixHex(floor, shade, 0.3)} strokeWidth={1} />
    {layout.plates.map((plate, index) => {
      const tone = tones[index], tint = accentTint(tone, theme);
      return <g key={index}>
        <SolidShadow kind="contact" points={plate.contact} />
        <path d={plate.wallPath} fill={mixHex(plate.filledFoot ? tone : tint, shade, plate.filledFoot ? 0.32 : 0.2)} />
        {!dark && <path d={plate.path} transform={`translate(0 ${-PLATE.lit})`} fill={light} fillOpacity={0.85} />}
        <StyleShape points={plate.ring} color={tint} treatment={paint} radius={0} />
        {plate.fillPath && <path d={plate.fillPath} fill={tone} />}
        {plate.levelLine && <path d={`M${plate.levelLine.x1} ${plate.levelLine.y}H${plate.levelLine.x2}`} stroke={light} strokeOpacity={dark ? 0.35 : 0.75} strokeWidth={PLATE.levelLine} />}
        <path d={plate.path} fill={`url(#${ids.plateLight})`} />
        <Badge icon={plate.badge.icon} size={MARK.badge} x={plate.badge.x} y={plate.badge.y} radius="full" color={tone} />
        <Pill pill={plate.pill.pill} x={plate.pill.x} y={plate.pill.y} color={tone} backdrop={plate.pill.onFill ? tone : tint} />
      </g>;
    })}
    {layout.labels.map((label) => {
      const plate = layout.plates[label.index], tone = tones[label.index];
      return <Callout key={label.index} callout={label.callout} x={label.x} y={label.y} side={label.side} anchorX={plate.anchor.x} anchorY={plate.anchor.y} route={label.route}
        marker={{ size: LABEL.marker, backdrop: plate.anchor.onFill ? tone : accentTint(tone, theme) }} color={tone} lineColor={colors.muted} textColor={accentShade(tone, theme)} />;
    })}
    <KeyGlyph x={layout.key.swatch.x} y={layout.key.swatch.y} empty={accentTint(colors.muted, theme)} filled={colors.muted} />
    <TextLines textLines={layout.key.text} x={layout.key.textX} y={layout.key.textY} anchor="start" textColor={colors.muted} />
  </g>;
}
