import React from "react";
import {
  englishLabels, localeNumberFormat,
  Bracket, Connector, calendarDay, sumAmounts, STATUS_TONES, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, amountFormatter, boxFaces, calendarDate, contactShadow, cylinderFaces,
  decimalIntegerGrid, evenCeil, extrusionFaces, measureBracket, mixHex, prismFaceFills, roundCoordinate, styleGeometry, styleText, useTheme, valueScale,
  wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// Page shift of one unit of depth (away from the viewer): right and up, so the view looks from the front, the right and above.
const VIEW = Object.freeze({ dx: 0.42, dy: 0.26 });
// The candle's original length for the whole capacity, its radius, and the smallest drawn gaps the data may produce:
// one period of burn at either end (ring pitch) and the remaining body between the flames.
const CANDLE = Object.freeze({ length: 620, radius: 26, minimumPitch: 9, minimumRemaining: 110, pastel: 0.3 });
// Holders: width along the candle, half depth as a share of the radius, height, and where they stand along the body.
const HOLDER = Object.freeze({ width: 30, depth: 0.72, height: 14, at: [0.24, 0.76] });
// Ruler plinth: thickness of its front face, depth before and behind the candle, end margin, tick lengths and label inset.
const RULER = Object.freeze({ thickness: 28, front: 14, back: 8, side: 16, tick: 6, minorTick: 3, labelTop: 8, labelGap: 10, ticks: 9 });
// Melted wax pools: thickness, depth across the plinth (shares of the radius), edge waviness, smallest drawn length.
const POOL = Object.freeze({ thickness: 3, front: 0.95, back: 0.45, wobble: 0.14, minimum: 10, samples: 48 });
// Wick: how far it leaves the end along the axis, then rises; flame layers: width, height, lean outward, inner scales.
const WICK = Object.freeze({ out: 8, rise: 10, width: 2 });
const FLAME = Object.freeze({ width: 26, height: 62, lean: 4, sink: 5, middle: 0.64, core: 0.32 });
// Drips hanging from a burning end: [inset from the end, length], width and how far they start inside the barrel.
const DRIPS = Object.freeze({ at: [[7, 11], [17, 6]], width: 5, overlap: 6 });
// Labels: gap above the flames, text width cap, gap between neighbours, leader inset, rows below the ruler.
const LABEL = Object.freeze({ gap: 12, text: 190, apart: 14, leader: 4, rowGap: 10, lineGap: 2 });
const RING_INDICES = Array.from({ length: 25 }, (_, step) => 18 - step);
const RING_SEGMENTS = 48;

const PERIODS = Object.freeze({ day: { short: "d", days: 1 }, week: { short: "wk", days: 7 }, month: { short: "mo" } });
export const TIME_UNITS = Object.freeze(Object.keys(PERIODS));
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 86400000;

// Exact integer amounts on one decimal grid: the remaining capacity and the combined burn per period.
function burnGrid({ capacity, left, right }) {
  const [total, leftSpent, rightSpent, leftRate, rightRate] = decimalIntegerGrid([capacity, left.value, right.value, left.demandRate, right.demandRate]).values;
  return { remaining: total - leftSpent - rightSpent, combined: leftRate + rightRate };
}

// Rejects data the candle cannot draw distinctly: no remaining body, flames closer than the holders need, or one period
// of burn thinner than a ring gap.
export function checkCandleProportions(parameters) {
  const { capacity, left, right } = parameters;
  const { remaining } = burnGrid(parameters);
  if (remaining <= 0n) throw new TypeError("left.value and right.value together must stay below capacity, so some capacity remains");
  const scale = CANDLE.length / capacity;
  if ((capacity - left.value - right.value) * scale < CANDLE.minimumRemaining) {
    throw new TypeError(`The remaining capacity must be at least ${Math.ceil((CANDLE.minimumRemaining / CANDLE.length) * 100)}% of capacity to draw both flames apart`);
  }
  for (const [side, end] of [["left", left], ["right", right]]) {
    if (end.demandRate * scale < CANDLE.minimumPitch) throw new TypeError(`${side}.demandRate must be at least 1/${Math.floor(CANDLE.length / CANDLE.minimumPitch)} of capacity per period to draw its period rings`);
  }
}

function addMonths(day, count) {
  const date = new Date(day * DAY_MS), year = date.getUTCFullYear(), month = date.getUTCMonth() + count;
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return Date.UTC(year, month, Math.min(date.getUTCDate(), last)) / DAY_MS;
}

const displayDate = (day, localize) => {
  if (localize.language) return new Intl.DateTimeFormat(localize.language, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }).format(day * DAY_MS);
  const [year, month, date] = calendarDate(day).split("-");
  return `${Number(date)} ${MONTHS[Number(month) - 1]} ${year}`;
};

