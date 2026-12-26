import React from "react";
import {
  englishLabels,
  Pill, STATUS_TONES, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, contactShadow, evenCeil, extrusionFaces, intersectParts, measurePill, mixHex, offsetBand, paletteColor,
  prismFaceFills, roundCoordinate, seededRandom, styleGeometry, textOn, contrastRatio, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Page px one unit of floor depth climbs: the floor is seen from above and in front.
const VIEW = Object.freeze({ squash: 0.55 });
// The road is width wide and thickness thick, runs lead past the first and last stage, bends bend units either way over
// its length, and is sampled every step units along.
const ROAD = Object.freeze({ width: 150, thickness: 14, lead: 26, bend: 20, step: 8 });
// Each stage owns an equal stretch of road at least min long, holding its sign board and label with gap to spare.
const SEGMENT = Object.freeze({ min: 132, gap: 16 });
// The largest drop-off's hole spans along × across floor units (radii) in the near lane, its center lane of the road's
// width from the centerline, depth deep. Its rim has sides vertices each jittered by up to jitter; the crumbled band
// reaches crumble times the hole's reach (± jitter/2), and cracks run crackReach of the radius out from the rim.
const HOLE = Object.freeze({ along: 46, across: 26, lane: 0.25, depth: 9, sides: 22, jitter: 0.14, crumble: 1.22, cracks: 2, crackReach: 0.42, crackWidth: 1.2 });
// The water in a hole: radii as shares of the hole's, centered shift of its across radius toward the viewer; the glint
// arc sits glint of the way out.
const PUDDLE = Object.freeze({ along: 0.62, across: 0.52, shift: 0.2, samples: 18, glint: 0.72, glintWidth: 1.2 });
// A patch stands raise above the road.
const PATCH = Object.freeze({ raise: 2 });
// Lane markings: centre dash and space, edge lines inset from each road edge, their widths.
const MARKING = Object.freeze({ dash: 16, space: 12, inset: 7, laneWidth: 2.5, edgeWidth: 1.5 });
// Each sign stands verge units behind the road's far edge on two posts of radius post (sides vertices) at spread of the
// board's width apart, its board height high, depth deep, padded padX × padY around a name at most text wide.
const SIGN = Object.freeze({ verge: 30, post: 2.4, postSides: 8, spread: 0.56, height: 46, depth: 4, padX: 9, padY: 7, text: 108, contact: 1.5 });
// Labels sit gap below the road; each label's text sits pillGap under its pill.
const LABEL = Object.freeze({ gap: 16, pillGap: 6 });
// The note sits gap below the labels and is at most width wide.
const NOTE = Object.freeze({ gap: 16, width: 560 });
// Asphalt is the strong role mixed this far toward the card surface (light) or the surface toward strong (dark); a patch
// is fresher, darker asphalt. The hole floor is the shaded asphalt mixed floor toward the deepest role; the crumbled band
// is the lit top mixed crumble toward the lightest. Water mixes water of its own hue into the floor's color.
const ASPHALT = Object.freeze({ light: 0.2, dark: 0.32, patchLight: 0, patchDark: 0.16, floor: 0.35, crumble: 0.2, water: 0.4, markingContrast: 3 });

const pathOf = (points) => `M${points.map((point) => point.join(" ")).join("L")}`;
const ringsPath = (rings) => rings.map((ring) => `${pathOf(ring)}Z`).join("");

const signedArea = (ring) => ring.reduce((sum, [u, v], index) => {
  const [nextU, nextV] = ring[(index + 1) % ring.length];
  return sum + u * nextV - nextU * v;
}, 0) / 2;

// The road's centerline v at u, and its unit tangent and near-side normal there.
function centerline(u, length) {
  const phase = (2 * Math.PI * u) / length;
  const slope = (ROAD.bend * 2 * Math.PI * Math.cos(phase)) / length, norm = Math.hypot(1, slope);
  return { v: ROAD.bend * Math.sin(phase), tangent: [1 / norm, slope / norm], normal: [-slope / norm, 1 / norm] };
}

// One friction point's hole on the floor: a jittered rim scaled to exactly the area its share earns, the crumbled band
// around it and its cracks, all as [u, v] rings in the road's local frame.
function holeShape(center, frame, scale, seed) {
  const random = seededRandom(seed), swing = () => random() * 2 - 1;
  const local = ([along, across]) => [center[0] + frame.tangent[0] * along + frame.normal[0] * across, center[1] + frame.tangent[1] * along + frame.normal[1] * across];
  const angles = Array.from({ length: HOLE.sides }, (_, index) => (2 * Math.PI * index) / HOLE.sides);
  const raw = angles.map((angle) => {
    const jitter = 1 + HOLE.jitter * swing();
    return [Math.cos(angle) * HOLE.along * jitter, Math.sin(angle) * HOLE.across * jitter];
  });
  const target = Math.PI * HOLE.along * HOLE.across * scale * scale;
  const fit = Math.sqrt(target / Math.abs(signedArea(raw)));
  const offsets = raw.map(([along, across]) => [along * fit, across * fit]);
  const rim = offsets.map(local);
  const crumble = offsets.map(([along, across]) => {
    const reach = HOLE.crumble + (HOLE.jitter / 2) * swing();
    return local([along * reach, across * reach]);
  });
  const cracks = Array.from({ length: HOLE.cracks }, (_, index) => {
    const vertex = (index % 2 ? HOLE.sides / 2 : 0) + Math.round(swing() * 2);
    const [along, across] = offsets[(vertex + HOLE.sides) % HOLE.sides];
    const turn = Math.atan2(across, along), reach = HOLE.crackReach * HOLE.along * fit;
    const bend = 0.6 * swing();
    return [[along, across], [along + Math.cos(turn + bend) * reach * 0.55, across + Math.sin(turn + bend) * reach * 0.3], [along + Math.cos(turn - bend / 2) * reach, across + Math.sin(turn - bend / 2) * reach * 0.45]].map(local);
  });
  const puddle = Array.from({ length: PUDDLE.samples }, (_, index) => {
    const angle = (2 * Math.PI * index) / PUDDLE.samples;
    return local([Math.cos(angle) * HOLE.along * fit * PUDDLE.along, (PUDDLE.shift + Math.sin(angle) * PUDDLE.across) * HOLE.across * fit]);
  });
  const glint = Array.from({ length: 7 }, (_, index) => {
    const angle = Math.PI * (0.2 + (index / 6) * 0.45);
    return local([Math.cos(angle) * HOLE.along * fit * PUDDLE.along * PUDDLE.glint, (PUDDLE.shift + Math.sin(angle) * PUDDLE.across * PUDDLE.glint) * HOLE.across * fit]);
  });
  return { rim, crumble, cracks, puddle, glint, area: target };
}

function patchShape(center, frame, area) {
  const half = Math.sqrt(area) / 2;
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([along, across]) => [
    center[0] + frame.tangent[0] * along * half + frame.normal[0] * across * half,
    center[1] + frame.tangent[1] * along * half + frame.normal[1] * across * half,
  ]);
}

