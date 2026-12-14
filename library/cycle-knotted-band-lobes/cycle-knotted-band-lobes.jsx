import React from "react";
import {
  Badge, BADGE_SIZES, Connector, Pill, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, measurePill, mixHex, offsetBand, roundCoordinate, scopedId, seriesColors, spreadLabels,
  styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The band's centerline, in units of the knot's mean radius: r = 1 + depth cos nt at the clockwise angle
// PI / n + t - sweep / n sin nt from 12 o'clock. Wherever sweep cos nt > 1 the band runs backwards, so each period swings
// out into one wide lobe (t = 2 PI k / n, one per stage) and weaves back through the middle. sweep is solved per stage count
// over sweepFrom..sweepTo: of the curves where each lobe crosses its own return and both neighbours (crossingsPerStage per
// stage), the one whose crossings sit farthest apart at the widest angles. probe is the centerline samples for that search;
// samples the centerline points per stage in the drawn band.
const KNOT = Object.freeze({ depth: 0.55, sweepFrom: 3.5, sweepTo: 8, sweepStep: 0.25, probe: 480, samples: 72, crossingsPerStage: 3 });
// The band: half its width; the ground-colored gap edge along both sides; the ground-colored seam across the band between
// stages; how far an over pass reaches past the under pass's gap edge, and the clear room kept between neighbouring
// over passes, and between an over pass and a stage seam (seams sit where the band runs through the middle, midway between
// two lobes); the ground shadow's offset and strength; the contact shade an over pass casts on the strand beneath, and
// how far along the under strand (in over-pass reaches) that shade may fall.
const RIBBON = Object.freeze({
  half: 14, gapEdge: 3, seam: 2.5, bridgeMargin: 3, bridgeRoom: 12, seamRoom: 10, shadowX: 2, shadowY: 3, shadowOpacity: 0.1, crossOpacity: 0.22, shadeReach: 1.6,
});
// The stage icon in each lobe's opening, and the clearance kept between its badge and the band around it.
const ICON = Object.freeze({ size: "lg", pad: 12 });
// Notes: their wrap width; the gap between a lobe's crown and its leader's knob; the gap between the knot and each note
// column; pill to title; title to description; the gap between stacked notes; the knob's radius and the leader's width
// and its shade toward the strong ink.
const LABEL = Object.freeze({ width: 196, knobGap: 6, gutter: 44, pillGap: 8, titleGap: 3, gap: 18, knob: 3.5, leader: 1.5, leaderShade: 0.2 });

const linePath = (points) => `M${points.map((point) => point.join(" ")).join("L")}`;
const polygonPath = (points) => `${linePath(points)}Z`;
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function unitPoint(count, sweep, t) {
  const radius = 1 + KNOT.depth * Math.cos(count * t), angle = Math.PI / count + t - (sweep / count) * Math.sin(count * t);
  return [radius * Math.sin(angle), -radius * Math.cos(angle)];
}

// Every place the closed centerline crosses itself: the two fractional sample positions where it passes, the point, and
// the sine of the angle between the passes.
function crossingsOf(points) {
  const count = points.length, found = [];
  for (let i = 0; i < count; i++) {
    const a = points[i], b = points[(i + 1) % count], r = [b[0] - a[0], b[1] - a[1]];
    for (let j = i + 2; j < count; j++) {
      if (i === 0 && j === count - 1) continue;
      const c = points[j], d = points[(j + 1) % count], s = [d[0] - c[0], d[1] - c[1]], denominator = r[0] * s[1] - r[1] * s[0];
      if (!denominator) continue;
      const q = [c[0] - a[0], c[1] - a[1]], u = (q[0] * s[1] - q[1] * s[0]) / denominator, v = (q[0] * r[1] - q[1] * r[0]) / denominator;
      if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
      found.push({ at: [i + u, j + v], point: [a[0] + u * r[0], a[1] + u * r[1]], sin: Math.abs(denominator) / (Math.hypot(...r) * Math.hypot(...s)) });
    }
  }
  return found;
}

function solveSweep(count) {
  let best;
  for (let sweep = KNOT.sweepFrom; sweep <= KNOT.sweepTo; sweep += KNOT.sweepStep) {
    const crossings = crossingsOf(Array.from({ length: KNOT.probe }, (_, index) => unitPoint(count, sweep, (2 * Math.PI * index) / KNOT.probe)));
    if (crossings.length !== KNOT.crossingsPerStage * count) continue;
    let separation = Infinity;
    crossings.forEach((a, index) => crossings.slice(index + 1).forEach((b) => { separation = Math.min(separation, distance(a.point, b.point)); }));
    const score = separation * Math.min(...crossings.map((crossing) => crossing.sin));
    if (!best || score > best.score) best = { sweep, score };
  }
  if (!best) throw new Error(`No knotted band weaves ${count} lobes`);
  return best.sweep;
}

// How far along its own strand an over pass must run either side of the crossing to cover where the two bands overlap,
// gap edges included: a parallelogram whose far corners lie (half + gap)(1 + cos) / sin along the over pass.
const bridgeReach = (crossing) => ((RIBBON.half + RIBBON.gapEdge) * (1 + Math.sqrt(1 - crossing.sin ** 2))) / crossing.sin + RIBBON.bridgeMargin;

// The sample indices, in travel order, of the run along the closed centerline that passes origin at the fractional
// position at, out to the first sample past reach on either side.
function windowIndices(points, at, origin, reach) {
  const count = points.length, wrap = (index) => ((index % count) + count) % count, indices = [];
  let back = Math.floor(at), ahead = back + 1;
  while (distance(points[wrap(back)], origin) <= reach && indices.length < count / 2) indices.unshift(back--);
  indices.unshift(back);
  while (distance(points[wrap(ahead)], origin) <= reach && indices.length < count) indices.push(ahead++);
  indices.push(ahead);
  return indices.map(wrap);
}

function measureNote(stage, index, measureText, style) {
  const title = wrapLines(stage.title, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const description = wrapLines(stage.description, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const pill = measurePill(String(index + 1).padStart(2, "0"), { size: "sm", measureText });
  const textWidth = Math.max(title.width, description.width);
  return { stage, title, description, pill, textWidth, width: pill.width + LABEL.pillGap + textWidth, height: title.height + LABEL.titleGap + description.height, lineHeight: title.style.lineSpacing };
}

export function layoutKnottedBand({ stages }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const count = stages.length, perStage = KNOT.samples, total = count * perStage, half = RIBBON.half;
  const sweep = solveSweep(count);
  const tOf = (index) => -Math.PI / count + (2 * Math.PI * index) / total;
  const unit = Array.from({ length: total }, (_, index) => unitPoint(count, sweep, tOf(index)));
  const unitCrossings = crossingsOf(unit);

  // The opening of lobe 0 lies on its axis: the point there farthest from the centerline.
  const axisAngle = Math.PI / count;
  let eye = { radius: 0, clear: -Infinity };
  for (let radius = 1 - KNOT.depth; radius <= 1 + KNOT.depth; radius += 0.002) {
    const point = [radius * Math.sin(axisAngle), -radius * Math.cos(axisAngle)];
    const clear = Math.min(...unit.map((sample) => distance(sample, point)));
    if (clear > eye.clear) eye = { radius, clear };
  }
  const badgeSize = BADGE_SIZES[ICON.size].badgeSize;
  let scale = (badgeSize / 2 + ICON.pad + half) / eye.clear;
  unitCrossings.forEach((a, index) => unitCrossings.slice(index + 1).forEach((b) => {
    scale = Math.max(scale, (bridgeReach(a) + bridgeReach(b) + RIBBON.bridgeRoom) / distance(a.point, b.point));
  }));
  unitCrossings.forEach((crossing) => { scale = Math.max(scale, (bridgeReach(crossing) + RIBBON.seamRoom) / distance(crossing.point, unit[0])); });
  scale = Math.ceil(scale);

  const points = unit.map(([x, y]) => [roundCoordinate(scale * x), roundCoordinate(scale * y)]);
  const wrapped = offsetBand([points.at(-1), ...points, points[0]], half);
  const left = wrapped.left.slice(1, total + 1), right = wrapped.right.slice(1, total + 1);
  const crossings = crossingsOf(points);
  if (crossings.length !== KNOT.crossingsPerStage * count) throw new Error(`The drawn knot crosses ${crossings.length} times, not ${KNOT.crossingsPerStage * count}`);

  // An alternating knot: along the band the passes go over, under, over in turn, and every crossing gets one of each.
  const visits = crossings.flatMap((crossing, index) => crossing.at.map((at) => ({ at, index }))).sort((a, b) => a.at - b.at);
  const overAt = [];
  visits.forEach((visit, order) => {
    if (order % 2) return;
    if (overAt[visit.index] !== undefined) throw new Error("The knot's crossings do not alternate");
    overAt[visit.index] = visit.at;
  });
  const stageOf = (index) => Math.floor((((index % total) + total) % total) / perStage);
  const along = (indices, side) => indices.map((index) => side[index]);

  const bridges = crossings.map((crossing, index) => {
    const over = overAt[index], under = crossing.at.find((at) => at !== over), reach = bridgeReach(crossing);
    const overRun = windowIndices(points, over, crossing.point, reach), underRun = windowIndices(points, under, crossing.point, reach * RIBBON.shadeReach);
    const covered = windowIndices(points, under, crossing.point, reach);
    if ([overRun, covered].some((run) => run.slice(1, -1).some((sample) => sample % perStage === 0))) throw new Error("A stage seam falls inside a crossing");
    const shape = [...along(overRun, left), ...along(overRun, right).reverse()];
    return {
      stage: stageOf(overRun[0] + 1),
      d: polygonPath(shape),
      edges: [linePath(along(overRun, left)), linePath(along(overRun, right))],
      shadow: polygonPath(shape.map(([x, y]) => [roundCoordinate(x + RIBBON.shadowX), roundCoordinate(y + RIBBON.shadowY)])),
      clip: polygonPath([...along(underRun, left), ...along(underRun, right).reverse()]),
      id: scopedId("knotted-band-cross", [...crossing.point.map(roundCoordinate), half, reach]),
    };
  });

  // Fill pieces break at every pass and stage seam, so none crosses itself; each overlaps the next by one sample within a
  // stage so no hairline shows.
  const breaks = [...new Set([
    ...visits.map((visit) => Math.round(visit.at) % total),
    ...Array.from({ length: count * 3 }, (_, index) => (index * perStage) / 3),
  ])].sort((a, b) => a - b);
  const pieces = breaks.map((from, index) => {
    const to = index + 1 < breaks.length ? breaks[index + 1] : breaks[0] + total;
    const end = to % perStage === 0 ? to : to + 1;
    const run = Array.from({ length: end - from + 1 }, (_, step) => (from + step) % total);
    return { stage: stageOf(from), d: polygonPath([...along(run, left), ...along(run, right).reverse()]) };
  });
  const stageRuns = stages.map((_, stage) => Array.from({ length: perStage + 1 }, (__, step) => (stage * perStage + step) % total));
  const edges = stageRuns.map((run, stage) => ({ stage, left: linePath(along(run, left)), right: linePath(along(run, right)) }));
  const seams = stages.map((_, stage) => linePath([left[stage * perStage], right[stage * perStage]]));

  const crown = scale * (1 + KNOT.depth), knobRadius = crown + half + LABEL.knobGap;
  const reachX = Math.max(...[...left, ...right].map(([x]) => Math.abs(x)));
  const reachY = Math.max(...[...left, ...right].map(([, y]) => Math.abs(y)));
  const rightCount = Math.ceil(count / 2);
  const notes = stages.map((stage, index) => {
    const angle = Math.PI / count + (2 * Math.PI * index) / count;
    const knob = [roundCoordinate(knobRadius * Math.sin(angle)), roundCoordinate(-knobRadius * Math.cos(angle))];
    return {
      ...measureNote(stage, index, measureText, style),
      side: index < rightCount ? "right" : "left",
      knob,
      eye: [roundCoordinate(scale * eye.radius * Math.sin(angle)), roundCoordinate(-scale * eye.radius * Math.cos(angle))],
    };
  });
  const columnEdge = reachX + LABEL.gutter;
  ["right", "left"].forEach((side) => {
    const column = notes.filter((note) => note.side === side);
    const tops = spreadLabels(column.map((note) => ({ center: note.knob[1] - note.lineHeight / 2 + note.height / 2, height: note.height })), { top: -Infinity, gap: LABEL.gap });
    column.forEach((note, index) => {
      const sign = side === "right" ? 1 : -1, top = tops[index], pillCenter = top + note.lineHeight / 2;
      const pillNear = sign * columnEdge, pillFar = pillNear + sign * note.pill.width;
      note.top = top;
      note.pillX = roundCoordinate(Math.min(pillNear, pillFar));
      note.pillY = roundCoordinate(pillCenter - note.pill.height / 2);
      note.textX = roundCoordinate(pillFar + sign * LABEL.pillGap);
      note.anchor = side === "right" ? "start" : "end";
      note.leaderEnd = [roundCoordinate(pillNear - sign * LABEL.knob), roundCoordinate(pillCenter)];
      note.left = side === "right" ? pillNear : note.textX - note.textWidth;
      note.right = side === "right" ? note.textX + note.textWidth : pillNear;
    });
  });

  const minX = Math.min(-reachX, ...notes.map((note) => note.left)), maxX = Math.max(reachX + RIBBON.shadowX, ...notes.map((note) => note.right));
  const minY = Math.min(-reachY, ...notes.map((note) => note.top)), maxY = Math.max(reachY + RIBBON.shadowY, ...notes.map((note) => note.top + note.height));
  const origin = [Math.ceil(padding - minX), Math.ceil(padding - minY)];
  return {
    width: evenCeil(origin[0] + maxX + padding), height: evenCeil(origin[1] + maxY + padding),
    origin, pieces, edges, seams, bridges, notes, badgeSize,
  };
}

export function KnottedBandBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const light = theme.mode !== "dark", panel = colors.soft;
  const fills = seriesColors(layout.notes.length, { palette: options.palette || colors.palette, theme });
  const leaderOf = (fill) => mixHex(fill, colors.strong, LABEL.leaderShade);
  const edge = { fill: "none", stroke: panel, strokeWidth: RIBBON.gapEdge, strokeLinecap: "butt", strokeLinejoin: "round" };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={panel} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
      {light && <g fill={colors.strong} opacity={RIBBON.shadowOpacity} transform={`translate(${RIBBON.shadowX} ${RIBBON.shadowY})`}>
        {layout.pieces.map((piece, index) => <path key={index} d={piece.d} />)}
      </g>}
      {layout.pieces.map((piece, index) => <path key={index} d={piece.d} fill={fills[piece.stage]} />)}
      {layout.edges.map((run) => <g key={run.stage}>
        <path d={run.left} {...edge} />
        <path d={run.right} {...edge} />
      </g>)}
      {layout.bridges.map((bridge) => <g key={bridge.id}>
        {light && <g>
          <defs><clipPath id={bridge.id}><path d={bridge.clip} /></clipPath></defs>
          <path d={bridge.shadow} fill={colors.strong} fillOpacity={RIBBON.crossOpacity} clipPath={`url(#${bridge.id})`} />
        </g>}
        <path d={bridge.d} fill={fills[bridge.stage]} />
        {bridge.edges.map((d, index) => <path key={index} d={d} {...edge} />)}
      </g>)}
      {layout.seams.map((d, index) => <path key={index} d={d} {...edge} strokeWidth={RIBBON.seam} />)}
      {layout.notes.map((note, index) => {
        const leader = leaderOf(fills[index]);
        return <g key={index}>
          <Badge icon={note.stage.icon} size={ICON.size} radius="full" x={roundCoordinate(note.eye[0] - layout.badgeSize / 2)} y={roundCoordinate(note.eye[1] - layout.badgeSize / 2)} color={fills[index]} />
          <Connector x1={note.knob[0]} y1={note.knob[1]} x2={note.leaderEnd[0]} y2={note.leaderEnd[1]} color={leader} lineWidth={LABEL.leader} />
          <circle cx={note.knob[0]} cy={note.knob[1]} r={LABEL.knob} fill={leader} />
          <Pill pill={note.pill} x={note.pillX} y={note.pillY} color={fills[index]} variant="solid" />
          <TextLines textLines={note.title} x={note.textX} y={note.top} anchor={note.anchor} textColor={accentShade(fills[index], theme)} />
          <TextLines textLines={note.description} x={note.textX} y={note.top + note.title.height + LABEL.titleGap} anchor={note.anchor} textColor={colors.muted} />
        </g>;
      })}
    </g>
  </g>;
}