// Whole periods until the flames meet, their count rounded to tenths (marked ~ when rounded), and the calendar day the
// capacity runs out when a start date is supplied.
function depletion({ timeUnit, startDay }, { remaining, combined }, localize) {
  const tenths = (remaining * 20n + combined) / (2n * combined), exact = (remaining * 10n) % combined === 0n;
  const unit = localize(PERIODS[timeUnit].short);
  const duration = Number(tenths) / 10;
  // A full word used in a rate (e.g. /mese) must inflect when the duration is displayed.
  const quantity = unit === localize(timeUnit)
    ? localeNumberFormat(localize.language, { style: "unit", unit: timeUnit, unitDisplay: "long" }).format(duration)
    : `${localize.decimal(duration)} ${unit}`;
  const periods = `${exact ? "" : "~"}${quantity}`;
  if (startDay === undefined) return { periods };
  let day;
  if (timeUnit === "month") {
    const whole = remaining / combined, anchor = addMonths(startDay, Number(whole)), next = addMonths(startDay, Number(whole) + 1);
    day = anchor + Number(((remaining - whole * combined) * BigInt(next - anchor)) / combined);
  } else day = startDay + Number((remaining * BigInt(PERIODS[timeUnit].days)) / combined);
  return { periods, date: displayDate(day, localize) };
}

// A teardrop flame standing on its base point, its tip leaning sideways by lean.
function flamePath([x, y], width, height, lean) {
  const r = width / 2, tip = [x + lean, y - height], center = y - r;
  const c = (values) => values.map(roundCoordinate).join(" ");
  return `M${c(tip)}C${c([x + lean * 0.4 + r * 0.4, y - height * 0.58, x + r, y - r * 2, x + r, center])}`
    + `A${roundCoordinate(r)} ${roundCoordinate(r)} 0 0 1 ${c([x - r, center])}`
    + `C${c([x - r, y - r * 2, x + lean * 0.4 - r * 0.4, y - height * 0.58])} ${c(tip)}Z`;
}

// A pool's [u, v] floor outline spanning exactly from start to end along the candle, wavy across its depth.
function poolOutline(start, end, radius) {
  const middle = (start + end) / 2, half = (end - start) / 2;
  const across = (POOL.front + POOL.back) * radius / 2, center = (POOL.front - POOL.back) * radius / 2;
  return Array.from({ length: POOL.samples }, (_, index) => {
    const angle = (index * 2 * Math.PI) / POOL.samples, cos = Math.cos(angle), sin = Math.sin(angle);
    const u = middle + half * Math.sign(cos) * Math.abs(cos) ** (2 / 3);
    const v = center + across * Math.sign(sin) * Math.abs(sin) ** (2 / 3) * (1 + POOL.wobble * Math.sin(5 * angle));
    return [roundCoordinate(u), roundCoordinate(v)];
  });
}

const textBlock = (lines) => ({
  lines,
  width: Math.ceil(Math.max(...lines.map((line) => line.width))),
  height: lines.reduce((sum, line) => sum + line.height, 0) + LABEL.lineGap * (lines.length - 1),
});

