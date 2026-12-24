import React from "react";
import {
  englishLabels,
  Connector, Marker, StyleShape, StyleSolid, TYPE_SCALE, TextFitError, TextLines, accentShade, amountFormatter, boxFaces, evenCeil, extrusionFaces, markerExtent,
  mixHex, paletteColor, roundCoordinate, styleGeometry, styleText, useTheme, valueScale, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// The view: an oblique projection that keeps the paper's plane (v = 0) undistorted, with depth (v, toward the viewer)
// running left by skewX and down by skewY page pixels per unit, so the drum's top and right sides show.
const VIEW = Object.freeze({ skewX: 0.3, skewY: 0.3 });
// The drum: its radius, how far each flange overhangs it, each flange's and the foot's height, the foot's radius share,
// the spindle knob's radius and height, and the samples round each circle.
const DRUM = Object.freeze({ radius: 64, overhang: 5, flange: 8, foot: 12, footShare: 0.55, knob: 9, knobHeight: 8, segments: 48 });
// The base under the drum and the stylus post: its height and margin past them.
const BED = Object.freeze({ height: 14, margin: 16 });
// The stylus: the post's distance right of the drum and in front of the paper, its radius, the pivot cap's radius and
// height, and the arm's thickness and half-widths at the pivot and the pen tip.
const STYLUS = Object.freeze({ right: 24, front: 34, post: 5, cap: 8, capHeight: 7, thickness: 4, pivotWidth: 3.5, tipWidth: 1 });
// The paper strip: its inner margin, the gap under the header and above the plot, and the trace's plot width.
const PAPER = Object.freeze({ inset: 12, header: 10, plotGap: 16, plotWidth: 560, periodGap: 8, scaleGap: 8 });
// The trace: the least amplitude in px of the scale's top tick, the gap between tick labels and the stroke width.
const TRACE = Object.freeze({ amplitude: 72, tickGap: 6, width: 1.75 });
// Event labels: wrap width, gap between label rows and between neighbours, the leader's clearance from its label, how
// far an off-centre label's edge sits past its leader, and the most rows.
const EVENT = Object.freeze({ maxWidth: 150, rowGap: 8, gap: 12, clearance: 4, offset: 10, rows: 3, marker: "sm" });
// Period labels: the least gap between neighbouring labels.
const PERIOD = Object.freeze({ gap: 10 });
// Materials: paper is warm off-white, its grid a quiet warm rule; the drum, bed and stylus are slate metal.
const MATERIAL = Object.freeze({ paper: 0.9, grid: 0.6, metal: 0.4, arm: 0.25 });
const NOTE = "Each reading swings this far either side of the centre line";

const obliqueProjection = (x, y) => ([u, v, z]) => [roundCoordinate(x + u - VIEW.skewX * v), roundCoordinate(y + VIEW.skewY * v - z)];

// The silhouette angle of an upright circle under the view: the front half runs from it to it plus half a turn.
const SILHOUETTE = Math.atan(-VIEW.skewX);

function circlePoint([u, v], radius, angle) {
  return [u + radius * Math.cos(angle), v + radius * Math.sin(angle)];
}

// The visible faces of an upright cylinder under the oblique view: its top and one round side spanning the silhouette.
function cylinder(project, [u, v, z], radius, height) {
  const ring = Array.from({ length: DRUM.segments }, (_, index) => (index * 2 * Math.PI) / DRUM.segments);
  const front = Array.from({ length: DRUM.segments / 2 + 1 }, (_, index) => SILHOUETTE + (index * 2 * Math.PI) / DRUM.segments);
  const at = (angle, level) => project([...circlePoint([u, v], radius, angle), level]);
  return {
    top: ring.map((angle) => at(angle, z + height)),
    sides: [{ facing: "round", points: [...front.map((angle) => at(angle, z)), ...[...front].reverse().map((angle) => at(angle, z + height))] }],
  };
}

// Places each event label in a row above the plot, centred on its leader or shifted to either side, so that no two
// labels in a row overlap and no leader crosses a label in a lower row. Searches every placement and keeps the one with
// the fewest rows, then the fewest shifted labels.
function placeEventLabels(events, { left, right }) {
  const candidates = (event) => [0, -1, 1].map((shift) => {
    const width = event.width, start = shift === 0 ? event.x - width / 2 : shift < 0 ? event.x + EVENT.offset - width : event.x - EVENT.offset;
    const clamped = Math.min(Math.max(start, left), right - width);
    return { shift, left: clamped, right: clamped + width };
  }).filter((box) => box.left <= event.x - EVENT.clearance && box.right >= event.x + EVENT.clearance);
  const options = events.map(candidates);
  let best = null;
  const search = (index, placed) => {
    if (index === events.length) {
      const score = Math.max(...placed.map((label) => label.row)) * 100 + placed.filter((label) => label.shift !== 0).length;
      if (!best || score < best.score) best = { score, placed };
      return;
    }
    const x = events[index].x;
    for (let row = 0; row < EVENT.rows; row++) {
      for (const box of options[index]) {
        const clear = placed.every((other) => {
          if (other.row === row) return box.left >= other.right + EVENT.gap || box.right <= other.left - EVENT.gap;
          if (other.row < row) return x < other.left - EVENT.clearance || x > other.right + EVENT.clearance;
          return other.x < box.left - EVENT.clearance || other.x > box.right + EVENT.clearance;
        });
        if (clear) search(index + 1, [...placed, { ...box, row, x }]);
      }
    }
  };
  search(0, []);
  return best?.placed;
}

// Every k-th period label, the smallest k whose measured labels clear each other; labels past the paper's end are left out.
function periodLabelStep(widths, pitch) {
  for (let step = 1; step < widths.length; step++) {
    const fits = widths.every((width, index) => index % step !== 0 || index + step >= widths.length || step * pitch >= (width + widths[index + step]) / 2 + PERIOD.gap);
    if (fits) return step;
  }
  return widths.length;
}

export function layoutSeismograph({ categories, values, valueLabel, events, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const format = amountFormatter(values, { prefix, suffix }, localize.language);
  const scale = valueScale([0, ...values], { ticks: 3 });
  const tickTexts = scale.ticks.map((tick) => wrapLines(format(tick), { style: TYPE_SCALE.small, maxWidth: 80, measureText }));
  const amplitude = Math.ceil(Math.max(TRACE.amplitude, scale.minimumLength(tickTexts.map((text) => text.height), TRACE.tickGap)));
  const gutter = Math.ceil(Math.max(...tickTexts.map((text) => text.width))) + PAPER.scaleGap;
  const plotLeft = PAPER.inset + gutter;
  const measuredEvents = events.map((event) => {
    const label = wrapLines(event.label, { style: style.title, maxWidth: EVENT.maxWidth, wordCap: Infinity, measureText });
    const description = event.description ? wrapLines(event.description, { style: TYPE_SCALE.small, maxWidth: EVENT.maxWidth, wordCap: Infinity, measureText }) : null;
    const index = categories.indexOf(event.position);
    const width = Math.ceil(Math.max(EVENT.clearance * 2, label.width, description?.width ?? 0));
    return { label, description, index, width, height: label.height + (description?.height ?? 0) };
  });
  const widestEvent = Math.max(...measuredEvents.map((event) => event.width));
  const clearWidth = categories.length * (widestEvent + EVENT.gap);
  let plotWidth = PAPER.plotWidth, pitch, plotRight, length, eventTexts, placed;
  do {
    pitch = plotWidth / categories.length;
    plotRight = plotLeft + plotWidth;
    eventTexts = measuredEvents.map((event) => ({ ...event, x: plotLeft + (event.index + 0.25) * pitch }));
    const lastPeak = eventTexts.at(-1).x;
    length = Math.max(plotRight, Math.ceil(lastPeak + PAPER.inset + EVENT.clearance));
    placed = placeEventLabels(eventTexts, { left: PAPER.inset, right: length - PAPER.inset });
    if (!placed && plotWidth >= clearWidth) throw new TextFitError("The paper has no clear position for its event labels");
    plotWidth = Math.min(clearWidth, Math.ceil(plotWidth * 1.2));
  } while (!placed);

  const eyebrow = wrapEyebrow(valueLabel, { maxWidth: (plotRight - plotLeft) / 2, wordCap: Infinity, measureText });
  const note = wrapLines(localize(NOTE), { style: TYPE_SCALE.small, maxWidth: length - 2 * PAPER.inset - eyebrow.width - EVENT.gap, measureText });
  const header = Math.max(eyebrow.height, note.height);
  const rows = Math.max(...placed.map((label) => label.row)) + 1;
  const rowHeight = Math.max(...eventTexts.map((text) => text.height));
  const rowsTop = PAPER.inset + header + PAPER.header;
  const rowTop = (row) => rowsTop + (rows - 1 - row) * (rowHeight + EVENT.rowGap);
  const plotTop = rowsTop + rows * rowHeight + (rows - 1) * EVENT.rowGap + PAPER.plotGap;
  const centre = plotTop + amplitude;
  const swing = (amount) => amplitude * scale.position(amount);

  const periodTexts = categories.map((category) => wrapLines(category, { style: TYPE_SCALE.small, maxWidth: 80, measureText }));
  const step = periodLabelStep(periodTexts.map((text) => text.width), pitch);
  const periodY = centre + amplitude + PAPER.periodGap;
  const periods = periodTexts.flatMap((text, index) => {
    const x = plotLeft + (index + 0.5) * pitch;
    return index % step === 0 && x + text.width / 2 <= length - PAPER.inset / 2 ? [{ text, x: roundCoordinate(x) }] : [];
  });
  const height = Math.ceil(periodY + Math.max(...periodTexts.map((text) => text.height)) + PAPER.inset);

  const trace = [[plotLeft, centre], ...values.flatMap((amount, index) => {
    const x = plotLeft + index * pitch;
    return [[x + pitch / 4, centre - swing(amount)], [x + (3 * pitch) / 4, centre + swing(amount)]];
  }), [plotRight, centre]].map((point) => point.map(roundCoordinate));
  const grid = {
    columns: Array.from({ length: categories.length + 1 }, (_, index) => roundCoordinate(plotLeft + index * pitch)),
    rows: scale.ticks.flatMap((tick) => (tick === 0 ? [centre] : [centre - swing(tick), centre + swing(tick)])).map(roundCoordinate),
  };
  const ticks = scale.ticks.flatMap((tick, index) => (tick === 0 ? [{ text: tickTexts[index], y: centre }] : [-1, 1].map((sign) => ({ text: tickTexts[index], y: centre + sign * swing(tick) }))))
    .map((tick) => ({ ...tick, y: roundCoordinate(tick.y - tick.text.height / 2) }));
  const pins = placed.map((label, order) => {
    const text = eventTexts[order], amount = values[text.index], top = rowTop(label.row);
    const peak = [roundCoordinate(text.x), roundCoordinate(centre - swing(amount))];
    return {
      text, peak, labelX: roundCoordinate((label.left + label.right) / 2), labelY: roundCoordinate(top),
      leader: [roundCoordinate(text.x), roundCoordinate(top + text.height + EVENT.clearance), roundCoordinate(peak[1] - markerExtent(EVENT.marker))],
    };
  });

  // The drum stands with its front on the paper's plane where the strip leaves it; the stylus writes at that point.
  const footHeight = DRUM.foot + DRUM.flange;
  const paperBottom = BED.height + footHeight, paperTop = paperBottom + height, penZ = paperTop - centre;
  const drum = [length, -DRUM.radius], post = [length + DRUM.radius + STYLUS.right, STYLUS.front];
  const sceneAt = (project) => {
    const arc = (radius, from, to, count, level) => Array.from({ length: count + 1 }, (_, index) => project([...circlePoint(drum, radius, from + ((to - from) * index) / count), level]));
    const wrapAngles = Array.from({ length: Math.floor(((Math.PI / 2 - SILHOUETTE) * DRUM.radius) / pitch) }, (_, index) => Math.PI / 2 - ((index + 1) * pitch) / DRUM.radius);
    const toward = [length - post[0], -post[1]], reach = Math.hypot(...toward), along = toward.map((part) => part / reach), across = [-along[1], along[0]];
    const tip = [length, 0.5];
    const arm = [
      [post[0] + across[0] * STYLUS.pivotWidth, post[1] + across[1] * STYLUS.pivotWidth], [tip[0] + across[0] * STYLUS.tipWidth, tip[1] + across[1] * STYLUS.tipWidth],
      [tip[0] - across[0] * STYLUS.tipWidth, tip[1] - across[1] * STYLUS.tipWidth], [post[0] - across[0] * STYLUS.pivotWidth, post[1] - across[1] * STYLUS.pivotWidth],
    ];
    const bedFrom = [drum[0] - DRUM.radius - DRUM.overhang - BED.margin, drum[1] - DRUM.radius - DRUM.overhang - BED.margin];
    const bedTo = [post[0] + STYLUS.cap + BED.margin, post[1] + STYLUS.cap + BED.margin];
    return {
      bed: boxFaces(project, [...bedFrom, 0], [bedTo[0] - bedFrom[0], bedTo[1] - bedFrom[1], BED.height]),
      foot: cylinder(project, [...drum, BED.height], DRUM.radius * DRUM.footShare, DRUM.foot),
      lowerFlange: cylinder(project, [...drum, paperBottom - DRUM.flange], DRUM.radius + DRUM.overhang, DRUM.flange),
      body: cylinder(project, [...drum, paperBottom], DRUM.radius, height),
      upperFlange: cylinder(project, [...drum, paperTop], DRUM.radius + DRUM.overhang, DRUM.flange),
      knob: cylinder(project, [...drum, paperTop + DRUM.flange], DRUM.knob, DRUM.knobHeight),
      wrapColumns: wrapAngles.map((angle) => [paperBottom, paperTop].map((level) => project([...circlePoint(drum, DRUM.radius, angle), level]))),
      wrapRows: grid.rows.map((y) => arc(DRUM.radius, Math.PI / 2, SILHOUETTE, 12, paperTop - y)),
      post: cylinder(project, [...post, BED.height], STYLUS.post, penZ - BED.height),
      cap: cylinder(project, [...post, penZ - STYLUS.capHeight / 2], STYLUS.cap, STYLUS.capHeight),
      arm: extrusionFaces(project, [arm], penZ - STYLUS.thickness / 2, STYLUS.thickness),
      paper: [[0, 0, paperTop], [length, 0, paperTop], [length, 0, paperBottom], [0, 0, paperBottom]].map(project),
    };
  };
  const extent = (scene) => {
    const points = [scene.bed.top, scene.bed.left, scene.bed.right, scene.upperFlange.top, scene.knob.top, scene.paper, ...[scene.lowerFlange, scene.upperFlange, scene.knob, scene.cap].map((part) => part.sides[0].points)].flat();
    return { minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)) };
  };
  const draft = extent(sceneAt(obliqueProjection(0, 0)));
  const scene = sceneAt(obliqueProjection(padding - draft.minX, padding - draft.minY));
  const bounds = extent(scene);
  return {
    width: evenCeil(bounds.maxX + padding), height: evenCeil(bounds.maxY + padding),
    scene, origin: scene.paper[0], length, paperHeight: height,
    eyebrow: { textLines: eyebrow, x: PAPER.inset, y: PAPER.inset },
    note: { textLines: note, x: roundCoordinate(length - PAPER.inset), y: PAPER.inset },
    plotLeft, centre: roundCoordinate(centre), amplitude, grid, trace, ticks, tickX: roundCoordinate(plotLeft - PAPER.scaleGap), periods, periodY: roundCoordinate(periodY), pins,
  };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

function PaperMarks({ layout, accent }) {
  const theme = useTheme(), { colors } = theme;
  const rule = mixHex(paletteColor("amber"), colors.backdrop, MATERIAL.grid);
  const top = layout.centre - layout.amplitude, bottom = layout.centre + layout.amplitude;
  const ink = accentShade(accent, theme);
  return <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
    {layout.grid.columns.map((x) => <line key={x} x1={x} y1={top} x2={x} y2={bottom} stroke={rule} strokeWidth={0.75} />)}
    {layout.grid.rows.map((y) => <line key={y} x1={layout.plotLeft} y1={y} x2={layout.length} y2={y} stroke={rule} strokeWidth={y === layout.centre ? 1.25 : 0.75} />)}
    <TextLines {...layout.eyebrow} textColor={colors.muted} />
    <TextLines {...layout.note} anchor="end" textColor={colors.muted} />
    {layout.ticks.map((tick, index) => <TextLines key={index} textLines={tick.text} x={layout.tickX} y={tick.y} anchor="end" textColor={colors.muted} />)}
    {layout.periods.map((period) => <TextLines key={period.x} textLines={period.text} x={period.x} y={layout.periodY} anchor="middle" textColor={colors.muted} />)}
    <polyline points={pointList(layout.trace)} fill="none" stroke={ink} strokeWidth={TRACE.width} strokeLinejoin="round" strokeLinecap="round" />
    {layout.pins.map((pin) => <g key={pin.peak[0]}>
      <Connector x1={pin.leader[0]} y1={pin.leader[1]} x2={pin.leader[0]} y2={pin.leader[2]} color={colors.muted} lineWidth={1} />
      <Marker x={pin.peak[0]} y={pin.peak[1]} size={EVENT.marker} color={accent} />
      <TextLines textLines={pin.text.label} x={pin.labelX} y={pin.labelY} anchor="middle" textColor={colors.strong} />
      {pin.text.description && <TextLines textLines={pin.text.description} x={pin.labelX} y={pin.labelY + pin.text.label.height} anchor="middle" textColor={colors.muted} />}
    </g>)}
  </g>;
}

export function SeismographBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const paper = mixHex(paletteColor("amber"), colors.surface, MATERIAL.paper);
  const metal = mixHex(paletteColor("slate"), colors.surface, MATERIAL.metal);
  const arm = mixHex(paletteColor("slate"), colors.strong, MATERIAL.arm);
  const rule = mixHex(paletteColor("amber"), paper, MATERIAL.grid);
  const { scene } = layout;
  return <g>
    <StyleSolid faces={scene.bed} color={metal} treatment={paint} />
    <StyleSolid faces={scene.foot} color={metal} treatment={paint} />
    <StyleSolid faces={scene.lowerFlange} color={metal} treatment={paint} />
    <StyleShape points={scene.body.sides[0].points} color={paper} treatment={paint} radius={0} light="round" />
    {scene.wrapColumns.map(([from, to], index) => <line key={index} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={rule} strokeWidth={0.75} />)}
    {scene.wrapRows.map((points, index) => <polyline key={index} points={pointList(points)} fill="none" stroke={rule} strokeWidth={0.75} />)}
    <StyleShape points={scene.paper} color={paper} treatment={paint} radius={0}>
      <PaperMarks layout={layout} accent={accent} />
    </StyleShape>
    <polygon points={pointList(scene.paper)} fill="none" stroke={colors.edge} strokeWidth={1} />
    <StyleSolid faces={scene.upperFlange} color={metal} treatment={paint} />
    <StyleSolid faces={scene.knob} color={metal} treatment={paint} />
    <StyleSolid faces={scene.post} color={metal} treatment={paint} />
    <StyleSolid faces={scene.cap} color={arm} treatment={paint} />
    <StyleSolid faces={scene.arm} color={arm} treatment={paint} />
  </g>;
}
