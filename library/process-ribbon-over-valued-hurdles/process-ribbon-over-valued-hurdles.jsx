import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, SolidShadow, StyleShape, StyleSolid, TYPE_SCALE, TextLines, accentShade, amountFormatter, boxFaces, castShadow, contactShadow, evenCeil,
  extrusionFaces, mixHex, offsetBand, prismFaceFills, roundCoordinate, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Page pixels per grid unit: u (along each hurdle) runs right and down, v (back along the path) left and down, z up.
const VIEW = Object.freeze({ u: [0.8, 0.4], v: [-0.6, 0.45], z: 0.8 });
// Each hurdle is depth deep along the path and overhangs the ribbon by overhang on both sides; the top of the scale
// stands plotHeight tall, and hurdles repeat every pitch along the path.
const HURDLE = Object.freeze({ depth: 28, overhang: 52, plotHeight: 150, pitch: 160, contact: 3 });
// The ribbon is width wide and thickness thick; it climbs and descends over run beside each hurdle, its bends rounded
// to bend (sampled bendSamples times). It starts tail before the first climb, lands lead before the arrow, whose shaft
// and head are that long and whose barbs reach barb past the ribbon. Its faces shade in tones steps by their tilt, each
// face reaching overlap into the next so seams close.
const RIBBON = Object.freeze({ width: 60, thickness: 8, run: 26, bend: 12, bendSamples: 6, tail: 36, lead: 24, shaft: 24, head: 46, barb: 18, tones: 4, overlap: 1.5 });
// Each hurdle's text column is width wide, gap right of its end and raised raise above its foot; its lines stack
// lineGap apart, and stacked columns keep spread apart.
const LABEL = Object.freeze({ width: 200, gap: 10, raise: 14, lineGap: 2, spread: 8 });
// The goal's badge sits gap past the arrow tip, its text textGap past the badge and at most width wide.
const GOAL = Object.freeze({ badge: "md", icon: "tabler:flag", gap: 10, textGap: 8, width: 160 });
// The scale note is width wide, lineGap under its heading, and keeps clearance from the scene.
const NOTE = Object.freeze({ width: 260, lineGap: 2, clearance: 16 });

// The direction toward the viewer in [s, z], s running forward along the path (s = -v): the null direction of VIEW.
const SIGHT = (() => {
  const [ux, uy] = VIEW.u, [vx, vy] = VIEW.v;
  const view = [vx * -VIEW.z, -(ux * -VIEW.z), ux * vy - vx * uy];
  const sign = Math.sign(view[2]);
  return [-view[1] * sign, view[2] * sign];
})();

const projection = (origin) => ([u, v, z]) => [
  roundCoordinate(origin.x + u * VIEW.u[0] + v * VIEW.v[0]),
  roundCoordinate(origin.y + u * VIEW.u[1] + v * VIEW.v[1] - z * VIEW.z),
];

// A polyline through corners with each corner rounded by a quadratic curve of the given radius, never past half of
// either neighbouring edge. marks maps corner indices to cuts, returned as sample indices in order: "at" keeps the
// corner as an exact sample, "before" cuts where its rounding begins.
function roundedLine(corners, marks, radius, samples) {
  const points = [], indices = [];
  const push = (point) => {
    const last = points.at(-1);
    if (!last || Math.hypot(point[0] - last[0], point[1] - last[1]) > 1e-6) points.push(point);
  };
  corners.forEach((corner, index) => {
    const previous = corners[index - 1], next = corners[index + 1];
    if (!previous || !next || marks.get(index) === "at") {
      push(corner);
      if (marks.has(index)) indices.push(points.length - 1);
      return;
    }
    const before = Math.hypot(corner[0] - previous[0], corner[1] - previous[1]), after = Math.hypot(next[0] - corner[0], next[1] - corner[1]);
    const inward = [(corner[0] - previous[0]) / before, (corner[1] - previous[1]) / before], outward = [(next[0] - corner[0]) / after, (next[1] - corner[1]) / after];
    const turn = Math.acos(Math.max(-1, Math.min(1, inward[0] * outward[0] + inward[1] * outward[1])));
    const reach = Math.min(radius * Math.tan(turn / 2), before / 2, after / 2);
    const start = [corner[0] - inward[0] * reach, corner[1] - inward[1] * reach], end = [corner[0] + outward[0] * reach, corner[1] + outward[1] * reach];
    for (let step = 0; step <= samples; step++) {
      const t = step / samples, a = (1 - t) ** 2, b = 2 * (1 - t) * t, c = t ** 2;
      push([a * start[0] + b * corner[0] + c * end[0], a * start[1] + b * corner[1] + c * end[1]]);
      if (step === 0 && marks.get(index) === "before") indices.push(points.length - 1);
    }
  });
  return { points, indices };
}

