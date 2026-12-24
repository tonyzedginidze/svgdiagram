import React from "react";
import {
  englishLabels,
  Pill, SOLID_FACE_RADIUS, StyleShape, Surface, TITLE_BLOCK_STYLE, TYPE_SCALE, TextFitError, TextLines, TitleBlock, amountFormatter, evenCeil, intersectParts,
  measurePill, mixHex, roundCoordinate, scopedId, seriesColors, styleGeometry, styleText, useTheme, visibleParts, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// World axes: x runs along the rod to the right, y up, z toward the viewer. The view is orthographic, turned yaw degrees
// toward the rod's left end and pitched degrees above it, then rolled so the rod's axis runs level across the page.
const VIEW = Object.freeze({ yaw: 10, pitch: 14 });
// The shared light, from above, in front and to the left, as a world direction toward it.
const LIGHT = Object.freeze([-0.55, 0.75, 0.45]);
// How a face's brightness (its normal toward the light, -1 to 1) turns into color: above pivot it mixes toward the
// theme's light role by up to lit, below toward its shade role by up to shaded. The ribbon's inner face starts inner of
// the way toward the shade role and never takes more light than pivot, since the rod and the ribbon's own turn shade it,
// so its back reads darker than its front wherever the two meet.
const TONE = Object.freeze({ pivot: 0.3, lit: 0.34, shaded: 0.42, inner: 0.26 });
// The rod: its least radius, the clear room between its silhouettes and the text on it, how far its left end stands past
// the ribbon's hidden start, and how far its base color (the theme's edge role) is mixed toward its strongest ink.
const ROD = Object.freeze({ minRadius: 52, pad: 12, margin: 16, tint: 0.16 });
// The coil: its radius reaches past the rod's by reach of the rod's radius, at least minReach px. lean is the share of
// each turn's advance spread evenly round the turn; the rest is taken across the back half, so each front pass crosses
// nearly upright. The incoming half turn before the first pass advances lead of the first gap. Each turn is sampled
// samples times.
const COIL = Object.freeze({ reach: 0.62, minReach: 34, lean: 0.3, lead: 0.5, samples: 96 });
// The ribbon's true width (across its run, not along the rod): at least minWidth, and wide enough to hold the step number
// with pad px either side.
const RIBBON = Object.freeze({ minWidth: 44, pad: 7 });
// Step text on the rod between front passes: the wrap width, the clear room kept from the ribbon and its shadow (band px
// above and below the block as well), the gap under an optional duration pill, and the search that widens the turn
// spacing step px at a time (or by scaleStep for durations) until every block fits, giving up after tries.
const PANEL = Object.freeze({ maxWidth: 116, inset: 12, band: 4, pillGap: 6, step: 4, scaleStep: 0.02, tries: 120 });
// A front pass stands off the rod, so it casts its own outline onto the rod down and to the right, away from the light.
const SHADOW = Object.freeze({ offset: [7, 5], opacity: 0.22 });
// The lit rim round the rod's end cap.
const RIM = Object.freeze({ width: 1, opacity: 0.7 });
// The spacing note under the rod's right end.
const NOTE = Object.freeze({ gap: 12, maxWidth: 360, scaled: "Turn spacing is to scale in {0}", schematic: "Schematic: equal turns show order only" });

const TURN = 2 * Math.PI;
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit3 = (vector) => vector.map((part) => part / Math.hypot(...vector));
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// The outward normal of a round surface about the rod's axis at angle theta: 0 is straight up, a quarter turn faces z.
const around = (theta) => [0, Math.cos(theta), Math.sin(theta)];
const LIGHT_DIRECTION = unit3(LIGHT);

function viewFrame() {
  const yaw = (VIEW.yaw * Math.PI) / 180, pitch = (VIEW.pitch * Math.PI) / 180;
  const toViewer = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = unit3([1 - toViewer[0] * toViewer[0], -toViewer[0] * toViewer[1], -toViewer[0] * toViewer[2]]);
  return { toViewer, right, up: cross3(toViewer, right), front: Math.atan2(toViewer[2], toViewer[1]) };
}

const projector = (frame, [x, y]) => ([px, py, pz]) => {
  const point = [px, py, pz];
  return [roundCoordinate(x + dot3(point, frame.right)), roundCoordinate(y - dot3(point, frame.up))];
};

// The share of a turn's advance made by fraction t of the way from one front pass to the next: a little evenly, the rest
// eased in and out across the back half (t from 1/4 to 3/4), and its rate of change.
const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u - Math.sin(TURN * u) / TURN);
const easeRate = (u) => (u <= 0 || u >= 1 ? 0 : 1 - Math.cos(TURN * u));
const advance = (t) => COIL.lean * t + (1 - COIL.lean) * ease((t - 0.25) * 2);
const advanceRate = (t) => COIL.lean + (1 - COIL.lean) * 2 * easeRate((t - 0.25) * 2);

