import React from "react";
import {
  englishLabels,
  Connector, Marker, StyleSolid, Surface, TYPE_SCALE, TextFitError, TextLines, accentShade, amountFormatter, evenCeil, measureLines, mixHex, paletteColor, prismFaceFills,
  roundCoordinate, scopedId, styleGeometry, sumAmounts, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A cabinet view of the raft in cross-section: the front plane is true to scale, and each unit of depth behind it shifts
// the page dx right and dy up, so the deck's top, the water's surface and the pontoons' end caps show.
const VIEW = Object.freeze({ dx: 0.5, dy: 0.3 });
// The length, in px, all the floats' pontoons share between them: each pontoon's length is its share of it.
const RAFT = Object.freeze({ span: 500 });
// Pontoons: the cylinder's radius, the gap between neighbours along the raft, the sampling of its round section over
// half a turn, and the hoops' inset from each end and stroke width.
const PONTOON = Object.freeze({ radius: 40, gap: 16, samples: 24, hoopInset: 12, hoopWidth: 3 });
// The deck: its overhang past the end pontoons, its depth beyond the pontoons on each side, the plank pitch on its top,
// the text padding on its front face, the gap between a float's name and amount, and its least thickness.
const DECK = Object.freeze({ overhang: 12, margin: 8, plank: 24, padX: 8, padY: 6, lineGap: 1, minThickness: 30 });
// Iron weights: their depth, the chamfer that narrows the top on each side, the text padding on the front face and the
// gap between name and amount, and the least gap between neighbours when they span wider than the raft.
const WEIGHT = Object.freeze({ depth: 40, chamfer: 10, padX: 6, padY: 9, lineGap: 1, gap: 14 });
// Chains: the least length from a weight's eye to the raft, each link's pitch, width and stroke.
const CHAIN = Object.freeze({ length: 30, pitch: 7, width: 6, stroke: 2 });
// The lifting eye on each weight: its radius and stroke.
const EYE = Object.freeze({ radius: 6, stroke: 3 });
// The water: its depth behind the deck and in front of it, its reach past the outer parts on each side, the weights'
// clearance over the seabed and the seabed's thickness.
const BASIN = Object.freeze({ back: 14, front: 10, side: 14, clearance: 10, seabed: 6 });
// The draft staff: its depth, its gap from the raft and weights, tick length, padding, the quarter steps it marks and
// how far it rises past its highest mark.
const STAFF = Object.freeze({ depth: 10, gap: 16, tick: 7, pad: 5, step: 0.25, labelEvery: 2, headroom: 12 });
// The totals plate: its gap from the staff, padding, the swatch size, and the gaps between rows and columns.
const PLATE = Object.freeze({ gap: 20, pad: 10, swatch: 10, rowGap: 5, columnGap: 12 });
// Water material: the hue's mix toward the theme surface and each face's opacity.
const WATER = Object.freeze({ tint: 0.3, top: 0.6, front: 0.45, right: 0.6, rim: 0.7 });
// Material mixes from the theme's roles: deck, plank seams, iron, staff, seabed, and the hoops' shade of the accent.
const TONE = Object.freeze({ deck: 0.2, seam: 0.35, iron: 0.45, staff: 0.5, seabed: 0.6, hoop: 0.22 });

const SKY = -1e4;
const RADIUS = PONTOON.radius;
const DECK_DEPTH = RADIUS * 2 + DECK.margin * 2;
const DECK_BACK = BASIN.back;
const AXIS_C = DECK_BACK + DECK_DEPTH / 2;
const FRONT = DECK_BACK + DECK_DEPTH + BASIN.front;
// The section angle of the pontoon's highest point on the page; the visible half of its round side runs from there,
// through its front, to the opposite angle.
const TOP_ANGLE = Math.atan2(1, -VIEW.dy);

const cabinet = (x, y) => ([a, b, c]) => [roundCoordinate(x + a + (FRONT - c) * VIEW.dx), roundCoordinate(y - b - (FRONT - c) * VIEW.dy)];

function boxFacesAt(project, [a0, b0, c0], [a1, b1, c1]) {
  return {
    top: [[a0, b1, c0], [a1, b1, c0], [a1, b1, c1], [a0, b1, c1]].map(project),
    sides: [
      { facing: "left", points: [[a0, b1, c1], [a1, b1, c1], [a1, b0, c1], [a0, b0, c1]].map(project) },
      { facing: "right", points: [[a1, b1, c1], [a1, b1, c0], [a1, b0, c0], [a1, b0, c1]].map(project) },
    ],
  };
}

// A cylinder lying along the raft from a0 to a1 around the axis at height axisB: its end cap at a1 as the lit top, and
// the visible half of its round side split across its middle into an upper face and a shaded lower one.
function pontoonFaces(project, a0, a1, axisB) {
  const step = Math.PI / PONTOON.samples;
  const at = (a, angle) => project([a, axisB + RADIUS * Math.sin(angle), AXIS_C + RADIUS * Math.cos(angle)]);
  const arc = (from, to) => Array.from({ length: to - from + 1 }, (_, index) => TOP_ANGLE - (from + index) * step);
  const band = (angles) => [...angles.map((angle) => at(a0, angle)), ...[...angles].reverse().map((angle) => at(a1, angle))];
  const half = PONTOON.samples / 2;
  return {
    faces: {
      top: Array.from({ length: PONTOON.samples * 2 }, (_, index) => at(a1, TOP_ANGLE - index * step)),
      sides: [{ facing: "left", points: band(arc(0, half)) }, { facing: "right", points: band(arc(half, PONTOON.samples)) }],
    },
    hoops: [a0 + PONTOON.hoopInset, a1 - PONTOON.hoopInset].map((a) => arc(0, PONTOON.samples).map((angle) => at(a, angle))),
  };
}

// A weight's frustum: a trapezoid section, wide at the foot and chamfered at the top, extruded through its depth.
function weightFaces(project, weight, bottom, top) {
  const front = AXIS_C + WEIGHT.depth / 2, back = AXIS_C - WEIGHT.depth / 2;
  const [f0, f1] = [weight.mid - weight.foot / 2, weight.mid + weight.foot / 2];
  const [t0, t1] = [weight.mid - weight.head / 2, weight.mid + weight.head / 2];
  return {
    top: [[t0, top, back], [t1, top, back], [t1, top, front], [t0, top, front]].map(project),
    sides: [
      { facing: "left", points: [[t0, top, front], [t1, top, front], [f1, bottom, front], [f0, bottom, front]].map(project) },
      { facing: "right", points: [[t1, top, front], [t1, top, back], [f1, bottom, back], [f1, bottom, front]].map(project) },
    ],
  };
}

// The page region above the water for a part whose waterline crosses its front at cFront and its right end at a, from
// cFront back to cBack: everything there lies above the surface, so a clipped repaint shows it dry.
function aboveWater(project, waterLevel, left, right, cFront, cBack) {
  const [x0, y0] = project([left, waterLevel, cFront]), [x1, y1] = project([right, waterLevel, cFront]), [x2, y2] = project([right, waterLevel, cBack]);
  return [[x0, y0], [x1, y1], [x2, y2], [x2 + RAFT.span, y2], [x2 + RAFT.span, SKY], [x0, SKY]];
}

// Every solid, cut line and anchor of the raft for one projection.
function raftScene(project, plan) {
  const { floats, weights, chains, deck, staff, basin, waterLevel, levels } = plan;
  const pontoons = floats.map((float, index) => {
    const shape = pontoonFaces(project, float.a0, float.a1, levels.axis);
    const sine = (waterLevel - levels.axis) / RADIUS;
    const reach = sine >= 1 ? null : RADIUS * Math.cos(Math.asin(Math.max(-1, sine)));
    const clip = reach === null ? null : aboveWater(project, waterLevel, float.a0 - RADIUS * 2, float.a1, AXIS_C + reach, AXIS_C - reach);
    return { ...shape, clip, index };
  });
  const deckFront = DECK_BACK + DECK_DEPTH;
  const deckFaces = boxFacesAt(project, [deck.a0, levels.deckBottom, DECK_BACK], [deck.a1, levels.deckTop, deckFront]);
  const deckClip = waterLevel <= levels.deckBottom ? undefined : waterLevel >= levels.deckTop ? null
    : aboveWater(project, waterLevel, deck.a0 - RADIUS, deck.a1, deckFront, DECK_BACK);
  const seams = [];
  for (let a = deck.a0 + DECK.plank; a < deck.a1 - DECK.plank / 2; a += DECK.plank) seams.push([project([a, levels.deckTop, deckFront]), project([a, levels.deckTop, DECK_BACK])]);
  const dividers = floats.slice(1).map((float) => {
    const a = float.a0 - PONTOON.gap / 2;
    return [project([a, levels.deckTop, deckFront]), project([a, levels.deckBottom, deckFront])];
  });
  const staffFront = AXIS_C + STAFF.depth / 2, staffBack = AXIS_C - STAFF.depth / 2;
  const staffFaces = boxFacesAt(project, [staff.a0, 0, staffBack], [staff.a1, staff.top, staffFront]);
  return {
    seabed: boxFacesAt(project, [basin.a0, -BASIN.seabed, 0], [basin.a1, 0, FRONT]),
    water: {
      top: [[basin.a0, waterLevel, 0], [basin.a1, waterLevel, 0], [basin.a1, waterLevel, FRONT], [basin.a0, waterLevel, FRONT]].map(project),
      front: [[basin.a0, 0, FRONT], [basin.a1, 0, FRONT], [basin.a1, waterLevel, FRONT], [basin.a0, waterLevel, FRONT]].map(project),
      right: [[basin.a1, 0, FRONT], [basin.a1, 0, 0], [basin.a1, waterLevel, 0], [basin.a1, waterLevel, FRONT]].map(project),
    },
    chains: chains.map((chain) => ({ x: project([chain.a, chain.from, AXIS_C])[0], y0: project([chain.a, chain.to, AXIS_C])[1], y1: project([chain.a, chain.from, AXIS_C])[1] })),
    chainClips: chains.map((chain) => aboveWater(project, waterLevel, chain.a - CHAIN.width, chain.a + CHAIN.width, AXIS_C, AXIS_C)),
    weights: weights.map((weight) => {
      const [x, y] = project([weight.mid, levels.weightTop + EYE.radius, AXIS_C]);
      const frontTop = project([weight.mid, levels.weightTop, AXIS_C + WEIGHT.depth / 2]);
      return { faces: weightFaces(project, weight, levels.weightBottom, levels.weightTop), eye: { x, y }, textX: frontTop[0], textY: frontTop[1] + (levels.weightTop - levels.weightBottom - weight.textHeight) / 2 };
    }),
    pontoons,
    deck: {
      faces: deckFaces, clip: deckClip, seams, dividers,
      labels: floats.map((float) => {
        const [x, y] = project([(float.a0 + float.a1) / 2, levels.deckTop, deckFront]);
        return { x, y: y + (levels.deckTop - levels.deckBottom - float.textHeight) / 2 };
      }),
    },
    staff: {
      faces: staffFaces, clip: aboveWater(project, waterLevel, staff.a0 - CHAIN.width, staff.a1, staffFront, staffBack),
      left: project([staff.a0, 0, staffFront])[0], right: project([staff.a1, 0, staffFront])[0],
      ticks: staff.ticks.map((tick) => ({ ...tick, y: project([staff.a0, tick.level, staffFront])[1] })),
      water: project([staff.a1, waterLevel, staffFront]),
    },
  };
}

const scenePoints = (scene) => [
  ...[scene.seabed, scene.deck.faces, scene.staff.faces, ...scene.weights.map((weight) => weight.faces), ...scene.pontoons.map((pontoon) => pontoon.faces)]
    .flatMap((faces) => [...faces.top, ...faces.sides.flatMap((side) => side.points)]),
  ...Object.values(scene.water).flat(),
];

function measureEntry({ label, value }, width, format, fit) {
  const name = wrapLines(label, { style: TYPE_SCALE.smallStrong, maxWidth: width, measureText: fit.measureText });
  const amount = measureLines([format(value)], { style: TYPE_SCALE.small, measureText: fit.measureText });
  if (name.width > width || amount.width > width) throw new TextFitError(`${fit.field} "${label}" does not fit the ${Math.floor(width)}px its ${fit.part} leaves`);
  return { name, amount, textHeight: name.height + fit.gap + amount.height };
}

export function layoutRaft(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const { floats, commitments, capacityLabel, totalLabel, remainingLabel, excessLabel, prefix = "", unit = "" } = parameters;
  const capacity = sumAmounts(floats.map((entry) => entry.value));
  const total = sumAmounts(commitments.map((entry) => entry.value));
  const left = sumAmounts([capacity, -total]);
  const format = amountFormatter([capacity, total, Math.abs(left), ...floats.map((entry) => entry.value), ...commitments.map((entry) => entry.value)], { prefix, suffix: unit }, localize.language);
  const scale = RAFT.span / capacity;

  let a = 0;
  const floatPlan = floats.map((entry) => {
    const length = entry.value * scale, span = { a0: a, a1: a + length };
    a += length + PONTOON.gap;
    return { ...span, ...measureEntry(entry, length + PONTOON.gap - DECK.padX * 2, format, { measureText, field: "Float", part: "pontoon", gap: DECK.lineGap }) };
  });
  const raftEnd = floatPlan.at(-1).a1;
  const deckThickness = evenCeil(Math.max(DECK.minThickness, ...floatPlan.map((float) => float.textHeight + DECK.padY * 2)));

  const weightShapes = commitments.map((entry) => {
    const width = entry.value * scale;
    return { foot: width + WEIGHT.chamfer, head: width - WEIGHT.chamfer, ...measureEntry(entry, width - WEIGHT.chamfer - WEIGHT.padX * 2, format, { measureText, field: "Commitment", part: "weight", gap: WEIGHT.lineGap }) };
  });
  const feet = sumAmounts(weightShapes.map((weight) => weight.foot));
  const spread = feet + WEIGHT.gap * (weightShapes.length - 1) <= raftEnd ? (raftEnd - feet) / (weightShapes.length + 1) : WEIGHT.gap;
  let cursor = spread === WEIGHT.gap ? (raftEnd - feet - WEIGHT.gap * (weightShapes.length - 1)) / 2 : spread;
  const weights = weightShapes.map((weight) => {
    const mid = cursor + weight.foot / 2;
    cursor += weight.foot + spread;
    return { ...weight, mid };
  });
  const weightHeight = evenCeil(Math.max(...weights.map((weight) => weight.textHeight)) + WEIGHT.padY * 2);

  const levels = { weightBottom: BASIN.clearance, weightTop: BASIN.clearance + weightHeight };
  levels.raftBottom = levels.weightTop + EYE.radius * 2 + CHAIN.length;
  levels.axis = levels.raftBottom + RADIUS;
  levels.deckBottom = levels.axis + RADIUS;
  levels.deckTop = levels.deckBottom + deckThickness;
  const draft = total / capacity;
  const waterLevel = levels.raftBottom + draft * RADIUS * 2;

  const chains = weights.map((weight) => {
    const under = floatPlan.some((float) => weight.mid >= float.a0 && weight.mid <= float.a1);
    return { a: weight.mid, from: levels.weightTop + EYE.radius * 2, to: under ? levels.raftBottom : levels.deckBottom };
  });

  const highest = Math.max(1, Math.ceil(draft / STAFF.step) * STAFF.step);
  const marks = Array.from({ length: Math.round(highest / STAFF.step) + 1 }, (_, index) => index * STAFF.step);
  const percent = amountFormatter(marks.map((mark) => mark * 100), { suffix: "%" }, localize.language);
  const ticks = marks.map((mark, index) => ({
    mark, level: levels.raftBottom + mark * RADIUS * 2,
    text: index % STAFF.labelEvery === 0 ? measureLines([percent(mark * 100)], { style: TYPE_SCALE.small, measureText }) : null,
  }));
  const staffWidth = evenCeil(Math.max(...ticks.filter((tick) => tick.text).map((tick) => tick.text.width)) + STAFF.tick + STAFF.pad * 2);
  const deck = { a0: -DECK.overhang, a1: raftEnd + DECK.overhang };
  const outer = Math.max(deck.a1, ...weights.map((weight) => weight.mid + weight.foot / 2));
  const staffA = outer + STAFF.gap;
  const staff = { a0: staffA, a1: staffA + staffWidth, top: levels.raftBottom + highest * RADIUS * 2 + STAFF.headroom, ticks };
  const basin = { a0: Math.min(deck.a0, ...weights.map((weight) => weight.mid - weight.foot / 2)) - BASIN.side, a1: staff.a1 + BASIN.side };
  const plan = { floats: floatPlan, weights, chains, deck, staff, basin, waterLevel, levels };

  const rows = [[capacityLabel, capacity, "float"], [totalLabel, total, "iron"], [left >= 0 ? remainingLabel : excessLabel, Math.abs(left), "gap"]].map(([label, value, key]) => ({
    key,
    label: measureLines([label], { style: TYPE_SCALE.small, measureText }),
    value: measureLines([format(value)], { style: TYPE_SCALE.smallStrong, measureText }),
  }));
  const labelWidth = Math.max(...rows.map((row) => row.label.width)), valueWidth = Math.max(...rows.map((row) => row.value.width));
  const rowHeight = TYPE_SCALE.small.lineSpacing;
  const plate = {
    rows, labelWidth, valueWidth, rowHeight,
    width: evenCeil(PLATE.pad * 2 + PLATE.swatch + PLATE.columnGap + labelWidth + PLATE.columnGap + valueWidth),
    height: evenCeil(PLATE.pad * 2 + rows.length * rowHeight + (rows.length - 1) * PLATE.rowGap),
  };

  const draftScene = raftScene(cabinet(0, 0), plan);
  const plateLeft = Math.max(...draftScene.water.right.map(([x]) => x)) + PLATE.gap, plateTop = draftScene.staff.water[1] - plate.height / 2;
  const points = [...scenePoints(draftScene), [plateLeft, plateTop], [plateLeft + plate.width, plateTop + plate.height]];
  const minX = Math.min(...points.map(([x]) => x)), maxX = Math.max(...points.map(([x]) => x));
  const minY = Math.min(...points.map(([, y]) => y)), maxY = Math.max(...points.map(([, y]) => y));
  const originX = roundCoordinate(padding - minX), originY = roundCoordinate(padding - minY);
  const scene = raftScene(cabinet(originX, originY), plan);

  return {
    width: evenCeil(maxX - minX + padding * 2),
    height: evenCeil(maxY - minY + padding * 2),
    scene, floats: floatPlan, weights,
    plate: { ...plate, x: roundCoordinate(plateLeft + originX), y: roundCoordinate(plateTop + originY) },
  };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

function Chain({ chain, color }) {
  const links = Math.max(1, Math.floor((chain.y1 - chain.y0) / CHAIN.pitch));
  return <g>
    {Array.from({ length: links }, (_, index) => {
      const y = chain.y1 - (index + 0.5) * CHAIN.pitch;
      return index % 2 === 0
        ? <ellipse key={index} cx={chain.x} cy={roundCoordinate(y)} rx={CHAIN.width / 2} ry={CHAIN.pitch / 2 + 1.5} fill="none" stroke={color} strokeWidth={CHAIN.stroke} />
        : <line key={index} x1={chain.x} y1={roundCoordinate(y - CHAIN.pitch / 2 - 1)} x2={chain.x} y2={roundCoordinate(y + CHAIN.pitch / 2 + 1)} stroke={color} strokeWidth={CHAIN.stroke + 1} strokeLinecap="round" />;
    })}
  </g>;
}

function Clipped({ id, points, children }) {
  if (points === null) return null;
  if (points === undefined) return children;
  return <g>
    <defs><clipPath id={id}><polygon points={pointList(points)} /></clipPath></defs>
    <g clipPath={`url(#${id})`}>{children}</g>
  </g>;
}

function EntryText({ entry, x, y, gap, nameColor, amountColor }) {
  return <g>
    <TextLines textLines={entry.name} x={x} y={y} anchor="middle" textColor={nameColor} />
    <TextLines textLines={entry.amount} x={x} y={y + entry.name.height + gap} anchor="middle" textColor={amountColor} />
  </g>;
}

export function RaftBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const water = mixHex(paletteColor("cyan"), colors.surface, WATER.tint);
  const waterFills = prismFaceFills(water, theme);
  const iron = mixHex(colors.muted, colors.strong, TONE.iron);
  const ironFront = mixHex(prismFaceFills(iron, theme).left, waterFills.left, WATER.front);
  const deckColor = mixHex(colors.rule, colors.surface, TONE.deck);
  const seam = mixHex(colors.rule, colors.muted, TONE.seam);
  const hoop = mixHex(accent, colors.strong, TONE.hoop);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { scene, floats, weights, plate } = layout;
  const swatches = { float: accent, iron, gap: null };

  const pontoon = (item) => <g key={item.index}>
    <StyleSolid faces={item.faces} color={accent} treatment={paint} />
    {item.hoops.map((points, index) => <polyline key={index} points={pointList(points)} fill="none" stroke={hoop} strokeWidth={PONTOON.hoopWidth} strokeLinecap="round" />)}
  </g>;
  const deck = <g>
    <StyleSolid faces={scene.deck.faces} color={deckColor} treatment={paint} />
    {scene.deck.seams.map(([from, to], index) => <line key={`seam-${index}`} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={seam} strokeWidth={1} />)}
    {scene.deck.dividers.map(([from, to], index) => <line key={`divider-${index}`} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={seam} strokeWidth={1} />)}
  </g>;
  const staff = <StyleSolid faces={scene.staff.faces} color={mixHex(colors.rule, colors.surface, TONE.staff)} treatment={paint} />;
  const chains = scene.chains.map((chain, index) => <Chain key={index} chain={chain} color={iron} />);

  return <g>
    <StyleSolid faces={scene.seabed} color={mixHex(colors.rule, colors.muted, TONE.seabed)} treatment={paint} />
    {chains}
    {scene.weights.map((weight, index) => <g key={index}>
      <StyleSolid faces={weight.faces} color={iron} treatment={paint} />
      <circle cx={weight.eye.x} cy={weight.eye.y} r={EYE.radius} fill="none" stroke={iron} strokeWidth={EYE.stroke} />
    </g>)}
    {scene.pontoons.map(pontoon)}
    {deck}
    {staff}

    <g>
      <polygon points={pointList(scene.water.top)} fill={waterFills.top} fillOpacity={WATER.top} />
      <polygon points={pointList(scene.water.right)} fill={waterFills.right} fillOpacity={WATER.right} />
      <polygon points={pointList(scene.water.front)} fill={waterFills.left} fillOpacity={WATER.front} />
      <polyline points={pointList([scene.water.front[3], scene.water.front[2], scene.water.right[2]])} fill="none" stroke={colors.surface} strokeOpacity={WATER.rim} strokeWidth={1.5} strokeLinejoin="round" />
    </g>

    {scene.chains.map((chain, index) => <Clipped key={`chain-${index}`} id={scopedId("raft-dry-chain", [chain.x, chain.y0, chain.y1, scene.chainClips[index][0][1]])} points={scene.chainClips[index]}>
      {chains[index]}
    </Clipped>)}
    {scene.pontoons.map((item) => <Clipped key={`pontoon-${item.index}`} id={scopedId("raft-dry-pontoon", [item.index, ...(item.clip?.[0] ?? []), ...(item.clip?.[2] ?? [])])} points={item.clip}>
      {pontoon(item)}
    </Clipped>)}
    <Clipped id={scopedId("raft-dry-deck", scene.deck.clip?.[0] ?? [])} points={scene.deck.clip}>{deck}</Clipped>
    <Clipped id={scopedId("raft-dry-staff", [...scene.staff.clip[0], ...scene.staff.clip[2]])} points={scene.staff.clip}>{staff}</Clipped>

    {scene.deck.labels.map((label, index) => <EntryText key={`float-${index}`} entry={floats[index]} x={label.x} y={label.y} gap={DECK.lineGap} nameColor={colors.strong} amountColor={colors.body} />)}
    {scene.weights.map((weight, index) => <EntryText key={`weight-${index}`} entry={weights[index]} x={weight.textX} y={weight.textY} gap={WEIGHT.lineGap} nameColor={textOn(ironFront)} amountColor={textOn(ironFront)} />)}
    {scene.staff.ticks.map((tick) => <g key={tick.mark}>
      <line x1={scene.staff.left} y1={tick.y} x2={scene.staff.left + STAFF.tick * (tick.text ? 1 : 0.6)} y2={tick.y} stroke={colors.strong} strokeWidth={1.5} />
      {tick.text && <TextLines textLines={tick.text} x={scene.staff.left + STAFF.tick + STAFF.pad} y={tick.y - tick.text.height / 2} textColor={colors.strong} />}
    </g>)}

    <Connector x1={scene.staff.water[0]} y1={scene.staff.water[1]} x2={plate.x} y2={scene.staff.water[1]} color={accentShade(paletteColor("cyan"), theme)} lineWidth={1} dash="dotted" />
    <Marker x={scene.staff.water[0]} y={scene.staff.water[1]} size="sm" color={paletteColor("cyan")} />
    <Surface x={plate.x} y={plate.y} width={plate.width} height={plate.height} />
    {plate.rows.map((row, index) => {
      const y = plate.y + PLATE.pad + index * (plate.rowHeight + PLATE.rowGap);
      const swatchX = plate.x + PLATE.pad, labelX = swatchX + PLATE.swatch + PLATE.columnGap;
      return <g key={row.key}>
        {swatches[row.key]
          ? <rect x={swatchX} y={y + (plate.rowHeight - PLATE.swatch) / 2} width={PLATE.swatch} height={PLATE.swatch} rx={2} fill={swatches[row.key]} />
          : <line x1={swatchX} y1={y + plate.rowHeight / 2} x2={swatchX + PLATE.swatch} y2={y + plate.rowHeight / 2} stroke={accentShade(paletteColor("cyan"), theme)} strokeWidth={2} strokeLinecap="round" />}
        <TextLines textLines={row.label} x={labelX} y={y} textColor={colors.body} />
        <TextLines textLines={row.value} x={plate.x + plate.width - PLATE.pad} y={y} anchor="end" textColor={colors.strong} />
      </g>;
    })}
  </g>;
}
