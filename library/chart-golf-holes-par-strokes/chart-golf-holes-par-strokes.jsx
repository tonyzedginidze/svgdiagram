import React from "react";
import {
  englishLabels,
  Badge, Connector, Pill, Surface, TYPE_SCALE, TextLines, accentShade, badgeDimensions, evenCeil, measureBadgeLabel, measureLines, measurePill, mixHex, roundCoordinate, roundedRectPath,
  scopedId, smoothPath, styleGeometry, styleText, sumAmounts, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// Each planned unit is unit px of fairway, raised so every shot spans at least minShot px; the longest hole may reach
// maxLength px. The fairway's centerline bends sideways by swing px over its length, alternating direction per hole.
const HOLE = Object.freeze({ unit: 34, minShot: 16, maxLength: 420, swing: 24, samples: 240, solveSteps: 60 });
// The rough is rough px half wide at its widest (waist of its width at the ends), running teeRun px behind the tee and
// past the green; the fairway is fairway px half wide, starting start px ahead of the tee and running under the green.
const TURF = Object.freeze({ rough: 40, roughWaist: 0.5, teeRun: 22, fairway: 20, fairwayWaist: 0.76, start: 10, outline: 24, stripeReach: 1.6 });
// The green is an ellipse rx by ry centered ahead px beyond the cup, ringed by a fringe px collar.
const GREEN = Object.freeze({ rx: 30, ry: 23, ahead: 4, fringe: 5, past: 8 });
// The tee box is width by height, centered behind px behind the tee, with marker px tee markers inset from its ends.
const TEE = Object.freeze({ width: 30, height: 12, behind: 3, radius: 3, marker: 2.2, markerInset: 4 });
// The cup, the pin standing pin px above it, the pennant width by height, and the pin's shadow on the green.
const FLAG = Object.freeze({ cupRx: 4.2, cupRy: 2.8, pin: 36, width: 18, height: 12, shadow: [15, 6], line: 1.5 });
// Shot tracers bow sideways by bow of their length (at most maxBow px); balls lie where each shot lands.
const SHOT = Object.freeze({ bow: 0.18, maxBow: 11, line: 1.5, ball: 3.4 });
// Turf tints: how far each part is mixed from the accent toward the surface, and the stripe overlays.
const TINT = Object.freeze({ rough: 0.84, fairway: 0.62, fringe: 0.5, green: 0.4, tee: 0.4, stripe: 0.34 });
// The golf term pill sits gap px above each hole.
const TERM = Object.freeze({ gap: 8, size: "sm" });
// The scorecard: hole columns at least column px wide, cells padded padX and padY, the hole badge gap px above the
// name; the strokes row's ring is ring px clear of the number, doubled ringStep px further out; the card sits drop px
// under the tees. The key's glyphs are key px, keyGap px from their text and itemGap px from the next item.
const CARD = Object.freeze({ column: 128, nameWidth: 112, padX: 10, padY: 7, labelWidth: 88, badgeGap: 4, ring: 5, ringStep: 3, ringLine: 1.2, drop: 16, key: 12, keyGap: 6, itemGap: 18 });

const GOLF_TERMS = Object.freeze({ [-3]: "Albatross", [-2]: "Eagle", [-1]: "Birdie", 0: "Par", 1: "Bogey", 2: "Double bogey", 3: "Triple bogey" });

// The px per planned unit that keeps every shot at least minShot long, and whether the longest hole still fits.
export function holeScale(holes) {
  const unit = Math.max(HOLE.unit, Math.max(...holes.map((hole) => HOLE.minShot * hole.actualCount / hole.plannedCount)));
  const longest = Math.max(...holes.map((hole) => hole.plannedCount));
  return { unit, fits: longest * unit <= HOLE.maxLength };
}

function golfTerm(planned, actual, localize) {
  if (actual === 1) return localize("Hole in one");
  const toPar = actual - planned;
  return GOLF_TERMS[toPar] ? localize(GOLF_TERMS[toPar]) : (toPar < 0 ? localize("{0} under par", [-toPar]) : localize("{0} over par", [toPar]));
}

const toParText = (toPar) => (toPar === 0 ? "E" : toPar > 0 ? `+${toPar}` : `-${-toPar}`);

// The fairway's centerline from the tee (0, 0) upward: a single bend sideways by swing px, its height solved so the
// path is exactly length px long. at(s) gives the point and unit direction s px along it, continuing straight past
// either end.
function centerline(length, direction) {
  const shape = (height) => Array.from({ length: HOLE.samples + 1 }, (_, index) => {
    const q = index / HOLE.samples;
    return [(direction * HOLE.swing * (1 - Math.cos(Math.PI * q))) / 2, -q * height];
  });
  const measure = (points) => points.slice(1).reduce((sum, [x, y], index) => sum + Math.hypot(x - points[index][0], y - points[index][1]), 0);
  let low = 0, high = length;
  for (let step = 0; step < HOLE.solveSteps; step++) {
    const middle = (low + high) / 2;
    if (measure(shape(middle)) < length) low = middle;
    else high = middle;
  }
  const points = shape((low + high) / 2);
  const distances = points.reduce((list, [x, y], index) => [...list, index ? list[index - 1] + Math.hypot(x - points[index - 1][0], y - points[index - 1][1]) : 0], []);
  const scaleBy = length / distances.at(-1);
  const along = distances.map((distance) => distance * scaleBy);
  const direct = (index) => {
    const [ax, ay] = points[Math.max(0, index - 1)], [bx, by] = points[Math.min(points.length - 1, index + 1)];
    const size = Math.hypot(bx - ax, by - ay);
    return [(bx - ax) / size, (by - ay) / size];
  };
  return (s) => {
    if (s <= 0) return { point: [0, -s], tangent: [0, -1] };
    if (s >= length) {
      const [x, y] = points.at(-1);
      return { point: [x, y - (s - length)], tangent: [0, -1] };
    }
    const index = along.findIndex((distance) => distance >= s);
    const t = (s - along[index - 1]) / (along[index] - along[index - 1]);
    const [ax, ay] = points[index - 1], [bx, by] = points[index];
    const [tax, tay] = direct(index - 1), [tbx, tby] = direct(index);
    const [tx, ty] = [tax + (tbx - tax) * t, tay + (tby - tay) * t], size = Math.hypot(tx, ty);
    return { point: [ax + (bx - ax) * t, ay + (by - ay) * t], tangent: [tx / size, ty / size] };
  };
}

// Points either side of the centerline from s0 to s1, half width halfWidth(f) at fraction f, as an outline from the
// left edge forward and the right edge back; with caps, a point half a width beyond each end rounds the shape off.
function band(at, s0, s1, halfWidth, { samples = TURF.outline, caps = false } = {}) {
  const offset = (s, side) => {
    const { point: [x, y], tangent: [tx, ty] } = at(s), h = halfWidth((s - s0) / (s1 - s0)) * side;
    return [roundCoordinate(x - ty * h), roundCoordinate(y + tx * h)];
  };
  const steps = Array.from({ length: samples + 1 }, (_, index) => s0 + ((s1 - s0) * index) / samples);
  const capPoint = (s, beyond) => at(s + beyond).point.map(roundCoordinate);
  return [
    ...steps.map((s) => offset(s, 1)),
    ...(caps ? [capPoint(s1, halfWidth(1) * 0.6)] : []),
    ...[...steps].reverse().map((s) => offset(s, -1)),
    ...(caps ? [capPoint(s0, -halfWidth(0) * 0.6)] : []),
  ];
}

const shiftPoints = (points, dx, dy) => points.map(([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)]);
const polygonPath = (points) => `M${points.map((point) => point.join(" ")).join("L")}Z`;

function ellipsePoints(cx, cy, rx, ry) {
  return Array.from({ length: 32 }, (_, index) => {
    const angle = (index * 2 * Math.PI) / 32;
    return [roundCoordinate(cx + rx * Math.cos(angle)), roundCoordinate(cy + ry * Math.sin(angle))];
  });
}

// A shot from one ball position to the next as a circular arc bowing to side, in the arc connector's angles (degrees
// clockwise from the top, sweeping clockwise from start to end).
function shotArc([x0, y0], [x1, y1], side) {
  const chord = Math.hypot(x1 - x0, y1 - y0), bow = Math.min(SHOT.maxBow, SHOT.bow * chord);
  const radius = (chord * chord) / 4 / bow / 2 + bow / 2;
  const [nx, ny] = [(-(y1 - y0) / chord) * side, ((x1 - x0) / chord) * side];
  const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const [cx, cy] = [mx - nx * (radius - bow), my - ny * (radius - bow)];
  const angle = (x, y) => (Math.atan2(x - cx, cy - y) * 180) / Math.PI;
  const a0 = angle(x0, y0), a1 = angle(x1, y1), sweep = (((a1 - a0) % 360) + 360) % 360;
  const [start, span] = sweep <= 180 ? [a0, sweep] : [a1, 360 - sweep];
  return { cx: roundCoordinate(cx), cy: roundCoordinate(cy), radius: roundCoordinate(radius), start: roundCoordinate(start), end: roundCoordinate(start + span), apex: [mx + nx * bow, my + ny * bow] };
}

// One hole drawn upward from its tee at (x, 0): turf outlines, one stripe per planned unit, the green, the cup and
// flag, and each shot from the tee to the cup.
function holeGeometry(hole, unit, x, direction) {
  const length = hole.plannedCount * unit;
  const at = centerline(length, direction);
  const place = (points) => shiftPoints(points, x, 0);
  const cup = at(length).point;
  const greenCenter = at(length + GREEN.ahead).point;
  const roughEnd = length + GREEN.ahead + GREEN.ry + GREEN.past;
  const rough = place(band(at, -TURF.teeRun, roughEnd, (f) => TURF.rough * (TURF.roughWaist + (1 - TURF.roughWaist) * Math.sqrt(Math.sin(Math.PI * f))), { caps: true }));
  const fairway = place(band(at, TURF.start, length, (f) => TURF.fairway * (TURF.fairwayWaist + (1 - TURF.fairwayWaist) * Math.sin(Math.PI * f)), { caps: true }));
  const stripes = Array.from({ length: hole.plannedCount }, (_, index) => ({
    index, points: place(band(at, index * unit, (index + 1) * unit, () => TURF.rough * TURF.stripeReach, { samples: Math.max(2, Math.ceil(unit / 6)) })),
  }));
  const fringe = shiftPoints(ellipsePoints(greenCenter[0], greenCenter[1], GREEN.rx + GREEN.fringe, GREEN.ry + GREEN.fringe), x, 0);
  const green = shiftPoints(ellipsePoints(greenCenter[0], greenCenter[1], GREEN.rx, GREEN.ry), x, 0);
  const tee = at(-TEE.behind).point;
  const teeBox = { x: roundCoordinate(x + tee[0] - TEE.width / 2), y: roundCoordinate(tee[1] - TEE.height / 2), width: TEE.width, height: TEE.height };
  const balls = Array.from({ length: hole.actualCount + 1 }, (_, index) => place([at((length * index) / hole.actualCount).point])[0]);
  const shots = balls.slice(1).map((to, index) => {
    const from = balls[index], putt = hole.actualCount > 1 && index === hole.actualCount - 1;
    return { index, from, to, putt, arc: putt ? null : shotArc(from, to, -direction) };
  });
  const [cupX, cupY] = [roundCoordinate(x + cup[0]), roundCoordinate(cup[1])];
  const top = cupY - FLAG.pin;
  const flag = {
    cup: [cupX, cupY], top,
    pennant: `M${cupX} ${top}C${roundCoordinate(cupX + FLAG.width * 0.4)} ${top - 2} ${roundCoordinate(cupX + FLAG.width * 0.7)} ${top + 2} ${cupX + FLAG.width} ${roundCoordinate(top + FLAG.height / 2)}`
      + `C${roundCoordinate(cupX + FLAG.width * 0.6)} ${roundCoordinate(top + FLAG.height / 2 + 2)} ${roundCoordinate(cupX + FLAG.width * 0.3)} ${top + FLAG.height - 1} ${cupX} ${top + FLAG.height}Z`,
    shadow: [cupX + FLAG.shadow[0], cupY + FLAG.shadow[1]],
  };
  const outline = [...rough, [cupX, top], [cupX + FLAG.width, top + FLAG.height]];
  return {
    rough, fairway, stripes, fringe, green, teeBox, balls, shots, flag,
    teeMarkers: [teeBox.x + TEE.markerInset, teeBox.x + teeBox.width - TEE.markerInset].map((markerX) => [markerX, roundCoordinate(teeBox.y + teeBox.height / 2)]),
    top: Math.min(...outline.map(([, y]) => y)), bottom: Math.max(...outline.map(([, y]) => y)),
    left: Math.min(...outline.map(([px]) => px)), right: Math.max(...outline.map(([px]) => px)),
  };
}

export function layoutGolfCourse({ holes, unit: unitName }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const style = styleText(options);
  const { unit } = holeScale(holes);
  const badge = badgeDimensions("xs");

  const names = holes.map((hole) => wrapLines(hole.name, { style: TYPE_SCALE.smallStrong, maxWidth: CARD.nameWidth, wordCap: Infinity, measureText }));
  const terms = holes.map((hole) => measurePill(golfTerm(hole.plannedCount, hole.actualCount, localize), { size: TERM.size, measureText }));
  const toPars = holes.map((hole) => hole.actualCount - hole.plannedCount);
  const totals = { par: sumAmounts(holes.map((hole) => hole.plannedCount)), strokes: sumAmounts(holes.map((hole) => hole.actualCount)) };
  const number = (text, textStyle = style.title) => measureLines([text], { style: textStyle, measureText });
  const cells = holes.map((hole, index) => ({
    par: number(String(hole.plannedCount)), strokes: number(String(hole.actualCount)), toPar: number(toParText(toPars[index]), TYPE_SCALE.smallStrong),
  }));
  const total = {
    heading: number(localize("Total"), TYPE_SCALE.smallStrong), par: number(String(totals.par)), strokes: number(String(totals.strokes)),
    toPar: number(toParText(totals.strokes - totals.par), TYPE_SCALE.smallStrong),
  };
  const rowLabels = [localize("Hole"), localize("Par"), localize("Strokes"), localize("To par")].map((text) => wrapEyebrow(text, { maxWidth: CARD.labelWidth, wordCap: Infinity, measureText }));
  const labelWidth = Math.ceil(Math.max(...rowLabels.map((label) => label.width))) + CARD.padX * 2;

  const ringReach = (index) => {
    const reach = Math.abs(toPars[index]) >= 2 ? CARD.ring + CARD.ringStep : CARD.ring;
    return Math.max(cells[index].strokes.width, cells[index].strokes.height) / 2 + reach;
  };
  const drawingWidth = TURF.rough * 2 + HOLE.swing;
  const column = evenCeil(Math.max(CARD.column, drawingWidth + 4, ...names.map((name) => name.width + CARD.padX * 2), ...terms.map((term) => term.width + 4)));
  const totalWidth = evenCeil(Math.max(total.heading.width, total.par.width, total.strokes.width) + CARD.padX * 2 + 8);

  const rows = [
    Math.max(...names.map((name) => badge.badgeSize + CARD.badgeGap + name.height), rowLabels[0].height, total.heading.height),
    Math.max(...cells.map((cell) => cell.par.height), rowLabels[1].height),
    Math.max(...holes.map((_, index) => ringReach(index) * 2), rowLabels[2].height, total.strokes.height),
    Math.max(...cells.map((cell) => cell.toPar.height), rowLabels[3].height),
  ].map((height) => Math.ceil(height + CARD.padY * 2));

  const keyItems = [["circle", localize("Under par")], ["square", localize("Over par")]].map(([shape, text]) => ({ shape, text: measureLines([text], { style: TYPE_SCALE.small, measureText }) }));
  const note = wrapLines(localize("One fairway stripe per planned unit and one shot per actual unit, in {0}. Shots are spaced evenly.", [unitName]), {
    style: TYPE_SCALE.small, maxWidth: labelWidth + column * holes.length + totalWidth - CARD.padX * 2 - keyItems.reduce((sum, item) => sum + CARD.key + CARD.keyGap + item.text.width + CARD.itemGap, 0), wordCap: Infinity, measureText,
  });
  const keyHeight = Math.ceil(Math.max(CARD.key, note.height, ...keyItems.map((item) => item.text.height)) + CARD.padY * 2);

  const cardX = padding;
  const columnX = (index) => cardX + labelWidth + column * index;
  const geometries = holes.map((hole, index) => holeGeometry(hole, unit, columnX(index) + column / 2 - (index % 2 ? -1 : 1) * HOLE.swing / 2, index % 2 ? -1 : 1));
  const termTops = geometries.map((geometry, index) => geometry.top - TERM.gap - terms[index].height);
  const lift = padding - Math.min(...termTops);
  const teeY = lift;
  const cardTop = Math.ceil(teeY + Math.max(...geometries.map((geometry) => geometry.bottom)) + CARD.drop);
  const rowTops = rows.reduce((list, height, index) => [...list, index ? list[index - 1] + rows[index - 1] : cardTop], []);
  const cardWidth = labelWidth + column * holes.length + totalWidth;
  const cardHeight = rows.reduce((sum, height) => sum + height, 0) + keyHeight;

  const keyTop = cardTop + cardHeight - keyHeight;
  let keyX = cardX + CARD.padX;
  const key = keyItems.map((item) => {
    const placed = { ...item, x: keyX, glyphY: keyTop + keyHeight / 2, textX: keyX + CARD.key + CARD.keyGap, textY: roundCoordinate(keyTop + (keyHeight - item.text.height) / 2) };
    keyX += CARD.key + CARD.keyGap + item.text.width + CARD.itemGap;
    return placed;
  });

  const width = evenCeil(Math.max(cardX + cardWidth, ...geometries.map((geometry) => geometry.right)) + padding);
  const height = evenCeil(cardTop + cardHeight + padding);
  return {
    width, height, teeY,
    holes: holes.map((hole, index) => ({
      index, hole, geometry: geometries[index], toPar: toPars[index], center: columnX(index) + column / 2,
      term: { pill: terms[index], x: roundCoordinate(columnX(index) + column / 2 - terms[index].width / 2), y: roundCoordinate(teeY + termTops[index]) },
      number: measureBadgeLabel(String(index + 1), { size: "xs", measureText }), name: names[index], cells: cells[index], ringReach: ringReach(index),
    })),
    card: {
      x: cardX, y: cardTop, width: cardWidth, height: cardHeight, rows, rowTops, rowLabels, labelWidth, column, totalWidth, total, badge,
      totalX: columnX(holes.length) + totalWidth / 2, toParTotal: totals.strokes - totals.par,
      key, note: { lines: note, x: keyX, y: roundCoordinate(keyTop + (keyHeight - note.height) / 2) }, keyTop,
    },
  };
}

function TurfHole({ geometry, teeY, colors, clipId }) {
  const theme = useTheme();
  const move = (points) => polygonPath(shiftPoints(points, 0, teeY));
  const smooth = (points) => smoothPath(shiftPoints(points, 0, teeY), { closed: true });
  const { flag } = geometry;
  const [cupX, cupY] = [flag.cup[0], flag.cup[1] + teeY];
  return <g>
    <path d={smooth(geometry.rough)} fill={colors.rough} />
    <defs><clipPath id={clipId}><path d={smooth(geometry.fairway)} /><path d={smooth(geometry.fringe)} /></clipPath></defs>
    <path d={smooth(geometry.fairway)} fill={colors.fairway} />
    <path d={smooth(geometry.fringe)} fill={colors.fringe} />
    <path d={smooth(geometry.green)} fill={colors.green} />
    <g clipPath={`url(#${clipId})`}>
      {geometry.stripes.filter((stripe) => stripe.index % 2 === 0).map((stripe) => <path key={stripe.index} d={move(stripe.points)} fill={theme.colors.surface} fillOpacity={TINT.stripe} />)}
    </g>
    <path d={roundedRectPath({ ...geometry.teeBox, y: geometry.teeBox.y + teeY, radius: TEE.radius })} fill={colors.tee} />
    {geometry.teeMarkers.map(([x, y]) => <circle key={x} cx={x} cy={y + teeY} r={TEE.marker} fill={colors.ink} />)}
    <Connector x1={cupX} y1={cupY} x2={flag.shadow[0]} y2={flag.shadow[1] + teeY} color={theme.colors.strong} lineWidth={FLAG.line} lineOpacity={0.18} cap="round" />
    <ellipse cx={cupX} cy={cupY} rx={FLAG.cupRx} ry={FLAG.cupRy} fill={theme.colors.strong} />
  </g>;
}

function Shots({ geometry, teeY, ink }) {
  const theme = useTheme();
  const at = ([x, y]) => [x, roundCoordinate(y + teeY)];
  return <g>
    {geometry.shots.map((shot) => {
      const [x1, y1] = at(shot.from), [x2, y2] = at(shot.to);
      return shot.putt
        ? <Connector key={shot.index} x1={x1} y1={y1} x2={x2} y2={y2} color={ink} lineWidth={SHOT.line} dash="dotted" cap="round" />
        : <Connector key={shot.index} route="arc" arc={{ ...shot.arc, cy: roundCoordinate(shot.arc.cy + teeY) }} color={ink} lineWidth={SHOT.line} cap="round" />;
    })}
    {geometry.balls.slice(0, -1).map((ball, index) => {
      const [x, y] = at(ball);
      return <circle key={index} cx={x} cy={y} r={SHOT.ball} fill={theme.colors.surface} stroke={ink} strokeWidth={1.2} />;
    })}
  </g>;
}

function Flag({ flag, teeY, accent }) {
  const theme = useTheme();
  const [cupX, cupY] = [flag.cup[0], flag.cup[1] + teeY];
  return <g>
    <Connector x1={cupX} y1={cupY} x2={cupX} y2={flag.top + teeY} color={theme.colors.strong} lineWidth={FLAG.line} cap="round" />
    <path d={flag.pennant} transform={`translate(0 ${teeY})`} fill={accent} />
  </g>;
}

function ScoreRing({ x, y, reach, toPar, ink }) {
  if (toPar === 0) return null;
  const rings = Math.abs(toPar) >= 2 ? [reach - CARD.ringStep, reach] : [reach];
  return <g>{rings.map((radius) => toPar < 0
    ? <circle key={radius} cx={x} cy={y} r={roundCoordinate(radius)} fill="none" stroke={ink} strokeWidth={CARD.ringLine} />
    : <rect key={radius} x={roundCoordinate(x - radius)} y={roundCoordinate(y - radius)} width={roundCoordinate(radius * 2)} height={roundCoordinate(radius * 2)} rx={2} fill="none" stroke={ink} strokeWidth={CARD.ringLine} />)}</g>;
}

function Scorecard({ layout, accent }) {
  const theme = useTheme();
  const { card } = layout;
  const ink = accentShade(accent, theme);
  const middle = (row, block) => roundCoordinate(card.rowTops[row] + (card.rows[row] - block.height) / 2);
  const rule = (y, key) => <Connector key={key} x1={card.x} y1={y} x2={card.x + card.width} y2={y} lineWidth={1} />;
  const totalLeft = card.x + card.labelWidth + card.column * layout.holes.length;
  return <g>
    <Surface x={card.x} y={card.y} width={card.width} height={card.height} />
    {card.rowTops.slice(1).map((y, index) => rule(y, index))}
    {rule(card.keyTop, "key")}
    <Connector x1={card.x + card.labelWidth} y1={card.y} x2={card.x + card.labelWidth} y2={card.keyTop} lineWidth={1} />
    <Connector x1={totalLeft} y1={card.y} x2={totalLeft} y2={card.keyTop} lineWidth={1} />
    {card.rowLabels.map((label, row) => <TextLines key={row} textLines={label} x={card.x + CARD.padX} y={middle(row, label)} textColor={theme.colors.muted} />)}
    {layout.holes.map(({ index, number, center, name, cells, ringReach, toPar }) => {
      const nameTop = card.rowTops[0] + CARD.padY + card.badge.badgeSize + CARD.badgeGap;
      const ringY = card.rowTops[2] + card.rows[2] / 2;
      return <g key={index}>
        <Badge label={number} size="xs" radius="full" color={accent} x={roundCoordinate(center - card.badge.badgeSize / 2)} y={card.rowTops[0] + CARD.padY} />
        <TextLines textLines={name} x={center} y={nameTop} anchor="middle" textColor={theme.colors.strong} />
        <TextLines textLines={cells.par} x={center} y={middle(1, cells.par)} anchor="middle" textColor={theme.colors.body} />
        <ScoreRing x={center} y={ringY} reach={ringReach} toPar={toPar} ink={ink} />
        <TextLines textLines={cells.strokes} x={center} y={middle(2, cells.strokes)} anchor="middle" textColor={theme.colors.strong} />
        <TextLines textLines={cells.toPar} x={center} y={middle(3, cells.toPar)} anchor="middle" textColor={toPar === 0 ? theme.colors.muted : ink} />
      </g>;
    })}
    <TextLines textLines={card.total.heading} x={card.totalX} y={middle(0, card.total.heading)} anchor="middle" textColor={theme.colors.muted} />
    <TextLines textLines={card.total.par} x={card.totalX} y={middle(1, card.total.par)} anchor="middle" textColor={theme.colors.body} />
    <TextLines textLines={card.total.strokes} x={card.totalX} y={middle(2, card.total.strokes)} anchor="middle" textColor={theme.colors.strong} />
    <TextLines textLines={card.total.toPar} x={card.totalX} y={middle(3, card.total.toPar)} anchor="middle" textColor={card.toParTotal === 0 ? theme.colors.muted : ink} />
    {card.key.map((item) => <g key={item.shape}>
      {item.shape === "circle"
        ? <circle cx={item.x + CARD.key / 2} cy={item.glyphY} r={CARD.key / 2} fill="none" stroke={ink} strokeWidth={CARD.ringLine} />
        : <rect x={item.x} y={item.glyphY - CARD.key / 2} width={CARD.key} height={CARD.key} rx={2} fill="none" stroke={ink} strokeWidth={CARD.ringLine} />}
      <TextLines textLines={item.text} x={item.textX} y={item.textY} textColor={theme.colors.body} />
    </g>)}
    <TextLines textLines={card.note.lines} x={card.note.x} y={card.note.y} textColor={theme.colors.muted} />
  </g>;
}

export function GolfCourseBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const toward = (amount) => mixHex(accent, theme.colors.surface, amount);
  const colors = { rough: toward(TINT.rough), fairway: toward(TINT.fairway), fringe: toward(TINT.fringe), green: toward(TINT.green), tee: toward(TINT.tee), ink: accentShade(accent, theme) };
  return <g>
    {layout.holes.map(({ index, geometry }) => <TurfHole key={index} geometry={geometry} teeY={layout.teeY} colors={colors} clipId={scopedId("golf-turf", [index, geometry.top, geometry.left, layout.teeY])} />)}
    {layout.holes.map(({ index, geometry }) => <Shots key={index} geometry={geometry} teeY={layout.teeY} ink={colors.ink} />)}
    {layout.holes.map(({ index, geometry }) => <Flag key={index} flag={geometry.flag} teeY={layout.teeY} accent={accent} />)}
    {layout.holes.map(({ index, term }) => <Pill key={index} pill={term.pill} x={term.x} y={term.y} color={accent} />)}
    <Scorecard layout={layout} accent={accent} />
  </g>;
}
