import React from "react";
import {
  englishLabels,
  Badge, SOLID_FACE_RADIUS, StyleShape, Surface, TYPE_SCALE, TextLines, anyBoxesOverlap, badgeDimensions, evenCeil, insidePolygon, interiorLabelPoint,
  measureLines, mixHex, offsetBand, prismFaceFills, rampColors, roundCoordinate, segmentBoxRange, styleGeometry, styleText, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// The ribbon's front edge is a smooth curve y(x) over one column per step: a cubic Hermite leaving at slope start, sagging
// into a smile and rising at slope end, its far end rise times the span above its start. It is sampled every step px.
const CURVE = Object.freeze({ start: 0.62, end: -1.1, rise: -0.08, step: 4 });
// The ribbon is a curved band of real material: its face sweeps the front edge back through depth along sweep (a page
// vector receding up and slightly left), and its front lip shows thickness px of material under that face. Steps are
// separate pieces gap px apart along x, so each cut shows its end where it faces the viewer. tilt is how far a face turned
// away from straight up darkens from its lit top toward its upright base color; faintest is the first step's share of
// the theme's surface in the one-hue ramp.
const RIBBON = Object.freeze({ sweep: [-16, -84], thickness: 12, gap: 6, tilt: 0.9, faintest: 0.62 });
// The last step ends in an arrowhead in the face's plane: barbs reach barb of the sweep past both edges at the neck, and
// the tip lies length px ahead along the final tangent, centered on the band.
const HEAD = Object.freeze({ length: 100, barb: 0.5 });
// Each step's label column, centered under its piece: at least width px, widened for one long word, columnGap px between
// columns; the label sits gap px under the lowest painted ink in its column, with titleGap px between title and
// description.
const LABEL = Object.freeze({ width: 128, columnGap: 14, gap: 12, titleGap: 3 });
// Each step's icon badge sits gap px above the face's back edge, centered on the face.
const BADGE = Object.freeze({ size: "md", gap: 8 });
// The step number keeps pad px clear of its face's outline.
const NUMBER = Object.freeze({ style: TYPE_SCALE.display, pad: 2 });
// The lit rim where the face meets the lip and the cut ends.
const RIM = Object.freeze({ width: 1, opacity: 0.75 });
const NOTE = Object.freeze({ text: "Schematic: equal pieces show order, not duration", gap: 14 });

const roundPoint = (point) => point.map(roundCoordinate);
const add = (point, vector, scale = 1) => [point[0] + vector[0] * scale, point[1] + vector[1] * scale];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const toPoints = (points) => points.map((point) => point.join(",")).join(" ");

function curve(span) {
  const y = (x) => {
    const t = x / span;
    return span * CURVE.start * (t ** 3 - 2 * t * t + t) + span * CURVE.rise * (3 * t * t - 2 * t ** 3) + span * CURVE.end * (t ** 3 - t * t);
  };
  const slope = (x) => {
    const t = x / span;
    return CURVE.start * (3 * t * t - 4 * t + 1) + CURVE.rise * (6 * t - 6 * t * t) + CURVE.end * (3 * t * t - 2 * t);
  };
  return { point: (x) => [x, y(x)], slope };
}

function sampled(from, to) {
  const count = Math.max(2, Math.ceil((to - from) / CURVE.step) + 1);
  return Array.from({ length: count }, (_, index) => from + (to - from) * index / (count - 1));
}

// The lowest and highest ink of the polygons' outlines over the columns from left to right.
function inkRange(polygons, left, right) {
  let top = Infinity, bottom = -Infinity;
  polygons.forEach((polygon) => polygon.forEach((point, index) => {
    const next = polygon[(index + 1) % polygon.length];
    const [a, b] = point[0] <= next[0] ? [point, next] : [next, point];
    if (b[0] < left || a[0] > right) return;
    const yAt = (x) => (b[0] === a[0] ? a[1] : a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]));
    const ends = b[0] === a[0] ? [a[1], b[1]] : [yAt(Math.max(left, a[0])), yAt(Math.min(right, b[0]))];
    top = Math.min(top, ...ends);
    bottom = Math.max(bottom, ...ends);
  }));
  return { top, bottom };
}

function fitsInside(box, polygon) {
  const corners = [[box.x, box.y], [box.x + box.width, box.y], [box.x + box.width, box.y + box.height], [box.x, box.y + box.height]];
  return corners.every((corner) => insidePolygon(corner, [polygon]))
    && polygon.every((point, index) => !segmentBoxRange(point, polygon[(index + 1) % polygon.length], box));
}

