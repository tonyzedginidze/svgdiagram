import React from "react";
import {
  englishLabels,
  Badge, Surface, TYPE_SCALE, TextLines, amountFormatter, badgeDimensions, evenCeil, measureLines, mixHex, offsetBand, roundCoordinate, roundedPolygonPath, roundedRectPath,
  scopedId, seriesColors, shareTexts, sharesOf, styleText, sumAmounts, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The panel the strands braid on: its inset around everything drawn. Crossing gaps are painted in its color.
const PANEL = Object.freeze({ padding: 20 });
// An input's head: inset before the badge, badge-to-text gap, text column cap and long-word cap, vertical inset, gap
// between stacked heads, gap from the text to the share column, gap from title to description.
const HEAD = Object.freeze({ padX: 9, gap: 10, textMax: 176, padY: 10, laneGap: 14, valueGap: 14, textGap: 2 });
const BADGE_SIZE = "md";
// How far each head necks down to its strand's width.
const NECK = Object.freeze({ length: 44 });
// Strand widths: the width each input adds to the cable when all are equal, and the narrowest cable.
const STRAND = Object.freeze({ unit: 26, minTotal: 72 });
// The braid: wave amplitude as a share of the cable width plus a share of the widest strand; turn sets the wave's steepness
// (amplitude times angular rate); crossing events drawn per strand count; lengths of the convergence from the lanes, of
// the merge into the cable and of the straight cable before the arrow; the sampling step along x; how far ahead along its
// heading a strand's place in the cable is judged, as a share of the merge.
const BRAID = Object.freeze({ amplitude: 0.42, widest: 0.42, turn: 0.86, events: Object.freeze({ 2: 4, 3: 5, 4: 6 }), converge: 84, merge: 112, shaft: 22, step: 2, lead: 0.5 });
// Each crossing: the panel-colored gap either side of the strand on top, its shadow's drop and opacity, and how far past
// the overlap the repaint runs while the gap and shadow stop short of its ends, so no hairline shows where it meets the
// strand.
const CROSS = Object.freeze({ gap: 2.5, shadow: 3, shadowOpacity: 0.16, seam: 8 });
// A strand's lengthwise highlight: offset toward its upper edge as a share of its half width, stroke, tint toward the
// surface, and opacity.
const SHEEN = Object.freeze({ inset: 0.5, width: 1.5, tint: 0.42, opacity: 0.75 });
// The outcome arrow: inset before the badge, badge-to-text gap, text column cap, vertical inset, head flare beyond the
// body as a share of the body's height, head length per unit of its half height, corner radius, body overlap under the
// head.
const ARROW = Object.freeze({ padX: 12, gap: 10, textMax: 168, padY: 10, flare: 0.3, head: 1.1, radius: 4, overlap: 6 });

const smoothStep = (t) => t * t * (3 - 2 * t);
// The cubic from y0 heading at slope0 at x0 to y1 heading at slope1 at x1, evaluated at x.
function hermite(y0, slope0, y1, slope1, x0, x1, x) {
  const t = (x - x0) / (x1 - x0), span = x1 - x0, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * span * slope0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * span * slope1;
}
const polyline = (points) => `M${points.map(([x, y]) => `${x} ${y}`).join("L")}`;

// The wave phase at which the strands, evenly phased around one turn, sit furthest apart: the braid starts and ends there
// so it leaves the lanes and enters the cable without an extra crossing.
function widestPhase(count) {
  const phases = Array.from({ length: count }, (_, index) => (2 * Math.PI * index) / count);
  let best = { theta: 0, gap: -1 };
  for (let step = 0; step <= 360; step++) {
    const theta = (Math.PI / count) * (step / 360);
    const ys = phases.map((phase) => Math.sin(theta + phase)).sort((a, b) => a - b);
    const gap = Math.min(...ys.slice(1).map((y, index) => y - ys[index]));
    if (gap > best.gap + 1e-9) best = { theta, gap };
  }
  // Inputs top to bottom take the phases from the smallest wave value (highest on the page) down.
  const order = phases.map((phase, index) => ({ phase, y: Math.sin(best.theta + phase), index })).sort((a, b) => a.y - b.y);
  return { theta: best.theta, phases: order.map(({ phase }) => phase) };
}

// Every place two sampled centerlines swap sides, in x order.
function findCrossings(lines, from, to) {
  const crossings = [];
  for (let a = 0; a < lines.length; a++) {
    for (let b = a + 1; b < lines.length; b++) {
      for (let at = from; at < to; at++) {
        const d0 = lines[a][at][1] - lines[b][at][1], d1 = lines[a][at + 1][1] - lines[b][at + 1][1];
        if (d0 === 0 || Math.sign(d0) === Math.sign(d1)) continue;
        const t = d0 / (d0 - d1), [x0] = lines[a][at], [x1] = lines[a][at + 1];
        crossings.push({ x: x0 + (x1 - x0) * t, a, b });
      }
    }
  }
  return crossings.sort((p, q) => p.x - q.x);
}

// Which strand passes over at each crossing, so that every strand alternates over and under along its length, as a
// plaited braid does.
function alternateOverUnder(crossings, count) {
  const seen = Array.from({ length: count }, () => 0);
  const rank = crossings.map(({ a, b }) => [seen[a]++, seen[b]++]);
  const offset = Array(count).fill(undefined);
  offset[0] = 0;
  for (let changed = true; changed;) {
    changed = false;
    crossings.forEach(({ a, b }, index) => {
      const need = (rank[index][0] + rank[index][1] + 1) % 2;
      if (offset[a] !== undefined && offset[b] === undefined) { offset[b] = offset[a] ^ need; changed = true; }
      if (offset[b] !== undefined && offset[a] === undefined) { offset[a] = offset[b] ^ need; changed = true; }
      if (offset[a] !== undefined && offset[b] !== undefined && (offset[a] ^ offset[b]) !== need) throw new Error("Braid crossings cannot alternate over and under");
    });
  }
  return crossings.map(({ a, b }, index) => ((rank[index][0] + (offset[a] ?? 0)) % 2 === 0 ? { over: a, under: b } : { over: b, under: a }));
}

function measureHead(input, { titleStyle, measureText, valueText, shareText }) {
  const title = wrapLines(input.title, { style: titleStyle, maxWidth: HEAD.textMax, wordCap: Infinity, measureText });
  const description = wrapLines(input.description, { style: TYPE_SCALE.small, maxWidth: HEAD.textMax, wordCap: Infinity, measureText });
  const share = shareText && measureLines([shareText], { style: TYPE_SCALE.bodyStrong, measureText });
  const value = valueText && measureLines([valueText], { style: TYPE_SCALE.small, measureText });
  return { title, description, share, value, textWidth: Math.max(title.width, description.width), textHeight: title.height + HEAD.textGap + description.height,
    valueWidth: share ? Math.max(share.width, value.width) : 0, valueHeight: share ? share.height + value.height : 0 };
}

export function layoutBraidedInputs({ inputs, outcome, unit }, measureText, options, localize = englishLabels) {
  const count = inputs.length, style = styleText(options), badge = badgeDimensions(BADGE_SIZE).badgeSize;
  const valued = inputs[0].value !== undefined;
  const values = valued ? inputs.map((input) => input.value) : [];
  const total = valued ? sumAmounts(values) : 0;
  const format = valued ? amountFormatter([...values, total], undefined, localize.language) : undefined;
  const shares = valued ? shareTexts(values, localize.language) : [];

  const heads = inputs.map((input, index) => measureHead(input, { titleStyle: style.title, measureText, valueText: valued && format(input.value), shareText: shares[index] }));
  const textWidth = Math.max(...heads.map((head) => head.textWidth));
  const valueWidth = Math.max(...heads.map((head) => head.valueWidth));
  const headHeight = evenCeil(Math.max(badge, ...heads.map((head) => Math.max(head.textHeight, head.valueHeight))) + HEAD.padY * 2);
  const valueRight = HEAD.padX + badge + HEAD.gap + textWidth + (valued ? HEAD.valueGap + valueWidth : 0);
  const headWidth = evenCeil(valueRight + headHeight / 2 + 4);

  const outcomeTitle = wrapLines(outcome.title, { style: style.title, maxWidth: ARROW.textMax, wordCap: Infinity, measureText });
  const outcomeDescription = wrapLines(outcome.description, { style: TYPE_SCALE.small, maxWidth: ARROW.textMax, wordCap: Infinity, measureText });
  const totalText = valued && measureLines([format(total) + (unit ? ` ${unit}` : "")], { style: TYPE_SCALE.smallStrong, measureText });
  const outcomeTextHeight = outcomeTitle.height + HEAD.textGap + outcomeDescription.height + (totalText ? HEAD.textGap + totalText.height : 0);
  const outcomeTextWidth = Math.max(outcomeTitle.width, outcomeDescription.width, totalText ? totalText.width : 0);
  const cable = evenCeil(Math.max(STRAND.unit * count, STRAND.minTotal, Math.max(badge, outcomeTextHeight) + ARROW.padY * 2));
  const widths = valued ? sharesOf(values).map((share) => share * cable) : inputs.map(() => cable / count);
  const widest = Math.max(...widths);

  // Lanes in body coordinates before the panel inset; the braid's axis is the lanes' middle.
  const laneY = inputs.map((_, index) => headHeight / 2 + index * (headHeight + HEAD.laneGap));
  const axis = (laneY[0] + laneY[count - 1]) / 2;
  const amplitude = cable * BRAID.amplitude + widest * BRAID.widest;
  const rate = BRAID.turn / amplitude, pitch = Math.PI / count / rate;
  const { theta, phases } = widestPhase(count);
  const capX = headWidth - headHeight / 2, neckEnd = capX + NECK.length;
  const braidStart = neckEnd + BRAID.converge, braidEnd = braidStart + BRAID.events[count] * pitch;
  const mergeEnd = braidEnd + BRAID.merge, cableEnd = mergeEnd + BRAID.shaft;
  const angle = (index, x) => theta + rate * (x - braidStart) + phases[index];
  const wave = (index, x) => axis + amplitude * Math.sin(angle(index, x));
  const slope = (index, x) => amplitude * rate * Math.cos(angle(index, x));
  // Strands leave the braid in the order they are heading, so the cable keeps each strand on the side it is moving toward.
  const heading = (index) => wave(index, braidEnd) + slope(index, braidEnd) * BRAID.merge * BRAID.lead;
  const finalOrder = inputs.map((_, index) => index).sort((a, b) => heading(a) - heading(b));
  const slot = [];
  finalOrder.reduce((top, index) => { slot[index] = top + widths[index] / 2; return top + widths[index]; }, axis - cable / 2);

  const samples = Math.ceil((cableEnd - capX) / BRAID.step);
  const xs = Array.from({ length: samples + 1 }, (_, step) => capX + ((cableEnd - capX) * step) / samples);
  const centerlines = inputs.map((_, index) => xs.map((x) => {
    if (x <= neckEnd) return [x, laneY[index]];
    if (x < braidStart) return [x, hermite(laneY[index], 0, wave(index, braidStart), slope(index, braidStart), neckEnd, braidStart, x)];
    if (x <= braidEnd) return [x, wave(index, x)];
    if (x < mergeEnd) return [x, hermite(wave(index, braidEnd), slope(index, braidEnd), slot[index], 0, braidEnd, mergeEnd, x)];
    return [x, slot[index]];
  }));
  const halfWidths = widths.map((width) => xs.map((x) => (x >= neckEnd ? width / 2 : headHeight / 2 + (width / 2 - headHeight / 2) * smoothStep((x - capX) / NECK.length))));
  const neckIndex = xs.findIndex((x) => x >= neckEnd), mergeIndex = xs.findIndex((x) => x >= mergeEnd);

  const crossings = findCrossings(centerlines, neckIndex, mergeIndex);
  const layering = alternateOverUnder(crossings, count);

  // Lay everything out from the top of the tallest part, then inset it inside the panel.
  const arrowBodyLength = ARROW.padX + badge + ARROW.gap + outcomeTextWidth + ARROW.padX;
  const headBase = cableEnd + arrowBodyLength, headHalf = cable / 2 + cable * ARROW.flare, tip = headBase + headHalf * ARROW.head;
  const strandYs = centerlines.flatMap((line, index) => line.map(([, y], at) => [y - halfWidths[index][at], y + halfWidths[index][at]])).flat();
  const top = Math.min(0, axis - headHalf, ...strandYs), bottom = Math.max(laneY[count - 1] + headHeight / 2, axis + headHalf, ...strandYs) + CROSS.shadow;
  const dx = PANEL.padding, dy = PANEL.padding - top;
  const place = ([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)];
  const band = (points, halves) => {
    const shape = offsetBand(points.map(place), halves);
    return { outline: `${polyline(shape.points)}Z`, edges: [polyline(shape.left), polyline(shape.right)] };
  };
  const sheenLine = (points, halves) => polyline(offsetBand(points.map(place), halves.map((half) => half * SHEEN.inset)).left);

  const strands = inputs.map((input, index) => {
    const head = heads[index], y = laneY[index] + dy;
    const textY = roundCoordinate(y - head.textHeight / 2);
    return {
      index, icon: input.icon,
      head: roundedRectPath({ x: dx, y: roundCoordinate(y - headHeight / 2), width: headWidth, height: headHeight, radius: headHeight / 2 }),
      badge: { x: dx + HEAD.padX, y: roundCoordinate(y - badge / 2) },
      textX: dx + HEAD.padX + badge + HEAD.gap,
      title: { textLines: head.title, y: textY },
      description: { textLines: head.description, y: roundCoordinate(textY + head.title.height + HEAD.textGap) },
      share: head.share && { textLines: head.share, x: roundCoordinate(dx + valueRight), y: roundCoordinate(y - head.valueHeight / 2) },
      value: head.value && { textLines: head.value, x: roundCoordinate(dx + valueRight), y: roundCoordinate(y - head.valueHeight / 2 + head.share.height) },
      body: band(centerlines[index], halfWidths[index]).outline,
      sheen: sheenLine(centerlines[index].slice(neckIndex), halfWidths[index].slice(neckIndex)),
    };
  });

  const overs = crossings.map((crossing, index) => {
    const { over, under } = layering[index];
    const neighbors = crossings.filter((other, at) => at !== index && [other.a, other.b].some((strand) => strand === crossing.a || strand === crossing.b));
    const bound = (side) => Math.min(...neighbors.map((other) => other.x - crossing.x).filter((distance) => distance * side > 0).map((distance) => Math.abs(distance) / 2), side > 0 ? xs[mergeIndex] - crossing.x : crossing.x - xs[neckIndex]);
    // The repaint runs as far as the two strands still overlap, never past halfway to a neighboring crossing.
    const overlapping = (at) => {
      const [, yo] = centerlines[over][at], [, yu] = centerlines[under][at];
      const tilt = Math.hypot(1, (centerlines[over][Math.min(at + 1, samples)][1] - centerlines[over][Math.max(at - 1, 0)][1]) / (2 * BRAID.step));
      return Math.abs(yo - yu) < (halfWidths[over][at] + halfWidths[under][at]) * tilt + CROSS.gap;
    };
    const centre = xs.findIndex((x) => x >= crossing.x);
    const extend = (side) => {
      let at = centre;
      while (at + side >= 0 && at + side <= samples && Math.abs(xs[at + side] - crossing.x) <= bound(side) && overlapping(at + side)) at += side;
      return Math.abs(xs[at] - crossing.x) + CROSS.seam;
    };
    const [before, after] = [-1, 1].map((side) => Math.min(extend(side), bound(side)));
    const within = (trim) => xs.map((x, at) => at).filter((at) => xs[at] >= crossing.x - before + trim && xs[at] <= crossing.x + after - trim);
    const span = within(0), core = within(CROSS.seam);
    const pick = (line, at) => at.map((step) => line[step]);
    const piece = band(pick(centerlines[over], span), pick(halfWidths[over], span));
    const coreLine = pick(centerlines[over], core), coreHalves = pick(halfWidths[over], core);
    return {
      strand: over, outline: piece.outline, edges: band(coreLine, coreHalves).edges, sheen: sheenLine(pick(centerlines[over], span), pick(halfWidths[over], span)),
      shadow: band(coreLine.map(([x, y]) => [x, y + CROSS.shadow]), coreHalves).outline,
      beneath: band(pick(centerlines[under], span), pick(halfWidths[under], span)).outline,
      clipId: scopedId("braid-shadow", [roundCoordinate(crossing.x + dx), over, under]),
    };
  });

  const arrowTop = roundCoordinate(axis - cable / 2 + dy);
  const arrowTextY = roundCoordinate(axis + dy - outcomeTextHeight / 2);
  const arrowTextX = roundCoordinate(cableEnd + dx + ARROW.padX + badge + ARROW.gap);
  const arrow = {
    body: { x: roundCoordinate(cableEnd + dx), y: arrowTop, width: roundCoordinate(arrowBodyLength), height: cable },
    head: roundedPolygonPath([
      [headBase - ARROW.overlap, axis - cable / 2], [headBase, axis - cable / 2], [headBase, axis - headHalf], [tip, axis],
      [headBase, axis + headHalf], [headBase, axis + cable / 2], [headBase - ARROW.overlap, axis + cable / 2],
    ].map(place), ARROW.radius),
    badge: { x: roundCoordinate(cableEnd + dx + ARROW.padX), y: roundCoordinate(axis + dy - badge / 2) },
    icon: outcome.icon,
    title: { textLines: outcomeTitle, x: arrowTextX, y: arrowTextY },
    description: { textLines: outcomeDescription, x: arrowTextX, y: roundCoordinate(arrowTextY + outcomeTitle.height + HEAD.textGap) },
    total: totalText && { textLines: totalText, x: arrowTextX, y: roundCoordinate(arrowTextY + outcomeTitle.height + HEAD.textGap + outcomeDescription.height + HEAD.textGap) },
  };

  return {
    width: evenCeil(tip + dx + PANEL.padding), height: evenCeil(bottom - top + PANEL.padding * 2),
    strands, overs, arrow,
  };
}

function OverPiece({ piece, tone, sheen, panel, shadow, ink }) {
  return <g>
    {shadow && <>
      <defs><clipPath id={piece.clipId}><path d={piece.beneath} /></clipPath></defs>
      <path d={piece.shadow} fill={ink} fillOpacity={CROSS.shadowOpacity} clipPath={`url(#${piece.clipId})`} />
    </>}
    {piece.edges.map((edge, index) => <path key={index} d={edge} fill="none" stroke={panel} strokeWidth={CROSS.gap * 2} strokeLinejoin="round" />)}
    <path d={piece.outline} fill={tone} />
    <path d={piece.sheen} fill="none" stroke={sheen} strokeWidth={SHEEN.width} strokeOpacity={SHEEN.opacity} strokeLinecap="round" />
  </g>;
}

export function BraidedInputsBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const panel = colors.soft, shadow = theme.mode !== "dark";
  const tones = seriesColors(layout.strands.length, { palette: options.palette || colors.palette, theme });
  const sheens = tones.map((tone) => mixHex(tone, colors.surface, SHEEN.tint));
  const arrowFill = colors.strong, arrowInk = textOn(arrowFill);
  const { arrow } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={panel} border={false} finish="flat" lift={false} />
    {layout.strands.map((strand) => <g key={strand.index}>
      <path d={strand.head} fill={tones[strand.index]} />
      <path d={strand.body} fill={tones[strand.index]} />
      <path d={strand.sheen} fill="none" stroke={sheens[strand.index]} strokeWidth={SHEEN.width} strokeOpacity={SHEEN.opacity} strokeLinecap="round" />
    </g>)}
    {layout.overs.map((piece, index) => <OverPiece key={index} piece={piece} tone={tones[piece.strand]} sheen={sheens[piece.strand]} panel={panel} shadow={shadow} ink={colors.strong} />)}
    <rect x={arrow.body.x} y={arrow.body.y} width={arrow.body.width} height={arrow.body.height} fill={arrowFill} />
    <path d={arrow.head} fill={arrowFill} />
    <Badge icon={arrow.icon} size={BADGE_SIZE} x={arrow.badge.x} y={arrow.badge.y} radius="full" />
    <TextLines textLines={arrow.title.textLines} x={arrow.title.x} y={arrow.title.y} textColor={arrowInk} />
    <TextLines textLines={arrow.description.textLines} x={arrow.description.x} y={arrow.description.y} textColor={arrowInk} />
    {arrow.total && <TextLines textLines={arrow.total.textLines} x={arrow.total.x} y={arrow.total.y} textColor={arrowInk} />}
    {layout.strands.map((strand) => {
      const tone = tones[strand.index], ink = textOn(tone);
      return <g key={strand.index}>
        <Badge icon={strand.icon} size={BADGE_SIZE} x={strand.badge.x} y={strand.badge.y} radius="full" color={tone} />
        <TextLines textLines={strand.title.textLines} x={strand.textX} y={strand.title.y} textColor={ink} />
        <TextLines textLines={strand.description.textLines} x={strand.textX} y={strand.description.y} textColor={ink} />
        {strand.share && <TextLines textLines={strand.share.textLines} x={strand.share.x} y={strand.share.y} anchor="end" textColor={ink} />}
        {strand.value && <TextLines textLines={strand.value.textLines} x={strand.value.x} y={strand.value.y} anchor="end" textColor={ink} />}
      </g>;
    })}
  </g>;
}
