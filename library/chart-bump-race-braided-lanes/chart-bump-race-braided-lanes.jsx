import React from "react";
import {
  englishLabels,
  Connector, Marker, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, evenCeil, markerExtent, measureLines, measureMarkerLabel, mixHex, offsetBand, roundCoordinate,
  roundedPolygonPath, seriesColors, styleGeometry, styleText, textOn, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// A lane: half the ribbon's width, the distance between neighboring ranks, the panel-colored gap edge drawn along both
// sides, and how far a ribbon's shadow falls below it.
const LANE = Object.freeze({ half: 15, pitch: 58, gapEdge: 3, shadow: 3, shadowOpacity: 0.16 });
// The flat stretch around each period: inset before the rank marker and after the value, gap from marker to value.
const RUN = Object.freeze({ pad: 10, valueGap: 6 });
// The braided turn between periods: base length plus a length per place of the largest rank jump, curve samples, and
// how far each turn overlaps the flat runs it joins so no seam shows.
const TURN = Object.freeze({ base: 80, perPlace: 18, samples: 36, overlap: 2 });
// The start: gap from the names to the lane, the lead-in before the first period, and its two chevrons.
const START = Object.freeze({ nameGap: 14, leadIn: 46, chevronInset: 9, chevronWidth: 8, chevronHeight: 12, chevronStroke: 3, chevronGap: 4, chevronRadius: 1 });
// The finish: gap after the last run, checker square size and columns, how far it reaches past the outer lanes, and the
// lane's run-out to the final standing.
const FINISH = Object.freeze({ gap: 10, square: 6, columns: 2, reach: 8, tail: 30, opacity: 0.6 });
// Places moved since the first period: gap from the lane end, arrow width and height, gap to the count.
const MOVE = Object.freeze({ gap: 10, arrow: 10, arrowHeight: 8, bar: 3, textGap: 4, radius: 1 });
// Header: gap down to the lanes, minimum and maximum width of the name column, the period labels' inset within a column.
const HEADER = Object.freeze({ gap: 18, column: 120, nameMax: 170, nameCap: 220, labelInset: 12 });
// The center dashes painted along each braided turn.
const DASH = Object.freeze({ pattern: "8 6", width: 1.5, tint: 0.45 });
const MARKER_SIZE = "lg";

const polyline = (points) => `M${points.map(([x, y]) => `${x} ${y}`).join("L")}`;
const smoothStep = (t) => t * t * (3 - 2 * t);

// Each series' rank at each period: 1 for the best value in the stated direction. The validator rejects ties.
function rankTable(series, better, periodCount) {
  const ranks = series.map(() => []);
  for (let at = 0; at < periodCount; at++) {
    const order = series.map((entry, index) => index).sort((a, b) => (better === "higher" ? series[b].values[at] - series[a].values[at] : series[a].values[at] - series[b].values[at]));
    order.forEach((index, place) => { ranks[index][at] = place + 1; });
  }
  return ranks;
}

function bandPiece(centerline, core) {
  const band = offsetBand(centerline, LANE.half);
  const coreBand = core ? offsetBand(core, LANE.half) : band;
  return { outline: `${polyline(band.points)}Z`, shadow: `${polyline(coreBand.points.map(([x, y]) => [x, y + LANE.shadow]))}Z`, edges: [polyline(band.left), polyline(band.right)] };
}

function turnCenterline(a, b, y0, y1) {
  return Array.from({ length: TURN.samples + 1 }, (_, step) => {
    const t = step / TURN.samples;
    return [roundCoordinate(a + (b - a) * t), roundCoordinate(y0 + (y1 - y0) * smoothStep(t))];
  });
}

const chevronPoints = (x, y) => {
  const { chevronWidth: w, chevronHeight: h, chevronStroke: s } = START;
  return [[x, y - h / 2], [x + s, y - h / 2], [x + w, y], [x + s, y + h / 2], [x, y + h / 2], [x + w - s, y]];
};

function moveArrow(x, y, places) {
  const { arrow: w, arrowHeight: h, bar } = MOVE;
  if (!places) return roundedPolygonPath([[x, y - bar / 2], [x + w, y - bar / 2], [x + w, y + bar / 2], [x, y + bar / 2]], MOVE.radius);
  const tip = places > 0 ? -h / 2 : h / 2;
  return roundedPolygonPath([[x + w / 2, y + tip], [x + w, y - tip], [x, y - tip]], MOVE.radius);
}

export function layoutBumpRace({ valueLabel, better, prefix, suffix, periods, series }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const ranks = rankTable(series, better, periods.length);
  const format = amountFormatter(series.flatMap((entry) => entry.values), { prefix, suffix }, localize.language);
  const values = series.map((entry) => entry.values.map((value) => measureLines([format(value)], { style: TYPE_SCALE.smallStrong, measureText })));
  const reach = markerExtent(MARKER_SIZE);
  const valueWidth = Math.max(...values.flat().map((value) => value.width));
  const runWidth = evenCeil(RUN.pad * 2 + reach * 2 + RUN.valueGap + valueWidth);
  const maxJump = Math.max(...ranks.flatMap((row) => row.slice(1).map((rank, at) => Math.abs(rank - row[at]))));
  const turn = TURN.base + TURN.perPlace * maxJump;

  const names = series.map((entry) => wrapLines(entry.name, { style: style.title, maxWidth: HEADER.nameMax, wordCap: HEADER.nameCap, measureText }));
  const column = Math.max(HEADER.column, ...names.map((name) => name.width));
  const label = wrapEyebrow(valueLabel, { maxWidth: column, wordCap: HEADER.nameCap, measureText });
  const nameColumn = Math.max(column, label.width);
  const periodTexts = periods.map((period) => wrapLines(period, { style: TYPE_SCALE.bodyStrong, maxWidth: Math.min(runWidth + turn, 2 * (START.nameGap + START.leadIn + RUN.pad + reach)) - HEADER.labelInset, measureText }));
  const headerHeight = Math.max(label.height, ...periodTexts.map((text) => text.height));

  const top = padding + headerHeight + HEADER.gap;
  const laneY = (rank) => top + LANE.half + (rank - 1) * LANE.pitch;
  const laneStart = padding + nameColumn + START.nameGap;
  const runStart = (at) => laneStart + START.leadIn + at * (runWidth + turn);
  const runEnd = (at) => runStart(at) + runWidth;
  const last = periods.length - 1;
  const finishX = runEnd(last) + FINISH.gap;
  const laneEnd = finishX + FINISH.square * FINISH.columns + FINISH.tail;
  const lanesBottom = laneY(series.length) + LANE.half;
  const moveX = laneEnd + reach + MOVE.gap;

  const flats = [], turns = [];
  const lanes = series.map((entry, lane) => {
    const ys = ranks[lane].map(laneY);
    periods.forEach((_, at) => {
      const from = at === 0 ? laneStart : runStart(at), to = at === last ? laneEnd : runEnd(at);
      flats.push({ lane, ...bandPiece([[from, ys[at]], [to, ys[at]]]) });
      if (at === last) return;
      const core = turnCenterline(runEnd(at), runStart(at + 1), ys[at], ys[at + 1]);
      const centerline = [[runEnd(at) - TURN.overlap, ys[at]], ...core, [runStart(at + 1) + TURN.overlap, ys[at + 1]]];
      turns.push({ lane, at, climb: ranks[lane][at] - ranks[lane][at + 1], center: polyline(core), ...bandPiece(centerline, core) });
    });
    const places = ranks[lane][0] - ranks[lane][last];
    const moveText = places ? measureLines([String(Math.abs(places))], { style: TYPE_SCALE.smallStrong, measureText }) : undefined;
    return {
      index: lane,
      name: names[lane], nameY: roundCoordinate(ys[0] - names[lane].height / 2),
      chevrons: [0, 1].map((step) => roundedPolygonPath(chevronPoints(laneStart + START.chevronInset + step * (START.chevronWidth + START.chevronGap), ys[0]), START.chevronRadius)),
      markers: ranks[lane].map((rank, at) => {
        const x = runStart(at) + RUN.pad + reach;
        return { x, y: ys[at], label: measureMarkerLabel(String(rank), { size: MARKER_SIZE, measureText }), value: values[lane][at], valueX: x + reach + RUN.valueGap, valueY: roundCoordinate(ys[at] - values[lane][at].height / 2) };
      }),
      finish: { x: laneEnd, y: ys[last], label: measureMarkerLabel(String(ranks[lane][last]), { size: MARKER_SIZE, measureText }) },
      move: { arrow: moveArrow(moveX, ys[last], places), text: moveText, textX: moveX + MOVE.arrow + MOVE.textGap, textY: moveText && roundCoordinate(ys[last] - moveText.height / 2), width: MOVE.arrow + (moveText ? MOVE.textGap + moveText.width : 0) },
    };
  });
  // Paint order within each turn: lanes that drop go underneath, lanes that climb pass in front.
  turns.sort((a, b) => a.at - b.at || a.climb - b.climb || a.lane - b.lane);

  const checkerTop = top - FINISH.reach, checkerRows = Math.ceil((lanesBottom + FINISH.reach - checkerTop) / FINISH.square);
  const checker = Array.from({ length: checkerRows * FINISH.columns }, (_, cell) => {
    const row = Math.floor(cell / FINISH.columns), col = cell % FINISH.columns;
    return { x: finishX + col * FINISH.square, y: checkerTop + row * FINISH.square, dark: (row + col) % 2 === 0 };
  });
  const checkerBottom = checkerTop + checkerRows * FINISH.square;

  return {
    width: evenCeil(moveX + Math.max(...lanes.map((lane) => lane.move.width)) + padding),
    height: evenCeil(Math.max(checkerBottom, lanesBottom + LANE.shadow) + padding),
    padding, nameRight: padding + nameColumn, label,
    periods: periodTexts.map((text, at) => ({ text, x: runStart(at) + RUN.pad + reach })),
    guideTop: top - FINISH.reach, guideBottom: lanesBottom + FINISH.reach,
    lanes, flats, turns, checker, square: FINISH.square,
  };
}

function Piece({ piece, tone, panel, shadow, ink, dash }) {
  return <g>
    {shadow && <path d={piece.shadow} fill={ink} fillOpacity={LANE.shadowOpacity} />}
    <path d={piece.outline} fill={tone} />
    {dash && <path d={piece.center} fill="none" stroke={dash} strokeWidth={DASH.width} strokeDasharray={DASH.pattern} />}
    {piece.edges.map((edge, index) => <path key={index} d={edge} fill="none" stroke={panel} strokeWidth={LANE.gapEdge} strokeLinejoin="round" />)}
  </g>;
}

export function BumpRaceBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const panel = colors.soft, shadow = theme.mode !== "dark";
  const tones = seriesColors(layout.lanes.length, { palette: options.palette || colors.palette, theme });
  const dashes = tones.map((tone) => mixHex(tone, colors.surface, DASH.tint));
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={panel} border={false} finish="flat" lift={false} />
    <TextLines textLines={layout.label} x={layout.padding} y={layout.padding} textColor={colors.muted} />
    {layout.periods.map((period, at) => <g key={at}>
      <TextLines textLines={period.text} x={period.x} y={layout.padding} anchor="middle" />
      <Connector x1={period.x} y1={layout.guideTop} x2={period.x} y2={layout.guideBottom} lineWidth={1} dash="dotted" />
    </g>)}
    {layout.flats.map((piece, index) => <Piece key={`f${index}`} piece={piece} tone={tones[piece.lane]} panel={panel} shadow={shadow} ink={colors.strong} />)}
    {layout.turns.map((piece, index) => <Piece key={`t${index}`} piece={piece} tone={tones[piece.lane]} panel={panel} shadow={shadow} ink={colors.strong} dash={dashes[piece.lane]} />)}
    {layout.checker.map((cell, index) => <rect key={index} x={cell.x} y={cell.y} width={layout.square} height={layout.square} fill={cell.dark ? colors.strong : colors.surface} fillOpacity={FINISH.opacity} />)}
    {layout.lanes.map((lane) => {
      const tone = tones[lane.index], shade = accentShade(tone, theme), ink = textOn(tone);
      return <g key={lane.index}>
        <TextLines textLines={lane.name} x={layout.nameRight} y={lane.nameY} anchor="end" />
        {lane.chevrons.map((chevron, index) => <path key={index} d={chevron} fill={dashes[lane.index]} />)}
        {lane.markers.map((marker, at) => <g key={at}>
          <Marker x={marker.x} y={marker.y} size={MARKER_SIZE} color={tone} label={marker.label} backdrop={tone} />
          <TextLines textLines={marker.value} x={marker.valueX} y={marker.valueY} textColor={ink} />
        </g>)}
        <Marker x={lane.finish.x} y={lane.finish.y} size={MARKER_SIZE} kind="solid" color={shade} label={lane.finish.label} backdrop={tone} />
        <path d={lane.move.arrow} fill={shade} />
        {lane.move.text && <TextLines textLines={lane.move.text} x={lane.move.textX} y={lane.move.textY} textColor={colors.strong} />}
      </g>;
    })}
  </g>;
}
