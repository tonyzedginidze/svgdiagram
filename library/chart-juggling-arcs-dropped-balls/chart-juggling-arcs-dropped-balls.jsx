import React from "react";
import {
  englishLabels,
  STATUS_TONES, StyleSolid, Surface, TYPE_SCALE, TextLines, amountFormatter, boxFaces, evenCeil, measureLines, mixHex, paletteColor, roundCoordinate, scopedId,
  styleGeometry, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The largest ball's radius, for the largest supplied size; every other ball's area scales from it. The gap keeps
// neighbouring slots apart, so one slot along an arc is the largest diameter plus the gap.
const BALL = Object.freeze({ radius: 13, gap: 5 });
// The throwing arc: its height as a share of its width, how finely it is sampled, and the arc length left between each
// catch point and the nearest slot.
const ARC = Object.freeze({ rise: 0.86, samples: 240, end: 17, width: 2 });
// The return pass under each arc: its rise above the catch points.
const RETURN = Object.freeze({ rise: 13 });
// The cupped catch point at each end of an arc: half-width, bowl depth and rim depth as a share of the half-width.
const CUP = Object.freeze({ radius: 15, depth: 10, rim: 0.3 });
// The limit tick across an arc where its safe stretch ends: its reach past the largest ball on each side.
const TICK = Object.freeze({ reach: 4, width: 2 });
// The floor slab under the groups: the clearance from the cups to the tallest dropped ball, its depth, how far each
// unit of depth shifts left and down on screen, its thickness, and its margin past the outer columns.
const FLOOR = Object.freeze({ clearance: 26, depth: 44, shear: 0.5, lift: 0.42, thickness: 12, margin: 20 });
// Group columns: the gap between neighbours and the narrowest column.
const COLUMN = Object.freeze({ gap: 30, minWidth: 128 });
// Dropped balls lying side by side: the gap between them; their contact shadow's depth as a share of the radius.
const PILE = Object.freeze({ gap: 3, shadow: 0.3, shadowOpacity: 0.14 });
// Group labels under the floor: the gap below the slab and between the name and the counts.
const LABEL = Object.freeze({ gap: 12, lineGap: 2 });
// The key under the labels: the gap above it, the state swatch radius, gaps after a swatch, between entries and rows.
const KEY = Object.freeze({ gap: 18, swatch: 7, swatchGap: 6, itemGap: 18, rowGap: 8 });

const point = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

// A parabola from (-width/2, 0) over its apex at (0, -height) to (width/2, 0), sampled with its running arc length.
function parabolaSamples(width, height) {
  const samples = [];
  let length = 0;
  for (let index = 0; index <= ARC.samples; index += 1) {
    const t = index / ARC.samples, x = (t - 0.5) * width, y = -height * (1 - (2 * x / width) ** 2);
    if (index) length += Math.hypot(x - samples[index - 1].x, y - samples[index - 1].y);
    samples.push({ x, y, s: length });
  }
  return samples;
}

// The point and travel direction at an arc length along sampled samples.
function alongSamples(samples, s) {
  const found = samples.findIndex((sample) => sample.s >= s), after = found < 0 ? samples.length - 1 : Math.max(1, found);
  const a = samples[after - 1], b = samples[after], t = (s - a.s) / (b.s - a.s || 1);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle: Math.atan2(b.y - a.y, b.x - a.x) };
}

const UNIT_LENGTH = parabolaSamples(1, ARC.rise).at(-1).s;

