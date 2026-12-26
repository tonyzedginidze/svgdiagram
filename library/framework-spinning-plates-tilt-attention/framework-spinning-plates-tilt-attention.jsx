import React from "react";
import {
  englishLabels,
  DASHES, LINE_WIDTHS, SolidShadow, StyleShape, StyleSolid, TYPE_SCALE, TextLines, accentShade, contactShadow, evenCeil, extrusionFaces, itemColors, offsetBand,
  roundCoordinate, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A front view from slightly above: depth (v, toward the viewer) drops by depth px per unit and shifts left by shear,
// so the right ends of the feet show; height (z) rises one px per unit.
const VIEW = Object.freeze({ shear: 0.22, depth: 0.42 });
// A plate: its radius, the disc's thickness under the well, the raised rim's height and inner radius share, the tilt
// at the scale's maximum in degrees, and the samples of its round edge. A 26-sided plate stays within 0.33 px of the
// circle at this radius and keeps the full scene inside the SVG body-size limit.
const PLATE = Object.freeze({ radius: 44, base: 4, rim: 3, well: 0.64, fullTilt: 38, segments: 26 });
// A pole: equal length for every plate, the top bend length that leans with the plate, the half widths at its foot and
// tip, and the samples along its centerline.
const POLE = Object.freeze({ length: 170, bend: 70, footHalf: 2.4, tipHalf: 1.3, samples: 18 });
// The weighted foot each pole stands in, and the darker contact band around it on the floor.
const FOOT = Object.freeze({ radius: 15, height: 9, segments: 18, spread: 3 });
// The quiet tilt guide: gap px beyond the plate's rim, ticks tick px long at level and full tilt, the current tilt's dot.
const GUIDE = Object.freeze({ gap: 14, tick: 6, dot: 3, samples: 24 });
// Speed strokes ride outsets px outside the rim; each spans up to span degrees, shrinking as the plate tilts, and is left
// out below minSpan. Back strokes center on back degrees (behind the plate), front strokes on front; the outer stroke trails by stagger.
const SPIN = Object.freeze({ outsets: [8, 14], span: 64, minSpan: 14, back: 222, front: 42, stagger: 18, samples: 16 });
// Labels: text wide at most, gap px between columns and below the feet, line gaps between name, value and description;
// the scale note sits noteGap px under the tallest label and noteWidth wide at most; plates stand gap px apart at least.
const LABEL = Object.freeze({ width: 150, gap: 18, lineGap: 3, noteGap: 18, noteWidth: 560 });
const PLATE_GAP = 12;

const radians = (degrees) => (degrees * Math.PI) / 180;

const viewProjection = (x, y) => ([u, v, z]) => [roundCoordinate(x + u - v * VIEW.shear), roundCoordinate(y + v * VIEW.depth - z)];

const circle = ([u, v], radius, segments) => Array.from({ length: segments }, (_, index) => {
  const angle = (index * 2 * Math.PI) / segments;
  return [u + radius * Math.cos(angle), v + radius * Math.sin(angle)];
});

// A pole standing at u from the foot's top: straight, then over its top bend length curving right through the tilt, so
// its tip points along the plate's axis. Returns [u, z] centerline points and the tip.
function poleCenterline(u, tilt) {
  const straight = POLE.length - POLE.bend;
  const points = Array.from({ length: POLE.samples + 1 }, (_, index) => {
    const reach = (index * POLE.length) / POLE.samples;
    if (reach <= straight || tilt === 0) return [u, FOOT.height + reach];
    const along = reach - straight, bendRadius = POLE.bend / tilt, turn = along / bendRadius;
    return [u + bendRadius * (1 - Math.cos(turn)), FOOT.height + straight + bendRadius * Math.sin(turn)];
  });
  return { points, tip: points.at(-1) };
}

// The plate's own frame on the page: a runs across the plate, tipped down to the right by the tilt, b toward the viewer,
// n along the pole's tip. Extrusions in [a, b] with height along n draw the plate.
const plateProjection = (project, [tipU, tipZ], tilt) => ([a, b, n]) => project([
  tipU + a * Math.cos(tilt) + n * Math.sin(tilt), b, tipZ - a * Math.sin(tilt) + n * Math.cos(tilt),
]);

// A speed stroke on the plate's plane just outside its rim, centered on a local angle and spanning span degrees.
function spinStroke(local, outset, center, span) {
  const radius = PLATE.radius + outset, height = PLATE.base + PLATE.rim / 2;
  return Array.from({ length: SPIN.samples + 1 }, (_, index) => {
    const angle = radians(center - span / 2 + (span * index) / SPIN.samples);
    return local([radius * Math.cos(angle), radius * Math.sin(angle), height]);
  });
}

function plateAt(project, plate, poleU, maximum) {
  const tilt = radians((PLATE.fullTilt * plate.value) / maximum), full = radians(PLATE.fullTilt);
  const pole = poleCenterline(poleU, tilt);
  const local = plateProjection(project, pole.tip, tilt);
  const footprint = circle([poleU, 0], FOOT.radius, FOOT.segments);
  const [centerX, centerY] = local([0, 0, PLATE.base + PLATE.rim]);
  const guideRadius = PLATE.radius + GUIDE.gap;
  const onGuide = (angle, radius = guideRadius) => [roundCoordinate(centerX + radius * Math.cos(angle)), roundCoordinate(centerY + radius * Math.sin(angle))];
  const span = SPIN.span * (1 - plate.value / maximum);
  const strokes = span < SPIN.minSpan ? [] : SPIN.outsets.flatMap((outset, index) => [
    { side: "back", points: spinStroke(local, outset, SPIN.back + index * SPIN.stagger, span) },
    { side: "front", points: spinStroke(local, outset, SPIN.front + index * SPIN.stagger, span) },
  ]);
  return {
    shadow: contactShadow(project, footprint, 0, FOOT.spread),
    foot: extrusionFaces(project, [footprint], 0, FOOT.height),
    pole: offsetBand(pole.points.map(([u, z]) => project([u, 0, z])), pole.points.map((_, index) => POLE.footHalf + ((POLE.tipHalf - POLE.footHalf) * index) / POLE.samples)).points,
    disc: extrusionFaces(local, [circle([0, 0], PLATE.radius, PLATE.segments)], 0, PLATE.base),
    rim: extrusionFaces(local, [circle([0, 0], PLATE.radius, PLATE.segments), circle([0, 0], PLATE.radius * PLATE.well, PLATE.segments)], PLATE.base, PLATE.rim),
    guide: {
      arc: Array.from({ length: GUIDE.samples + 1 }, (_, index) => onGuide((full * index) / GUIDE.samples)),
      ticks: [0, full].map((angle) => [onGuide(angle, guideRadius - GUIDE.tick / 2), onGuide(angle, guideRadius + GUIDE.tick / 2)]),
      dot: onGuide(tilt),
    },
    strokes,
    footX: project([poleU, 0, 0])[0],
    footBottom: Math.max(...footprint.map(([u, v]) => project([u, v + FOOT.spread, 0])[1])),
  };
}

const plateOutline = (item) => [
  ...item.shadow, ...item.foot.top, ...item.foot.sides.flatMap((side) => side.points), ...item.pole,
  ...[item.disc, item.rim].flatMap((faces) => [...faces.top, ...faces.sides.flatMap((side) => side.points)]),
  ...item.guide.arc, ...item.guide.ticks.flat(), ...item.strokes.flatMap((stroke) => stroke.points),
];

const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
  minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

export function layoutSpinningPlates({ plates, maximum, unit, valueLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const limit = localize.withUnit(localize.decimal(maximum), unit);
  const texts = plates.map((plate) => {
    const value = localize.decimal(plate.value);
    const score = unit === "%" && localize.language ? localize.percent(value) : value;
    const parts = [
      wrapLines(plate.name, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText }),
      wrapLines(`${score} / ${limit}`, { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.width, wordCap: Infinity, measureText }),
      wrapLines(plate.description, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText }),
    ];
    return { parts, width: Math.max(...parts.map((part) => part.width)), height: parts.reduce((sum, part) => sum + part.height, 0) + LABEL.lineGap * 2 };
  });
  const alone = plates.map((plate) => extentOf(plateOutline(plateAt(viewProjection(0, 0), plate, 0, maximum))));
  const reach = Math.max(...alone.map((extent) => extent.maxX)) - Math.min(...alone.map((extent) => extent.minX));
  const pitch = Math.ceil(Math.max(reach + PLATE_GAP, Math.max(...texts.map((text) => text.width)) + LABEL.gap));
  const note = wrapLines(localize("Tilt is drawn to scale: {0}, level at 0 and steepest at {1}. Speed strokes shrink as a plate tilts.", [valueLabel, limit]), {
    style: TYPE_SCALE.small, maxWidth: Math.max(LABEL.noteWidth, pitch * plates.length), measureText,
  });

  const sceneAt = (project) => {
    const items = plates.map((plate, index) => plateAt(project, plate, index * pitch, maximum));
    const labelTop = Math.max(...items.map((item) => item.footBottom)) + LABEL.gap;
    const labels = items.map((item, index) => ({ x: item.footX, y: roundCoordinate(labelTop), text: texts[index] }));
    const noteTop = labelTop + Math.max(...texts.map((text) => text.height)) + LABEL.noteGap;
    const middle = (items[0].footX + items.at(-1).footX) / 2;
    const points = [
      ...items.flatMap(plateOutline),
      ...labels.flatMap((label) => [[label.x - label.text.width / 2, label.y], [label.x + label.text.width / 2, label.y + label.text.height]]),
      [middle - note.width / 2, noteTop], [middle + note.width / 2, noteTop + note.height],
    ];
    return { items, labels, note: { text: note, x: roundCoordinate(middle), y: roundCoordinate(noteTop) }, extent: extentOf(points) };
  };
  const draft = sceneAt(viewProjection(0, 0)).extent;
  const scene = sceneAt(viewProjection(Math.ceil(padding - draft.minX), Math.ceil(padding - draft.minY)));
  return { ...scene, width: evenCeil(scene.extent.maxX + padding), height: evenCeil(scene.extent.maxY + padding) };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

export function SpinningPlatesBody({ layout, options }) {
  const theme = useTheme();
  const colors = itemColors(layout.items.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette || theme.colors.palette });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const stroke = (points, key) => <polyline key={key} points={pointList(points)} fill="none" stroke={theme.colors.muted} strokeWidth={LINE_WIDTHS.light} strokeLinecap="round" strokeLinejoin="round" />;
  return <g>
    {layout.items.map((item, index) => <SolidShadow key={index} points={item.shadow} kind="contact" />)}
    {layout.items.map((item, index) => <g key={index}>
      <polyline points={pointList(item.guide.arc)} fill="none" stroke={theme.colors.muted} strokeWidth={LINE_WIDTHS.hairline} strokeDasharray={DASHES.dotted} />
      {item.guide.ticks.map((tick, at) => <line key={at} x1={tick[0][0]} y1={tick[0][1]} x2={tick[1][0]} y2={tick[1][1]} stroke={theme.colors.muted} strokeWidth={LINE_WIDTHS.hairline} />)}
      <circle cx={item.guide.dot[0]} cy={item.guide.dot[1]} r={GUIDE.dot} fill={colors[index]} />
      <StyleSolid faces={item.foot} color={theme.colors.muted} treatment={paint} />
      <StyleShape points={item.pole} color={theme.colors.muted} treatment={paint} radius={0} light="round" />
      {item.strokes.filter((spin) => spin.side === "back").map((spin, at) => stroke(spin.points, at))}
      <StyleSolid faces={item.disc} color={colors[index]} treatment={paint} />
      <StyleSolid faces={item.rim} color={colors[index]} treatment={paint} />
      {item.strokes.filter((spin) => spin.side === "front").map((spin, at) => stroke(spin.points, at))}
    </g>)}
    {layout.labels.map((label, index) => {
      const [name, value, description] = label.text.parts;
      const valueY = label.y + name.height + LABEL.lineGap, descriptionY = valueY + value.height + LABEL.lineGap;
      return <g key={index}>
        <TextLines textLines={name} x={label.x} y={label.y} anchor="middle" textColor={theme.colors.strong} />
        <TextLines textLines={value} x={label.x} y={valueY} anchor="middle" textColor={accentShade(colors[index], theme)} />
        <TextLines textLines={description} x={label.x} y={descriptionY} anchor="middle" textColor={theme.colors.muted} />
      </g>;
    })}
    <TextLines textLines={layout.note.text} x={layout.note.x} y={layout.note.y} anchor="middle" textColor={theme.colors.muted} />
  </g>;
}