// The coil as a function of turn T (front pass k at T = k): its centerline's place along the rod, its angle round the
// rod, and the two edges of a ribbon of true width offset across its run on the coil's surface. gaps[0] is the incoming
// half turn's advance and gaps[k + 1] the spacing from pass k to the next; passes[k + 1] is pass k's place.
function coilGeometry({ gaps, radius, width, front }) {
  const passes = gaps.reduce((places, gap) => [...places, places.at(-1) + gap], [-gaps[0]]);
  const center = (T) => {
    const k = Math.min(Math.max(Math.floor(T), -1), gaps.length - 2), t = T - k, gap = gaps[k + 1];
    return { x: passes[k + 1] + gap * advance(t), slope: (gap * advanceRate(t)) / TURN, theta: front + TURN * T };
  };
  const edge = (T, side) => {
    const { x, slope, theta } = center(T), across = Math.hypot(radius, slope);
    return { x: x + (side * width * radius) / (2 * across), theta: theta - (side * width * slope) / (2 * across * radius) };
  };
  const at = ({ x, theta }) => [x, radius * Math.cos(theta), radius * Math.sin(theta)];
  // Where an edge crosses angle theta (a silhouette of the coil), by bisection: the edge's angle grows steadily with T.
  const crossing = (side, theta) => {
    let low = (theta - front) / TURN - 0.25, high = low + 0.5;
    for (let step = 0; step < 48; step += 1) {
      const middle = (low + high) / 2;
      if (edge(middle, side).theta < theta) low = middle;
      else high = middle;
    }
    return (low + high) / 2;
  };
  return { passes, center, edge, at, crossing };
}

const turnRange = (from, to) => {
  const values = [from];
  for (let index = Math.floor(from * COIL.samples) + 1; index / COIL.samples < to; index += 1) values.push(index / COIL.samples);
  return [...values, to];
};

// One face of the ribbon between two ends, each either a silhouette of the coil ({ theta }), where the face folds over to
// its other side, or a cut across the ribbon at turn T ({ T }). Returns its page outline and, along its centerline, the
// page height and the brightness of the face shown there (the outer face's normal, or the inner face's opposite one).
function ribbonFace(coil, project, { turn, inner, from, to }) {
  const ends = (side) => [from, to].map((end) => (end.T !== undefined ? end.T : coil.crossing(side, end.theta)));
  const sideLine = (side) => turnRange(...ends(side)).map((T) => project(coil.at(coil.edge(T, side))));
  const centerEnds = [from, to].map((end) => (end.T !== undefined ? end.T : (end.theta - coil.center(0).theta) / TURN));
  const light = turnRange(...centerEnds).map((T) => {
    const { x, theta } = coil.center(T), normal = around(theta).map((part) => (inner ? -part : part)), brightness = dot3(normal, LIGHT_DIRECTION);
    return { y: project(coil.at({ x, theta }))[1], brightness: inner ? Math.min(brightness, TONE.pivot) : brightness };
  });
  return { turn, inner, points: [...sideLine(1), ...sideLine(-1).reverse()], light };
}

// Every face of the ribbon: one outer face per front pass, and the inner faces behind, each split where one step's turn
// hands over to the next, at the far side of the rod where the rod hides the seam.
function ribbonFaces(coil, project, count, front) {
  const fold = (k, side) => ({ theta: front + TURN * k + (side * Math.PI) / 2 });
  const outer = Array.from({ length: count }, (_, k) => ribbonFace(coil, project, { turn: k, inner: false, from: fold(k, -1), to: fold(k, 1) }));
  const inner = [
    ribbonFace(coil, project, { turn: 0, inner: true, from: { T: -0.5 }, to: fold(0, -1) }),
    ...Array.from({ length: count - 1 }, (_, k) => [
      ribbonFace(coil, project, { turn: k, inner: true, from: fold(k, 1), to: { T: k + 0.5 } }),
      ribbonFace(coil, project, { turn: k + 1, inner: true, from: { T: k + 0.5 }, to: fold(k + 1, -1) }),
    ]).flat(),
    ribbonFace(coil, project, { turn: count - 1, inner: true, from: fold(count - 1, 1), to: { T: count - 0.5 } }),
  ];
  return { outer, inner };
}

