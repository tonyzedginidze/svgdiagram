import React from "react";
import {
  englishLabels,
  Connector, Marker, Pill, SOLID_FACE_RADIUS, StyleShape, StyleSolid, TYPE_SCALE, TextLines, accentShade, accentTint, amountFormatter, evenCeil, extrusionFaces, markerExtent,
  measureLines, measurePill, mixHex, monotoneTangents, offsetBand, prismFaceFills, roundCoordinate, scopedId, styleGeometry, styleText, useTheme, valueScale, wrapLines,
} from "svgdiagram-ai/kit";

// The track is seen from the front, slightly above and to the left: each px of depth recedes shear px right and
// squash px up.
const VIEW = Object.freeze({ shear: 0.34, squash: 0.3 });
// The highest score stands plotHeight px above the ground; the rails are gauge px apart, each a tube of railRadius,
// sampled every sample px along the track. The truss top sits drop px under the rail centers, so a rail at zero rests
// on the ground. A stage is at least minPitch px from the next, and the track runs on half a pitch past each end.
const TRACK = Object.freeze({ plotHeight: 176, gauge: 30, railRadius: 2.5, sample: 3, drop: 6, minPitch: 140 });
// A sleeper every pitch px of track, length px along it, overhanging the rails by overhang px at each end.
const SLEEPER = Object.freeze({ pitch: 11, length: 4, overhang: 5 });
// A pitch holds bays truss bays; the cross-bracing rises slope px per px along the track.
const TRUSS = Object.freeze({ bays: 4, slope: 1.1, frontWidth: 1.5, backWidth: 1 });
// The ground slab is thickness deep and reaches margin px past the truss on every side.
const GROUND = Object.freeze({ thickness: 10, margin: 14 });
// Each car of the train is length long and height tall (its seat back rises back px higher), riding lift px over the
// rail centers, overhang px wider than the rails on each side, gap px from the next car; wheels of wheel radius sit
// wheelInset px in from each end.
const CAR = Object.freeze({ count: 2, length: 34, height: 13, back: 5, lift: 5, overhang: 4, gap: 5, wheel: 3.5, wheelInset: 7 });
// Each stage's text column is width wide; its pill, value, title and description stack textGap apart, pillGap under the pill.
const COLUMN = Object.freeze({ width: 124, gap: 16, textGap: 2, pillGap: 6 });
// A stem leaves gap below its text and runs at least min px to its marker; text clears the track and train by clear px.
const STEM = Object.freeze({ gap: 4, min: 14, clear: 12, marker: "sm" });
// The scale ruler stands offset px left of the ground slab, its ticks tick px long and labels gap px left of them;
// ticks closer than minSpacing px to the top tick are dropped.
const RULER = Object.freeze({ offset: 14, tick: 5, gap: 6, ticks: 5, minSpacing: 18 });
// The note sits gap px under the ground slab, its label and text space px apart.
const NOTE = Object.freeze({ gap: 14, space: 6 });

const project = ([u, v, z]) => [roundCoordinate(u + v * VIEW.shear), roundCoordinate(-z - v * VIEW.squash)];

// A smooth curve through [u, z] knots that never overshoots them: a peak stands exactly at its stage's height.
function hermiteCurve(us, zs) {
  const slopes = monotoneTangents(us, zs);
  return (u) => {
    const k = Math.min(us.length - 2, Math.max(0, us.findIndex((knot, index) => u <= us[index + 1])));
    const span = us[k + 1] - us[k], t = (u - us[k]) / span, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * zs[k] + (t3 - 2 * t2 + t) * span * slopes[k] + (-2 * t3 + 3 * t2) * zs[k + 1] + (t3 - t2) * span * slopes[k + 1];
  };
}

