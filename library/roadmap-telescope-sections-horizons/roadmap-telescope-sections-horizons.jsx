import React from "react";
import {
  BULLET, BULLET_GEOMETRY, Bullet, Connector, StyleSolid, TYPE_SCALE, TextLines, accentShade, evenCeil, extrusionFaces, mixHex, rampColors, roundCoordinate, spreadLabels,
  styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The viewer stands right of, in front of and a little above the spyglass: yaw and elevation in degrees. The axis is
// kept level on the page, so section lengths read straight along it.
const VIEW = Object.freeze({ yaw: 24, elevation: 14 });
// The drawn-out tubes span length px in total; radii widen from first (eyepiece section) to last (objective section);
// round sections are sampled every 360 / segments degrees.
const TUBE = Object.freeze({ length: 700, first: 13, last: 34, segments: 40 });
// Collars stand proud of the tube they hold by rise px and run width px; the lens hood is hood px long; the eyepiece
// cup juts eyepiece px behind the first section at cup times its radius.
const COLLAR = Object.freeze({ rise: 3, width: 8, hood: 16, eyepiece: 16, cup: 0.72 });
// The objective lens fills glass of the hood's radius; its reflection arcs from start to end degrees between inner and
// outer shares of that radius.
const LENS = Object.freeze({ glass: 0.8, inner: 0.5, outer: 0.66, start: 105, end: 175, reflection: 0.7 });
// The stand: a rail clearance px below the widest collar, height px tall and depth px deep, overhang px past each end,
// on two posts half post px wide at shares along the tubes; ticks run tick px down its front, minor ones only when units
// are at least minor px apart; values sit valueGap px below the rail.
const STAND = Object.freeze({ clearance: 16, height: 12, depth: 18, overhang: 18, post: 4, posts: [0.3, 0.78], tick: 6, minor: 7, valueGap: 5, tickWidth: 1 });
// Horizon blocks: text at most width px wide, the duration gap px after the name, the list listGap px below the
// header with pointGap px between points, blocks gap px apart and their lower edges leader px above the highest
// section, the leader stopping end px short of the block.
const LABEL = Object.freeze({ width: 176, gap: 18, durationGap: 6, listGap: 6, pointGap: 2, leader: 26, end: 6, dot: 3 });
// Section tones run from the accent (nearest horizon) toward this share of the surface (farthest).
const TONE = Object.freeze({ faintest: 0.55 });

const radians = (degrees) => (degrees * Math.PI) / 180;

// Page projection of world [x along the axis, y up, z toward the viewer]: an orthographic view sheared so the axis
// stays level, still a parallel projection.
function worldProjection(x0, y0) {
  const yaw = radians(VIEW.yaw), elevation = radians(VIEW.elevation);
  const depthX = -Math.sin(yaw), depthY = Math.sin(elevation) / Math.cos(yaw), rise = Math.cos(elevation);
  return ([x, y, z]) => [roundCoordinate(x0 + x + z * depthX), roundCoordinate(y0 - y * rise + z * depthY)];
}

// A section's own frame: [u, v] across the tube and z along it toward the lens, turned so the shared light (from above
// and +v) falls from straight above: the upper half of each tube takes the lit side's color, the lower half the shade.
const tubeView = (project) => ([u, v, z]) => project([z, (v - u) / Math.SQRT2, (u + v) / Math.SQRT2]);

function circle(radius) {
  return Array.from({ length: TUBE.segments }, (_, index) => {
    const angle = (2 * Math.PI * index) / TUBE.segments;
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  });
}

function cylinder(project, radius, from, to) {
  return extrusionFaces(tubeView(project), [circle(radius)], from, to - from);
}

// An axis-aligned world box with the faces the viewer sees: its top, its front (lit) and its +x end (shaded).
function worldBox(project, [x0, y0, z0], [x1, y1, z1]) {
  return {
    top: [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]].map(project),
    sides: [
      { facing: "left", points: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]].map(project) },
      { facing: "right", points: [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]].map(project) },
    ],
  };
}

const facePoints = (faces) => [faces.top, ...faces.sides.map((side) => side.points)].flat();

