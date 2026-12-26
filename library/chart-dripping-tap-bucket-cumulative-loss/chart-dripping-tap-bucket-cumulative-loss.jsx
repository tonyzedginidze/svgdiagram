import React from "react";
import {
  englishLabels,
  Connector, Marker, STATUS_TONES, SolidShadow, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, contactShadow, evenCeil, extrusionFaces,
  measureLines, mixHex, prismFaceFills, rampColors, roundCoordinate, spreadLabels, styleGeometry, sumAmounts, useTheme, valuePosition, wrapLines,
} from "svgdiagram-ai/kit";

// The view looks down at the section from the front: each grid unit toward the viewer (+v) drops squash px and moves
// shear px left, so the bucket's back half recedes up and to the right.
const VIEW = Object.freeze({ shear: 0.32, squash: 0.42 });
// The bucket: inside radius at the floor and at the rim, wall and base thickness, the inside depth from floor (zero) to
// rim (capacity), and the rolled rim band's height and how far it stands out past the wall.
const BUCKET = Object.freeze({ floor: 74, rim: 100, wall: 6, base: 10, depth: 250, band: 10, lip: 4 });
// The standpipe: its square section, gap from the bucket, how far behind the cut it and the drip line stand, and its cap.
const POST = Object.freeze({ size: 16, gap: 34, depth: -38, cap: 22, capHeight: 6 });
// The tap: the arm's height above the rim, its section, the spout's radius and length, the nozzle ring's radius and
// height, the handle's distance from the post, stem radius and height, and the cross handle's reach, width and height.
const TAP = Object.freeze({ clearance: 78, arm: 12, spout: 6, spoutLength: 20, nozzle: 7.5, nozzleHeight: 5, handleAt: 30, stem: 3.5, stemHeight: 9, cross: 13, crossWidth: 5, crossHeight: 4 });
// The falling drops: how many fall between nozzle and water, their round radius and their height, and the ripple radii.
const DROP = Object.freeze({ count: 3, radius: 4.5, height: 13, ripples: [9, 17] });
// Curves are sampled at most every this many degrees.
const ARC_STEP = 7.5;
// The floor shadow's spread around the footprint.
const SHADOW = Object.freeze({ spread: 6 });
// Labels right of the bucket: gap from it, gap before a leader's end, spacing, gap between the parts of a row, the
// heading's gap above the rows, forecast width and the gap above it.
const LABEL = Object.freeze({ gap: 34, leaderGap: 6, spread: 6, inline: 8, headingGap: 10, width: 210, forecastGap: 2 });
// Material mixes from the theme's roles: bucket metal, the inside's shade, post and tap metal, the water layers'
// faintest and deepest accent mixes, the layer seam ink and the ripple ink.
const TONE = Object.freeze({ metal: 0.3, inside: 0.12, tap: 0.45, faintest: 0.72, deepest: 0.32, seam: 0.3, ripple: 0.55 });

const HALF_ARC = [Math.PI, 2 * Math.PI];
const innerRadius = (z) => BUCKET.floor + ((BUCKET.rim - BUCKET.floor) * z) / BUCKET.depth;
const outerRadius = (z) => innerRadius(z) + BUCKET.wall;
const RIM_OUTER = outerRadius(BUCKET.depth) + BUCKET.lip;

const viewProjection = ([x, y]) => ([u, v, z]) => [roundCoordinate(x + u - v * VIEW.shear), roundCoordinate(y + v * VIEW.squash - z)];

// [u, v] points on a circle around [cu, cv] from startAngle to endAngle (radians; pi to 2 pi is the half behind the
// cut), sampled every ARC_STEP degrees.
function arcPoints(radius, [startAngle, endAngle] = HALF_ARC, [cu, cv] = [0, 0]) {
  const count = Math.max(1, Math.ceil(Math.abs(endAngle - startAngle) / ((ARC_STEP * Math.PI) / 180)));
  return Array.from({ length: count + 1 }, (_, step) => {
    const angle = startAngle + ((endAngle - startAngle) * step) / count;
    return [cu + radius * Math.cos(angle), cv + radius * Math.sin(angle)];
  });
}

const lift = (points, z) => points.map(([u, v]) => [u, v, z]);
const fullCircle = (radius, center) => arcPoints(radius, [0, 2 * Math.PI], center).slice(0, -1);
const square = (u, v, half) => [[u - half, v - half], [u + half, v - half], [u + half, v + half], [u - half, v + half]];