// The ribbon's profile in [s, z]: a band of the ribbon's thickness that runs along the floor, climbs over each hurdle's
// front, lies across its top and descends behind it. It is cut at the floor between hurdles and at the end of each
// top where it turns down, so the part behind a hurdle can be painted before the hurdle and the part over it after.
function ribbonProfile(starts, heights, arrowStart) {
  const half = RIBBON.thickness / 2, corners = [[0, half]], marks = new Map([[0, "at"]]);
  const mark = (corner, cut) => {
    marks.set(corners.length, cut);
    corners.push(corner);
  };
  starts.forEach((start, index) => {
    if (index > 0) mark([(starts[index - 1] + HURDLE.depth + RIBBON.run + start - RIBBON.run) / 2, half], "at");
    const top = heights[index] + half;
    corners.push([start - RIBBON.run, half], [start - half, top]);
    mark([start + HURDLE.depth + half, top], "before");
    corners.push([start + HURDLE.depth + RIBBON.run, half]);
  });
  mark([arrowStart, half], "at");
  const line = roundedLine(corners, marks, RIBBON.bend, RIBBON.bendSamples);
  const band = offsetBand(line.points, half);
  return { upper: band.right, lower: band.left, cuts: line.indices };
}

// Whether the viewer sees the upper face of the profile segment from sample index to the next, and its signed slant:
// toward -1 as it faces back along the path, toward 1 as it faces forward, in RIBBON.tones steps.
function segmentFacing(upper, index) {
  const [s0, z0] = upper[index], [s1, z1] = upper[index + 1], length = Math.hypot(s1 - s0, z1 - z0);
  const normal = [-(z1 - z0) / length, (s1 - s0) / length];
  return { seen: normal[0] * SIGHT[0] + normal[1] * SIGHT[1] > 0, slant: Math.sign(normal[0]) * Math.round(Math.abs(normal[0]) * RIBBON.tones) / RIBBON.tones };
}

// One part of the ribbon between two cuts: the upper strips the viewer sees, far to near, each reaching overlap into
// the farther face it meets so painted seams close; and its edge wall, reaching one sample into the next part.
function ribbonPart(profile, from, to, at) {
  const { upper, lower } = profile, strips = [];
  for (let index = from; index < to; index++) {
    const facing = segmentFacing(upper, index), last = strips.at(-1);
    if (last && last.seen === facing.seen && last.slant === facing.slant) last.to = index + 1;
    else strips.push({ ...facing, from: index, to: index + 1 });
  }
  const reach = (index) => {
    if (index + 1 >= upper.length || !segmentFacing(upper, index).seen) return [];
    const [s0, z0] = upper[index], [s1, z1] = upper[index + 1], length = Math.hypot(s1 - s0, z1 - z0), step = Math.min(RIBBON.overlap, length) / length;
    return [[s0 + (s1 - s0) * step, z0 + (z1 - z0) * step]];
  };
  const edgeEnd = Math.min(to + 1, upper.length - 1);
  return {
    strips: strips.filter((strip) => strip.seen).reverse().map((strip) => {
      const run = [...upper.slice(strip.from, strip.to + 1), ...reach(strip.to)];
      return { slant: strip.slant, points: [...run.map((point) => at(0, point)), ...[...run].reverse().map((point) => at(RIBBON.width, point))] };
    }),
    edge: [...upper.slice(from, edgeEnd + 1), ...lower.slice(from, edgeEnd + 1).reverse()].map((point) => at(RIBBON.width, point)),
  };
}

// The topmost y that the scene's polygons reach left of right, so a note above them can keep clear.
function topLeftOf(polygons, right) {
  return Math.min(...polygons.flatMap((polygon) => polygon.flatMap((point, index) => {
    const next = polygon[(index + 1) % polygon.length];
    const ys = [point, next].filter(([x]) => x <= right).map(([, y]) => y);
    if ((point[0] - right) * (next[0] - right) < 0) ys.push(point[1] + ((right - point[0]) / (next[0] - point[0])) * (next[1] - point[1]));
    return ys;
  })));
}

