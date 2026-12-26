import React from "react";
import {
  englishLabels,
  Connector, SOLID_FACE_RADIUS, SolidShadow, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, boxFaces, contactShadow, evenCeil,
  extrusionFaces, prismFaceFills, roundCoordinate, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Page px per px of world length along the track (right and slightly up), across it toward the viewer (down and
// right) and straight up.
const VIEW = Object.freeze({ s: [0.95, -0.24], t: [0.46, 0.4], z: 1 });
// The track is thickness px thick with a front strip px before the stacks, runs lead px past the outer stacks (or the
// pane), then ends in an arrowhead head px long flaring flare px past each edge. Chevrons length px long, width px wide
// and stroke px thick point the way on its top between stacks; contact shadows spread shadow px.
const TRACK = Object.freeze({ thickness: 14, front: 10, lead: 30, head: 46, flare: 12, length: 14, width: 24, stroke: 6, shadow: 2 });
// Each slab is length px along the track, depth px across it and thickness px tall, stacked gap px apart; a stack keeps
// clear px from the next stage's stack or pane.
const SLAB = Object.freeze({ length: 64, depth: 50, thickness: 9, gap: 3, clear: 18 });
// The pane stands back px in from the track's back edge, depth px thick, with bars px wide and margin px around the
// loop; its glass is the accent at opacity.
const PANE = Object.freeze({ back: 4, depth: 6, bar: 7, margin: 12, opacity: 0.12 });
// The loop band is width px wide and depth px deep, gap px in front of the pane; it opens open degrees at the bottom
// around the stack and ends in a head px half wide spanning headSpan degrees. Its radius is at least minRadius, its ends
// stand lift px above the track and its top clear px over the stack; arcs are sampled every step degrees.
const LOOP = Object.freeze({ width: 14, depth: 12, gap: 4, open: 84, head: 15, headSpan: 22, minRadius: 56, lift: 10, clear: 20, step: 4 });
// Stacks stand gap px in front of the loop.
const STACK = Object.freeze({ gap: 8 });
// Stage labels wrap at width px, stand drop px below the track's lowest edge under them and keep gap px apart; lineGap
// between their parts, unitGap between number and unit; leaders start at a dot of radius dot. The repeat label wraps at
// repeatWidth and sits rise px over the pane.
const LABEL = Object.freeze({ width: 150, drop: 18, gap: 20, lineGap: 3, unitGap: 4, dot: 3, repeatWidth: 220, rise: 10 });
// The key sits at the top left, its entries itemGap apart after a swatch slab and swatchGap, gap px clear of the scene.
const KEY = Object.freeze({ itemGap: 20, swatchGap: 8, gap: 16 });

// Depths across the track, from its back edge toward the viewer.
const DEPTH = (() => {
  const paneBack = PANE.back, paneFront = paneBack + PANE.depth, loopBack = paneFront + LOOP.gap, loopFront = loopBack + LOOP.depth;
  const stackBack = loopFront + STACK.gap, stackFront = stackBack + SLAB.depth;
  return Object.freeze({ paneBack, paneFront, loopBack, stackBack, stackFront, track: stackFront + TRACK.front });
})();

function viewProjection(x, y) {
  return ([u, v, z]) => [roundCoordinate(x - u * VIEW.s[0] + v * VIEW.t[0]), roundCoordinate(y - u * VIEW.s[1] + v * VIEW.t[1] - z * VIEW.z)];
}

// World points are [s along the track, t across it toward the viewer, z up]; the kit's u runs back along the track.
const kitPoint = ([s, t, z]) => [-s, t, z];
const floorRing = (points) => points.map(([s, t]) => [-s, t]);
// Upright solids standing in a plane across the view are extruded along t toward the viewer: their outline is [u, z].
const uprightView = (project) => ([u, z, t]) => project([u, t, z]);
const uprightRing = (points) => points.map(([s, z]) => [-s, z]);
const radians = (degrees) => (degrees * Math.PI) / 180;

// Heights of the slabs standing for units: whole slabs, then a thinner one for the remainder.
function slabHeights(units) {
  const whole = Math.floor(units), remainder = units - whole;
  return [...Array.from({ length: whole }, () => SLAB.thickness), ...(remainder > 0 ? [SLAB.thickness * remainder] : [])];
}

const stackHeight = (heights) => heights.reduce((sum, height) => sum + height, 0) + (heights.length - 1) * SLAB.gap;

// The loop around a stack of height: its radius and center height, so its open ends stand lift above the track and the
// inside of its crown clears the stack.
function loopGeometry(height) {
  const half = Math.cos(radians(LOOP.open / 2)), band = LOOP.width / 2;
  const radius = Math.max(LOOP.minRadius, Math.ceil((height + LOOP.clear + band * (1 - half) - LOOP.lift) / (1 + half)));
  const center = (radius + band) * half + LOOP.lift;
  const paneHalf = radius + LOOP.head + PANE.margin + PANE.bar;
  return { radius, center, paneHalf, paneHeight: Math.ceil(center + radius + band + PANE.margin + PANE.bar) };
}

// The loop's outline in [s, z]: a band from the bottom right up over the crown and down the left, ending in an
// arrowhead that points back into the stage.
function loopOutline(s, { radius, center }) {
  const start = LOOP.open / 2, tip = 360 - start, end = tip - LOOP.headSpan, band = LOOP.width / 2;
  const point = (degrees, reach) => [s + reach * Math.sin(radians(degrees)), center - reach * Math.cos(radians(degrees))];
  const sweep = [];
  for (let degrees = start; degrees < end; degrees += LOOP.step) sweep.push(degrees);
  sweep.push(end);
  return [
    ...sweep.map((degrees) => point(degrees, radius + band)), point(end, radius + LOOP.head), point(tip, radius), point(end, radius - LOOP.head),
    ...[...sweep].reverse().map((degrees) => point(degrees, radius - band)),
  ];
}

const rect = ([s0, s1], [a0, a1]) => [[s0, a0], [s1, a0], [s1, a1], [s0, a1]];
const slabBox = (s, z, height) => ({ at: kitPoint([s + SLAB.length / 2, DEPTH.stackBack, z]), size: [SLAB.length, SLAB.depth, height] });
const facePoints = (faces) => [faces.top, ...(faces.holes ?? []), ...(faces.sides ? faces.sides.map((side) => side.points) : [faces.left, faces.right])];

function measureStage(stage, unit, format, style, measureText) {
  const title = wrapLines(stage.title, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const value = wrapLines(format(stage.count), { style: TYPE_SCALE.bodyStrong, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const units = wrapLines(unit, { style: TYPE_SCALE.body, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const description = wrapLines(stage.description, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const countWidth = value.width + LABEL.unitGap + units.width, countHeight = Math.max(value.height, units.height);
  return {
    title, value, units, description, countWidth, countHeight,
    width: Math.ceil(Math.max(title.width, countWidth, description.width)), height: title.height + LABEL.lineGap + countHeight + LABEL.lineGap + description.height,
  };
}

// The highest page y any polygon edge or box reaches between x0 and x1.
function topWithin(polygons, boxes, x0, x1) {
  let top = Infinity;
  polygons.forEach((points) => points.forEach(([ax, ay], index) => {
    const [bx, by] = points[(index + 1) % points.length];
    const from = Math.max(Math.min(ax, bx), x0), to = Math.min(Math.max(ax, bx), x1);
    if (from > to) return;
    const yAt = (x) => (ax === bx ? Math.min(ay, by) : ay + ((x - ax) * (by - ay)) / (bx - ax));
    top = Math.min(top, yAt(from), yAt(to));
  }));
  boxes.filter((box) => box.left <= x1 && box.right >= x0).forEach((box) => { top = Math.min(top, box.top); });
  return top;
}

function buildScene({ stages, repeatIndex, heights, loop, pitch, texts, repeatText }, project) {
  const centers = stages.map((_, index) => index * pitch);
  const repeatS = centers[repeatIndex];
  const start = Math.min(-SLAB.length / 2, repeatS - loop.paneHalf) - TRACK.lead;
  const end = Math.max(centers.at(-1) + SLAB.length / 2, repeatS + loop.paneHalf) + TRACK.lead;
  const track = extrusionFaces(project, [floorRing([
    [start, 0], [end, 0], [end, -TRACK.flare], [end + TRACK.head, DEPTH.track / 2], [end, DEPTH.track + TRACK.flare], [end, DEPTH.track], [start, DEPTH.track],
  ])], -TRACK.thickness, TRACK.thickness);
  const middle = (DEPTH.stackBack + DEPTH.stackFront) / 2;
  const chevrons = centers.slice(1).map((s, index) => {
    const m = (s + centers[index]) / 2, back = m - TRACK.length / 2, tip = m + TRACK.length / 2;
    return [[back, middle - TRACK.width / 2], [back + TRACK.stroke, middle - TRACK.width / 2], [tip, middle], [back + TRACK.stroke, middle + TRACK.width / 2], [back, middle + TRACK.width / 2], [tip - TRACK.stroke, middle]]
      .map(([a, b]) => project(kitPoint([a, b, 0])));
  });
  const stackFootprint = (s) => floorRing(rect([s - SLAB.length / 2, s + SLAB.length / 2], [DEPTH.stackBack, DEPTH.stackFront]));
  const paneSpan = [repeatS - loop.paneHalf, repeatS + loop.paneHalf];
  const shadows = [
    ...centers.map((s) => contactShadow(project, stackFootprint(s), 0, TRACK.shadow)),
    contactShadow(project, floorRing(rect(paneSpan, [DEPTH.paneBack, DEPTH.paneFront])), 0, TRACK.shadow),
  ];
  const stacks = centers.map((s, index) => {
    let z = 0;
    return heights[index].map((height) => {
      const faces = boxFaces(project, ...Object.values(slabBox(s, z, height)));
      z += height + SLAB.gap;
      return faces;
    });
  });
  const upright = uprightView(project);
  const hole = rect([paneSpan[0] + PANE.bar, paneSpan[1] - PANE.bar], [PANE.bar, loop.paneHeight - PANE.bar]);
  const pane = {
    frame: extrusionFaces(upright, [uprightRing(rect(paneSpan, [0, loop.paneHeight])), uprightRing(hole)], DEPTH.paneBack, PANE.depth),
    glass: hole.map(([s, z]) => project(kitPoint([s, (DEPTH.paneBack + DEPTH.paneFront) / 2, z]))),
    loop: extrusionFaces(upright, [uprightRing(loopOutline(repeatS, loop))], DEPTH.loopBack, LOOP.depth),
  };

  const slope = -VIEW.s[1] / VIEW.s[0];
  const labels = centers.map((s, index) => {
    const text = texts[index], dot = project(kitPoint([s, DEPTH.track, -TRACK.thickness / 2]));
    const edge = project(kitPoint([s, DEPTH.track, -TRACK.thickness]));
    const top = edge[1] + (text.width / 2) * slope + LABEL.drop;
    return { ...text, index, dot, center: dot[0], top: roundCoordinate(top), left: dot[0] - text.width / 2, right: dot[0] + text.width / 2 };
  });
  const crown = project(kitPoint([repeatS, DEPTH.paneFront, loop.paneHeight]));
  const repeat = { ...repeatText, center: crown[0], top: roundCoordinate(crown[1] - LABEL.rise - repeatText.height) };
  const polygons = [...facePoints(track), ...stacks.flat().flatMap(facePoints), ...facePoints(pane.frame), ...facePoints(pane.loop)];
  const boxes = [
    ...labels.map((label) => ({ left: label.left, right: label.right, top: label.top, bottom: label.top + label.height })),
    { left: repeat.center - repeat.width / 2, right: repeat.center + repeat.width / 2, top: repeat.top, bottom: repeat.top + repeat.height },
  ];
  const xs = [...polygons.flat().map(([x]) => x), ...boxes.flatMap((box) => [box.left, box.right])];
  const ys = [...polygons.flat().map(([, y]) => y), ...boxes.flatMap((box) => [box.top, box.bottom])];
  return {
    track, chevrons, shadows, stacks, pane, repeatIndex, labels, repeat, polygons, boxes,
    extent: { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) },
  };
}

export function layoutTrackItemStacks({ unit, markValue, stages, repeatStage, repeatLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const format = amountFormatter([markValue, ...stages.map((stage) => stage.count)], undefined, localize.language);
  const counted = localize.countedUnit(unit);
  const texts = stages.map((stage) => measureStage(stage, counted.text, format, style, measureText));
  const repeatLines = wrapLines(repeatLabel, { style: style.title, maxWidth: LABEL.repeatWidth, wordCap: Infinity, measureText });
  const repeatText = { lines: repeatLines, width: Math.ceil(repeatLines.width), height: repeatLines.height };
  const heights = stages.map((stage) => slabHeights(stage.count / markValue));
  const repeatIndex = stages.findIndex((stage) => stage.title === repeatStage);
  const loop = loopGeometry(stackHeight(heights[repeatIndex]));
  const pitch = Math.ceil(Math.max(
    (Math.max(...texts.map((text) => text.width)) + LABEL.gap) / VIEW.s[0], SLAB.length + SLAB.clear, loop.paneHalf + SLAB.clear + SLAB.length / 2,
  ));
  const plan = { stages, repeatIndex, heights, loop, pitch, texts, repeatText };

  const partial = stages.some((stage) => stage.count % markValue !== 0);
  const keyLines = [counted.legend(format(markValue)), ...(partial ? [localize("Thinner slab = part of {0}", [format(markValue)])] : [])]
    .map((text) => wrapLines(text, { style: TYPE_SCALE.small, maxWidth: 400, wordCap: Infinity, measureText }));
  const swatchAt = (project) => boxFaces(project, kitPoint([SLAB.length, 0, 0]), [SLAB.length, SLAB.depth, SLAB.thickness]);
  const swatchPoints = facePoints(swatchAt(viewProjection(0, 0))).flat();
  const swatch = { minX: Math.min(...swatchPoints.map(([x]) => x)), minY: Math.min(...swatchPoints.map(([, y]) => y)) };
  swatch.width = Math.max(...swatchPoints.map(([x]) => x)) - swatch.minX;
  swatch.height = Math.max(...swatchPoints.map(([, y]) => y)) - swatch.minY;
  const keyHeight = Math.max(swatch.height, ...keyLines.map((lines) => lines.height));
  const keyWidth = swatch.width + KEY.swatchGap + keyLines.reduce((sum, lines) => sum + lines.width, 0) + (keyLines.length - 1) * KEY.itemGap;

  const draft = buildScene(plan, viewProjection(0, 0));
  const columnTop = topWithin(draft.polygons, draft.boxes, draft.extent.minX, draft.extent.minX + keyWidth + KEY.gap);
  const dx = padding - draft.extent.minX;
  const dy = Math.max(padding - draft.extent.minY, padding + keyHeight + KEY.gap - columnTop);
  const scene = buildScene(plan, viewProjection(dx, dy));

  let keyX = padding + swatch.width + KEY.swatchGap;
  const entries = keyLines.map((lines) => {
    const entry = { lines, x: roundCoordinate(keyX), y: roundCoordinate(padding + (keyHeight - lines.height) / 2) };
    keyX += lines.width + KEY.itemGap;
    return entry;
  });
  const key = { swatch: swatchAt(viewProjection(padding - swatch.minX, padding + (keyHeight - swatch.height) / 2 - swatch.minY)), entries };
  return {
    width: evenCeil(Math.max(scene.extent.maxX, padding + keyWidth) + padding), height: evenCeil(scene.extent.maxY + padding),
    scene, key, unitFirst: counted.first,
  };
}

// An upright solid extruded toward the viewer: its front in the base color, sides facing up lit and sides facing back
// along the track shaded, as a box's faces are.
function UprightSolid({ faces, color, treatment }) {
  const fills = prismFaceFills(color, useTheme());
  return <g>
    {faces.sides.map((side, index) => <StyleShape key={index} points={side.points} color={side.facing === "right" ? fills.right : fills.top} treatment={treatment} radius={SOLID_FACE_RADIUS} />)}
    <StyleShape points={faces.top} holes={faces.holes} color={fills.left} treatment={treatment} radius={SOLID_FACE_RADIUS} light="upright" />
  </g>;
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

export function TrackItemStacksBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { scene, key } = layout;
  const countOrder = layout.unitFirst ? ["units", "value"] : ["value", "units"];
  const order = scene.stacks.map((_, index) => index).reverse();
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <StyleSolid faces={scene.track} color={colors.rule} treatment={paint} />
    {scene.chevrons.map((points, index) => <polygon key={index} points={pointList(points)} fill={colors.surface} />)}
    {scene.shadows.map((points, index) => <SolidShadow key={index} points={points} kind="contact" />)}
    {order.map((index) => <g key={index}>
      {index === scene.repeatIndex && <g>
        <polygon points={pointList(scene.pane.glass)} fill={accent} fillOpacity={PANE.opacity} />
        <UprightSolid faces={scene.pane.frame} color={colors.rule} treatment={paint} />
        <UprightSolid faces={scene.pane.loop} color={accent} treatment={paint} />
      </g>}
      {scene.stacks[index].map((faces, slab) => <StyleSolid key={slab} faces={faces} color={accent} treatment={paint} />)}
    </g>)}
    {scene.labels.map((label) => <g key={label.index}>
      <Connector x1={label.center} y1={label.dot[1]} x2={label.center} y2={label.top - LABEL.lineGap} color={colors.muted} lineWidth={1} />
      <circle cx={label.dot[0]} cy={label.dot[1]} r={LABEL.dot} fill={colors.strong} />
      <TextLines textLines={label.title} x={label.center} y={label.top} anchor="middle" textColor={colors.strong} />
      {countOrder.map((part, i) => <TextLines key={part} textLines={label[part]}
        x={roundCoordinate(label.center - label.countWidth / 2 + (i ? label[countOrder[0]].width + LABEL.unitGap : 0))}
        y={label.top + label.title.height + LABEL.lineGap} textColor={part === "value" ? accentShade(accent, theme) : colors.muted} />)}
      <TextLines textLines={label.description} x={label.center} y={label.top + label.title.height + LABEL.lineGap + label.countHeight + LABEL.lineGap} anchor="middle" textColor={colors.muted} />
    </g>)}
    <TextLines textLines={scene.repeat.lines} x={scene.repeat.center} y={scene.repeat.top} anchor="middle" textColor={accentShade(accent, theme)} />
    <StyleSolid faces={key.swatch} color={accent} treatment={paint} />
    {key.entries.map((entry, index) => <TextLines key={index} textLines={entry.lines} x={entry.x} y={entry.y} textColor={colors.muted} />)}
  </g>;
}
