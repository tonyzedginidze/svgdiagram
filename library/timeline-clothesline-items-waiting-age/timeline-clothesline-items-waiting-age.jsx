import React from "react";
import {
  englishLabels,
  Connector, PILL_SIZES, Pill, SolidShadow, StyleCard, StyleShape, StyleSolid, TYPE_SCALE, TextLines, amountFormatter, cardShadowReach, contactShadow, evenCeil, extrusionFaces, measurePill,
  mixHex, paletteColor, roundCoordinate, roundedPolygonPath, spreadLabels, styleGeometry, textOn, useTheme, valueScale, wrapLines,
} from "svgdiagram-ai/kit";

// How many ticks the day axis aims for.
export const DAY_TICKS = 6;
// The view looks down at the lawn from a little to the left: depth v squashes to squash px and recedes shear px right.
const VIEW = Object.freeze({ squash: 0.34, shear: 0.22 });
// The lawn strip is depth deep and thickness thick, running overhang past each post; the line hangs halfway back.
const GROUND = Object.freeze({ depth: 62, thickness: 22, overhang: 26 });
const PLANE_V = GROUND.depth / 2;
// Square wooden posts size wide stand gap outside the day range; the line is tied above px under each post's top.
const POST = Object.freeze({ size: 16, gap: 58, above: 12, contact: 3 });
// The line sags base px plus perEntry px for every entry it carries, sampled at samples points, width px thick.
const LINE = Object.freeze({ base: 12, perEntry: 7, samples: 28, width: 2 });
// The day range is at least minimum px long, its tick labels tickGap px apart at least.
const SPAN = Object.freeze({ minimum: 720, tickGap: 14 });
// Fabric folds over the line drop px, fresh garments are mixed fresh toward the surface and bleached ones bleached;
// folds and bands darken the fabric by fold and band. Corners round by radius.
const CLOTH = Object.freeze({ drop: 1, fresh: 0.18, bleached: 0.8, fold: 0.1, band: 0.2, radius: 2 });
// A wooden peg is width by height, rising above px over the line, with a metal spring spring px tall at springAt.
const PEG = Object.freeze({ width: 9, height: 28, above: 10, spring: 4, springAt: 11, springOverhang: 1 });
// Each tag hangs at least thread px under its garment's lowest point and clear px above the lawn, tags gap px apart;
// its text wraps at text px (never narrower than minText), padX px from its sides, gap px between label and owner.
const TAG = Object.freeze({ thread: 22, clear: 18, gap: 8, text: 84, minText: 56, padX: 8, padTop: 6, padBottom: 8, textGap: 2, eyelet: "sm" });
// The headings sit gap px under the lawn's front edge, at least spread px apart.
const KEY = Object.freeze({ gap: 10, spread: 16 });
// Wood and lawn are natural colors: a fixed hue mixed toward the theme's roles.
const MATERIAL = Object.freeze({ wood: "amber", woodMix: 0.5, pegMix: 0.35, lawn: "emerald", lawnMix: 0.5, dry: "amber", dryMix: 0.62, tickMix: 0.3 });

