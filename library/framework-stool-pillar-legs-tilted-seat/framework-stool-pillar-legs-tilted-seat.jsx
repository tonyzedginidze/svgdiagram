import React from "react";
import {
  englishLabels,
  Connector, DASHES, LINE_WIDTHS, SolidShadow, StyleShape, StyleSolid, TYPE_SCALE, TextLines, accentShade, contactShadow, evenCeil, floorCirclePoint, insidePolygon, isometricProjection,
  prismFaceFills, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

const VIEW = Object.freeze({ unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * 0.5, unitZ: 1 });
// The seat: its radius on the floor plan, the thickness of its rim, how far outside it the dashed level ring runs, and
// how many samples draw its round edge.
const SEAT = Object.freeze({ radius: 125, thickness: 22, levelOutset: 12, segments: 48 });
// Legs: a leg at the top of the scale is height tall; tops sit on a ring of attach radius under the seat and feet on a
// wider ring, each leg tapering from top to foot radius; floor angles place the pillars back-left, front, back-right.
const LEG = Object.freeze({ height: 300, attach: 100, foot: 150, top: 11, footRadius: 6, angles: [300, 180, 60], segments: 24 });
// Stretchers join neighbouring legs at share of the shortest leg's height, rods of radius thick.
const STRETCHER = Object.freeze({ share: 0.36, radius: 4, segments: 16 });
// The floor shadow under the stool reaches outset past its feet; a darker band of spread surrounds each foot.
const FLOOR_SHADOW = Object.freeze({ outset: 18, spread: 2 });
// Pillar labels stand gap px beyond the stool, text textGap past the leader's end, text wide; side leaders leave each
// leg at share of its height; line gaps separate title, score and description.
const LABEL = Object.freeze({ gap: 34, textGap: 8, text: 200, lineGap: 2, share: 0.3, dot: 3 });
// The goal's text on the seat top: at most width wide, and inset clear of the seat's edge.
const GOAL = Object.freeze({ width: 170, inset: 6 });
// The scale note under the front label.
const NOTE = Object.freeze({ gap: 18, width: 460 });

// The seat's underside plane z = c + a u + b v through the three leg tops.
function planeThrough(points) {
  const [[u1, v1, z1], [u2, v2, z2], [u3, v3, z3]] = points;
  const det = (u2 - u1) * (v3 - v1) - (u3 - u1) * (v2 - v1);
  const a = ((z2 - z1) * (v3 - v1) - (z3 - z1) * (v2 - v1)) / det;
  const b = ((u2 - u1) * (z3 - z1) - (u3 - u1) * (z2 - z1)) / det;
  return { a, b, c: z1 - a * u1 - b * v1 };
}

// The convex hull of page points, so a tapered leg or a rod draws as the outline of its two end circles.
function hull(points) {
  const sorted = [...points].sort(([ax, ay], [bx, by]) => ax - bx || ay - by);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const chain = (list) => list.reduce((outline, point) => {
    while (outline.length >= 2 && cross(outline[outline.length - 2], outline[outline.length - 1], point) <= 0) outline.pop();
    return [...outline, point];
  }, []);
  return [...chain(sorted).slice(0, -1), ...chain([...sorted].reverse()).slice(0, -1)];
}

const circleAround = ([u, v], radius, segments) => Array.from({ length: segments }, (_, index) => {
  const angle = (index * 2 * Math.PI) / segments;
  return [u + radius * Math.cos(angle), v + radius * Math.sin(angle)];
});
const lerp = ([u1, v1], [u2, v2], share) => [u1 + (u2 - u1) * share, v1 + (v2 - v1) * share];
const boundsOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

// A seat with vertical walls whose underside follows the plane: its whole top and the round wall facing the viewer,
// which for vertical walls runs between the same silhouette angles as an upright cylinder's.
function seatFaces(project, plane) {
  const count = SEAT.segments, quarter = count / 8;
  const at = (index, lift) => {
    const angle = (index * 2 * Math.PI) / count, u = SEAT.radius * Math.cos(angle), v = SEAT.radius * Math.sin(angle);
    return project([u, v, plane.c + plane.a * u + plane.b * v + lift]);
  };
  const front = Array.from({ length: count / 2 + 1 }, (_, step) => 3 * quarter - step);
  return {
    top: Array.from({ length: count }, (_, index) => at(index, SEAT.thickness)),
    sides: [{ facing: "round", points: [...front.map((index) => at(index, 0)), ...[...front].reverse().map((index) => at(index, SEAT.thickness))] }],
  };
}

function measureLabel(pillar, { scoreMax, valueLabel }, style, measureText, localize) {
  const wrap = (text, textStyle) => wrapLines(text, { style: textStyle, maxWidth: LABEL.text, wordCap: Infinity, measureText });
  const parts = [wrap(pillar.title, style.title), wrap(`${valueLabel} ${localize.decimal(pillar.value)} / ${localize.decimal(scoreMax)}`, TYPE_SCALE.smallStrong), wrap(pillar.description, TYPE_SCALE.small)];
  return { parts, width: Math.ceil(Math.max(...parts.map((part) => part.width))), height: parts.reduce((sum, part) => sum + part.height, 0) + LABEL.lineGap * (parts.length - 1) };
}

// Everything the stool draws under one projection: shadows, legs and stretchers back to front, the level ring, the seat
// with the goal on it, and the three labels with their leaders.
function stoolAt(project, { pillars, scoreMax }, texts, goal) {
  const legs = pillars.map((pillar, index) => {
    const angle = LEG.angles[index];
    return { index, top: floorCirclePoint([0, 0], LEG.attach, angle), foot: floorCirclePoint([0, 0], LEG.foot, angle), height: (pillar.value / scoreMax) * LEG.height };
  });
  const plane = planeThrough(legs.map((leg) => [...leg.top, leg.height]));
  const radiusAt = (leg, z) => LEG.footRadius + ((LEG.top - LEG.footRadius) * z) / leg.height;
  const axisAt = (leg, z) => lerp(leg.foot, leg.top, z / leg.height);
  const depth = ([u, v]) => u + v;

  const legShapes = legs.map((leg) => ({
    kind: "leg", key: `leg-${leg.index}`, order: depth(leg.foot),
    points: hull([
      ...circleAround(leg.top, LEG.top, LEG.segments).map(([u, v]) => project([u, v, leg.height])),
      ...circleAround(leg.foot, LEG.footRadius, LEG.segments).map(([u, v]) => project([u, v, 0])),
    ]),
  }));
  const rise = STRETCHER.share * Math.min(...legs.map((leg) => leg.height));
  const rods = legs.map((leg, index) => {
    const next = legs[(index + 1) % legs.length];
    const [start, end] = [axisAt(leg, rise), axisAt(next, rise)];
    const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
    const from = lerp(start, end, radiusAt(leg, rise) / length), to = lerp(end, start, radiusAt(next, rise) / length);
    const ends = [from, to].map(([u, v]) => project([u, v, rise]));
    return {
      kind: "rod", key: `rod-${index}`, order: Math.max(depth(leg.foot), depth(next.foot)) - 1 + 1e-3 * Math.min(depth(leg.foot), depth(next.foot)),
      points: hull(ends.flatMap((center) => circleAround(center, STRETCHER.radius, STRETCHER.segments))),
    };
  });
  const frame = [...legShapes, ...rods].sort((a, b) => a.order - b.order);

  const centerTop = plane.c + SEAT.thickness;
  const level = circleAround([0, 0], SEAT.radius + SEAT.levelOutset, SEAT.segments).map(([u, v]) => project([u, v, centerTop]));
  const seat = seatFaces(project, plane);
  // The goal lies on the seat: its baseline follows the seat's slope across the page, letters kept upright.
  const [goalX, goalCenterY] = project([0, 0, centerTop]);
  const slope = Math.round(((project([100, -100, plane.a * 100 - plane.b * 100])[1] - project([0, 0, 0])[1]) / (project([100, -100, 0])[0] - project([0, 0, 0])[0])) * 1000) / 1000;
  const sheared = ([x, y]) => [x, y + slope * (x - goalX)];
  const [left, right] = [goalX - goal.width / 2 - GOAL.inset, goalX + goal.width / 2 + GOAL.inset];
  const [upper, lower] = [goalCenterY - goal.height / 2 - GOAL.inset, goalCenterY + goal.height / 2 + GOAL.inset];
  const goalOnSeat = [[left, upper], [right, upper], [right, lower], [left, lower]].every((corner) => insidePolygon(sheared(corner), [seat.top]));

  const shadows = [
    { kind: "cast", points: circleAround([0, 0], LEG.foot + FLOOR_SHADOW.outset, SEAT.segments).map(([u, v]) => project([u, v, 0])) },
    ...legs.map((leg) => ({ kind: "contact", points: contactShadow(project, circleAround(leg.foot, LEG.footRadius, LEG.segments), 0, FLOOR_SHADOW.spread) })),
  ];
  const stool = boundsOf([...frame.flatMap((shape) => shape.points), ...seat.top, ...seat.sides[0].points, ...level, ...shadows.flatMap((shadow) => shadow.points)]);

  const labels = legs.map((leg) => {
    const text = texts[leg.index];
    if (leg.index === 1) {
      const [x, y] = project([...leg.foot, 0]);
      const top = stool.maxY + LABEL.gap;
      return { index: leg.index, text, anchor: "middle", x: roundCoordinate(x), y: roundCoordinate(top), from: [roundCoordinate(x), roundCoordinate(y + LEG.footRadius)], to: [roundCoordinate(x), roundCoordinate(top - LABEL.textGap)], box: [x - text.width / 2, top, x + text.width / 2, top + text.height] };
    }
    const sign = leg.index === 0 ? -1 : 1, z = LABEL.share * leg.height;
    const [x, y] = project([...axisAt(leg, z), z]);
    const end = sign < 0 ? stool.minX - LABEL.gap : stool.maxX + LABEL.gap, textX = end + sign * LABEL.textGap;
    const top = y - text.height / 2;
    return {
      index: leg.index, text, anchor: sign < 0 ? "end" : "start", x: roundCoordinate(textX), y: roundCoordinate(top),
      from: [roundCoordinate(x + sign * radiusAt(leg, z)), roundCoordinate(y)], to: [roundCoordinate(end), roundCoordinate(y)],
      box: sign < 0 ? [textX - text.width, top, textX, top + text.height] : [textX, top, textX + text.width, top + text.height],
    };
  });
  const goalPosition = {
    x: roundCoordinate(goalX),
    y: roundCoordinate(goalOnSeat ? goalCenterY - goal.height / 2 : Math.min(stool.minY, ...labels.map((label) => label.box[1])) - GOAL.inset - goal.height),
    transform: goalOnSeat ? `matrix(1 ${slope} 0 1 0 ${roundCoordinate(-slope * goalX)})` : undefined,
  };
  return { frame, shadows, level, seat, goal: goalPosition, stool, labels };
}

export function layoutStool(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const texts = parameters.pillars.map((pillar) => measureLabel(pillar, parameters, style, measureText, localize));
  const goal = wrapLines(parameters.goal, { style: style.title, maxWidth: GOAL.width, wordCap: Infinity, measureText });
  const note = wrapLines(localize("Leg heights are drawn to scale: {0} out of {1}. The dashed ring is level.", [parameters.valueLabel, localize.decimal(parameters.scoreMax)]), { style: TYPE_SCALE.small, maxWidth: NOTE.width, measureText });
  const extent = (stool) => {
    const front = stool.labels.find((label) => label.index === 1);
    const noteTop = front.box[3] + NOTE.gap;
    const heading = stool.goal.transform ? [] : [[stool.goal.x - goal.width / 2, stool.goal.y], [stool.goal.x + goal.width / 2, stool.goal.y + goal.height]];
    return { noteTop, bounds: boundsOf([...heading, ...stool.labels.flatMap((label) => [label.box.slice(0, 2), label.box.slice(2)]), [stool.stool.minX, stool.stool.minY], [stool.stool.maxX, stool.stool.maxY], [front.x - note.width / 2, noteTop + note.height], [front.x + note.width / 2, noteTop]]) };
  };
  const draft = extent(stoolAt(isometricProjection({ x: 0, y: 0, ...VIEW }), parameters, texts, goal));
  const stool = stoolAt(isometricProjection({ x: Math.ceil(padding - draft.bounds.minX), y: Math.ceil(padding - draft.bounds.minY), ...VIEW }), parameters, texts, goal);
  const { noteTop, bounds } = extent(stool);
  const front = stool.labels.find((label) => label.index === 1);
  return {
    ...stool, goalText: goal, note: { text: note, x: front.x, y: roundCoordinate(noteTop) },
    width: evenCeil(bounds.maxX + padding), height: evenCeil(bounds.maxY + padding),
  };
}

export function StoolBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent, fills = prismFaceFills(accent, theme), ink = accentShade(accent, theme);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    {layout.shadows.map((shadow, index) => <SolidShadow key={index} points={shadow.points} kind={shadow.kind} />)}
    {layout.frame.map((shape) => <StyleShape key={shape.key} points={shape.points} color={shape.kind === "leg" ? fills.left : fills.right} treatment={paint} radius={0} light={shape.kind === "leg" ? "round" : "upright"} />)}
    <polygon points={layout.level.map((point) => point.join(",")).join(" ")} fill="none" stroke={theme.colors.muted} strokeWidth={LINE_WIDTHS.hairline} strokeDasharray={DASHES.dashed} />
    <StyleSolid faces={layout.seat} color={accent} treatment={paint} labels={layout.goal.transform ? { top: <g transform={layout.goal.transform}><TextLines textLines={layout.goalText} x={layout.goal.x} y={layout.goal.y} anchor="middle" /></g> } : undefined} />
    {!layout.goal.transform && <TextLines textLines={layout.goalText} x={layout.goal.x} y={layout.goal.y} anchor="middle" textColor={ink} />}
    {layout.labels.map((label) => <g key={label.index}>
      <Connector x1={label.from[0]} y1={label.from[1]} x2={label.to[0]} y2={label.to[1]} color={theme.colors.muted} lineWidth={1} />
      <circle cx={label.from[0]} cy={label.from[1]} r={LABEL.dot} fill={theme.colors.muted} />
    </g>)}
    {layout.labels.map((label) => {
      const [title, score, description] = label.text.parts;
      const scoreY = label.y + title.height + LABEL.lineGap, descriptionY = scoreY + score.height + LABEL.lineGap;
      return <g key={label.index}>
        <TextLines textLines={title} x={label.x} y={label.y} anchor={label.anchor} textColor={theme.colors.strong} />
        <TextLines textLines={score} x={label.x} y={scoreY} anchor={label.anchor} textColor={ink} />
        <TextLines textLines={description} x={label.x} y={descriptionY} anchor={label.anchor} textColor={theme.colors.muted} />
      </g>;
    })}
    <TextLines textLines={layout.note.text} x={layout.note.x} y={layout.note.y} anchor="middle" textColor={theme.colors.muted} />
  </g>;
}