function polygonOn(points) {
  return Array.from({ length: SIGN.postSides }, (_, index) => {
    const angle = (2 * Math.PI * (index + 0.5)) / SIGN.postSides;
    return [points[0] + SIGN.post * Math.cos(angle), points[1] + SIGN.post * Math.sin(angle)];
  });
}

export function layoutRoadPotholes({ stages, frictions }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const boards = stages.map((stage) => {
    const text = wrapLines(stage.name, { style: TYPE_SCALE.smallStrong, maxWidth: SIGN.text, wordCap: Infinity, measureText });
    return { text, width: evenCeil(text.width + 2 * SIGN.padX), height: evenCeil(text.height + 2 * SIGN.padY) };
  });
  const pills = frictions.map(({ kind, lossPercent }) => measurePill(
    kind === "fixed" ? localize("Fixed · was {0}%", [lossPercent]) : localize("{0}% drop off", [lossPercent]),
    { size: "sm", measureText },
  ));
  const longestLabel = Math.max(...frictions.map(({ label }) => wordFitWidth(label, TYPE_SCALE.small, { maxWidth: SEGMENT.min - SEGMENT.gap, wordCap: Infinity, measureText })));
  const segment = evenCeil(Math.max(SEGMENT.min, longestLabel + SEGMENT.gap, ...[...boards, ...pills].map(({ width }) => width + SEGMENT.gap)));
  const textWidth = segment - SEGMENT.gap;
  const length = segment * stages.length + 2 * ROAD.lead;
  const largest = Math.max(...frictions.map((friction) => friction.lossPercent));
  const names = stages.map((stage) => stage.name);
  const half = ROAD.width / 2, thickness = ROAD.thickness;
  const centerOf = (index) => ROAD.lead + segment * (index + 0.5);

  const points = Array.from({ length: Math.ceil(length / ROAD.step) + 1 }, (_, index) => {
    const u = Math.min(length, index * ROAD.step);
    return [u, centerline(u, length).v];
  });
  const band = offsetBand(points, half), lines = offsetBand(points, half - MARKING.inset);
  const outer = [...band.left, ...[...band.right].reverse()];

  const marks = frictions.map((friction, index) => {
    const stageIndex = names.indexOf(friction.stage), u = centerOf(stageIndex), frame = centerline(u, length);
    const offset = ROAD.width * HOLE.lane;
    const center = [u + frame.normal[0] * offset, frame.v + frame.normal[1] * offset];
    const hole = holeShape(center, frame, Math.sqrt(friction.lossPercent / largest), 7919 * (index + 1));
    const label = wrapLines(friction.label, { style: TYPE_SCALE.small, maxWidth: textWidth, measureText });
    return { friction, stageIndex, u, hole, patch: friction.kind === "fixed" ? patchShape(center, frame, hole.area) : null, pill: pills[index], label };
  });
  const open = marks.filter((mark) => !mark.patch);
  const note = wrapLines(localize("Hole and patch areas are proportional to each point's drop-off; a patch shows the drop-off before its fix. Stage spacing shows order only."), { style: TYPE_SCALE.small, maxWidth: Math.min(NOTE.width, length), measureText });

  const sceneAt = (origin) => {
    const project = ([u, v, z]) => [roundCoordinate(origin.x + u), roundCoordinate(origin.y + v * VIEW.squash - z)];
    const top = (ring, z = thickness) => ring.map(([u, v]) => project([u, v, z]));
    const road = extrusionFaces(project, [outer, ...open.map((mark) => mark.hole.rim)], 0, thickness);
    const floorZ = thickness - HOLE.depth;
    const holes = open.map((mark) => {
      const mouth = top(mark.hole.rim);
      return {
        floor: intersectParts(top(mark.hole.rim, floorZ), mouth),
        water: intersectParts(top(mark.hole.puddle, floorZ), mouth),
        glint: pathOf(top(mark.hole.glint, floorZ)),
        crumble: ringsPath([top(mark.hole.crumble), top(mark.hole.rim)]),
        cracks: mark.hole.cracks.map((crack) => pathOf(top(crack))),
      };
    });
    const patches = marks.filter((mark) => mark.patch).map((mark) => extrusionFaces(project, [mark.patch], thickness, PATCH.raise));
    const signs = stages.map((stage, index) => {
      const board = boards[index], u = centerOf(index), back = centerline(u, length).v - half - SIGN.verge;
      const posts = [-1, 1].map((side) => {
        const foot = polygonOn([u + side * board.width * SIGN.spread / 2, back]);
        return { faces: extrusionFaces(project, [foot], 0, SIGN.height), shadow: contactShadow(project, foot, 0, SIGN.contact) };
      });
      const footprint = [[u - board.width / 2, back - SIGN.depth / 2], [u + board.width / 2, back - SIGN.depth / 2], [u + board.width / 2, back + SIGN.depth / 2], [u - board.width / 2, back + SIGN.depth / 2]];
      const faces = extrusionFaces(project, [footprint], SIGN.height, board.height);
      const [textX, faceTop] = project([u, back + SIGN.depth / 2, SIGN.height + board.height]);
      return { posts, faces, text: board.text, textX, textY: faceTop + SIGN.padY };
    });
    const roadPoints = [road.top, ...road.sides.map((side) => side.points)].flat();
    const roadBottom = Math.max(...roadPoints.map(([, y]) => y));
    const labelTop = roundCoordinate(roadBottom + LABEL.gap);
    const labels = marks.map((mark) => {
      const [x] = project([mark.u, 0, 0]);
      return { pill: mark.pill, label: mark.label, tone: mark.patch ? STATUS_TONES.positive : STATUS_TONES.negative, x, pillX: roundCoordinate(x - mark.pill.width / 2), pillY: labelTop, textY: labelTop + mark.pill.height + LABEL.pillGap };
    });
    const labelsBottom = Math.max(...labels.map((label, index) => label.textY + marks[index].label.height));
    const [noteX] = project([ROAD.lead, 0, 0]);
    const noteBlock = { x: noteX, y: roundCoordinate(labelsBottom + NOTE.gap) };
    const signTop = Math.min(...signs.map((sign) => Math.min(...sign.faces.top.map(([, y]) => y))));
    const xs = [...roadPoints, ...signs.flatMap((sign) => sign.faces.top)].map(([x]) => x);
    return {
      road, holes, patches, signs, labels, note: noteBlock,
      centre: pathOf(points.map(([u, v]) => project([u, v, thickness]))),
      edges: [lines.left, lines.right].map((edge) => pathOf(edge.map(([u, v]) => project([u, v, thickness])))),
      bounds: { left: Math.min(...xs), right: Math.max(...xs, noteBlock.x + note.width), top: Math.min(signTop, ...roadPoints.map(([, y]) => y)), bottom: noteBlock.y + note.height },
    };
  };

  const draft = sceneAt({ x: 0, y: 0 });
  const scene = sceneAt({ x: padding - draft.bounds.left, y: padding - draft.bounds.top });
  return { ...scene, noteText: note, width: evenCeil(scene.bounds.right + padding), height: evenCeil(scene.bounds.bottom + padding) };
}

