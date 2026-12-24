import React from "react";
import {
  englishLabels,
  CONNECTOR_LABEL, Connector, LegendItem, STATUS_TONES, StyleSolid, Surface, TYPE_SCALE, TextLines, TitleBlock, amountFormatter, boxFaces, evenCeil, extrusionFaces,
  measureLegendItem, mixHex, roundCoordinate, spreadLabels, styleGeometry, styleText, sumAmounts, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The oblique view: page x moves left and page y down per unit of depth (v) toward the viewer; z rises straight up.
const VIEW = Object.freeze({ slant: 0.45, rise: 0.55 });
// The river's length across (u, the time scale from now to the deadline), how far the stones' path recedes from the
// near bank to the far one, the open water kept around the stones, and the water slab's visible thickness.
const RIVER = Object.freeze({ length: 600, drift: 80, margin: 18, depth: 14 });
// Stones: height above the water, the largest stone's radius cap, the smallest radius drawn, clearance between stones
// and from the banks, footprint depth along the river as a share of width, outline samples, how far the irregular outline reaches past
// its mean radius, and the ripple ring around each stone's waterline.
const STONE = Object.freeze({ height: 16, maxRadius: 48, minRadius: 11, clearance: 14, aspect: 1.3, samples: 40, reach: 1.12, ripple: 7 });
// Banks: height above the water, narrowest width, the padding around their names, and their names' widest line.
const BANK = Object.freeze({ height: 24, minWidth: 116, padX: 14, padY: 12, textWidth: 150 });
// A hop arc bulges by this share of its chord, at most maxSag pixels.
const HOP = Object.freeze({ sag: 0.32, maxSag: 44, samples: 16 });
// The crack across a flagged stone: its share of the stone's width, zigzag depth, and widest half-width.
const CRACK = Object.freeze({ span: 0.82, zig: 0.2, width: 2.4, steps: 7 });
// Ruler ticks along the water's front edge: candidate steps in time units, the narrowest spacing, and tick lengths as
// shares of the slab's thickness.
const RULER = Object.freeze({ steps: [1, 2, 5, 10, 20], minGap: 10, minor: 0.4, major: 1 });
const LABEL = Object.freeze({ maxWidth: 128, gap: 14, top: 22, leader: 4 });
const LEGEND = Object.freeze({ maxWidth: 180, gap: 20, below: 22 });
const NOTE = Object.freeze({ top: 18, maxWidth: 620 });

const pathV = (u) => -(u / RIVER.length) * RIVER.drift;

// Each stone's half-width across the river: top areas share one scale (half-width by the square root of the value), as
// large as the tightest gap across the river between neighboring stones, or a stone and a bank, allows, so stones never
// touch. crowded is the first stone too small to draw, or -1.
export function stoneRadii(milestones, deadline) {
  const scale = RIVER.length / deadline;
  const centers = milestones.map((milestone) => [milestone.time * scale, pathV(milestone.time * scale)]);
  const largest = Math.max(...milestones.map((milestone) => milestone.value));
  const shares = milestones.map((milestone) => Math.sqrt(milestone.value / largest));
  const room = [
    (centers[0][0] - STONE.clearance) / (STONE.reach * shares[0]),
    (RIVER.length - centers.at(-1)[0] - STONE.clearance) / (STONE.reach * shares.at(-1)),
    ...centers.slice(1).map((center, index) => {
      return (center[0] - centers[index][0] - STONE.clearance) / (STONE.reach * (shares[index] + shares[index + 1]));
    }),
  ];
  const radius = Math.min(STONE.maxRadius, ...room);
  const radii = shares.map((share) => share * radius);
  return { centers, radii, crowded: radii.findIndex((r) => !(r >= STONE.minRadius)) };
}

const ringArea = (ring) => Math.abs(ring.reduce((sum, [u, v], index) => {
  const [nextU, nextV] = ring[(index + 1) % ring.length];
  return sum + u * nextV - nextU * v;
}, 0)) / 2;

// An irregular stone outline around [u, v] whose area is exactly that of the ellipse of radius r and STONE.aspect.
function stoneRing([u, v], r, index) {
  const phase = 1.3 + index * 2.1;
  const raw = Array.from({ length: STONE.samples }, (_, step) => {
    const angle = (step / STONE.samples) * 2 * Math.PI;
    const wobble = 1 + 0.07 * Math.sin(3 * angle + phase) + 0.04 * Math.sin(5 * angle + 2 * phase);
    return [wobble * Math.cos(angle), STONE.aspect * wobble * Math.sin(angle)];
  });
  const fit = r * Math.sqrt((Math.PI * STONE.aspect) / ringArea(raw));
  return raw.map(([du, dv]) => [u + du * fit, v + dv * fit]);
}

const grownRing = (ring, [u, v], by) => ring.map(([pu, pv]) => {
  const length = Math.hypot(pu - u, pv - v);
  return [pu + ((pu - u) / length) * by, pv + ((pv - v) / length) * by];
});

function crackPolygon([u, v], r) {
  const points = Array.from({ length: CRACK.steps + 1 }, (_, step) => {
    const t = step / CRACK.steps;
    const along = u + (t - 0.5) * 2 * r * CRACK.span;
    const zig = (step % 2 ? 1 : -1) * CRACK.zig * STONE.aspect * r * Math.sin(Math.PI * t);
    return { along, center: v + zig, half: CRACK.width * Math.sin(Math.PI * t) + 0.2 };
  });
  return [
    ...points.map(({ along, center, half }) => [along, center - half]),
    ...[...points].reverse().map(({ along, center, half }) => [along, center + half]),
  ];
}

const viewAt = (x, y) => ([u, v, z]) => [roundCoordinate(x + u - VIEW.slant * v), roundCoordinate(y + VIEW.rise * v - z)];

// A clockwise circular hop from a to b bulging upward, as the Connector's arc, with its page bounds. Hops are painted
// under the stones, so each rises from behind one stone and lands behind the next.
function hopArc([ax, ay], [bx, by], label) {
  const dx = bx - ax, dy = by - ay, chord = Math.hypot(dx, dy);
  const sag = Math.min(HOP.maxSag, HOP.sag * chord);
  const normal = [dy / chord, -dx / chord];
  const apex = [(ax + bx) / 2 + normal[0] * sag, (ay + by) / 2 + normal[1] * sag];
  const radius = (chord * chord / 4 + sag * sag) / (2 * sag);
  const cx = apex[0] - normal[0] * radius, cy = apex[1] - normal[1] * radius;
  const angle = (x, y) => (Math.atan2(x - cx, -(y - cy)) * 180) / Math.PI;
  const arc = { cx: roundCoordinate(cx), cy: roundCoordinate(cy), radius: roundCoordinate(radius), start: roundCoordinate(angle(ax, ay)), end: roundCoordinate(angle(bx, by)) };
  const points = Array.from({ length: HOP.samples + 1 }, (_, step) => {
    const at = ((arc.start + ((arc.end - arc.start) * step) / HOP.samples) * Math.PI) / 180;
    return [cx + radius * Math.sin(at), cy - radius * Math.cos(at)];
  });
  const middle = ((arc.start + arc.end) / 2 * Math.PI) / 180;
  const [mx, my] = [cx + radius * Math.sin(middle), cy - radius * Math.cos(middle)];
  const halfWidth = label.width / 2 + CONNECTOR_LABEL.paddingX, halfHeight = label.height / 2 + CONNECTOR_LABEL.paddingY;
  return { arc, label, bounds: [...points, [mx - halfWidth, my - halfHeight], [mx + halfWidth, my + halfHeight]] };
}

function scene(project, { centers, radii, rings, banks, vBack, vFront, ticks, scale, milestones }) {
  const width = vFront - vBack;
  const stones = rings.map((ring, index) => ({
    faces: extrusionFaces(project, [ring], 0, STONE.height),
    ripple: grownRing(ring, centers[index], STONE.ripple).map(([u, v]) => project([u, v, 0])),
    crack: milestones[index].flagged ? crackPolygon(centers[index], radii[index]).map(([u, v]) => project([u, v, STONE.height])) : null,
    leaderFrom: project([centers[index][0], Math.max(...ring.map(([, v]) => v)), 0]),
    top: project([...centers[index], STONE.height]),
  }));
  const bandAt = (from, to) => [[0, from, 0], [RIVER.length, from, 0], [RIVER.length, to, 0], [0, to, 0]].map(project);
  return {
    water: (({ top, left }) => ({ top, left }))(boxFaces(project, [0, vBack, -RIVER.depth], [RIVER.length, width, RIVER.depth])),
    bands: [bandAt(vBack, vBack + width * 0.3), bandAt(vBack + width * 0.3, vBack + width * 0.42)],
    near: boxFaces(project, [-banks.near, vBack, -RIVER.depth], [banks.near, width, RIVER.depth + BANK.height]),
    far: boxFaces(project, [RIVER.length, vBack, -RIVER.depth], [banks.far, width, RIVER.depth + BANK.height]),
    nearCenter: project([-banks.near / 2, (vBack + vFront) / 2, BANK.height]),
    farCenter: project([RIVER.length + banks.far / 2, (vBack + vFront) / 2, BANK.height]),
    stones,
    hops: [project([0, pathV(0), BANK.height]), ...stones.map((stone) => stone.top), project([RIVER.length, pathV(RIVER.length), BANK.height])],
    ticks: ticks.map(({ time, major }) => [[time * scale, vFront, 0], [time * scale, vFront, -RIVER.depth * (major ? RULER.major : RULER.minor)]].map(project)),
  };
}

const boundsOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
  minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});