// Track samples in [u, z] with their arc length s, so parts can be placed a distance along the ride.
function trackSamples(curve, end) {
  const count = Math.ceil(end / TRACK.sample), samples = [];
  for (let index = 0; index <= count; index++) {
    const u = (end * index) / count, z = curve(u), previous = samples.at(-1);
    samples.push({ u, z, s: previous ? previous.s + Math.hypot(u - previous.u, z - previous.z) : 0 });
  }
  return samples;
}

// The point and unit tangent at arc length s along the samples.
function alongTrack(samples, s) {
  const index = Math.max(1, Math.min(samples.length - 1, samples.findIndex((sample) => sample.s >= s)));
  const a = samples[index - 1], b = samples[index], length = b.s - a.s, t = Math.max(0, Math.min(1, (s - a.s) / length));
  return { u: a.u + (b.u - a.u) * t, z: a.z + (b.z - a.z) * t, tangent: [(b.u - a.u) / length, (b.z - a.z) / length] };
}

// A car's side profile in its own frame: along the track from its back, up from its floor; a tub with a raised nose
// and a taller seat back.
function carProfile() {
  const { length: l, height: h, back } = CAR;
  return [[0, 2], [2, 0], [l - 2, 0], [l, 2], [l, h], [l - 5, h], [l - 8, h * 0.5], [11, h * 0.5], [8, h + back], [2, h + back], [0, h + back - 2]];
}

// A car is extruded across the track, its profile in [u, z] and its depth running toward the viewer, so the extrusion's
// cap is its near side.
const carView = ([u, z, depth]) => project([u, -depth, z]);

function trainAt(samples, stageU) {
  const anchor = samples.find((sample) => sample.u >= stageU);
  const pitch = CAR.length + CAR.gap, first = anchor.s - ((CAR.count - 1) * pitch) / 2;
  return Array.from({ length: CAR.count }, (_, index) => {
    const { u, z, tangent: [tu, tz] } = alongTrack(samples, first + index * pitch);
    const place = ([along, up]) => {
      const a = along - CAR.length / 2, b = up + CAR.lift;
      return [u + a * tu - b * tz, z + a * tz + b * tu];
    };
    const faces = extrusionFaces(carView, [carProfile().map(place)], -(TRACK.gauge + CAR.overhang), TRACK.gauge + CAR.overhang * 2);
    const wheels = [CAR.wheelInset, CAR.length - CAR.wheelInset].map((along) => {
      const [wu, wz] = place([along, -CAR.lift + TRACK.railRadius + CAR.wheel]);
      return project([wu, -CAR.overhang, wz]);
    });
    return { index, faces, wheels };
  });
}

// The upright plane of the truss at depth v: its outline from the ground to just under the rails.
function trussOutline(samples, v) {
  const top = samples.map(({ u, z }) => project([u, v, Math.max(0, z - TRACK.drop)]));
  return [...top, project([samples.at(-1).u, v, 0]), project([0, v, 0])];
}

// Every truss member at depth v: verticals at each bay and cross-bracing that a clip trims to the truss outline.
function trussMembers(curve, end, bay, highest, v) {
  const verticals = [];
  for (let u = 0; u <= end + 0.5; u += bay) {
    const z = curve(u) - TRACK.drop;
    if (z > 0) verticals.push([project([u, v, 0]), project([u, v, z])]);
  }
  const reach = highest / TRUSS.slope, braces = [];
  for (let u = -reach; u <= end + reach; u += bay) {
    braces.push([project([u, v, 0]), project([u + reach, v, highest])]);
    braces.push([project([u, v, 0]), project([u - reach, v, highest])]);
  }
  return { verticals, braces };
}

function sleepers(samples) {
  const total = samples.at(-1).s, half = SLEEPER.length / 2, result = [];
  for (let s = SLEEPER.pitch / 2; s < total; s += SLEEPER.pitch) {
    const { u, z, tangent: [tu, tz] } = alongTrack(samples, s), base = z - TRACK.railRadius;
    const end = (sign, v) => project([u + sign * half * tu, v, base + sign * half * tz]);
    result.push([end(-1, -SLEEPER.overhang), end(1, -SLEEPER.overhang), end(1, TRACK.gauge + SLEEPER.overhang), end(-1, TRACK.gauge + SLEEPER.overhang)]);
  }
  return result;
}