// The rod from x0 to x1: its body (the near half of its right rim and the far half of its left rim), the end cap at its
// left end, and the brightness down its front, top silhouette to bottom.
function rodSolid(project, { x0, x1, radius, front }) {
  const angles = (from) => Array.from({ length: 49 }, (_, index) => from + (Math.PI * index) / 48);
  const rim = (x, theta) => project([x, ...around(theta).slice(1).map((part) => part * radius)]);
  const body = [...angles(front - Math.PI / 2).map((theta) => rim(x1, theta)), ...angles(front + Math.PI / 2).map((theta) => rim(x0, theta))];
  const cap = [...angles(front - Math.PI / 2), ...angles(front + Math.PI / 2).slice(1, -1)].map((theta) => rim(x0, theta));
  const light = angles(front - Math.PI / 2).map((theta) => ({ y: rim(x1, theta)[1], brightness: dot3(around(theta), LIGHT_DIRECTION) }));
  return { body, cap, light, capBrightness: dot3([-1, 0, 0], LIGHT_DIRECTION) };
}

const BAND_REACH = 1e5;
// The left and right extremes of a polygon within a horizontal band of the page, or null when it does not reach it.
function bandExtent(polygon, top, bottom) {
  const band = [[-BAND_REACH, top], [BAND_REACH, top], [BAND_REACH, bottom], [-BAND_REACH, bottom]];
  const xs = intersectParts(polygon, band).flatMap((rings) => rings.flatMap((ring) => ring.map(([x]) => x)));
  return xs.length ? { left: Math.min(...xs), right: Math.max(...xs) } : null;
}

const shifted = (points, [dx, dy]) => points.map(([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)]);
const boxCorners = ({ left, top, right, bottom }) => [[left, top], [right, top], [right, bottom], [left, bottom]];

