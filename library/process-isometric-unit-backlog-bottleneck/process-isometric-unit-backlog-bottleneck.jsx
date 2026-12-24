import React from "react";
import {
  englishLabels,
  Connector, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, boxFaces, castShadow, contactShadow, evenCeil, extrusionFaces,
  isometricPaintOrder, roundCoordinate, scopedId, shadowFootprint, styleGeometry, styleText, unionParts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Page px per cube along the flow (right and slightly up), the depth toward the viewer (down and right) and height.
const VIEW = Object.freeze({ s: [24, 7], t: [10, 12], z: 24 });
// Each cube is inset this much of its cell on every side, and stacked cubes leave this share of a cell between them.
const CUBE = Object.freeze({ inset: 0.07, gap: 0.08 });
// The channel is the throat plus, on each side, side of its width (at least one cell); walls are wall cells thick at the mouth and height tall; the
// inlet runs slope cells per cell it narrows (at least minInlet), the throat is throat cells long, and the outlet runs
// outlet of the inlet's length, opening back open of the way to the mouth's width.
const FUNNEL = Object.freeze({ side: 0.5, wall: 0.7, height: 1, slope: 1.6, minInlet: 1.6, throat: 1.2, outlet: 0.6, open: 0.5 });
// Passed cubes stand rows deep, gap cells past the outlet.
const PASSED = Object.freeze({ rows: 2, gap: 1 });
// The floor slab is height cells thick and reaches margin cells past everything standing on it.
const PLINTH = Object.freeze({ height: 0.45, margin: 0.8 });
// Contact shadows spread this many cells around what stands on the floor.
const SHADOW = Object.freeze({ contact: 0.08 });
// Labels wrap at width px, keep gap px apart, sit drop px above the scene, a lineGap between title and count, a unitGap
// between number and unit; leaders end in a dot of radius dot.
const LABEL = Object.freeze({ width: 180, gap: 20, drop: 30, lineGap: 2, unitGap: 4, dot: 3 });
// The key sits gap px below the floor, its entries itemGap apart and a swatch cubeGap before its text.
const KEY = Object.freeze({ gap: 16, itemGap: 22, cubeGap: 8 });

const kitPoint = ([s, t, z]) => [-s, t, z];

function viewProjection(x, y) {
  return ([u, v, z]) => [roundCoordinate(x - u * VIEW.s[0] + v * VIEW.t[0]), roundCoordinate(y + u * VIEW.s[1] + v * VIEW.t[1] - z * VIEW.z)];
}

// A box from flow s0..s1, depth t0..t1 and height z0..z1, in the kit's { at, size } form.
const kitBox = ([s0, s1], [t0, t1], [z0, z1]) => ({ at: [-s1, t0, z0], size: [s1 - s0, t1 - t0, z1 - z0] });

function cubeBox(s, t, z, height) {
  return kitBox([s + CUBE.inset, s + 1 - CUBE.inset], [t + CUBE.inset, t + 1 - CUBE.inset], [z, z + height * (1 - CUBE.gap)]);
}

// Heights of the cubes standing for units: whole cubes, then a shorter one for the remainder.
function cubeHeights(units) {
  const whole = Math.floor(units), remainder = units - whole;
  return [...Array.from({ length: whole }, () => 1), ...(remainder > 0 ? [remainder] : [])];
}

// The backlog piles up against the mouth: a staircase layers deep, highest at the mouth, filled from the floor up, each
// layer from the mouth back and from the back of the channel to the front.
function pileCubes(units, width) {
  const heights = cubeHeights(units);
  let layers = 1;
  while ((width * layers * (layers + 1)) / 2 < heights.length) layers += 1;
  const slots = [];
  for (let layer = 0; layer < layers; layer++) {
    for (let column = 0; column < layers - layer; column++) for (let cell = 0; cell < width; cell++) slots.push({ layer, column, cell });
  }
  return heights.map((height, index) => {
    const { layer, column, cell } = slots[index];
    return { ...cubeBox(-(column + 1), cell, layer, height), group: "backlog" };
  });
}

function passedCubes(units, start, center) {
  return cubeHeights(units).map((height, index) => {
    const column = Math.floor(index / PASSED.rows), row = index % PASSED.rows;
    return { ...cubeBox(start + column, center - PASSED.rows / 2 + row, 0, height), group: "passed" };
  });
}

const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});
const facePoints = (faces) => [faces.top, ...(faces.sides ? faces.sides.map((side) => side.points) : [faces.left, faces.right])].flat();
const cubeFaces = (project, box) => boxFaces(project, box.at, box.size);