const f = (fraction, size) => roundCoordinate(fraction * size);
// Garment silhouettes in local [x, y], top edge on the line; shape varies with order only. pegs are x fractions,
// tagAt the fraction where the tag's thread is tied, folds and bands quiet darker fabric laid over the outline.
const GARMENTS = Object.freeze([
  { width: 84, height: 80, pegs: [0.12, 0.88], tagAt: [0.5, 1], shape: (w, h) => ({
    outline: [[0, 0], [f(0.36, w), 0], [f(0.5, w), 9], [f(0.64, w), 0], [w, 0], [w, 26], [f(0.8, w), 30], [f(0.8, w), h], [f(0.2, w), h], [f(0.2, w), 30], [0, 26]],
    bands: [[[f(0.36, w), 0], [f(0.42, w), 0], [f(0.5, w), 5], [f(0.58, w), 0], [f(0.64, w), 0], [f(0.5, w), 9]]],
    folds: [[[f(0.44, w), 22], [f(0.48, w), 22], [f(0.45, w), h - 4]], [[f(0.08, w), 6], [f(0.11, w), 6], [f(0.1, w), 24]]],
  }) },
  { width: 62, height: 94, pegs: [0.14, 0.86], tagAt: [0.5, 1], shape: (w, h) => ({
    outline: [[0, 0], [w, 0], [w, h], [0, h]],
    bands: [[[0, f(0.72, h)], [w, f(0.72, h)], [w, f(0.78, h)], [0, f(0.78, h)]], [[0, f(0.83, h)], [w, f(0.83, h)], [w, f(0.86, h)], [0, f(0.86, h)]]],
    folds: [[[f(0.3, w), 6], [f(0.35, w), 6], [f(0.32, w), f(0.68, h)]], [[f(0.7, w), 10], [f(0.73, w), 10], [f(0.74, w), f(0.66, h)]]],
  }) },
  { width: 64, height: 104, pegs: [0.12, 0.88], tagAt: [0.22, 1], shape: (w, h) => ({
    outline: [[0, 0], [w, 0], [w, h], [f(0.56, w), h], [f(0.5, w), f(0.34, h)], [f(0.44, w), h], [0, h]],
    bands: [[[0, 0], [w, 0], [w, 9], [0, 9]]],
    folds: [[[f(0.21, w), 14], [f(0.25, w), 14], [f(0.23, w), h - 4]], [[f(0.75, w), 14], [f(0.79, w), 14], [f(0.77, w), h - 4]]],
  }) },
  { width: 72, height: 98, pegs: [0.27, 0.73], tagAt: [0.5, 1], shape: (w, h) => ({
    outline: [[f(0.18, w), 0], [f(0.36, w), 0], [f(0.5, w), 10], [f(0.64, w), 0], [f(0.82, w), 0], [f(0.8, w), f(0.34, h)], [w, h], [0, h], [f(0.2, w), f(0.34, h)]],
    bands: [[[f(0.2, w), f(0.29, h)], [f(0.8, w), f(0.29, h)], [f(0.81, w), f(0.36, h)], [f(0.19, w), f(0.36, h)]]],
    folds: [[[f(0.36, w), f(0.4, h)], [f(0.39, w), f(0.4, h)], [f(0.3, w), h - 3]], [[f(0.61, w), f(0.4, h)], [f(0.64, w), f(0.4, h)], [f(0.71, w), h - 3]]],
  }) },
  { width: 92, height: 82, pegs: [0.1, 0.5, 0.9], tagAt: [0.5, 77 / 82], shape: (w, h) => ({
    outline: [[0, 0], [w, 0], [w, h - 4], [f(0.75, w), h], [f(0.5, w), h - 5], [f(0.25, w), h], [0, h - 4]],
    bands: [[[0, 0], [w, 0], [w, 16], [0, 16]]],
    folds: [[[f(0.25, w), 18], [f(0.28, w), 18], [f(0.25, w), h - 4]], [[f(0.66, w), 18], [f(0.69, w), 18], [f(0.73, w), h - 6]]],
  }) },
]);

