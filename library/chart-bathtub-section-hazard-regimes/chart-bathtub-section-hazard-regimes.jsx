import React from "react";
import {
  englishLabels,
  Bracket, Connector, Marker, SolidShadow, StyleShape, StyleSolid, SOLID_FACE_RADIUS, TYPE_SCALE, TextLines, accentShade, amountFormatter, evenCeil, extrusionFaces, intersectParts,
  measureBracket, measureLines, mixHex, monotoneTangents, prismFaceFills, roundCoordinate, seriesColors, spreadLabels, styleGeometry, styleText, unionParts, useTheme, valueScale,
  wrapLines,
} from "svgdiagram-ai/kit";

// A cabinet view of the cut: the section plane is drawn true to scale, and each unit of depth behind it shifts the page
// dx right and dy up, so the tub's floor and back wall show behind the cut.
const VIEW = Object.freeze({ dx: 0.5, dy: 0.3 });
// The tub in page pixels: the scale's full height from zero to the rim, the half of the tub behind the cut, the back
// wall's thickness, the end walls' thickness at the rim, the floor below zero, how far each outer end leans in from
// rim to base, the base's corner radius, and the rolled rim's radius.
const TUB = Object.freeze({ height: 200, depth: 72, back: 12, wall: 12, floor: 14, lean: 14, corner: 24, rim: 9 });
// Samples: per curve segment between periods, per rim circle, and per rounded base corner.
const SAMPLES = Object.freeze({ curve: 10, rim: 36, corner: 6 });
// Claw feet under the base: height to the ground, depth behind the cut, inset from each base corner, the outward lean
// of the toe, and the half-width profile from top (0) to toe (1).
const FOOT = Object.freeze({ height: 30, depth: 20, inset: 34, lean: 7, profile: [[0, 9], [0.3, 5.5], [0.6, 4.5], [0.8, 7.5], [0.93, 7.5], [1, 4]], shadow: 13 });
// Periods: the narrowest pitch and the gap kept between neighbouring labels.
const PERIOD = Object.freeze({ pitch: 40, gap: 12 });
// Axes: gap from the tub to the value scale, tick length, gap from tick to label, value ticks, the gap between the
// period and value rows, and the widest row heading.
const AXIS = Object.freeze({ gap: 16, tick: 5, labelGap: 6, ticks: 5, rowGap: 4, heading: 132 });
// Phase captions over the tub: their width range, the gap between neighbours, the gap from the bracket to the tub's top
// and from the caption to the bracket, and the gap between a caption's label and description.
const PHASE = Object.freeze({ minWidth: 128, maxWidth: 220, gap: 16, bracketGap: 12, textGap: 6, lineGap: 2, bracket: "square" });
// Material mixes from the theme's roles: the cut shell, the floor and back wall tinted per phase, the iron feet.
const TONE = Object.freeze({ shell: 0.3, floor: 0.5, wall: 0.74, foot: 0.3 });

const FAR = 1e4;

function cabinet(x, y) {
  return ([a, b, c]) => [roundCoordinate(x + a + (TUB.depth - c) * VIEW.dx), roundCoordinate(y - b - (TUB.depth - c) * VIEW.dy)];
}

// The floor through every period's rate: a cubic between neighbours with tangents that never overshoot (Fritsch-Carlson),
// so the drawn floor never dips below a supplied low or rises above a supplied high.
function floorCurve(points) {
  const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  const slopes = monotoneTangents(xs, ys);
  return [points[0], ...points.slice(1).flatMap(([x1, y1], index) => {
    const [x0, y0] = points[index], h = x1 - x0;
    return Array.from({ length: SAMPLES.curve }, (_, step) => {
      const t = (step + 1) / SAMPLES.curve, t2 = t * t, t3 = t2 * t;
      const y = (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * slopes[index] + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * slopes[index + 1];
      return [x0 + t * h, y];
    });
  })];
}

const quadratic = (from, corner, to) => Array.from({ length: SAMPLES.corner + 1 }, (_, step) => {
  const t = step / SAMPLES.corner;
  return [0, 1].map((axis) => (1 - t) ** 2 * from[axis] + 2 * (1 - t) * t * corner[axis] + t ** 2 * to[axis]);
});

const toward = (from, to, distance) => {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return [from[0] + ((to[0] - from[0]) * distance) / length, from[1] + ((to[1] - from[1]) * distance) / length];
};

const circle = ([x, y], radius) => Array.from({ length: SAMPLES.rim }, (_, step) => {
  const angle = (step * 2 * Math.PI) / SAMPLES.rim;
  return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)];
});