// One step's piece of the ribbon: its face (with the arrowhead on the last), its curved lip, the cut ends that face the
// viewer, and the head's own walls.
function piece({ from, to, path, sweep, arrow }) {
  const front = sampled(from, to).map((x) => roundPoint(path.point(x)));
  const lipEdge = offsetBand(front, RIBBON.thickness).right;
  const back = front.map((point) => roundPoint(add(point, sweep)));
  const across = [sweep[1], -sweep[0]];
  const thicknessAt = (at) => [lipEdge[at][0] - front[at][0], lipEdge[at][1] - front[at][1]];
  const ends = [
    { at: 0, outward: across },
    ...(arrow ? [] : [{ at: front.length - 1, outward: [-across[0], -across[1]] }]),
  ].filter(({ at, outward }) => dot(outward, thicknessAt(at)) > 0)
    .map(({ at }) => [front[at], back[at], roundPoint(add(back[at], thicknessAt(at))), lipEdge[at]]);
  let tip = [], walls = [];
  if (arrow) {
    const neck = path.point(to), slope = path.slope(to), length = Math.hypot(1, slope), tangent = [1 / length, slope / length];
    const lower = roundPoint(add(neck, sweep, -HEAD.barb));
    const point = roundPoint(add(add(neck, tangent, HEAD.length), sweep, 0.5));
    const upper = roundPoint(add(neck, sweep, 1 + HEAD.barb));
    tip = [lower, point, upper];
    const depth = thicknessAt(front.length - 1);
    const center = [neck[0] + tangent[0] * HEAD.length / 3 + sweep[0] / 2, neck[1] + tangent[1] * HEAD.length / 3 + sweep[1] / 2];
    // The barbs' back edges run along the sweep: like the rising cut ends they face away from the viewer, so only the
    // two edges into the tip can show the head's thickness.
    walls = [[lower, point], [point, upper]].filter(([[x1, y1], [x2, y2]]) => {
      const middle = [(x1 + x2) / 2 - center[0], (y1 + y2) / 2 - center[1]];
      const normal = [y2 - y1, x1 - x2], outward = dot(normal, middle) > 0 ? normal : [-normal[0], -normal[1]];
      return dot(outward, depth) > 0;
    }).map(([start, end]) => [start, end, roundPoint(add(end, depth)), roundPoint(add(start, depth))]);
  }
  const face = [...front, ...tip, ...[...back].reverse()];
  const lip = [...front, ...[...lipEdge].reverse()];
  const middle = path.slope((from + to) / 2);
  return { face, lip, ends, walls, front, tilt: 1 - 1 / Math.hypot(1, middle) };
}

