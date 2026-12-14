import React from "react";
import {
  Badge, Marker, SOLID_FACE_RADIUS, SolidShadow, StyleShape, Surface, TYPE_SCALE, TextLines, accentTint, badgeDimensions, evenCeil, extrudedWalls, itemColors,
  markerExtent, mixHex, offsetBand, prismFaceFills, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The track is a band of one width standing upright in the page, its thickness receding along wall (a page vector, up
// and right under the shared light): lit top walls show along its upward edges, shaded side walls along edges facing
// right. Flat runs are sampled every sample px; margin px stays clear around every loop and marker on the flat; the
// track runs lead px past the first and last step and ends in an arrowhead length px long and half px either side.
const TRACK = Object.freeze({ width: 30, wall: [9, -12], sample: 12, margin: 10, lead: 40 });
const HEAD = Object.freeze({ length: 24, half: 25 });
// A loop climbs from the base line round a full circle and comes down cross thicknesses nearer the viewer than it went
// up, so its exit passes over its entry; its arc is sampled every step radians. Between two loops the track eases back
// over a flat run of at least drift px. The loop is drawn in two pieces, split at angle split (its left side, where the
// outer edge grows no wall), so the descending piece can be painted over the ascending one where they cross.
const LOOP = Object.freeze({ cross: 1.5, step: Math.PI / 28, drift: 56, split: Math.PI * 1.5 });
// The disc in each loop: a coin facing the viewer, depth band thicknesses deep, sampled at samples points. It holds the
// step's icon badge and, gap px below, its repeat rule wrapped to labelWidth px, pad px clear of its rim; clearance px
// separates the disc and its walls from the loop's inner edge.
const DISC = Object.freeze({ badge: "lg", gap: 6, labelWidth: 96, pad: 8, depth: 0.5, samples: 40, clearance: 8 });
// Steps that do not repeat are markers on the flat track.
const MARKER = Object.freeze({ size: "md" });
// Each step's label and description sit top px below the track, wrapped to maxWidth px, titleGap px apart; neighboring
// columns keep gap px between them.
const LABEL = Object.freeze({ maxWidth: 150, gap: 18, top: 16, titleGap: 2 });
// The floor contact under the flat track reaches spread px below its front edge.
const CONTACT = Object.freeze({ spread: 2 });
// How far the neutral track moves from the theme's rule role toward its faint role, so its faces hold on the panel.
const TRACK_TONE = 0.45;
// The lit rim where the track's front face meets its top walls.
const RIM = Object.freeze({ width: 1, opacity: 0.75 });

const add = (point, vector, scale = 1) => [point[0] + vector[0] * scale, point[1] + vector[1] * scale];
const roundPoint = (point) => point.map(roundCoordinate);
const toPoints = (points) => points.map((point) => point.join(",")).join(" ");
const smooth = (t) => t * t * (3 - 2 * t);
const clamp = (t) => Math.min(1, Math.max(0, t));
const wallLength = Math.hypot(...TRACK.wall);

// Where the badge and repeat rule sit in the disc: the badge's top offset from the disc's center, and the least radius
// that holds the badge circle and the rule's box, searched in half pixels.
function discContent(badgeSize, repeat) {
  const height = badgeSize + DISC.gap + repeat.height;
  let best;
  for (let top = -height; top <= 0; top += 0.5) {
    const badgeReach = Math.abs(top + badgeSize / 2) + badgeSize / 2;
    const ruleTop = top + badgeSize + DISC.gap, ruleBottom = ruleTop + repeat.height;
    const ruleReach = Math.max(...[ruleTop, ruleBottom].map((y) => Math.hypot(repeat.width / 2, y)));
    const reach = Math.max(badgeReach, ruleReach);
    if (!best || reach < best.reach) best = { top, reach };
  }
  return { top: best.top, radius: best.reach + DISC.pad };
}

// A depth z in band thicknesses moves a page point along the wall vector: positive away from the viewer.
const deeper = (point, z) => add(point, TRACK.wall, z);

// One piece of the track: its front face from the sampled centerline (each sample's depth applied after the band is
// offset in the page plane), the arrowhead at the track's end, and the walls its thickness shows. cut edges, where the
// track continues into the next or previous piece, grow no wall.
function trackPiece(samples, { startCut, endCut, head }) {
  const band = offsetBand(samples.map((sample) => sample.at), TRACK.width / 2);
  const moved = (points) => points.map((point, index) => roundPoint(deeper(point, samples[index].z)));
  const left = moved(band.left), right = moved(band.right);
  const end = deeper(samples.at(-1).at, samples.at(-1).z);
  const tip = head ? [[end[0], end[1] - HEAD.half], [end[0] + HEAD.length, end[1]], [end[0], end[1] + HEAD.half]].map(roundPoint) : [];
  const points = [...left, ...tip, ...[...right].reverse()];
  const cuts = [...(endCut ? [left.length - 1] : []), ...(startCut ? [points.length - 1] : [])];
  return { points, bottom: right, walls: extrudedWalls(points, TRACK.wall, { cuts }) };
}

export function layoutLoopTrack({ steps }, measureText, options) {
  const geometry = styleGeometry(options), titleStyle = styleText(options).title;
  const labelWidth = LABEL.maxWidth * geometry.textScale;
  const texts = steps.map((step) => {
    const label = wrapLines(step.label, { style: titleStyle, maxWidth: labelWidth, wordCap: Infinity, measureText });
    const description = wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: labelWidth, wordCap: Infinity, measureText });
    return { label, description, width: Math.max(label.width, description.width) };
  });

  const badgeSize = badgeDimensions(DISC.badge).badgeSize;
  const loopSteps = steps.flatMap((step, index) => (step.repeatLabel === undefined ? [] : [index]));
  const contents = loopSteps.map((index) => {
    const repeat = wrapLines(steps[index].repeatLabel, { style: TYPE_SCALE.smallStrong, maxWidth: DISC.labelWidth * geometry.textScale, wordCap: Infinity, measureText });
    return { repeat, ...discContent(badgeSize, repeat) };
  });
  const discRadius = Math.max(...contents.map((content) => content.radius));
  const half = LOOP.cross / 2;
  // Every loop shares one radius, from the largest disc: its walls and the loop's depth shift clear the inner edge.
  const radius = roundCoordinate(discRadius + DISC.depth * wallLength + half * wallLength + DISC.clearance + TRACK.width / 2);
  const reachLeft = radius + TRACK.width / 2 + half * TRACK.wall[0];
  const reachRight = reachLeft + TRACK.wall[0];
  const markerReach = markerExtent(MARKER.size);
  const reach = (index, side) => (steps[index].repeatLabel === undefined ? markerReach : side === "left" ? reachLeft : reachRight) + TRACK.margin;

  const xs = [];
  steps.forEach((step, index) => {
    if (!index) return xs.push(0);
    let x = xs[index - 1] + Math.max((texts[index - 1].width + texts[index].width) / 2 + LABEL.gap, reach(index - 1, "right") + reach(index, "left"));
    const previousLoop = loopSteps.filter((loop) => loop < index).at(-1);
    if (step.repeatLabel !== undefined && previousLoop !== undefined) x = Math.max(x, xs[previousLoop] + reachRight + reachLeft + LOOP.drift);
    xs.push(roundCoordinate(x));
  });

  // The depth of the flat track between the loop before it (exited nearer the viewer) and the loop after it (entered
  // farther away), easing between them over the run clear of both loops.
  const flatDepth = (before, after) => (x) => {
    if (before === undefined) return half;
    if (after === undefined) return -half;
    const from = before + reachRight, to = after - reachLeft;
    return -half + 2 * half * smooth(clamp((x - from) / (to - from)));
  };
  const flat = (from, to, depth) => {
    const count = Math.max(1, Math.ceil((to - from) / TRACK.sample));
    return Array.from({ length: count + 1 }, (_, index) => {
      const x = from + ((to - from) * index) / count;
      return { at: [x, 0], z: depth(x) };
    });
  };
  // A loop's arc from angle from to angle to, measured round the circle from its bottom point in the direction of travel
  // (right, up, back left and down); its depth eases from half a crossing away at the bottom to half a crossing nearer.
  const arc = (center, from, to) => {
    const count = Math.ceil((to - from) / LOOP.step);
    return Array.from({ length: count + 1 }, (_, index) => {
      const angle = from + ((to - from) * index) / count;
      return { at: [center + radius * Math.sin(angle), radius * (Math.cos(angle) - 1)], z: half * Math.cos(angle / 2) };
    });
  };

  const start = xs[0] - reach(0, "left") - TRACK.lead;
  const end = xs.at(-1) + reach(steps.length - 1, "right") + TRACK.lead;
  const loopXs = loopSteps.map((index) => xs[index]);
  const runs = [];
  loopXs.forEach((center, order) => {
    runs.push({ samples: flat(order ? loopXs[order - 1] : start, center, flatDepth(loopXs[order - 1], center)) });
    runs.push({ loop: order, samples: arc(center, 0, LOOP.split) });
    runs.push({ loop: order, samples: arc(center, LOOP.split, Math.PI * 2) });
  });
  runs.push({ samples: flat(loopXs.at(-1), end, flatDepth(loopXs.at(-1), undefined)), head: true });
  // Each piece runs one sample on under the next, which is painted over it, so their joint shows no seam.
  const pieces = runs.map((run, index) => {
    const next = runs[index + 1];
    const samples = next ? [...run.samples, next.samples[1]] : run.samples;
    return { loop: run.loop, ...trackPiece(samples, { startCut: index > 0, endCut: Boolean(next), head: run.head }) };
  });

  const contacts = pieces.filter((piece) => piece.loop === undefined).map((piece) => [
    ...piece.bottom.map(([x, y]) => [x, y + CONTACT.spread]),
    ...[...piece.bottom].reverse().map((point) => roundPoint(deeper(point, 1))),
  ]);

  const markers = steps.flatMap((step, index) => {
    if (step.repeatLabel !== undefined) return [];
    const before = loopXs.filter((x) => x < xs[index]).at(-1), after = loopXs.find((x) => x > xs[index]);
    return [{ index, at: roundPoint(deeper([xs[index], 0], flatDepth(before, after)(xs[index]))) }];
  });

  const discs = loopSteps.map((index, order) => {
    const center = [xs[index], -radius];
    const circle = Array.from({ length: DISC.samples }, (_, step) => {
      const angle = (step * 2 * Math.PI) / DISC.samples;
      return roundPoint([center[0] + discRadius * Math.cos(angle), center[1] + discRadius * Math.sin(angle)]);
    });
    const { repeat, top } = contents[order];
    return {
      index, order, circle,
      walls: extrudedWalls(circle, TRACK.wall.map((part) => part * DISC.depth)),
      badge: roundPoint([center[0] - badgeSize / 2, center[1] + top]),
      repeat, repeatAt: roundPoint([center[0], center[1] + top + badgeSize + DISC.gap]),
    };
  });

  const trackPoints = pieces.flatMap((piece) => [...piece.points, ...piece.walls.flatMap((wall) => wall.points)]);
  const labelTop = Math.max(...pieces.flatMap((piece) => piece.points.map((point) => point[1]))) + CONTACT.spread + LABEL.top;
  const labels = texts.map((text, index) => ({
    ...text,
    x: roundCoordinate(xs[index]),
    top: roundCoordinate(labelTop),
    descriptionTop: roundCoordinate(labelTop + text.label.height + LABEL.titleGap),
    bottom: labelTop + text.label.height + LABEL.titleGap + text.description.height,
  }));

  const ink = [
    ...trackPoints, ...contacts.flat(),
    ...discs.flatMap((disc) => [...disc.circle, ...disc.walls.flatMap((wall) => wall.points)]),
    ...labels.flatMap((label) => [[label.x - label.width / 2, label.top], [label.x + label.width / 2, label.bottom]]),
  ];
  const [left, top] = [0, 1].map((axis) => Math.min(...ink.map((point) => point[axis])));
  const [right, bottom] = [0, 1].map((axis) => Math.max(...ink.map((point) => point[axis])));
  const padding = geometry.padding;
  return {
    width: evenCeil(right - left + padding * 2),
    height: evenCeil(bottom - top + padding * 2),
    origin: [roundCoordinate(padding - left), roundCoordinate(padding - top)],
    pieces, contacts, markers, discs, labels,
  };
}

