import React from "react";
import {
  englishLabels,
  Connector, Marker, Pill, SolidShadow, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, castShadow, contactShadow, cylinderFaces, evenCeil,
  floorCirclePoint, isometricProjection, measureLines, measurePill, mixHex, prismFaceFills, ringSectorFaces, ringSectorPaintOrder, roundCoordinate, spreadLabels, styleGeometry,
  styleText, unionParts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A raised view: floor depth recedes unitY per unit and heights rise unitZ per unit, so the water inside stays in view.
const VIEW = Object.freeze({ unitX: 1.05, unitY: 0.4, unitZ: 1 });
// The barrel in grid units: outer radius, stave thickness, the height of a full-scale stave, and the arc of the front
// the scored staves share; the rest of the ring is full-scale staves of the same width.
const BARREL = Object.freeze({ radius: 108, wall: 8, height: 280, frontArc: 150 });
// Iron hoops: each band's foot as a share of the full-scale height, its height and how far it stands proud.
const HOOP = Object.freeze({ at: [0.06, 0.32], height: 9, thickness: 2.5 });
// The overflow: the sheet's half-width as shares of a stave's arc at the lip, the waist and the foot, the vertical
// samples along it, and how far it stands off the wall. The puddle is floor lobes (angle offset in degrees, reach past
// the wall and radius in grid units), each sampled every lobeStep degrees.
const SPILL = Object.freeze({ lip: 0.3, waist: 0.12, foot: 0.2, samples: 18, standOff: 0.6, highlight: 0.38 });
const PUDDLE = Object.freeze({ lobes: [[0, 22, 26], [-10, 40, 18], [9, 44, 15], [2, 56, 10]], lobeStep: 15 });
// A ripple ring on the water at this share of the inner radius.
const RIPPLE = Object.freeze({ at: 0.62, width: 1.25, opacity: 0.7 });
// Labels: their gap from the barrel, text width, spacing, line gaps, and the leader's gap before the text.
// markerClearance keeps another leader that far from a stave's marker.
const LABEL = Object.freeze({ gap: 34, width: 168, spread: 12, lineGap: 2, leaderGap: 6, pillGap: 4, markerClearance: 8 });
// The scale heading above the barrel and its gap to the rim.
const HEADING = Object.freeze({ width: 240, gap: 26 });
// Material mixes from the theme's roles: scored staves, full-scale staves, the iron hoops, and the water.
const TONE = Object.freeze({ stave: 0.3, back: 0.35, hoop: 0.35, water: 0.45 });

const INNER = BARREL.radius - BARREL.wall;
const MIDDLE = BARREL.radius - BARREL.wall / 2;
const CENTER = [0, 0];
const STAVE_COUNT = (factors) => Math.round((factors * 360) / BARREL.frontArc);

const normalAngle = (angle) => ((angle % 360) + 360) % 360;
const at = (radius, angle, z) => [...floorCirclePoint(CENTER, radius, angle), z];

// Every stave of the ring, scored ones across the front from page left to right, then full-scale ones around the back.
function ringStaves(staves, scoreMax) {
  const total = STAVE_COUNT(staves.length), width = 360 / total, start = 180 + (staves.length * width) / 2;
  return Array.from({ length: total }, (_, index) => {
    const startAngle = normalAngle(start - (index + 1) * width);
    const scored = index < staves.length;
    return {
      index, scored, startAngle, endAngle: startAngle + width, width, middle: startAngle + width / 2,
      height: scored ? (staves[index].value / scoreMax) * BARREL.height : BARREL.height,
    };
  });
}

// A ring sector's sides split into those seen through the opening, whose base runs behind the center on the page (the
// inner wall on the back half of the floor), and the rest. Curved walls shade as round; radial cuts keep their facing.
function splitSides(faces, project) {
  const centerY = project([...CENTER, 0])[1];
  const inner = [], outer = [];
  faces.sides.forEach((side) => {
    const base = side.points.slice(0, side.points.length / 2);
    const shaded = side.points.length > 4 ? { ...side, facing: "round" } : side;
    (base.reduce((sum, [, y]) => sum + y, 0) / base.length < centerY ? inner : outer).push(shaded);
  });
  return { inner, outer };
}

// Contiguous runs of the front arc (90 to 270, the half the viewer sees) over staves tall enough to hold a hoop band
// whose top is at level.
function hoopRuns(ring, level) {
  return ring
    .map((stave) => ({ height: stave.height, startAngle: Math.max(stave.startAngle, 90), endAngle: Math.min(stave.endAngle, 270) }))
    .filter((stave) => stave.endAngle > stave.startAngle && stave.height >= level)
    .sort((a, b) => a.startAngle - b.startAngle)
    .reduce((runs, stave) => {
      const last = runs.at(-1);
      if (last && Math.abs(last.endAngle - stave.startAngle) < 1e-9) last.endAngle = stave.endAngle;
      else runs.push({ startAngle: stave.startAngle, endAngle: stave.endAngle });
      return runs;
    }, []);
}

// The water sheet over a limiting stave: across its top from the inner edge, over the lip and down its outer wall,
// narrowing at the waist and spreading at the foot.
function spillSheet(project, stave) {
  const radius = BARREL.radius + HOOP.thickness + SPILL.standOff;
  const half = (t) => stave.width * (SPILL.lip * (1 - t) ** 2 + SPILL.waist * 2 * t * (1 - t) + SPILL.foot * t ** 2);
  const levels = Array.from({ length: SPILL.samples + 1 }, (_, step) => step / SPILL.samples);
  const lip = half(0), z = (t) => stave.height * (1 - t);
  const across = Array.from({ length: 5 }, (_, step) => stave.middle - lip + (2 * lip * step) / 4);
  const sheet = [
    ...across.map((angle) => at(INNER, angle, stave.height)),
    ...levels.map((t) => at(radius, stave.middle + half(t), z(t))),
    ...[...levels].reverse().map((t) => at(radius, stave.middle - half(t), z(t))),
  ].map(project);
  const highlight = levels.slice(1, -2).map((t) => project(at(radius, stave.middle - half(t) * SPILL.highlight, z(t))));
  return { sheet, highlight };
}

function puddle(project, stave) {
  const lobes = PUDDLE.lobes.map(([turn, reach, radius]) => {
    const [u, v] = floorCirclePoint(CENTER, BARREL.radius + reach - radius, stave.middle + turn);
    return Array.from({ length: 360 / PUDDLE.lobeStep }, (_, step) => project([...floorCirclePoint([u, v], radius, step * PUDDLE.lobeStep), 0]));
  });
  return unionParts(lobes).map((rings) => rings[0]);
}

// Everything the barrel paints, back to front: floor shadows and puddles, inner walls, the water, staves nearest last,
// hoops, and the overflow sheets.
function barrelScene(project, ring, minimum) {
  const order = ringSectorPaintOrder(ring);
  const staves = order.map((stave) => {
    const faces = ringSectorFaces(project, [...CENTER, 0], INNER, BARREL.radius, stave.startAngle, stave.endAngle, stave.height);
    return { stave, faces, ...splitSides(faces, project) };
  });
  const waterLevel = (minimum.value / minimum.scoreMax) * BARREL.height;
  const limiting = ring.filter((stave) => stave.scored && stave.height === waterLevel);
  const hoops = HOOP.at.flatMap((share) => {
    const foot = share * BARREL.height;
    return ringSectorPaintOrder(hoopRuns(ring, foot + HOOP.height))
      .map((run) => ringSectorFaces(project, [...CENTER, foot], BARREL.radius, BARREL.radius + HOOP.thickness, run.startAngle, run.endAngle, HOOP.height))
      .filter(Boolean);
  });
  const footprint = Array.from({ length: 48 }, (_, step) => floorCirclePoint(CENTER, BARREL.radius, step * 7.5));
  return {
    shadows: [{ kind: "cast", points: castShadow(project, footprint, 0, BARREL.height) }, { kind: "contact", points: contactShadow(project, footprint, 0, 2) }],
    puddles: limiting.flatMap((stave) => puddle(project, stave)),
    staves,
    water: cylinderFaces(project, [...CENTER, 0], INNER, waterLevel).top,
    ripple: cylinderFaces(project, [...CENTER, 0], INNER * RIPPLE.at, waterLevel).top,
    hoops,
    spills: limiting.map((stave) => spillSheet(project, stave)),
  };
}

const scenePoints = (scene) => [
  ...scene.shadows.flatMap((shadow) => shadow.points), ...scene.puddles.flat(),
  ...scene.staves.flatMap(({ faces }) => [...faces.top, ...faces.sides.flatMap((side) => side.points)]),
  ...scene.hoops.flatMap((faces) => [...faces.top, ...faces.sides.flatMap((side) => side.points)]),
];

// Every order of a few items.
const permutations = (list) => (list.length <= 1 ? [list] : list.flatMap((item, index) => permutations([...list.slice(0, index), ...list.slice(index + 1)]).map((rest) => [item, ...rest])));

function segmentsCross([a, b], [c, d]) {
  const turn = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0;
}

function pointToSegment([px, py], [[ax, ay], [bx, by]]) {
  const t = Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
  return Math.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay));
}

