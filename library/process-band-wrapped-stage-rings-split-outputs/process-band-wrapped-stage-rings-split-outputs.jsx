import React from "react";
import {
  englishLabels,
  Connector, StyleShape, TYPE_SCALE, TextLines, accentShade, amountFormatter, evenCeil, extrudedWalls, itemColors, measureLines, mixHex, offsetBand, prismFaceFills, rampColors,
  roundCoordinate, roundedPolygonPath, scopedId, shareTexts, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Depth runs away from the viewer and shows on the page kx right and ky up per unit, so the band's top wall is in view.
const VIEW = Object.freeze({ kx: 0.55, ky: 0.42 });
// The band is height tall for the total and depth deep; it runs lead past the source label to the first ring and tail
// past the last ring's label before it splits.
const BAND = Object.freeze({ height: 96, depth: 22, lead: 34, tail: 18 });
// Each ring is a tube of radius tube around the band, clearance clear of it, its plane turned tilt degrees about the
// vertical and lean degrees about the depth axis; its centerline is sampled at samples points; rings stand at least gap
// apart.
const RING = Object.freeze({ tube: 9, clearance: 3, tilt: 48, lean: 12, samples: 44, gap: 22 });
// The tube's lit stripe and shaded stripe: half widths and page offsets from the centerline, as fractions of the tube.
const TUBE_SHADE = Object.freeze({ light: { half: 0.26, shift: [-0.34, -0.34], mix: 0.5 }, shade: { half: 0.22, shift: [0.52, 0.5], mix: 0.2 } });
// Each output ribbon leaves the band straight for lead, bends over at least bend (longer when the drop needs it so the
// inner edge stays smooth: room times its half width), runs straight for run and ends in a tip tip times its width
// long (at least tipMin); ribbon ends stand gap apart; the band's color fades into each ribbon over fade.
const RIBBON = Object.freeze({ lead: 10, bend: 130, room: 1.4, run: 34, tip: 0.32, tipMin: 12, gap: 16, samples: 16, fade: 70 });
// Stage labels wrap at width, stand stem above or below their ring and keep gap from same-side neighbours; the stem
// starts at a dot of radius dot.
const LABEL = Object.freeze({ width: 150, stem: 18, gap: 16, lineGap: 3, dot: 3 });
// The source label wraps at width and ends gap left of the band; output labels wrap at width, gap right of the tips.
const SOURCE = Object.freeze({ width: 130, gap: 14 });
const OUTPUT = Object.freeze({ width: 160, gap: 12, lineGap: 2, shareGap: 6 });
// The scale note sits gap below the drawing.
const NOTE = Object.freeze({ gap: 18 });

const radians = (degrees) => (degrees * Math.PI) / 180;
const project = ([x, y, z]) => [x + z * VIEW.kx, -y - z * VIEW.ky];
const add = ([ax, ay], [bx, by]) => [ax + bx, ay + by];

// The ring's centerline around the band axis at x: a circle of radius in a plane turned by tilt and lean.
function ringCenterline(x, radius) {
  const tilt = radians(RING.tilt), lean = radians(RING.lean);
  const up = [Math.sin(lean), Math.cos(lean), 0];
  const across = [Math.sin(tilt) * Math.cos(lean), -Math.sin(tilt) * Math.sin(lean), -Math.cos(tilt)];
  return Array.from({ length: RING.samples }, (_, index) => {
    const angle = (index * 2 * Math.PI) / RING.samples, c = Math.cos(angle), s = Math.sin(angle);
    return [x + radius * (c * up[0] + s * across[0]), radius * (c * up[1] + s * across[1]), BAND.depth / 2 + radius * (c * up[2] + s * across[2])];
  });
}

// How far a point lies outside the band's cross-section (the band runs far along x, so only y and z count).
const outsideBand = ([, y, z], half) => Math.hypot(Math.max(0, Math.abs(y) - half), Math.max(0, -z, z - BAND.depth));

// Whether the band hides a point: the sight line toward the viewer (depth decreasing, page position fixed) enters the
// band's box between from and to along x.
function hiddenByBand([x, y, z], half, from, to) {
  if (z <= 0) return false;
  const step = [VIEW.kx, VIEW.ky, -1];
  let near = 0, far = z;
  for (const [value, direction, low, high] of [[x, step[0], from, to], [y, step[1], -half, half], [z, step[2], 0, BAND.depth]]) {
    const [a, b] = [(low - value) / direction, (high - value) / direction].sort((p, q) => p - q);
    near = Math.max(near, a);
    far = Math.min(far, b);
  }
  return near < far;
}

// The smallest ring radius whose tube clears the band by RING.clearance all round.
function ringRadius(half) {
  let low = half, high = half * 4;
  for (let step = 0; step < 40; step++) {
    const radius = (low + high) / 2;
    if (ringCenterline(0, radius).every((point) => outsideBand(point, half) >= RING.tube + RING.clearance)) high = radius;
    else low = radius;
  }
  return high;
}

// A tube's page outline along a run of centerline indices (cyclic), as two sides; a closed run returns an annulus.
// Each side is offset from the centerline moved by shift, so the lit and shaded stripes follow the same samples.
function tubeBand(page, indices, halfWidth, shift = [0, 0], closed = false) {
  const at = (index) => add(page[(index + page.length) % page.length], shift);
  const samples = [at(indices[0] - 1), ...indices.map(at), at(indices.at(-1) + 1)];
  const band = offsetBand(samples, halfWidth);
  const left = band.left.slice(1, -1), right = band.right.slice(1, -1);
  return closed ? { points: left, holes: [right] } : { points: [...left, ...[...right].reverse()], holes: [] };
}

// Cyclic runs of consecutive indices that the band does not hide, each grown by one sample at both ends so it overlaps
// the full tube beneath and shows no seam.
function visibleRuns(hidden) {
  const count = hidden.length, start = hidden.findIndex((value, index) => value && !hidden[(index + 1) % count]);
  const runs = [];
  for (let step = 1; step <= count; step++) {
    const index = (start + step) % count;
    if (hidden[index]) continue;
    const last = runs.at(-1);
    if (last && last.at(-1) === index - 1 + (index === 0 ? count : 0)) last.push(index);
    else runs.push([index]);
  }
  return runs.map((run) => [run[0] - 1, ...run, run.at(-1) + 1]);
}

const smoothstep = (t) => t * t * (3 - 2 * t);

export function layoutWrappedBandSplit({ sourceLabel, total, unit, stages, outputs }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const half = BAND.height / 2, wall = project([0, 0, BAND.depth]);
  const format = amountFormatter([total, ...outputs.map((output) => output.value)], { suffix: unit ?? "" }, localize.language);
  const shares = shareTexts(outputs.map((output) => output.value), localize.language);

  const sourceTitle = wrapLines(sourceLabel, { style: style.title, maxWidth: SOURCE.width, wordCap: Infinity, measureText });
  const sourceAmount = measureLines([format(total)], { style: TYPE_SCALE.bodyStrong, measureText });
  const sourceWidth = Math.max(sourceTitle.width, sourceAmount.width), sourceHeight = sourceTitle.height + OUTPUT.lineGap + sourceAmount.height;

  const stageTexts = stages.map((stage) => {
    const title = wrapLines(stage.title, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const description = wrapLines(stage.description, { style: TYPE_SCALE.small, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    return { title, description, width: Math.max(title.width, description.width), height: title.height + LABEL.lineGap + description.height };
  });

  // Rings: one radius for all, sized to clear the band; their page silhouettes set the pitch with the labels.
  const radius = ringRadius(half);
  const template = ringCenterline(0, radius).map(project);
  const templateXs = template.map(([x]) => x), ringHalfWidth = (Math.max(...templateXs) - Math.min(...templateXs)) / 2 + RING.tube;
  const widestLabel = Math.max(...stageTexts.map((text) => text.width));
  const pitch = Math.ceil(Math.max(ringHalfWidth * 2 + RING.gap, (widestLabel + LABEL.gap) / 2));
  const bandStart = 0;
  const firstX = bandStart + BAND.lead + Math.max(ringHalfWidth, widestLabel / 2);
  const ringXs = stages.map((_, index) => firstX + index * pitch);
  const split = ringXs.at(-1) + Math.max(ringHalfWidth, widestLabel / 2) + BAND.tail;

  const rings = ringXs.map((x, index) => {
    const centerline = ringCenterline(x, radius);
    const page = centerline.map(project);
    const hidden = centerline.map((point) => hiddenByBand(point, half, bandStart, split));
    const all = page.map((_, sample) => sample);
    const stripes = (indices, closed) => ({
      body: tubeBand(page, indices, RING.tube, [0, 0], closed),
      light: tubeBand(page, indices, RING.tube * TUBE_SHADE.light.half, TUBE_SHADE.light.shift.map((part) => part * RING.tube), closed),
      shade: tubeBand(page, indices, RING.tube * TUBE_SHADE.shade.half, TUBE_SHADE.shade.shift.map((part) => part * RING.tube), closed),
    });
    const depthOf = (run) => run.reduce((sum, sample) => sum + centerline[(sample + centerline.length) % centerline.length][2], 0) / run.length;
    const runs = visibleRuns(hidden).sort((a, b) => depthOf(b) - depthOf(a)).map((run) => stripes(run, false));
    const ys = page.map(([, y]) => y);
    const topIndex = ys.indexOf(Math.min(...ys)), bottomIndex = ys.indexOf(Math.max(...ys));
    return { index, full: stripes(all, true), runs, top: add(page[topIndex], [0, -RING.tube]), bottom: add(page[bottomIndex], [0, RING.tube]) };
  });

  // Stage labels alternate above and below their rings, each on a stem from the ring's outer edge.
  const ringTop = Math.min(...rings.map((ring) => ring.top[1])), ringBottom = Math.max(...rings.map((ring) => ring.bottom[1]));
  const stageLabels = rings.map((ring, index) => {
    const text = stageTexts[index], above = index % 2 === 0;
    const anchor = above ? ring.top : ring.bottom;
    const y = above ? ringTop - LABEL.stem - text.height : ringBottom + LABEL.stem;
    return { index, text, x: anchor[0], y, stem: { from: anchor, to: [anchor[0], above ? y + text.height + LABEL.lineGap : y - LABEL.lineGap] } };
  });

  // The band's front face, cut where the ribbons continue it.
  const bandFace = [[bandStart, -half], [split, -half], [split, half], [bandStart, half]];
  const band = { face: bandFace, walls: extrudedWalls(bandFace, wall, { cuts: [1] }) };

  // Output ribbons: lanes of the band's height in proportion to value, bending to ends spaced by their labels.
  const outputTexts = outputs.map((output, index) => {
    const label = wrapLines(output.label, { style: style.title, maxWidth: OUTPUT.width, wordCap: Infinity, measureText });
    const amount = measureLines([format(output.value)], { style: TYPE_SCALE.bodyStrong, measureText });
    const share = measureLines([shares[index]], { style: TYPE_SCALE.small, measureText });
    const width = Math.max(label.width, amount.width + OUTPUT.shareGap + share.width);
    return { label, amount, share, width, height: label.height + OUTPUT.lineGap + Math.max(amount.height, share.height) };
  });
  const widths = outputs.map((output) => (BAND.height * output.value) / total);
  const slots = outputs.map((_, index) => Math.max(widths[index], outputTexts[index].height) + RIBBON.gap);
  const slotTotal = slots.reduce((sum, slot) => sum + slot, 0);
  let laneTop = -half, slotTop = -slotTotal / 2;
  const lanes = outputs.map((_, index) => {
    const start = laneTop + widths[index] / 2, end = slotTop + slots[index] / 2;
    laneTop += widths[index];
    slotTop += slots[index];
    return { start, end };
  });
  const bend = Math.max(RIBBON.bend, ...lanes.map((lane, index) => Math.sqrt(6 * Math.abs(lane.end - lane.start) * (widths[index] / 2) * RIBBON.room)));
  const bendStart = split + RIBBON.lead, runEnd = bendStart + bend + RIBBON.run;
  const ribbons = lanes.map((lane, index) => {
    const centerline = [[split, lane.start], ...Array.from({ length: RIBBON.samples + 1 }, (_, step) => {
      const t = step / RIBBON.samples;
      return [bendStart + bend * t, lane.start + (lane.end - lane.start) * smoothstep(t)];
    }), [runEnd, lane.end]];
    const sides = offsetBand(centerline, widths[index] / 2);
    const tip = [roundCoordinate(runEnd + Math.max(RIBBON.tipMin, widths[index] * RIBBON.tip)), roundCoordinate(lane.end)];
    const face = [...sides.left, tip, ...[...sides.right].reverse()];
    return { index, face, tip, center: lane.end, walls: extrudedWalls(face, wall, { cuts: [face.length - 1] }) };
  });
  const tipRight = Math.max(...ribbons.map((ribbon) => ribbon.tip[0])) + wall[0];
  const outputLabels = ribbons.map((ribbon) => ({ index: ribbon.index, text: outputTexts[ribbon.index], x: tipRight + OUTPUT.gap, y: ribbon.center - outputTexts[ribbon.index].height / 2 }));

  const source = { title: sourceTitle, amount: sourceAmount, x: bandStart - SOURCE.gap, y: -sourceHeight / 2 };

  const polygons = [
    bandFace, ...band.walls.map((part) => part.points), ...ribbons.flatMap((ribbon) => [ribbon.face, ...ribbon.walls.map((part) => part.points)]),
    ...rings.flatMap((ring) => [ring.full.body.points]),
  ];
  const rect = (x, y, width, height) => [[x, y], [x + width, y + height]];
  const boxes = [
    ...polygons.flat(),
    ...rect(source.x - sourceWidth, source.y, sourceWidth, sourceHeight),
    ...stageLabels.flatMap((label) => rect(label.x - label.text.width / 2, label.y, label.text.width, label.text.height)),
    ...outputLabels.flatMap((label) => rect(label.x, label.y, label.text.width, label.text.height)),
  ];
  const minX = Math.min(...boxes.map(([x]) => x)), maxX = Math.max(...boxes.map(([x]) => x));
  const minY = Math.min(...boxes.map(([, y]) => y)), maxY = Math.max(...boxes.map(([, y]) => y));
  const note = wrapLines(localize("Band and ribbon widths to scale of the total · ring spacing shows stage order only"), { style: TYPE_SCALE.small, maxWidth: Math.max(LABEL.width, maxX - minX), measureText });
  const noteY = maxY + NOTE.gap;
  const shift = [padding - minX, padding - minY];
  return {
    width: evenCeil(Math.max(maxX - minX, note.width) + padding * 2), height: evenCeil(noteY + note.height - minY + padding * 2),
    transform: `translate(${roundCoordinate(shift[0])} ${roundCoordinate(shift[1])})`,
    band, ribbons, rings, stageLabels, outputLabels, source, fade: { from: split, to: split + RIBBON.fade },
    note: { lines: note, x: roundCoordinate(minX), y: roundCoordinate(noteY) },
  };
}

function Tube({ part, color, shaded, treatment }) {
  const theme = useTheme();
  return <g>
    <StyleShape points={part.body.points} holes={part.body.holes} color={color} treatment={treatment} radius={0} />
    {shaded && <path d={[part.shade.points, ...part.shade.holes].map((ring) => roundedPolygonPath(ring, 0)).join("")} fill={mixHex(color, theme.colors.strong, TUBE_SHADE.shade.mix)} fillRule="evenodd" />}
    {shaded && <path d={[part.light.points, ...part.light.holes].map((ring) => roundedPolygonPath(ring, 0)).join("")} fill={mixHex(color, theme.colors.surface, TUBE_SHADE.light.mix)} fillRule="evenodd" />}
  </g>;
}

function Slab({ face, walls, color, theme, treatment }) {
  const fills = prismFaceFills(color, theme);
  return <g>
    {walls.map((part, index) => <StyleShape key={index} points={part.points} color={part.facing === "top" ? fills.top : fills.right} treatment={treatment} radius={0} />)}
    <StyleShape points={face} color={fills.left} treatment={treatment} radius={0} light="upright" />
  </g>;
}

export function WrappedBandSplitBody({ layout, options }) {
  const theme = useTheme(), shaded = theme.mode !== "dark";
  const accent = options.accent ?? theme.colors.accent;
  const treatment = styleGeometry({ ...options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const others = theme.colors.palette.filter((color) => color !== accent);
  const ringColors = itemColors(layout.rings.length, { colors: "palette", palette: others.length ? others : [accentShade(accent, theme)] });
  const ribbonColors = rampColors(accent, layout.ribbons.length, { faintest: 0.5, theme }).reverse();
  const bandFill = prismFaceFills(accent, theme).left;
  const fadeId = scopedId("wrapped-band-fade", [layout.fade.from, layout.fade.to, bandFill]);
  const fadeClip = scopedId("wrapped-band-ribbons", layout.ribbons.map((ribbon) => ribbon.face.flat().join(",")));
  const fadeBox = layout.ribbons.flatMap((ribbon) => ribbon.face).map(([, y]) => y);
  return <g transform={layout.transform}>
    {layout.rings.map((ring) => <Tube key={ring.index} part={ring.full} color={ringColors[ring.index]} shaded={shaded} treatment={treatment} />)}
    {layout.ribbons.map((ribbon) => <g key={ribbon.index}>{ribbon.walls.map((part, index) => <StyleShape key={index} points={part.points} color={prismFaceFills(ribbonColors[ribbon.index], theme)[part.facing === "top" ? "top" : "right"]} treatment={treatment} radius={0} />)}</g>)}
    {layout.ribbons.map((ribbon) => <StyleShape key={ribbon.index} points={ribbon.face} color={prismFaceFills(ribbonColors[ribbon.index], theme).left} treatment={treatment} radius={0} light="upright" />)}
    <defs>
      <linearGradient id={fadeId} gradientUnits="userSpaceOnUse" x1={layout.fade.from} y1="0" x2={layout.fade.to} y2="0">
        <stop offset="0" stopColor={bandFill} stopOpacity="1" />
        <stop offset="1" stopColor={bandFill} stopOpacity="0" />
      </linearGradient>
      <clipPath id={fadeClip}>{layout.ribbons.map((ribbon) => <polygon key={ribbon.index} points={ribbon.face.map((point) => point.join(",")).join(" ")} />)}</clipPath>
    </defs>
    <rect x={layout.fade.from} y={Math.min(...fadeBox)} width={layout.fade.to - layout.fade.from} height={Math.max(...fadeBox) - Math.min(...fadeBox)} fill={`url(#${fadeId})`} clipPath={`url(#${fadeClip})`} />
    <Slab face={layout.band.face} walls={layout.band.walls} color={accent} theme={theme} treatment={treatment} />
    {layout.rings.map((ring) => <g key={ring.index}>{ring.runs.map((run, index) => <Tube key={index} part={run} color={ringColors[ring.index]} shaded={shaded} treatment={treatment} />)}</g>)}

    {layout.stageLabels.map((label) => <Connector key={label.index} x1={label.stem.from[0]} y1={label.stem.from[1]} x2={label.stem.to[0]} y2={label.stem.to[1]} color={theme.colors.muted} lineWidth={1} />)}
    {layout.stageLabels.map((label) => <circle key={label.index} cx={label.stem.from[0]} cy={label.stem.from[1]} r={LABEL.dot} fill={accentShade(ringColors[label.index], theme)} />)}
    {layout.stageLabels.map((label) => {
      const { title, description } = label.text;
      return <g key={label.index}>
        <TextLines textLines={title} x={label.x} y={label.y} anchor="middle" textColor={theme.colors.strong} />
        <TextLines textLines={description} x={label.x} y={label.y + title.height + LABEL.lineGap} anchor="middle" textColor={theme.colors.muted} />
      </g>;
    })}
    <TextLines textLines={layout.source.title} x={layout.source.x} y={layout.source.y} anchor="end" textColor={theme.colors.strong} />
    <TextLines textLines={layout.source.amount} x={layout.source.x} y={layout.source.y + layout.source.title.height + OUTPUT.lineGap} anchor="end" textColor={accentShade(accent, theme)} />
    {layout.outputLabels.map((label) => {
      const { label: name, amount, share } = label.text, amountY = label.y + name.height + OUTPUT.lineGap;
      return <g key={label.index}>
        <TextLines textLines={name} x={label.x} y={label.y} textColor={theme.colors.strong} />
        <TextLines textLines={amount} x={label.x} y={amountY} textColor={accentShade(ribbonColors[label.index], theme)} />
        <TextLines textLines={share} x={label.x + amount.width + OUTPUT.shareGap} y={amountY + (amount.height - share.height) / 2} textColor={theme.colors.muted} />
      </g>;
    })}
    <TextLines textLines={layout.note.lines} x={layout.note.x} y={layout.note.y} textColor={theme.colors.muted} />
  </g>;
}