// One group's arc: as many slots as the larger of its items and its limit, one pitch each, the arc exactly that long.
function layoutArc(group, radiusOf, pitch) {
  const slots = Math.max(group.active.length, group.capacity);
  const length = 2 * ARC.end + slots * pitch, width = length / UNIT_LENGTH, height = width * ARC.rise;
  const samples = parabolaSamples(width, height);
  const slotAt = (index) => alongSamples(samples, ARC.end + (index + 0.5) * pitch);
  const balls = Array.from({ length: slots }, (_, index) => {
    const at = slotAt(index);
    if (index >= group.active.length) return { x: at.x, y: at.y, kind: "open", radius: BALL.radius };
    return { x: at.x, y: at.y, kind: index < group.capacity ? "within" : "over", radius: radiusOf(group.active[index]) };
  });
  const limitAt = group.active.length > group.capacity ? ARC.end + group.capacity * pitch : length;
  const pathOf = (points) => points.map((sample, index) => `${index ? "L" : "M"}${point(sample.x, sample.y)}`).join("");
  const safe = [...samples.filter((sample) => sample.s < limitAt), alongSamples(samples, limitAt)];
  const over = limitAt < length ? [alongSamples(samples, limitAt), ...samples.filter((sample) => sample.s > limitAt)] : [];
  return {
    slots, width, height, balls,
    safe: pathOf(safe), over: over.length ? pathOf(over) : undefined,
    tick: limitAt < length ? alongSamples(samples, limitAt) : undefined,
  };
}