// A column's labels in the order whose leaders neither cross nor pass over another stave's marker, nearest their
// anchors among those: each order takes the anchors' heights in turn, so the spread keeps it.
function columnLabels(members, anchors, { x, side, top }) {
  const heights = members.map((block) => anchors[block.index][1]).sort((a, b) => a - b);
  const end = side === "left" ? x + LABEL.leaderGap : x - LABEL.leaderGap;
  const scored = permutations(members).map((order) => {
    const tops = spreadLabels(order.map((block, rank) => ({ center: heights[rank], height: block.height })), { top, gap: LABEL.spread });
    const placed = order.map((block, rank) => ({ block, top: tops[rank], leaderTo: [end, tops[rank] + block.lead + block.title.style.lineSpacing / 2] }));
    const segments = placed.map((label) => [anchors[label.block.index], label.leaderTo]);
    const conflicts = segments.reduce((sum, segment, index) => sum
      + segments.slice(index + 1).filter((other) => segmentsCross(segment, other)).length
      + placed.filter((_, other) => other !== index && pointToSegment(anchors[placed[other].block.index], segment) < LABEL.markerClearance).length, 0);
    const drift = placed.reduce((sum, label) => sum + Math.abs(label.leaderTo[1] - anchors[label.block.index][1]), 0);
    return { placed, conflicts, drift };
  });
  return scored.reduce((best, option) => (option.conflicts < best.conflicts || (option.conflicts === best.conflicts && option.drift < best.drift) ? option : best)).placed;
}