function boxOutline(points) {
  return { left: Math.min(...points.map(([x]) => x)), right: Math.max(...points.map(([x]) => x)), top: Math.min(...points.map(([, y]) => y)), bottom: Math.max(...points.map(([, y]) => y)) };
}

export function layoutRollercoaster({ stages, scoreMax, valueLabel, currentMarker }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const format = amountFormatter([...stages.map((stage) => stage.value), scoreMax], undefined, localize.language);
  const currentIndex = stages.findIndex((stage) => stage.title === currentMarker.currentStage);
  const markerPill = measurePill(currentMarker.currentLabel, { measureText });
  const texts = stages.map((stage) => ({
    value: measureLines([`${format(stage.value)}/${format(scoreMax)}`], { style: TYPE_SCALE.bodyStrong, measureText }),
    title: wrapLines(stage.title, { style: style.title, maxWidth: COLUMN.width, wordCap: Infinity, measureText }),
    description: wrapLines(stage.description, { style: TYPE_SCALE.small, maxWidth: COLUMN.width, wordCap: Infinity, measureText }),
  }));
  const columnWidth = Math.max(COLUMN.width, markerPill.width, ...texts.flatMap(({ value, title, description }) => [value.width, title.width, description.width]));
  const pitch = Math.max(TRACK.minPitch, Math.ceil(columnWidth) + COLUMN.gap), bay = pitch / TRUSS.bays;
  const end = pitch * stages.length;
  const heightOf = (value) => (value / scoreMax) * TRACK.plotHeight + TRACK.drop;
  const stageU = stages.map((_, index) => pitch / 2 + index * pitch);
  const zs = stages.map((stage) => heightOf(stage.value));
  const curve = hermiteCurve([0, ...stageU, end], [zs[0], ...zs, zs.at(-1)]);
  const samples = trackSamples(curve, end);
  const highest = TRACK.plotHeight + TRACK.drop;

  const rail = (v) => offsetBand(samples.map(({ u, z }) => project([u, v, z])), TRACK.railRadius);
  const rails = { back: rail(TRACK.gauge), front: rail(0) };
  const truss = {
    back: { outline: trussOutline(samples, TRACK.gauge), ...trussMembers(curve, end, bay, highest, TRACK.gauge) },
    front: { outline: trussOutline(samples, 0), ...trussMembers(curve, end, bay, highest, 0) },
  };
  const ties = sleepers(samples);
  const train = trainAt(samples, stageU[currentIndex]);

  const [gu0, gu1, gv0, gv1] = [-GROUND.margin, end + GROUND.margin, -GROUND.margin, TRACK.gauge + GROUND.margin];
  const [gz0, gz1] = [-GROUND.thickness, 0];
  const ground = {
    top: [[gu0, gv0, gz1], [gu1, gv0, gz1], [gu1, gv1, gz1], [gu0, gv1, gz1]].map(project),
    sides: [
      { facing: "left", points: [[gu0, gv0, gz0], [gu1, gv0, gz0], [gu1, gv0, gz1], [gu0, gv0, gz1]].map(project) },
      { facing: "right", points: [[gu1, gv0, gz0], [gu1, gv1, gz0], [gu1, gv1, gz1], [gu1, gv0, gz1]].map(project) },
    ],
  };

  const scale = valueScale([0, scoreMax], { ticks: RULER.ticks });
  const tickValues = [...scale.ticks.filter((value) => value < scoreMax && heightOf(scoreMax) - heightOf(value) >= RULER.minSpacing), scoreMax];
  const rulerX = project([gu0, gv0, 0])[0] - RULER.offset;
  const ticks = tickValues.map((value) => {
    const text = measureLines([format(value)], { style: TYPE_SCALE.small, measureText });
    const y = project([0, 0, heightOf(value)])[1];
    return { value, text, y, x: rulerX - RULER.tick - RULER.gap };
  });
  const ruler = { x: rulerX, top: ticks.at(-1).y, bottom: project([0, gv0, 0])[1], tick: RULER.tick };

  const markerReach = markerExtent(STEM.marker);
  const obstacles = [...rails.front.points, ...rails.back.points, ...train.flatMap((car) => [car.faces.top, ...car.faces.sides.map((side) => side.points)].flat())];
  const labels = stages.map((stage, index) => {
    const [x, y] = project([stageU[index], 0, zs[index]]);
    const current = index === currentIndex;
    const pill = current ? markerPill : null;
    const { value, title, description } = texts[index];
    const pillHeight = pill ? pill.height + COLUMN.pillGap : 0;
    const height = pillHeight + value.height + COLUMN.textGap + title.height + COLUMN.textGap + description.height;
    const inColumn = obstacles.filter(([px]) => Math.abs(px - x) <= columnWidth / 2);
    const clearTop = Math.min(...inColumn.map(([, py]) => py)) - STEM.clear;
    const bottom = roundCoordinate(current ? clearTop : Math.min(clearTop, y - markerReach - STEM.gap - STEM.min));
    const top = roundCoordinate(bottom - height);
    return {
      index, current, x, y, top, bottom, pill, value, title, description,
      pillY: top, valueY: top + pillHeight, stem: current ? null : { from: bottom + STEM.gap, to: roundCoordinate(y - markerReach) },
    };
  });

  const groundBottom = Math.max(...ground.sides.flatMap((side) => side.points.map(([, y]) => y)));
  const noteLabel = measureLines([valueLabel], { style: TYPE_SCALE.smallStrong, measureText });
  const noteText = measureLines([localize("Scale 0 to {0}. Stages evenly spaced: order only, not elapsed time", [format(scoreMax)])], { style: TYPE_SCALE.small, measureText });
  const note = { label: noteLabel, text: noteText, x: rulerX, y: roundCoordinate(groundBottom + NOTE.gap), textX: roundCoordinate(rulerX + noteLabel.width + NOTE.space) };

  const extent = boxOutline([
    ...ground.top, ...ground.sides.flatMap((side) => side.points), ...rails.back.points, ...rails.front.points,
    ...labels.flatMap((label) => [[label.x - columnWidth / 2, label.top], [label.x + columnWidth / 2, label.bottom]]),
    ...ticks.map((tick) => [tick.x - tick.text.width, tick.y]),
    [note.textX + noteText.width, note.y + Math.max(noteLabel.height, noteText.height)],
  ]);
  const shift = [roundCoordinate(padding - extent.left), roundCoordinate(padding - extent.top)];
  return {
    width: evenCeil(extent.right - extent.left + padding * 2), height: evenCeil(extent.bottom - extent.top + padding * 2), shift,
    ground, rails, truss, ties, train, labels, ticks, ruler, note,
  };
}