const slab = (from, to) => [[from, -FAR], [to, -FAR], [to, FAR], [from, FAR]];

// The tub's section in [a, b] (a along the time axis, b up from the zero rate): the shell with its rolled rims, the open
// interior up to the rim, the back wall's outline, and the claw feet.
function tubSection(points, pitch) {
  const H = TUB.height, curve = floorCurve(points);
  const left = points[0][0] - pitch / 2, right = points.at(-1)[0] + pitch / 2;
  const outerTop = { left: [left - TUB.wall, H], right: [right + TUB.wall, H] };
  const base = { left: [left - TUB.wall + TUB.lean, -TUB.floor], right: [right + TUB.wall - TUB.lean, -TUB.floor] };
  const body = [
    [left, H], ...curve, [right, H], outerTop.right,
    ...quadratic(toward(base.right, outerTop.right, TUB.corner), base.right, toward(base.right, base.left, TUB.corner)),
    ...quadratic(toward(base.left, base.right, TUB.corner), base.left, toward(base.left, outerTop.left, TUB.corner)),
    outerTop.left,
  ];
  const shell = unionParts([body, circle([left - TUB.rim, H], TUB.rim), circle([right + TUB.rim, H], TUB.rim)]);
  if (shell.length !== 1) throw new Error("The tub's shell must be one piece");
  const interior = [[left, H], ...curve, [right, H]];
  const backWall = unionParts([shell[0][0], interior, [[left, H], [right, H], [right, H + TUB.rim], [left, H + TUB.rim]]]);
  const foot = (center, outward) => {
    const side = FOOT.profile.map(([t, half]) => [t, half]);
    const at = (t, half) => [center + outward * FOOT.lean * t * t + half, -TUB.floor + 2 - (FOOT.height + 2) * t];
    return [...side.map(([t, half]) => at(t, -half)), ...[...side].reverse().map(([t, half]) => at(t, half))];
  };
  return {
    curve, interior, left, right, first: points[0][0], last: points.at(-1)[0], shell: shell[0], backWall: backWall[0][0],
    feet: [foot(base.left[0] + FOOT.inset, -1), foot(base.right[0] - FOOT.inset, 1)],
    footCenters: [base.left[0] + FOOT.inset - FOOT.lean, base.right[0] - FOOT.inset + FOOT.lean],
    ground: -TUB.floor - FOOT.height,
  };
}

// Everything the tub paints, back to front: foot shadows, feet, the back wall and its phase bands, the cut shell in
// slices (the end walls outside the first and last periods, then one slice per phase, left to right since the viewer
// looks in from the right), the cut face.
function tubScene(project, section, spans) {
  const pieces = [
    { phase: null, from: -FAR, to: section.first },
    ...spans.map((span, phase) => ({ phase, from: Math.max(span.from, section.first), to: Math.min(span.to, section.last) })),
    { phase: null, from: section.last, to: FAR },
  ].map((piece) => ({
    ...piece,
    solids: intersectParts(section.shell[0], slab(piece.from, piece.to)).map((rings) => extrusionFaces(project, rings, 0, TUB.depth)),
  }));
  const footMiddle = TUB.depth - FOOT.depth / 2;
  return {
    shadows: section.footCenters.map((center) => Array.from({ length: 24 }, (_, step) => {
      const angle = (step * Math.PI) / 12;
      return project([center + FOOT.shadow * Math.cos(angle), section.ground, footMiddle + FOOT.shadow * 0.6 * Math.sin(angle)]);
    })),
    feet: section.feet.map((ring) => extrusionFaces(project, [ring], TUB.depth - FOOT.depth, FOOT.depth)),
    backWall: extrusionFaces(project, [section.backWall], -TUB.back, TUB.back),
    bands: spans.map((span, phase) => ({
      phase,
      parts: intersectParts(section.interior, slab(span.from, span.to)).map((rings) => rings.map((ring) => ring.map(([a, b]) => project([a, b, 0])))),
    })),
    pieces,
    cut: section.shell.map((ring) => ring.map(([a, b]) => project([a, b, TUB.depth]))),
  };
}

