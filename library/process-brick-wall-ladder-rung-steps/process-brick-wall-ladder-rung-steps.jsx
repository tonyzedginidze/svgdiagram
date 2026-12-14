import React from "react";
import {
  Badge, BADGE_SIZES, Connector, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, accentShade, boxFaces, castShadow, contactShadow, evenCeil, measureBadgeLabel,
  roundCoordinate, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A parallel view of [u, v, z] that looks at the wall's long front almost straight on: u runs right and slightly down,
// v (the wall's thickness, toward the viewer) left and down, z straight up.
const VIEW = Object.freeze({ ux: 0.96, uy: 0.22, vx: 0.52, vy: 0.36 });
// Each course is between min and max px tall, tall enough to hold one rung per step at the ladder's pitch; a brick is
// ratio times as long as a course is tall, a course holds about length px of bricks (at least bricks), the wall is
// thickness deep, and mortar joints are mortar px wide.
const WALL = Object.freeze({ courseMin: 30, courseMax: 46, ratio: 2.4, length: 380, bricks: 4, thickness: 34, mortar: 1.5, contact: 2 });
// The ladder leans at lean degrees, width apart between its rails' outer edges, rail px wide and deep, starting inset
// bricks from the wall's left end. Rungs are rung px square, at least pitch px apart along the rails, the first offset
// of a pitch up from the floor; the rails reach over px past the wall's top edge (at least overMin).
const LADDER = Object.freeze({ lean: 66, width: 58, rail: 7, depth: 8, inset: 0.3, rung: 5, pitch: 32, offset: 0.6, over: 0.9, overMin: 18 });
// Labels stand gap px clear of the drawing: steps on the left (a numbered badge, then text textGap away) and the
// blockers on the right; both stacks keep spread px between blocks.
const LABEL = Object.freeze({ gap: 34, badge: "sm", textGap: 10, step: 200, blocker: 180, titleGap: 2, spread: 12, headingGap: 8, dot: 2.5 });

const projection = (x, y) => ([u, v, z]) => [roundCoordinate(x + u * VIEW.ux - v * VIEW.vx), roundCoordinate(y + u * VIEW.uy + v * VIEW.vy - z)];
// The direction toward the viewer: the one [u, v, z] direction the view collapses to a point, rising toward the eye.
const TOWARD_VIEWER = (() => {
  const vector = [VIEW.vx, VIEW.ux, VIEW.vx * VIEW.uy + VIEW.ux * VIEW.vy], length = Math.hypot(...vector);
  return vector.map((value) => value / length);
})();

const add = (...vectors) => vectors.reduce((sum, vector) => sum.map((value, axis) => value + vector[axis]));
const scale = (vector, factor) => vector.map((value) => value * factor);
const unit = (vector) => scale(vector, 1 / Math.hypot(...vector));
const dot = (a, b) => a.reduce((sum, value, axis) => sum + value * b[axis], 0);

// The visible faces of a box with three perpendicular edge vectors from origin, in StyleSolid's terms: its most upward
// visible face is the top, and each other visible face shades as the box face it turns toward.
function tiltedBoxFaces(project, origin, edges) {
  const faces = edges.flatMap((edge, axis) => {
    const [first, second] = edges.filter((_, other) => other !== axis);
    return [1, -1].map((sign) => {
      const base = sign > 0 ? add(origin, edge) : origin;
      return { normal: scale(unit(edge), sign), points: [base, add(base, first), add(base, first, second), add(base, second)] };
    });
  }).filter((face) => dot(face.normal, TOWARD_VIEWER) > 1e-6);
  const top = faces.reduce((highest, face) => (face.normal[2] > highest.normal[2] ? face : highest), faces[0]);
  return {
    top: top.points.map(project),
    sides: faces.filter((face) => face !== top).map((face) => ({ facing: face.normal[1] - face.normal[0] >= -1e-6 ? "left" : "right", points: face.points.map(project) })),
  };
}

// Courses are numbered from the base. The top course always runs the wall's full length; the courses below alternate
// between half a brick in from each end and full, so the ends are toothed and the joints stagger.
function wallGeometry(courses, steps) {
  const lean = (LADDER.lean * Math.PI) / 180;
  const course = Math.min(WALL.courseMax, Math.max(WALL.courseMin, Math.ceil((steps * LADDER.pitch * Math.sin(lean)) / courses)));
  const brick = Math.round(course * WALL.ratio);
  const count = Math.max(WALL.bricks, Math.round(WALL.length / brick));
  const length = count * brick, height = course * courses;
  const spans = Array.from({ length: courses }, (_, index) => {
    const inset = (courses - 1 - index) % 2 === 1;
    return { index, inset, start: inset ? brick / 2 : 0, end: inset ? length - brick / 2 : length, bottom: index * course };
  });
  return { lean, course, brick, length, height, spans };
}

function ladderGeometry(wall, steps) {
  const { lean, height } = wall, thickness = WALL.thickness;
  const reach = height / Math.sin(lean), foot = height / Math.tan(lean);
  const along = [0, -Math.cos(lean), Math.sin(lean)], front = [0, Math.sin(lean), Math.cos(lean)];
  // The rails' back line runs from the floor up to the wall's top front edge, where the ladder rests.
  const back = (distance) => [0, thickness + foot - Math.cos(lean) * distance, Math.sin(lean) * distance];
  const pitch = reach / steps, length = reach + Math.max(LADDER.overMin, pitch * LADDER.over);
  const left = wall.brick * LADDER.inset, right = left + LADDER.width;
  const rail = (u) => ({ origin: add(back(0), [u, 0, 0]), edges: [[LADDER.rail, 0, 0], scale(along, length), scale(front, LADDER.depth)] });
  const rungs = Array.from({ length: steps }, (_, index) => {
    const distance = pitch * (index + LADDER.offset);
    const center = add(back(distance), scale(front, LADDER.depth / 2));
    return {
      index, center: add(center, [left, 0, 0]),
      origin: add(center, [left + LADDER.rail, 0, 0], scale(along, -LADDER.rung / 2), scale(front, -LADDER.rung / 2)),
      edges: [[LADDER.width - 2 * LADDER.rail, 0, 0], scale(along, LADDER.rung), scale(front, LADDER.rung)],
    };
  });
  return { rails: [rail(left), rail(right - LADDER.rail)], rungs };
}

function measureTexts({ steps, blockers, blockersLabel }, measureText, options) {
  const style = styleText(options);
  return {
    steps: steps.map((step, index) => {
      const title = wrapLines(step.title, { style: style.title, maxWidth: LABEL.step, wordCap: Infinity, measureText });
      const description = wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: LABEL.step, wordCap: Infinity, measureText });
      return {
        title, description, number: measureBadgeLabel(String(index + 1), { size: LABEL.badge, measureText }),
        block: title.height + LABEL.titleGap + description.height, width: Math.ceil(Math.max(title.width, description.width)),
      };
    }),
    heading: wrapLines(blockersLabel, { style: style.title, maxWidth: LABEL.blocker, wordCap: Infinity, measureText }),
    blockers: blockers.map((blocker) => wrapLines(blocker.label, { style: TYPE_SCALE.body, maxWidth: LABEL.blocker, wordCap: Infinity, measureText })),
  };
}

