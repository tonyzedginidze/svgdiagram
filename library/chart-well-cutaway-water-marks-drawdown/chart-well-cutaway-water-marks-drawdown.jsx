import React from "react";
import {
  englishLabels,
  Connector, Marker, STATUS_TONES, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, evenCeil, extrusionFaces, measureLines, mixHex,
  prismFaceFills, roundCoordinate, spreadLabels, styleGeometry, styleText, sumAmounts, useTheme, valueScale, wrapLines,
} from "svgdiagram-ai/kit";

// The view looks down at the section from the front: each grid unit toward the viewer (+v) drops squash px and moves
// shear px left, so the ground and the shaft's back wall recede up and to the right and the block shows its right side.
const VIEW = Object.freeze({ shear: 0.32, squash: 0.42 });
// The shaft: its inner radius, stone lining thickness, and the least depth of the value scale from floor to ground.
const SHAFT = Object.freeze({ radius: 64, wall: 14, depth: 300 });
// The earth block: earth beside the lining on each side, behind it, and the bedrock slab under the shaft floor.
const EARTH = Object.freeze({ side: 50, back: 36, bedrock: 16 });
// Courses of the shaft lining: their height and how many stones span the half shaft (alternate courses offset by half).
const COURSE = Object.freeze({ height: 24, stones: 6 });
// The rim above ground: courses of stones, each course this tall, stones per half ring, the joint between stones in
// degrees, and how far the rim stands out past the lining.
const RIM = Object.freeze({ courses: 2, course: 18, stones: 5, joint: 1.6, lip: 3 });
// The frame: post section, height from the rim to the ridge, how far behind the cut the posts, windlass and rope
// stand, the windlass height as a share of the posts and its section.
const FRAME = Object.freeze({ post: 10, height: 132, depth: -16, windlassAt: 0.56, windlass: 8 });
// The gable roof: its rise from eaves to ridge, half its depth front to back, overhang past the posts and slab thickness.
const ROOF = Object.freeze({ rise: 36, half: 30, overhang: 14, thickness: 5 });
// The bucket on the water: radius, wall, height and the rise of its handle.
const BUCKET = Object.freeze({ radius: 13, wall: 2, height: 18, handle: 9 });
// Curves are sampled at most every this many degrees.
const ARC_STEP = 7.5;
// The value scale on the block's left edge: tick count, tick length, gap to its labels and the gap between labels.
const AXIS = Object.freeze({ ticks: 6, tick: 6, gap: 6, labelGap: 4, headingGap: 8 });
// Labels right of the block: gap from it, gap before a leader's end, spacing, gap between the parts of a row,
// forecast width and the gap above it.
const LABEL = Object.freeze({ gap: 30, leaderGap: 6, spread: 6, inline: 8, width: 200, forecastGap: 2 });
// Material mixes from the theme's roles.
const TONE = Object.freeze({ stone: 0.22, earth: 0.4, bedrock: 0.45, water: 0.42, wood: 0.25, bucket: 0.3, joint: 0.18, mark: 0.35, stain: 0.12 });

const INNER = SHAFT.radius;
const OUTER = SHAFT.radius + SHAFT.wall;
const MIDDLE = (INNER + OUTER) / 2;
const HALF_WIDTH = OUTER + EARTH.side;
const BACK = OUTER + EARTH.back;

const viewProjection = ([x, y]) => ([u, v, z]) => [roundCoordinate(x + u - v * VIEW.shear), roundCoordinate(y + v * VIEW.squash - z)];

// [u, v] points on the back half of a circle around [cu, cv], from startAngle to endAngle (radians, pi to 2 pi spans
// the half behind the cut), sampled every ARC_STEP degrees.
function arcPoints(radius, startAngle = Math.PI, endAngle = 2 * Math.PI, [cu, cv] = [0, 0]) {
  const count = Math.max(1, Math.ceil(Math.abs(endAngle - startAngle) / ((ARC_STEP * Math.PI) / 180)));
  return Array.from({ length: count + 1 }, (_, step) => {
    const angle = startAngle + ((endAngle - startAngle) * step) / count;
    return [cu + radius * Math.cos(angle), cv + radius * Math.sin(angle)];
  });
}

const lift = (points, z) => points.map(([u, v]) => [u, v, z]);
const fullCircle = (radius, center) => arcPoints(radius, 0, 2 * Math.PI, center).slice(0, -1);