function buildScene({ markValue, backlog, constraint, passed }) {
  const throat = constraint.capacity / markValue, width = Math.ceil(throat) + Math.max(1, Math.ceil(throat * FUNNEL.side)) * 2, center = width / 2;
  const narrowing = (width - throat) / 2, inlet = Math.max(FUNNEL.minInlet, narrowing * FUNNEL.slope);
  const throatStart = inlet, throatEnd = inlet + FUNNEL.throat, outletEnd = throatEnd + inlet * FUNNEL.outlet;
  const opened = narrowing * (1 - FUNNEL.open);
  const farWall = [[0, -FUNNEL.wall], [outletEnd, -FUNNEL.wall], [outletEnd, opened], [throatEnd, narrowing], [throatStart, narrowing], [0, 0]];
  const nearWall = farWall.map(([s, t]) => [s, width - t]).reverse();
  const pile = pileCubes(backlog.count / markValue, width);
  const passedStart = outletEnd + PASSED.gap;
  const done = passedCubes(passed.count / markValue, passedStart, center);
  const pileColumns = Math.max(...pile.map((box) => Math.round(box.at[0] + box.size[0] + CUBE.inset)));
  const passedColumns = Math.ceil(done.length / PASSED.rows);
  const cells = Array.from({ length: Math.ceil(throat) }, (_, index) => {
    const s0 = throatStart + (FUNNEL.throat - 1) / 2, t0 = narrowing + index, t1 = narrowing + Math.min(index + 1, throat);
    return [[s0 + CUBE.inset, t0 + CUBE.inset], [s0 + 1 - CUBE.inset, t0 + CUBE.inset], [s0 + 1 - CUBE.inset, t1 - CUBE.inset], [s0 + CUBE.inset, t1 - CUBE.inset]];
  });
  const pileTop = Math.max(...pile.map((box) => box.at[2] + box.size[2]));
  return {
    throat, width, center, farWall, nearWall, pile, done, cells, pileTop,
    pileFloor: { s: [-pileColumns, 0], t: [0, width] },
    passedFloor: { s: [passedStart, passedStart + passedColumns], t: [center - PASSED.rows / 2, center + PASSED.rows / 2] },
    throatMiddle: (throatStart + throatEnd) / 2, sEnd: passedStart + passedColumns,
  };
}

const floorRect = ({ s, t }) => [[s[0], t[0]], [s[1], t[0]], [s[1], t[1]], [s[0], t[1]]].map(([a, b]) => kitPoint([a, b, 0]).slice(0, 2));

