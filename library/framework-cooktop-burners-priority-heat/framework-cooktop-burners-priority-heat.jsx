import React from "react";
import {
  Connector, STATUS_TONES, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, accentShade, contactShadow, cylinderFaces, evenCeil, extrusionFaces, isometricProjection, measureLines,
  mixHex, prismFaces, roundCoordinate, scopedId, styleGeometry, styleText, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// The cooktop's width runs turn degrees clockwise from the projection's u axis, so its front and right end both show.
const VIEW = Object.freeze({ unitX: 0.8, unitY: 0.5, unitZ: 0.85, turn: 30 });
// Slab thickness, the margin of top around the burners, and its rounded corners sampled cornerSteps times.
const SLAB = Object.freeze({ thickness: 24, margin: 30, corner: 26, cornerSteps: 6, shadow: 5 });
// A pot's radius and height; a lip of lip wider and lipHeight tall at its rim; a lid lidHeight tall narrowing to
// lidTop of the radius; a knob; handles reaching handleReach past the wall, handleWidth wide and handleHeight thick at
// handleAt of the height.
const POT = Object.freeze({
  radius: 34, height: 40, lip: 3, lipHeight: 5, lidHeight: 9, lidTop: 0.45, knob: 5, knobHeight: 6,
  handleReach: 13, handleWidth: 9, handleHeight: 5, handleAt: 0.6,
});
// Flame rings start ringStart outside the pot, ringPitch apart; the grate stands grateGap past the outermost ring,
// grateWidth wide and grateHeight tall; neighbouring grates keep between apart; three rings at most.
const BURNER = Object.freeze({ ringStart: 6, ringPitch: 8, rings: 3, grateGap: 7, grateWidth: 4, grateHeight: 3, between: 18, clear: 10 });
// Flames are teardrops height tall with a bulb of radius width, spacing apart along their ring, with a core of core
// their size.
const FLAME = Object.freeze({ height: 13, width: 3.4, spacing: 11, core: 0.55, minimum: 8 });
// Pot labels wrap at text px, keep gap px apart, stand lead px past their anchor; leader dots of radius dot.
const LABEL = Object.freeze({ text: 150, gap: 22, lead: 18, lineGap: 2, dot: 3, clear: 4 });
// Row names wrap at text px and stand gap px left of the cooktop's edge.
const HEADING = Object.freeze({ text: 120, gap: 12 });
// The key stands gap px below the front labels; each miniature burner has its own core, ring pitch, grate and flame
// size, glyphGap px before its name and itemGap px after it.
const KEY = Object.freeze({
  gap: 26, glyphGap: 8, itemGap: 22,
  burner: Object.freeze({ core: 5, pitch: 5, grateGap: 4, grateWidth: 2.5, grateHeight: 2, segments: 20, flame: Object.freeze({ height: 7, width: 1.9, spacing: 6.5, core: 0.55, minimum: 6 }) }),
});
// Grates are sampled at segments points, enough for their projected size.
const ROUND = 48;

const radians = (VIEW.turn * Math.PI) / 180, COS = Math.cos(radians), SIN = Math.sin(radians);
const toUV = ([x, y]) => [x * COS + y * SIN, -x * SIN + y * COS];
const depthOf = ([x, y]) => x * (COS - SIN) + y * (SIN + COS);
const circle = ([cx, cy], radius, segments = ROUND) => Array.from({ length: segments }, (_, index) => {
  const angle = (index * 2 * Math.PI) / segments;
  return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
});
const extent = (points) => ({
  left: Math.min(...points.map(([x]) => x)), right: Math.max(...points.map(([x]) => x)),
  top: Math.min(...points.map(([, y]) => y)), bottom: Math.max(...points.map(([, y]) => y)),
});
const solidPoints = (faces) => [faces.top, ...(faces.sides ?? [faces.left, faces.right].filter(Boolean)).map((side) => side.points ?? side)].flat();

function roundedRectangle(width, depth, radius) {
  const corners = [[width - radius, depth - radius, 0], [radius, depth - radius, 90], [radius, radius, 180], [width - radius, radius, 270]];
  return corners.flatMap(([cx, cy, start]) => Array.from({ length: SLAB.cornerSteps + 1 }, (_, step) => {
    const angle = ((start + (90 * step) / SLAB.cornerSteps) * Math.PI) / 180;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  }));
}

function flamePath(height, width) {
  const f = (value) => roundCoordinate(value);
  return `M0 ${f(-height)}C${f(width * 0.25)} ${f(-height * 0.62)} ${f(width)} ${f(-width * 1.9)} ${f(width)} ${f(-width)}`
    + `A${f(width)} ${f(width)} 0 0 1 ${f(-width)} ${f(-width)}C${f(-width)} ${f(-width * 1.9)} ${f(-width * 0.25)} ${f(-height * 0.62)} 0 ${f(-height)}Z`;
}

// A burner's grate, the dark well inside it and its flames: one ring of upright flames per level, from core outward.
function burnerParts(project3, center, z, level, { core, pitch, grateGap, grateWidth, grateHeight, segments, flame }) {
  const grate = core + (BURNER.rings - 1) * pitch + grateGap;
  const flames = Array.from({ length: level }, (_, ring) => {
    const radius = core + ring * pitch, count = Math.max(flame.minimum, Math.round((2 * Math.PI * radius) / flame.spacing));
    return circle(center, radius, count);
  }).flat().map((point) => ({ at: project3([...point, z + grateHeight]), depth: depthOf(point), front: depthOf(point) > depthOf(center) }));
  return {
    grateFaces: extrusionFacesAt(project3, [circle(center, grate, segments), circle(center, grate - grateWidth, segments)], z, grateHeight),
    well: circle(center, grate - grateWidth, segments).map((point) => project3([...point, z])),
    flames: flames.sort((a, b) => a.depth - b.depth),
    radius: grate,
  };
}

function extrusionFacesAt(project3, floorRings, z, height) {
  return extrusionFaces(project3.uv, floorRings.map((ring) => ring.map(toUV)), z, height);
}

function makeProjection(origin) {
  const project = isometricProjection({ ...origin, ...VIEW });
  const project3 = ([x, y, z]) => project([...toUV([x, y]), z]);
  project3.uv = project;
  return project3;
}

function potParts(project3, center, z) {
  const project = project3.uv, uv = toUV(center);
  const handle = (side) => {
    const near = center[0] + side * (POT.radius - 2), far = center[0] + side * (POT.radius + POT.handleReach);
    const rectangle = [[near, center[1] - POT.handleWidth / 2], [far, center[1] - POT.handleWidth / 2], [far, center[1] + POT.handleWidth / 2], [near, center[1] + POT.handleWidth / 2]];
    return prismFaces(project, rectangle.map(toUV), z + POT.height * POT.handleAt, POT.handleHeight);
  };
  const rim = z + POT.height, lidTop = rim + POT.lidHeight;
  return {
    farHandle: handle(-1), nearHandle: handle(1),
    body: cylinderFaces(project, [...uv, z], POT.radius, POT.height - POT.lipHeight),
    lip: cylinderFaces(project, [...uv, rim - POT.lipHeight], POT.radius + POT.lip, POT.lipHeight),
    lid: cylinderFaces(project, [...uv, rim], POT.radius + POT.lip - 1, POT.lidHeight, POT.radius * POT.lidTop),
    knob: cylinderFaces(project, [...uv, lidTop], POT.knob, POT.knobHeight),
  };
}

const MAIN_BURNER = Object.freeze({
  core: POT.radius + BURNER.ringStart, pitch: BURNER.ringPitch, grateGap: BURNER.grateGap, grateWidth: BURNER.grateWidth, grateHeight: BURNER.grateHeight, segments: 32, flame: FLAME,
});

function labelText(initiative, levelIndex, levelNames, style, measureText) {
  const name = wrapLines(initiative.name, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
  const level = measureLines([levelNames[levelIndex]], { style: TYPE_SCALE.smallStrong, measureText });
  const description = initiative.description ? wrapLines(initiative.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText }) : null;
  const parts = [name, level, description].filter(Boolean);
  return {
    name, level, description,
    width: Math.ceil(Math.max(...parts.map((part) => part.width))),
    height: parts.reduce((sum, part) => sum + part.height, 0) + (parts.length - 1) * LABEL.lineGap,
  };
}

// Every burner and pot is one prototype drawn around the floor origin and placed by offset, since a parallel projection
// draws equal solids alike wherever they stand.
function prototypes() {
  const project0 = makeProjection({ x: 0, y: 0 }), top = SLAB.thickness;
  const pot = potParts(project0, [0, 0], top + BURNER.grateHeight);
  const burners = Array.from({ length: BURNER.rings + 1 }, (_, level) => burnerParts(project0, [0, 0], top, level, MAIN_BURNER));
  const potBox = extent(Object.values(pot).flatMap(solidPoints));
  const grate = burners[0].radius;
  return {
    pot, burners, potBox,
    backAnchor: [0, extent(pot.knob.top).top],
    frontAnchor: project0([grate * (COS - SIN) / Math.SQRT2, grate * (SIN + COS) / Math.SQRT2, top + BURNER.grateHeight]),
    burnerBox: extent([...solidPoints(burners[0].grateFaces), ...burners[BURNER.rings].flames.map((flame) => [flame.at[0], flame.at[1] - FLAME.height])]),
  };
}

const shifted = (box, [x, y]) => ({ left: box.left + x, right: box.right + x, top: box.top + y, bottom: box.bottom + y });

function cooktopScene(origin, plan, prototype) {
  const project3 = makeProjection(origin), { width, depth, rows, texts, headings } = plan;
  const top = SLAB.thickness;
  const slabRing = roundedRectangle(width, depth, SLAB.corner);
  const slab = extrusionFacesAt(project3, [slabRing], 0, SLAB.thickness);
  const slabShadow = contactShadow(project3.uv, slabRing.map(toUV), 0, SLAB.shadow);

  const burners = rows.flatMap((row) => row.burners.map((burner) => {
    const at = project3([...burner.center, 0]);
    const anchor = (row.kind === "back" ? prototype.backAnchor : prototype.frontAnchor).map((value, axis) => roundCoordinate(value + at[axis]));
    return { ...burner, kind: row.kind, at, anchor, depth: depthOf(burner.center) };
  })).sort((a, b) => a.depth - b.depth);

  const slabBox = extent([...solidPoints(slab), ...slabShadow]);
  const backAnchors = burners.filter((burner) => burner.kind === "back").map((burner) => burner.anchor[1]);
  const backBottom = Math.min(...backAnchors, slabBox.top) - LABEL.lead, frontTop = slabBox.bottom + LABEL.lead;
  const labels = burners.map((burner) => {
    const text = texts[burner.index];
    const y = burner.kind === "back" ? backBottom - text.height : frontTop;
    return { index: burner.index, kind: burner.kind, level: burner.level, text, x: burner.anchor[0], y, anchor: burner.anchor, box: { left: burner.anchor[0] - text.width / 2, right: burner.anchor[0] + text.width / 2, top: y, bottom: y + text.height } };
  });
  const headingBoxes = rows.map((row) => {
    const [x, y] = project3([0, row.y, top]), lines = headings[row.kind];
    const right = x - HEADING.gap;
    return { kind: row.kind, lines, x: right, y: roundCoordinate(y - lines.height / 2), box: { left: right - lines.width, right, top: y - lines.height / 2, bottom: y + lines.height / 2 } };
  });

  const boxes = [
    slabBox, ...burners.flatMap((burner) => [shifted(prototype.potBox, burner.at), shifted(prototype.burnerBox, burner.at)]),
    ...labels.map((label) => label.box), ...headingBoxes.map((heading) => heading.box),
  ];
  const bounds = {
    left: Math.min(...boxes.map((box) => box.left)), right: Math.max(...boxes.map((box) => box.right)),
    top: Math.min(...boxes.map((box) => box.top)), bottom: Math.max(...boxes.map((box) => box.bottom)),
  };
  return { slab, slabShadow, burners, labels, headings: headingBoxes, bounds };
}

// The miniature burner of each level for the key, centered at origin.
function keyGlyph(origin, level) {
  const project3 = makeProjection(origin);
  const parts = burnerParts(project3, [0, 0], 0, level, KEY.burner);
  return { ...parts, box: extent([...solidPoints(parts.grateFaces), ...parts.flames.map((flame) => [flame.at[0], flame.at[1] - KEY.burner.flame.height])]) };
}

// The floor distance between the back row's grate front and the front row's pot top, so a front pot never hides a back
// burner's flames.
function rowGap(project3) {
  const grate = MAIN_BURNER.core + (BURNER.rings - 1) * BURNER.ringPitch + BURNER.grateGap;
  const center = project3([0, 0, SLAB.thickness]);
  const grateDrop = Math.max(...circle([0, 0], grate).map((point) => project3([...point, SLAB.thickness])[1])) - center[1];
  const potRise = center[1] - extent(Object.values(potParts(project3, [0, 0], SLAB.thickness + BURNER.grateHeight)).flatMap(solidPoints)).top;
  const perDepth = (project3([0, 100, 0])[1] - project3([0, 0, 0])[1]) / 100;
  return Math.max(2 * grate + BURNER.between, (grateDrop + potRise + BURNER.clear) / perDepth);
}

export function layoutCooktop(parameters, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const { initiatives, levelNames, frontLabel, backLabel } = parameters;
  const levels = initiatives.map((initiative) => levelNames.indexOf(initiative.level));
  const texts = initiatives.map((initiative, index) => labelText(initiative, levels[index], levelNames, style, measureText));
  const headings = { front: wrapEyebrow(frontLabel, { maxWidth: HEADING.text, wordCap: Infinity, measureText }), back: wrapEyebrow(backLabel, { maxWidth: HEADING.text, wordCap: Infinity, measureText }) };

  const probe = makeProjection({ x: 0, y: 0 });
  const perAlong = (probe([100, 0, 0])[0] - probe([0, 0, 0])[0]) / 100;
  const grate = MAIN_BURNER.core + (BURNER.rings - 1) * BURNER.ringPitch + BURNER.grateGap;
  const members = ["back", "front"].map((kind) => ({ kind, indices: initiatives.flatMap((initiative, index) => (initiative.kind === kind ? [index] : [])) }));
  const pitch = (row) => Math.max(2 * grate + BURNER.between, (Math.max(...row.indices.map((index) => texts[index].width)) + LABEL.gap) / perAlong);
  const inner = Math.ceil(Math.max(...members.map((row) => row.indices.length * pitch(row))));
  const backY = SLAB.margin + grate, frontY = backY + Math.ceil(rowGap(probe));
  const width = inner + 2 * SLAB.margin, depth = frontY + grate + SLAB.margin;
  const rows = members.map((row) => {
    const y = row.kind === "back" ? backY : frontY;
    return { kind: row.kind, y, burners: row.indices.map((index, at) => ({ index, level: levels[index], center: [SLAB.margin + ((at + 0.5) * inner) / row.indices.length, y] })) };
  });
  const plan = { width, depth, rows, texts, headings };

  const prototype = prototypes();
  const draft = cooktopScene({ x: 0, y: 0 }, plan, prototype);
  const origin = { x: roundCoordinate(padding - draft.bounds.left), y: roundCoordinate(padding - draft.bounds.top) };
  const scene = cooktopScene(origin, plan, prototype);

  const keyTop = scene.bounds.bottom + KEY.gap;
  const sample = keyGlyph({ x: 0, y: 0 }, BURNER.rings);
  const glyphHeight = sample.box.bottom - sample.box.top;
  let keyX = scene.bounds.left;
  const key = levelNames.map((name, level) => {
    const glyph = keyGlyph({ x: roundCoordinate(keyX - sample.box.left), y: roundCoordinate(keyTop - sample.box.top) }, level);
    const lines = measureLines([name], { style: TYPE_SCALE.small, measureText });
    const textX = keyX + (sample.box.right - sample.box.left) + KEY.glyphGap;
    const entry = { level, glyph, lines, x: roundCoordinate(textX), y: roundCoordinate(keyTop + (glyphHeight - lines.height) / 2) };
    keyX = textX + lines.width + KEY.itemGap;
    return entry;
  });
  const right = Math.max(scene.bounds.right, keyX - KEY.itemGap);

  return {
    width: evenCeil(right + padding),
    height: evenCeil(keyTop + glyphHeight + padding),
    scene, key, prototype: { pot: prototype.pot, burners: prototype.burners },
  };
}

// One flame drawn once and placed at every point of its rings.
function Flames({ flames, flame, colors }) {
  const id = scopedId("cooktop-flame", [colors.flame, colors.core, flame.height, flame.width]);
  return <g>
    <defs><g id={id}>
      <path d={flamePath(flame.height, flame.width)} fill={colors.flame} />
      <path d={flamePath(flame.height * flame.core, flame.width * flame.core)} fill={colors.core} />
    </g></defs>
    {flames.map((item, index) => <use key={index} href={`#${id}`} x={item.at[0]} y={item.at[1]} />)}
  </g>;
}

function Burner({ parts, flame, colors, treatment }) {
  return <g>
    <polygon points={parts.well.map((point) => point.join(",")).join(" ")} fill={colors.well} />
    <StyleSolid faces={parts.grateFaces} color={colors.grate} treatment={treatment} />
  </g>;
}

export function CooktopBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const light = theme.mode === "dark" ? theme.colors.strong : theme.colors.surface;
  const flame = mixHex(STATUS_TONES.negative, STATUS_TONES.warning, 0.5);
  const slabColor = theme.colors.body;
  const colors = { flame, core: mixHex(STATUS_TONES.warning, light, 0.45), well: mixHex(slabColor, theme.colors.contrast, 0.3), grate: theme.colors.muted };
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const metal = theme.colors.strong;
  const { scene, key, prototype } = layout;
  const levelTone = (level) => (level ? accentShade(flame, theme) : theme.colors.muted);
  const paintKey = [theme.mode, accent, slabColor, metal, colors.grate, flame];
  const ids = {
    grate: scopedId("cooktop-grate", [...paintKey, prototype.burners[0].radius]),
    pot: scopedId("cooktop-pot", [...paintKey, POT.radius, POT.height]),
    flames: (level, side) => scopedId("cooktop-flames", [...paintKey, level, side, MAIN_BURNER.core, FLAME.height]),
  };
  const levels = [...new Set(scene.burners.map((burner) => burner.level))].filter((level) => level > 0);
  const { pot } = prototype;
  return <g>
    <defs>
      <g id={ids.grate}><Burner parts={prototype.burners[0]} colors={colors} treatment={treatment} /></g>
      <g id={ids.pot}>
        <StyleSolid faces={pot.farHandle} color={metal} treatment={treatment} />
        <StyleSolid faces={pot.body} color={accent} treatment={treatment} />
        <StyleSolid faces={pot.lip} color={accent} treatment={treatment} />
        <StyleSolid faces={pot.nearHandle} color={metal} treatment={treatment} />
        <StyleSolid faces={pot.lid} color={accent} treatment={treatment} />
        <StyleSolid faces={pot.knob} color={metal} treatment={treatment} />
      </g>
      {levels.flatMap((level) => ["back", "front"].map((side) => <g key={`${level}-${side}`} id={ids.flames(level, side)}>
        <Flames flames={prototype.burners[level].flames.filter((item) => item.front === (side === "front"))} flame={FLAME} colors={colors} />
      </g>))}
    </defs>
    <SolidShadow points={scene.slabShadow} kind="contact" />
    <StyleSolid faces={scene.slab} color={slabColor} treatment={treatment} />
    {scene.burners.map((burner) => <g key={burner.index}>
      <use href={`#${ids.grate}`} x={burner.at[0]} y={burner.at[1]} />
      {burner.level > 0 && <use href={`#${ids.flames(burner.level, "back")}`} x={burner.at[0]} y={burner.at[1]} />}
      <use href={`#${ids.pot}`} x={burner.at[0]} y={burner.at[1]} />
      {burner.level > 0 && <use href={`#${ids.flames(burner.level, "front")}`} x={burner.at[0]} y={burner.at[1]} />}
    </g>)}
    {scene.labels.map((label) => {
      const { name, level, description } = label.text;
      const leaderEnd = label.kind === "back" ? label.box.bottom + LABEL.clear : label.box.top - LABEL.clear;
      const levelY = label.y + name.height + LABEL.lineGap;
      return <g key={label.index}>
        <Connector x1={label.anchor[0]} y1={label.anchor[1]} x2={label.anchor[0]} y2={roundCoordinate(leaderEnd)} color={theme.colors.muted} lineWidth={1} />
        <circle cx={label.anchor[0]} cy={label.anchor[1]} r={LABEL.dot} fill={theme.colors.strong} />
        <TextLines textLines={name} x={label.x} y={roundCoordinate(label.y)} anchor="middle" textColor={theme.colors.strong} />
        <TextLines textLines={level} x={label.x} y={roundCoordinate(levelY)} anchor="middle" textColor={levelTone(label.level)} />
        {description && <TextLines textLines={description} x={label.x} y={roundCoordinate(levelY + level.height + LABEL.lineGap)} anchor="middle" textColor={theme.colors.muted} />}
      </g>;
    })}
    {scene.headings.map((heading) => <TextLines key={heading.kind} textLines={heading.lines} x={roundCoordinate(heading.x)} y={heading.y} anchor="end" textColor={theme.colors.muted} />)}
    {key.map((entry) => <g key={entry.level}>
      <Burner parts={entry.glyph} colors={colors} treatment={treatment} />
      <Flames flames={entry.glyph.flames} flame={KEY.burner.flame} colors={colors} />
      <TextLines textLines={entry.lines} x={entry.x} y={entry.y} textColor={levelTone(entry.level)} />
    </g>)}
  </g>;
}
