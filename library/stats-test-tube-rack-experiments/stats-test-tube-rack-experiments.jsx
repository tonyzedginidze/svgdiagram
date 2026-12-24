import React from "react";
import {
  englishLabels,
  Connector, STATUS_TONES, SolidShadow, StyleShape, StyleSolid, TYPE_SCALE, TextLines, amountFormatter, contactShadow, cylinderFaces, evenCeil, extrusionFaces,
  isometricProjection, measureLines, mixHex, paletteColor, prismFaceFills, prismFaces, roundCoordinate, scopedId, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The view: how flat a horizontal circle looks (its depth over its width), seen a little from above.
const TILT = 0.26;
// One tube: outer radius, glass wall, outer length from the round bottom to the rim, the inner height of its top
// (target) mark above the inner bottom, the lip's overhang, and the narrowest pitch between tube centres.
const TUBE = Object.freeze({ radius: 15, wall: 2, length: 196, mark: 150, lip: 1.5, pitch: 54 });
// Graduation ticks: the quarters of the target volume, and each tick's half-sweep around the front (short and target).
const TICKS = Object.freeze({ shares: [0.25, 0.5, 0.75, 1], short: 0.45, target: 0.9 });
// The glass's sheen strip on the lit side, as fractions of the radius, and its opacity.
const SHEEN = Object.freeze({ outer: 0.74, inner: 0.48, opacity: 0.55, top: 10 });
// The rack: the board depth front to back, the base board's overhang past the frame, its least thickness and the key's
// padding on its front, the holed shelf's height above the base (clear of the top mark) and thickness, the end posts' width and rise past the shelf.
const RACK = Object.freeze({ depth: 46, overhang: 6, base: 22, keyPadX: 16, keyPadY: 5, shelf: 160, shelfThickness: 10, post: 14, postRise: 10, shadow: 3 });
// The rubber stopper on a concluded tube: the plug inside the neck, the part standing above the rim, and its top flare.
const STOPPER = Object.freeze({ plug: 10, height: 14, flare: 3 });
// Paper tags hanging under each tube: the widest text, the long-word cap, padding, the chamfered top corners, the hole,
// the string's length below the base, the gap between neighbouring tags and between staggered rows, and the widest
// single row of tags before they stagger.
const TAG = Object.freeze({ maxWidth: 92, wordCap: 220, padX: 9, top: 18, bottom: 9, line: 3, chamfer: 9, hole: 3, holeY: 9, string: 14, gap: 12, rowGap: 10, maxRow: 800 });
// Material mixes: wood toward the card surface, tag paper toward the card surface, rubber toward the strong ink.
const MATERIAL = Object.freeze({ wood: 0.42, paper: 0.86, rubber: 0.45, liquid: 0.12 });

const KEY_SEPARATOR = "  ·  ";
const SQRT_HALF = Math.SQRT1_2;
const VIEW = Object.freeze({ unitX: SQRT_HALF, unitY: SQRT_HALF * TILT, unitZ: 1 });
const INNER = TUBE.radius - TUBE.wall;
const RING = 24;
// Points around each shelf hole; the tube covers all but a sliver of its rim.
const HOLE_POINTS = 16;

// Floor coordinates along the rack (a, to the right) and toward the viewer (b) as the projection's [u, v].
const floor = ([a, b]) => [(a + b) * SQRT_HALF, (b - a) * SQRT_HALF];
const rectangle = (a0, a1, b0, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(floor);
const circle = (a, b, radius, count = RING) => Array.from({ length: count }, (_, index) => {
  const angle = (index * 2 * Math.PI) / count;
  return floor([a + radius * Math.cos(angle), b + radius * Math.sin(angle)]);
});

// The inner volume of a round-bottomed tube from its inner bottom up to a level: a spherical cap, then a cylinder.
function innerVolume(level) {
  if (level <= INNER) return (Math.PI * level * level * (3 * INNER - level)) / 3;
  return (2 * Math.PI * INNER ** 3) / 3 + Math.PI * INNER * INNER * (level - INNER);
}
const MARK_VOLUME = innerVolume(TUBE.mark);

// The level above the inner bottom at which the liquid holds share of the volume up to the target mark.
function levelFor(share) {
  const target = share * MARK_VOLUME;
  let low = 0, high = TUBE.mark;
  for (let round = 0; round < 48; round += 1) {
    const middle = (low + high) / 2;
    if (innerVolume(middle) < target) low = middle; else high = middle;
  }
  return (low + high) / 2;
}

// A round-bottomed solid's radius at height z above its own bottom.
const roundBottom = (radius) => (z) => (z >= radius ? radius : Math.sqrt(Math.max(0, radius * radius - (radius - z) ** 2)));

function hull(points) {
  const sorted = [...new Map(points.map((point) => [point.join(","), point])).values()].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const chain = (list) => list.reduce((kept, point) => {
    while (kept.length >= 2 && cross(kept.at(-2), kept.at(-1), point) <= 0) kept.pop();
    kept.push(point);
    return kept;
  }, []);
  const lower = chain(sorted), upper = chain([...sorted].reverse());
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

// The silhouette of a convex solid of revolution between heights z0 and z1 above its bottom (standing at page z base):
// the outline of its circles, seen from above at TILT.
function revolvedHull([cx, floorY], base, radiusAt, radius, z0, z1) {
  const levels = [z0, z1];
  for (let z = 0; z < radius; z += 2.5) if (z > z0 && z < z1) levels.push(z);
  if (radius > z0 && radius < z1) levels.push(radius);
  return hull(levels.flatMap((z) => {
    const r = radiusAt(z);
    return Array.from({ length: RING }, (_, index) => {
      const angle = (index * 2 * Math.PI) / RING;
      return [roundCoordinate(cx + r * Math.cos(angle)), roundCoordinate(floorY - base - z + TILT * r * Math.sin(angle))];
    });
  }));
}

function ellipse([cx, floorY], radius, z, from = 0, sweep = 2 * Math.PI, count = RING) {
  const closed = sweep >= 2 * Math.PI;
  return Array.from({ length: closed ? count : count + 1 }, (_, index) => {
    const angle = from + (sweep * index) / count;
    return [roundCoordinate(cx + radius * Math.cos(angle)), roundCoordinate(floorY - z + TILT * radius * Math.sin(angle))];
  });
}

// One tube's drawing in two passes split at the shelf top: the part below is painted before the shelf, the part above after.
function tubeGeometry(center, a, project, bottom, split, { share, concluded }) {
  const outer = roundBottom(TUBE.radius), inner = roundBottom(INNER);
  const level = share > 0 ? levelFor(share) : 0;
  const innerBase = bottom + TUBE.wall;
  const rim = bottom + TUBE.length;
  const pass = (z0, z1) => {
    const liquidTop = Math.min(z1, innerBase + level);
    const from = Math.max(z0, innerBase);
    return {
      glass: revolvedHull(center, bottom, outer, TUBE.radius, z0 - bottom, z1 - bottom),
      liquid: level > 0 && liquidTop > from ? revolvedHull(center, innerBase, inner, INNER, from - innerBase, liquidTop - innerBase) : null,
      meniscus: level > 0 && innerBase + level > z0 && innerBase + level <= z1 ? ellipse(center, inner(level), innerBase + level) : null,
      ticks: TICKS.shares.map((tick) => innerBase + levelFor(tick)).map((z, index) => ({ z, target: index === TICKS.shares.length - 1 }))
        .filter(({ z }) => z > z0 && z <= z1)
        .map(({ z, target }) => {
          const sweep = target ? TICKS.target : TICKS.short;
          return { target, points: ellipse(center, TUBE.radius, z, Math.PI / 2 - sweep, 2 * sweep, 12) };
        }),
      sheen: sheenStrip(center, Math.max(z0, bottom + TUBE.radius), Math.min(z1, rim - SHEEN.top)),
    };
  };
  return {
    center,
    shadow: contactShadow(project, circle(a, 0, TUBE.radius * 0.8), bottom, 3),
    lower: pass(bottom, split),
    upper: pass(split, rim),
    mouth: { lip: ellipse(center, TUBE.radius + TUBE.lip, rim), opening: ellipse(center, INNER, rim) },
    stopper: concluded ? { x: center[0] } : null,
  };
}

// One stopper at the first tube's position, drawn once and placed on every concluded tube.
function stopperGeometry(project, rim) {
  return {
    plug: cylinderFaces(project, [0, 0, rim - STOPPER.plug], INNER - 0.5, STOPPER.plug),
    cap: cylinderFaces(project, [0, 0, rim], INNER + 1, STOPPER.height, TUBE.radius + STOPPER.flare),
  };
}

function sheenStrip([cx, floorY], z0, z1) {
  if (z1 - z0 < 4) return null;
  const front = (share) => TILT * TUBE.radius * Math.sqrt(1 - share * share);
  return [
    [cx - TUBE.radius * SHEEN.outer, floorY - z1 + front(SHEEN.outer)], [cx - TUBE.radius * SHEEN.inner, floorY - z1 + front(SHEEN.inner)],
    [cx - TUBE.radius * SHEEN.inner, floorY - z0 + front(SHEEN.inner)], [cx - TUBE.radius * SHEEN.outer, floorY - z0 + front(SHEEN.outer)],
  ].map(([x, y]) => [roundCoordinate(x), roundCoordinate(y)]);
}

function tagPoints(x, y, width, height) {
  return [[x, y + TAG.chamfer], [x + TAG.chamfer, y], [x + width - TAG.chamfer, y], [x + width, y + TAG.chamfer], [x + width, y + height], [x, y + height]];
}

export function layoutTubeRack({ prefix, suffix, valueLabel, targetLabel, concludedLabel, tubes }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const format = amountFormatter(tubes.flatMap((tube) => [tube.value, tube.target]), { prefix, suffix }, localize.language);
  const wrap = (text, textStyle) => wrapLines(text, { style: textStyle, maxWidth: TAG.maxWidth, wordCap: TAG.wordCap, measureText });
  const texts = tubes.map((tube) => ({
    name: wrap(tube.label, style.title),
    status: wrap(tube.status, TYPE_SCALE.small),
    amounts: wrap(`${format(tube.value)} / ${format(tube.target)}`, TYPE_SCALE.small),
  }));
  const tagWidth = evenCeil(Math.max(...texts.flatMap((text) => [text.name.width, text.status.width, text.amounts.width])) + TAG.padX * 2);
  const tagHeight = evenCeil(TAG.top + TAG.bottom + TAG.line * 2 + Math.max(...texts.map((text) => text.name.height + text.status.height + text.amounts.height)));
  const staggered = tubes.length * (tagWidth + TAG.gap) > TAG.maxRow;
  const pitch = Math.max(TUBE.pitch, evenCeil(staggered ? (tagWidth + TAG.gap) / 2 : tagWidth + TAG.gap));

  const frameLeft = -pitch / 2, frameRight = tubes.length * pitch - pitch / 2;
  const baseLeft = frameLeft - RACK.post - RACK.overhang, baseRight = frameRight + RACK.post + RACK.overhang;
  const baseFront = RACK.depth / 2 + RACK.overhang;
  const keyWidth = baseRight - baseLeft - RACK.keyPadX * 2;
  const segments = [localize("Liquid: {0}", [valueLabel]), localize("Top mark: {0}", [targetLabel]), ...(concludedLabel ? [localize("Stopper: {0}", [concludedLabel])] : [])];
  const keyLines = segments.reduce((lines, segment) => {
    const joined = lines.length ? `${lines.at(-1)}${KEY_SEPARATOR}${segment}` : segment;
    if (lines.length && measureLines([joined], { style: TYPE_SCALE.small, measureText }).width <= keyWidth) lines[lines.length - 1] = joined;
    else lines.push(...wrapLines(segment, { style: TYPE_SCALE.small, maxWidth: keyWidth, measureText }).lines);
    return lines;
  }, []);
  const key = measureLines(keyLines, { style: TYPE_SCALE.small, measureText });
  const baseHeight = Math.max(RACK.base, evenCeil(key.height + RACK.keyPadY * 2));
  const shelfZ = baseHeight + RACK.shelf, shelfTop = shelfZ + RACK.shelfThickness;

  const center = (index) => [index * pitch, 0];
  const project = isometricProjection({ x: 0, y: 0, ...VIEW });
  const stopper = stopperGeometry(project, baseHeight + TUBE.length);
  const shelfRings = [rectangle(frameLeft, frameRight, -RACK.depth / 2, RACK.depth / 2), ...tubes.map((_, index) => circle(index * pitch, 0, TUBE.radius + 1.5, HOLE_POINTS))];
  const rack = {
    shadow: contactShadow(project, rectangle(baseLeft, baseRight, -baseFront, baseFront), 0, RACK.shadow),
    base: prismFaces(project, rectangle(baseLeft, baseRight, -baseFront, baseFront), 0, baseHeight),
    posts: [[frameLeft - RACK.post, frameLeft], [frameRight, frameRight + RACK.post]]
      .map(([a0, a1]) => prismFaces(project, rectangle(a0, a1, -RACK.depth / 2, RACK.depth / 2), baseHeight, RACK.shelf + RACK.shelfThickness + RACK.postRise)),
    shelf: extrusionFaces(project, shelfRings, shelfZ, RACK.shelfThickness),
    key: { lines: key, x: 0, y: 0 },
  };
  const frontY = roundCoordinate(baseFront * TILT);
  rack.key = { lines: key, x: roundCoordinate((baseLeft + baseRight) / 2), y: roundCoordinate(frontY - (baseHeight + key.height) / 2) };

  const items = tubes.map((tube, index) => {
    const [cx] = center(index);
    const row = staggered ? index % 2 : 0;
    const tagY = frontY + TAG.string + row * (tagHeight + TAG.rowGap);
    const text = texts[index];
    const statusY = tagY + TAG.top + text.name.height + TAG.line;
    return {
      index, tone: tube.tone,
      geometry: tubeGeometry([cx, 0], cx, project, baseHeight, shelfTop, { share: tube.value / tube.target, concluded: tube.concluded }),
      tag: {
        points: tagPoints(roundCoordinate(cx - tagWidth / 2), tagY, tagWidth, tagHeight),
        hole: Array.from({ length: 12 }, (_, step) => [roundCoordinate(cx + TAG.hole * Math.cos((step * Math.PI) / 6)), roundCoordinate(tagY + TAG.holeY + TAG.hole * Math.sin((step * Math.PI) / 6))]),
        string: { x: cx, y1: frontY, y2: tagY + TAG.holeY - TAG.hole },
        x: cx, nameY: tagY + TAG.top, statusY, amountsY: statusY + text.status.height + TAG.line, text,
      },
    };
  });

  const points = [
    ...rack.shadow, ...rack.base.top, ...rack.base.sides.flatMap((side) => side.points), ...rack.posts.flatMap((post) => post.top),
    ...items.flatMap((item) => [...item.tag.points, ...item.geometry.upper.glass, ...item.geometry.mouth.lip, ...(item.geometry.stopper ? stopper.cap.top.map(([x, y]) => [x + item.geometry.stopper.x, y]) : [])]),
  ];
  const minX = Math.min(...points.map(([x]) => x)), maxX = Math.max(...points.map(([x]) => x));
  const minY = Math.min(...points.map(([, y]) => y)), maxY = Math.max(...points.map(([, y]) => y));
  return {
    width: evenCeil(maxX - minX + padding * 2),
    height: evenCeil(maxY - minY + padding * 2),
    shift: [roundCoordinate(padding - minX), roundCoordinate(padding - minY)],
    rack, items, stopper,
  };
}

const pathOf = (points) => `M${points.map(([x, y]) => `${x} ${y}`).join("L")}Z`;
const lineOf = (points) => `M${points.map(([x, y]) => `${x} ${y}`).join("L")}`;

function liquidColor(tone, accent, theme) {
  return mixHex(tone ? STATUS_TONES[tone] : accent, theme.colors.surface, MATERIAL.liquid);
}

// Liquid as a round body under the shared light: lit on its left flank, its base color, shaded toward the right.
function LiquidShade({ id, color }) {
  const fills = prismFaceFills(color, useTheme());
  return <linearGradient id={id} x1={0} y1={0} x2={1} y2={0}>
    <stop offset={0} stopColor={fills.top} />
    <stop offset={0.4} stopColor={fills.left} />
    <stop offset={1} stopColor={fills.right} />
  </linearGradient>;
}

function TubePass({ part, liquidId, liquid, glassId, outlineColor }) {
  const theme = useTheme(), { colors } = theme, fills = prismFaceFills(liquid, theme);
  return <g>
    <path d={pathOf(part.glass)} fill={`url(#${glassId})`} />
    {part.liquid ? <path d={pathOf(part.liquid)} fill={`url(#${liquidId})`} /> : null}
    {part.meniscus ? <path d={pathOf(part.meniscus)} fill={fills.top} stroke={fills.right} strokeWidth={0.75} /> : null}
    {part.ticks.map((tick, index) => <path key={index} d={lineOf(tick.points)} fill="none" stroke={tick.target ? colors.strong : colors.muted} strokeWidth={tick.target ? 1.5 : 1} strokeLinecap="round" />)}
    {theme.mode !== "dark" && part.sheen ? <path d={pathOf(part.sheen)} fill={colors.surface} opacity={SHEEN.opacity} /> : null}
    <path d={pathOf(part.glass)} fill="none" stroke={outlineColor} strokeWidth={1.25} strokeLinejoin="round" />
  </g>;
}

function TagText({ tag }) {
  const { colors } = useTheme();
  return <g>
    <TextLines textLines={tag.text.name} x={tag.x} y={tag.nameY} anchor="middle" textColor={colors.strong} />
    <TextLines textLines={tag.text.status} x={tag.x} y={tag.statusY} anchor="middle" textColor={colors.body} />
    <TextLines textLines={tag.text.amounts} x={tag.x} y={tag.amountsY} anchor="middle" textColor={colors.muted} />
  </g>;
}

function KeyText({ keyText }) {
  const { colors } = useTheme();
  return <TextLines textLines={keyText.lines} x={keyText.x} y={keyText.y} anchor="middle" textColor={colors.strong} />;
}

export function TubeRackBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const wood = mixHex(paletteColor("amber"), colors.surface, MATERIAL.wood);
  const paper = mixHex(paletteColor("amber"), colors.surface, MATERIAL.paper);
  const rubber = mixHex(paletteColor("slate"), colors.strong, MATERIAL.rubber);
  const outline = mixHex(colors.line, colors.muted, 0.3);
  const plugId = scopedId("tube-rack-plug", [rubber, layout.stopper.plug.top]), capId = scopedId("tube-rack-cap", [rubber, layout.stopper.cap.top]);
  const glassId = scopedId("tube-rack-glass", [colors.line, colors.soft]);
  const liquids = layout.items.map((item) => liquidColor(item.tone, accent, theme));
  const liquidIds = liquids.map((color) => scopedId("tube-rack-liquid", [color]));
  const { rack } = layout;
  return <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
    <defs>
      <linearGradient id={glassId} x1={0} y1={0} x2={1} y2={0}>
        <stop offset={0} stopColor={colors.line} stopOpacity={0.55} />
        <stop offset={0.22} stopColor={colors.soft} stopOpacity={0.35} />
        <stop offset={0.55} stopColor={colors.soft} stopOpacity={0.2} />
        <stop offset={0.85} stopColor={colors.line} stopOpacity={0.3} />
        <stop offset={1} stopColor={colors.line} stopOpacity={0.6} />
      </linearGradient>
      <g id={plugId}><StyleSolid faces={layout.stopper.plug} color={rubber} treatment={paint} /></g>
      <g id={capId}><StyleSolid faces={layout.stopper.cap} color={rubber} treatment={paint} /></g>
      {[...new Set(liquids)].map((color) => <LiquidShade key={color} id={scopedId("tube-rack-liquid", [color])} color={color} />)}
    </defs>
    {layout.items.map((item) => <Connector key={item.index} x1={item.tag.string.x} y1={item.tag.string.y1} x2={item.tag.string.x} y2={item.tag.string.y2} lineWidth={1} />)}
    {layout.items.map((item) => (
      <StyleShape key={item.index} points={item.tag.points} holes={[item.tag.hole]} color={paper} treatment={paint} radius={3}>
        <TagText tag={item.tag} />
      </StyleShape>
    ))}
    <SolidShadow points={rack.shadow} kind="contact" />
    <StyleSolid faces={rack.base} color={wood} treatment={paint} labels={{ left: <KeyText keyText={rack.key} /> }} />
    {rack.posts.map((post, index) => <StyleSolid key={index} faces={post} color={wood} treatment={paint} />)}
    {layout.items.map((item) => <g key={item.index}>
      <SolidShadow points={item.geometry.shadow} kind="contact" />
      <TubePass part={item.geometry.lower} liquidId={liquidIds[item.index]} liquid={liquids[item.index]} glassId={glassId} outlineColor={outline} />
    </g>)}
    <StyleSolid faces={rack.shelf} color={wood} treatment={paint} />
    {layout.items.map((item) => {
      const g = item.geometry;
      return <g key={item.index}>
        <TubePass part={g.upper} liquidId={liquidIds[item.index]} liquid={liquids[item.index]} glassId={glassId} outlineColor={outline} />
        {g.stopper ? <use href={`#${plugId}`} x={g.stopper.x} /> : null}
        <path d={pathOf(g.mouth.lip)} fill={colors.soft} fillOpacity={0.6} stroke={outline} strokeWidth={1.25} />
        <path d={pathOf(g.mouth.opening)} fill="none" stroke={outline} strokeWidth={1} />
        {g.stopper ? <use href={`#${capId}`} x={g.stopper.x} /> : null}
      </g>;
    })}
  </g>;
}
