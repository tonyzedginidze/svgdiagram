import React from "react";
import {
  englishLabels,
  Connector, STATUS_TONES, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, boxFaces, castShadow, contactShadow, evenCeil,
  isometricPaintOrder, roundCoordinate, scopedId, shadowFootprint, styleGeometry, styleText, unionParts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Page px per cell along the flow (right and slightly up), the depth toward the viewer (down and right) and height.
const VIEW = Object.freeze({ s: [24, 6], t: [10, 12], z: 24 });
// Each cube is inset this much of its cell on every side, and stacked cubes leave this share of a cell between them.
const CUBE = Object.freeze({ inset: 0.07, gap: 0.08 });
// A stage pedestal is depth cells deep and long enough for the first stage's cubes in at most layers layers (at least
// minLength); its body stands headroom cells above the tallest pile (at least minHeight) under a cap slab cap cells thick.
const PEDESTAL = Object.freeze({ depth: 3, layers: 3, minLength: 3, minHeight: 2.5, headroom: 1, cap: 0.4 });
// The open seam between two pedestals is width cells wide.
const SEAM = Object.freeze({ width: 2 });
// The floor slab is height cells thick and reaches margin cells past everything standing on it.
const PLINTH = Object.freeze({ height: 0.45, margin: 0.8 });
// Contact shadows spread this many cells around what stands on the floor.
const SHADOW = Object.freeze({ contact: 0.08 });
// The fall arrow in a seam stops clearance cells above the pile.
const FALL = Object.freeze({ clearance: 0.3 });
// Labels wrap at width px, keep gap px apart and drop px from the scene, a lineGap between title and count, a unitGap
// between number and unit; leaders end in a dot of radius dot.
const LABEL = Object.freeze({ width: 132, gap: 14, drop: 26, lineGap: 2, unitGap: 4, dot: 3 });
// The key sits gap px below the handoff labels, its entries itemGap apart and a swatch cubeGap before its text.
const KEY = Object.freeze({ gap: 18, itemGap: 22, cubeGap: 8 });

const kitPoint = ([s, t, z]) => [-s, t, z];

function viewProjection(x, y) {
  return ([u, v, z]) => [roundCoordinate(x - u * VIEW.s[0] + v * VIEW.t[0]), roundCoordinate(y + u * VIEW.s[1] + v * VIEW.t[1] - z * VIEW.z)];
}

// A box from flow s0..s1, depth t0..t1 and height z0..z1, in the kit's { at, size } form.
const kitBox = ([s0, s1], [t0, t1], [z0, z1]) => ({ at: [-s1, t0, z0], size: [s1 - s0, t1 - t0, z1 - z0] });

const cubeBox = (s, t, z) => kitBox([s + CUBE.inset, s + 1 - CUBE.inset], [t + CUBE.inset, t + 1 - CUBE.inset], [z, z + 1 - CUBE.gap]);

// count unit cubes on a length x depth floor from s0 at height base: layer by layer from the bottom, each layer from the
// front row back and each row from the left, so a partial top layer stays in view.
function stackCubes(count, s0, length, base, group) {
  return Array.from({ length: count }, (_, index) => {
    const perLayer = length * PEDESTAL.depth, layer = Math.floor(index / perLayer), inLayer = index % perLayer;
    const row = PEDESTAL.depth - 1 - Math.floor(inLayer / length), column = inLayer % length;
    return { ...cubeBox(s0 + column, row, base + layer), group, cell: [s0 + column + 0.5, row + 0.5, base + layer + 1 - CUBE.gap] };
  });
}

const layersFor = (count, length) => Math.ceil(count / (length * PEDESTAL.depth));

function buildScene({ markValue, total, handoffs }) {
  const kept = handoffs.reduce((counts, handoff) => [...counts, counts.at(-1) - handoff.value], [total]).map((count) => count / markValue);
  const lost = handoffs.map((handoff) => handoff.value / markValue);
  const length = Math.max(PEDESTAL.minLength, Math.ceil(kept[0] / (PEDESTAL.depth * PEDESTAL.layers)));
  const pileLayers = lost.map((count) => layersFor(count, SEAM.width));
  const bodyHeight = Math.max(PEDESTAL.minHeight, Math.max(...pileLayers) + PEDESTAL.headroom), top = bodyHeight + PEDESTAL.cap;
  const pitch = length + SEAM.width;
  const pedestals = kept.map((count, index) => {
    const s0 = index * pitch, s = [s0, s0 + length], t = [0, PEDESTAL.depth];
    const cubes = stackCubes(count, s0, length, top, "kept");
    const peak = Math.max(...cubes.map((cube) => cube.cell[2]));
    const middle = s0 + length / 2;
    const anchorCell = cubes.filter((cube) => cube.cell[2] === peak)
      .reduce((best, cube) => (Math.abs(cube.cell[0] - middle) + Math.abs(cube.cell[1] - PEDESTAL.depth / 2) < Math.abs(best.cell[0] - middle) + Math.abs(best.cell[1] - PEDESTAL.depth / 2) ? cube : best)).cell;
    return { s, t, cubes, anchorCell, body: { ...kitBox(s, t, [0, bodyHeight]), group: "body" }, cap: { ...kitBox(s, t, [bodyHeight, top]), group: "cap" } };
  });
  const seams = lost.map((count, index) => {
    const s0 = index * pitch + length, middle = s0 + SEAM.width / 2;
    return { s: [s0, s0 + SEAM.width], middle, layers: pileLayers[index], cubes: stackCubes(count, s0, SEAM.width, 0, "lost") };
  });
  return { length, top, pedestals, seams, end: kept.length * pitch - SEAM.width };
}

const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});
const facePoints = (faces) => [faces.top, faces.left, faces.right].flat();
const cubeFaces = (project, box) => boxFaces(project, box.at, box.size);
// Unit cubes are drawn once as prototypes at the origin and placed with <use>, so a full scene stays within the markup budget.
const CUBE_GROUPS = Object.freeze(["kept", "lost"]);
const CUBE_PROTOTYPE = cubeFaces(viewProjection(0, 0), cubeBox(0, 0, 0));
const floorRect = ([s0, s1], [t0, t1]) => [[s0, t0], [s1, t0], [s1, t1], [s0, t1]].map(([s, t]) => kitPoint([s, t, 0]).slice(0, 2));