export function layoutCoiledRibbon({ steps, durationUnit }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), titleStyle = styleText(options).title;
  const frame = viewFrame(), count = steps.length;
  const formatDuration = durationUnit !== undefined && amountFormatter(steps.map((step) => step.duration), undefined, localize.language);
  const blocks = steps.map((step) => {
    const titleBlock = wrapTitleBlock(step, { maxWidth: PANEL.maxWidth * geometry.textScale, wordCap: Infinity, measureText, style: { ...TITLE_BLOCK_STYLE, title: titleStyle } });
    // The unit leads the amount, so a supplied plural unit never follows a count of one.
    const pill = formatDuration ? measurePill(`${durationUnit}: ${formatDuration(step.duration)}`, { measureText }) : null;
    const height = (pill ? pill.height + PANEL.pillGap : 0) + titleBlock.height;
    return { titleBlock, pill, width: Math.max(titleBlock.width, pill?.width ?? 0), height };
  });
  const numbers = steps.map((_, index) => wrapLines(String(index + 1).padStart(2, "0"), { style: titleStyle, maxWidth: NOTE.maxWidth, measureText }));
  const radius = Math.max(ROD.minRadius, Math.ceil(Math.max(...blocks.map((block) => block.height)) / 2 + ROD.pad));
  const coilRadius = radius + Math.max(COIL.minReach, Math.round(COIL.reach * radius));
  // The view foreshortens the rod's length, so the ribbon is that much wider in the world than it must read on the page.
  const width = Math.max(RIBBON.minWidth, evenCeil((Math.max(...numbers.map((number) => number.width)) + RIBBON.pad * 2) / frame.right[0]));
  const draft = projector(frame, [0, 0]);

  // Everything for one set of gaps, in page coordinates about the projector's origin.
  const build = (gaps, project) => {
    const coil = coilGeometry({ gaps, radius: coilRadius, width, front: frame.front });
    const faces = ribbonFaces(coil, project, count, frame.front);
    const startCut = [1, -1].map((side) => project(coil.at(coil.edge(-0.5, side))));
    const hidden = (Math.min(...startCut.map(([x]) => x)) - project([0, 0, 0])[0] - ROD.margin) / frame.right[0];
    const farSide = dot3(around(frame.front + Math.PI), frame.right) * radius;
    const x0 = hidden - farSide / frame.right[0], x1 = coil.passes.at(-1);
    const rod = rodSolid(project, { x0, x1, radius, front: frame.front });
    const shadows = faces.outer.map((face) => shifted(face.points, SHADOW.offset));
    const axisY = project([0, 0, 0])[1];
    const panels = blocks.map((block, k) => {
      const top = axisY - block.height / 2 - PANEL.band, bottom = axisY + block.height / 2 + PANEL.band;
      const before = [faces.outer[k].points, shadows[k]].map((polygon) => bandExtent(polygon, top, bottom)).filter(Boolean);
      const after = k + 1 < count
        ? [faces.outer[k + 1].points, shadows[k + 1]].map((polygon) => bandExtent(polygon, top, bottom)).filter(Boolean).map((extent) => extent.left)
        : [project([x1, 0, 0])[0]];
      const left = Math.max(...before.map((extent) => extent.right)), right = Math.min(...after);
      return { fits: right - left - PANEL.inset * 2 >= block.width, x: roundCoordinate((left + right) / 2), y: roundCoordinate(axisY - block.height / 2) };
    });
    return { coil, faces, startCut, rod, shadows, panels, axisY };
  };

  const timed = Boolean(formatDuration);
  const needs = blocks.map((block) => block.width + width + PANEL.inset * 2);
  const gapsFor = (attempt) => {
    const spacing = timed
      ? (() => {
        const scale = Math.max(...needs.map((need, k) => need / steps[k].duration)) * (1 + PANEL.scaleStep * attempt);
        return steps.map((step) => step.duration * scale);
      })()
      : steps.map(() => Math.max(...needs) + PANEL.step * attempt);
    return [spacing[0] * COIL.lead, ...spacing];
  };
  let attempt = 0, gaps = gapsFor(attempt), drafted = build(gaps, draft);
  while (drafted.panels.some((panel) => !panel.fits)) {
    attempt += 1;
    if (attempt > PANEL.tries) throw new TextFitError("Every step's text must fit on the rod between its turns; shorten the longest step titles and descriptions");
    gaps = gapsFor(attempt);
    drafted = build(gaps, draft);
  }
  drafted.startCut.forEach(([, y]) => {
    if (Math.abs(y - drafted.axisY) > radius - ROD.margin) throw new Error("The ribbon's start must stay hidden behind the rod");
  });

  const noteLines = wrapLines(timed ? localize(NOTE.scaled, [durationUnit]) : localize(NOTE.schematic), { style: TYPE_SCALE.small, maxWidth: NOTE.maxWidth, wordCap: Infinity, measureText });
  const place = (project) => {
    const built = build(gaps, project);
    const right = project([built.coil.passes.at(-1), 0, 0])[0];
    const numberBoxes = built.faces.outer.map((face, k) => {
      const [x, y] = project(built.coil.at(built.coil.center(k)));
      const number = numbers[k];
      const box = { left: x - number.width / 2 - RIBBON.pad / 2, right: x + number.width / 2 + RIBBON.pad / 2, top: y - number.height / 2, bottom: y + number.height / 2 };
      if (visibleParts(boxCorners(box), [face.points]).length) throw new Error("A step number must sit inside its front pass");
      return { lines: number, x, y: roundCoordinate(y - number.height / 2) };
    });
    return {
      ...built,
      numbers: numberBoxes,
      note: { lines: noteLines, x: roundCoordinate(right), y: roundCoordinate(built.axisY + coilRadius + NOTE.gap) },
    };
  };

  const ink = (layout) => [
    ...layout.rod.body, ...layout.rod.cap,
    ...[...layout.faces.outer, ...layout.faces.inner].flatMap((face) => face.points),
    [layout.note.x - layout.note.lines.width, layout.note.y], [layout.note.x, layout.note.y + layout.note.lines.height],
  ];
  const points = ink(place(draft));
  const [minX, minY] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis])));
  const [maxX, maxY] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
  const pad = geometry.padding;
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    geometry,
    blocks,
    ...place(projector(frame, [roundCoordinate(pad - minX), roundCoordinate(pad - minY)])),
  };
}

// A face's color where it turns toward or away from the light, around the base color it keeps at pivot.
function tone(base, brightness, theme) {
  const [light, shade] = theme.mode === "dark" ? [theme.colors.strong, theme.colors.surface] : [theme.colors.surface, theme.colors.strong];
  return brightness >= TONE.pivot
    ? mixHex(base, light, (TONE.lit * (brightness - TONE.pivot)) / (1 - TONE.pivot))
    : mixHex(base, shade, (TONE.shaded * (TONE.pivot - brightness)) / (1 + TONE.pivot));
}