export function layoutCandle(parameters, measureText, options, localize = englishLabels) {
  const { capacity, left, right, timeUnit, prefix = "", suffix = "" } = parameters;
  const { padding } = styleGeometry(options), style = styleText(options);
  const grid = burnGrid(parameters);
  const amount = amountFormatter([capacity, left.value, right.value, left.demandRate, right.demandRate], { prefix, suffix }, localize.language);
  const remaining = sumAmounts([capacity, -left.value, -right.value]);
  const wrap = (text, type) => wrapLines(text, { style: type, maxWidth: LABEL.text, wordCap: Infinity, measureText });
  const unit = localize(PERIODS[timeUnit].short);
  const ends = [left, right].map((end) => textBlock([wrap(end.label, style.title), wrap(`${amount(end.demandRate)}/${unit}`, TYPE_SCALE.bodyStrong)]));
  const meet = depletion({ timeUnit, startDay: parameters.start === undefined ? undefined : calendarDay(parameters.start, "start") }, grid, localize);
  const meetText = textBlock([wrapEyebrow(parameters.depletionLabel, { maxWidth: LABEL.text, wordCap: Infinity, measureText }), wrap(meet.date ? `${meet.periods} · ${meet.date}` : meet.periods, TYPE_SCALE.bodyStrong)]);
  const spans = [
    textBlock([wrap(parameters.valueLabel, TYPE_SCALE.small), wrap(amount(left.value), TYPE_SCALE.bodyStrong)]),
    textBlock([wrap(parameters.remainingLabel, TYPE_SCALE.small), wrap(amountFormatter([remaining], { prefix, suffix }, localize.language)(remaining), TYPE_SCALE.bodyStrong)]),
    textBlock([wrap(parameters.valueLabel, TYPE_SCALE.small), wrap(amount(right.value), TYPE_SCALE.bodyStrong)]),
  ];
  const capacityText = textBlock([wrap(`${parameters.capacityLabel} ${amount(capacity)}`, TYPE_SCALE.bodyStrong)]);
  const note = textBlock([wrapLines(localize("Each ring marks one {0} of burn at that end's rate", [localize(timeUnit)]), { style: TYPE_SCALE.small, maxWidth: CANDLE.length, measureText })]);

  const R = CANDLE.radius, L = CANDLE.length, scale = L / capacity;
  const xLeft = left.value * scale, xRight = L - right.value * scale;
  const axisZ = HOLDER.height + R;
  const xMeet = xLeft + (xRight - xLeft) * (left.demandRate / (left.demandRate + right.demandRate));
  const rings = Number((grid.remaining - 1n) / grid.combined);

  const plain = (values) => amountFormatter(values, undefined, localize.language);
  const tickSet = (() => {
    for (let count = RULER.ticks; count >= 2; count--) {
      const { ticks } = valueScale([0, capacity], { ticks: count });
      const inside = ticks.filter((tick) => tick > 0 && tick < capacity);
      const marks = [0, ...inside, capacity];
      const format = plain(marks);
      const labels = marks.map((tick) => ({ tick, text: wrapLines(format(tick), { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText }) }));
      const clear = (a, b) => (b.tick - a.tick) * scale >= (a.text.width + b.text.width) / 2 + RULER.labelGap;
      const kept = [labels[0]];
      for (const label of labels.slice(1, -1)) if (clear(kept.at(-1), label) && clear(label, labels.at(-1))) kept.push(label);
      kept.push(labels.at(-1));
      if (kept.length === labels.length || count === 2) {
        const step = inside.length ? (ticks[1] - ticks[0]) / 2 : 0;
        const minor = step ? Array.from({ length: Math.floor(capacity / step) }, (_, index) => (index + 1) * step).filter((tick) => !marks.includes(tick) && tick < capacity) : [];
        return { labels: kept, minor };
      }
    }
    throw new Error("Unreachable tick search");
  })();
  const side = Math.max(RULER.side, Math.ceil(tickSet.labels.at(-1).text.width / 2) + 6, Math.ceil(tickSet.labels[0].text.width / 2) + 6);

  const scene = (x0, y0) => {
    const world = ([x, y, z]) => [roundCoordinate(x0 + x + y * VIEW.dx), roundCoordinate(y0 - z - y * VIEW.dy)];
    const floor = ([u, v, z]) => world([u, -v, z]);
    const norm = Math.hypot(1, VIEW.dy), toward = [-1 / norm, VIEW.dy / norm], up = [VIEW.dy / norm, 1 / norm];
    // Cylinder coordinates: [u, v] across the section, so (u + v) points at the viewer, and z along the candle's axis.
    const barrel = ([u, v, z]) => {
      const p = (u + v) / Math.SQRT2, q = (u - v) / Math.SQRT2;
      return world([z, p * toward[0] + q * up[0], axisZ + p * toward[1] + q * up[1]]);
    };
    const ringAt = (x, index) => {
      const angle = (index * 2 * Math.PI) / RING_SEGMENTS;
      return barrel([R * Math.cos(angle), R * Math.sin(angle), x]);
    };
    const arc = (x) => RING_INDICES.map((index) => ringAt(x, index));

    const front = -(R + RULER.front), back = R + RULER.back;
    const slab = boxFaces(floor, [-side, -back, -RULER.thickness], [L + side * 2, back - front, RULER.thickness]);
    const faceX = (x) => roundCoordinate(x0 + x + front * VIEW.dx), faceTop = roundCoordinate(y0 - front * VIEW.dy), faceBottom = faceTop + RULER.thickness;
    const ticks = tickSet.labels.map(({ tick, text }) => ({ x: faceX(tick * scale), text }));
    const minor = tickSet.minor.map((tick) => faceX(tick * scale));

    const holders = HOLDER.at.map((share) => {
      const middle = xLeft + (xRight - xLeft) * share, depth = R * HOLDER.depth;
      const at = [middle - HOLDER.width / 2, -depth, 0], size = [HOLDER.width, depth * 2, HOLDER.height];
      const footprint = [[at[0], at[1]], [at[0] + size[0], at[1]], [at[0] + size[0], at[1] + size[1]], [at[0], at[1] + size[1]]];
      return { faces: boxFaces(floor, at, size), shadow: contactShadow(floor, footprint, 0, 2) };
    });
    const pools = [[0, xLeft], [xRight, L]].filter(([start, end]) => end - start >= POOL.minimum)
      .map(([start, end]) => extrusionFaces(floor, [poolOutline(start, end, R)], 0, POOL.thickness));

    const candle = cylinderFaces(barrel, [0, 0, xLeft], R, xRight - xLeft);
    const cap = candle.top, capCenter = barrel([0, 0, xRight]);
    const crater = cap.map(([x, y]) => [roundCoordinate(capCenter[0] + (x - capCenter[0]) * 0.6), roundCoordinate(capCenter[1] + (y - capCenter[1]) * 0.6)]);

    const flames = [[xLeft, -1, left.value], [xRight, 1, right.value]].map(([x, sign, spent]) => {
      const center = barrel([0, 0, x]);
      const wick = [center, [center[0] + sign * WICK.out, center[1]], [center[0] + sign * WICK.out, center[1] - WICK.rise]];
      const base = [wick[2][0], wick[2][1] + FLAME.sink];
      const drips = spent > 0 ? DRIPS.at.map(([inset, length]) => {
        const [dx, dy] = ringAt(x - sign * inset, 18);
        return { x: dx, top: dy - DRIPS.overlap, bottom: dy + length };
      }) : [];
      return {
        wick, drips,
        layers: [1, FLAME.middle, FLAME.core].map((share) => flamePath(base, FLAME.width * share, FLAME.height * share, sign * FLAME.lean * share)),
        tip: base[1] - FLAME.height, left: base[0] - FLAME.width / 2, right: base[0] + FLAME.width / 2, center: base[0],
      };
    });

    const rowBottom = Math.min(...flames.map((flame) => flame.tip)) - LABEL.gap;
    const endLabels = flames.map((flame, index) => {
      const block = ends[index], x = index === 0 ? flame.right - block.width : flame.left;
      return { block, x, y: rowBottom - block.height, anchor: index === 0 ? "end" : "start", textX: index === 0 ? flame.right : flame.left };
    });
    const ringTop = ringAt(xMeet, -6)[1];
    const meetX = ringAt(xMeet, -6)[0];
    let meetLeft = meetX - meetText.width / 2, meetY = rowBottom - meetText.height;
    const lowest = endLabels[0].x + endLabels[0].block.width + LABEL.apart, highest = endLabels[1].x - LABEL.apart - meetText.width;
    meetLeft = Math.min(Math.max(meetLeft, lowest), highest);
    if (lowest > highest || meetX < meetLeft + LABEL.leader || meetX > meetLeft + meetText.width - LABEL.leader) {
      meetLeft = meetX - meetText.width / 2;
      meetY = Math.min(...endLabels.map((label) => label.y)) - LABEL.apart - meetText.height;
    }
    const meetLabel = { block: meetText, x: roundCoordinate(meetLeft), y: roundCoordinate(meetY), leader: [meetX, roundCoordinate(meetY + meetText.height + LABEL.leader), meetX, roundCoordinate(ringTop - LABEL.leader)] };

    const bracketY = faceBottom + LABEL.rowGap;
    const bounds = [[0, xLeft], [xLeft, xRight], [xRight, L]].map(([start, end]) => [faceX(start), faceX(end)]);
    const centers = bounds.map(([a, b]) => (a + b) / 2);
    const positions = centers.map((center, index) => center - spans[index].width / 2);
    positions[0] = Math.min(positions[0], positions[1] - LABEL.apart - spans[0].width);
    positions[2] = Math.max(positions[2], positions[1] + spans[1].width + LABEL.apart);
    const brackets = bounds.map(([a, b], index) => ({
      bracket: b - a > 14 ? measureBracket({}, { length: b - a, shape: "square", side: "bottom" }) : null,
      x: a, y: bracketY, label: { block: spans[index], x: roundCoordinate(positions[index]), y: bracketY + 12 },
    }));
    const firstRow = bracketY + 12 + Math.max(...spans.map((span) => span.height));
    const capacityY = firstRow + LABEL.rowGap + 4;
    const capacityBracket = { bracket: measureBracket({}, { length: faceX(L) - faceX(0), shape: "square", side: "bottom" }), x: faceX(0), y: capacityY };
    const capacityLabel = { block: capacityText, x: roundCoordinate((faceX(0) + faceX(L)) / 2 - capacityText.width / 2), y: capacityY + 12 };
    const noteLabel = { block: note, x: roundCoordinate((faceX(0) + faceX(L)) / 2 - note.width / 2), y: capacityLabel.y + capacityText.height + 6 };

    const points = [
      ...slab.top, ...slab.left, ...slab.right, ...candle.top, ...candle.sides[0].points,
      ...flames.flatMap((flame) => [[flame.left, flame.tip], [flame.right, flame.tip]]),
    ];
    const boxes = [...endLabels, meetLabel, ...brackets.map((item) => item.label), capacityLabel, noteLabel].map(({ block, x, y }) => [[x, y], [x + block.width, y + block.height]]).flat();
    const all = [...points, ...boxes];
    return {
      extent: {
        minX: Math.min(...all.map(([x]) => x)), maxX: Math.max(...all.map(([x]) => x)),
        minY: Math.min(...all.map(([, y]) => y)), maxY: Math.max(...all.map(([, y]) => y)),
      },
      slab, ticks, minor, faceTop, faceBottom, holders, pools, candle, crater,
      rings: Array.from({ length: rings }, (_, index) => [arc(xLeft + (index + 1) * left.demandRate * scale), arc(xRight - (index + 1) * right.demandRate * scale)]).flat(),
      meetRing: arc(xMeet), flames, endLabels, meetLabel, brackets, capacityBracket, capacityLabel, noteLabel,
    };
  };

  const draft = scene(0, 0).extent;
  const layout = scene(padding - draft.minX, padding - draft.minY);
  return { ...layout, width: evenCeil(layout.extent.maxX - layout.extent.minX + padding * 2), height: evenCeil(layout.extent.maxY - layout.extent.minY + padding * 2) };
}