function placeAt(origin, { wall, ladder, texts }) {
  const project = projection(...origin), thickness = WALL.thickness;
  const courses = wall.spans.map((span) => {
    const faces = boxFaces(project, [span.start, 0, span.bottom], [span.end - span.start, thickness, wall.course]);
    const joints = Array.from({ length: Math.round((span.end - span.start) / wall.brick) - 1 }, (_, joint) => span.start + (joint + 1) * wall.brick);
    const below = wall.spans[span.index - 1];
    const seam = below && [Math.max(span.start, below.start), Math.min(span.end, below.end)];
    return {
      index: span.index, faces,
      frontJoints: joints.map((u) => [project([u, thickness, span.bottom]), project([u, thickness, span.bottom + wall.course])]),
      topJoints: joints.map((u) => [project([u, 0, span.bottom + wall.course]), project([u, thickness, span.bottom + wall.course])]),
      seam: seam && [project([seam[0], thickness, span.bottom]), project([seam[1], thickness, span.bottom])],
      end: project([span.end, thickness / 2, span.bottom + wall.course / 2]),
    };
  });
  const footprint = [[0, 0], [wall.length, 0], [wall.length, thickness], [0, thickness]];
  const shadows = [{ kind: "cast", points: castShadow(project, footprint, 0, wall.height) }, { kind: "contact", points: contactShadow(project, footprint, 0, WALL.contact) }];
  const rails = ladder.rails.map((rail) => tiltedBoxFaces(project, rail.origin, rail.edges));
  const rungs = ladder.rungs.map((rung) => ({ index: rung.index, faces: tiltedBoxFaces(project, rung.origin, rung.edges), end: project(rung.center) }));

  const solidPoints = [...courses.flatMap((course) => [course.faces.top, course.faces.left, course.faces.right]), ...rails.flatMap((rail) => [rail.top, ...rail.sides.map((side) => side.points)]), ...shadows.map((shadow) => shadow.points)].flat();
  const solids = { minX: Math.min(...solidPoints.map(([x]) => x)), maxX: Math.max(...solidPoints.map(([x]) => x)), minY: Math.min(...solidPoints.map(([, y]) => y)) };

  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;
  const stepHeights = texts.steps.map((text) => Math.max(badgeSize, text.block));
  const stepTops = spreadLabels(rungs.map((rung, index) => ({ center: rung.end[1], height: stepHeights[index] })), { top: -Infinity, gap: LABEL.spread });
  const badgeX = solids.minX - LABEL.gap - badgeSize;
  const steps = rungs.map((rung, index) => {
    const text = texts.steps[index], y = stepTops[index] + stepHeights[index] / 2, titleY = y - text.block / 2;
    return {
      index, text, leader: { from: rung.end, to: [roundCoordinate(badgeX + badgeSize), roundCoordinate(y)] },
      badgeX: roundCoordinate(badgeX), badgeY: roundCoordinate(y - badgeSize / 2), textX: roundCoordinate(badgeX - LABEL.textGap),
      titleY: roundCoordinate(titleY), descriptionY: roundCoordinate(titleY + text.title.height + LABEL.titleGap),
      left: badgeX - LABEL.textGap - text.width, top: stepTops[index], bottom: stepTops[index] + stepHeights[index],
    };
  });

  const blockerX = solids.maxX + LABEL.gap;
  const topCourse = courses[courses.length - 1];
  const blocks = [{ center: topCourse.end[1] - wall.course - texts.heading.height / 2, height: texts.heading.height + LABEL.headingGap }, ...courses.map((course) => ({ center: course.end[1], height: texts.blockers[course.index].height }))];
  const blockTops = spreadLabels(blocks, { top: -Infinity, gap: LABEL.spread });
  const blockers = courses.map((course) => {
    const text = texts.blockers[course.index], top = blockTops[course.index + 1];
    return {
      index: course.index, text, x: roundCoordinate(blockerX), y: roundCoordinate(top),
      leader: { from: course.end, to: [roundCoordinate(blockerX - LABEL.textGap), roundCoordinate(top + text.height / 2)] },
      right: blockerX + text.width, bottom: top + text.height,
    };
  });
  const heading = { text: texts.heading, x: roundCoordinate(blockerX), y: roundCoordinate(blockTops[0]), right: blockerX + texts.heading.width };

  const bounds = {
    minX: Math.min(...steps.map((step) => step.left)),
    maxX: Math.max(solids.maxX, heading.right, ...blockers.map((blocker) => blocker.right)),
    minY: Math.min(solids.minY, heading.y, ...steps.map((step) => step.top)),
    maxY: Math.max(...solidPoints.map(([, y]) => y), ...steps.map((step) => step.bottom), ...blockers.map((blocker) => blocker.bottom)),
  };
  return { bounds, courses, shadows, rails, rungs, steps, blockers, heading };
}