export function layoutBarrelStaves({ staves, scoreMax, valueLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const format = amountFormatter([scoreMax, ...staves.map((stave) => stave.value)], undefined, localize.language);
  const minimumValue = Math.min(...staves.map((stave) => stave.value));
  const ring = ringStaves(staves, scoreMax);

  const blocks = staves.map((stave, index) => {
    const limiting = stave.value === minimumValue;
    const pill = limiting ? measurePill(localize("Limiting factor"), { size: "sm", measureText }) : null;
    const title = wrapLines(stave.label, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const value = measureLines([`${format(stave.value)} / ${format(scoreMax)}`], { style: TYPE_SCALE.bodyStrong, measureText });
    const description = wrapLines(stave.description, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const lead = pill ? pill.height + LABEL.pillGap : 0;
    const middle = ring[index].middle;
    return {
      index, limiting, pill, title, value, description, lead,
      side: middle > 180 - 1e-6 ? "left" : "right",
      width: Math.ceil(Math.max(pill?.width ?? 0, title.width, value.width, description.width)),
      height: lead + title.height + LABEL.lineGap + value.height + LABEL.lineGap + description.height,
    };
  });
  const columnWidth = (side) => Math.max(0, ...blocks.filter((block) => block.side === side).map((block) => block.width));

  const heading = {
    title: wrapLines(valueLabel, { style: TYPE_SCALE.smallStrong, maxWidth: HEADING.width, wordCap: Infinity, measureText }),
    note: measureLines([localize("Full scale {0} · water at {1}", [format(scoreMax), format(minimumValue)])], { style: TYPE_SCALE.small, measureText }),
  };
  heading.height = heading.title.height + heading.note.height;
  heading.width = Math.max(heading.title.width, heading.note.width);

  const minimum = { value: minimumValue, scoreMax };
  const draft = scenePoints(barrelScene(isometricProjection({ x: 0, y: 0, ...VIEW }), ring, minimum));
  const drawn = {
    minX: Math.min(...draft.map(([x]) => x)), maxX: Math.max(...draft.map(([x]) => x)),
    minY: Math.min(...draft.map(([, y]) => y)), maxY: Math.max(...draft.map(([, y]) => y)),
  };
  const leftWidth = columnWidth("left"), rightWidth = columnWidth("right");
  const barrelWidth = drawn.maxX - drawn.minX;
  const originX = roundCoordinate(padding + Math.max(leftWidth ? leftWidth + LABEL.gap : 0, (heading.width - barrelWidth) / 2) - drawn.minX);
  const originY = roundCoordinate(padding + heading.height + HEADING.gap - drawn.minY);
  const project = isometricProjection({ x: originX, y: originY, ...VIEW });
  const scene = barrelScene(project, ring, minimum);
  const barrel = { left: originX + drawn.minX, right: originX + drawn.maxX, bottom: originY + drawn.maxY };

  const anchors = staves.map((_, index) => project(at(MIDDLE, ring[index].middle, ring[index].height)).map(roundCoordinate));
  const labels = ["left", "right"].flatMap((side) => {
    const x = side === "left" ? roundCoordinate(barrel.left - LABEL.gap) : roundCoordinate(barrel.right + LABEL.gap);
    const placed = columnLabels(blocks.filter((block) => block.side === side), anchors, { x, side, top: padding });
    return placed.map(({ block, top: rawTop, leaderTo }) => {
      const top = roundCoordinate(rawTop), titleY = top + block.lead;
      return {
        ...block, x, top, titleY, anchor: side === "left" ? "end" : "start",
        valueY: titleY + block.title.height + LABEL.lineGap,
        descriptionY: titleY + block.title.height + LABEL.lineGap * 2 + block.value.height,
        pillX: block.pill && (side === "left" ? x - block.pill.width : x),
        leader: { from: anchors[block.index], to: leaderTo.map(roundCoordinate) },
      };
    });
  });

  const rim = project(at(MIDDLE, 0, BARREL.height)).map(roundCoordinate);
  const headingBlock = { ...heading, x: rim[0], top: padding, leader: { from: [rim[0], roundCoordinate(padding + heading.height + 4)], to: [rim[0], rim[1] - 2] } };
  const right = Math.max(barrel.right + (rightWidth ? LABEL.gap + rightWidth : 0), rim[0] + heading.width / 2);
  return {
    width: evenCeil(right + padding),
    height: evenCeil(Math.max(barrel.bottom, ...labels.map((label) => label.top + label.height)) + padding),
    scene, labels, heading: headingBlock,
  };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

export function BarrelStavesBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const materials = {
    scored: mixHex(colors.rule, colors.muted, TONE.stave),
    back: mixHex(colors.rule, colors.surface, TONE.back),
    hoop: mixHex(colors.muted, colors.strong, TONE.hoop),
    water: mixHex(accent, colors.surface, TONE.water),
  };
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { scene } = layout;
  const minimumIndices = new Set(layout.labels.filter((label) => label.limiting).map((label) => label.index));
  const staveColor = (stave) => (!stave.scored ? materials.back : minimumIndices.has(stave.index) ? accent : materials.scored);
  const waterEdge = mixHex(accent, colors.strong, 0.1);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    {scene.shadows.map((shadow) => <SolidShadow key={shadow.kind} points={shadow.points} kind={shadow.kind} />)}
    {scene.puddles.map((points, index) => <g key={index}>
      <polygon points={pointList(points)} fill={materials.water} stroke={waterEdge} strokeOpacity={0.35} strokeWidth={1} strokeLinejoin="round" />
    </g>)}
    {scene.staves.flatMap(({ stave, inner }) => inner.map((side, index) => (
      <StyleShape key={`${stave.index}-${index}`} points={side.points} color={prismFaceFills(staveColor(stave), theme).right} treatment={paint} radius={0} light="upright" />
    )))}
    <polygon points={pointList(scene.water)} fill={materials.water} />
    <polygon points={pointList(scene.ripple)} fill="none" stroke={colors.surface} strokeOpacity={RIPPLE.opacity} strokeWidth={RIPPLE.width} />
    {scene.staves.map(({ stave, faces, outer }) => (
      <StyleSolid key={stave.index} faces={{ top: faces.top, sides: outer }} color={staveColor(stave)} treatment={paint} />
    ))}
    {scene.hoops.map((faces, index) => <StyleSolid key={index} faces={faces} color={materials.hoop} treatment={paint} />)}
    {scene.spills.map((spill, index) => <g key={index}>
      <polygon points={pointList(spill.sheet)} fill={materials.water} stroke={waterEdge} strokeOpacity={0.3} strokeWidth={1} strokeLinejoin="round" />
      <polyline points={pointList(spill.highlight)} fill="none" stroke={colors.surface} strokeOpacity={0.75} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </g>)}

    <Connector x1={layout.heading.leader.from[0]} y1={layout.heading.leader.from[1]} x2={layout.heading.leader.to[0]} y2={layout.heading.leader.to[1]} color={colors.muted} lineWidth={1} />
    <TextLines textLines={layout.heading.title} x={layout.heading.x} y={layout.heading.top} anchor="middle" textColor={colors.strong} />
    <TextLines textLines={layout.heading.note} x={layout.heading.x} y={layout.heading.top + layout.heading.title.height} anchor="middle" textColor={colors.muted} />

    {layout.labels.map((label) => <g key={label.index}>
      <Connector x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={colors.muted} lineWidth={1} />
      <Marker x={label.leader.from[0]} y={label.leader.from[1]} size="sm" color={label.limiting ? accent : colors.muted} />
      {label.pill && <Pill pill={label.pill} x={label.pillX} y={label.top} color={accent} />}
      <TextLines textLines={label.title} x={label.x} y={label.titleY} anchor={label.anchor} textColor={colors.strong} />
      <TextLines textLines={label.value} x={label.x} y={label.valueY} anchor={label.anchor} textColor={label.limiting ? accentShade(accent, theme) : colors.body} />
      <TextLines textLines={label.description} x={label.x} y={label.descriptionY} anchor={label.anchor} textColor={colors.muted} />
    </g>)}
  </g>;
}