const facesPoints = (faces) => [...faces.top, ...faces.sides.flatMap((side) => side.points)];
const scenePoints = (scene) => [
  ...scene.shadows.flat(), ...scene.feet.flatMap(facesPoints), ...facesPoints(scene.backWall),
  ...scene.pieces.flatMap((piece) => piece.solids.flatMap(facesPoints)),
];

// Where the horizontal line at height b crosses open air inside the tub, as [from, to] spans along a.
function openSpans(interior, b) {
  const crossings = interior.slice(1).flatMap(([a1, b1], index) => {
    const [a0, b0] = interior[index];
    if ((b0 - b) * (b1 - b) > 0 || b0 === b1) return [];
    return [a0 + ((b - b0) * (a1 - a0)) / (b1 - b0)];
  }).sort((x, y) => x - y);
  return Array.from({ length: Math.floor(crossings.length / 2) }, (_, index) => [crossings[index * 2], crossings[index * 2 + 1]]);
}

export function layoutBathtubSection({ periods, phases, periodLabel, valueLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const format = amountFormatter(periods.map((period) => period.value), undefined, localize.language);
  const periodTexts = periods.map((period) => measureLines([period.label], { style: TYPE_SCALE.small, measureText }));
  const valueTexts = periods.map((period) => measureLines([format(period.value)], { style: TYPE_SCALE.smallStrong, measureText }));
  const pitch = Math.max(PERIOD.pitch, evenCeil(Math.max(...periodTexts.map((text) => text.width), ...valueTexts.map((text) => text.width)) + PERIOD.gap));

  const scale = valueScale([0, ...periods.map((period) => period.value)], { ticks: AXIS.ticks });
  const heightOf = (value) => scale.position(value) * TUB.height;
  const points = periods.map((period, index) => [index * pitch, heightOf(period.value)]);
  const starts = phases.map((phase) => periods.findIndex((period) => period.label === phase.start));
  const spans = starts.map((start, phase) => ({
    from: start * pitch - pitch / 2,
    to: (phase + 1 < starts.length ? starts[phase + 1] : periods.length) * pitch - pitch / 2,
  }));
  const section = tubSection(points, pitch);

  const tickFormat = amountFormatter(scale.ticks, undefined, localize.language);
  const ticks = scale.ticks.map((value) => ({ value, b: heightOf(value), text: measureLines([tickFormat(value)], { style: TYPE_SCALE.small, measureText }) }));
  const headings = {
    period: wrapLines(periodLabel, { style: TYPE_SCALE.smallStrong, maxWidth: AXIS.heading, wordCap: Infinity, measureText }),
    value: wrapLines(valueLabel, { style: TYPE_SCALE.smallStrong, maxWidth: AXIS.heading, wordCap: Infinity, measureText }),
  };
  const column = Math.ceil(Math.max(...ticks.map((tick) => tick.text.width + AXIS.tick), headings.period.width, headings.value.width));

  const draft = scenePoints(tubScene(cabinet(0, 0), section, spans));
  const drawn = {
    minX: Math.min(...draft.map(([x]) => x)), maxX: Math.max(...draft.map(([x]) => x)),
    minY: Math.min(...draft.map(([, y]) => y)), maxY: Math.max(...draft.map(([, y]) => y)),
  };

  const captions = phases.map((phase, index) => {
    const width = Math.min(PHASE.maxWidth, Math.max(PHASE.minWidth, spans[index].to - spans[index].from - PHASE.gap));
    const label = wrapLines(phase.label, { style: style.title, maxWidth: width, wordCap: Infinity, measureText });
    const description = wrapLines(phase.description, { style: TYPE_SCALE.small, maxWidth: width, wordCap: Infinity, measureText });
    return { label, description, width: Math.ceil(Math.max(label.width, description.width)), height: label.height + PHASE.lineGap + description.height };
  });
  const bracket = measureBracket({}, { length: pitch, shape: PHASE.bracket, side: "top" });
  const captionHeight = Math.max(...captions.map((caption) => caption.height));

  const axisX = padding + column + AXIS.labelGap;
  const originX = roundCoordinate(axisX + AXIS.gap - drawn.minX);
  const tubTop = padding + captionHeight + PHASE.textGap + bracket.reach + PHASE.bracketGap;
  const originY = roundCoordinate(tubTop - drawn.minY);
  const project = cabinet(originX, originY);
  const scene = tubScene(project, section, spans);
  const front = (a, b) => project([a, b, TUB.depth]);

  const lefts = spreadLabels(captions.map((caption, index) => ({ center: originX + (spans[index].from + spans[index].to) / 2, height: caption.width })), { top: padding, gap: PHASE.gap });
  const bracketY = roundCoordinate(tubTop - PHASE.bracketGap);
  const phaseMarks = phases.map((phase, index) => {
    const caption = captions[index], x = roundCoordinate(lefts[index] + caption.width / 2);
    const from = roundCoordinate(originX + spans[index].from), to = roundCoordinate(originX + spans[index].to);
    const middle = roundCoordinate((from + to) / 2), top = roundCoordinate(bracketY - bracket.reach - PHASE.textGap - caption.height);
    return {
      index, caption, x, top, descriptionY: top + caption.label.height + PHASE.lineGap,
      bracket: { ...measureBracket({}, { length: to - from, shape: PHASE.bracket, side: "top" }), x: from, y: bracketY },
      leader: Math.abs(x - middle) > 1 ? { from: [middle, bracketY - bracket.reach], to: [x, top + caption.height + 2] } : null,
    };
  });

  const groundY = front(0, section.ground)[1];
  const periodY = groundY + AXIS.tick + AXIS.labelGap;
  const periodRow = Math.max(...periodTexts.map((text) => text.height), headings.period.height);
  const valueY = periodY + periodRow + AXIS.rowGap;
  const valueRow = Math.max(...valueTexts.map((text) => text.height), headings.value.height);
  const columns = periods.map((period, index) => ({
    index, x: front(points[index][0], 0)[0], marker: front(...points[index]), period: periodTexts[index], value: valueTexts[index],
    phase: starts.findLastIndex((start) => start <= index),
  }));
  const guides = ticks.filter((tick) => tick.value > scale.min && tick.b < TUB.height).flatMap((tick) => openSpans(section.interior, tick.b).map(([from, to]) => ({
    from: front(from, tick.b), to: front(to, tick.b),
  })));
  const axis = {
    x: roundCoordinate(axisX), bottom: front(0, 0)[1], top: front(0, TUB.height)[1],
    ticks: ticks.map((tick) => ({ ...tick, y: front(0, tick.b)[1] })),
    ground: { y: groundY, from: front(section.left, 0)[0], to: front(section.right, 0)[0] },
  };
  const right = Math.max(originX + drawn.maxX, ...phaseMarks.map((mark) => lefts[mark.index] + mark.caption.width));
  return {
    width: evenCeil(right + padding), height: evenCeil(valueY + valueRow + padding),
    scene, phaseMarks, columns, guides, axis, headings, periodY, valueY,
  };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

export function BathtubSectionBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const tones = seriesColors(3, { palette: options.palette || colors.palette, theme });
  const shell = mixHex(colors.rule, colors.muted, TONE.shell);
  const foot = mixHex(colors.muted, colors.strong, TONE.foot);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { scene, axis } = layout;
  const pieceColor = (piece) => (piece.phase === null ? shell : mixHex(tones[piece.phase], colors.surface, TONE.floor));
  return <g>
    {scene.shadows.map((points, index) => <SolidShadow key={index} points={points} kind="contact" />)}
    {scene.feet.map((faces, index) => <StyleSolid key={index} faces={faces} color={foot} treatment={paint} />)}
    <StyleSolid faces={scene.backWall} color={shell} treatment={paint} />
    {scene.bands.flatMap((band) => band.parts.map((rings, index) => (
      <StyleShape key={`${band.phase}-${index}`} points={rings[0]} holes={rings.slice(1)} color={mixHex(tones[band.phase], colors.surface, TONE.wall)} treatment={paint} radius={0} />
    )))}
    {scene.pieces.flatMap((piece) => piece.solids.map((faces, index) => (
      <StyleSolid key={`${piece.from}-${index}`} faces={faces} color={pieceColor(piece)} treatment={paint} />
    )))}
    <StyleShape points={scene.cut[0]} holes={scene.cut.slice(1)} color={prismFaceFills(shell, theme).top} treatment={paint} radius={SOLID_FACE_RADIUS} />

    {layout.guides.map((guide, index) => (
      <Connector key={index} x1={guide.from[0]} y1={guide.from[1]} x2={guide.to[0]} y2={guide.to[1]} color={colors.muted} lineWidth={1} dash="dotted" />
    ))}
    {layout.columns.map((column) => <Marker key={column.index} x={column.marker[0]} y={column.marker[1]} size="sm" color={tones[column.phase]} />)}

    <Connector x1={axis.x} y1={axis.bottom} x2={axis.x} y2={axis.top} color={colors.line} lineWidth={1} />
    {axis.ticks.map((tick) => <g key={tick.value}>
      <Connector x1={axis.x - 5} y1={tick.y} x2={axis.x} y2={tick.y} color={colors.line} lineWidth={1} />
      <TextLines textLines={tick.text} x={axis.x - 5 - 4} y={tick.y - tick.text.height / 2} anchor="end" textColor={colors.muted} />
    </g>)}
    <Connector x1={axis.ground.from} y1={axis.ground.y} x2={axis.ground.to} y2={axis.ground.y} color={colors.line} lineWidth={1} />
    {layout.columns.map((column) => <g key={column.index}>
      <Connector x1={column.x} y1={axis.ground.y} x2={column.x} y2={axis.ground.y + 5} color={colors.line} lineWidth={1} />
      <TextLines textLines={column.period} x={column.x} y={layout.periodY} anchor="middle" textColor={colors.muted} />
      <TextLines textLines={column.value} x={column.x} y={layout.valueY} anchor="middle" textColor={accentShade(tones[column.phase], theme)} />
    </g>)}
    <TextLines textLines={layout.headings.period} x={axis.x} y={layout.periodY} anchor="end" textColor={colors.body} />
    <TextLines textLines={layout.headings.value} x={axis.x} y={layout.valueY} anchor="end" textColor={colors.strong} />

    {layout.phaseMarks.map((mark) => <g key={mark.index}>
      <Bracket bracket={mark.bracket} x={mark.bracket.x} y={mark.bracket.y} lineColor={tones[mark.index]} />
      {mark.leader && <Connector x1={mark.leader.from[0]} y1={mark.leader.from[1]} x2={mark.leader.to[0]} y2={mark.leader.to[1]} color={colors.muted} lineWidth={1} />}
      <TextLines textLines={mark.caption.label} x={mark.x} y={mark.top} anchor="middle" textColor={accentShade(tones[mark.index], theme)} />
      <TextLines textLines={mark.caption.description} x={mark.x} y={mark.descriptionY} anchor="middle" textColor={colors.muted} />
    </g>)}
  </g>;
}