export function layoutJugglingArcs({ unit, sizeUnit, groups }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const sizes = groups.flatMap((group) => [...group.active, ...group.dropped]);
  const largest = Math.max(...sizes), smallest = Math.min(...sizes);
  const radiusOf = (size) => BALL.radius * Math.sqrt(size / largest);
  const pitch = 2 * BALL.radius + BALL.gap;
  const format = amountFormatter(sizes, undefined, localize.language);
  const count = amountFormatter(groups.flatMap((group) => [group.active.length, group.capacity, group.dropped.length]), undefined, localize.language);

  const arcs = groups.map((group) => layoutArc(group, radiusOf, pitch));
  const piles = groups.map((group) => {
    const radii = group.dropped.map(radiusOf);
    return { radii, width: radii.reduce((sum, radius) => sum + 2 * radius, 0) + PILE.gap * Math.max(0, radii.length - 1) };
  });
  const labels = groups.map((group, index) => {
    const maxWidth = Math.max(COLUMN.minWidth, arcs[index].width + 2 * CUP.radius);
    const name = wrapLines(group.name, { style: TYPE_SCALE.bodyStrong, maxWidth, measureText });
    const load = measureLines([localize("{0} in the air · limit {1}", [count(group.active.length), count(group.capacity)])], { style: TYPE_SCALE.small, measureText });
    const dropped = measureLines([localize("{0} dropped", [count(group.dropped.length)])], { style: TYPE_SCALE.small, measureText });
    return { name, load, dropped, width: Math.max(name.width, load.width, dropped.width), height: name.height + LABEL.lineGap + load.height + dropped.height };
  });
  const columnWidths = groups.map((_, index) => evenCeil(Math.max(COLUMN.minWidth, arcs[index].width + 2 * CUP.radius, piles[index].width, labels[index].width)));

  // Vertical: catch points on one line at 0; arcs rise above it, the floor's middle depth lies below the tallest pile.
  const tallestArc = Math.max(...arcs.map((arc) => arc.height));
  const droppedDiameter = Math.max(0, ...piles.flatMap((pile) => pile.radii.map((radius) => 2 * radius)));
  const floorY = CUP.depth + FLOOR.clearance + Math.max(droppedDiameter, 2 * BALL.radius);
  const halfDepth = FLOOR.depth / 2;
  const floorFront = floorY + halfDepth * FLOOR.lift, floorBack = floorY - halfDepth * FLOOR.lift;
  const labelTop = floorFront + FLOOR.thickness + LABEL.gap;
  const labelHeight = Math.max(...labels.map((label) => label.height));

  // The key: ball states that occur, then the size scale with the smallest and largest supplied sizes.
  const states = [
    ["within", localize("In the air, within limit")],
    ["over", localize("In the air, over limit")],
    ["open", localize("Open slot under limit")],
    ["dropped", localize("Dropped")],
  ].filter(([kind]) => (kind === "dropped" ? piles.some((pile) => pile.radii.length) : arcs.some((arc) => arc.balls.some((ball) => ball.kind === kind))));
  let stateX = 0;
  const stateEntries = states.map(([kind, text]) => {
    const label = measureLines([text], { style: TYPE_SCALE.small, measureText });
    const entry = { kind, label, x: stateX };
    stateX += 2 * KEY.swatch + KEY.swatchGap + label.width + KEY.itemGap;
    return entry;
  });
  const scaleText = measureLines([localize("Each ball is one {0}; its area shows its size in {1}", [unit, sizeUnit])], { style: TYPE_SCALE.small, measureText });
  const scaleValues = (smallest === largest ? [largest] : [smallest, largest]).map((size) => ({
    radius: radiusOf(size), label: measureLines([format(size)], { style: TYPE_SCALE.smallStrong, measureText }),
  }));
  let scaleX = scaleText.width + KEY.itemGap;
  const scaleEntries = scaleValues.map((entry) => {
    const placed = { ...entry, x: scaleX };
    scaleX += 2 * entry.radius + KEY.swatchGap + entry.label.width + KEY.itemGap;
    return placed;
  });
  const stateRowHeight = Math.max(2 * KEY.swatch, TYPE_SCALE.small.lineSpacing);
  const scaleRowHeight = Math.max(2 * BALL.radius, TYPE_SCALE.small.lineSpacing);
  const keyTop = labelTop + labelHeight + KEY.gap;
  const keyWidth = Math.max(stateX, scaleX) - KEY.itemGap;

  // Horizontal: columns left to right on the floor's middle depth; the slab reaches its shear past either end.
  const shear = halfDepth * FLOOR.shear;
  const columnsLeft = padding + shear + FLOOR.margin;
  let cursor = columnsLeft;
  const columns = columnWidths.map((width) => {
    const column = { x: cursor, width, cx: cursor + width / 2 };
    cursor += width + COLUMN.gap;
    return column;
  });
  const columnsRight = cursor - COLUMN.gap;
  const floorLeft = columnsLeft - FLOOR.margin, floorRight = columnsRight + FLOOR.margin;
  const contentRight = Math.max(floorRight + shear, padding + keyWidth);
  const top = -tallestArc - BALL.radius - TICK.reach - 2;
  const shiftY = padding - top;
  const at = (y) => roundCoordinate(y + shiftY);
  const keyLeft = roundCoordinate(floorLeft - shear);

  return {
    width: evenCeil(contentRight + padding),
    height: evenCeil(keyTop + stateRowHeight + KEY.rowGap + scaleRowHeight - top + 2 * padding),
    handY: at(0),
    floor: { left: floorLeft, right: floorRight, y: at(floorY), back: at(floorBack), front: at(floorFront), halfDepth },
    groups: groups.map((group, index) => {
      const column = columns[index], arc = arcs[index], pile = piles[index], label = labels[index];
      let pileX = column.cx - pile.width / 2;
      const dropped = pile.radii.map((radius) => {
        const ball = { x: roundCoordinate(pileX + radius), y: at(floorY - radius), radius };
        pileX += 2 * radius + PILE.gap;
        return ball;
      });
      return {
        cx: roundCoordinate(column.cx), width: arc.width, height: arc.height,
        safe: arc.safe, over: arc.over,
        tick: arc.tick && { x: roundCoordinate(column.cx + arc.tick.x), y: at(arc.tick.y), angle: arc.tick.angle },
        balls: arc.balls.map((ball) => ({ ...ball, x: roundCoordinate(column.cx + ball.x), y: at(ball.y) })),
        dropped,
        label: {
          ...label, x: roundCoordinate(column.cx), nameTop: at(labelTop), loadTop: at(labelTop + label.name.height + LABEL.lineGap),
          droppedTop: at(labelTop + label.name.height + LABEL.lineGap + label.load.height),
        },
      };
    }),
    key: {
      x: keyLeft,
      stateRow: { center: at(keyTop + stateRowHeight / 2), entries: stateEntries },
      scaleRow: { center: at(keyTop + stateRowHeight + KEY.rowGap + scaleRowHeight / 2), text: scaleText, entries: scaleEntries },
    },
    shiftY: roundCoordinate(shiftY),
  };
}