// The stones of one rim course: angle spans across the back half, alternate courses offset by half a stone, each
// shrunk by half a joint at every seam between stones.
function rimCourse(course) {
  const step = Math.PI / RIM.stones, offset = course % 2 ? step / 2 : 0, joint = (RIM.joint * Math.PI) / 360;
  const seams = Array.from({ length: RIM.stones + 1 }, (_, index) => Math.PI + offset + index * step).filter((angle) => angle > Math.PI + 1e-9 && angle < 2 * Math.PI - 1e-9);
  const bounds = [Math.PI, ...seams, 2 * Math.PI];
  return bounds.slice(1).map((end, index) => ({
    start: bounds[index] + (index > 0 ? joint : 0),
    end: end - (index < bounds.length - 2 ? joint : 0),
  }));
}

// Everything the cutaway paints, in grid units under one projection.
function wellScene(project, { depth, water, marks, minimum }) {
  const floor = -depth;
  const box = [[-HALF_WIDTH, 0], [HALF_WIDTH, 0], [HALF_WIDTH, -BACK], [-HALF_WIDTH, -BACK]];
  const bedrock = extrusionFaces(project, [box], floor - EARTH.bedrock, EARTH.bedrock);
  const earth = extrusionFaces(project, [[[-HALF_WIDTH, 0], ...arcPoints(OUTER), [HALF_WIDTH, 0], [HALF_WIDTH, -BACK], [-HALF_WIDTH, -BACK]]], floor, depth);

  const innerArc = arcPoints(INNER);
  const wallBetween = (low, high) => [...lift(innerArc, high), ...lift([...innerArc].reverse(), low)].map(project);
  const cut = (from, to, low, high) => [[from, 0, low], [to, 0, low], [to, 0, high], [from, 0, high]].map(project);
  const lining = {
    top: [...lift(arcPoints(OUTER), 0), ...lift([...innerArc].reverse(), 0)].map(project),
    sides: [
      { facing: "round", points: wallBetween(floor, 0) },
      { facing: "left", points: cut(-OUTER, -INNER, floor, 0) },
      { facing: "left", points: cut(INNER, OUTER, floor, 0) },
    ],
  };

  const courseLevels = Array.from({ length: Math.ceil(depth / COURSE.height) }, (_, index) => -index * COURSE.height);
  const joints = [
    ...courseLevels.slice(1).flatMap((z) => [
      lift(innerArc, z).map(project),
      [[-OUTER, 0, z], [-INNER, 0, z]].map(project),
      [[INNER, 0, z], [OUTER, 0, z]].map(project),
    ]),
    ...courseLevels.flatMap((top, band) => {
      const bottom = Math.max(floor, top - COURSE.height), step = Math.PI / COURSE.stones;
      return Array.from({ length: COURSE.stones }, (_, index) => Math.PI + (index + (band % 2 ? 0.5 : 0)) * step)
        .filter((angle) => angle > Math.PI + 1e-9)
        .map((angle) => [[INNER * Math.cos(angle), INNER * Math.sin(angle), top], [INNER * Math.cos(angle), INNER * Math.sin(angle), bottom]].map(project));
    }),
  ];

  const highest = marks.length ? marks[0] : water;
  const stain = highest > water ? wallBetween(water, highest) : null;
  const waterFaces = water > floor ? { top: lift(innerArc, water).map(project), sides: [{ facing: "left", points: cut(-INNER, INNER, floor, water) }] } : null;

  const rimTop = RIM.courses * RIM.course;
  const rim = Array.from({ length: RIM.courses }, (_, course) => rimCourse(course)
    .map((stone) => ({ stone, ring: [...arcPoints(OUTER + RIM.lip, stone.start, stone.end), ...arcPoints(INNER, stone.end, stone.start)] }))
    .sort((a, b) => Math.max(...a.ring.map(([, v]) => v)) - Math.max(...b.ring.map(([, v]) => v)))
    .map(({ ring }) => extrusionFaces(project, [ring], course * RIM.course, RIM.course))).flat();

  const ridge = rimTop + FRAME.height, eaves = ridge - ROOF.rise;
  const roofEnd = MIDDLE + ROOF.overhang, front = FRAME.depth + ROOF.half, back = FRAME.depth - ROOF.half, slab = ROOF.thickness;
  const postTop = ridge - (ROOF.rise * MIDDLE) / roofEnd - slab;
  const square = (u, v, half) => [[u - half, v - half], [u + half, v - half], [u + half, v + half], [u - half, v + half]];
  const posts = [-MIDDLE, MIDDLE].map((u) => extrusionFaces(project, [square(u, FRAME.depth, FRAME.post / 2)], rimTop, postTop - rimTop));
  const windlassZ = rimTop + (postTop - rimTop) * FRAME.windlassAt;
  const reach = MIDDLE - FRAME.post / 2, half = FRAME.windlass / 2;
  const windlass = extrusionFaces(project, [[[-reach, FRAME.depth - half], [reach, FRAME.depth - half], [reach, FRAME.depth + half], [-reach, FRAME.depth + half]]], windlassZ, FRAME.windlass);
  // The ridge runs front to back over the shaft's axis, so the gable faces the viewer.
  const roof = {
    left: [[-roofEnd, back, eaves], [-roofEnd, front, eaves], [0, front, ridge], [0, back, ridge]].map(project),
    right: [[0, back, ridge], [0, front, ridge], [roofEnd, front, eaves], [roofEnd, back, eaves]].map(project),
    eave: [[roofEnd, front, eaves - slab], [roofEnd, back, eaves - slab], [roofEnd, back, eaves], [roofEnd, front, eaves]].map(project),
    gable: [[-roofEnd, front, eaves - slab], [-roofEnd, front, eaves], [0, front, ridge], [roofEnd, front, eaves], [roofEnd, front, eaves - slab], [0, front, ridge - slab]].map(project),
  };

  const bucketCenter = [0, FRAME.depth];
  const bucketBase = Math.max(floor, water);
  const bucketTop = bucketBase + BUCKET.height;
  const bucket = extrusionFaces(project, [fullCircle(BUCKET.radius, bucketCenter), fullCircle(BUCKET.radius - BUCKET.wall, bucketCenter).reverse()], bucketBase, BUCKET.height);
  const handle = Array.from({ length: 9 }, (_, step) => {
    const angle = Math.PI - (Math.PI * step) / 8;
    return project([BUCKET.radius * Math.cos(angle), FRAME.depth, bucketTop + BUCKET.handle * Math.sin(angle)]);
  });
  const rope = [project([0, FRAME.depth, windlassZ]), project([0, FRAME.depth, bucketTop + BUCKET.handle])];

  const minimumLine = {
    sides: [[[-HALF_WIDTH, 0, minimum], [-INNER, 0, minimum]].map(project), [[INNER, 0, minimum], [HALF_WIDTH, 0, minimum]].map(project)],
    across: minimum <= water ? [[-INNER, 0, minimum], [INNER, 0, minimum]].map(project) : lift(innerArc, minimum).map(project),
  };

  return {
    bedrock, earth, lining, joints, stain, water: waterFaces, rim, posts, windlass, roof, bucket, handle, rope, minimumLine,
    marks: marks.map((z) => lift(innerArc, z).map(project)),
  };
}