function extent(points) {
  const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

export function layoutClothesline({ entries, target, durationLabel, targetLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), reach = cardShadowReach(options);
  const scale = valueScale([0, target, ...entries.map((entry) => entry.days)], { ticks: DAY_TICKS });
  const format = amountFormatter([...scale.ticks, target, ...entries.map((entry) => entry.days)], undefined, localize.language);
  const ticks = scale.ticks.map((value) => ({ value, text: wrapLines(format(value), { style: TYPE_SCALE.smallStrong, maxWidth: SPAN.minimum, measureText }) }));

  const texts = entries.map((entry) => ({
    label: wrapLines(entry.label, { style: TYPE_SCALE.smallStrong, maxWidth: TAG.text, wordCap: Infinity, measureText }),
    owner: wrapLines(entry.owner, { style: TYPE_SCALE.small, maxWidth: TAG.text, wordCap: Infinity, measureText }),
    eyelet: measurePill(format(entry.days), { size: TAG.eyelet, measureText }),
  }));
  const eyeletHalf = PILL_SIZES[TAG.eyelet].height / 2;
  const textWidth = Math.max(TAG.minText, ...texts.flatMap((text) => [text.label.width, text.owner.width, text.eyelet.width]));
  const tagWidth = evenCeil(textWidth + TAG.padX * 2 + reach);
  const labelHeight = Math.max(...texts.map((text) => text.label.height)), ownerHeight = Math.max(...texts.map((text) => text.owner.height));
  const tagHeight = evenCeil(eyeletHalf + TAG.padTop + labelHeight + TAG.textGap + ownerHeight + TAG.padBottom + reach);

  const tagRow = entries.length * (tagWidth + TAG.gap) - TAG.gap;
  const span = Math.ceil(Math.max(SPAN.minimum, tagRow - POST.gap * 2, scale.minimumLength(ticks.map((tick) => tick.text.width), SPAN.tickGap)));
  const dayU = (days) => scale.position(days) * span;
  const lineStart = -POST.gap, lineEnd = span + POST.gap, lineLength = lineEnd - lineStart;
  const sag = LINE.base + LINE.perEntry * entries.length;
  const sagAt = (u) => {
    const t = (u - lineStart) / lineLength;
    return sag * 4 * t * (1 - t);
  };

  // Each garment, in px below the line's tie height: its top follows the line between its outer edges.
  const garments = entries.map((entry, index) => {
    const kind = GARMENTS[index % GARMENTS.length], { width, height } = kind, shape = kind.shape(width, height);
    const u = dayU(entry.days), left = u - width / 2;
    const top = sagAt(left) + CLOTH.drop, slope = (sagAt(left + width) - sagAt(left)) / width;
    const below = ([x, y]) => top + y + slope * x;
    return {
      index, u, left, top, slope, shape, over: entry.days > target,
      lowest: Math.max(...shape.outline.map(below)),
      tagAt: [left + kind.tagAt[0] * width, below([kind.tagAt[0] * width, kind.tagAt[1] * height])],
      pegs: kind.pegs.map((share) => left + share * width),
    };
  });
  const hang = Math.max(...garments.map((garment) => garment.lowest));
  const tagTopZ = TAG.clear + tagHeight;
  const tieZ = tagTopZ + eyeletHalf + TAG.thread + hang;
  const postHeight = tieZ + POST.above;
  const tagStarts = spreadLabels(garments.map((garment) => ({ center: garment.tagAt[0], height: tagWidth })), { top: lineStart, bottom: lineEnd, gap: TAG.gap });

  const groundStart = lineStart - POST.size - GROUND.overhang, groundEnd = lineEnd + POST.size + GROUND.overhang, targetU = dayU(target);
  const keys = { duration: measurePill(durationLabel, { size: "md", measureText }), target: measurePill(`${targetLabel} ${format(target)}`, { size: "md", measureText }) };

  const build = (originX, originY) => {
    const project = ([u, v, z]) => [roundCoordinate(originX + u - v * VIEW.shear), roundCoordinate(originY + v * VIEW.squash - z)];
    const plane = (u, z) => project([u, PLANE_V, z]);
    const tieY = plane(0, tieZ)[1];
    const box = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    const ground = [[groundStart, targetU, false], [targetU, groundEnd, true]].filter(([from, to]) => to > from)
      .map(([from, to, dry]) => ({ dry, faces: extrusionFaces(project, [box(from, to, 0, GROUND.depth)], -GROUND.thickness, GROUND.thickness) }));
    const postFootprints = [lineStart - POST.size, lineEnd].map((from) => box(from, from + POST.size, PLANE_V - POST.size / 2, PLANE_V + POST.size / 2));
    const posts = postFootprints.map((footprint) => ({ faces: extrusionFaces(project, [footprint], 0, postHeight), shadow: contactShadow(project, footprint, 0, POST.contact) }));
    const line = Array.from({ length: LINE.samples + 1 }, (_, index) => {
      const u = lineStart + (lineLength * index) / LINE.samples;
      return [plane(u, 0)[0], roundCoordinate(tieY + sagAt(u))];
    });
    const placed = garments.map((garment, order) => {
      const [x0] = plane(garment.left, 0), y0 = roundCoordinate(tieY + garment.top);
      const tagX = plane(tagStarts[order], 0)[0], tagY = plane(0, tagTopZ)[1];
      return {
        ...garment,
        transform: `matrix(1 ${roundCoordinate(garment.slope)} 0 1 ${x0} ${y0})`,
        corners: garment.shape.outline.map(([x, y]) => [x0 + x, y0 + y + garment.slope * x]),
        pegs: garment.pegs.map((u) => [plane(u, 0)[0], roundCoordinate(tieY + sagAt(u))]),
        thread: [[plane(garment.tagAt[0], 0)[0], roundCoordinate(tieY + garment.tagAt[1])], [roundCoordinate(tagX + tagWidth / 2 - reach / 2), roundCoordinate(tagY - eyeletHalf)]],
        tag: { x: tagX, y: tagY, text: texts[garment.index] },
      };
    }).sort((a, b) => a.u - b.u);
    const frontTop = project([0, GROUND.depth, 0])[1], frontBottom = project([0, GROUND.depth, -GROUND.thickness])[1];
    const tickMarks = ticks.map((tick) => {
      const u = dayU(tick.value), [x, y] = project([u, GROUND.depth, -GROUND.thickness / 2]);
      return { ...tick, dry: tick.value > target, back: project([u, 0, 0]), front: project([u, GROUND.depth, 0]), x, y: roundCoordinate(y - tick.text.height / 2) };
    });
    const keyLeft = project([groundStart, GROUND.depth, -GROUND.thickness])[0], keyRight = project([groundEnd, GROUND.depth, -GROUND.thickness])[0];
    const targetX = project([targetU, GROUND.depth, -GROUND.thickness])[0];
    const keyStarts = spreadLabels([
      { center: keyLeft + keys.duration.width / 2, height: keys.duration.width },
      { center: targetX, height: keys.target.width },
    ], { top: keyLeft, bottom: keyRight, gap: KEY.spread });
    const keyY = frontBottom + KEY.gap;
    const points = [
      ...ground.flatMap(({ faces }) => [faces.top, ...faces.sides.map((side) => side.points)].flat()),
      ...posts.flatMap(({ faces, shadow }) => [faces.top, ...faces.sides.map((side) => side.points), shadow].flat()),
      ...line, ...placed.flatMap((garment) => [...garment.corners, ...garment.pegs.map(([x, y]) => [x, y - PEG.above])]),
      ...placed.flatMap(({ tag }) => [[tag.x, tag.y - eyeletHalf], [tag.x + tagWidth, tag.y + tagHeight]]),
      [keyStarts[0], keyY], [keyStarts[0] + keys.duration.width, keyY + keys.duration.height], [keyStarts[1], keyY], [keyStarts[1] + keys.target.width, keyY + keys.target.height],
    ];
    return {
      ground, posts, line, garments: placed, ticks: tickMarks, frontTop, points,
      keys: { y: keyY, duration: { pill: keys.duration, x: keyStarts[0] }, target: { pill: keys.target, x: keyStarts[1] } },
    };
  };

  const draft = extent(build(0, 0).points);
  const scene = build(padding - draft.minX, padding - draft.minY);
  const drawn = extent(scene.points);
  return { ...scene, tag: { width: tagWidth, height: tagHeight, eyeletHalf, labelHeight }, width: evenCeil(drawn.maxX + padding), height: evenCeil(drawn.maxY + padding) };
}

function TagText({ text, x, y, labelHeight }) {
  const theme = useTheme();
  return <g>
    <TextLines textLines={text.label} x={x} y={y} anchor="middle" textColor={theme.colors.strong} />
    <TextLines textLines={text.owner} x={x} y={y + labelHeight + TAG.textGap} anchor="middle" textColor={theme.colors.muted} />
  </g>;
}

const pathOf = (points) => roundedPolygonPath(points, CLOTH.radius);

export function ClotheslineBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const solid = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const cloth = { ...solid, options: { ...solid.options, borderWeight: "fine" } };
  const wood = mixHex(paletteColor(MATERIAL.wood), theme.colors.muted, MATERIAL.woodMix);
  const peg = mixHex(paletteColor(MATERIAL.wood), theme.colors.surface, MATERIAL.pegMix);
  const lawn = mixHex(paletteColor(MATERIAL.lawn), theme.colors.surface, MATERIAL.lawnMix);
  const dry = mixHex(paletteColor(MATERIAL.dry), theme.colors.surface, MATERIAL.dryMix);
  const reach = cardShadowReach(options), { tag } = layout;
  const [leftPost, rightPost] = layout.posts;
  return <g>
    {layout.ground.map((part, index) => <StyleSolid key={index} faces={part.faces} color={part.dry ? dry : lawn} treatment={solid} />)}
    {layout.ticks.map((tick) => {
      const ground = tick.dry ? dry : lawn;
      return <g key={tick.value}>
        <Connector x1={tick.back[0]} y1={tick.back[1]} x2={tick.front[0]} y2={tick.front[1]} color={mixHex(ground, theme.colors.strong, MATERIAL.tickMix)} lineWidth={1} />
        <TextLines textLines={tick.text} x={tick.x} y={tick.y} anchor="middle" textColor={textOn(ground)} />
      </g>;
    })}
    {layout.posts.map((post, index) => <SolidShadow key={index} points={post.shadow} kind="contact" />)}
    <StyleSolid faces={leftPost.faces} color={wood} treatment={solid} />
    <path d={`M${layout.line.map((point) => point.join(" ")).join("L")}`} fill="none" stroke={theme.colors.muted} strokeWidth={LINE.width} strokeLinecap="round" strokeLinejoin="round" />
    {layout.garments.map((garment) => {
      const fabric = mixHex(accent, theme.colors.surface, garment.over ? CLOTH.bleached : CLOTH.fresh);
      return <g key={garment.index}>
        <g transform={garment.transform}>
          <StyleShape points={garment.shape.outline} color={fabric} treatment={cloth} radius={CLOTH.radius} light="upright" />
          {garment.shape.bands.map((band, index) => <path key={`b${index}`} d={pathOf(band)} fill={mixHex(fabric, theme.colors.strong, CLOTH.band)} />)}
          {garment.shape.folds.map((fold, index) => <path key={`f${index}`} d={pathOf(fold)} fill={mixHex(fabric, theme.colors.strong, CLOTH.fold)} />)}
        </g>
        {garment.pegs.map(([x, y], index) => <g key={index}>
          <path d={roundedPolygonPath([[x - PEG.width / 2, y - PEG.above], [x + PEG.width / 2, y - PEG.above], [x + PEG.width / 2, y - PEG.above + PEG.height], [x - PEG.width / 2, y - PEG.above + PEG.height]], CLOTH.radius)} fill={peg} stroke={wood} strokeWidth={1} />
          <rect x={x - PEG.width / 2 - PEG.springOverhang} y={y - PEG.above + PEG.springAt} width={PEG.width + PEG.springOverhang * 2} height={PEG.spring} rx={1} fill={theme.colors.muted} />
        </g>)}
      </g>;
    })}
    <StyleSolid faces={rightPost.faces} color={wood} treatment={solid} />
    {layout.garments.map((garment) => <Connector key={garment.index} x1={garment.thread[0][0]} y1={garment.thread[0][1]} x2={garment.thread[1][0]} y2={garment.thread[1][1]} color={theme.colors.muted} lineWidth={1} />)}
    {layout.garments.map((garment) => {
      const { x, y, text } = garment.tag, center = roundCoordinate(x + (tag.width - reach) / 2);
      return <g key={garment.index}>
        <StyleCard x={x} y={y} width={tag.width} height={tag.height}>
          <TagText text={text} x={center} y={y + tag.eyeletHalf + TAG.padTop} labelHeight={tag.labelHeight} />
        </StyleCard>
        <Pill pill={text.eyelet} x={roundCoordinate(center - text.eyelet.width / 2)} y={y - tag.eyeletHalf} color={accent} variant={garment.over ? "outline" : "solid"} />
      </g>;
    })}
    <Pill pill={layout.keys.duration.pill} x={layout.keys.duration.x} y={layout.keys.y} color={theme.colors.muted} variant="tint" />
    <Pill pill={layout.keys.target.pill} x={layout.keys.target.x} y={layout.keys.y} color={accent} variant="outline" />
  </g>;
}