function projectScene(scene, project) {
  const footprints = [
    ...scene.pedestals.map((pedestal) => ({ points: floorRect(pedestal.s, pedestal.t), height: scene.top })),
    ...scene.seams.filter((seam) => seam.layers).map((seam) => ({ points: floorRect(seam.s, [0, PEDESTAL.depth]), height: seam.layers })),
  ];
  const shadowBack = Math.min(...footprints.flatMap(({ points, height }) => shadowFootprint(project, points, height).map(([, v]) => v)));
  const back = Math.min(-PLINTH.margin, shadowBack - SHADOW.contact);
  const plinth = cubeFaces(project, kitBox([-PLINTH.margin, scene.end + PLINTH.margin], [back, PEDESTAL.depth + PLINTH.margin], [-PLINTH.height, 0]));
  const cast = unionParts(footprints.map(({ points, height }) => castShadow(project, points, 0, height))).map((rings) => rings[0]);
  const contact = footprints.map(({ points }) => contactShadow(project, points, 0, SHADOW.contact));
  const boxes = isometricPaintOrder([
    ...scene.pedestals.flatMap((pedestal) => [pedestal.body, pedestal.cap, ...pedestal.cubes]),
    ...scene.seams.flatMap((seam) => seam.cubes),
  ]).map((box) => {
    const faces = cubeFaces(project, box);
    if (!CUBE_GROUPS.includes(box.group)) return { group: box.group, faces };
    const [x, y] = faces.top[0];
    return { group: box.group, offset: [roundCoordinate(x - CUBE_PROTOTYPE.top[0][0]), roundCoordinate(y - CUBE_PROTOTYPE.top[0][1])], faces };
  });
  const falls = scene.seams.filter((seam) => seam.layers).map((seam) => ({
    from: project(kitPoint([seam.middle, PEDESTAL.depth, scene.top])),
    to: project(kitPoint([seam.middle, PEDESTAL.depth, seam.layers - CUBE.gap + FALL.clearance])),
  }));
  const anchors = {
    stages: scene.pedestals.map((pedestal) => project(kitPoint(pedestal.anchorCell))),
    handoffs: scene.seams.map((seam) => project(kitPoint([seam.middle, PEDESTAL.depth + PLINTH.margin / 2, 0]))),
  };
  const extent = extentOf([...facePoints(plinth), ...boxes.flatMap((box) => facePoints(box.faces)), ...cast.flat()]);
  return { plinth, cast, contact, boxes, falls, anchors, extent };
}