function sceneExtent(scene) {
  const solids = [scene.bedrock, scene.earth, scene.lining, ...scene.rim, ...scene.posts, scene.windlass];
  const points = [
    ...solids.flatMap((faces) => [...faces.top, ...faces.sides.flatMap((side) => side.points)]),
    ...Object.values(scene.roof).flat(),
  ];
  return {
    minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
    minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
  };
}

// How many periods remain until the minimum if the latest drop repeats, as displayed text.
function forecastText({ observations, minimum, timeUnit }, format, localize) {
  const latest = observations.at(-1), previous = observations.at(-2);
  if (latest.value <= minimum) return localize(latest.value === minimum ? "Already at this level in {0}" : "Already below this level in {0}", [latest.label]);
  const drop = sumAmounts([previous.value, -latest.value]);
  const periods = sumAmounts([latest.value, -minimum]) / drop;
  const rounded = Math.round(periods * 10) / 10;
  const count = Number.isInteger(periods) ? String(periods) : localize("about {0}", [localize.decimal(rounded)]);
  return localize("Reached in {0} {1} if the {2} drop from {3} to {4} repeats", [count, timeUnit, format(drop), previous.label, latest.label]);
}

export function layoutWellCutaway(parameters, measureText, options, localize = englishLabels) {
  const { observations, minimum, minimumLabel, valueLabel, prefix, suffix } = parameters;
  const { padding } = styleGeometry(options);
  const values = observations.map((observation) => observation.value);
  const drops = observations.slice(1).map((observation, index) => sumAmounts([observations[index].value, -observation.value]));
  const scale = valueScale([0, ...values, minimum], { ticks: AXIS.ticks });
  const format = amountFormatter([...values, minimum, ...drops, ...scale.ticks], { prefix, suffix }, localize.language);

  const ticks = scale.ticks.map((value) => ({ value, text: measureLines([format(value)], { style: TYPE_SCALE.small, measureText }) }));
  const depth = Math.ceil(Math.max(SHAFT.depth, scale.minimumLength(ticks.map((tick) => tick.text.height), AXIS.labelGap)));
  const level = (value) => roundCoordinate(-depth + scale.position(value) * depth);
  const heading = wrapLines(valueLabel, { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const tickWidth = Math.max(...ticks.map((tick) => tick.text.width));
  const leftReach = Math.max(tickWidth + AXIS.gap, heading.width) + AXIS.tick;

  const geometry = { depth, water: level(values.at(-1)), marks: values.slice(0, -1).map(level), minimum: level(minimum) };
  const draft = sceneExtent(wellScene(viewProjection([0, 0]), geometry));
  const origin = [roundCoordinate(padding + leftReach + HALF_WIDTH), roundCoordinate(padding - draft.minY)];
  const project = viewProjection(origin);
  const scene = wellScene(project, geometry);
  const extent = sceneExtent(scene);
  const blockLeft = project([-HALF_WIDTH, 0, 0])[0];

  const axis = ticks.map((tick) => {
    const y = project([-HALF_WIDTH, 0, level(tick.value)])[1];
    return { ...tick, y, x: blockLeft - AXIS.tick - AXIS.gap, from: [blockLeft - AXIS.tick, y], to: [blockLeft, y] };
  });
  const headingBlock = { lines: heading, x: blockLeft - AXIS.tick, top: roundCoordinate(axis.at(-1).y - axis.at(-1).text.height / 2 - AXIS.headingGap - heading.height) };

  const title = (text, style) => measureLines([text], { style, measureText });
  const rows = observations.map((observation, index) => {
    const parts = [
      { kind: "period", text: title(observation.label, TYPE_SCALE.bodyStrong) },
      { kind: "value", text: title(format(observation.value), TYPE_SCALE.body) },
      ...(index > 0 ? [{ kind: "drop", text: title(format(-drops[index - 1]), TYPE_SCALE.small) }] : []),
    ];
    const z = index === observations.length - 1 ? geometry.water : geometry.marks[index];
    return { kind: index === observations.length - 1 ? "current" : "mark", index, parts, anchor: project([INNER, 0, z]), height: Math.max(...parts.map((part) => part.text.height)) };
  });
  const minimumParts = [{ kind: "period", text: title(minimumLabel, TYPE_SCALE.bodyStrong) }, { kind: "value", text: title(format(minimum), TYPE_SCALE.body) }];
  const forecast = wrapLines(forecastText(parameters, format, localize), { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const minimumRow = {
    kind: "minimum", index: observations.length, parts: minimumParts, forecast, anchor: project([HALF_WIDTH, 0, geometry.minimum]),
    height: Math.max(...minimumParts.map((part) => part.text.height)) + LABEL.forecastGap + forecast.height,
  };

  const labelX = roundCoordinate(extent.maxX + LABEL.gap);
  const blocks = [...rows, minimumRow];
  const leadHeight = (block) => Math.max(...block.parts.map((part) => part.text.height));
  const tops = spreadLabels(blocks.map((block) => ({ center: block.anchor[1] - leadHeight(block) / 2 + block.height / 2, height: block.height })), { top: padding, gap: LABEL.spread });
  const labels = blocks.map((block, index) => {
    const top = tops[index];
    let x = labelX;
    const parts = block.parts.map((part) => {
      const placed = { ...part, x, y: top + (leadHeight(block) - part.text.height) / 2 };
      x += part.text.width + LABEL.inline;
      return placed;
    });
    return {
      ...block, top, parts, right: Math.max(x - LABEL.inline, block.forecast ? labelX + block.forecast.width : 0),
      forecastY: top + leadHeight(block) + LABEL.forecastGap,
      leader: { from: block.anchor, to: [labelX - LABEL.leaderGap, roundCoordinate(top + leadHeight(block) / 2)] },
    };
  });

  return {
    width: evenCeil(Math.max(extent.maxX, ...labels.map((label) => label.right)) + padding),
    height: evenCeil(Math.max(extent.maxY, ...labels.map((label) => label.top + label.height)) + padding),
    scene, axis, heading: headingBlock, labels,
  };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

export function WellCutawayBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const negative = STATUS_TONES.negative;
  const material = {
    stone: mixHex(colors.rule, colors.surface, TONE.stone),
    earth: mixHex(colors.rule, colors.muted, TONE.earth),
    bedrock: mixHex(colors.muted, colors.rule, TONE.bedrock),
    water: mixHex(accent, colors.surface, TONE.water),
    wood: mixHex(colors.muted, colors.strong, TONE.wood),
    bucket: mixHex(colors.muted, colors.surface, TONE.bucket),
  };
  const joint = mixHex(material.stone, colors.strong, TONE.joint);
  const markInk = mixHex(accent, colors.strong, TONE.mark);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const roofFills = prismFaceFills(material.wood, theme);
  const { scene } = layout;
  const ink = { period: colors.strong, value: colors.body, drop: colors.muted };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <StyleSolid faces={scene.bedrock} color={material.bedrock} treatment={paint} />
    <StyleSolid faces={scene.earth} color={material.earth} treatment={paint} />
    <StyleSolid faces={scene.lining} color={material.stone} treatment={paint} />
    {scene.stain && <polygon points={pointList(scene.stain)} fill={accent} fillOpacity={TONE.stain} />}
    {scene.joints.map((points, index) => <polyline key={index} points={pointList(points)} fill="none" stroke={joint} strokeWidth={1} strokeLinecap="round" />)}
    {scene.marks.map((points, index) => <polyline key={index} points={pointList(points)} fill="none" stroke={markInk} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />)}
    {scene.water && <StyleSolid faces={scene.water} color={material.water} treatment={paint} />}
    {[...scene.minimumLine.sides, scene.minimumLine.across].map((points, index) => (
      <polyline key={index} points={pointList(points)} fill="none" stroke={negative} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    ))}
    {scene.rim.map((faces, index) => <StyleSolid key={index} faces={faces} color={material.stone} treatment={paint} />)}
    <polyline points={pointList(scene.rope)} fill="none" stroke={colors.muted} strokeWidth={1.5} />
    <StyleSolid faces={scene.bucket} color={material.bucket} treatment={paint} />
    <polyline points={pointList(scene.handle)} fill="none" stroke={colors.muted} strokeWidth={1.5} strokeLinecap="round" />
    <StyleSolid faces={scene.posts[0]} color={material.wood} treatment={paint} />
    <StyleSolid faces={scene.windlass} color={material.wood} treatment={paint} />
    <StyleSolid faces={scene.posts[1]} color={material.wood} treatment={paint} />
    <StyleShape points={scene.roof.left} color={roofFills.top} treatment={paint} radius={0} />
    <StyleShape points={scene.roof.right} color={roofFills.right} treatment={paint} radius={0} />
    <StyleShape points={scene.roof.eave} color={roofFills.right} treatment={paint} radius={0} light="upright" />
    <StyleShape points={scene.roof.gable} color={roofFills.left} treatment={paint} radius={0} light="upright" />

    {layout.axis.map((tick) => <g key={tick.value}>
      <Connector x1={tick.from[0]} y1={tick.from[1]} x2={tick.to[0]} y2={tick.to[1]} color={colors.muted} lineWidth={1} />
      <TextLines textLines={tick.text} x={tick.x} y={roundCoordinate(tick.y - tick.text.height / 2)} anchor="end" textColor={colors.muted} />
    </g>)}
    <TextLines textLines={layout.heading.lines} x={layout.heading.x} y={layout.heading.top} anchor="end" textColor={colors.strong} />

    {layout.labels.map((label) => {
      const tone = label.kind === "minimum" ? negative : label.kind === "current" ? accent : markInk;
      return <g key={label.index}>
        <Connector x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={label.kind === "minimum" ? negative : colors.muted} lineWidth={1} />
        {label.kind !== "minimum" && <Marker x={label.leader.from[0]} y={label.leader.from[1]} size="sm" color={tone} />}
        {label.parts.map((part) => (
          <TextLines key={part.kind} textLines={part.text} x={part.x} y={part.y}
            textColor={label.kind === "minimum" && part.kind === "period" ? accentShade(negative, theme) : label.kind === "current" && part.kind === "value" ? accentShade(accent, theme) : ink[part.kind]} />
        ))}
        {label.forecast && <TextLines textLines={label.forecast} x={label.parts[0].x} y={label.forecastY} textColor={colors.body} />}
      </g>;
    })}
  </g>;
}