function measureBlock(horizon, durationUnit, measureText, style) {
  const name = wrapLines(horizon.name, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const duration = wrapLines(`${horizon.duration} ${durationUnit}`, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const indent = BULLET_GEOMETRY.dot.width + BULLET.gap;
  const points = horizon.points.map((point) => wrapLines(point, { style: TYPE_SCALE.small, maxWidth: LABEL.width - indent, wordCap: Infinity, measureText }));
  const inline = name.lines.length === 1 && name.width + LABEL.durationGap + duration.width <= LABEL.width;
  const headerHeight = inline ? Math.max(name.height, duration.height) : name.height + duration.height;
  const listHeight = points.reduce((sum, point) => sum + point.height, 0) + LABEL.pointGap * (points.length - 1);
  return {
    name, duration, points, indent, inline, headerHeight,
    width: Math.ceil(Math.max(inline ? name.width + LABEL.durationGap + duration.width : Math.max(name.width, duration.width), indent + Math.max(...points.map((point) => point.width)))),
    height: headerHeight + LABEL.listGap + listHeight,
  };
}

export function layoutTelescopeHorizons({ durationUnit, horizons }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const total = horizons.reduce((sum, horizon) => sum + horizon.duration, 0);
  const unit = TUBE.length / total, last = horizons.length - 1;
  const project = worldProjection(0, 0);

  let start = 0;
  const sections = horizons.map((horizon, index) => {
    const radius = TUBE.first + ((TUBE.last - TUBE.first) * index) / last;
    const from = start, to = start + horizon.duration * unit;
    start = to;
    return { index, radius, from, to };
  });
  const cumulative = [0, ...horizons.map((_, index) => horizons.slice(0, index + 1).reduce((sum, horizon) => sum + horizon.duration, 0))];

  // Pieces in paint order, from the eyepiece (farthest from the viewer) to the lens hood (nearest).
  const pieces = [{ kind: "collar", faces: cylinder(project, sections[0].radius * COLLAR.cup, -COLLAR.eyepiece, 0) }];
  for (const section of sections) {
    const tubeEnd = section.index === last ? section.to - COLLAR.hood : section.to;
    pieces.push({ kind: "collar", faces: cylinder(project, section.radius + COLLAR.rise, section.from, section.from + COLLAR.width) });
    pieces.push({ kind: "tube", index: section.index, faces: cylinder(project, section.radius, section.from + COLLAR.width, tubeEnd) });
  }
  const hoodRadius = sections[last].radius + COLLAR.rise;
  const hood = cylinder(project, hoodRadius, TUBE.length - COLLAR.hood, TUBE.length);
  pieces.push({ kind: "collar", faces: hood });

  const lensRing = (from, to, radius) => {
    const steps = 10;
    return Array.from({ length: steps + 1 }, (_, step) => {
      const angle = radians(from + ((to - from) * step) / steps);
      return project([TUBE.length, radius * Math.sin(angle), radius * Math.cos(angle)]);
    });
  };
  const lens = {
    glass: circle(hoodRadius * LENS.glass).map(([u, v]) => tubeView(project)([u, v, TUBE.length])),
    reflection: [...lensRing(LENS.start, LENS.end, hoodRadius * LENS.outer), ...lensRing(LENS.end, LENS.start, hoodRadius * LENS.inner)],
  };

  // The stand: a rail under the widest collar and posts rising into the tubes' undersides, hidden where they enter.
  const railTop = -(hoodRadius + STAND.clearance), railBottom = railTop - STAND.height;
  const railFrom = -COLLAR.eyepiece - STAND.overhang, railTo = TUBE.length + STAND.overhang;
  const rail = worldBox(project, [railFrom, railBottom, -STAND.depth / 2], [railTo, railTop, STAND.depth / 2]);
  const posts = STAND.posts.map((share) => {
    const x = share * TUBE.length, section = sections.find((candidate) => x <= candidate.to) ?? sections[last];
    return worldBox(project, [x - STAND.post, railTop, -STAND.post], [x + STAND.post, -section.radius / 2, STAND.post]);
  });
  const tickAt = (value, length) => [
    project([value * unit, railTop, -STAND.depth / 2]), project([value * unit, railTop, STAND.depth / 2]), project([value * unit, railTop - length, STAND.depth / 2]),
  ];
  const ticks = cumulative.map((value) => tickAt(value, STAND.tick));
  const minorTicks = unit >= STAND.minor ? Array.from({ length: total - 1 }, (_, index) => index + 1).filter((value) => !cumulative.includes(value)).map((value) => tickAt(value, 0).slice(0, 2)) : [];
  const valueTop = project([0, railBottom, STAND.depth / 2])[1] + STAND.valueGap;
  const values = cumulative.map((value, index) => {
    const text = wrapLines(index === cumulative.length - 1 ? `${value} ${durationUnit}` : String(value), { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const x = ticks[index][2][0];
    return { text, x, y: valueTop, left: x - text.width / 2, right: x + text.width / 2 };
  });
  values.slice(1).forEach((value, index) => {
    if (value.left < values[index].right + LABEL.durationGap) throw new RangeError("Neighbouring scale values overlap; a horizon is too short for its value");
  });

  // Horizon blocks above the tubes, lower edges aligned, each spread as close over its section as the gap allows.
  const blocks = horizons.map((horizon) => measureBlock(horizon, durationUnit, measureText, style));
  const anchors = sections.map((section) => project([(section.from + COLLAR.width + section.to - (section.index === last ? COLLAR.hood : 0)) / 2, section.radius, 0]));
  const lefts = spreadLabels(blocks.map((block, index) => ({ center: anchors[index][0], height: block.width })), { top: -Infinity, gap: LABEL.gap });
  const tubeTop = Math.min(...pieces.flatMap((piece) => facePoints(piece.faces)).map(([, y]) => y));
  const base = tubeTop - LABEL.leader;
  const labels = blocks.map((block, index) => {
    const x = lefts[index], top = base - block.height;
    const to = [roundCoordinate(Math.min(Math.max(anchors[index][0], x + LABEL.end), x + block.width - LABEL.end)), roundCoordinate(base + LABEL.end)];
    let y = top + block.headerHeight + LABEL.listGap;
    const points = block.points.map((point) => {
      const placed = { point, y };
      y += point.height + LABEL.pointGap;
      return placed;
    });
    return { index, block, x, top, leader: { from: anchors[index], to }, points };
  });

  const all = [
    ...pieces.flatMap((piece) => facePoints(piece.faces)), ...facePoints(rail),
    ...labels.flatMap((label) => [[label.x, label.top], [label.x + label.block.width, base]]),
    ...values.flatMap((value) => [[value.left, value.y], [value.right, value.y + value.text.height]]),
  ];
  const minX = Math.min(...all.map(([x]) => x)), minY = Math.min(...all.map(([, y]) => y));
  const maxX = Math.max(...all.map(([x]) => x)), maxY = Math.max(...all.map(([, y]) => y));
  return {
    shift: [roundCoordinate(padding - minX), roundCoordinate(padding - minY)],
    width: evenCeil(maxX - minX + 2 * padding), height: evenCeil(maxY - minY + 2 * padding),
    pieces, lens, rail, posts, ticks, minorTicks, values, labels, count: horizons.length,
  };
}

const line = (points) => points.map((point) => point.join(",")).join(" ");

export function TelescopeHorizonsBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const tones = rampColors(accent, layout.count, { faintest: TONE.faintest, theme }).reverse();
  const metal = theme.colors.muted, standColor = theme.colors.rule;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
    <StyleSolid faces={layout.rail} color={standColor} treatment={paint} />
    {layout.minorTicks.map((tick, index) => <polyline key={index} points={line(tick)} fill="none" stroke={theme.colors.muted} strokeWidth={STAND.tickWidth} strokeOpacity={0.6} />)}
    {layout.ticks.map((tick, index) => <polyline key={index} points={line(tick)} fill="none" stroke={theme.colors.strong} strokeWidth={STAND.tickWidth} />)}
    {layout.values.map((value, index) => <TextLines key={index} textLines={value.text} x={value.x} y={value.y} anchor="middle" textColor={index === layout.values.length - 1 ? theme.colors.strong : theme.colors.muted} />)}
    {layout.posts.map((post, index) => <StyleSolid key={index} faces={post} color={standColor} treatment={paint} />)}
    {layout.pieces.map((piece, index) => <StyleSolid key={index} faces={piece.faces} color={piece.kind === "tube" ? tones[piece.index] : metal} treatment={paint} />)}
    <polygon points={line(layout.lens.glass)} fill={mixHex(accent, theme.colors.strong, 0.55)} />
    <polygon points={line(layout.lens.reflection)} fill={theme.colors.surface} fillOpacity={LENS.reflection} />
    {layout.labels.map((label) => <Connector key={label.index} x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={theme.colors.muted} lineWidth={1} />)}
    {layout.labels.map((label) => <circle key={label.index} cx={label.leader.from[0]} cy={label.leader.from[1]} r={LABEL.dot} fill={accentShade(tones[label.index], theme)} stroke={theme.colors.surface} strokeWidth={1} />)}
    {layout.labels.map((label) => {
      const { block } = label, shade = accentShade(tones[label.index], theme);
      const durationX = block.inline ? label.x + block.name.width + LABEL.durationGap : label.x;
      const durationY = block.inline ? label.top + (block.name.height - block.duration.height) / 2 : label.top + block.name.height;
      return <g key={label.index}>
        <TextLines textLines={block.name} x={label.x} y={label.top} textColor={shade} />
        <TextLines textLines={block.duration} x={roundCoordinate(durationX)} y={roundCoordinate(durationY)} textColor={theme.colors.muted} />
        {label.points.map(({ point, y }, index) => <g key={index}>
          <Bullet x={label.x} y={y} lineSpacing={TYPE_SCALE.small.lineSpacing} color={tones[label.index]} />
          <TextLines textLines={point} x={label.x + block.indent} y={y} textColor={theme.colors.body} />
        </g>)}
      </g>;
    })}
  </g>;
}