const pointsText = (points) => points.map((point) => point.join(",")).join(" ");

function Truss({ plane, color, width, id }) {
  const clipId = scopedId("coaster-truss", [id, pointsText(plane.outline)]);
  return <g>
    <defs><clipPath id={clipId}><polygon points={pointsText(plane.outline)} /></clipPath></defs>
    <g clipPath={`url(#${clipId})`}>
      {plane.braces.map(([[x1, y1], [x2, y2]], index) => <Connector key={index} x1={x1} y1={y1} x2={x2} y2={y2} lineWidth={1} color={color} />)}
    </g>
    {plane.verticals.map(([[x1, y1], [x2, y2]], index) => <Connector key={index} x1={x1} y1={y1} x2={x2} y2={y2} lineWidth={width} color={color} />)}
  </g>;
}

function Rail({ band, color, highlight }) {
  return <g>
    <polygon points={pointsText(band.points)} fill={color} />
    <polyline points={pointsText(band.left)} fill="none" stroke={highlight} strokeWidth={1} strokeLinejoin="round" />
  </g>;
}

export function RollercoasterBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const railFills = prismFaceFills(accent, theme);
  const carColor = accentShade(accent, theme), carFills = prismFaceFills(carColor, theme);
  const treatment = styleGeometry({ ...options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const frontTruss = theme.colors.muted, backTruss = theme.colors.line;
  return <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
    <StyleSolid faces={layout.ground} color={theme.colors.edge} treatment={treatment} />
    <Connector x1={layout.ruler.x} y1={layout.ruler.top} x2={layout.ruler.x} y2={layout.ruler.bottom} lineWidth={1} color={theme.colors.muted} />
    {layout.ticks.map((tick) => <g key={tick.value}>
      <Connector x1={layout.ruler.x - layout.ruler.tick} y1={tick.y} x2={layout.ruler.x} y2={tick.y} lineWidth={1} color={theme.colors.muted} />
      <TextLines textLines={tick.text} x={tick.x} y={tick.y - tick.text.height / 2} anchor="end" textColor={theme.colors.muted} />
    </g>)}
    <polygon points={pointsText(layout.truss.back.outline)} fill={accentTint(accent, theme)} fillOpacity={0.5} />
    <Truss plane={layout.truss.back} color={backTruss} width={TRUSS.backWidth} id="back" />
    {layout.ties.map((tie, index) => <polygon key={index} points={pointsText(tie)} fill={mixHex(theme.colors.muted, theme.colors.strong, 0.3)} />)}
    <Rail band={layout.rails.back} color={railFills.right} highlight={railFills.top} />
    <Truss plane={layout.truss.front} color={frontTruss} width={TRUSS.frontWidth} id="front" />
    <Rail band={layout.rails.front} color={accent} highlight={railFills.top} />
    {layout.labels.filter((label) => label.stem).map((label) => <g key={label.index}>
      <Connector x1={label.x} y1={label.stem.from} x2={label.x} y2={label.stem.to} lineWidth={1} color={theme.colors.muted} />
      <Marker x={label.x} y={label.y} size={STEM.marker} color={accent} />
    </g>)}
    {layout.train.map((car) => <g key={car.index}>
      {car.faces.sides.map((side, index) => <StyleShape key={index} points={side.points} color={side.facing === "right" ? carFills.right : carFills.top} treatment={treatment} radius={SOLID_FACE_RADIUS} />)}
      <StyleShape points={car.faces.top} color={carColor} treatment={treatment} radius={SOLID_FACE_RADIUS} light="upright" />
      {car.wheels.map(([x, y], index) => <g key={index}>
        <circle cx={x} cy={y} r={CAR.wheel} fill={theme.colors.strong} />
        <circle cx={x} cy={y} r={CAR.wheel / 3} fill={theme.colors.surface} />
      </g>)}
    </g>)}
    {layout.labels.map((label) => <g key={label.index}>
      {label.pill && <Pill pill={label.pill} x={roundCoordinate(label.x - label.pill.width / 2)} y={label.pillY} color={accent} />}
      <TextLines textLines={label.value} x={label.x} y={label.valueY} anchor="middle" textColor={accentShade(accent, theme)} />
      <TextLines textLines={label.title} x={label.x} y={label.valueY + label.value.height + COLUMN.textGap} anchor="middle" textColor={theme.colors.strong} />
      <TextLines textLines={label.description} x={label.x} y={label.valueY + label.value.height + label.title.height + COLUMN.textGap * 2} anchor="middle" textColor={theme.colors.muted} />
    </g>)}
    <TextLines textLines={layout.note.label} x={layout.note.x} y={layout.note.y} textColor={theme.colors.strong} />
    <TextLines textLines={layout.note.text} x={layout.note.textX} y={layout.note.y} textColor={theme.colors.muted} />
  </g>;
}
