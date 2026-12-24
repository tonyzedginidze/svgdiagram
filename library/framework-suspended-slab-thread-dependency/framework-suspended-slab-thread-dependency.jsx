import React from "react";
import {
  englishLabels,
  LINE_WIDTHS, Connector, Pill, SOLID_FACE_RADIUS, STATUS_TONES, StyleShape, StyleSolid, TYPE_SCALE, TextLines, accentShade, amountFormatter, cylinderFaces, evenCeil,
  extrusionFaces, measurePill, mixHex, prismFaceFills, roundCoordinate, shareTexts, styleGeometry, styleText, sumAmounts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

export const SUPPORT_STATUSES = Object.freeze(["held", "at risk", "lost"]);
const STATUS = Object.freeze({ held: { label: "Held", tone: "neutral" }, "at risk": { label: "At risk", tone: "warning" }, lost: { label: "Lost", tone: "negative" } });
const CONCENTRATION = "Concentration risk";

// One unit of depth toward the viewer moves the page across px left and down px down, so the slab's top and right end show.
const VIEW = Object.freeze({ across: 0.42, down: 0.3 });
// The slab: thickness tall and depth deep, its name inset from the front face's edges, its color mixed pastel toward the surface.
const SLAB = Object.freeze({ thickness: 56, depth: 120, inset: 9, lineGap: 2, pastel: 0.35 });
// A thread with a 100% share would be full px wide; the beam hangs drop above the slab's highest corner; a lost thread
// keeps snap of its length below the beam and a tuft px stub on the slab.
const THREAD = Object.freeze({ full: 90, drop: 130, snap: 0.42, tuft: 14 });
// A frayed end splits into one strand per perStrand px of width (min to max), splaying spread times wider and reaching
// reach px plus widthShare of the width past the cut, each stroke between the stroke bounds.
const FRAY = Object.freeze({ min: 3, max: 9, perStrand: 3.2, reach: 7, widthShare: 0.4, spread: 1.7, stroke: [0.8, 2] });
// An at-risk thread sheds pairs of loose strands on each side, bulging bulge px over span px, gap px apart.
const LOOSE = Object.freeze({ bulge: 6, span: 14, pairs: 2, gap: 7, stroke: 1.2 });
// The I-beam: flanges flange px across the depth and flangeThick thick, a web thick, height tall, reaching overhang
// past the slab's ends.
const BEAM = Object.freeze({ flange: 52, flangeThick: 7, web: 9, height: 32, overhang: 26 });
// The slab dips toward the side lost threads leave weaker: perShift degrees per half slab of support-centre shift, at most max.
const TILT = Object.freeze({ perShift: 16, max: 8 });
// Label columns: text wide, gap apart; lines lineGap apart, pills pillGap below; a leader leaves leaderGap below the
// column and drops at least leader px to the beam's top, ending in a dot.
const LABEL = Object.freeze({ text: 112, gap: 16, lineGap: 2, pillGap: 5, leaderGap: 4, leader: 18, dot: 2.5, pill: "sm" });
// The scale note under the slab, at most width wide.
const NOTE = Object.freeze({ gap: 20, width: 560 });

const projection = (x, y) => ([u, v, z]) => [roundCoordinate(x + u - v * VIEW.across), roundCoordinate(y + v * VIEW.down - z)];
const clamp = (value, [low, high]) => Math.min(high, Math.max(low, value));
const boundsOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

// The tilt that the lost threads cause: how far the centre of the remaining support moved from the centre of all
// support, as a share of half the slab; the slab's weaker end drops. Schematic, and level when nothing is lost.
function tiltOf(supports, positions, halfLength) {
  const centre = (members) => members.reduce((sum, index) => sum + supports[index].value * positions[index], 0) / sumAmounts(members.map((index) => supports[index].value));
  const all = supports.map((_, index) => index), remaining = all.filter((index) => supports[index].status !== "lost");
  const shift = (centre(remaining) - centre(all)) / halfLength;
  return (Math.sign(shift) * Math.min(TILT.max, Math.abs(shift) * TILT.perShift) * Math.PI) / 180;
}

// Strands splaying from the cut end of a thread centred at [x, y], toward direction (1 down the page, -1 up).
function frayStrands([x, y], radius, direction) {
  const count = clamp(Math.round((2 * radius) / FRAY.perStrand) + 2, [FRAY.min, FRAY.max]);
  const width = clamp((2 * radius) / count, FRAY.stroke);
  return Array.from({ length: count }, (_, index) => {
    const offset = -radius + (2 * radius * (index + 0.5)) / count, reach = FRAY.reach + 2 * radius * FRAY.widthShare + (index % 3) * 3;
    const start = [x + offset, y], control = [x + offset, y + direction * reach * 0.55], end = [x + offset * FRAY.spread, y + direction * reach];
    return { width, points: [start, control, end].map((point) => point.map(roundCoordinate)) };
  });
}

// Loose strands peeling off both sides of a thread at [x, y], radius wide.
function looseStrands([x, y], radius) {
  return [-1, 1].flatMap((side) => Array.from({ length: LOOSE.pairs }, (_, index) => {
    const middle = y + (index - (LOOSE.pairs - 1) / 2) * LOOSE.gap * 2;
    const start = [x + side * radius * 0.6, middle - LOOSE.span / 2], control = [x + side * (radius + 2 * LOOSE.bulge), middle], end = [x + side * radius * 0.6, middle + LOOSE.span / 2];
    return { width: LOOSE.stroke, points: [start, control, end].map((point) => point.map(roundCoordinate)) };
  }));
}

// The beam's I-shaped cross-section in [v, z], centred on depth centre, its underside at bottom.
function beamProfile(centre, bottom) {
  const flange = BEAM.flange / 2, web = BEAM.web / 2, top = bottom + BEAM.height, thick = BEAM.flangeThick;
  return [
    [centre - flange, bottom], [centre + flange, bottom], [centre + flange, bottom + thick], [centre + web, bottom + thick], [centre + web, top - thick], [centre + flange, top - thick],
    [centre + flange, top], [centre - flange, top], [centre - flange, top - thick], [centre - web, top - thick], [centre - web, bottom + thick], [centre - flange, bottom + thick],
  ];
}

function measureColumn(support, index, { figures, shares, heaviest, style, measureText }, localize) {
  const wrap = (text, textStyle) => wrapLines(text, { style: textStyle, maxWidth: LABEL.text, wordCap: Infinity, measureText });
  const title = wrap(support.label, style.title), figure = wrap(`${figures[index]} · ${shares[index]}`, TYPE_SCALE.smallStrong);
  const pills = [measurePill(localize(STATUS[support.status].label), { size: LABEL.pill, measureText }), ...(index === heaviest ? [measurePill(localize(CONCENTRATION), { size: LABEL.pill, measureText })] : [])];
  const width = Math.ceil(Math.max(title.width, figure.width, ...pills.map((pill) => pill.width)));
  const height = title.height + LABEL.lineGap + figure.height + pills.reduce((sum, pill) => sum + LABEL.pillGap + pill.height, 0);
  return { title, figure, pills, width, height };
}

// Everything the drawing places under one projection origin: slab, threads, beam, label columns and the note.
function sceneAt(project, { supports, shares, columns, slabText, thickness, note, pitch, tilt }) {
  const length = supports.length * pitch, half = length / 2, thick = thickness / 2, depth = SLAB.depth, middle = depth / 2;
  const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
  const corner = (a, b, v) => project([a * cos - b * sin, v, a * sin + b * cos]);
  const slab = {
    top: [corner(-half, thick, depth), corner(half, thick, depth), corner(half, thick, 0), corner(-half, thick, 0)],
    left: [corner(-half, -thick, depth), corner(half, -thick, depth), corner(half, thick, depth), corner(-half, thick, depth)],
    right: [corner(half, -thick, depth), corner(half, -thick, 0), corner(half, thick, 0), corner(half, thick, depth)],
  };
  const topAt = (u) => ((u + thick * sin) / cos) * sin + thick * cos;
  const beamBottom = Math.max(topAt(-half), topAt(half)) + THREAD.drop;

  const threads = supports.map((support, index) => {
    const u = -half + pitch * (index + 0.5), radius = (shares[index] * THREAD.full) / 2, base = topAt(u), reach = beamBottom - base;
    const pieces = support.status === "lost"
      ? [{ z: base, height: THREAD.tuft, cut: -1 }, { z: beamBottom - reach * THREAD.snap, height: reach * THREAD.snap, cut: 1 }]
      : [{ z: base, height: reach }];
    const strands = [
      ...pieces.filter((piece) => piece.cut).flatMap((piece) => frayStrands(project([u, middle, piece.cut < 0 ? piece.z + piece.height : piece.z]), radius, piece.cut)),
      ...(support.status === "at risk" ? looseStrands(project([u, middle, base + reach / 2]), radius) : []),
    ];
    return { index, status: support.status, faces: pieces.map((piece) => cylinderFaces(project, [u, middle, piece.z], radius, piece.height)), strands, u };
  });

  const beamView = ([a, b, h]) => project([h, a, b]);
  const beam = extrusionFaces(beamView, [beamProfile(middle, beamBottom)], -half - BEAM.overhang, length + 2 * BEAM.overhang);
  const beamBack = project([0, middle - BEAM.flange / 2, beamBottom + BEAM.height])[1];
  const labelBottom = beamBack - LABEL.leader;
  const labels = threads.map((thread) => {
    const column = columns[thread.index], [x, y] = project([thread.u, middle, beamBottom + BEAM.height]);
    return { index: thread.index, column, x, top: roundCoordinate(labelBottom - column.height), from: [x, roundCoordinate(labelBottom + LABEL.leaderGap)], to: [x, y] };
  });

  const [frontX, frontY] = project([0, depth, 0]);
  const slabPoints = [...slab.top, ...slab.left, ...slab.right];
  const solid = boundsOf([
    ...slabPoints, ...beam.top, ...beam.sides.flatMap((side) => side.points),
    ...threads.flatMap((thread) => [...thread.faces.flatMap((face) => [...face.top, ...face.sides[0].points]), ...thread.strands.flatMap((strand) => strand.points)]),
  ]);
  const noteTop = Math.max(...slabPoints.map(([, y]) => y)) + NOTE.gap;
  const boxes = [
    ...labels.map((label) => [[label.x - label.column.width / 2, label.top], [label.x + label.column.width / 2, label.top + label.column.height]]).flat(),
    [frontX - note.width / 2, noteTop], [frontX + note.width / 2, noteTop + note.height],
  ];
  return {
    slab, slabLabel: { x: frontX, y: frontY, rotate: roundCoordinate((-tilt * 180) / Math.PI), text: slabText }, threads, beam, labels,
    note: { text: note, x: frontX, y: roundCoordinate(noteTop) }, bounds: boundsOf([[solid.minX, solid.minY], [solid.maxX, solid.maxY], ...boxes]),
  };
}

export function layoutSuspendedSlab({ subject, supports, valueLabel, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const values = supports.map((support) => support.value), total = sumAmounts(values);
  const format = amountFormatter([...values, total], { prefix, suffix }, localize.language);
  const shares = values.map((value) => value / total), shareLabels = shareTexts(values, localize.language);
  const remaining = supports.map((support, index) => index).filter((index) => supports[index].status !== "lost");
  const lost = supports.map((support, index) => index).filter((index) => supports[index].status === "lost");
  const peak = Math.max(...remaining.map((index) => values[index])), peaks = remaining.filter((index) => values[index] === peak);
  const heaviest = peaks.length === 1 ? peaks[0] : undefined;
  const columns = supports.map((support, index) => measureColumn(support, index, { figures: values.map(format), shares: shareLabels, heaviest, style, measureText }, localize));
  const pitch = evenCeil(Math.max(...columns.map((column) => column.width), ...shares.map((share) => share * THREAD.full)) + LABEL.gap);
  const length = supports.length * pitch;

  const held = sumAmounts(remaining.map((index) => values[index])), gone = lost.length ? sumAmounts(lost.map((index) => values[index])) : 0;
  const slabTitle = wrapLines(subject.title, { style: style.title, maxWidth: length - 2 * SLAB.inset, wordCap: Infinity, measureText });
  const slabShare = wrapLines(localize("Still held: {0}", [shareTexts([held, gone], localize.language)[0]]), { style: TYPE_SCALE.small, maxWidth: length - 2 * SLAB.inset, wordCap: Infinity, measureText });
  const slabText = { title: slabTitle, share: slabShare, height: slabTitle.height + SLAB.lineGap + slabShare.height };
  const thickness = evenCeil(Math.max(SLAB.thickness, slabText.height + 2 * SLAB.inset));

  const noteText = localize("{0}: {1} in all. Thread width is each support's share, to scale.{2} The tilt is schematic: the slab dips toward the side its lost threads leave weaker.", [valueLabel, format(total), heaviest === undefined ? "" : localize(" {0} marks the largest remaining share.", [localize(CONCENTRATION)])]);
  const note = wrapLines(noteText, { style: TYPE_SCALE.small, maxWidth: Math.min(NOTE.width, length), measureText });
  const positions = supports.map((_, index) => -length / 2 + pitch * (index + 0.5));
  const tilt = tiltOf(supports, positions, length / 2);
  const scene = { supports, shares, columns, slabText, thickness, note, pitch, tilt };

  const draft = sceneAt(projection(0, 0), scene).bounds;
  const placed = sceneAt(projection(Math.ceil(padding - draft.minX), Math.ceil(padding - draft.minY)), scene);
  return { ...placed, heaviest, width: evenCeil(placed.bounds.maxX + padding), height: evenCeil(placed.bounds.maxY + padding) };
}

const strandPath = ({ points: [start, control, end] }) => `M${start.join(" ")} Q${control.join(" ")} ${end.join(" ")}`;

export function SuspendedSlabBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const toneOf = (status) => STATUS_TONES[STATUS[status].tone];
  const beamFills = prismFaceFills(mixHex(theme.colors.muted, theme.colors.surface, 0.45), theme);
  const { slabLabel } = layout, labelTop = slabLabel.y - slabLabel.text.height / 2;
  return <g>
    <StyleSolid faces={layout.slab} color={mixHex(accent, theme.colors.surface, SLAB.pastel)} treatment={paint} labels={{
      left: <g transform={`rotate(${slabLabel.rotate} ${slabLabel.x} ${slabLabel.y})`}>
        <TextLines textLines={slabLabel.text.title} x={slabLabel.x} y={labelTop} anchor="middle" />
        <TextLines textLines={slabLabel.text.share} x={slabLabel.x} y={labelTop + slabLabel.text.title.height + SLAB.lineGap} anchor="middle" />
      </g>,
    }} />
    {layout.threads.map((thread) => {
      const tone = toneOf(thread.status), fills = prismFaceFills(tone, theme);
      return <g key={thread.index}>
        {thread.faces.map((faces, index) => <StyleSolid key={index} faces={faces} color={tone} treatment={paint} />)}
        {thread.strands.map((strand, index) => <path key={index} d={strandPath(strand)} fill="none" stroke={fills.right} strokeWidth={strand.width} strokeLinecap="round" />)}
      </g>;
    })}
    {layout.beam.sides.map((side, index) => <StyleShape key={index} points={side.points} color={side.facing === "left" ? beamFills.top : beamFills.left} treatment={paint} radius={SOLID_FACE_RADIUS} light={side.facing === "left" ? undefined : "upright"} />)}
    <StyleShape points={layout.beam.top} color={beamFills.right} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />
    {layout.labels.map((label) => <g key={label.index}>
      <Connector x1={label.from[0]} y1={label.from[1]} x2={label.to[0]} y2={label.to[1]} color={theme.colors.muted} lineWidth={LINE_WIDTHS.hairline} />
      <circle cx={label.to[0]} cy={label.to[1]} r={LABEL.dot} fill={theme.colors.muted} />
    </g>)}
    {layout.labels.map((label) => {
      const { column, x } = label, figureY = label.top + column.title.height + LABEL.lineGap;
      let pillY = figureY + column.figure.height;
      return <g key={label.index}>
        <TextLines textLines={column.title} x={x} y={label.top} anchor="middle" textColor={theme.colors.strong} />
        <TextLines textLines={column.figure} x={x} y={figureY} anchor="middle" textColor={label.index === layout.heaviest ? accentShade(accent, theme) : theme.colors.muted} />
        {column.pills.map((pill, index) => {
          pillY += LABEL.pillGap;
          const y = pillY;
          pillY += pill.height;
          const concentration = index === 1;
          return <Pill key={index} pill={pill} x={roundCoordinate(x - pill.width / 2)} y={roundCoordinate(y)} variant={concentration ? "solid" : "tint"} color={concentration ? accent : toneOf(layout.threads[label.index].status)} />;
        })}
      </g>;
    })}
    <TextLines textLines={layout.note.text} x={layout.note.x} y={layout.note.y} anchor="middle" textColor={theme.colors.muted} />
  </g>;
}