const facesPoints = (faces) => [faces.top, ...(faces.sides ? faces.sides.map((side) => side.points) : [faces.left, faces.right].filter(Boolean))].flat();

function scenePoints(solids, hops) {
  return [
    ...facesPoints(solids.water), ...facesPoints(solids.near), ...facesPoints(solids.far),
    ...solids.stones.flatMap((stone) => [...facesPoints(stone.faces), ...stone.ripple]),
    ...hops.flatMap((hop) => hop.bounds),
  ];
}

export function layoutSteppingStones(parameters, measureText, options, localize = englishLabels) {
  const { startLabel, endLabel, timeUnit, deadline, valueLabel, prefix, suffix, doneLabel, pendingLabel, flagLabel, milestones } = parameters;
  const { padding } = styleGeometry(options), style = styleText(options);
  const { centers, radii } = stoneRadii(milestones, deadline);
  const scale = RIVER.length / deadline;
  const times = [0, ...milestones.map((milestone) => milestone.time), deadline];
  const gaps = times.slice(1).map((time, index) => sumAmounts([time, -times[index]]));
  const formatTime = amountFormatter([...times, ...gaps], undefined, localize.language);
  const formatValue = amountFormatter(milestones.map((milestone) => milestone.value), { prefix, suffix }, localize.language);
  const rings = centers.map((center, index) => stoneRing(center, radii[index], index));

  const labels = milestones.map((milestone) => wrapTitleBlock(
    { eyebrow: `${timeUnit} ${formatTime(milestone.time)}`, title: milestone.label, description: `${valueLabel} ${formatValue(milestone.value)}` },
    { maxWidth: LABEL.maxWidth, wordCap: Infinity, measureText, style: { title: style.title } },
  ));
  const bankText = [[startLabel, 0], [endLabel, deadline]].map(([title, time]) => wrapTitleBlock(
    { eyebrow: `${timeUnit} ${formatTime(time)}`, title },
    { maxWidth: BANK.textWidth, wordCap: Infinity, measureText, style: { title: style.title } },
  ));
  const bankWidth = (block) => Math.max(BANK.minWidth, block.width + 2 * BANK.padX + (VIEW.slant * block.height) / VIEW.rise);
  const banks = { near: bankWidth(bankText[0]), far: bankWidth(bankText[1]) };

  const extent = rings.flatMap((ring) => ring.map(([, v]) => v));
  let vFront = Math.max(...extent, pathV(0)) + RIVER.margin;
  let vBack = Math.min(...extent, pathV(RIVER.length)) - RIVER.margin;
  const needed = (Math.max(...bankText.map((block) => block.height)) + 2 * BANK.padY) / VIEW.rise;
  if (vFront - vBack < needed) {
    const spare = (needed - (vFront - vBack)) / 2;
    vFront += spare;
    vBack -= spare;
  }

  const step = RULER.steps.find((candidate) => candidate * scale >= RULER.minGap) ?? RULER.steps.at(-1);
  const ticks = [
    ...Array.from({ length: Math.floor(deadline / step) + 1 }, (_, index) => ({ time: index * step, major: false })),
    ...times.map((time) => ({ time, major: true })),
  ];
  const geometry = { centers, radii, rings, banks, vBack, vFront, ticks, scale, milestones };
  const hopLabels = gaps.map((gap) => wrapLines(`+${formatTime(gap)}`, { style: TYPE_SCALE.smallStrong, maxWidth: 80, measureText }));
  const hopsAt = (solids) => hopLabels.map((label, index) => hopArc(solids.hops[index], solids.hops[index + 1], label));

  const legendItems = [
    { label: doneLabel, kind: "done", shape: "square" },
    { label: pendingLabel, kind: "pending", shape: "square" },
    ...(flagLabel ? [{ label: flagLabel, kind: "flag", shape: "line" }] : []),
  ].map((item) => ({ ...item, measured: measureLegendItem({ label: item.label }, { size: "sm", shape: item.shape, maxWidth: LEGEND.maxWidth, measureText }) }));
  const legendHeight = Math.max(...legendItems.map((item) => item.measured.height));

  const draftSolids = scene(viewAt(0, 0), geometry);
  const draft = boundsOf(scenePoints(draftSolids, hopsAt(draftSolids)));
  const labelLefts = spreadLabels(
    labels.map((label, index) => ({ center: draftSolids.stones[index].leaderFrom[0], height: label.width })),
    { top: -Infinity, gap: LABEL.gap },
  );
  const labelsLeft = Math.min(...labelLefts), labelsRight = Math.max(...labelLefts.map((left, index) => left + labels[index].width));
  const shiftX = padding - Math.min(draft.minX, labelsLeft);
  const shiftY = padding + legendHeight + LEGEND.below - draft.minY;

  const solids = scene(viewAt(shiftX, shiftY), geometry);
  const hops = hopsAt(solids);
  const sceneBounds = boundsOf(scenePoints(solids, hops));
  const labelsTop = sceneBounds.maxY + LABEL.top;
  const stoneLabels = labels.map((label, index) => ({
    label, x: roundCoordinate(labelLefts[index] + shiftX + label.width / 2), from: solids.stones[index].leaderFrom,
  }));
  const labelsBottom = labelsTop + Math.max(...labels.map((label) => label.height));
  const contentRight = Math.max(sceneBounds.maxX, labelsRight + shiftX);
  const note = wrapLines(localize("Each stone's top area shows {0} on one scale; its position across the river, and every hop, shows elapsed time on one scale. Stone outlines are schematic.", [valueLabel]), {
    style: TYPE_SCALE.small, maxWidth: Math.min(NOTE.maxWidth, contentRight - padding), measureText,
  });
  const noteY = labelsBottom + NOTE.top;

  let legendX = padding;
  const legend = legendItems.map((item) => {
    const placed = { ...item, x: legendX, y: padding };
    legendX += item.measured.width + LEGEND.gap;
    return placed;
  });

  return {
    width: evenCeil(Math.max(contentRight, legendX - LEGEND.gap) + padding),
    height: evenCeil(noteY + note.height + padding),
    solids, hops, reached: milestones.map((milestone) => milestone.checked), stoneLabels, labelsTop, legend,
    bankText: [{ block: bankText[0], at: solids.nearCenter }, { block: bankText[1], at: solids.farCenter }],
    note: { textLines: note, x: padding, y: noteY },
  };
}