const innerBase = (base, theme) => mixHex(base, theme.mode === "dark" ? theme.colors.surface : theme.colors.strong, TONE.inner);

// The light across a round face, top to bottom of the page, as gradient stops already resolved against the page theme.
function lightStops(light, base, theme) {
  const ys = light.map((sample) => sample.y), top = Math.min(...ys), bottom = Math.max(...ys);
  return {
    top, bottom,
    stops: [...light].sort((a, b) => a.y - b.y).map((sample) => ({ offset: roundCoordinate((sample.y - top) / Math.max(1, bottom - top)), color: tone(base, sample.brightness, theme) })),
  };
}

function FaceLight({ points, shading }) {
  const xs = points.map(([x]) => x), left = Math.min(...xs), right = Math.max(...xs);
  if (shading.bottom - shading.top < 1) return null;
  const id = scopedId("coil-light", [shading.top, shading.bottom, ...shading.stops.map((stop) => `${stop.offset}${stop.color}`)]);
  return <g>
    <defs>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={shading.top} x2={0} y2={shading.bottom}>
        {shading.stops.map((stop, index) => <stop key={index} offset={stop.offset} stopColor={stop.color} />)}
      </linearGradient>
    </defs>
    <rect x={left} y={shading.top} width={right - left} height={shading.bottom - shading.top} fill={`url(#${id})`} />
  </g>;
}

// Text on a face reads its ink inside that face's own contrast context.
function FaceNumber({ number }) {
  const { colors } = useTheme();
  return <TextLines textLines={number.lines} x={number.x} y={number.y} anchor="middle" textColor={colors.strong} />;
}

function StepText({ block, panel, color }) {
  return <g>
    {block.pill && <Pill pill={block.pill} x={roundCoordinate(panel.x - block.pill.width / 2)} y={panel.y} color={color} />}
    <TitleBlock titleBlock={block.titleBlock} x={panel.x} y={panel.y + (block.pill ? block.pill.height + PANEL.pillGap : 0)} anchor="middle" />
  </g>;
}

export function CoiledRibbonBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const lit = theme.mode !== "dark";
  const bases = seriesColors(layout.blocks.length, { palette: options.palette || colors.palette, theme });
  const paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const rodBase = mixHex(colors.edge, colors.strong, ROD.tint);
  const rodShading = lightStops(layout.rod.light, rodBase, theme);
  // The rod's text reads against the rod where its blocks start highest, the lightest part behind any of them.
  const textTop = Math.min(...layout.panels.map((panel) => panel.y));
  const nearest = layout.rod.light.reduce((best, sample) => (Math.abs(sample.y - textTop) < Math.abs(best.y - textTop) ? sample : best));
  const rodTextFill = lit ? tone(rodBase, nearest.brightness, theme) : rodBase;
  const face = (ribbon, index) => {
    const base = ribbon.inner ? innerBase(bases[ribbon.turn], theme) : bases[ribbon.turn];
    return <StyleShape key={index} points={ribbon.points} color={base} treatment={paint} radius={SOLID_FACE_RADIUS}>
      {lit && <FaceLight points={ribbon.points} shading={lightStops(ribbon.light, base, theme)} />}
      {!ribbon.inner && <FaceNumber number={layout.numbers[ribbon.turn]} />}
    </StyleShape>;
  };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" />
    {layout.faces.inner.map(face)}
    <StyleShape points={layout.rod.body} color={rodTextFill} treatment={paint} radius={0}>
      {lit && <FaceLight points={layout.rod.body} shading={rodShading} />}
      {lit && layout.shadows.map((points, index) => <polygon key={index} points={points.map((point) => point.join(",")).join(" ")} fill={colors.strong} fillOpacity={SHADOW.opacity} />)}
      {layout.blocks.map((block, index) => <StepText key={index} block={block} panel={layout.panels[index]} color={bases[index]} />)}
    </StyleShape>
    <StyleShape points={layout.rod.cap} color={tone(rodBase, layout.rod.capBrightness, theme)} treatment={paint} radius={0} />
    {lit && <polygon points={layout.rod.cap.map((point) => point.join(",")).join(" ")} fill="none" stroke={colors.surface} strokeOpacity={RIM.opacity} strokeWidth={RIM.width} />}
    {layout.faces.outer.map(face)}
    <TextLines textLines={layout.note.lines} x={layout.note.x} y={layout.note.y} anchor="end" textColor={colors.muted} />
  </g>;
}