const pointsAttribute = (points) => points.map((point) => point.join(",")).join(" ");

function Block({ label, anchor = "start", colors }) {
  const { block } = label;
  let y = label.y;
  const x = anchor === "end" ? label.x + block.width : anchor === "middle" ? label.x + block.width / 2 : label.x;
  return block.lines.map((line, index) => {
    const top = y;
    y += line.height + LABEL.lineGap;
    return <TextLines key={index} textLines={line} x={roundCoordinate(x)} y={roundCoordinate(top)} anchor={anchor} textColor={colors[index]} />;
  });
}

export function CandleBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const wax = mixHex(options.accent ?? colors.accent, colors.surface, CANDLE.pastel), waxFills = prismFaceFills(wax, theme);
  const light = theme.mode === "dark" ? colors.strong : colors.surface;
  const flameTones = [mixHex(STATUS_TONES.warning, STATUS_TONES.negative, 0.3), STATUS_TONES.warning, mixHex(STATUS_TONES.warning, light, 0.72)];
  const holderTone = mixHex(colors.edge, colors.strong, 0.18);
  const barrel = { top: layout.candle.top, sides: layout.candle.sides.map((part) => ({ ...part, facing: "left" })) };
  const ringPath = (points) => `M${points.map((point) => point.join(" ")).join("L")}`;
  return <g>
    <StyleSolid faces={layout.slab} color={colors.edge} treatment={paint} />
    {layout.minor.map((x, index) => <Connector key={`m${index}`} x1={x} y1={layout.faceTop} x2={x} y2={layout.faceTop + RULER.minorTick} color={colors.muted} lineWidth={1} />)}
    {layout.ticks.map((tick, index) => <g key={index}>
      <Connector x1={tick.x} y1={layout.faceTop} x2={tick.x} y2={layout.faceTop + RULER.tick} color={colors.muted} lineWidth={1} />
      <TextLines textLines={tick.text} x={tick.x} y={layout.faceTop + RULER.labelTop} anchor="middle" textColor={colors.muted} />
    </g>)}
    {layout.holders.map((holder, index) => <SolidShadow key={index} points={holder.shadow} kind="contact" />)}
    {layout.pools.map((faces, index) => <StyleSolid key={index} faces={faces} color={waxFills.top} treatment={paint} />)}
    {layout.holders.map((holder, index) => <StyleSolid key={index} faces={holder.faces} color={holderTone} treatment={paint} />)}
    <StyleSolid faces={barrel} color={wax} treatment={paint} />
    <polygon points={pointsAttribute(layout.crater)} fill={mixHex(waxFills.top, colors.strong, 0.08)} />
    {layout.rings.map((points, index) => <path key={index} d={ringPath(points)} fill="none" stroke={mixHex(wax, colors.strong, 0.22)} strokeWidth={1} />)}
    <path d={ringPath(layout.meetRing)} fill="none" stroke={STATUS_TONES.negative} strokeWidth={2} strokeLinecap="round" />
    {layout.flames.map((flame, index) => <g key={index}>
      {flame.drips.map((drip, at) => <path key={at} d={`M${drip.x - DRIPS.width / 2} ${drip.top}L${drip.x - DRIPS.width / 2} ${drip.bottom}A${DRIPS.width / 2} ${DRIPS.width / 2} 0 0 0 ${drip.x + DRIPS.width / 2} ${drip.bottom}L${drip.x + DRIPS.width / 2} ${drip.top}Z`} fill={waxFills.top} />)}
      <Connector route="orthogonal" points={flame.wick} radius={3} color={colors.strong} lineWidth={WICK.width} cap="round" />
      {flame.layers.map((d, layer) => <path key={layer} d={d} fill={flameTones[layer]} />)}
    </g>)}
    <Connector x1={layout.meetLabel.leader[0]} y1={layout.meetLabel.leader[1]} x2={layout.meetLabel.leader[2]} y2={layout.meetLabel.leader[3]} color={STATUS_TONES.negative} lineWidth={1.5} dash="dashed" />
    {layout.endLabels.map((label, index) => <Block key={index} label={label} anchor={label.anchor} colors={[colors.strong, colors.body]} />)}
    <Block label={layout.meetLabel} anchor="middle" colors={[colors.muted, colors.strong]} />
    {layout.brackets.map((item, index) => <g key={index}>
      {item.bracket && <Bracket bracket={item.bracket} x={item.x} y={item.y} />}
      <Block label={item.label} anchor="middle" colors={[colors.muted, colors.strong]} />
    </g>)}
    <Bracket bracket={layout.capacityBracket.bracket} x={layout.capacityBracket.x} y={layout.capacityBracket.y} />
    <Block label={layout.capacityLabel} anchor="middle" colors={[colors.strong]} />
    <Block label={layout.noteLabel} anchor="middle" colors={[colors.muted]} />
  </g>;
}