export function layoutRibbonOverHurdles({ hurdles, valueLabel, scoreMax, goal }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const format = amountFormatter([...hurdles.map((hurdle) => hurdle.value), scoreMax], undefined, localize.language);
  const texts = hurdles.map((hurdle) => {
    const title = wrapLines(hurdle.title, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const value = wrapLines(localize("{0}: {1} of {2}", [valueLabel, format(hurdle.value), format(scoreMax)]), { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const description = wrapLines(hurdle.description, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    return { title, value, description, height: title.height + LABEL.lineGap + value.height + LABEL.lineGap + description.height };
  });
  const goalText = wrapLines(goal, { style: style.title, maxWidth: GOAL.width, wordCap: Infinity, measureText });
  const noteHeading = wrapLines(valueLabel, { style: TYPE_SCALE.smallStrong, maxWidth: NOTE.width, wordCap: Infinity, measureText });
  const noteText = wrapLines(localize("Hurdle height to scale from 0 to {0}. Even spacing shows order only.", [format(scoreMax)]), { style: TYPE_SCALE.small, maxWidth: NOTE.width, wordCap: Infinity, measureText });
  const noteHeight = noteHeading.height + NOTE.lineGap + noteText.height;
  const badgeSize = BADGE_SIZES[GOAL.badge].badgeSize;

  const half = RIBBON.thickness / 2;
  const starts = hurdles.map((_, index) => RIBBON.tail + RIBBON.run + index * HURDLE.pitch);
  const heights = hurdles.map((hurdle) => (hurdle.value / scoreMax) * HURDLE.plotHeight);
  const arrowStart = starts.at(-1) + HURDLE.depth + RIBBON.run + RIBBON.lead, headStart = arrowStart + RIBBON.shaft, tip = headStart + RIBBON.head;
  const profile = ribbonProfile(starts, heights, arrowStart);

  const sceneAt = (origin) => {
    const project = projection(origin);
    const at = (u, [s, z]) => project([u, -s, z]);
    const footprints = starts.map((start) => [[-HURDLE.overhang, -start - HURDLE.depth], [RIBBON.width + HURDLE.overhang, -start - HURDLE.depth], [RIBBON.width + HURDLE.overhang, -start], [-HURDLE.overhang, -start]]);
    const shadows = [
      ...footprints.map((footprint, index) => ({ kind: "cast", points: castShadow(project, footprint, 0, heights[index]) })),
      ...footprints.map((footprint) => ({ kind: "contact", points: contactShadow(project, footprint, 0, HURDLE.contact) })),
    ];
    const arrowRing = [
      [0, -arrowStart], [RIBBON.width, -arrowStart], [RIBBON.width, -headStart], [RIBBON.width + RIBBON.barb, -headStart],
      [RIBBON.width / 2, -tip], [-RIBBON.barb, -headStart], [0, -headStart],
    ];
    const arrow = extrusionFaces(project, [arrowRing], 0, RIBBON.thickness);
    const steps = starts.map((start, index) => {
      const [overFrom, overTo, behindTo] = profile.cuts.slice(index * 2, index * 2 + 3);
      return {
        index,
        behind: ribbonPart(profile, overTo, behindTo, at),
        near: { ...boxFaces(project, [-HURDLE.overhang, -start - HURDLE.depth, 0], [HURDLE.overhang + RIBBON.width, HURDLE.depth, heights[index]]), right: undefined },
        over: ribbonPart(profile, overFrom, overTo, at),
        far: boxFaces(project, [RIBBON.width, -start - HURDLE.depth, 0], [HURDLE.overhang, HURDLE.depth, heights[index]]),
      };
    });
    const tail = [project([0, 0, profile.lower[0][1]]), project([RIBBON.width, 0, profile.lower[0][1]]), project([RIBBON.width, 0, profile.upper[0][1]]), project([0, 0, profile.upper[0][1]])];

    const tops = spreadLabels(starts.map((start, index) => {
      const [, footY] = project([RIBBON.width + HURDLE.overhang, -start, 0]);
      return { center: footY - LABEL.raise + texts[index].height / 2, height: texts[index].height };
    }), { top: -Infinity, gap: LABEL.spread });
    const labels = starts.map((start, index) => {
      const [capRight] = project([RIBBON.width + HURDLE.overhang, -start - HURDLE.depth, 0]);
      return { index, text: texts[index], x: roundCoordinate(capRight + LABEL.gap), y: tops[index] };
    });
    const [tipX, tipY] = project([RIBBON.width / 2, -tip, half]);
    const goalBlock = {
      text: goalText, badgeX: roundCoordinate(tipX + GOAL.gap), badgeY: roundCoordinate(tipY - badgeSize / 2),
      textX: roundCoordinate(tipX + GOAL.gap + badgeSize + GOAL.textGap), textY: roundCoordinate(tipY - goalText.height / 2),
    };
    const rect = (x, y, width, height) => [[x, y], [x + width, y], [x + width, y + height], [x, y + height]];
    const polygons = [
      ...shadows.map((shadow) => shadow.points), arrow.top, ...arrow.sides.map((side) => side.points), tail,
      ...steps.flatMap((step) => [step.near.top, step.near.left, step.far.top, step.far.left, step.far.right, ...[step.behind, step.over].flatMap((part) => [part.edge, ...part.strips.map((strip) => strip.points)])]),
      ...labels.map((label) => rect(label.x, label.y, Math.max(label.text.title.width, label.text.value.width, label.text.description.width), label.text.height)),
      rect(goalBlock.badgeX, Math.min(goalBlock.badgeY, goalBlock.textY), badgeSize + GOAL.textGap + goalText.width, Math.max(badgeSize, goalText.height)),
    ];
    const xs = polygons.flat().map(([x]) => x), ys = polygons.flat().map(([, y]) => y);
    const left = Math.min(...xs), top = Math.min(...ys);
    const noteRight = left + Math.max(noteHeading.width, noteText.width);
    const noteY = Math.min(top, topLeftOf(polygons, noteRight + NOTE.clearance) - NOTE.clearance - noteHeight);
    return {
      shadows, arrow, steps, tail, labels, goal: goalBlock,
      note: { heading: noteHeading, text: noteText, x: roundCoordinate(left), y: roundCoordinate(noteY), textY: roundCoordinate(noteY + noteHeading.height + NOTE.lineGap) },
      bounds: { left, top: Math.min(top, noteY), right: Math.max(...xs, noteRight), bottom: Math.max(...ys) },
    };
  };

  const draft = sceneAt({ x: 0, y: 0 });
  const scene = sceneAt({ x: padding - draft.bounds.left, y: padding - draft.bounds.top });
  return { ...scene, width: evenCeil(scene.bounds.right + padding), height: evenCeil(scene.bounds.bottom + padding) };
}

// A strip lying flat takes the lit top; tilting back toward the viewer it deepens to the front shade, tilting forward
// to the side shade. The edge wall takes the side shade.
function RibbonPart({ part, fills, treatment }) {
  return <g>
    {part.strips.map((strip, index) => <StyleShape key={index} points={strip.points} color={mixHex(fills.top, strip.slant < 0 ? fills.left : fills.right, Math.abs(strip.slant))} treatment={treatment} radius={0} />)}
    <StyleShape points={part.edge} color={fills.right} treatment={treatment} radius={0} light="upright" />
  </g>;
}

export function RibbonOverHurdlesBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const fills = prismFaceFills(accent, theme);
  const treatment = styleGeometry({ ...options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  return <g>
    {layout.shadows.map((shadow, index) => <SolidShadow key={index} points={shadow.points} kind={shadow.kind} />)}
    <StyleSolid faces={layout.arrow} color={accent} treatment={treatment} />
    {[...layout.steps].reverse().map((step) => <g key={step.index}>
      <RibbonPart part={step.behind} fills={fills} treatment={treatment} />
      <StyleSolid faces={step.near} color={theme.colors.line} treatment={treatment} />
      <RibbonPart part={step.over} fills={fills} treatment={treatment} />
      {step.index === 0 && <StyleShape points={layout.tail} color={fills.left} treatment={treatment} radius={0} light="upright" />}
      <StyleSolid faces={step.far} color={theme.colors.line} treatment={treatment} />
    </g>)}
    {layout.labels.map((label) => {
      const { title, value, description } = label.text;
      return <g key={label.index}>
        <TextLines textLines={title} x={label.x} y={label.y} textColor={theme.colors.strong} />
        <TextLines textLines={value} x={label.x} y={label.y + title.height + LABEL.lineGap} textColor={accentShade(accent, theme)} />
        <TextLines textLines={description} x={label.x} y={label.y + title.height + value.height + LABEL.lineGap * 2} textColor={theme.colors.muted} />
      </g>;
    })}
    <Badge icon={GOAL.icon} size={GOAL.badge} x={layout.goal.badgeX} y={layout.goal.badgeY} color={accent} />
    <TextLines textLines={layout.goal.text} x={layout.goal.textX} y={layout.goal.textY} textColor={theme.colors.strong} />
    <TextLines textLines={layout.note.heading} x={layout.note.x} y={layout.note.y} textColor={theme.colors.strong} />
    <TextLines textLines={layout.note.text} x={layout.note.x} y={layout.note.textY} textColor={theme.colors.muted} />
  </g>;
}