export function layoutExtrudedRisingArrow({ steps }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), titleStyle = styleText(options).title;
  const column = Math.max(LABEL.width, ...steps.flatMap((step) => [
    wordFitWidth(step.title, titleStyle, { maxWidth: LABEL.width, wordCap: Infinity, measureText }),
    wordFitWidth(step.description, TYPE_SCALE.small, { maxWidth: LABEL.width, wordCap: Infinity, measureText }),
  ]));
  const pitch = column + LABEL.columnGap, span = pitch * steps.length, path = curve(span), sweep = RIBBON.sweep;
  const pieces = steps.map((_, index) => piece({
    from: index === 0 ? 0 : index * pitch + RIBBON.gap / 2,
    to: index === steps.length - 1 ? span : (index + 1) * pitch - RIBBON.gap / 2,
    path, sweep,
    arrow: index === steps.length - 1,
  }));
  const polygons = pieces.flatMap((part) => [part.face, part.lip, ...part.ends, ...part.walls]);
  const badge = badgeDimensions(BADGE.size).badgeSize;

  const labels = steps.map((step, index) => {
    const center = index * pitch + pitch / 2;
    const title = wrapLines(step.title, { style: titleStyle, maxWidth: column, measureText });
    const description = wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: column, measureText });
    const top = roundCoordinate(inkRange(polygons, center - column / 2, center + column / 2).bottom + LABEL.gap);
    const badgeX = roundCoordinate(center + sweep[0] - badge / 2);
    const badgeY = roundCoordinate(inkRange(polygons, badgeX, badgeX + badge).top - BADGE.gap - badge);
    const number = measureLines([String(index + 1).padStart(2, "0")], { style: NUMBER.style, measureText });
    const room = interiorLabelPoint([[pieces[index].face]]);
    const numberBox = { x: room.x - number.width / 2 - NUMBER.pad, y: room.y - number.height / 2 - NUMBER.pad, width: number.width + NUMBER.pad * 2, height: number.height + NUMBER.pad * 2 };
    if (!fitsInside(numberBox, pieces[index].face)) throw new Error(`Step ${index + 1}'s number does not fit its ribbon face`);
    return {
      title, description, number, center,
      numberAt: [room.x, roundCoordinate(room.y - number.height / 2)],
      box: { left: center - column / 2, right: center + column / 2, top, bottom: top + title.height + LABEL.titleGap + description.height },
      badge: { x: badgeX, y: badgeY, left: badgeX, right: badgeX + badge, top: badgeY, bottom: badgeY + badge },
    };
  });

  const ink = [...polygons.flat(), ...labels.flatMap(({ box, badge: mark }) => [[box.left, box.top], [box.right, box.bottom], [mark.left, mark.top], [mark.right, mark.bottom]])];
  const right = Math.max(...ink.map((point) => point[0]));
  const note = wrapLines(localize(NOTE.text), { style: TYPE_SCALE.small, maxWidth: column * 3, measureText });
  const noteLeft = right - note.width;
  const noteTop = Math.max(inkRange(polygons, noteLeft, right).bottom, ...labels.filter(({ box }) => box.right > noteLeft).map(({ box }) => box.bottom)) + NOTE.gap;
  const noteBox = { left: noteLeft, right, top: noteTop, bottom: noteTop + note.height };
  if (anyBoxesOverlap([...labels.flatMap(({ box, badge: mark }) => [box, mark]), noteBox], 0)) throw new Error("Rising arrow labels overlap");
  ink.push([noteBox.left, noteBox.top], [noteBox.right, noteBox.bottom]);
  const [left, top] = [0, 1].map((axis) => Math.min(...ink.map((point) => point[axis])));
  const bottom = Math.max(...ink.map((point) => point[1]));

  const depthOf = (part) => dot(part.face.reduce((sum, point) => add(sum, point, 1 / part.face.length), [0, 0]), sweep);
  const order = pieces.map((_, index) => index).sort((a, b) => depthOf(pieces[a]) - depthOf(pieces[b]));
  return {
    width: evenCeil(right - left + padding * 2),
    height: evenCeil(bottom - top + padding * 2),
    origin: [roundCoordinate(padding - left), roundCoordinate(padding - top)],
    pieces, labels, order,
    note: { block: note, x: roundCoordinate(right), y: roundCoordinate(noteTop) },
  };
}

// The step number reads its ink inside its face's own contrast context.
function FaceNumber({ number, at }) {
  const { colors } = useTheme();
  return <TextLines textLines={number} x={at[0]} y={at[1]} anchor="middle" textColor={colors.strong} />;
}

export function ExtrudedRisingArrowBody({ layout, options, icons }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const bases = rampColors(accent, layout.pieces.length, { faintest: RIBBON.faintest, theme });
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const lit = theme.mode !== "dark";
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
      {layout.order.map((index) => {
        const part = layout.pieces[index], fills = prismFaceFills(bases[index], theme), label = layout.labels[index];
        const face = mixHex(fills.top, fills.left, RIBBON.tilt * part.tilt);
        return <g key={index}>
          {part.ends.map((points, end) => <StyleShape key={`end-${end}`} points={points} color={fills.right} treatment={paint} radius={SOLID_FACE_RADIUS} />)}
          {part.walls.map((points, wall) => <StyleShape key={`wall-${wall}`} points={points} color={fills.left} treatment={paint} radius={SOLID_FACE_RADIUS} />)}
          <StyleShape points={part.lip} color={fills.left} treatment={paint} radius={SOLID_FACE_RADIUS} />
          <StyleShape points={part.face} color={face} treatment={paint} radius={SOLID_FACE_RADIUS}>
            <FaceNumber number={label.number} at={label.numberAt} />
          </StyleShape>
          {lit && [part.front, ...part.ends.map((points) => points.slice(0, 2)), ...part.walls.map((points) => points.slice(0, 2))].map((run, rim) => (
            <polyline key={`rim-${rim}`} points={toPoints(run)} fill="none" stroke={colors.surface} strokeOpacity={RIM.opacity} strokeWidth={RIM.width} strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </g>;
      })}
      {layout.labels.map((label, index) => <g key={index}>
        <Badge icon={icons[index]} size={BADGE.size} x={label.badge.x} y={label.badge.y} color={accent} />
        <TextLines textLines={label.title} x={roundCoordinate(label.center)} y={label.box.top} anchor="middle" textColor={colors.strong} />
        <TextLines textLines={label.description} x={roundCoordinate(label.center)} y={roundCoordinate(label.box.top + label.title.height + LABEL.titleGap)} anchor="middle" textColor={colors.muted} />
      </g>)}
      <TextLines textLines={layout.note.block} x={layout.note.x} y={layout.note.y} anchor="end" textColor={colors.muted} />
    </g>
  </g>;
}