function projectScene(scene, project) {
  const wallFaces = (ring) => extrusionFaces(project, [ring.map(([s, t]) => kitPoint([s, t, 0]).slice(0, 2))], 0, FUNNEL.height);
  const walls = { far: wallFaces(scene.farWall), near: wallFaces(scene.nearWall) };
  const footprints = [
    { points: floorRect(scene.pileFloor), height: scene.pileTop },
    { points: floorRect(scene.passedFloor), height: 1 },
    ...[scene.farWall, scene.nearWall].map((ring) => ({ points: ring.map(([s, t]) => kitPoint([s, t, 0]).slice(0, 2)), height: FUNNEL.height })),
  ];
  const shadowBack = Math.min(...footprints.flatMap(({ points, height }) => shadowFootprint(project, points, height).map(([, v]) => v)));
  const back = Math.min(-FUNNEL.wall - PLINTH.margin, shadowBack - SHADOW.contact);
  const plinth = cubeFaces(project, kitBox([scene.pileFloor.s[0] - PLINTH.margin, scene.sEnd + PLINTH.margin], [back, scene.width + FUNNEL.wall + PLINTH.margin], [-PLINTH.height, 0]));
  const cast = unionParts(footprints.map(({ points, height }) => castShadow(project, points, 0, height))).map((rings) => rings[0]);
  const contact = footprints.slice(0, 2).map(({ points }) => contactShadow(project, points, 0, SHADOW.contact));
  const boxes = isometricPaintOrder([...scene.pile, ...scene.done]);
  const cubeSizes = new Map(boxes.map((box) => [box.size[2], box.size]));
  const prototypes = [...cubeSizes].map(([height, size]) => ({ height, faces: boxFaces(viewProjection(0, 0), [0, 0, 0], size) }));
  const cubes = boxes.map((box) => ({ height: box.size[2], origin: project(box.at), faces: cubeFaces(project, box) }));
  const cells = scene.cells.map((cell) => cell.map(([s, t]) => project(kitPoint([s, t, 0]))));
  const anchors = {
    backlog: project(kitPoint([-0.5, scene.center, scene.pileTop])),
    constraint: project(kitPoint([scene.throatMiddle, scene.center, 0])),
    passed: project(kitPoint([(scene.passedFloor.s[0] + scene.passedFloor.s[1]) / 2, scene.center, 1 - CUBE.gap])),
  };
  const extent = extentOf([...facePoints(plinth), ...facePoints(walls.far), ...facePoints(walls.near), ...cubes.flatMap((cube) => facePoints(cube.faces)), ...cast.flat()]);
  return { plinth, walls, cast, contact, cubes, prototypes, cells, anchors, extent };
}

