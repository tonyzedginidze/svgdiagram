import React from "react";
import {
  englishLabels,
  Connector, Pill, SOLID_FACE_RADIUS, SolidShadow, StyleShape, Surface, TYPE_SCALE, TextFitError, TextLines, TitleBlock, boxesOverlap, evenCeil, insidePolygon,
  intersectParts, measurePill, mixHex, prismFaceFills, roundCoordinate, seriesColors, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The road lies on the ground (y = 0) of a world whose x runs right and z runs toward the viewer, one unit being the
// road's width. It is a slab thickness units high whose centerline runs right along z = 0 for top units, turns toward the
// viewer round a circle of radius turn, runs back left and toward the viewer at slant degrees off the x axis, turns
// round the same radius to run right again along z = depth, and ends at x = end. The turn radius exceeds half the width,
// so the inner edge of each hairpin is a small arc of its own rather than a pinch. Centerline samples are step units apart.
const ROAD = Object.freeze({ width: 1, thickness: 0.32, top: 6.6, turn: 0.74, slant: 50, depth: 6.2, end: 10.6, step: 0.06 });
// A pinhole camera centered on the road's span, standing height units above the ground and back units in front of the
// near run, aimed at the ground aim units in front of the far run; focal is page pixels per unit of depth. It looks down
// steeply enough that the band's apparent width grows along the road with the camera's nearness, rather than swelling
// wherever the road turns across the view.
const CAMERA = Object.freeze({ height: 9, back: 3, aim: 2.6, focal: 640 });
// How far the floor contact under the road spreads past its footprint, in world units.
const CONTACT = Object.freeze({ spread: 0.07 });
// The stud lying on the road's top at each milestone seam: its outer radius and its colored core, in world units,
// sampled at segments points.
const STUD = Object.freeze({ outer: 0.17, core: 0.09, segments: 40 });
// The seam drawn across the band at each phase boundary, and the lit rim along the top of each wall.
const SEAM = Object.freeze({ width: 1.5, opacity: 0.95 });
const RIM = Object.freeze({ width: 1, opacity: 0.75 });
// How far a wall facing left moves toward the theme's light role, and one facing right toward its shade role; walls
// facing the viewer straight on keep the phase color.
const SHADE = Object.freeze({ lit: 0.14, shaded: 0.24 });
// Milestone text: wrapped to width px, set gap px beside its vertical leader, the date pill pillGap px above the title.
// A leader runs at least minReach px past the road and grows by step px until its block keeps clearance px from the road,
// every placed block and leader; past maxReach px there is no room. Placements are compared by their whole leader length,
// the run across the road included; one against its seam's preferred direction (up from the far run, down from the near
// run) costs turnCost px more, one against its side sideCost px.
const LABEL = Object.freeze({ width: 150, gap: 9, pillGap: 6, minReach: 14, step: 3, clearance: 10, maxReach: 420, turnCost: 50, sideCost: 30 });
// The schematic note under the road, gap px below the lowest mark.
const NOTE = Object.freeze({ gap: 16, width: 460, text: "Schematic road: equal segments show order, not elapsed time" });

const sub = (a, b) => a.map((value, index) => value - b[index]);
const dot = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const normalized = (a) => a.map((value) => value / Math.hypot(...a));
const toPoints = (points) => points.map((point) => point.join(",")).join(" ");
const boxPolygon = ({ left, top, right, bottom }) => [[left, top], [right, top], [right, bottom], [left, bottom]];
const grown = (box, by) => ({ left: box.left - by, top: box.top - by, right: box.right + by, bottom: box.bottom + by });
const boundsOf = (points) => ({
  left: Math.min(...points.map(([x]) => x)), top: Math.min(...points.map(([, y]) => y)),
  right: Math.max(...points.map(([x]) => x)), bottom: Math.max(...points.map(([, y]) => y)),
});

// The camera's projection of a world [x, y, z] point to the page, before the body is moved into place.
function perspective(eye, target, focal) {
  const forward = normalized(sub(target, eye)), right = normalized(cross(forward, [0, 1, 0])), up = cross(right, forward);
  return (point) => {
    const offset = sub(point, eye), depth = dot(offset, forward);
    return [focal * dot(offset, right) / depth, -focal * dot(offset, up) / depth];
  };
}

// The road's centerline as five pieces, each giving the ground point [x, z] and heading (radians from +x toward +z) a
// distance along it: the far run, the turn toward the viewer, the slanted run back, the turn out of it and the near run.
function centerline() {
  const { top, turn: radius, depth, end } = ROAD, slant = (ROAD.slant * Math.PI) / 180, back = Math.PI - slant;
  const diagonal = (depth - 2 * radius * (1 + Math.cos(slant))) / Math.sin(slant);
  const firstTurn = [top, radius];
  const diagonalStart = [top + radius * Math.sin(slant), radius * (1 + Math.cos(slant))];
  const diagonalEnd = [diagonalStart[0] - diagonal * Math.cos(slant), diagonalStart[1] + diagonal * Math.sin(slant)];
  const secondTurn = [diagonalEnd[0] + radius * Math.sin(slant), depth - radius];
  if (!(diagonal > 0) || !(end > secondTurn[0])) throw new Error("The road's runs do not meet as a switchback");
  const pieces = [
    { length: top, at: (d) => ({ point: [d, 0], heading: 0 }) },
    { length: radius * back, at: (d) => {
      const angle = d / radius;
      return { point: [firstTurn[0] + radius * Math.sin(angle), firstTurn[1] - radius * Math.cos(angle)], heading: angle };
    } },
    { length: diagonal, at: (d) => ({ point: [diagonalStart[0] - d * Math.cos(slant), diagonalStart[1] + d * Math.sin(slant)], heading: back }) },
    { length: radius * back, at: (d) => {
      const angle = back - d / radius;
      return { point: [secondTurn[0] - radius * Math.sin(angle), secondTurn[1] + radius * Math.cos(angle)], heading: angle };
    } },
    { length: end - secondTurn[0], at: (d) => ({ point: [secondTurn[0] + d, depth], heading: 0 }) },
  ];
  const starts = pieces.reduce((list, piece) => [...list, list.at(-1) + piece.length], [0]);
  const length = starts.at(-1);
  const at = (distance) => {
    const found = pieces.findIndex((_, position) => distance <= starts[position + 1]);
    const index = found < 0 ? pieces.length - 1 : found;
    return pieces[index].at(distance - starts[index]);
  };
  return { length, boundaries: starts, at, pieceOf: (distance) => pieces.findIndex((_, position) => distance < starts[position + 1]) };
}

// The distances sampled along the road: every step, every piece boundary and every seam, so each seam is a sample and
// every turn starts and ends exactly on one.
function sampleDistances(road, seams) {
  const count = Math.ceil(road.length / ROAD.step);
  const all = [...Array.from({ length: count + 1 }, (_, index) => Math.min(road.length, (index * road.length) / count)), ...road.boundaries, ...seams];
  return [...new Set(all.map((value) => Math.round(value * 1e9) / 1e9))].sort((a, b) => a - b);
}

const leftOf = (heading) => [-Math.sin(heading), Math.cos(heading)];

// One phase's piece of the slab: its top face and the runs of each side wall the camera sees, each run one continuous
// strip with its mean outward normal, so a wall bending round a turn stays one face.
function segmentFaces(samples, from, to, project, eye) {
  const half = ROAD.width / 2, lift = ROAD.thickness;
  const edge = (sample, sign, height) => project([sample.point[0] + sign * half * sample.left[0], height, sample.point[1] + sign * half * sample.left[1]]);
  const slice = samples.slice(from, to + 1);
  const top = [...slice.map((sample) => edge(sample, 1, lift)), ...[...slice].reverse().map((sample) => edge(sample, -1, lift))];
  const walls = [1, -1].flatMap((sign) => {
    const runs = [];
    let run = null;
    for (let index = 0; index < slice.length - 1; index++) {
      const a = slice[index], b = slice[index + 1];
      const middle = [0, 1].map((axis) => (a.point[axis] + b.point[axis]) / 2 + sign * half * (a.left[axis] + b.left[axis]) / 2);
      const normal = normalized([0, 1].map((axis) => sign * (a.left[axis] + b.left[axis])));
      const seen = dot(normal, [eye[0] - middle[0], eye[2] - middle[1]]) > 0;
      if (!seen) {
        run = null;
        continue;
      }
      if (!run) runs.push(run = { samples: [a], normals: [] });
      run.samples.push(b);
      run.normals.push(normal);
    }
    return runs.map(({ samples: runSamples, normals }) => {
      const topEdge = runSamples.map((sample) => edge(sample, sign, lift));
      return {
        normal: normalized([0, 1].map((axis) => normals.reduce((sum, normal) => sum + normal[axis], 0))),
        topEdge,
        points: [...runSamples.map((sample) => edge(sample, sign, 0)), ...[...topEdge].reverse()],
      };
    });
  });
  return { top, walls };
}

const circle = (project, [x, z], radius, height) => Array.from({ length: STUD.segments }, (_, index) => {
  const angle = (index * 2 * Math.PI) / STUD.segments;
  return project([x + radius * Math.cos(angle), height, z + radius * Math.sin(angle)]);
});

// A milestone's text block: its date pill over its wrapped title and description.
function measureBlock(milestone, measureText, options) {
  const maxWidth = LABEL.width * styleGeometry(options).textScale;
  const pill = measurePill(milestone.date, { size: "sm", measureText });
  const text = wrapTitleBlock({ title: milestone.title, description: milestone.description }, {
    maxWidth, wordCap: maxWidth * 1.4, measureText, style: { title: styleText(options).title, description: TYPE_SCALE.small },
  });
  return { pill, text, width: Math.ceil(Math.max(pill.width, text.width)), height: pill.height + LABEL.pillGap + text.height };
}

// Where a vertical leader from a stud, going dir (-1 up, 1 down), may end: past the road it starts on by minReach, and
// short of any other part of the road it would run into.
function leaderRoom(stud, dir, polygons) {
  const inside = (y) => polygons.some(({ polygon, box }) => stud.x >= box.left && stud.x <= box.right && y >= box.top && y <= box.bottom && insidePolygon([stud.x, y], [polygon]));
  let distance = 0;
  while (distance < LABEL.maxReach && inside(stud.y + dir * distance)) distance += 1;
  const exit = distance;
  while (distance < LABEL.maxReach && !inside(stud.y + dir * distance)) distance += 1;
  return { across: exit, from: exit + LABEL.minReach, to: distance - LABEL.clearance };
}

// Places every milestone's block beside a vertical leader from its stud: up with the block to its left, or down with the
// block to its right, either side allowed at a cost, at the shortest reach that keeps the block clear of the road and of
// the blocks and leaders already placed. Studs on the far run prefer up, on the near run down, and on the slanted run
// they alternate, so neighbours fall into the two open corners of the Z. No block may stand in the open run a later
// stud's leader has on that stud's preferred side, or it would wall that stud in.
function placeLabels(studs, blocks, polygons) {
  const placed = [];
  const hitsRoad = (box) => polygons.some(({ polygon, box: bounds }) => boxesOverlap(box, bounds, 0) && intersectParts(boxPolygon(box), polygon).length > 0);
  let slanted = 0;
  const preferences = studs.map((stud) => (stud.part === "far" ? -1 : stud.part === "near" ? 1 : (slanted++ % 2 === 0 ? -1 : 1)));
  const rooms = studs.map((stud) => Object.fromEntries([-1, 1].map((dir) => [dir, leaderRoom(stud, dir, polygons)])));
  const wallsIn = (box, later) => later.some((stud) => {
    const dir = preferences[stud.index], room = rooms[stud.index][dir];
    const [near, far] = [stud.y + dir * room.from, stud.y + dir * room.to];
    return stud.x >= box.left - LABEL.clearance && stud.x <= box.right + LABEL.clearance
      && box.bottom >= Math.min(near, far) && box.top <= Math.max(near, far);
  });
  for (const stud of studs) {
    const block = blocks[stud.index], preferred = preferences[stud.index], later = studs.slice(stud.index + 1);
    let best = null;
    for (const dir of [-1, 1]) {
      const room = rooms[stud.index][dir];
      for (const side of ["start", "end"]) {
        const cost = room.across + (dir === preferred ? 0 : LABEL.turnCost) + ((dir === -1) === (side === "end") ? 0 : LABEL.sideCost);
        for (let reach = room.from; reach <= room.to; reach += LABEL.step) {
          if (best && reach + cost >= best.score) break;
          const end = stud.y + dir * reach;
          const top = dir === -1 ? end : end - block.height;
          const left = side === "end" ? stud.x - LABEL.gap - block.width : stud.x + LABEL.gap;
          const box = { left, right: left + block.width, top, bottom: top + block.height };
          const leader = { left: stud.x - 1, right: stud.x + 1, top: Math.min(stud.y, end), bottom: Math.max(stud.y, end) };
          const clear = !wallsIn(box, later) && !hitsRoad(grown(box, LABEL.clearance))
            && placed.every((other) => !boxesOverlap(box, other.box, LABEL.clearance) && !boxesOverlap(leader, other.box, LABEL.clearance) && !boxesOverlap(box, other.leader, LABEL.clearance));
          if (clear) {
            best = { score: reach + cost, index: stud.index, dir, side, box, leader, end };
            break;
          }
        }
      }
    }
    if (!best) return null;
    placed.push(best);
  }
  return placed.sort((a, b) => a.index - b.index);
}

function layoutRoad({ milestones }, measureText, options, focal, localize) {
  const road = centerline();
  const seams = milestones.map((_, index) => ((index + 1) * road.length) / (milestones.length + 1));
  const samples = sampleDistances(road, seams).map((distance) => {
    const { point, heading } = road.at(distance);
    return { distance, point, left: leftOf(heading) };
  });
  const xs = samples.map((sample) => sample.point[0]);
  const middle = (Math.min(...xs) + Math.max(...xs)) / 2;
  const eye = [middle, CAMERA.height, ROAD.depth + CAMERA.back];
  const project = perspective(eye, [middle, 0, CAMERA.aim], focal);

  const cuts = [0, ...seams.map((seam) => samples.findIndex((sample) => sample.distance === Math.round(seam * 1e9) / 1e9)), samples.length - 1];
  const segments = cuts.slice(0, -1).map((from, index) => ({ index, ...segmentFaces(samples, from, cuts[index + 1], project, eye) }));
  const half = ROAD.width / 2, lift = ROAD.thickness;
  const seamLines = seams.map((_, index) => {
    const sample = samples[cuts[index + 1]];
    const at = (sign, height) => project([sample.point[0] + sign * half * sample.left[0], height, sample.point[1] + sign * half * sample.left[1]]);
    const walls = segments[index + 1].walls.filter((wall) => wall.topEdge[0].join() === at(1, lift).join() || wall.topEdge[0].join() === at(-1, lift).join());
    return { across: [at(1, lift), at(-1, lift)], downs: walls.map((wall) => [wall.topEdge[0], wall.points[0]]) };
  });
  const contactSamples = samples.map((sample) => ({ ...sample, spread: half + CONTACT.spread }));
  const contact = [
    ...contactSamples.map((sample) => project([sample.point[0] + sample.spread * sample.left[0], 0, sample.point[1] + sample.spread * sample.left[1]])),
    ...[...contactSamples].reverse().map((sample) => project([sample.point[0] - sample.spread * sample.left[0], 0, sample.point[1] - sample.spread * sample.left[1]])),
  ];
  const diagonalPart = (distance) => {
    const piece = road.pieceOf(distance);
    return piece <= 1 ? "far" : piece >= 3 ? "near" : "slanted";
  };
  const studs = seams.map((seam, index) => {
    const sample = samples[cuts[index + 1]];
    const outer = circle(project, sample.point, STUD.outer, lift), core = circle(project, sample.point, STUD.core, lift);
    const [x, y] = project([sample.point[0], lift, sample.point[1]]);
    return { index, part: diagonalPart(seam), x: roundCoordinate(x), y: roundCoordinate(y), outer, core };
  });

  const polygons = [
    { polygon: contact },
    ...segments.flatMap((segment) => [segment.top, ...segment.walls.map((wall) => wall.points)].map((polygon) => ({ polygon }))),
  ].map(({ polygon }) => ({ polygon, box: boundsOf(polygon) }));
  const blocks = milestones.map((milestone) => measureBlock(milestone, measureText, options));
  const labels = placeLabels(studs, blocks, polygons);
  if (!labels) return null;

  const content = boundsOf([...contact, ...segments.flatMap((segment) => [...segment.top, ...segment.walls.flatMap((wall) => wall.points)]), ...labels.flatMap((label) => boxPolygon(label.box))]);
  const note = wrapLines(localize(NOTE.text), { style: TYPE_SCALE.small, maxWidth: NOTE.width, measureText });
  const noteBox = { left: content.left, top: content.bottom + NOTE.gap, right: content.left + note.width, bottom: content.bottom + NOTE.gap + note.height };
  const all = { ...content, right: Math.max(content.right, noteBox.right), bottom: noteBox.bottom };
  const geometry = styleGeometry(options), pad = geometry.padding;
  const dx = pad - all.left, dy = pad - all.top;
  const move = (points) => points.map(([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)]);

  return {
    width: evenCeil(all.right - all.left + pad * 2),
    height: evenCeil(all.bottom - all.top + pad * 2),
    geometry,
    contact: move(contact),
    segments: segments.map((segment) => ({
      index: segment.index,
      top: move(segment.top),
      walls: segment.walls.map((wall) => ({ normal: wall.normal, topEdge: move(wall.topEdge), points: move(wall.points) })),
    })),
    seams: seamLines.map((seam) => ({ across: move(seam.across), downs: seam.downs.map(move) })),
    studs: studs.map((stud) => ({ index: stud.index, outer: move(stud.outer), core: move(stud.core) })),
    labels: labels.map((label) => {
      const block = blocks[label.index], stud = studs[label.index], end = label.side === "end";
      const box = { left: label.box.left + dx, top: label.box.top + dy, right: label.box.right + dx };
      return {
        index: label.index,
        block,
        anchor: end ? "end" : "start",
        x: roundCoordinate(end ? box.right : box.left),
        pillX: roundCoordinate(end ? box.right - block.pill.width : box.left),
        top: roundCoordinate(box.top),
        leader: { x: roundCoordinate(stud.x + dx), from: roundCoordinate(stud.y + dy), to: roundCoordinate(label.end + dy) },
      };
    }),
    note: { lines: note, x: roundCoordinate(noteBox.left + dx), y: roundCoordinate(noteBox.top + dy) },
  };
}

export function layoutZSwitchbackBand(parameters, measureText, options, localize = englishLabels) {
  // Keep the text size fixed and give dense milestone layouts more room between bands and studs.
  for (const scale of [1, 1.15, 1.3, 1.5, 1.75, 2]) {
    const layout = layoutRoad(parameters, measureText, options, CAMERA.focal * scale, localize);
    if (layout) return layout;
  }
  throw new TextFitError("The road leaves no clear room for its milestone labels; shorten the milestone descriptions");
}

// A wall's color where its outward ground normal points: lighter as it turns left toward the light, darker as it turns
// right away from it, the phase color when it faces the viewer.
function wallColor(base, [x], theme) {
  const [light, shade] = theme.mode === "dark" ? [theme.colors.strong, theme.colors.surface] : [theme.colors.surface, theme.colors.strong];
  return x <= 0 ? mixHex(base, light, SHADE.lit * -x) : mixHex(base, shade, SHADE.shaded * x);
}

export function ZSwitchbackBandBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const count = layout.studs.length;
  const phases = seriesColors(count, { palette: options.palette || colors.palette, theme });
  const bases = [colors.edge, ...phases];
  const paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const lit = theme.mode !== "dark";
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <SolidShadow kind="contact" points={layout.contact} />
    {layout.segments.map((segment) => {
      const base = bases[segment.index], seam = layout.seams[segment.index - 1];
      return <g key={segment.index}>
        {segment.walls.map((wall, index) => (
          <StyleShape key={index} points={wall.points} color={wallColor(base, wall.normal, theme)} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />
        ))}
        <StyleShape points={segment.top} color={prismFaceFills(base, theme).top} treatment={paint} radius={SOLID_FACE_RADIUS} />
        {lit && segment.walls.map((wall, index) => (
          <polyline key={index} points={toPoints(wall.topEdge)} fill="none" stroke={colors.surface} strokeOpacity={RIM.opacity} strokeWidth={RIM.width} strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {seam && [seam.across, ...seam.downs].map((line, index) => (
          <polyline key={`seam-${index}`} points={toPoints(line)} fill="none" stroke={colors.surface} strokeOpacity={SEAM.opacity} strokeWidth={SEAM.width} strokeLinecap="round" />
        ))}
      </g>;
    })}
    {layout.labels.map((label) => (
      <Connector key={label.index} x1={label.leader.x} y1={label.leader.from} x2={label.leader.x} y2={label.leader.to} />
    ))}
    {layout.studs.map((stud) => <g key={stud.index}>
      <polygon points={toPoints(stud.outer)} fill={colors.surface} />
      <polygon points={toPoints(stud.core)} fill={phases[stud.index]} />
    </g>)}
    {layout.labels.map((label) => <g key={label.index}>
      <Pill pill={label.block.pill} x={label.pillX} y={label.top} color={phases[label.index]} />
      <TitleBlock titleBlock={label.block.text} x={label.x} y={label.top + label.block.pill.height + LABEL.pillGap} anchor={label.anchor} />
    </g>)}
    <TextLines textLines={layout.note.lines} x={layout.note.x} y={layout.note.y} textColor={colors.muted} />
  </g>;
}