// The back half of a tapered wall between two heights, as one round face.
function taperedWall(project, radiusAt, low, high) {
  return [...lift(arcPoints(radiusAt(high)), high), ...lift(arcPoints(radiusAt(low)).reverse(), low)].map(project);
}

// Everything the cutaway paints, in grid units under one projection. levels are the running totals' heights, the last
// one the water surface.
function bucketScene(project, levels) {
  const top = BUCKET.depth, bottom = -BUCKET.base, water = levels.at(-1);
  const outer = taperedWall(project, outerRadius, bottom, top);
  const inside = taperedWall(project, innerRadius, 0, top);
  const section = [
    [-outerRadius(top), 0, top], [-outerRadius(bottom), 0, bottom], [outerRadius(bottom), 0, bottom], [outerRadius(top), 0, top],
    [innerRadius(top), 0, top], [innerRadius(0), 0, 0], [-innerRadius(0), 0, 0], [-innerRadius(top), 0, top],
  ].map(project);
  const rim = extrusionFaces(project, [[...arcPoints(RIM_OUTER), ...arcPoints(innerRadius(top)).reverse()]], top - BUCKET.band, BUCKET.band);

  const layers = levels.map((high, index) => {
    const low = index ? levels[index - 1] : 0;
    return [[-innerRadius(low), 0, low], [innerRadius(low), 0, low], [innerRadius(high), 0, high], [-innerRadius(high), 0, high]].map(project);
  });
  const seams = levels.slice(0, -1).map((z) => [[-innerRadius(z), 0, z], [innerRadius(z), 0, z]].map(project));
  const surface = lift(arcPoints(innerRadius(water)), water).map(project);
  const dripCenter = [0, POST.depth];
  const ripples = DROP.ripples.map((radius) => [...lift(fullCircle(radius, dripCenter), water), [radius, POST.depth, water]].map(project));
  const frontRim = lift(arcPoints(innerRadius(top), [0, Math.PI]), top).map(project);

  const postU = -(RIM_OUTER + POST.gap + POST.size / 2);
  const armTop = top + TAP.clearance, armBottom = armTop - TAP.arm;
  const post = extrusionFaces(project, [square(postU, POST.depth, POST.size / 2)], bottom, armTop + TAP.arm - bottom);
  const postCap = extrusionFaces(project, [square(postU, POST.depth, POST.cap / 2)], armTop + TAP.arm, POST.capHeight);
  const arm = extrusionFaces(project, [[[postU, POST.depth - TAP.arm / 2], [TAP.spout, POST.depth - TAP.arm / 2], [TAP.spout, POST.depth + TAP.arm / 2], [postU, POST.depth + TAP.arm / 2]]], armBottom, TAP.arm);
  const spout = extrusionFaces(project, [fullCircle(TAP.spout, dripCenter)], armBottom - TAP.spoutLength, TAP.spoutLength);
  const nozzleBottom = armBottom - TAP.spoutLength - TAP.nozzleHeight;
  const nozzle = extrusionFaces(project, [fullCircle(TAP.nozzle, dripCenter)], nozzleBottom, TAP.nozzleHeight);
  const handleU = postU + TAP.handleAt;
  const stem = extrusionFaces(project, [fullCircle(TAP.stem, [handleU, POST.depth])], armTop, TAP.stemHeight);
  const reach = TAP.cross, width = TAP.crossWidth / 2, v = POST.depth;
  const crossPlan = [
    [handleU - reach, v - width], [handleU - width, v - width], [handleU - width, v - reach], [handleU + width, v - reach], [handleU + width, v - width], [handleU + reach, v - width],
    [handleU + reach, v + width], [handleU + width, v + width], [handleU + width, v + reach], [handleU - width, v + reach], [handleU - width, v + width], [handleU - reach, v + width],
  ];
  const cross = extrusionFaces(project, [crossPlan], armTop + TAP.stemHeight, TAP.crossHeight);

  const fall = { from: project([0, POST.depth, nozzleBottom]), to: project([0, POST.depth, water]) };
  const drops = Array.from({ length: DROP.count }, (_, index) => {
    const share = (index + 0.5) / DROP.count;
    return [fall.from[0], roundCoordinate(fall.from[1] + (fall.to[1] - fall.from[1] - DROP.radius) * share)];
  });
  const shadow = contactShadow(project, [...arcPoints(outerRadius(bottom)), ...square(postU, POST.depth, POST.size / 2)], bottom, SHADOW.spread);

  return { outer, inside, section, rim, layers, seams, surface, ripples, frontRim, post, postCap, arm, spout, nozzle, stem, cross, drops, shadow };
}