// Text on a disc reads its ink inside the disc's own contrast context.
function DiscRule({ lines, at }) {
  const { colors } = useTheme();
  return <TextLines textLines={lines} x={at[0]} y={at[1]} anchor="middle" textColor={colors.strong} />;
}

export function LoopTrackBody({ layout, options, steps }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const bases = itemColors(layout.discs.length, { ...options, accent, palette: options.palette || colors.palette });
  const track = mixHex(colors.rule, colors.faint, TRACK_TONE);
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const lit = theme.mode !== "dark";
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
      {layout.contacts.map((points, index) => <SolidShadow key={`contact-${index}`} points={points} kind="contact" />)}
      {layout.pieces.map((piece, index) => {
        const base = piece.loop === undefined ? track : bases[piece.loop];
        const fills = prismFaceFills(base, theme);
        return <g key={`piece-${index}`}>
          {piece.walls.map((wall, part) => (
            <StyleShape key={part} points={wall.points} color={wall.facing === "top" ? fills.top : fills.right} treatment={paint} radius={SOLID_FACE_RADIUS} />
          ))}
          <StyleShape points={piece.points} color={base} treatment={paint} radius={SOLID_FACE_RADIUS} />
          {lit && piece.walls.filter((wall) => wall.facing === "top").map((wall, part) => (
            <polyline key={`rim-${part}`} points={toPoints(wall.points.slice(0, wall.points.length / 2))} fill="none" stroke={colors.surface} strokeOpacity={RIM.opacity} strokeWidth={RIM.width} strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </g>;
      })}
      {layout.markers.map((marker) => <Marker key={`marker-${marker.index}`} x={marker.at[0]} y={marker.at[1]} size={MARKER.size} color={accent} backdrop={track} />)}
      {layout.discs.map((disc) => {
        const face = accentTint(bases[disc.order], theme), fills = prismFaceFills(face, theme);
        return <g key={`disc-${disc.index}`}>
          {disc.walls.map((wall, part) => (
            <StyleShape key={part} points={wall.points} color={wall.facing === "top" ? fills.top : fills.right} treatment={paint} radius={SOLID_FACE_RADIUS} />
          ))}
          <StyleShape points={disc.circle} color={face} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright">
            <Badge icon={steps[disc.index].icon} size={DISC.badge} shape="square" radius="full" x={disc.badge[0]} y={disc.badge[1]} color={bases[disc.order]} />
            <DiscRule lines={disc.repeat} at={disc.repeatAt} />
          </StyleShape>
        </g>;
      })}
      {layout.labels.map((label, index) => <g key={`label-${index}`}>
        <TextLines textLines={label.label} x={label.x} y={label.top} anchor="middle" textColor={colors.strong} />
        <TextLines textLines={label.description} x={label.x} y={label.descriptionTop} anchor="middle" textColor={colors.muted} />
      </g>)}
    </g>
  </g>;
}
