import React from "react";
import {
  englishLabels,
  Connector, Divider, Surface, TextFitError, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, boxesOverlap, evenCeil, measureLines, mixHex, rampColors,
  roundCoordinate, styleText, sumAmounts, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// How far past the outer ring a dart may land and still be drawn, as a multiple of that ring: the board's backing.
export const BOARD_REACH = 1.4;
// The target: the outer ring's radius, the backing's margin past its reach, and the tints of the outer and inner band.
const BOARD = Object.freeze({ radius: 132, margin: 18, faintest: 0.9, deepest: 0.62, bullseye: 4 });
// A dart from its tip back to its key: the needle, the barrel, the shaft, the flight, and the keyed disc behind it.
const DART = Object.freeze({ needle: 6, barrel: 17, shaft: 27, flight: 34, fin: 5.5, key: 46, disc: 9, lean: -38, swing: 10, tries: 14, clear: 21 });
const LEDGER = Object.freeze({ gap: 30, row: 24, column: 14, key: 26 });
const SUMMARY = Object.freeze({ width: 250, gap: 16 });
const CAPTION = Object.freeze({ edge: 10, gap: 4, offset: 8, steps: 5, ringStep: 15 });
const MEAN = Object.freeze({ ring: 6.5, cross: 3.5 });

const signed = (format, value) => (value > 0 ? `+${format(value)}` : format(value));
const unitVector = (degrees) => [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];

// Leans each dart the same way, then swings apart any whose keyed discs would touch.
function dartAngles(tips) {
  const angles = tips.map(() => DART.lean);
  const disc = (index) => {
    const [dx, dy] = unitVector(angles[index]);
    return [tips[index][0] + dx * DART.key, tips[index][1] + dy * DART.key];
  };
  for (let attempt = 0; attempt < DART.tries; attempt += 1) {
    let moved = false;
    for (let first = 0; first < tips.length; first += 1) {
      for (let second = first + 1; second < tips.length; second += 1) {
        const [ax, ay] = disc(first), [bx, by] = disc(second);
        if (Math.hypot(ax - bx, ay - by) >= DART.clear) continue;
        // The dart whose tip lies further clockwise around the pair swings clockwise, the other the opposite way.
        const turn = (tips[second][0] - tips[first][0]) + (tips[second][1] - tips[first][1]) >= 0 ? 1 : -1;
        angles[first] -= turn * DART.swing;
        angles[second] += turn * DART.swing;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return angles;
}

function markBounds(points, clearance) {
  return {
    left: Math.min(...points.map(([x]) => x)) - clearance,
    right: Math.max(...points.map(([x]) => x)) + clearance,
    top: Math.min(...points.map(([, y]) => y)) - clearance,
    bottom: Math.max(...points.map(([, y]) => y)) + clearance,
  };
}

function dartBounds({ tip, needle, barrel, shaft, flight, disc }) {
  return [
    markBounds([tip, needle, barrel], 2.5), markBounds([barrel, shaft], 1),
    markBounds(flight, 1), markBounds([disc], DART.disc + 1),
  ];
}

function placeDart(dart, place) {
  return {
    ...dart, tip: place(dart.tip), needle: place(dart.needle), barrel: place(dart.barrel),
    shaft: place(dart.shaft), flight: dart.flight.map(place), disc: place(dart.disc),
  };
}

function boardCaptions({ xAxis, yAxis, rings, line, format, side, center, darts, mean, distanceOnBoard }) {
  const [cx, cy] = center;
  const occupied = [
    ...darts.flatMap(dartBounds),
    markBounds([center], BOARD.bullseye),
    markBounds([mean], MEAN.ring + 1),
  ];
  const place = (caption, candidates) => {
    for (const { x, y, anchor, leader } of candidates) {
      const left = anchor === "middle" ? x - caption.width / 2 : anchor === "end" ? x - caption.width : x;
      const box = { left, right: left + caption.width, top: y, bottom: y + caption.height };
      if (box.left < 0 || box.top < 0 || box.right > side || box.bottom > side) continue;
      if (occupied.some((other) => boxesOverlap(box, other, CAPTION.gap))) continue;
      occupied.push(box);
      return { caption, x: roundCoordinate(x), y: roundCoordinate(y), anchor, leader };
    }
    throw new TextFitError(`No clear place for target caption "${caption.lines.join(" ")}"`);
  };

  const directions = [45, 135, -45, -135].map((angle) => {
    const [dx, dy] = unitVector(angle);
    const nearest = Math.min(...rings.flatMap((ring) => darts.map(({ tip: [x, y] }) =>
      Math.hypot(x - (cx + dx * distanceOnBoard(ring)), y - (cy + dy * distanceOnBoard(ring))))));
    return { angle, nearest };
  }).sort((first, second) => second.nearest - first.nearest);
  const sweeps = Array.from({ length: 3 }, (_, index) => CAPTION.ringStep * (index + 1)).flatMap((sweep) => [sweep, -sweep]);
  const angles = [...directions.map(({ angle }) => angle), ...directions.flatMap(({ angle }) => sweeps.map((sweep) => angle + sweep))];

  const xAxisEnds = [xAxis.low, xAxis.high].map((label, index) => {
    const caption = line(label), anchor = index === 0 ? "start" : "end";
    const x = index === 0 ? CAPTION.edge + 2 : side - CAPTION.edge - 2;
    const stride = caption.height + CAPTION.gap;
    const rows = Array.from({ length: CAPTION.steps }, (_, step) => [
      cy - CAPTION.gap - caption.height - stride * step,
      cy + CAPTION.gap + stride * step,
    ]).flat();
    return place(caption, rows.map((y) => ({ x, y, anchor })));
  });
  const yAxisEnds = [yAxis.high, yAxis.low].map((label, index) => {
    const caption = line(label);
    const rows = Array.from({ length: CAPTION.steps }, (_, step) => {
      const edge = CAPTION.edge + step * (caption.height + CAPTION.gap);
      return index === 0 ? edge : side - edge - caption.height;
    });
    return place(caption, rows.flatMap((y) => [
      { x: cx + CAPTION.offset, y, anchor: "start" },
      { x: cx - CAPTION.offset, y, anchor: "end" },
    ]));
  });
  const ringMarks = rings.map((ring, index) => {
    const caption = line(format(ring)), inner = index ? distanceOnBoard(rings[index - 1]) : 0, radius = distanceOnBoard(ring);
    const distance = Math.max((inner + radius) / 2, radius - caption.height / 2 - 5);
    const placed = place(caption, [distance, radius + caption.height + CAPTION.offset, radius + caption.width / 2 + caption.height].flatMap((reach, route) =>
      angles.map((angle) => {
        const [dx, dy] = unitVector(angle);
        const x = cx + dx * reach, y = cy + dy * reach - caption.height / 2;
        const ringPoint = [roundCoordinate(cx + dx * radius), roundCoordinate(cy + dy * radius)];
        const next = [
          roundCoordinate(Math.max(x - caption.width / 2, Math.min(x + caption.width / 2, ringPoint[0]))),
          roundCoordinate(Math.max(y, Math.min(y + caption.height, ringPoint[1]))),
        ];
        return { x, y, anchor: "middle", ...(route > 0 && { leader: [ringPoint, next] }) };
      })));
    return { ...placed, radius: roundCoordinate(radius) };
  });
  return { ends: [...xAxisEnds, ...yAxisEnds], ringMarks };
}

export function layoutMissTarget({ unit, xAxis, yAxis, rings, observations }, measureText, options = {}, localize = englishLabels) {
  const outer = rings.at(-1);
  const distanceOnBoard = (distance) => (distance / outer) * BOARD.radius;
  const at = (x, y) => [roundCoordinate(distanceOnBoard(x)), roundCoordinate(-distanceOnBoard(y))];
  const xs = observations.map(({ x }) => x), ys = observations.map(({ y }) => y), count = observations.length;
  const format = amountFormatter([...xs, ...ys, ...rings], { suffix: unit }, localize.language);
  const line = (text, style = TYPE_SCALE.small) => measureLines([String(text)], { measureText, style });

  const tips = observations.map(({ x, y }) => at(x, y));
  const angles = dartAngles(tips);
  const darts = tips.map((_, index) => {
    const [dx, dy] = unitVector(angles[index]), [x, y] = tips[index];
    const along = (distance, across = 0) => [roundCoordinate(x + dx * distance - dy * across), roundCoordinate(y + dy * distance + dx * across)];
    return {
      key: String.fromCharCode(65 + index), tip: [x, y], needle: along(DART.needle), barrel: along(DART.barrel), shaft: along(DART.shaft),
      flight: [along(DART.shaft - 3), along(DART.flight - 2, DART.fin), along(DART.flight, DART.fin), along(DART.flight - 4), along(DART.flight, -DART.fin), along(DART.flight - 2, -DART.fin)],
      disc: along(DART.key), letter: line(String.fromCharCode(65 + index), TYPE_SCALE.smallStrong),
    };
  });

  // The average miss and the root-mean-square distance of the darts from it, the scatter that remains once the shared
  // direction is taken out.
  const meanX = sumAmounts(xs) / count, meanY = sumAmounts(ys) / count;
  const scatterOnBoard = Math.hypot(...observations.flatMap(({ x, y }) => [
    distanceOnBoard(x - meanX), distanceOnBoard(y - meanY),
  ])) / Math.sqrt(count);
  const scatter = (scatterOnBoard / BOARD.radius) * outer;
  const rounded = (value) => Number(value.toFixed(1));
  const roundedFormat = amountFormatter([rounded(meanX), rounded(meanY), rounded(scatter)], { suffix: unit }, localize.language);
  const inside = observations.filter(({ x, y }) => Math.hypot(x, y) <= outer).length;

  const rawMean = at(meanX, meanY);
  const occupied = [...darts.flatMap(dartBounds), markBounds([rawMean], Math.max(scatterOnBoard + 1, MEAN.ring + 1))];
  const occupiedReach = Math.max(...occupied.flatMap(({ left, top, right, bottom }) => [-left, -top, right, bottom]));
  const half = Math.ceil(Math.max(BOARD.radius * BOARD_REACH + BOARD.margin, occupiedReach + CAPTION.edge));
  const side = half * 2, cx = half, cy = half;
  const onBoard = ([x, y]) => [roundCoordinate(x + cx), roundCoordinate(y + cy)];
  const boardedDarts = darts.map((dart) => placeDart(dart, onBoard));
  const meanPosition = onBoard(rawMean);
  const { ends, ringMarks } = boardCaptions({ xAxis, yAxis, rings, line, format, side, center: [cx, cy], darts: boardedDarts, mean: meanPosition, distanceOnBoard });
  const headers = [line(xAxis.label, TYPE_SCALE.smallStrong), line(yAxis.label, TYPE_SCALE.smallStrong)];
  const rows = observations.map((observation, index) => ({
    key: darts[index].letter,
    label: line(observation.label),
    values: [line(signed(format, observation.x)), line(signed(format, observation.y))],
  }));
  const average = {
    label: line(localize("Average miss, rounded"), TYPE_SCALE.smallStrong),
    values: [line(signed(roundedFormat, rounded(meanX)), TYPE_SCALE.smallStrong), line(signed(roundedFormat, rounded(meanY)), TYPE_SCALE.smallStrong)],
  };
  const labelWidth = Math.max(average.label.width, ...rows.map(({ label }) => label.width));
  const valueWidths = [0, 1].map((column) => Math.max(headers[column].width, average.values[column].width, ...rows.map(({ values }) => values[column].width)));
  const ledgerWidth = evenCeil(LEDGER.key + labelWidth + valueWidths.reduce((sum, width) => sum + width + LEDGER.column, 0));
  const summary = wrapTitleBlock({
    eyebrow: localize("On the board"),
    title: localize("{0} of {1} within {2}", [inside, count, format(outer)]),
    description: localize("Scatter around the average miss is {0}, rounded", [roundedFormat(rounded(scatter))]),
  }, { measureText, style: styleText(options), maxWidth: Math.max(SUMMARY.width, ledgerWidth), wordCap: Math.max(SUMMARY.width, ledgerWidth) });
  const key = [localize("Average miss"), localize("Scatter around it")].map((text) => line(text));
  const ledgerX = side + LEDGER.gap;
  const columnRight = [0, 1].map((column) => roundCoordinate(ledgerX + LEDGER.key + labelWidth + valueWidths.slice(0, column + 1).reduce((sum, width) => sum + width + LEDGER.column, 0)));
  const headerY = summary.height + SUMMARY.gap;
  const rowsY = headerY + LEDGER.row;
  const averageY = rowsY + rows.length * LEDGER.row + 6;
  const keyY = averageY + LEDGER.row + 12;
  const ledgerBottom = keyY + key.length * 20;
  const height = evenCeil(Math.max(side, ledgerBottom));
  const offsetY = roundCoordinate((height - side) / 2);
  const shift = ([x, y]) => [x, roundCoordinate(y + offsetY)];
  const mean = shift(meanPosition);
  const shiftCaption = (item) => ({ ...item, y: roundCoordinate(item.y + offsetY), leader: item.leader?.map(shift) });
  return {
    side, top: offsetY, center: shift([cx, cy]), half, ringMarks: ringMarks.map(shiftCaption),
    darts: boardedDarts.map((dart) => placeDart(dart, shift)).sort((first, second) => first.tip[1] - second.tip[1]),
    mean, scatter: roundCoordinate(scatterOnBoard), bias: Math.hypot(...rawMean),
    ends: ends.map(shiftCaption), headers, rows, average, summary, key, ledgerX, ledgerWidth, columnRight, headerY, rowsY, averageY, keyY,
    width: evenCeil(ledgerX + Math.max(ledgerWidth, summary.width) + 2), height, accent: options.accent,
  };
}

function MeanMark({ x, y, color, ground }) {
  return <g>
    <circle cx={x} cy={y} r={MEAN.ring} fill={ground} stroke={color} strokeWidth={2} />
    <path d={`M${x - MEAN.cross} ${y}H${x + MEAN.cross}M${x} ${y - MEAN.cross}V${y + MEAN.cross}`} stroke={color} strokeWidth={1.6} strokeLinecap="round" />
  </g>;
}

export function MissTargetBody({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const accent = layout.accent ?? colors.accent, [cx, cy] = layout.center, { ringMarks, darts, mean } = layout;
  const tints = ringMarks.length > 1
    ? rampColors(accent, ringMarks.length, { faintest: BOARD.faintest, deepest: BOARD.deepest, theme }).reverse()
    : [mixHex(accent, colors.surface, BOARD.deepest)];
  const flight = mixHex(accent, colors.surface, 0.55), seam = mixHex(accent, colors.surface, 0.35);
  const panelLeft = cx - layout.half, panelRight = cx + layout.half, panelTop = cy - layout.half, panelBottom = cy + layout.half;
  const { ends } = layout;
  return <g>
    <Surface x={0} y={layout.top} width={layout.side} height={layout.side} fill={colors.soft} border={false} finish="flat" lift={false} />
    {[...ringMarks].reverse().map((ring, index) => (
      <circle key={index} cx={cx} cy={cy} r={ring.radius} fill={tints[ringMarks.length - 1 - index]} stroke={seam} strokeWidth={1} />
    ))}
    <path d={`M${panelLeft + 10} ${cy}H${panelRight - 10}M${cx} ${panelTop + 10}V${panelBottom - 10}`} stroke={colors.surface} strokeWidth={1.5} strokeOpacity={0.9} />
    <circle cx={cx} cy={cy} r={BOARD.bullseye} fill={accent} />
    {ringMarks.map(({ caption, x, y, anchor, leader }, index) => <g key={index}>
      {leader && <path d={`M${leader[0].join(" ")}L${leader[1].join(" ")}`} fill="none" stroke={colors.muted} strokeWidth={1} />}
      <TextLines textLines={caption} x={x} y={y} anchor={anchor} textColor={colors.body} />
    </g>)}
    {ends.map(({ caption, x, y, anchor }, index) => <TextLines key={index} textLines={caption} x={x} y={y} anchor={anchor} textColor={colors.muted} />)}
    <circle cx={mean[0]} cy={mean[1]} r={layout.scatter} fill="none" stroke={colors.strong} strokeWidth={1.4} strokeDasharray="5 4" />
    {layout.bias > MEAN.ring + 12 && <Connector x1={cx} y1={cy} x2={mean[0] - ((mean[0] - cx) / layout.bias) * (MEAN.ring + 2)}
      y2={mean[1] - ((mean[1] - cy) / layout.bias) * (MEAN.ring + 2)} head color={colors.strong} lineWidth={2} />}
    <MeanMark x={mean[0]} y={mean[1]} color={colors.strong} ground={colors.surface} />
    {darts.map((dart) => <g key={dart.key} strokeLinecap="round">
      <circle cx={dart.tip[0]} cy={dart.tip[1]} r={2.4} fill={colors.strong} />
      <path d={`M${dart.tip.join(" ")}L${dart.needle.join(" ")}`} stroke={colors.strong} strokeWidth={1.3} />
      <path d={`M${dart.barrel.join(" ")}L${dart.shaft.join(" ")}`} stroke={colors.muted} strokeWidth={1.6} />
      <path d={`M${dart.needle.join(" ")}L${dart.barrel.join(" ")}`} stroke={accent} strokeWidth={4.5} />
      <polygon points={dart.flight.map((point) => point.join(",")).join(" ")} fill={flight} stroke={accent} strokeWidth={1} strokeLinejoin="round" />
      <path d={`M${dart.flight[3].join(" ")}L${dart.disc.join(" ")}`} stroke={colors.muted} strokeWidth={1} />
      <circle cx={dart.disc[0]} cy={dart.disc[1]} r={DART.disc} fill={colors.surface} stroke={accent} strokeWidth={1.5} />
      <TextLines textLines={dart.letter} x={dart.disc[0]} y={dart.disc[1] - dart.letter.height / 2} anchor="middle" textColor={colors.strong} />
    </g>)}
    <TitleBlock titleBlock={layout.summary} x={layout.ledgerX} y={0} />
    {layout.headers.map((header, column) => <TextLines key={column} textLines={header} x={layout.columnRight[column]} y={layout.headerY} anchor="end" textColor={colors.strong} />)}
    <Divider x={layout.ledgerX} y={layout.rowsY - 4} length={layout.ledgerWidth} />
    {layout.rows.map((row, index) => {
      const y = layout.rowsY + index * LEDGER.row + (LEDGER.row - row.label.height) / 2;
      return <g key={index}>
        <circle cx={layout.ledgerX + DART.disc} cy={y + row.label.height / 2} r={DART.disc} fill={colors.surface} stroke={accent} strokeWidth={1.5} />
        <TextLines textLines={row.key} x={layout.ledgerX + DART.disc} y={y} anchor="middle" textColor={colors.strong} />
        <TextLines textLines={row.label} x={layout.ledgerX + LEDGER.key} y={y} />
        {row.values.map((value, column) => <TextLines key={column} textLines={value} x={layout.columnRight[column]} y={y} anchor="end" textColor={colors.strong} />)}
      </g>;
    })}
    <Divider x={layout.ledgerX} y={layout.averageY - 3} length={layout.ledgerWidth} />
    <MeanMark x={layout.ledgerX + DART.disc} y={layout.averageY + LEDGER.row / 2} color={colors.strong} ground={colors.surface} />
    <TextLines textLines={layout.average.label} x={layout.ledgerX + LEDGER.key} y={layout.averageY + (LEDGER.row - layout.average.label.height) / 2} textColor={colors.strong} />
    {layout.average.values.map((value, column) => <TextLines key={column} textLines={value} x={layout.columnRight[column]}
      y={layout.averageY + (LEDGER.row - value.height) / 2} anchor="end" textColor={colors.strong} />)}
    <circle cx={layout.ledgerX + DART.disc} cy={layout.keyY + 8} r={DART.disc - 1.5} fill="none" stroke={colors.strong} strokeWidth={1.4} strokeDasharray="4 3" />
    <TextLines textLines={layout.key[1]} x={layout.ledgerX + LEDGER.key} y={layout.keyY} textColor={colors.muted} />
  </g>;
}