function sceneExtent(scene) {
  const solids = [scene.rim, scene.post, scene.postCap, scene.arm, scene.nozzle, scene.cross];
  const points = [
    ...solids.flatMap((faces) => [...faces.top, ...faces.sides.flatMap((side) => side.points)]),
    ...scene.outer, ...scene.section, ...scene.frontRim, ...scene.shadow,
  ];
  return {
    minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
    minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
  };
}

// How many periods remain until the bucket is full if the latest loss repeats, as displayed text.
function forecastText({ observations, timeUnit }, room, format, localize) {
  const latest = observations.at(-1);
  const periods = room / latest.value;
  const count = Number.isInteger(periods) ? String(periods) : localize("about {0}", [localize.decimal(Math.round(periods * 10) / 10)]);
  return localize("Full in {0} {1} if the {2} lost in {3} repeats", [count, timeUnit, format(latest.value), latest.label]);
}

export function layoutDrippingBucket(parameters, measureText, options, localize = englishLabels) {
  const { observations, capacity, capacityLabel, valueLabel, prefix, suffix } = parameters;
  const { padding } = styleGeometry(options);
  const values = observations.map((observation) => observation.value);
  const totals = values.map((_, index) => sumAmounts(values.slice(0, index + 1)));
  const room = sumAmounts([capacity, -totals.at(-1)]);
  const format = amountFormatter([...values, ...totals, capacity, room], { prefix, suffix }, localize.language);
  const levels = totals.map((total) => roundCoordinate(valuePosition(total, 0, capacity) * BUCKET.depth));

  const heading = wrapLines(valueLabel, { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.width, measureText });
  const draft = sceneExtent(bucketScene(viewProjection([0, 0]), levels));
  const origin = [roundCoordinate(padding - draft.minX), roundCoordinate(padding - draft.minY)];
  const project = viewProjection(origin);
  const scene = bucketScene(project, levels);
  const extent = sceneExtent(scene);

  const title = (text, style) => measureLines([text], { style, measureText });
  const rows = observations.map((observation, index) => ({
    kind: index === observations.length - 1 ? "current" : "layer",
    index,
    parts: [
      { kind: "period", text: title(observation.label, TYPE_SCALE.bodyStrong) },
      { kind: "total", text: title(format(totals[index]), TYPE_SCALE.body) },
      { kind: "loss", text: title(`+${format(observation.value)}`, TYPE_SCALE.small) },
    ],
    anchor: project([innerRadius(levels[index]), 0, levels[index]]),
  }));
  const forecast = wrapLines(forecastText(parameters, room, format, localize), { style: TYPE_SCALE.small, maxWidth: LABEL.width, measureText });
  const capacityRow = {
    kind: "capacity", index: observations.length, forecast, anchor: project([RIM_OUTER, 0, BUCKET.depth]),
    parts: [{ kind: "period", text: title(capacityLabel, TYPE_SCALE.bodyStrong) }, { kind: "total", text: title(format(capacity), TYPE_SCALE.body) }],
  };

  const labelX = roundCoordinate(extent.maxX + LABEL.gap);
  const leadHeight = (block) => Math.max(...block.parts.map((part) => part.text.height));
  const blocks = [...rows, capacityRow].map((block) => ({ ...block, height: leadHeight(block) + (block.forecast ? LABEL.forecastGap + block.forecast.height : 0) }));
  const headingTop = padding;
  const tops = spreadLabels(blocks.map((block) => ({ center: block.anchor[1] - leadHeight(block) / 2 + block.height / 2, height: block.height })), {
    top: headingTop + heading.height + LABEL.headingGap, gap: LABEL.spread,
  });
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
    width: evenCeil(Math.max(extent.maxX, labelX + heading.width, ...labels.map((label) => label.right)) + padding),
    height: evenCeil(Math.max(extent.maxY, ...labels.map((label) => label.top + label.height)) + padding),
    scene, labels, heading: { lines: heading, x: labelX, top: headingTop },
  };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

