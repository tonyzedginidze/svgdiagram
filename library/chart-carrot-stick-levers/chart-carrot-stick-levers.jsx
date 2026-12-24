import React from "react";
import {
  englishLabels,
  Connector, LINE_WIDTHS, STATUS_TONES, Surface, TYPE_SCALE, TextLines, amountFormatter, evenCeil, mixHex, paletteColor, roundCoordinate, scopedId, seededRandom, useTheme,
  valueScale, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

export const KINDS = Object.freeze(["stick", "carrot"]);

// The shared effect scale: the length of each half-axis from its zero line and the tick count it aims for.
const SCALE = Object.freeze({ length: 300, ticks: 6 });
// The central gutter between the two zero lines, where the carrot tops grow, and its band's overhang past the rows.
const GUTTER = Object.freeze({ width: 72, overhang: 8, radius: 8 });
// A carrot root: half its shoulder height, how far its crown sits inside the zero line, and the spacing of its ridges.
const CARROT = Object.freeze({ half: 13, crown: 3, ridgePitch: 15, ridgeStart: 10, ridgeEnd: 12, samples: 24 });
// The feathery top: each frond's angle from the leftward direction (degrees, negative is up) and its reach, and the
// leaflets set along it (position along the frond, length, half-width, spread angle).
const FRONDS = Object.freeze([{ angle: -17, reach: 44 }, { angle: -3, reach: 52 }, { angle: 12, reach: 40 }]);
const LEAFLET = Object.freeze({ at: [0.42, 0.66, 0.9], length: 11, half: 2.6, spread: 38 });
// A stick: half its height, the half-width of the cut face at its far end, the wobble of its bark, the knot and the
// side twig with the shortest stick that carries each, and the grain lines along it.
const STICK = Object.freeze({ half: 7, face: 3.5, wobble: 0.7, step: 8, knotFrom: 70, knotAt: 0.6, twigFrom: 120, twigAt: 0.3, twigHeight: 8, twigBase: 6 });
const GRAIN = Object.freeze({ offsets: [-0.5, 0.05, 0.52], gapChance: 0.28, segment: 14, knotClear: 8 });
// Rows: the least pitch and the clearance around a wrapped label.
const ROW = Object.freeze({ pitch: 48, padding: 12 });
const LABEL = Object.freeze({ maxWidth: 190, wordCap: 240, gap: 12 });
const VALUE = Object.freeze({ gap: 8, maxWidth: 120 });
const HEADING = Object.freeze({ maxWidth: 240, gap: 14 });
const AXIS = Object.freeze({ gap: 10, tick: 5, labelGap: 4, captionGap: 16, captionWidth: 460 });
const PADDING = 24;

function cubicPoint([p0, p1, p2, p3], t) {
  const u = 1 - t;
  return [0, 1].map((axis) => u * u * u * p0[axis] + 3 * u * u * t * p1[axis] + 3 * u * t * t * p2[axis] + t * t * t * p3[axis]);
}

// The carrot's upper edge from crown to tip; the lower edge mirrors it about the row's center.
function carrotEdge(x0, y, length) {
  return [
    [x0 + CARROT.crown, y - CARROT.half],
    [x0 + 0.3 * length, y - CARROT.half - 1],
    [x0 + 0.62 * length, y - 0.5 * CARROT.half],
    [x0 + length, y],
  ];
}

const mirror = (points, y) => points.map(([px, py]) => [px, 2 * y - py]);
const point = ([x, y]) => `${roundCoordinate(x)},${roundCoordinate(y)}`;

function carrotGeometry(x0, y, length) {
  const top = carrotEdge(x0, y, length), bottom = mirror(top, y);
  const crownControl = x0 + CARROT.crown - 5;
  const path = `M${point(top[0])}C${point(top[1])} ${point(top[2])} ${point(top[3])}C${point(bottom[2])} ${point(bottom[1])} ${point(bottom[0])}`
    + `C${point([crownControl, y + 0.6 * CARROT.half])} ${point([crownControl, y - 0.6 * CARROT.half])} ${point(top[0])}Z`;
  // The half-height at any distance along the root, read from the sampled edge.
  const samples = Array.from({ length: CARROT.samples + 1 }, (_, index) => cubicPoint(top, index / CARROT.samples));
  const halfAt = (x) => {
    const after = samples.findIndex(([sx]) => sx >= x);
    if (after <= 0) return y - samples[Math.max(after, 0)][1];
    const [ax, ay] = samples[after - 1], [bx, by] = samples[after];
    return y - (ay + ((by - ay) * (x - ax)) / (bx - ax));
  };
  const ridgeCount = Math.max(0, Math.floor((length - CARROT.ridgeStart - CARROT.ridgeEnd) / CARROT.ridgePitch) + 1);
  const ridges = Array.from({ length: ridgeCount }, (_, index) => {
    const x = x0 + CARROT.ridgeStart + index * CARROT.ridgePitch;
    const half = halfAt(x), side = index % 2 ? 1 : -1;
    const edge = y + side * (half - 0.6);
    return `M${point([x, edge])}Q${point([x + 2.5, y + side * half * 0.62])} ${point([x + 1, y + side * half * 0.3])}`;
  });
  const shine = `M${point([x0 + 6, y - 0.55 * CARROT.half])}Q${point([x0 + 0.35 * length, y - 0.72 * CARROT.half])} ${point([x0 + 0.72 * length, y - 0.22 * CARROT.half])}`;
  const fronds = FRONDS.map(({ angle, reach }) => {
    const radians = (angle * Math.PI) / 180;
    const direction = [-Math.cos(radians), Math.sin(radians)];
    const start = [x0 + CARROT.crown - 1, y + direction[1] * 3];
    const end = [start[0] + direction[0] * reach, start[1] + direction[1] * reach];
    const bend = [start[0] + direction[0] * reach * 0.5, start[1] + direction[1] * reach * 0.5 - 3];
    const leaflets = LEAFLET.at.flatMap((at, index) => [-1, 1].map((side) => {
      const base = [start[0] + direction[0] * reach * at, start[1] + direction[1] * reach * at - 3 * 2 * at * (1 - at)];
      const turn = radians + side * ((LEAFLET.spread * Math.PI) / 180) * (index === LEAFLET.at.length - 1 ? 0.5 : 1);
      const along = [-Math.cos(turn), Math.sin(turn)], across = [-along[1], along[0]];
      const length = LEAFLET.length * (index === LEAFLET.at.length - 1 ? 1.15 : 1);
      const tip = [base[0] + along[0] * length, base[1] + along[1] * length];
      const middle = [base[0] + along[0] * length * 0.45, base[1] + along[1] * length * 0.45];
      return `M${point(base)}Q${point([middle[0] + across[0] * LEAFLET.half * 2, middle[1] + across[1] * LEAFLET.half * 2])} ${point(tip)}`
        + `Q${point([middle[0] - across[0] * LEAFLET.half * 2, middle[1] - across[1] * LEAFLET.half * 2])} ${point(base)}Z`;
    }));
    return { stem: `M${point(start)}Q${point(bend)} ${point(end)}`, leaflets };
  });
  const reach = Math.max(...fronds.map((_, index) => FRONDS[index].reach)) + LEAFLET.length;
  return { path, ridges, shine, fronds, reach };
}

function stickGeometry(x0, y, length, seed) {
  const random = seededRandom(seed);
  const end = x0 - length, bodyEnd = end + STICK.face;
  const phase = random() * Math.PI * 2;
  const steps = Math.max(2, Math.ceil((x0 - bodyEnd) / STICK.step));
  const xs = Array.from({ length: steps + 1 }, (_, index) => x0 - ((x0 - bodyEnd) * index) / steps);
  // The bark wobbles gently and settles to the cut face's exact height at the far end.
  const wobble = (x, shift) => STICK.wobble * Math.sin((x - x0) * 0.09 + phase + shift) * Math.min(1, (x - bodyEnd) / 12);
  const top = xs.map((x) => [x, y - STICK.half + wobble(x, 0)]);
  const bottom = xs.map((x) => [x, y + STICK.half + wobble(x, 1.7)]).reverse();
  const path = `M${[...top, ...bottom].map(point).join("L")}Z`;
  const knot = length >= STICK.knotFrom ? { x: roundCoordinate(x0 - length * STICK.knotAt), y: roundCoordinate(y - 0.15 * STICK.half) } : undefined;
  const grain = GRAIN.offsets.flatMap((offset) => {
    const lines = [];
    let from = x0 - 3;
    while (from > bodyEnd + 4) {
      const to = Math.max(bodyEnd + 4, from - GRAIN.segment * (1 + random() * 2));
      const gy = y + offset * STICK.half + (random() - 0.5) * 0.8;
      const clear = knot && Math.abs(gy - knot.y) < 4 ? [knot.x + GRAIN.knotClear, knot.x - GRAIN.knotClear] : undefined;
      const pieces = clear && to < clear[0] && from > clear[1] ? [[from, clear[0]], [clear[1], to]] : [[from, to]];
      pieces.forEach(([a, b]) => { if (a - b > 3 && random() > GRAIN.gapChance) lines.push(`M${point([a, gy])}L${point([b, gy + (random() - 0.5) * 0.6])}`); });
      from = to - 3 - random() * 5;
    }
    return lines;
  });
  const twig = length >= STICK.twigFrom ? (() => {
    const baseX = x0 - length * STICK.twigAt, baseY = y - STICK.half + 0.5;
    const tip = [baseX - STICK.twigHeight * 0.7, baseY - STICK.twigHeight];
    return {
      path: `M${point([baseX + STICK.twigBase / 2, baseY])}Q${point([baseX, baseY - 3])} ${point([tip[0] + 2, tip[1]])}L${point([tip[0] - 1.5, tip[1] + 1.5])}Q${point([baseX - STICK.twigBase, baseY - 2])} ${point([baseX - STICK.twigBase, baseY])}Z`,
      face: { x: roundCoordinate(tip[0] + 0.3), y: roundCoordinate(tip[1] + 0.5) },
    };
  })() : undefined;
  const highlight = `M${point([x0 - 3, y - 0.45 * STICK.half])}L${point([bodyEnd + 6, y - 0.45 * STICK.half])}`;
  return { path, grain, knot, twig, highlight, face: { x: roundCoordinate(bodyEnd), y } };
}

export function layoutCarrotStick({ leftLabel, rightLabel, valueLabel, unit, bars }, measureText, localize = englishLabels) {
  const scale = valueScale([0, ...bars.map((bar) => bar.value)], { ticks: SCALE.ticks });
  const lengthOf = (value) => roundCoordinate(scale.position(value) * SCALE.length);
  const format = amountFormatter(bars.map((bar) => bar.value), { suffix: unit ?? "" }, localize.language);
  const tickFormat = amountFormatter(scale.ticks, undefined, localize.language);
  const rows = bars.map((bar) => ({
    ...bar,
    length: lengthOf(bar.value),
    label: wrapLines(bar.label, { style: TYPE_SCALE.title, maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText }),
    valueText: wrapLines(format(bar.value), { style: TYPE_SCALE.smallStrong, maxWidth: VALUE.maxWidth, measureText }),
  }));
  const headings = { stick: wrapEyebrow(leftLabel, { maxWidth: HEADING.maxWidth, wordCap: HEADING.maxWidth, measureText }), carrot: wrapEyebrow(rightLabel, { maxWidth: HEADING.maxWidth, wordCap: HEADING.maxWidth, measureText }) };
  const ticks = scale.ticks.map((tick) => ({ value: tick, offset: lengthOf(tick), label: wrapLines(tickFormat(tick), { style: TYPE_SCALE.small, maxWidth: 80, measureText }) }));
  const axisReach = Math.max(...ticks.map((tick) => tick.offset + tick.label.width / 2));
  const reach = (kind) => Math.max(
    axisReach,
    headings[kind].width,
    ...rows.filter((row) => row.kind === kind).map((row) => row.length + VALUE.gap + row.valueText.width),
    ...rows.filter((row) => row.kind !== kind).map((row) => LABEL.gap + row.label.width),
  );
  const leftZero = evenCeil(PADDING + reach("stick"));
  const rightZero = leftZero + GUTTER.width;
  const center = leftZero + GUTTER.width / 2;

  const headingY = PADDING;
  const rowsTop = headingY + Math.max(headings.stick.height, headings.carrot.height) + HEADING.gap;
  let cursor = rowsTop;
  const placed = rows.map((row, index) => {
    const pitch = Math.max(ROW.pitch, evenCeil(row.label.height + ROW.padding));
    const y = cursor + pitch / 2;
    cursor += pitch;
    const carrot = row.kind === "carrot";
    const zero = carrot ? rightZero : leftZero;
    const tipX = carrot ? zero + row.length : zero - row.length;
    return {
      ...row, y, zero, tipX,
      shape: carrot ? carrotGeometry(zero, y, row.length) : stickGeometry(zero, y, row.length, index + 1),
      labelX: carrot ? leftZero - LABEL.gap : rightZero + LABEL.gap,
      labelY: roundCoordinate(y - row.label.height / 2),
      labelAnchor: carrot ? "end" : "start",
      valueX: carrot ? tipX + VALUE.gap : tipX - VALUE.gap,
      valueY: roundCoordinate(y - row.valueText.height / 2),
      valueAnchor: carrot ? "start" : "end",
    };
  });
  const rowsBottom = cursor;
  const axisY = rowsBottom + AXIS.gap;
  const tickLabelY = axisY + AXIS.tick + AXIS.labelGap;
  const caption = wrapLines(unit ? `${valueLabel}, ${unit}` : valueLabel, { style: TYPE_SCALE.smallStrong, maxWidth: AXIS.captionWidth, measureText });
  const note = wrapLines(localize("Length from the zero line to the tip is the measured effect"), { style: TYPE_SCALE.small, maxWidth: AXIS.captionWidth, measureText });
  const captionY = tickLabelY + TYPE_SCALE.small.lineSpacing + AXIS.captionGap;
  const noteY = captionY + caption.height;
  const width = evenCeil(rightZero + reach("carrot") + PADDING);
  const frondReach = Math.max(...placed.filter((row) => row.kind === "carrot").map((row) => row.shape.reach));
  if (frondReach > GUTTER.width) throw new Error("Carrot tops must fit inside the gutter");

  return {
    width,
    height: evenCeil(noteY + note.height + PADDING),
    leftZero, rightZero, center, rowsTop, rowsBottom, axisY, tickLabelY,
    gutter: { x: leftZero, y: rowsTop - GUTTER.overhang, width: GUTTER.width, height: rowsBottom - rowsTop + 2 * GUTTER.overhang },
    headings: [
      { textLines: headings.stick, x: leftZero, y: headingY, anchor: "end" },
      { textLines: headings.carrot, x: rightZero, y: headingY, anchor: "start" },
    ],
    ticks,
    rows: placed,
    caption: { textLines: caption, x: roundCoordinate(center), y: captionY },
    note: { textLines: note, x: roundCoordinate(center), y: noteY },
  };
}

function materials(theme) {
  const { colors } = theme;
  const [light, dark] = theme.mode === "dark" ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const amber = paletteColor("amber"), emerald = paletteColor("emerald");
  const carrot = mixHex(amber, STATUS_TONES.negative, 0.3);
  const bark = mixHex(mixHex(amber, STATUS_TONES.negative, 0.12), theme.mode === "dark" ? colors.surface : colors.strong, 0.5);
  return {
    light,
    carrot: { top: mixHex(carrot, light, 0.32), base: carrot, bottom: mixHex(carrot, dark, 0.2), ridge: mixHex(carrot, dark, 0.42), shine: mixHex(carrot, light, 0.7) },
    leaf: { stem: mixHex(emerald, dark, 0.38), blade: mixHex(emerald, dark, 0.14), vein: mixHex(emerald, light, 0.25) },
    bark: { top: mixHex(bark, light, 0.22), base: bark, bottom: mixHex(bark, dark, 0.3), grain: mixHex(bark, dark, 0.5), shine: mixHex(bark, light, 0.5) },
    wood: { face: mixHex(amber, light, 0.55), ring: mixHex(amber, dark, 0.32), rim: mixHex(bark, dark, 0.2) },
    knot: { outer: mixHex(bark, dark, 0.42), inner: mixHex(bark, light, 0.18) },
  };
}

function Carrot({ row, paint, gradient, clip }) {
  const { shape } = row;
  return <g>
    {shape.fronds.map((frond, index) => <g key={index}>
      {frond.leaflets.map((leaflet, leafIndex) => <path key={leafIndex} d={leaflet} fill={paint.leaf.blade} />)}
      <path d={frond.stem} fill="none" stroke={paint.leaf.stem} strokeWidth={1.6} strokeLinecap="round" />
    </g>)}
    <defs><clipPath id={clip}><path d={shape.path} /></clipPath></defs>
    <path d={shape.path} fill={`url(#${gradient})`} />
    <g clipPath={`url(#${clip})`}>
      <path d={shape.shine} fill="none" stroke={paint.carrot.shine} strokeWidth={2} strokeLinecap="round" opacity={0.55} />
      {shape.ridges.map((ridge, index) => <path key={index} d={ridge} fill="none" stroke={paint.carrot.ridge} strokeWidth={1.2} strokeLinecap="round" opacity={0.75} />)}
    </g>
  </g>;
}

function Stick({ row, paint, gradient, clip }) {
  const { shape } = row;
  return <g>
    {shape.twig && <g>
      <path d={shape.twig.path} fill={paint.bark.base} />
      <ellipse cx={shape.twig.face.x} cy={shape.twig.face.y} rx={1.8} ry={1.4} fill={paint.wood.face} stroke={paint.wood.rim} strokeWidth={0.6} />
    </g>}
    <defs><clipPath id={clip}><path d={shape.path} /></clipPath></defs>
    <path d={shape.path} fill={`url(#${gradient})`} />
    <g clipPath={`url(#${clip})`}>
      {shape.grain.map((line, index) => <path key={index} d={line} fill="none" stroke={paint.bark.grain} strokeWidth={0.9} strokeLinecap="round" opacity={0.6} />)}
      <path d={shape.highlight} fill="none" stroke={paint.bark.shine} strokeWidth={1.2} strokeLinecap="round" opacity={0.35} />
      {shape.knot && <g>
        <ellipse cx={shape.knot.x} cy={shape.knot.y} rx={5} ry={3} fill="none" stroke={paint.bark.grain} strokeWidth={0.9} opacity={0.7} />
        <ellipse cx={shape.knot.x} cy={shape.knot.y} rx={3} ry={1.8} fill={paint.knot.outer} />
        <ellipse cx={shape.knot.x - 0.6} cy={shape.knot.y - 0.3} rx={1.3} ry={0.8} fill={paint.knot.inner} />
      </g>}
    </g>
    <ellipse cx={shape.face.x} cy={shape.face.y} rx={STICK.face} ry={STICK.half} fill={paint.wood.face} stroke={paint.wood.rim} strokeWidth={0.8} />
    <ellipse cx={shape.face.x} cy={shape.face.y} rx={STICK.face * 0.55} ry={STICK.half * 0.55} fill="none" stroke={paint.wood.ring} strokeWidth={0.6} />
    <ellipse cx={shape.face.x} cy={shape.face.y} rx={0.8} ry={1.4} fill={paint.wood.ring} />
  </g>;
}

export function CarrotStickBody({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const paint = materials(theme);
  const gradients = {
    carrot: scopedId("carrot-root", [paint.carrot.top, paint.carrot.base, paint.carrot.bottom]),
    stick: scopedId("stick-bark", [paint.bark.top, paint.bark.base, paint.bark.bottom]),
  };
  const stops = { carrot: paint.carrot, stick: paint.bark };
  const { gutter, ticks, rows } = layout;
  const gridTop = layout.rowsTop - GUTTER.overhang;

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <defs>
      {Object.entries(gradients).map(([kind, id]) => <linearGradient key={kind} id={id} x1={0} y1={0} x2={0} y2={1}>
        <stop offset={0} stopColor={stops[kind].top} /><stop offset={0.45} stopColor={stops[kind].base} /><stop offset={1} stopColor={stops[kind].bottom} />
      </linearGradient>)}
    </defs>

    {ticks.filter((tick) => tick.offset > 0).flatMap((tick) => [-1, 1].map((side) => {
      const x = side < 0 ? layout.leftZero - tick.offset : layout.rightZero + tick.offset;
      return <Connector key={`${side}-${tick.value}`} x1={x} y1={gridTop} x2={x} y2={layout.axisY} color={colors.edge} lineWidth={LINE_WIDTHS.hairline} dash="dotted" />;
    }))}
    <rect x={gutter.x} y={gutter.y} width={gutter.width} height={gutter.height} rx={GUTTER.radius} fill={colors.soft} />
    {[layout.leftZero, layout.rightZero].map((x) => <Connector key={x} x1={x} y1={gridTop} x2={x} y2={layout.axisY + AXIS.tick} lineWidth={LINE_WIDTHS.light} />)}
    <Connector x1={layout.leftZero - SCALE.length} y1={layout.axisY} x2={layout.leftZero} y2={layout.axisY} lineWidth={LINE_WIDTHS.light} />
    <Connector x1={layout.rightZero} y1={layout.axisY} x2={layout.rightZero + SCALE.length} y2={layout.axisY} lineWidth={LINE_WIDTHS.light} />
    {ticks.flatMap((tick) => [-1, 1].map((side) => {
      const x = side < 0 ? layout.leftZero - tick.offset : layout.rightZero + tick.offset;
      return <g key={`${side}-${tick.value}`}>
        {tick.offset > 0 && <Connector x1={x} y1={layout.axisY} x2={x} y2={layout.axisY + AXIS.tick} lineWidth={LINE_WIDTHS.hairline} />}
        <TextLines textLines={tick.label} x={x} y={layout.tickLabelY} anchor="middle" textColor={colors.muted} />
      </g>;
    }))}

    {rows.map((row, index) => {
      const clip = scopedId(`${row.kind}-shape`, [index, row.zero, roundCoordinate(row.y), row.length]);
      return row.kind === "carrot"
        ? <Carrot key={index} row={row} paint={paint} gradient={gradients.carrot} clip={clip} />
        : <Stick key={index} row={row} paint={paint} gradient={gradients.stick} clip={clip} />;
    })}
    {rows.map((row, index) => <g key={index}>
      <TextLines textLines={row.label} x={row.labelX} y={row.labelY} anchor={row.labelAnchor} textColor={colors.strong} />
      <TextLines textLines={row.valueText} x={roundCoordinate(row.valueX)} y={row.valueY} anchor={row.valueAnchor} textColor={colors.strong} />
    </g>)}

    {layout.headings.map((heading) => <TextLines key={heading.anchor} textLines={heading.textLines} x={heading.x} y={heading.y} anchor={heading.anchor} textColor={colors.strong} />)}
    <TextLines textLines={layout.caption.textLines} x={layout.caption.x} y={layout.caption.y} anchor="middle" textColor={colors.strong} />
    <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} anchor="middle" textColor={colors.muted} />
  </g>;
}