export function layoutBrickWallLadder(parameters, measureText, options) {
  const { padding } = styleGeometry(options);
  const wall = wallGeometry(parameters.blockers.length, parameters.steps.length);
  const geometry = { wall, ladder: ladderGeometry(wall, parameters.steps.length), texts: measureTexts(parameters, measureText, options) };
  const draft = placeAt([0, 0], geometry).bounds;
  const placed = placeAt([Math.ceil(padding - draft.minX), Math.ceil(padding - draft.minY)], geometry);
  return { ...placed, width: evenCeil(placed.bounds.maxX + padding), height: evenCeil(placed.bounds.maxY + padding) };
}

function Mortar({ lines, color }) {
  return lines.map(([from, to], index) => <line key={index} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={color} strokeWidth={WALL.mortar} strokeLinecap="butt" />);
}

export function BrickWallLadderBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const mortar = theme.colors.surface, top = layout.courses.length - 1;
  return <g>
    {layout.shadows.map((shadow) => <SolidShadow key={shadow.kind} kind={shadow.kind} points={shadow.points} />)}
    {layout.courses.map((course) => (
      <StyleSolid key={course.index} faces={course.faces} color={accent} treatment={paint} labels={{
        left: <Mortar lines={[...course.frontJoints, ...(course.seam ? [course.seam] : [])]} color={mortar} />,
        ...(course.index === top && { top: <Mortar lines={course.topJoints} color={mortar} /> }),
      }} />
    ))}
    <StyleSolid faces={layout.rails[0]} color={theme.colors.line} treatment={paint} />
    {layout.rungs.map((rung) => <StyleSolid key={rung.index} faces={rung.faces} color={theme.colors.line} treatment={paint} />)}
    <StyleSolid faces={layout.rails[1]} color={theme.colors.line} treatment={paint} />
    {[...layout.steps, ...layout.blockers].map((label, index) => <g key={index}>
      <Connector x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={theme.colors.muted} lineWidth={1} />
      <circle cx={label.leader.from[0]} cy={label.leader.from[1]} r={LABEL.dot} fill={theme.colors.muted} />
    </g>)}
    {layout.steps.map((step) => <g key={step.index}>
      <Badge label={step.text.number} size={LABEL.badge} x={step.badgeX} y={step.badgeY} color={accent} variant="solid" />
      <TextLines textLines={step.text.title} x={step.textX} y={step.titleY} anchor="end" textColor={accentShade(accent, theme)} />
      <TextLines textLines={step.text.description} x={step.textX} y={step.descriptionY} anchor="end" textColor={theme.colors.muted} />
    </g>)}
    <TextLines textLines={layout.heading.text} x={layout.heading.x} y={layout.heading.y} textColor={theme.colors.strong} />
    {layout.blockers.map((blocker) => <TextLines key={blocker.index} textLines={blocker.text} x={blocker.x} y={blocker.y} textColor={theme.colors.body} />)}
  </g>;
}
