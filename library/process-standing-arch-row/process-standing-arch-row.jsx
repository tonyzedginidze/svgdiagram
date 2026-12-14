import React from "react";
import {
  SOLID_FACE_RADIUS, SolidShadow, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextLines, TitleBlock, boxFaces, centeredBaseline, contactShadow, evenCeil,
  measureLines, mixHex, roundCoordinate, scopedId, seriesColors, styleGeometry, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// World coordinates are [across, forward, height]: across runs right on the page, forward toward the viewer, height up.
// Front faces stand parallel to the page; one unit of depth recedes `recede` page px up and to the right at `angle`
// degrees, so every arch shows its front face, the top and right of its outer barrel, and the inside of its left leg.
const VIEW = Object.freeze({ recede: 0.6, angle: 38 });
const KX = VIEW.recede * Math.cos((VIEW.angle * Math.PI) / 180);
const KY = VIEW.recede * Math.sin((VIEW.angle * Math.PI) / 180);
// Every arch is the same solid: a half annulus of outer radius on two straight legs of height leg, extruded depth back from
// its front face. Its band is as thick as the crown number needs, at least minThickness, leaving at least minOpening of
// inner radius. Neighbouring arches stand gap apart, so each one's barrel shows in a strip before the next arch's front leg.
const ARCH = Object.freeze({ outer: 72, leg: 62, depth: 64, minThickness: 30, minOpening: 26, gap: 18 });
// Curved rims are sampled every step degrees, plus the exact silhouette angle where the barrel turns away from the viewer.
const SAMPLE = Object.freeze({ step: 5 });
// The step number on each crown, pad px clear of the band's rims on every side.
const NUMBER = Object.freeze({ style: TYPE_SCALE.display, pad: 4 });
// The shared floor slab: how far it reaches in front of, behind and beside the arches, and its thickness, in world units.
const FLOOR = Object.freeze({ front: 18, back: 14, side: 16, thickness: 10 });
// How far each foot's contact shadow spreads past its footprint, in world units.
const CONTACT = Object.freeze({ spread: 4 });
// Step text: the least gap between neighbouring columns, and the space between the slab's front edge and the text.
const TEXT = Object.freeze({ gap: 18, top: 18 });
const PAD = 24;
// The shared light, from above and in front (the kit's +v side): the front face keeps its base color, a wall turned to the
// light mixes up to lit toward the light role, a wall turned away up to shaded toward the shade role.
const LIGHT = unit3([0, Math.SQRT1_2, 1]);
const SIDE_LIGHT = LIGHT[1];
const SHADE = Object.freeze({ lit: 0.35, shaded: 0.45 });
const VIEWER = unit3([KX, 1, KY]);
// Wall shading runs across the generators (the lines receding straight back), perpendicular to them on the page.
const ACROSS = [KY / VIEW.recede, KX / VIEW.recede];

function unit3(vector) {
  const length = Math.hypot(...vector);
  return vector.map((part) => part / length);
}

const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const page = ([across, forward, height]) => [roundCoordinate(across - forward * KX), roundCoordinate(forward * KY - height)];
const toPoints = (points) => points.map((point) => point.join(",")).join(" ");

function withoutRepeats(points) {
  return points.filter((point, index) => {
    const previous = points[(index + points.length - 1) % points.length];
    return point[0] !== previous[0] || point[1] !== previous[1];
  });
}

function boundsOf(points) {
  const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

// The outer barrel faces the viewer up to this angle round the arc (0 at the right, 90 at the crown); the inner wall faces
// it from here on, so both walls meet the silhouette at one exact sample.
const SILHOUETTE = Math.atan2(VIEWER[2], VIEWER[0]) * 180 / Math.PI + 90;

const ARC_ANGLES = [...new Set([...Array.from({ length: 180 / SAMPLE.step + 1 }, (_, index) => index * SAMPLE.step), SILHOUETTE])].sort((a, b) => a - b);

// One rim of an arch's profile at radius, from the right foot up the right leg, over the arc and down the left leg, each
// sample with its outward normal [across, height] and its arc angle (null on the feet).
function profile(radius) {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  return [
    { at: [radius, 0], normal: [1, 0], angle: null, side: "right" },
    ...ARC_ANGLES.map((angle) => ({ at: [radius * Math.cos(radians(angle)), ARCH.leg + radius * Math.sin(radians(angle))], normal: [Math.cos(radians(angle)), Math.sin(radians(angle))], angle })),
    { at: [-radius, 0], normal: [-1, 0], angle: null, side: "left" },
  ];
}

// A wall seen between its front and back rims, and its shading: one gradient across the generators, a stop per sample.
function wall(center, samples, outward) {
  const front = samples.map(({ at: [x, height] }) => page([center + x, 0, height]));
  const back = samples.map(({ at: [x, height] }) => page([center + x, -ARCH.depth, height]));
  const along = front.map(([x, y]) => x * ACROSS[0] + y * ACROSS[1]);
  const low = Math.min(...along), high = Math.max(...along);
  const normals = samples.map(({ normal: [x, height] }) => [x * outward, 0, height * outward]);
  return {
    points: withoutRepeats([...front, ...back.reverse()]),
    rim: front,
    shading: {
      from: ACROSS.map((part) => roundCoordinate(part * low)),
      to: ACROSS.map((part) => roundCoordinate(part * high)),
      stops: along.map((value, index) => ({ offset: roundCoordinate((value - low) / (high - low)), normal: normals[index] })).sort((a, b) => a.offset - b.offset),
      middle: normals[Math.floor(normals.length / 2)],
    },
  };
}

// One arch standing at center: the inner wall seen up its left leg, the outer barrel over its right leg and crown, the
// front face, the number's spot on the crown, and both feet's footprints on the floor.
function arch(center, inner, numberCenter) {
  const outer = profile(ARCH.outer), innerRim = profile(inner);
  const barrel = wall(center, outer.filter((sample) => sample.side === "right" || (sample.angle !== null && sample.angle <= SILHOUETTE)), 1);
  const intrados = wall(center, innerRim.filter((sample) => sample.side === "left" || (sample.angle !== null && sample.angle >= SILHOUETTE)), -1);
  const face = withoutRepeats([...outer, ...[...innerRim].reverse()].map(({ at: [x, height] }) => page([center + x, 0, height])));
  const foot = (from, to) => [[from, -ARCH.depth], [to, -ARCH.depth], [to, 0], [from, 0]];
  return {
    barrel, intrados, face,
    number: { x: roundCoordinate(center), y: roundCoordinate(-numberCenter) },
    feet: [foot(center - ARCH.outer, center - inner), foot(center + inner, center + ARCH.outer)],
  };
}

// The thinnest band (and so the widest opening) whose crown holds the number box, pad clear of both rims: the box's top
// corners inside the outer rim, its bottom edge above the inner rim. Returns the inner radius and the box's center height.
function crownBand(numberBox) {
  const halfWidth = numberBox.width / 2 + NUMBER.pad, halfHeight = numberBox.height / 2 + NUMBER.pad;
  for (let thickness = ARCH.minThickness; ARCH.outer - thickness >= ARCH.minOpening; thickness += 1) {
    const inner = ARCH.outer - thickness, middle = ARCH.outer - thickness / 2;
    if (Math.hypot(halfWidth, middle + halfHeight) <= ARCH.outer && middle - halfHeight >= inner) return { inner, numberCenter: ARCH.leg + middle };
  }
  throw new Error("The step numbers do not fit an arch's crown");
}

export function layoutStandingArchRow({ steps }, measureText) {
  const numbers = steps.map((_, index) => measureLines([String(index + 1).padStart(2, "0")], { style: NUMBER.style, measureText }));
  const capHeight = 2 * centeredBaseline(0, NUMBER.style) - NUMBER.style.lineSpacing;
  const { inner, numberCenter } = crownBand({ width: Math.max(...numbers.map((number) => number.width)), height: capHeight });

  const columnWidth = 2 * ARCH.outer + ARCH.gap - TEXT.gap;
  const blocks = steps.map((step) => wrapTitleBlock({ title: step.title, description: step.description }, { maxWidth: columnWidth, wordCap: Infinity, measureText }));
  const pitch = Math.max(2 * ARCH.outer + ARCH.gap, Math.ceil(Math.max(...blocks.map((block) => block.width)) + TEXT.gap));
  const centers = steps.map((_, index) => index * pitch);
  const arches = centers.map((center) => arch(center, inner, numberCenter));

  const project = ([across, forward, height]) => page([across, forward, height]);
  const left = centers[0] - ARCH.outer - FLOOR.side, right = centers.at(-1) + ARCH.outer + FLOOR.side;
  const back = -ARCH.depth - FLOOR.back;
  const floor = boxFaces(project, [left, back, -FLOOR.thickness], [right - left, FLOOR.front - back, FLOOR.thickness]);
  const shadows = arches.flatMap((item) => item.feet.map((footprint) => contactShadow(project, footprint, 0, CONTACT.spread)));

  const textTop = roundCoordinate(page([0, FLOOR.front, -FLOOR.thickness])[1] + TEXT.top);
  const texts = blocks.map((block, index) => ({ block, x: centers[index], top: textTop, box: { left: centers[index] - block.width / 2, right: centers[index] + block.width / 2, top: textTop, bottom: textTop + block.height } }));

  const ink = [
    ...floor.top, ...floor.left, ...floor.right, ...shadows.flat(),
    ...arches.flatMap((item) => [...item.barrel.points, ...item.intrados.points, ...item.face]),
    ...texts.flatMap(({ box }) => [[box.left, box.top], [box.right, box.bottom]]),
  ];
  const bounds = boundsOf(ink);
  return {
    width: evenCeil(bounds.right - bounds.left + PAD * 2),
    height: evenCeil(bounds.bottom - bounds.top + PAD * 2),
    origin: [roundCoordinate(PAD - bounds.left), roundCoordinate(PAD - bounds.top)],
    floor, shadows,
    arches: arches.map((item, index) => ({ ...item, number: { ...item.number, lines: numbers[index] } })),
    texts,
  };
}

// A wall's color where its outward normal points under the shared light.
function shadeColor(base, normal, theme) {
  const [light, shade] = theme.mode === "dark" ? [theme.colors.strong, theme.colors.surface] : [theme.colors.surface, theme.colors.strong];
  const lightness = dot3(normal, LIGHT);
  return lightness >= SIDE_LIGHT
    ? mixHex(base, light, SHADE.lit * Math.min(1, (lightness - SIDE_LIGHT) / (LIGHT[2] - SIDE_LIGHT)))
    : mixHex(base, shade, SHADE.shaded * Math.min(1, (SIDE_LIGHT - lightness) / (SIDE_LIGHT + LIGHT[2])));
}

// A curved wall shaded continuously across its generators: one gradient, a stop for every sampled normal.
function WallShade({ shading, base, points }) {
  const theme = useTheme();
  const box = boundsOf(points);
  const stops = shading.stops.map((stop) => ({ offset: stop.offset, color: shadeColor(base, stop.normal, theme) }));
  const id = scopedId("arch-wall", [base, ...shading.from, ...shading.to, ...stops.map((stop) => `${stop.offset}${stop.color}`)]);
  return <g>
    <defs>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={shading.from[0]} y1={shading.from[1]} x2={shading.to[0]} y2={shading.to[1]}>
        {stops.map((stop, index) => <stop key={index} offset={stop.offset} stopColor={stop.color} />)}
      </linearGradient>
    </defs>
    <rect x={box.left} y={box.top} width={box.right - box.left} height={box.bottom - box.top} fill={`url(#${id})`} />
  </g>;
}

// The crown number reads its ink inside its face's own contrast context.
function CrownNumber({ number }) {
  const { colors } = useTheme();
  return <TextLines textLines={number.lines} x={number.x} y={roundCoordinate(number.y - NUMBER.style.lineSpacing / 2)} anchor="middle" textColor={colors.strong} />;
}

// One arch, back to front: the inner wall seen up its left leg, the outer barrel, then the front face over both, with the
// lit rim where the front face meets the barrel.
function Arch({ arch: item, base, paint }) {
  const theme = useTheme(), lit = theme.mode !== "dark";
  return <g>
    {[item.intrados, item.barrel].map((part, index) => (
      <StyleShape key={index} points={part.points} color={shadeColor(base, part.shading.middle, theme)} treatment={paint} radius={SOLID_FACE_RADIUS}>
        {lit && <WallShade shading={part.shading} base={base} points={part.points} />}
      </StyleShape>
    ))}
    <StyleShape points={item.face} color={base} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright">
      <CrownNumber number={item.number} />
    </StyleShape>
    {lit && <polyline points={toPoints(item.barrel.rim)} fill="none" stroke={theme.colors.surface} strokeOpacity={0.75} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" />}
  </g>;
}

export function StandingArchRowBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  // Each arch keeps its own palette color, so where its barrel tucks behind the next arch the owner stays traceable.
  const bases = seriesColors(layout.arches.length, { palette: options.palette || colors.palette, theme });
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
      <StyleSolid faces={layout.floor} color={colors.edge} treatment={paint} />
      {layout.shadows.map((points, index) => <SolidShadow key={index} points={points} kind="contact" />)}
      {layout.arches.map((item, index) => <Arch key={index} arch={item} base={bases[index]} paint={paint} />)}
      {layout.texts.map((text, index) => <TitleBlock key={index} titleBlock={text.block} x={text.x} y={text.top} anchor="middle" />)}
    </g>
  </g>;
}
