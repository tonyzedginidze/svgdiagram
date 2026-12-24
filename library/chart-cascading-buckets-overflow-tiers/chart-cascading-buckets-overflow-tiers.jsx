import React from "react";
import {
  englishLabels,
  SolidShadow, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, contactShadow, cylinderFaces, diagonalFloorPoint, evenCeil, extrusionFaces,
  floorCirclePoint, isometricProjection, measureLines, mixHex, offsetBand, prismFaceFills, prismFaces, roundCoordinate, styleGeometry, styleText, sumAmounts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The view: floor depth recedes unitY per unit and heights rise unitZ per unit, so every opening stays in view.
const VIEW = Object.freeze({ unitX: 1, unitY: 0.55, unitZ: 1 });
// How far the shelf row turns from facing the viewer straight on, in degrees, so each step's riser shows.
const TURN = 14;
// The largest bucket's inner top radius in floor units, its inner bottom radius and inner depth as shares of that
// radius, and the fixed wall, floor, rim height and rim lip around the inner volume.
const BUCKET = Object.freeze({ radius: 44, taper: 0.72, depth: 1.2, wall: 2.5, floor: 4, rim: 6, lip: 2.5 });
// Shelves: floor margin around the largest bucket front to back, gap beside it across, the least rise between
// neighboring shelves, and how far each rim stands above the next one so the overflow falls into it.
const SHELF = Object.freeze({ margin: 16, gap: 26, rise: 22, drop: 34 });
// Tier labels on the shelf fronts: wrap width, padding inside the face and the gap between lines.
const LABEL = Object.freeze({ width: 148, pad: 12, lineGap: 2 });
// Streams: page width of the inflow (each overflow narrows in proportion to the amount it carries), samples along a
// fall, the share of the fall that keeps level past the lip, the highlight's offset as a share of the half width,
// the least half width that carries a highlight, and a ripple ring's radius as a multiple of the half width.
const STREAM = Object.freeze({ width: 20, samples: 24, level: 0.5, highlight: 0.4, highlightFrom: 2, ripple: 1.9 });
// The source spout: its gap above the first rim, its height and clearance around the stream; the source card's
// padding, wrap width and its overlap over the spout's top.
const SOURCE = Object.freeze({ gap: 64, height: 16, clearance: 3, padX: 14, padY: 8, width: 220, overlap: 4 });
// Material mixes from the theme's roles: shelves, buckets, the inside of a bucket, and the liquid.
const TONE = Object.freeze({ shelf: 0.55, bucket: 0.3, inside: 0.22, water: 0.45, waterEdge: 0.1 });
// With the largest radius, 32 circle samples keep the rim error below a quarter pixel.
const ROUND = 32;

const TURN_RADIANS = (TURN * Math.PI) / 180;
const SQRT2 = Math.sqrt(2);

// [u, v] floor coordinates of a point `along` the shelf row and `depth` toward the viewer.
const floorPoint = (along, depth) => diagonalFloorPoint([
  along * Math.cos(TURN_RADIANS) - depth * Math.sin(TURN_RADIANS),
  along * Math.sin(TURN_RADIANS) + depth * Math.cos(TURN_RADIANS),
]);
const circle = (center, radius) => Array.from({ length: ROUND }, (_, step) => floorCirclePoint(center, radius, (step * 360) / ROUND));

// What each tier receives: the lesser of its capacity and what reaches it, passing the rest on; the last, uncapped
// tier is sized to the whole inflow and takes what remains.
function cascade({ total, buckets, remainingLabel }) {
  let remaining = total;
  const capped = buckets.map((bucket) => {
    const reaching = remaining, received = Math.min(bucket.capacity, remaining);
    remaining = sumAmounts([remaining, -received]);
    return { label: bucket.label, capacity: bucket.capacity, reaching, received, passed: remaining, residual: false };
  });
  return [...capped, { label: remainingLabel, capacity: total, reaching: remaining, received: remaining, passed: 0, residual: true }];
}

function tierStatus(tier, localize) {
  if (tier.residual) return { text: tier.received > 0 ? localize("Takes what remains") : localize("Nothing remains"), ends: false };
  if (tier.received === 0) return { text: localize("Nothing reaches it"), ends: false };
  if (tier.passed > 0) return { text: localize("Full, overflows"), ends: false };
  return { text: tier.received === tier.capacity ? localize("Full, flow ends here") : localize("Flow ends here"), ends: true };
}

// Inner dimensions of a bucket whose volume is its capacity on the shared scale: similar frustums, so the linear
// size goes with the cube root of the volume.
function bucketShape(capacity, largest) {
  const top = BUCKET.radius * Math.cbrt(capacity / largest);
  const bottom = top * BUCKET.taper, depth = top * BUCKET.depth;
  return { top, bottom, depth, height: BUCKET.floor + depth + BUCKET.rim };
}

// The liquid level whose frustum volume is this share of the bucket's: the radius at that level cubes linearly.
function liquidLevel(shape, share) {
  const radius = Math.cbrt(shape.bottom ** 3 + share * (shape.top ** 3 - shape.bottom ** 3));
  return { radius, level: (shape.depth * (radius - shape.bottom)) / (shape.top - shape.bottom) };
}

function bezier(p0, p1, p2, p3, t) {
  const s = 1 - t;
  return [0, 1].map((axis) => s ** 3 * p0[axis] + 3 * s * s * t * p1[axis] + 3 * s * t * t * p2[axis] + t ** 3 * p3[axis]);
}

// The overflow from one lip to the liquid below: across the rim, keeping level for a while, then falling straight in.
function overflowLine(inner, outer, landing) {
  const control1 = [outer[0] + STREAM.level * (landing[0] - outer[0]), outer[1]];
  const control2 = [landing[0], outer[1] + STREAM.level * (landing[1] - outer[1])];
  const fall = Array.from({ length: STREAM.samples }, (_, step) => bezier(outer, control1, control2, landing, (step + 1) / STREAM.samples));
  return [inner, outer, ...fall];
}

function streamShape(centerline, halfWidth) {
  const band = offsetBand(centerline, halfWidth);
  const highlight = halfWidth >= STREAM.highlightFrom ? offsetBand(centerline, halfWidth * STREAM.highlight).left : null;
  return { points: band.points, highlight };
}

function scene(project, plan) {
  const place = ([along, depth, z]) => project([...floorPoint(along, depth), z]);
  const { pitch, depth, tiers } = plan;
  const rowEnd = pitch * tiers.length;
  const ground = contactShadow(project, [[0, 0], [rowEnd, 0], [rowEnd, depth], [0, depth]].map(([a, d]) => floorPoint(a, d)), 0, 3);

  const steps = tiers.map((tier, index) => {
    const from = index * pitch, to = from + pitch;
    const faces = prismFaces(project, [[from, 0], [to, 0], [to, depth], [from, depth]].map(([a, d]) => floorPoint(a, d)), 0, tier.shelf);
    const topLeft = place([from, depth, tier.shelf]), topRight = place([to, depth, tier.shelf]);
    return { faces, label: { x: roundCoordinate((topLeft[0] + topRight[0]) / 2), y: roundCoordinate(Math.max(topLeft[1], topRight[1]) + LABEL.pad) } };
  });

  const centers = tiers.map((_, index) => floorPoint(index * pitch + pitch / 2, depth / 2));
  const rimTop = (index) => tiers[index].shelf + tiers[index].shape.height;
  const landing = (index) => project([...centers[index], tiers[index].shelf + BUCKET.floor + tiers[index].liquid.level]);

  const spoutBase = rimTop(0) + SOURCE.gap;
  const spoutRadius = (plan.halfWidth(plan.total) + SOURCE.clearance) / (SQRT2 * VIEW.unitX);
  const spout = cylinderFaces(project, [...centers[0], spoutBase], spoutRadius, SOURCE.height);

  const buckets = tiers.map((tier, index) => {
    const center = centers[index], { shape } = tier, z = tier.shelf;
    const rimBase = z + BUCKET.floor + shape.depth;
    const inflow = index === 0 ? plan.total : tiers[index - 1].passed;
    let stream = null;
    if (inflow > 0) {
      const halfWidth = plan.halfWidth(inflow);
      const line = index === 0
        ? [project([...center, spoutBase]), landing(0)]
        : overflowLine(
          project([...floorCirclePoint(centers[index - 1], tiers[index - 1].shape.top, 90), rimTop(index - 1)]),
          project([...floorCirclePoint(centers[index - 1], tiers[index - 1].shape.top + BUCKET.wall + BUCKET.lip, 90), rimTop(index - 1)]),
          landing(index),
        );
      stream = { ...streamShape(line, halfWidth), ripple: halfWidth * STREAM.ripple / (SQRT2 * VIEW.unitX) < tier.liquid.radius ? circle(center, (halfWidth * STREAM.ripple) / (SQRT2 * VIEW.unitX)).map(([u, v]) => project([u, v, z + BUCKET.floor + tier.liquid.level])) : null };
    }
    return {
      shadow: contactShadow(project, circle(center, shape.bottom + BUCKET.wall), z, 2),
      opening: circle(center, shape.top).map(([u, v]) => project([u, v, rimBase + BUCKET.rim])),
      bottom: circle(center, shape.bottom).map(([u, v]) => project([u, v, z + BUCKET.floor])),
      liquid: tier.received > 0 ? circle(center, tier.liquid.radius).map(([u, v]) => project([u, v, z + BUCKET.floor + tier.liquid.level])) : null,
      body: cylinderFaces(project, [...center, z], shape.bottom + BUCKET.wall, BUCKET.floor + shape.depth, shape.top + BUCKET.wall).sides,
      rim: extrusionFaces(project, [circle(center, shape.top + BUCKET.wall + BUCKET.lip), circle(center, shape.top)], rimBase, BUCKET.rim),
      stream,
    };
  });
  return { ground, steps, buckets, spout };
}

const scenePoints = (built) => [
  ...built.ground,
  ...built.steps.flatMap(({ faces }) => [...faces.top, ...faces.sides.flatMap((side) => side.points)]),
  ...built.buckets.flatMap((bucket) => [
    ...bucket.body.flatMap((side) => side.points), ...bucket.rim.top, ...bucket.rim.sides.flatMap((side) => side.points), ...(bucket.stream?.points ?? []),
  ]),
  ...built.spout.top, ...built.spout.sides.flatMap((side) => side.points),
];

export function layoutCascadingBuckets({ sourceLabel, total, unit, buckets, remainingLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const flow = cascade({ total, buckets, remainingLabel });
  const largest = Math.max(total, ...buckets.map((bucket) => bucket.capacity));
  const format = amountFormatter([total, ...flow.flatMap((tier) => [tier.capacity, tier.received])], undefined, localize.language);

  const blocks = flow.map((tier) => {
    const status = tierStatus(tier, localize);
    const title = wrapLines(tier.label, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const amount = measureLines([tier.residual ? format(tier.received) : localize("{0} of {1}", [format(tier.received), format(tier.capacity)])], { style: TYPE_SCALE.bodyStrong, measureText });
    const note = measureLines([status.text], { style: TYPE_SCALE.small, measureText });
    return {
      title, amount, note, ends: status.ends,
      width: Math.ceil(Math.max(title.width, amount.width, note.width)),
      height: title.height + LABEL.lineGap + amount.height + LABEL.lineGap + note.height,
    };
  });
  const labelHeight = Math.max(...blocks.map((block) => block.height));
  const labelWidth = Math.max(...blocks.map((block) => block.width));

  const outerSpan = 2 * SQRT2 * (BUCKET.radius + BUCKET.wall + BUCKET.lip);
  const pitch = Math.ceil(Math.max(outerSpan + SHELF.gap, (labelWidth + 2 * LABEL.pad) / (Math.cos(TURN_RADIANS) * VIEW.unitX)));
  const depth = Math.ceil(outerSpan + 2 * SHELF.margin);
  const slope = pitch * Math.sin(TURN_RADIANS) * VIEW.unitY;
  const base = Math.ceil((2 * LABEL.pad + labelHeight + slope) / VIEW.unitZ);

  const shaped = flow.map((tier) => {
    const shape = bucketShape(tier.capacity, largest);
    return { ...tier, shape, liquid: liquidLevel(shape, tier.received / tier.capacity) };
  });
  const tiers = shaped.reduceRight((placed, tier) => {
    const next = placed[0];
    const shelf = next ? Math.ceil(Math.max(next.shelf + SHELF.rise, next.shelf + next.shape.height + SHELF.drop - tier.shape.height)) : base;
    return [{ ...tier, shelf }, ...placed];
  }, []);
  const plan = { pitch, depth, tiers, total, halfWidth: (amount) => (STREAM.width / 2) * (amount / total) };

  const card = {
    title: wrapLines(sourceLabel, { style: style.title, maxWidth: SOURCE.width, wordCap: Infinity, measureText }),
    amount: measureLines([format(total)], { style: TYPE_SCALE.bodyStrong, measureText }),
    note: measureLines([localize("In {0} · volumes to scale", [unit])], { style: TYPE_SCALE.small, measureText }),
  };
  card.width = evenCeil(Math.max(card.title.width, card.amount.width, card.note.width) + 2 * SOURCE.padX);
  card.height = evenCeil(card.title.height + LABEL.lineGap + card.amount.height + LABEL.lineGap + card.note.height + 2 * SOURCE.padY);

  const cardAt = (built) => {
    const [x, y] = [built.spout.top.reduce((sum, [px]) => sum + px, 0) / built.spout.top.length, Math.min(...built.spout.top.map(([, py]) => py))];
    return { x: roundCoordinate(x - card.width / 2), y: roundCoordinate(y + SOURCE.overlap - card.height) };
  };
  const draft = scene(isometricProjection({ x: 0, y: 0, ...VIEW }), plan);
  const draftCard = cardAt(draft);
  const points = [...scenePoints(draft), [draftCard.x, draftCard.y], [draftCard.x + card.width, draftCard.y + card.height]];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  const built = scene(isometricProjection({ x: roundCoordinate(padding - minX), y: roundCoordinate(padding - minY), ...VIEW }), plan);
  const placedCard = cardAt(built);

  return {
    width: evenCeil(maxX - minX + 2 * padding),
    height: evenCeil(maxY - minY + 2 * padding),
    ...built,
    card: { ...card, ...placedCard },
    labels: built.steps.map((step, index) => {
      const block = blocks[index], top = step.label.y;
      return { ...block, x: step.label.x, titleY: top, amountY: top + block.title.height + LABEL.lineGap, noteY: top + block.title.height + LABEL.lineGap * 2 + block.amount.height };
    }),
  };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

export function CascadingBucketsBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const shelf = mixHex(colors.rule, colors.surface, TONE.shelf);
  const bucket = mixHex(colors.rule, colors.muted, TONE.bucket);
  const inside = mixHex(prismFaceFills(bucket, theme).right, colors.strong, TONE.inside);
  const water = mixHex(accent, colors.surface, TONE.water);
  const waterEdge = mixHex(accent, colors.strong, TONE.waterEdge);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { card } = layout;
  return <g>
    <SolidShadow points={layout.ground} kind="contact" />
    {layout.steps.map((step, index) => <StyleSolid key={index} faces={step.faces} color={shelf} treatment={paint} />)}
    {layout.labels.map((label, index) => <g key={index}>
      <TextLines textLines={label.title} x={label.x} y={label.titleY} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={label.amount} x={label.x} y={label.amountY} anchor="middle" textColor={label.ends ? accentShade(accent, theme) : colors.body} />
      <TextLines textLines={label.note} x={label.x} y={label.noteY} anchor="middle" textColor={label.ends ? accentShade(accent, theme) : colors.muted} />
    </g>)}
    {layout.buckets.map((item, index) => <SolidShadow key={index} points={item.shadow} kind="contact" />)}
    {layout.buckets.map((item, index) => <g key={index}>
      <polygon points={pointList(item.opening)} fill={inside} />
      <polygon points={pointList(item.bottom)} fill={mixHex(inside, colors.strong, TONE.inside)} />
      {item.liquid && <polygon points={pointList(item.liquid)} fill={water} stroke={waterEdge} strokeOpacity={0.35} strokeWidth={1} />}
      {item.stream && <g>
        <polygon points={pointList(item.stream.points)} fill={water} stroke={waterEdge} strokeOpacity={0.3} strokeWidth={1} strokeLinejoin="round" />
        {item.stream.highlight && <polyline points={pointList(item.stream.highlight)} fill="none" stroke={colors.surface} strokeOpacity={0.7} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />}
        {item.stream.ripple && <polygon points={pointList(item.stream.ripple)} fill="none" stroke={colors.surface} strokeOpacity={0.7} strokeWidth={1.25} />}
      </g>}
      {item.body.map((side, sideIndex) => <StyleShape key={sideIndex} points={side.points} color={prismFaceFills(bucket, theme).left} treatment={paint} radius={0} light="round" />)}
      <StyleSolid faces={item.rim} color={bucket} treatment={paint} />
    </g>)}
    <StyleSolid faces={layout.spout} color={bucket} treatment={paint} />
    <Surface x={card.x} y={card.y} width={card.width} height={card.height} />
    <TextLines textLines={card.title} x={card.x + card.width / 2} y={card.y + SOURCE.padY} anchor="middle" textColor={colors.strong} />
    <TextLines textLines={card.amount} x={card.x + card.width / 2} y={card.y + SOURCE.padY + card.title.height + LABEL.lineGap} anchor="middle" textColor={accentShade(accent, theme)} />
    <TextLines textLines={card.note} x={card.x + card.width / 2} y={card.y + SOURCE.padY + card.title.height + card.amount.height + LABEL.lineGap * 2} anchor="middle" textColor={colors.muted} />
  </g>;
}
