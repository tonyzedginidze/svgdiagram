import React from "react";
import {
  englishLabels,
  Connector, SOLID_FACE_RADIUS, StyleShape, TYPE_SCALE, TextLines, accentShade, amountFormatter, evenCeil, extrudedWalls, measureLines, mixHex, offsetBand,
  prismFaceFills, roundCoordinate, scopedId, styleGeometry, styleText, unionParts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The cone lies along u (left to right); the view looks at it from the front, above and the mouth's side: a unit of
// depth v moves alongX right and drop down the page, a unit of height z moves rise up, and drop² + rise² = 1 so a
// ring's page height equals its diameter.
const VIEW = Object.freeze({ alongX: 0.4, drop: 0.3 });
const RISE = Math.sqrt(1 - VIEW.drop ** 2);
// The largest stage's ring is diameter px across; each stage's collar stands collar px proud of the wall and is length
// px long; circles are sampled at segments points; the wall is the accent mixed tint toward the surface.
const CONE = Object.freeze({ diameter: 180, collar: 6, length: 12, segments: 48, tint: 0.55 });
// Round holes of radius px pierce the wall in columns about spacing px apart along it and around it, only where the wall
// faces the viewer at least facing, kept margin of a section from its collars and clear px from an entry slot.
const PERFORATION = Object.freeze({ radius: 4, spacing: 24, minRows: 6, facing: 0.35, margin: 0.12, clear: 5, samples: 12 });
// Arrowheads are head px long and wing px wider than their band each side; bands have thickness px of wall up and
// right. An inflow enters a slot at entry degrees above the front of the wall, slot px longer than its head each side
// and squash as tall around the wall, its tip dip of the slot's half height past the slot's center; it starts lean of
// the pitch upstream. Every arrow runs at least run px in the open, its centerline sampled samples times.
const FLOW = Object.freeze({ head: 14, wing: 5, thickness: 4, entry: 55, slot: 3, squash: 0.45, dip: 0.5, lean: 0.15, run: 46, samples: 20 });
// Stage text wraps at stage px, flow text at flow px; labels stand gap px from what they label, lines lineGap apart,
// neighbours at least spread apart; stations stand at least pitch px apart.
const LABEL = Object.freeze({ stage: 120, flow: 150, gap: 8, lineGap: 2, spread: 14, pitch: 170 });
// The scale key sits gap px below the drawing; its bar is a round count at most bar px long, with tick px end ticks and
// its text textGap px after it.
const KEY = Object.freeze({ gap: 20, bar: 60, tick: 8, textGap: 8 });

const project = ([u, v, z]) => [u + VIEW.alongX * v, VIEW.drop * v - RISE * z];
const VIEWER = (() => {
  const toward = [-VIEW.alongX, 1, VIEW.drop / RISE], length = Math.hypot(...toward);
  return toward.map((part) => part / length);
})();

const ring = (u, radius) => Array.from({ length: CONE.segments }, (_, index) => {
  const angle = (index * 2 * Math.PI) / CONE.segments;
  return project([u, radius * Math.cos(angle), radius * Math.sin(angle)]);
});

// The page outline of a frustum between two rings: the union of both rings and every strip of wall between them.
function frustum(uA, radiusA, uB, radiusB) {
  const a = ring(uA, radiusA), b = ring(uB, radiusB);
  const strips = a.map((point, index) => [point, a[(index + 1) % a.length], b[(index + 1) % b.length], b[index]]);
  return unionParts([a, b, ...strips])[0][0];
}

// A circle of radius (and radius * squash around the wall) on the wall at [u, angle] of a wall with radius and slope.
function wallPatch(u, radius, slope, angle, size, squash, samples) {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const along = [1, slope * cos, slope * sin], alongLength = Math.hypot(...along);
  const center = [u, radius * cos, radius * sin];
  return Array.from({ length: samples }, (_, index) => {
    const turn = (index * 2 * Math.PI) / samples, a = Math.cos(turn) * size / alongLength, b = Math.sin(turn) * size * squash;
    return project([center[0] + a * along[0], center[1] + a * along[1] - b * sin, center[2] + a * along[2] + b * cos]);
  });
}

const facing = (slope, angle) => (-slope * VIEWER[0] + Math.cos(angle) * VIEWER[1] + Math.sin(angle) * VIEWER[2]) / Math.hypot(1, slope);

// A downward arrow polygon: a band of width along the centerline, then a head from its last point to tip.
function arrowOutline(centerline, width, tip) {
  const band = offsetBand(centerline, width / 2), [baseX, baseY] = centerline.at(-1), reach = width / 2 + FLOW.wing;
  return [...band.left, [roundCoordinate(baseX + reach), baseY], tip, [roundCoordinate(baseX - reach), baseY], ...[...band.right].reverse()];
}

function curve(from, to) {
  const middle = (to[1] - from[1]) / 2;
  const controls = [from, [from[0], from[1] + middle], [to[0], to[1] - middle], to];
  return Array.from({ length: FLOW.samples + 1 }, (_, index) => {
    const t = index / FLOW.samples, s = 1 - t;
    const weights = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
    return [0, 1].map((axis) => roundCoordinate(controls.reduce((sum, point, at) => sum + weights[at] * point[axis], 0)));
  });
}

const textBlock = (blocks) => ({
  blocks, width: Math.ceil(Math.max(...blocks.map((block) => block.width))),
  height: blocks.reduce((sum, block) => sum + block.height, 0) + LABEL.lineGap * (blocks.length - 1),
});

export function layoutPorousConeFunnel({ unit, stages, inflows, outflows }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const largest = Math.max(...stages.map((stage) => stage.count)), scale = CONE.diameter / largest;
  const counted = localize.countedUnit(unit);
  const countOptions = counted.first ? { prefix: counted.text + " " } : { suffix: unit };
  const formatCount = amountFormatter(stages.map((stage) => stage.count), countOptions, localize.language);
  const formatFlow = amountFormatter([...inflows, ...outflows].map((flow) => flow.count), undefined, localize.language);
  const indexOf = (flow) => stages.findIndex((stage) => stage.title === flow.stage);
  const radii = stages.map((stage) => (stage.count * scale) / 2), collars = radii.map((radius) => radius + CONE.collar);
  const widthOf = (flow) => flow.count * scale;

  const stageTexts = stages.map((stage) => textBlock([
    wrapLines(stage.title, { style: style.title, maxWidth: LABEL.stage, wordCap: Infinity, measureText }),
    measureLines([formatCount(stage.count)], { style: TYPE_SCALE.bodyStrong, measureText }),
  ]));
  const flowText = (flow, sign, amountFirst) => {
    const amount = measureLines([`${sign}${formatFlow(flow.count)}`], { style: TYPE_SCALE.bodyStrong, measureText });
    const label = wrapLines(flow.label, { style: TYPE_SCALE.small, maxWidth: LABEL.flow, wordCap: Infinity, measureText });
    return textBlock(amountFirst ? [amount, label] : [label, amount]);
  };
  const inTexts = inflows.map((flow) => flowText(flow, "+", false)), outTexts = outflows.map((flow) => flowText(flow, "−", true));

  const maxCollar = Math.max(...collars), collarReach = CONE.length / 2 + VIEW.alongX * maxCollar;
  const slotHalf = (flow) => widthOf(flow) / 2 + FLOW.wing + FLOW.slot;
  const widestOut = Math.max(...outflows.map(widthOf)), widestIn = Math.max(0, ...inflows.map(widthOf));
  const pitch = evenCeil(Math.max(
    LABEL.pitch,
    ...stageTexts.map((text) => text.width + LABEL.spread),
    ...inTexts.map((text) => text.width + LABEL.spread),
    ...outTexts.map((text) => text.width + LABEL.spread),
    ...stageTexts.map((text) => text.width + widestOut + 2 * LABEL.gap),
    ...inflows.map((flow) => 2 * (collarReach + slotHalf(flow) + LABEL.gap)),
    2 * (collarReach + widestOut / 2 + LABEL.gap),
    (collarReach + widestIn / 2 + LABEL.gap) / (0.5 - FLOW.lean),
  ));
  const stationAt = (index) => index * pitch;
  const half = CONE.length / 2;

  const sections = stages.slice(0, -1).map((_, index) => {
    const slope = (radii[index + 1] - radii[index]) / pitch;
    const uA = stationAt(index) + half, uB = stationAt(index + 1) - half;
    const radiusAt = (u) => radii[index] + slope * (u - stationAt(index));
    const middle = (stationAt(index) + stationAt(index + 1)) / 2;
    return { index, slope, uA, uB, radiusAt, middle, outline: frustum(uA, radiusAt(uA), uB, radiusAt(uB)) };
  });

  const entries = inflows.map((flow, order) => {
    const section = sections[indexOf(flow)], angle = (FLOW.entry * Math.PI) / 180, width = widthOf(flow);
    const slot = wallPatch(section.middle, section.radiusAt(section.middle), section.slope, angle, slotHalf(flow), FLOW.squash, CONE.segments / 2);
    const center = project([section.middle, section.radiusAt(section.middle) * Math.cos(angle), section.radiusAt(section.middle) * Math.sin(angle)]);
    const ys = slot.map(([, y]) => y), halfHeight = (Math.max(...ys) - Math.min(...ys)) / 2;
    const tip = [roundCoordinate(center[0]), roundCoordinate(center[1] + FLOW.dip * halfHeight)];
    return { order, section, slot, tip, width, box: { x: center[0], y: center[1], halfX: slotHalf(flow), halfY: halfHeight } };
  });

  const holes = sections.flatMap((section) => {
    const length = section.uB - section.uA, columns = Math.max(1, Math.floor((length * (1 - 2 * PERFORATION.margin)) / PERFORATION.spacing));
    return Array.from({ length: columns }, (_, column) => {
      const u = section.uA + length * (PERFORATION.margin + ((1 - 2 * PERFORATION.margin) * (column + 0.5)) / columns), radius = section.radiusAt(u);
      const rows = Math.max(PERFORATION.minRows, Math.round((2 * Math.PI * radius) / PERFORATION.spacing));
      return Array.from({ length: rows }, (_, row) => ((row + (column % 2) / 2) * 2 * Math.PI) / rows)
        .filter((angle) => facing(section.slope, angle) >= PERFORATION.facing)
        .map((angle) => ({ section: section.index, center: project([u, radius * Math.cos(angle), radius * Math.sin(angle)]), points: wallPatch(u, radius, section.slope, angle, PERFORATION.radius, 1, PERFORATION.samples) }));
    }).flat().filter((hole) => entries.every(({ box }) => Math.abs(hole.center[0] - box.x) > box.halfX + PERFORATION.radius + PERFORATION.clear
      || Math.abs(hole.center[1] - box.y) > box.halfY + PERFORATION.radius + PERFORATION.clear));
  });

  const collarParts = stages.map((_, index) => ({
    index,
    side: frustum(stationAt(index) - half, collars[index], stationAt(index) + half, collars[index]),
    face: ring(stationAt(index) - half, collars[index]),
  }));
  const mouth = ring(stationAt(0) - half, radii[0]);

  const stageLabels = stages.map((_, index) => {
    const text = stageTexts[index];
    return { index, text, x: stationAt(index) + VIEW.alongX * VIEW.drop * collars[index], y: collars[index] + LABEL.gap };
  });
  const stageBottom = Math.max(...stageLabels.map((label) => label.y + label.text.height));

  const inStart = Math.min(-maxCollar, ...entries.map((entry) => entry.tip[1] - FLOW.head - FLOW.run));
  const arrowsIn = entries.map((entry) => {
    const base = [entry.tip[0], entry.tip[1] - FLOW.head], start = [roundCoordinate(entry.section.middle - FLOW.lean * pitch), roundCoordinate(inStart)];
    const outline = arrowOutline(curve(start, base), entry.width, entry.tip);
    const xs = entry.slot.map(([x]) => x), left = xs.indexOf(Math.min(...xs)), right = xs.indexOf(Math.max(...xs));
    const lowerFirst = entry.slot[(left + 1) % entry.slot.length][1] > entry.slot[(left - 1 + entry.slot.length) % entry.slot.length][1];
    const lip = [];
    for (let step = 0, at = left; step <= entry.slot.length; step++, at = (at + (lowerFirst ? 1 : -1) + entry.slot.length) % entry.slot.length) {
      lip.push(entry.slot[at]);
      if (at === right) break;
    }
    const reach = Math.max(...outline.map(([x]) => Math.abs(x - entry.tip[0]))) + LABEL.gap, top = inStart - LABEL.gap;
    const clip = [...lip, [lip.at(-1)[0] + reach, lip.at(-1)[1]], [lip.at(-1)[0] + reach, top], [lip[0][0] - reach, top], [lip[0][0] - reach, lip[0][1]]];
    const text = inTexts[entry.order];
    return { ...entry, outline, clip, label: { text, x: start[0], y: inStart - LABEL.gap - text.height } };
  });

  const outTip = Math.max(stageBottom + LABEL.gap + FLOW.head, ...outflows.map((flow) => sections[indexOf(flow)].radiusAt(sections[indexOf(flow)].middle) + FLOW.run));
  const arrowsOut = outflows.map((flow, order) => {
    const section = sections[indexOf(flow)], x = roundCoordinate(section.middle), text = outTexts[order];
    const outline = arrowOutline([[x, 0], [x, roundCoordinate(outTip - FLOW.head)]], widthOf(flow), [x, roundCoordinate(outTip)]);
    return { order, outline, label: { text, x, y: outTip + LABEL.gap } };
  });

  const keyCount = [1, 2, 5].flatMap((step) => Array.from({ length: 16 }, (_, power) => step * 10 ** power))
    .filter((count) => count * scale <= KEY.bar).reduce((best, count) => Math.max(best, count), 0);

  const labelBox = ({ text, x, y }) => [[x - text.width / 2, y], [x + text.width / 2, y + text.height]];
  const points = [
    ...sections.flatMap((section) => section.outline), ...collarParts.flatMap((collar) => collar.side),
    ...arrowsIn.flatMap((arrow) => arrow.outline), ...arrowsOut.flatMap((arrow) => arrow.outline.map(([x, y]) => [x + FLOW.thickness, y - FLOW.thickness])),
    ...arrowsOut.flatMap((arrow) => arrow.outline),
    ...[...stageLabels, ...arrowsIn.map((arrow) => arrow.label), ...arrowsOut.map((arrow) => arrow.label)].flatMap(labelBox),
  ];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y)), maxY = Math.max(...points.map(([, y]) => y));
  const dx = padding - minX, dy = padding - minY;
  const at = ([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)];
  const shiftLabel = (label) => ({ ...label, x: roundCoordinate(label.x + dx), y: roundCoordinate(label.y + dy) });
  const keyY = roundCoordinate(maxY + dy + KEY.gap), keyBar = keyCount * scale;
  const right = Math.max(...points.map(([x]) => x)) + dx;
  const keyRemainder = right - padding - keyBar - KEY.textGap;
  const keyText = wrapLines(localize("{0} · collar diameters and arrow widths to one scale · even stage spacing shows order only", [formatCount(keyCount)]), {
    style: TYPE_SCALE.small, maxWidth: keyRemainder - LABEL.gap, wordCap: Infinity, measureText,
  });

  return {
    width: evenCeil(Math.max(right, padding + keyBar + KEY.textGap + keyText.width) + padding),
    height: evenCeil(keyY + Math.max(KEY.tick, keyText.height) + padding),
    outflows: arrowsOut.map((arrow) => ({ order: arrow.order, outline: arrow.outline.map(at), label: shiftLabel(arrow.label) })),
    sections: sections.map((section) => ({ index: section.index, outline: section.outline.map(at) })),
    holes: holes.map((hole) => ({ section: hole.section, points: hole.points.map(at) })),
    collars: collarParts.map((collar) => ({ index: collar.index, side: collar.side.map(at), face: collar.face.map(at) })),
    mouth: mouth.map(at),
    inflows: arrowsIn.map((arrow) => ({ order: arrow.order, outline: arrow.outline.map(at), slot: arrow.slot.map(at), clip: arrow.clip.map(at), label: shiftLabel(arrow.label) })),
    stageLabels: stageLabels.map(shiftLabel),
    key: { x: padding, y: keyY, bar: roundCoordinate(keyBar), text: keyText },
  };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