// Light from the upper left: a lit crown falling off to a shaded rim, so each ball reads as a sphere.
function BallGradient({ id, stops }) {
  return <radialGradient id={id} cx="0.4" cy="0.36" r="0.68" fx="0.32" fy="0.26">
    {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
  </radialGradient>;
}

function Ball({ x, y, radius, paint }) {
  const r = roundCoordinate(radius), sx = roundCoordinate(x - radius * 0.34), sy = roundCoordinate(y - radius * 0.42);
  return <g>
    <circle cx={x} cy={y} r={roundCoordinate(Math.max(0.5, radius - 0.4))} fill={`url(#${paint.gradient})`} stroke={paint.outline} strokeWidth={0.8} />
    {radius >= 4 && <ellipse cx={sx} cy={sy} rx={roundCoordinate(r * 0.3)} ry={roundCoordinate(r * 0.17)} transform={`rotate(-30 ${sx} ${sy})`} fill={paint.shine} fillOpacity={0.7} />}
  </g>;
}

function OpenSlot({ x, y, radius, color }) {
  return <circle cx={x} cy={y} r={roundCoordinate(radius - 1)} fill="none" stroke={color} strokeWidth={1.4} strokeDasharray="3 3" />;
}

// A cupped catch point: a lit bowl under a darker rim ellipse.
function Cup({ x, y, gradient, rim, edge }) {
  const rimDepth = roundCoordinate(CUP.radius * CUP.rim);
  return <g>
    <path d={`M${point(x - CUP.radius, y)}A${CUP.radius} ${CUP.depth} 0 0 0 ${point(x + CUP.radius, y)}Z`} fill={`url(#${gradient})`} stroke={edge} strokeWidth={1} />
    <ellipse cx={x} cy={y} rx={CUP.radius} ry={rimDepth} fill={rim} stroke={edge} strokeWidth={1} />
  </g>;
}

export function JugglingArcsBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.soft : colors.strong;
  const tones = { within: options.accent ?? colors.accent, over: STATUS_TONES.warning, dropped: STATUS_TONES.negative };
  const paints = Object.fromEntries(Object.entries(tones).map(([kind, tone]) => {
    const stops = [[0, mixHex(tone, colors.surface, 0.6)], [0.45, tone], [0.85, mixHex(tone, ink, 0.22)], [1, mixHex(tone, ink, 0.38)]];
    return [kind, { stops, gradient: scopedId("juggling-ball", stops.flat()), outline: mixHex(tone, ink, 0.45), shine: colors.surface }];
  }));
  const metal = paletteColor("slate");
  const cupStops = [[0, mixHex(metal, colors.surface, 0.55)], [1, mixHex(metal, ink, 0.15)]];
  const cupGradient = scopedId("juggling-cup", cupStops.flat());
  const cupRim = mixHex(metal, ink, 0.35), cupEdge = mixHex(metal, ink, 0.5);
  const openColor = mixHex(colors.line, colors.muted, 0.5);
  const overTrack = mixHex(STATUS_TONES.warning, ink, 0.1);
  const { floor, key, handY } = layout;

  const project = ([u, v, z]) => [roundCoordinate(u - (v - floor.halfDepth) * FLOOR.shear), roundCoordinate(floor.y + (v - floor.halfDepth) * FLOOR.lift - z)];
  const slab = boxFaces(project, [floor.left, 0, -FLOOR.thickness], [floor.right - floor.left, FLOOR.depth, FLOOR.thickness]);
  const slabColor = mixHex(metal, colors.surface, dark ? 0.1 : 0.62);

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <defs>
      {Object.values(paints).map((paint) => <BallGradient key={paint.gradient} id={paint.gradient} stops={paint.stops} />)}
      <linearGradient id={cupGradient} x1="0" y1="0" x2="0" y2="1">
        {cupStops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
      </linearGradient>
    </defs>

    <StyleSolid faces={slab} color={slabColor} />

    {layout.groups.map((group, index) => <g key={index}>
      {group.dropped.map((ball, ballIndex) => <g key={ballIndex}>
        {!dark && <ellipse cx={ball.x} cy={floor.y} rx={roundCoordinate(ball.radius * 1.05)} ry={roundCoordinate(Math.max(1.5, ball.radius * PILE.shadow))} fill={colors.strong} fillOpacity={PILE.shadowOpacity} />}
        <Ball x={ball.x} y={ball.y} radius={ball.radius} paint={paints.dropped} />
      </g>)}
    </g>)}

    {layout.groups.map((group, index) => {
      const left = roundCoordinate(group.cx - group.width / 2), right = roundCoordinate(group.cx + group.width / 2);
      const pass = `M${point(right, handY)}Q${point(group.cx, handY - 2 * RETURN.rise)} ${point(left, handY)}`;
      return <g key={index}>
        <path d={pass} fill="none" stroke={colors.line} strokeWidth={1.5} strokeDasharray="2 4" strokeLinecap="round" />
        <path d={group.safe} transform={`translate(${group.cx} ${handY})`} fill="none" stroke={colors.line} strokeWidth={ARC.width} strokeLinecap="round" strokeLinejoin="round" />
        {group.over && <path d={group.over} transform={`translate(${group.cx} ${handY})`} fill="none" stroke={overTrack} strokeWidth={ARC.width} strokeDasharray="5 4" strokeLinejoin="round" />}
        <Cup x={left} y={handY} gradient={cupGradient} rim={cupRim} edge={cupEdge} />
        <Cup x={right} y={handY} gradient={cupGradient} rim={cupRim} edge={cupEdge} />
        {group.tick && (() => {
          const reach = BALL.radius + TICK.reach, nx = -Math.sin(group.tick.angle) * reach, ny = Math.cos(group.tick.angle) * reach;
          return <line x1={roundCoordinate(group.tick.x - nx)} y1={roundCoordinate(group.tick.y - ny)} x2={roundCoordinate(group.tick.x + nx)} y2={roundCoordinate(group.tick.y + ny)}
            stroke={overTrack} strokeWidth={TICK.width} strokeLinecap="round" />;
        })()}
        {group.balls.map((ball, ballIndex) => (ball.kind === "open"
          ? <OpenSlot key={ballIndex} x={ball.x} y={ball.y} radius={ball.radius} color={openColor} />
          : <Ball key={ballIndex} x={ball.x} y={ball.y} radius={ball.radius} paint={paints[ball.kind]} />))}
        <TextLines textLines={group.label.name} x={group.label.x} y={group.label.nameTop} anchor="middle" textColor={colors.strong} />
        <TextLines textLines={group.label.load} x={group.label.x} y={group.label.loadTop} anchor="middle" textColor={colors.body} />
        <TextLines textLines={group.label.dropped} x={group.label.x} y={group.label.droppedTop} anchor="middle" textColor={colors.muted} />
      </g>;
    })}

    {key.stateRow.entries.map((entry) => {
      const x = key.x + entry.x, cy = key.stateRow.center, textTop = roundCoordinate(cy - TYPE_SCALE.small.lineSpacing / 2);
      return <g key={entry.kind}>
        {entry.kind === "open"
          ? <OpenSlot x={x + KEY.swatch} y={cy} radius={KEY.swatch + 1} color={openColor} />
          : <Ball x={x + KEY.swatch} y={cy} radius={KEY.swatch} paint={paints[entry.kind]} />}
        <TextLines textLines={entry.label} x={x + 2 * KEY.swatch + KEY.swatchGap} y={textTop} textColor={colors.body} />
      </g>;
    })}
    <TextLines textLines={key.scaleRow.text} x={key.x} y={roundCoordinate(key.scaleRow.center - TYPE_SCALE.small.lineSpacing / 2)} textColor={colors.muted} />
    {key.scaleRow.entries.map((entry, index) => {
      const x = key.x + entry.x, cy = key.scaleRow.center;
      return <g key={index}>
        <Ball x={roundCoordinate(x + entry.radius)} y={cy} radius={entry.radius} paint={paints.within} />
        <TextLines textLines={entry.label} x={roundCoordinate(x + 2 * entry.radius + KEY.swatchGap)} y={roundCoordinate(cy - TYPE_SCALE.smallStrong.lineSpacing / 2)} textColor={colors.strong} />
      </g>;
    })}
  </g>;
}