function measureLabel({ title, number, unit }, titleStyle, measureText) {
  const wrap = (text, style) => wrapLines(text, { style, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const heading = wrap(title, titleStyle), value = wrap(number, TYPE_SCALE.bodyStrong), units = wrap(unit, TYPE_SCALE.body);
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

function placeLabels(texts, anchors, top, alignBottom) {
  const height = Math.max(...texts.map((text) => text.height));
  const lefts = spreadAcross(texts.map((text, index) => ({ ...text, anchor: anchors[index] })));
  return texts.map((text, index) => ({
    ...text, anchor: anchors[index], left: roundCoordinate(lefts[index]), center: roundCoordinate(lefts[index] + text.width / 2),
    top: alignBottom ? top + height - text.height : top,
  }));
}

export function layoutHandoffSeams(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const { unit, markValue, total, stages, handoffs } = parameters;
  const kept = handoffs.reduce((counts, handoff) => [...counts, counts.at(-1) - handoff.value], [total]);
  const format = amountFormatter([markValue, ...kept, ...handoffs.map((handoff) => handoff.value)], undefined, localize.language);
  const scene = buildScene(parameters);
  const stageTexts = stages.map((stage, index) => measureLabel({ title: stage.title, number: format(kept[index]), unit }, style.title, measureText));
  const handoffTexts = handoffs.map((handoff) => measureLabel({ title: handoff.label, number: format(handoff.value), unit: localize("{0} lost", [unit]) }, TYPE_SCALE.smallStrong, measureText));
  const stageHeight = Math.max(...stageTexts.map((text) => text.height));

  const draft = projectScene(scene, viewProjection(0, 0));
  const draftLefts = [
    ...spreadAcross(stageTexts.map((text, index) => ({ ...text, anchor: draft.anchors.stages[index] }))),
    ...spreadAcross(handoffTexts.map((text, index) => ({ ...text, anchor: draft.anchors.handoffs[index] }))),
  ];
  const minX = Math.min(draft.extent.minX, ...draftLefts);
  const project = viewProjection(padding - minX, padding + stageHeight + LABEL.drop - draft.extent.minY);
  const solids = projectScene(scene, project);
  const stageLabels = placeLabels(stageTexts, solids.anchors.stages, padding, true);
  const handoffTop = roundCoordinate(solids.extent.maxY + LABEL.drop);
  const handoffLabels = placeLabels(handoffTexts, solids.anchors.handoffs, handoffTop, false);
  const handoffBottom = handoffTop + Math.max(...handoffTexts.map((text) => text.height));

  const keyStyle = TYPE_SCALE.small;
  const swatchBox = cubeBox(0, 0, 0);
  const swatch = extentOf(facePoints(cubeFaces(viewProjection(0, 0), swatchBox)));
  const swatchWidth = swatch.maxX - swatch.minX, swatchHeight = swatch.maxY - swatch.minY;
  const keyTop = handoffBottom + KEY.gap, rowHeight = Math.max(swatchHeight, keyStyle.lineSpacing);
  let keyX = solids.extent.minX;
  const keyEntries = [
    { group: "kept", text: `= ${format(markValue)} ${unit}` },
    { group: "lost", text: localize("= {0} {1} lost at a handoff", [format(markValue), unit]) },
  ].map(({ group, text }) => {
    const offset = [roundCoordinate(keyX - swatch.minX), roundCoordinate(keyTop + (rowHeight - swatchHeight) / 2 - swatch.minY)];
    const faces = cubeFaces(viewProjection(...offset), swatchBox);
    keyX += swatchWidth + KEY.cubeGap;
    const lines = wrapLines(text, { style: keyStyle, maxWidth: 400, wordCap: Infinity, measureText });
    const entry = { group, faces, offset, lines, x: roundCoordinate(keyX), y: roundCoordinate(keyTop + (rowHeight - lines.height) / 2) };
    keyX += lines.width + KEY.itemGap;
    return entry;
  });

  const right = Math.max(solids.extent.maxX, ...[...stageLabels, ...handoffLabels].map((label) => label.left + label.width), keyX - KEY.itemGap);
  return { width: evenCeil(right + padding), height: evenCeil(keyTop + rowHeight + padding), solids, stageLabels, handoffLabels, key: keyEntries };
}

const BOX_COLORS = Object.freeze({ body: "rule", cap: "surface" });

function Label({ label, valueColor, leaderFromTop }) {
  const { colors } = useTheme();
  const countLeft = roundCoordinate(label.center - label.countWidth / 2), countTop = label.top + label.heading.height + LABEL.lineGap;
  const leaderY = leaderFromTop ? label.top - LABEL.dot * 2 : label.top + label.height + LABEL.dot * 2;
  return <g>
    <Connector x1={label.center} y1={leaderY} x2={label.anchor[0]} y2={label.anchor[1]} color={colors.muted} lineWidth={1} />
    <circle cx={label.anchor[0]} cy={label.anchor[1]} r={LABEL.dot} fill={colors.strong} />
    <TextLines textLines={label.heading} x={label.center} y={label.top} anchor="middle" textColor={colors.strong} />
    <TextLines textLines={label.value} x={countLeft} y={countTop} textColor={valueColor} />
    <TextLines textLines={label.units} x={roundCoordinate(countLeft + label.value.width + LABEL.unitGap)} y={countTop} textColor={colors.muted} />
  </g>;
}

export function HandoffSeamsBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const cubeColors = { kept: options.accent ?? colors.accent, lost: STATUS_TONES.negative };
  const colorOf = (group) => cubeColors[group] ?? colors[BOX_COLORS[group]];
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { solids, stageLabels, handoffLabels, key } = layout;
  const cubeId = (group) => scopedId(`handoff-cube-${group}`, [cubeColors[group], ...CUBE_PROTOTYPE.top.flat(), ...CUBE_PROTOTYPE.right.flat()]);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <StyleSolid faces={solids.plinth} color={colors.surface} treatment={paint} />
    {solids.cast.map((points, index) => <SolidShadow key={`cast-${index}`} points={points} kind="cast" />)}
    {solids.contact.map((points, index) => <SolidShadow key={`contact-${index}`} points={points} kind="contact" />)}
    <defs>
      {CUBE_GROUPS.map((group) => <g key={group} id={cubeId(group)}><StyleSolid faces={CUBE_PROTOTYPE} color={cubeColors[group]} treatment={paint} /></g>)}
    </defs>
    {solids.boxes.map((box, index) => (box.offset
      ? <use key={index} href={`#${cubeId(box.group)}`} x={box.offset[0]} y={box.offset[1]} />
      : <StyleSolid key={index} faces={box.faces} color={colorOf(box.group)} treatment={paint} />))}
    {solids.falls.map((fall, index) => (
      <Connector key={index} x1={fall.from[0]} y1={fall.from[1]} x2={fall.to[0]} y2={fall.to[1]} color={accentShade(cubeColors.lost, theme)} lineWidth={1.5} dash="dashed" head />
    ))}
    {stageLabels.map((label, index) => <Label key={index} label={label} valueColor={accentShade(cubeColors.kept, theme)} leaderFromTop={false} />)}
    {handoffLabels.map((label, index) => <Label key={index} label={label} valueColor={accentShade(cubeColors.lost, theme)} leaderFromTop />)}
    {key.map((entry) => <g key={entry.group}>
      <use href={`#${cubeId(entry.group)}`} x={entry.offset[0]} y={entry.offset[1]} />
      <TextLines textLines={entry.lines} x={entry.x} y={entry.y} textColor={colors.muted} />
    </g>)}
  </g>;
}