function DimensionalArrow({ outline, color, paint }) {
  const fills = prismFaceFills(color, useTheme());
  const walls = extrudedWalls(outline, [FLOW.thickness, -FLOW.thickness]);
  return <g>
    {walls.map((wall, index) => <StyleShape key={index} points={wall.points} color={wall.facing === "top" ? fills.top : fills.right} treatment={paint} radius={0} />)}
    <StyleShape points={outline} color={fills.left} treatment={paint} radius={0} />
  </g>;
}

function LabelBlock({ label, colors }) {
  let y = label.y;
  return <g>
    {label.text.blocks.map((block, index) => {
      const top = y;
      y += block.height + LABEL.lineGap;
      return <TextLines key={index} textLines={block} x={label.x} y={top} anchor="middle" textColor={colors[index]} />;
    })}
  </g>;
}

export function PorousConeFunnelBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const wall = mixHex(accent, theme.colors.surface, CONE.tint), collarFills = prismFaceFills(accent, theme);
  const shade = accentShade(accent, theme), opening = mixHex(shade, wall, 0.25);
  const leaving = theme.colors.muted;
  const order = [...layout.collars].reverse();
  return <g>
    {layout.outflows.map((arrow) => <DimensionalArrow key={arrow.order} outline={arrow.outline} color={leaving} paint={paint} />)}
    {order.map((collar) => {
      const section = layout.sections[collar.index];
      return <g key={collar.index}>
        {section && <StyleShape points={section.outline} color={wall} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />}
        {section && layout.holes.filter((hole) => hole.section === collar.index).map((hole, index) => <polygon key={index} points={pointList(hole.points)} fill={shade} />)}
        <StyleShape points={collar.side} color={collarFills.left} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />
        <StyleShape points={collar.face} color={collarFills.top} treatment={paint} radius={SOLID_FACE_RADIUS} />
      </g>;
    })}
    <polygon points={pointList(layout.mouth)} fill={opening} />
    {layout.inflows.map((arrow) => {
      const id = scopedId("porous-inflow-clip", arrow.clip.flat());
      return <g key={arrow.order}>
        <polygon points={pointList(arrow.slot)} fill={shade} />
        <defs><clipPath id={id}><polygon points={pointList(arrow.clip)} /></clipPath></defs>
        <g clipPath={`url(#${id})`}><DimensionalArrow outline={arrow.outline} color={accent} paint={paint} /></g>
      </g>;
    })}
    {layout.stageLabels.map((label) => <LabelBlock key={label.index} label={label} colors={[theme.colors.strong, shade]} />)}
    {layout.inflows.map((arrow) => <LabelBlock key={arrow.order} label={arrow.label} colors={[theme.colors.body, shade]} />)}
    {layout.outflows.map((arrow) => <LabelBlock key={arrow.order} label={arrow.label} colors={[theme.colors.strong, theme.colors.body]} />)}
    <g>
      <Connector x1={layout.key.x} y1={layout.key.y + KEY.tick / 2} x2={layout.key.x + layout.key.bar} y2={layout.key.y + KEY.tick / 2} color={theme.colors.muted} lineWidth={1.5} />
      <Connector x1={layout.key.x} y1={layout.key.y} x2={layout.key.x} y2={layout.key.y + KEY.tick} color={theme.colors.muted} lineWidth={1.5} />
      <Connector x1={layout.key.x + layout.key.bar} y1={layout.key.y} x2={layout.key.x + layout.key.bar} y2={layout.key.y + KEY.tick} color={theme.colors.muted} lineWidth={1.5} />
      <TextLines textLines={layout.key.text} x={layout.key.x + layout.key.bar + KEY.textGap} y={layout.key.y + KEY.tick / 2 - layout.key.text.height / 2} textColor={theme.colors.muted} />
    </g>
  </g>;
}