function measureLabel({ title, number, unit }, style, measureText) {
  const heading = wrapLines(title, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const value = wrapLines(number, { style: TYPE_SCALE.bodyStrong, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const units = wrapLines(unit, { style: TYPE_SCALE.body, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const countWidth = value.width + LABEL.unitGap + units.width;
  return { heading, value, units, countWidth, width: Math.ceil(Math.max(heading.width, countWidth)), height: heading.height + LABEL.lineGap + Math.max(value.height, units.height) };
}

// Label lefts centered over their anchors, pushed right so neighbours keep gap apart.
function spreadAcross(labels) {
  let right = -Infinity;
  return labels.map((label) => {
    const left = Math.max(label.anchor[0] - label.width / 2, right + LABEL.gap);
    right = left + label.width;
    return left;
  });
}

export function layoutUnitBacklogBottleneck(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const { unit, timeUnit, markValue, backlog, constraint, passed } = parameters;
  const format = amountFormatter([backlog.count, constraint.capacity, passed.count, markValue], undefined, localize.language);
  const scene = buildScene(parameters);
  const texts = [
    { key: "backlog", title: backlog.label, number: format(backlog.count), unit },
    { key: "constraint", title: constraint.label, number: format(constraint.capacity), unit: `${unit} / ${timeUnit}` },
    { key: "passed", title: passed.label, number: format(passed.count), unit },
  ].map((text) => ({ ...text, ...measureLabel(text, style, measureText) }));
  const labelHeight = Math.max(...texts.map((text) => text.height));

  const keyStyle = TYPE_SCALE.small;
  const partial = [backlog.count, passed.count].some((count) => count % markValue !== 0);
  const keyTexts = [
    `= ${format(markValue)} ${unit}`,
    ...(partial ? [localize("Shorter cube = part of {0}", [format(markValue)])] : []),
    localize("Throat width = capacity per {0}", [timeUnit]),
  ].map((text) => wrapLines(text, { style: keyStyle, maxWidth: 400, wordCap: Infinity, measureText }));
  const swatchProject = viewProjection(0, 0);
  const swatch = extentOf(facePoints(cubeFaces(swatchProject, cubeBox(0, 0, 0, 1))));
  const swatchWidth = swatch.maxX - swatch.minX, swatchHeight = swatch.maxY - swatch.minY;

  const draft = projectScene(scene, viewProjection(0, 0));
  const draftLefts = spreadAcross(texts.map((text) => ({ ...text, anchor: draft.anchors[text.key] })));
  const minX = Math.min(draft.extent.minX, ...draftLefts);
  const sceneTop = padding + labelHeight + LABEL.drop;
  const project = viewProjection(padding - minX, sceneTop - draft.extent.minY);
  const solids = projectScene(scene, project);
  const lefts = spreadAcross(texts.map((text) => ({ ...text, anchor: solids.anchors[text.key] })));
  const labels = texts.map((text, index) => ({
    ...text, left: roundCoordinate(lefts[index]), center: roundCoordinate(lefts[index] + text.width / 2), top: padding + labelHeight - text.height,
    anchor: solids.anchors[text.key],
  }));

  const keyTop = solids.extent.maxY + KEY.gap, rowHeight = Math.max(swatchHeight, keyStyle.lineSpacing);
  let keyX = solids.extent.minX;
  const swatchBox = cubeBox(0, 0, 0, 1);
  const swatchFaces = cubeFaces(viewProjection(keyX - swatch.minX, keyTop + (rowHeight - swatchHeight) / 2 - swatch.minY), swatchBox);
  keyX += swatchWidth + KEY.cubeGap;
  const keyEntries = keyTexts.map((lines, index) => {
    const entry = { lines, x: roundCoordinate(keyX), y: roundCoordinate(keyTop + (rowHeight - lines.height) / 2) };
    keyX += lines.width + KEY.itemGap;
    return entry;
  });
  const right = Math.max(solids.extent.maxX, ...labels.map((label) => label.left + label.width), keyX - KEY.itemGap);
  return {
    width: evenCeil(right + padding), height: evenCeil(keyTop + rowHeight + padding),
    solids, labels, key: { swatch: swatchFaces, entries: keyEntries },
  };
}

export function UnitBacklogBottleneckBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { solids, labels, key } = layout;
  const prototypeIds = new Map(solids.prototypes.map(({ height, faces }) => [height, scopedId("backlog-cube", [accent, theme.mode, ...faces.top.flat(), ...faces.left.flat()])]));
  return <g>
    <defs>{solids.prototypes.map(({ height, faces }) => <g key={height} id={prototypeIds.get(height)}><StyleSolid faces={faces} color={accent} treatment={paint} /></g>)}</defs>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <StyleSolid faces={solids.plinth} color={colors.surface} treatment={paint} />
    {solids.cast.map((points, index) => <SolidShadow key={`cast-${index}`} points={points} kind="cast" />)}
    {solids.contact.map((points, index) => <SolidShadow key={`contact-${index}`} points={points} kind="contact" />)}
    {solids.cells.map((points, index) => <polygon key={index} points={points.map((point) => point.join(",")).join(" ")} fill="none" stroke={accent} strokeWidth={1} strokeDasharray="3 2" strokeLinejoin="round" />)}
    <StyleSolid faces={solids.walls.far} color={colors.rule} treatment={paint} />
    {solids.cubes.map(({ height, origin: [x, y] }, index) => <use key={index} href={`#${prototypeIds.get(height)}`} x={x} y={y} />)}
    <StyleSolid faces={solids.walls.near} color={colors.rule} treatment={paint} />
    {labels.map((label) => <g key={label.key}>
      <Connector x1={label.center} y1={label.top + label.height + LABEL.dot * 2} x2={label.anchor[0]} y2={label.anchor[1]} color={colors.muted} lineWidth={1} />
      <circle cx={label.anchor[0]} cy={label.anchor[1]} r={LABEL.dot} fill={colors.strong} />
      <TextLines textLines={label.heading} x={label.center} y={label.top} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={label.value} x={roundCoordinate(label.center - label.countWidth / 2)} y={label.top + label.heading.height + LABEL.lineGap} textColor={accentShade(accent, theme)} />
      <TextLines textLines={label.units} x={roundCoordinate(label.center - label.countWidth / 2 + label.value.width + LABEL.unitGap)} y={label.top + label.heading.height + LABEL.lineGap} textColor={colors.muted} />
    </g>)}
    <StyleSolid faces={key.swatch} color={accent} treatment={paint} />
    {key.entries.map((entry, index) => <TextLines key={index} textLines={entry.lines} x={entry.x} y={entry.y} textColor={colors.muted} />)}
  </g>;
}