export function RoadPotholesBody({ layout, options }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const accent = options.accent ?? theme.colors.accent;
  const asphalt = dark ? mixHex(theme.colors.surface, theme.colors.strong, ASPHALT.dark) : mixHex(theme.colors.strong, theme.colors.surface, ASPHALT.light);
  const patch = dark ? mixHex(theme.colors.surface, theme.colors.strong, ASPHALT.patchDark) : mixHex(theme.colors.strong, theme.colors.surface, ASPHALT.patchLight);
  const fills = prismFaceFills(asphalt, theme);
  const deepest = dark ? theme.colors.surface : theme.colors.strong, lightest = dark ? theme.colors.strong : theme.colors.surface;
  const floor = mixHex(fills.right, deepest, ASPHALT.floor);
  const crumble = mixHex(fills.top, lightest, ASPHALT.crumble);
  const water = mixHex(paletteColor("cyan"), floor, ASPHALT.water);
  const lane = contrastRatio(fills.top, theme.colors.surface) >= ASPHALT.markingContrast ? theme.colors.surface : textOn(fills.top);
  const centreLine = mixHex(paletteColor("amber"), lane, 0.15);
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    {layout.signs.map((sign, index) => <g key={index}>
      {sign.posts.map((post, side) => <g key={side}>
        <SolidShadow points={post.shadow} kind="contact" />
        <StyleSolid faces={post.faces} color={asphalt} treatment={treatment} />
      </g>)}
      <StyleSolid faces={sign.faces} color={accent} treatment={treatment} labels={{ left: <TextLines textLines={sign.text} x={sign.textX} y={sign.textY} anchor="middle" /> }} />
    </g>)}
    <StyleSolid faces={layout.road} color={asphalt} treatment={treatment} />
    {layout.holes.map((hole, index) => <g key={index}>
      {hole.floor.map((rings, part) => <path key={part} d={ringsPath(rings)} fill={floor} fillRule="evenodd" />)}
      {hole.water.map((rings, part) => <path key={part} d={ringsPath(rings)} fill={water} fillRule="evenodd" />)}
      <path d={hole.glint} fill="none" stroke={lightest} strokeOpacity={0.6} strokeWidth={PUDDLE.glintWidth} strokeLinecap="round" />
    </g>)}
    <path d={layout.centre} fill="none" stroke={centreLine} strokeWidth={MARKING.laneWidth} strokeDasharray={`${MARKING.dash} ${MARKING.space}`} />
    {layout.edges.map((d, index) => <path key={index} d={d} fill="none" stroke={lane} strokeWidth={MARKING.edgeWidth} strokeLinejoin="round" />)}
    {layout.holes.map((hole, index) => <g key={index}>
      <path d={hole.crumble} fill={crumble} fillRule="evenodd" />
      {hole.cracks.map((d, crack) => <path key={crack} d={d} fill="none" stroke={floor} strokeWidth={HOLE.crackWidth} strokeLinecap="round" strokeLinejoin="round" />)}
    </g>)}
    {layout.patches.map((faces, index) => <StyleSolid key={index} faces={faces} color={patch} treatment={treatment} />)}
    {layout.labels.map((label, index) => <g key={index}>
      <Pill pill={label.pill} x={label.pillX} y={label.pillY} color={label.tone} />
      <TextLines textLines={label.label} x={label.x} y={label.textY} anchor="middle" textColor={theme.colors.body} />
    </g>)}
    <TextLines textLines={layout.noteText} x={layout.note.x} y={layout.note.y} textColor={theme.colors.muted} />
  </g>;
}