const pointsText = (points) => points.map((point) => point.join(",")).join(" ");

export function SteppingStonesBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const water = mixHex(accent, colors.surface, 0.74);
  const deepWater = mixHex(water, accent, 0.12);
  const ripple = mixHex(water, colors.surface, 0.45);
  const reachedStone = mixHex(accent, colors.surface, 0.08);
  const aheadStone = mixHex(colors.surface, colors.muted, 0.34);
  const bank = mixHex(colors.edge, colors.muted, 0.22);
  const tick = mixHex(water, colors.strong, 0.35);
  const { solids, hops, reached } = layout;
  const swatch = { done: reachedStone, pending: aheadStone, flag: STATUS_TONES.negative };
  const bankLabel = ({ block, at }) => <TitleBlock titleBlock={block} x={at[0]} y={roundCoordinate(at[1] - block.height / 2)} anchor="middle" />;

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    {layout.legend.map((item) => <LegendItem key={item.kind} legendItem={item.measured} x={item.x} y={item.y} color={swatch[item.kind]} />)}

    <StyleSolid faces={solids.water} color={water} treatment={paint} />
    {solids.bands.map((band, index) => <polygon key={index} points={pointsText(band)} fill={index === 0 ? deepWater : ripple} opacity={index === 0 ? 1 : 0.6} />)}
    {solids.ticks.map(([from, to], index) => <line key={index} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={tick} strokeWidth={1} />)}
    <StyleSolid faces={solids.near} color={bank} treatment={paint} labels={{ top: bankLabel(layout.bankText[0]) }} />
    {solids.stones.map((stone, index) => <polygon key={index} points={pointsText(stone.ripple)} fill={ripple} />)}
    {hops.map((hop, index) => {
      const done = index < reached.length ? reached[index] : reached.every(Boolean);
      return <Connector key={index} route="arc" arc={hop.arc} label={hop.label} color={done ? reachedStone : undefined} lineWidth={done ? 2 : 1.5} dash={done ? undefined : "dashed"} cap="round" />;
    })}
    {solids.stones.map((stone, index) => <g key={index}>
      <StyleSolid faces={stone.faces} color={reached[index] ? reachedStone : aheadStone} treatment={paint} />
      {stone.crack && <polygon points={pointsText(stone.crack)} fill={STATUS_TONES.negative} />}
    </g>)}
    <StyleSolid faces={solids.far} color={bank} treatment={paint} labels={{ top: bankLabel(layout.bankText[1]) }} />


    {layout.stoneLabels.map((item, index) => <g key={index}>
      <Connector x1={item.from[0]} y1={item.from[1] + LABEL.leader} x2={item.x} y2={layout.labelsTop - LABEL.leader} lineWidth={1} />
      <TitleBlock titleBlock={item.label} x={item.x} y={layout.labelsTop} anchor="middle" />
    </g>)}
    <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} textColor={colors.muted} />
  </g>;
}
