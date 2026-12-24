import React from "react";
import {
  englishLabels,
  Connector, Marker, SOLID_FACE_RADIUS, StyleShape, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, evenCeil, extrusionFaces, markerExtent,
  mixHex, monotoneTangents, prismFaceFills, roundCoordinate, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// One doubling of the multiple is octave px tall; the slab recedes dx right and dy up behind its front face.
const PLOT = Object.freeze({ octave: 46, dx: 10, dy: 14, samples: 24 });
// Phase columns are at least min wide and fit their wrapped text (wrapped at text) plus inset; neighbouring slabs stop
// seam px apart so each milestone's cut face shows.
const PHASE = Object.freeze({ min: 128, text: 124, inset: 14, seam: 6, strip: 6, stripGap: 8, nameGap: 6 });
// Tick labels sit gap px left of the plot; milestone headers sit gap px above it; the end label gap px past the tip.
const AXIS = Object.freeze({ gap: 10, headerGap: 2, rowGap: 12 });
// The two alternating phase tints, as mixes of the accent toward the surface, and the lit rim on the upper edge.
const BAND = Object.freeze({ tints: [0.42, 0.62], rim: 1.25, rimOpacity: 0.85 });
const ESTIMATE = Object.freeze({ size: "sm", kind: "ring", keyGap: 6, keySpacing: 20 });

const log2 = Math.log2;

// A monotone cubic through equally spaced knots, read at any x inside them.
function monotoneCurve(xs, ys) {
  const tangents = monotoneTangents(xs, ys);
  return (x) => {
    const span = Math.min(xs.length - 2, Math.max(0, xs.findIndex((knot, index) => index && x <= knot) - 1));
    const h = xs[span + 1] - xs[span], t = (x - xs[span]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[span] + (t3 - 2 * t2 + t) * h * tangents[span] + (-2 * t3 + 3 * t2) * ys[span + 1] + (t3 - t2) * h * tangents[span + 1];
  };
}

const withoutRepeats = (points) => points.filter((point, index) => {
  const next = points[(index + 1) % points.length];
  return point[0] !== next[0] || point[1] !== next[1];
});

export function layoutConeOfUncertainty({ valueLabel, milestones, phases }, measureText, options, localize = englishLabels) {
  const { padding, gap } = styleGeometry(options), style = styleText(options);
  const values = milestones.flatMap((milestone) => [milestone.upperMultiple, milestone.lowerMultiple, ...(milestone.estimateMultiple === undefined ? [] : [milestone.estimateMultiple])]);
  const format = amountFormatter(values, { suffix: "x" }, localize.language);
  const top = Math.ceil(log2(Math.max(...values))), bottom = Math.floor(log2(Math.min(...values)));
  const exponents = Array.from({ length: top - bottom + 1 }, (_, index) => top - index);
  const tickFormat = amountFormatter(exponents.map((exponent) => 2 ** exponent), { suffix: "x" }, localize.language);
  const ticks = exponents.map((exponent) => ({ value: 2 ** exponent, text: wrapLines(tickFormat(2 ** exponent), { style: exponent === 0 ? TYPE_SCALE.smallStrong : TYPE_SCALE.small, maxWidth: 200, measureText }) }));
  const tickWidth = Math.max(...ticks.map((tick) => tick.text.width));

  const headers = milestones.map((milestone) => ({
    label: wrapLines(milestone.label, { style: TYPE_SCALE.smallStrong, maxWidth: PHASE.text, wordCap: Infinity, measureText }),
    range: wrapLines(localize("{0} to {1}", [format(milestone.lowerMultiple), format(milestone.upperMultiple)]), { style: TYPE_SCALE.small, maxWidth: PHASE.text, wordCap: Infinity, measureText }),
  }));
  const names = phases.map((phase) => wrapLines(phase, { style: style.title, maxWidth: PHASE.text, wordCap: Infinity, measureText }));
  const column = evenCeil(Math.max(PHASE.min, ...[...headers.flatMap((header) => [header.label.width, header.range.width]), ...names.map((name) => name.width)].map((width) => width + PHASE.inset)));
  const headerHeight = Math.max(...headers.map((header) => header.label.height + AXIS.headerGap + header.range.height));
  const finalLabel = wrapLines(localize("Final actual"), { style: TYPE_SCALE.smallStrong, maxWidth: 200, measureText });
  const eyebrow = wrapEyebrow(valueLabel, { maxWidth: Math.max(240, column * phases.length), wordCap: Infinity, measureText });

  const x0 = roundCoordinate(padding + Math.max(tickWidth + AXIS.gap, column / 2));
  const xs = milestones.map((_, index) => x0 + index * column), xEnd = xs.at(-1);
  const headerTop = padding + eyebrow.height + AXIS.rowGap;
  const plotTop = headerTop + headerHeight + AXIS.rowGap;
  const yOf = (value) => roundCoordinate(plotTop + PLOT.dy + (top - log2(value)) * PLOT.octave);
  const plotBottom = yOf(2 ** bottom);

  const upperAt = monotoneCurve(xs, milestones.map((milestone) => yOf(milestone.upperMultiple)));
  const lowerAt = monotoneCurve(xs, milestones.map((milestone) => yOf(milestone.lowerMultiple)));
  const project = ([u, v, z]) => [roundCoordinate(u + (1 - z) * PLOT.dx), roundCoordinate(v - (1 - z) * PLOT.dy)];
  const slices = phases.map((_, index) => {
    const from = xs[index] + (index ? PHASE.seam / 2 : 0), to = xs[index + 1] - (index < phases.length - 1 ? PHASE.seam / 2 : 0);
    const along = Array.from({ length: PLOT.samples + 1 }, (_, step) => from + ((to - from) * step) / PLOT.samples);
    const upper = along.map((x) => [roundCoordinate(x), roundCoordinate(upperAt(x))]);
    const lower = along.map((x) => [roundCoordinate(x), roundCoordinate(lowerAt(x))]);
    const ring = withoutRepeats([...upper, ...[...lower].reverse()]);
    const faces = extrusionFaces(project, [ring], 0, 1);
    const upperEdge = (x) => {
      const clamped = Math.min(to, Math.max(from, x));
      return upperAt(clamped);
    };
    const sides = faces.sides.map((side) => {
      const cx = side.points.reduce((sum, [x]) => sum + x, 0) / side.points.length, cy = side.points.reduce((sum, [, y]) => sum + y, 0) / side.points.length;
      return { points: side.points, lit: cy < upperEdge(cx) };
    });
    return { index, front: faces.top, sides, rim: upper, from: roundCoordinate(from), to: roundCoordinate(to) };
  });

  const estimates = milestones.every((milestone) => milestone.estimateMultiple !== undefined)
    ? milestones.map((milestone, index) => ({ x: xs[index], y: yOf(milestone.estimateMultiple) }))
    : [];
  const stripTop = plotBottom + AXIS.rowGap;
  const nameTop = stripTop + PHASE.strip + PHASE.nameGap;
  const namesHeight = Math.max(...names.map((name) => name.height));
  const note = wrapLines(localize("Phases shown in order, not to time scale"), { style: TYPE_SCALE.small, maxWidth: 400, measureText });
  const key = estimates.length ? wrapLines(localize("Estimate made at milestone"), { style: TYPE_SCALE.small, maxWidth: 300, measureText }) : null;
  const noteTop = nameTop + namesHeight + AXIS.rowGap;
  const markerReach = markerExtent(ESTIMATE.size, ESTIMATE.kind);

  const finalX = xEnd + PLOT.dx + AXIS.gap;
  const right = Math.max(xEnd + column / 2, finalX + finalLabel.width, xEnd + markerReach,
    x0 + note.width + (key ? ESTIMATE.keySpacing + markerReach * 2 + ESTIMATE.keyGap + key.width : 0), padding + eyebrow.width);
  return {
    width: evenCeil(right + padding), height: evenCeil(noteTop + Math.max(note.height, key ? key.height : 0) + padding),
    eyebrow: { text: eyebrow, x: padding, y: padding },
    ticks: ticks.map((tick) => ({ ...tick, y: yOf(tick.value) })), tickX: x0 - AXIS.gap, x0, xEnd, plotTop, plotBottom,
    headers: headers.map((header, index) => ({ ...header, x: xs[index], y: headerTop + headerHeight - header.label.height - AXIS.headerGap - header.range.height })),
    guides: xs.map((x) => ({ x, top: headerTop + headerHeight + AXIS.headerGap * 2, bottom: plotBottom })),
    slices, estimates, one: yOf(1), final: { text: finalLabel, x: finalX, y: roundCoordinate(yOf(1) - finalLabel.height / 2) },
    strips: slices.map((slice) => ({ x: slice.from, width: slice.to - slice.from, y: stripTop })),
    names: names.map((name, index) => ({ text: name, x: roundCoordinate((xs[index] + xs[index + 1]) / 2), y: nameTop })),
    note: { text: note, x: x0, y: noteTop },
    key: key && { text: key, markerX: roundCoordinate(x0 + note.width + ESTIMATE.keySpacing + markerReach), textX: roundCoordinate(x0 + note.width + ESTIMATE.keySpacing + markerReach * 2 + ESTIMATE.keyGap), y: noteTop, height: key.height },
  };
}

export function ConeOfUncertaintyBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const tints = BAND.tints.map((amount) => mixHex(accent, theme.colors.surface, amount));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const ink = accentShade(accent, theme);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <TextLines textLines={layout.eyebrow.text} x={layout.eyebrow.x} y={layout.eyebrow.y} textColor={theme.colors.muted} />
    {layout.ticks.map((tick) => <Connector key={tick.value} x1={layout.x0} y1={tick.y} x2={layout.xEnd + PLOT.dx} y2={tick.y} color={theme.colors.rule} lineWidth={1} />)}
    {layout.guides.map((guide) => <Connector key={guide.x} x1={guide.x} y1={guide.top} x2={guide.x} y2={guide.bottom} color={theme.colors.line} lineWidth={1} dash="dashed" />)}
    {layout.ticks.map((tick) => <TextLines key={tick.value} textLines={tick.text} x={layout.tickX} y={tick.y - tick.text.height / 2} anchor="end" textColor={tick.value === 1 ? theme.colors.strong : theme.colors.muted} />)}
    {layout.headers.map((header) => <g key={header.x}>
      <TextLines textLines={header.label} x={header.x} y={header.y} anchor="middle" textColor={theme.colors.strong} />
      <TextLines textLines={header.range} x={header.x} y={header.y + header.label.height + AXIS.headerGap} anchor="middle" textColor={theme.colors.muted} />
    </g>)}
    {layout.slices.map((slice) => {
      const fills = prismFaceFills(tints[slice.index % tints.length], theme);
      return <g key={slice.index}>
        {slice.sides.map((side, index) => <StyleShape key={index} points={side.points} color={side.lit ? fills.top : fills.right} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />)}
        <StyleShape points={slice.front} color={fills.left} treatment={paint} radius={SOLID_FACE_RADIUS} />
        {theme.mode !== "dark" && <polyline points={slice.rim.map((point) => point.join(",")).join(" ")} fill="none" stroke={theme.colors.surface} strokeOpacity={BAND.rimOpacity} strokeWidth={BAND.rim} strokeLinecap="round" strokeLinejoin="round" />}
      </g>;
    })}
    <Connector x1={layout.x0} y1={layout.one} x2={layout.xEnd} y2={layout.one} color={ink} lineWidth={2} />
    <TextLines textLines={layout.final.text} x={layout.final.x} y={layout.final.y} textColor={ink} />
    {layout.estimates.map((estimate) => <Marker key={estimate.x} x={estimate.x} y={estimate.y} size={ESTIMATE.size} kind={ESTIMATE.kind} color={ink} />)}
    {layout.strips.map((strip, index) => <Surface key={strip.x} x={strip.x} y={strip.y} width={strip.width} height={PHASE.strip} radius={PHASE.strip / 2} fill={tints[index % tints.length]} border={false} finish="flat" />)}
    {layout.names.map((name) => <TextLines key={name.x} textLines={name.text} x={name.x} y={name.y} anchor="middle" textColor={theme.colors.strong} />)}
    <TextLines textLines={layout.note.text} x={layout.note.x} y={layout.note.y} textColor={theme.colors.muted} />
    {layout.key && <g>
      <Marker x={layout.key.markerX} y={roundCoordinate(layout.key.y + layout.key.height / 2)} size={ESTIMATE.size} kind={ESTIMATE.kind} color={ink} />
      <TextLines textLines={layout.key.text} x={layout.key.textX} y={layout.key.y} textColor={theme.colors.muted} />
    </g>}
  </g>;
}