// A falling drop: a round base under a point, its round center at [x, y].
function dropPath([x, y]) {
  const r = DROP.radius, tip = y - DROP.height + r;
  return `M${x},${tip} C${x + r * 0.35},${y - r * 1.2} ${x + r},${y - r * 0.55} ${x + r},${y} A${r},${r} 0 0 1 ${x - r},${y} C${x - r},${y - r * 0.55} ${x - r * 0.35},${y - r * 1.2} ${x},${tip}Z`;
}

export function DrippingBucketBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const negative = STATUS_TONES.negative;
  const metal = mixHex(colors.rule, colors.surface, TONE.metal);
  const inside = mixHex(metal, colors.strong, TONE.inside);
  const tapMetal = mixHex(colors.muted, colors.rule, TONE.tap);
  const { scene, labels } = layout;
  const layerFills = rampColors(accent, Math.max(2, scene.layers.length), { faintest: TONE.faintest, deepest: TONE.deepest, theme }).reverse();
  const waterTop = prismFaceFills(layerFills.at(scene.layers.length - 1), theme).top;
  const seam = mixHex(accent, colors.strong, TONE.seam);
  const ripple = mixHex(accent, colors.surface, TONE.ripple);
  const dropFill = layerFills.at(scene.layers.length - 1);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const metalFills = prismFaceFills(metal, theme);
  const ink = { period: colors.strong, total: colors.body, loss: colors.muted };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <SolidShadow points={scene.shadow} kind="contact" />
    <StyleSolid faces={scene.post} color={tapMetal} treatment={paint} />
    <StyleSolid faces={scene.postCap} color={tapMetal} treatment={paint} />
    <StyleShape points={scene.outer} color={metalFills.right} treatment={paint} radius={0} light="round" />
    <StyleShape points={scene.inside} color={inside} treatment={paint} radius={0} light="round" />
    <StyleSolid faces={scene.rim} color={metal} treatment={paint} />
    <StyleShape points={scene.surface} color={waterTop} treatment={paint} radius={0} />
    {scene.ripples.map((points, index) => <polyline key={index} points={pointList(points)} fill="none" stroke={ripple} strokeWidth={1.25} />)}
    {scene.layers.map((points, index) => <StyleShape key={index} points={points} color={layerFills[index]} treatment={paint} radius={0} light="upright" />)}
    {scene.seams.map((points, index) => <polyline key={index} points={pointList(points)} fill="none" stroke={seam} strokeWidth={1.25} strokeLinecap="round" />)}
    <StyleShape points={scene.section} color={metalFills.left} treatment={paint} radius={0} light="upright" />
    <polyline points={pointList(scene.frontRim)} fill="none" stroke={negative} strokeWidth={1.5} strokeDasharray="5 4" strokeLinecap="round" />
    {scene.drops.map((center, index) => <path key={index} d={dropPath(center)} fill={dropFill} />)}
    <StyleSolid faces={scene.arm} color={tapMetal} treatment={paint} />
    <StyleSolid faces={scene.spout} color={tapMetal} treatment={paint} />
    <StyleSolid faces={scene.nozzle} color={tapMetal} treatment={paint} />
    <StyleSolid faces={scene.stem} color={tapMetal} treatment={paint} />
    <StyleSolid faces={scene.cross} color={tapMetal} treatment={paint} />

    <TextLines textLines={layout.heading.lines} x={layout.heading.x} y={layout.heading.top} textColor={colors.strong} />
    {labels.map((label) => {
      const tone = label.kind === "capacity" ? negative : label.kind === "current" ? accent : seam;
      return <g key={label.index}>
        <Connector x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={label.kind === "capacity" ? negative : colors.muted} lineWidth={1} />
        <Marker x={label.leader.from[0]} y={label.leader.from[1]} size="sm" color={tone} />
        {label.parts.map((part) => (
          <TextLines key={part.kind} textLines={part.text} x={part.x} y={part.y}
            textColor={label.kind === "capacity" && part.kind === "period" ? accentShade(negative, theme) : label.kind === "current" && part.kind === "total" ? accentShade(accent, theme) : ink[part.kind]} />
        ))}
        {label.forecast && <TextLines textLines={label.forecast} x={label.parts[0].x} y={label.forecastY} textColor={colors.body} />}
      </g>;
    })}
  </g>;
}
