import React from "react";
import {
  englishLabels,
  Surface, TYPE_SCALE, TextFitError, TextLines, amountFormatter, centeredBaseline, evenCeil, measureLines, mixHex, roundCoordinate, scopedId, styleGeometry, styleText, sumAmounts,
  useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A ball's diameter, the most rows a bin stacks, and how many balls a bin holds side by side.
const BALL = Object.freeze({ diameter: 20, rows: 14, across: [1, 2, 3] });
// A bin: the gap between its balls and its walls, a divider's thickness, the room above the tallest pile and its count,
// and the gap between a pile and its count.
const BIN = Object.freeze({ gap: 2, wall: 6, headroom: 8, countGap: 3 });
// The narrowest board interior the corner totals need beside the peg triangle.
const BOARD = Object.freeze({ minWidth: 300 });
// A peg's radius, the row pitch as a share of the bin pitch within its bounds, the clearance from the last row to the
// divider tops, and the offset of its cast shadow.
const PEG = Object.freeze({ radius: 5, rowShare: 0.62, row: [22, 32], clearance: 12, shadow: [1.5, 2.5] });
// The hopper over the first peg: its gap below the frame, height, half-width of its mouth in bin pitches, half-width
// of its neck in ball diameters, its slats' thickness and its gap above the first peg row.
const HOPPER = Object.freeze({ top: 8, height: 30, mouth: 1.5, neck: 0.75, slat: 7, gap: 16 });
// The frame's bevel width all round the board.
const FRAME = Object.freeze({ width: 16 });
// Under the board: tick length, the gap from tick to edge value, the least gap between edge values, the gap to the
// axis name, and the dashed target line's overhang past the tick.
const RULER = Object.freeze({ tick: 6, labelGap: 3, labelSpace: 8, axisGap: 6 });
// The side totals in the board's upper corners: inset from the frame, clearance from pegs and hopper, least width.
const CORNER = Object.freeze({ inset: 12, clear: 10, minWidth: 64 });
// The key under the axis name: its gap, a ball's diameter, the gap to its text, the dashed swatch's length, the gap
// between entries.
const KEY = Object.freeze({ gap: 12, ball: 14, textGap: 6, dash: 22, entryGap: 24, rowGap: 6 });
const DASH = "5 4";

const point = ([x, y]) => `${roundCoordinate(x)},${roundCoordinate(y)}`;

function chooseBins({ bins, maxBalls, countWidth }) {
  const candidates = BALL.across.map((across) => {
    const inner = across * BALL.diameter + 2 * BIN.gap;
    return { across, inner, rows: Math.ceil(maxBalls / across), width: bins * inner + (bins - 1) * BIN.wall };
  }).filter((entry) => entry.rows <= BALL.rows);
  const fits = candidates.filter((entry) => countWidth <= entry.inner + BIN.wall);
  if (fits.length) return fits.find((entry) => entry.width >= BOARD.minWidth) ?? fits.at(-1);
  const fullest = candidates.at(-1);
  const inner = evenCeil(Math.max(fullest.inner, countWidth + 2 * BIN.gap));
  return { ...fullest, inner, width: bins * inner + (bins - 1) * BIN.wall };
}

// Each ball's center in a bin, rows filled from the floor, a partial top row centered.
function pile(balls, { across, inner }, left, floor) {
  return Array.from({ length: balls }, (_, index) => {
    const row = Math.floor(index / across), inRow = Math.min(across, balls - row * across), column = index % across;
    const offset = (inner - inRow * BALL.diameter) / 2;
    return [roundCoordinate(left + offset + (column + 0.5) * BALL.diameter), roundCoordinate(floor - (row + 0.5) * BALL.diameter)];
  });
}

// Wrap a corner total into the free space beside the hopper and pegs, narrowing until no obstacle in its rows remains.
function cornerBlock(lines, { edge, side, top, obstacles, measureText }) {
  let limit = obstacles[0].reach - CORNER.clear;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    if (limit < CORNER.minWidth) return null;
    const blocks = lines.map(([text, style]) => wrapLines(text, { style, maxWidth: limit, wordCap: Infinity, measureText }));
    const height = sumAmounts(blocks.map((block) => block.height));
    const width = Math.max(...blocks.map((block) => block.width));
    const reach = Math.min(...obstacles.filter((obstacle) => obstacle.top < top + height && obstacle.bottom > top).map((obstacle) => obstacle.reach)) - CORNER.clear;
    if (width <= reach) return { blocks, top, x: edge, anchor: side < 0 ? "start" : "end", width, height };
    limit = reach;
  }
  return null;
}

export function layoutGaltonBoard({ label, unit, countLabel, start, binWidth, target, targetLabel, markValue, counts }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const bins = counts.length;
  const edgeValues = Array.from({ length: bins + 1 }, (_, index) => start + index * binWidth);
  const targetEdge = (target - start) / binWidth;
  const below = sumAmounts(counts.slice(0, targetEdge)), above = sumAmounts(counts.slice(targetEdge)), total = sumAmounts(counts);
  const format = amountFormatter([...edgeValues, ...counts, markValue, total], undefined, localize.language);
  const formatUnit = amountFormatter([...edgeValues], { suffix: unit }, localize.language);
  const line = (text, textStyle) => measureLines([text], { style: textStyle, measureText });

  const countTexts = counts.map((count) => line(format(count), TYPE_SCALE.smallStrong));
  const balls = counts.map((count) => count / markValue);
  const bin = chooseBins({ bins, maxBalls: Math.max(...balls), countWidth: Math.max(...countTexts.map((text) => text.width)) });
  const pitch = bin.inner + BIN.wall, D = BALL.diameter;
  const rowPitch = Math.min(PEG.row[1], Math.max(PEG.row[0], Math.round(pitch * PEG.rowShare)));
  const pegRows = bins - 1;

  const edgeTexts = edgeValues.map((value, index) => line(format(value), index === targetEdge ? TYPE_SCALE.smallStrong : TYPE_SCALE.small));
  const overhang = (text) => Math.max(0, text.width / 2 - FRAME.width);
  const frameLeft = padding + overhang(edgeTexts[0]), innerLeft = frameLeft + FRAME.width, innerWidth = bin.width;
  const innerRight = innerLeft + innerWidth, frameRight = innerRight + FRAME.width;
  const centerX = roundCoordinate(innerLeft + innerWidth / 2);

  const frameTop = padding, innerTop = frameTop + FRAME.width;
  const mouth = HOPPER.mouth * pitch, neck = HOPPER.neck * D;
  const cornerTop = innerTop + CORNER.inset;
  const sides = [-1, 1];
  const cornerEdges = [innerLeft + CORNER.inset, innerRight - CORNER.inset];
  const counted = localize.countedUnit(countLabel);
  const totalLines = [
    [[counted.format(format(below)), style.title], [localize("below {0}", [formatUnit(target)]), TYPE_SCALE.small]],
    [[counted.format(format(above)), style.title], [localize("at or above {0}", [formatUnit(target)]), TYPE_SCALE.small]],
  ];
  const firstPossibleHopper = innerTop + HOPPER.top;
  const firstPossiblePeg = firstPossibleHopper + HOPPER.height + HOPPER.gap;
  const firstPossibleDivider = firstPossiblePeg + (pegRows - 1) * rowPitch + PEG.radius + PEG.clearance;
  const obstacles = [
    { top: firstPossibleHopper, bottom: firstPossibleHopper + HOPPER.height, reach: innerWidth / 2 - mouth - CORNER.inset },
    ...Array.from({ length: pegRows }, (_, row) => ({
      top: firstPossiblePeg + row * rowPitch - PEG.radius, bottom: firstPossiblePeg + row * rowPitch + PEG.radius,
      reach: innerWidth / 2 - (row / 2) * pitch - PEG.radius - CORNER.inset,
    })),
    { top: firstPossibleDivider - BIN.headroom, bottom: Infinity, reach: -Infinity },
  ];
  let corners = totalLines.map((lines, index) => cornerBlock(lines, { edge: cornerEdges[index], side: sides[index], top: cornerTop, obstacles, measureText }));
  let hopperTop = firstPossibleHopper;
  if (corners.some((corner) => !corner)) {
    const available = innerWidth - 2 * CORNER.inset;
    const blocks = totalLines.map((lines) => lines.map(([text, type]) =>
      wrapLines(text, { style: type, maxWidth: (available - CORNER.clear) / 2, wordCap: Infinity, measureText })));
    const widths = blocks.map((block) => Math.max(...block.map((line) => line.width)));
    const heights = blocks.map((block) => sumAmounts(block.map((line) => line.height)));
    const stacked = widths[0] + widths[1] + CORNER.clear > available;
    corners = blocks.map((block, index) => ({
      blocks: block, x: cornerEdges[index], anchor: index === 0 ? "start" : "end",
      top: cornerTop + (stacked && index === 1 ? heights[0] + CORNER.clear : 0),
    }));
    hopperTop = cornerTop + (stacked ? heights[0] + heights[1] + CORNER.clear : Math.max(...heights)) + CORNER.clear;
  }
  const hopperBottom = hopperTop + HOPPER.height;
  const firstRow = hopperBottom + HOPPER.gap, lastRow = firstRow + (pegRows - 1) * rowPitch;
  const dividerTop = roundCoordinate(lastRow + PEG.radius + PEG.clearance);
  const countLine = TYPE_SCALE.smallStrong.lineSpacing;
  const floor = roundCoordinate(dividerTop + BIN.headroom + countLine + BIN.countGap + bin.rows * D);
  const frameBottom = floor + FRAME.width;

  const pegs = Array.from({ length: pegRows }, (_, row) => Array.from({ length: row + 1 }, (__, column) => [
    roundCoordinate(centerX + (column - row / 2) * pitch), roundCoordinate(firstRow + row * rowPitch),
  ])).flat();
  const slat = (side) => [[centerX + side * mouth, hopperTop], [centerX + side * neck, hopperBottom - HOPPER.slat], [centerX + side * neck, hopperBottom], [centerX + side * mouth, hopperTop + HOPPER.slat]];
  const hopper = [-1, 1].map((side) => slat(side).map(([x, y]) => [roundCoordinate(x), roundCoordinate(y)]));

  const edgeX = edgeValues.map((_, index) => (index === 0 ? innerLeft : index === bins ? innerRight : roundCoordinate(innerLeft + index * pitch - BIN.wall / 2)));
  const dividers = edgeX.slice(1, -1);
  const binsOut = counts.map((count, index) => {
    const left = innerLeft + index * pitch, cx = roundCoordinate(left + bin.inner / 2);
    const balls = pile(count / markValue, bin, left, floor);
    const pileTop = floor - Math.ceil(count / markValue / bin.across) * D;
    return { index, cx, balls, count: countTexts[index], countTop: roundCoordinate(pileTop - BIN.countGap - countLine) };
  });

  // Edge values every step bins, counted from the target, so the target's own value always shows.
  const widest = Math.max(...edgeTexts.map((text) => text.width));
  const step = Math.ceil((widest + RULER.labelSpace) / pitch);
  const tickBottom = frameBottom + RULER.tick;
  const edges = edgeValues.map((_, index) => ({ index, x: edgeX[index], text: edgeTexts[index], shown: (index - targetEdge) % step === 0, target: index === targetEdge }));
  const edgeTop = tickBottom + RULER.labelGap;
  const axis = wrapLines(`${label} (${unit})`, { style: TYPE_SCALE.smallStrong, maxWidth: innerWidth, measureText });
  const axisTop = edgeTop + TYPE_SCALE.small.lineSpacing + RULER.axisGap;

  const keyTexts = [localize("Each ball: {0} of {1} {2}", [format(markValue), format(total), countLabel]), `${targetLabel}: ${formatUnit(target)}`].map((text) =>
    wrapLines(text, { style: TYPE_SCALE.small, maxWidth: frameRight - frameLeft - KEY.dash - KEY.textGap, wordCap: Infinity, measureText }));
  const keyWidths = [KEY.ball + KEY.textGap + keyTexts[0].width, KEY.dash + KEY.textGap + keyTexts[1].width];
  const keyTop = axisTop + axis.height + KEY.gap;
  const contentWidth = frameRight - frameLeft;
  const oneRow = keyWidths[0] + KEY.entryGap + keyWidths[1] <= contentWidth;
  const keyRowHeight = Math.max(...keyTexts.map((text) => text.height));
  const keyEntries = oneRow
    ? (() => { const left = centerX - (keyWidths[0] + KEY.entryGap + keyWidths[1]) / 2; return [{ x: left, top: keyTop }, { x: left + keyWidths[0] + KEY.entryGap, top: keyTop }]; })()
    : keyWidths.map((width, index) => ({ x: centerX - width / 2, top: keyTop + index * (keyRowHeight + KEY.rowGap) }));
  const keyBottom = keyTop + (oneRow ? keyRowHeight : 2 * keyRowHeight + KEY.rowGap);
  const keyLeft = Math.min(...keyEntries.map((entry) => entry.x)), keyRight = Math.max(...keyEntries.map((entry, index) => entry.x + keyWidths[index]));
  if (keyLeft < padding) throw new TextFitError("The key is wider than the board; shorten countLabel or targetLabel");

  const right = Math.max(frameRight + overhang(edgeTexts[bins]), keyRight);
  return {
    width: evenCeil(right + padding),
    height: evenCeil(keyBottom + padding),
    frame: { left: frameLeft, top: frameTop, right: frameRight, bottom: frameBottom },
    inner: { left: innerLeft, top: innerTop, right: innerRight, bottom: floor },
    pegs, hopper, dividers, dividerTop, floor, bins: binsOut, edges, edgeTop, tickBottom, axis, axisTop, centerX, corners,
    target: { x: edgeX[targetEdge] }, keyEntries: keyEntries.map((entry, index) => ({ ...entry, text: keyTexts[index] })),
  };
}

// Light from the upper left on a sphere: a lit crown, the base tone, a shaded rim.
function SphereGradient({ id, stops }) {
  return <radialGradient id={id} cx="0.42" cy="0.38" r="0.66" fx="0.34" fy="0.28">
    {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
  </radialGradient>;
}

function Bevel({ outer, inner, tones, outline }) {
  const [[oL, oT, oR, oB], [iL, iT, iR, iB]] = [outer, inner];
  const faces = [
    [tones.top, [[oL, oT], [oR, oT], [iR, iT], [iL, iT]]],
    [tones.left, [[oL, oT], [iL, iT], [iL, iB], [oL, oB]]],
    [tones.right, [[oR, oT], [oR, oB], [iR, iB], [iR, iT]]],
    [tones.bottom, [[oL, oB], [iL, iB], [iR, iB], [oR, oB]]],
  ];
  return <g>
    {faces.map(([fill, points], index) => <polygon key={index} points={points.map(point).join(" ")} fill={fill} />)}
    <rect x={oL} y={oT} width={oR - oL} height={oB - oT} rx={2} fill="none" stroke={outline} strokeWidth={1} />
    <rect x={iL} y={iT} width={iR - iL} height={iB - iT} fill="none" stroke={outline} strokeWidth={1} />
  </g>;
}

function Divider({ x, top, bottom, tones, outline }) {
  const half = BIN.wall / 2, capTop = top + half;
  return <g>
    <path d={`M${x - half} ${bottom}V${capTop}A${half} ${half} 0 0 1 ${x + half} ${capTop}V${bottom}Z`} fill={tones.left} stroke={outline} strokeWidth={0.8} />
    <path d={`M${x} ${top}A${half} ${half} 0 0 1 ${x + half} ${capTop}V${bottom}H${x}Z`} fill={tones.right} />
  </g>;
}

export function GaltonBoardBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const [light, shade] = dark ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const accent = options.accent ?? colors.accent;
  const frameBase = mixHex(colors.edge, colors.muted, 0.35);
  const tones = { top: mixHex(frameBase, light, 0.55), left: mixHex(frameBase, light, 0.3), right: mixHex(frameBase, shade, 0.1), bottom: mixHex(frameBase, shade, 0.2) };
  const outline = mixHex(frameBase, shade, 0.3);
  const ballStops = [[0, mixHex(accent, light, 0.6)], [0.45, accent], [0.85, mixHex(accent, shade, 0.22)], [1, mixHex(accent, shade, 0.38)]];
  const pegStops = [[0, light], [0.5, mixHex(colors.muted, light, 0.55)], [1, mixHex(colors.muted, shade, 0.2)]];
  const ids = {
    ballFill: scopedId("galton-ball-fill", ballStops.flat()), pegFill: scopedId("galton-peg-fill", pegStops.flat()),
  };
  ids.ball = scopedId("galton-ball", [ids.ballFill, BALL.diameter]);
  ids.peg = scopedId("galton-peg", [ids.pegFill, PEG.radius, dark]);
  const r = BALL.diameter / 2, ballOutline = mixHex(accent, shade, 0.45);
  const { frame, inner } = layout;
  const keyBall = KEY.ball / 2;
  const centerOf = (entry) => roundCoordinate(centeredBaseline(entry.top, entry.text.style) - entry.text.style.size * 0.36);

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <defs>
      <SphereGradient id={ids.ballFill} stops={ballStops} />
      <SphereGradient id={ids.pegFill} stops={pegStops} />
      <g id={ids.ball}>
        <circle r={r - 0.4} fill={`url(#${ids.ballFill})`} stroke={ballOutline} strokeWidth={0.8} />
        <ellipse cx={roundCoordinate(-r * 0.34)} cy={roundCoordinate(-r * 0.42)} rx={roundCoordinate(r * 0.3)} ry={roundCoordinate(r * 0.17)} transform={`rotate(-30 ${roundCoordinate(-r * 0.34)} ${roundCoordinate(-r * 0.42)})`} fill={light} fillOpacity={0.7} />
      </g>
      <g id={ids.peg}>
        {!dark && <circle cx={PEG.shadow[0]} cy={PEG.shadow[1]} r={PEG.radius} fill={colors.strong} fillOpacity={0.16} />}
        <circle r={PEG.radius} fill={`url(#${ids.pegFill})`} stroke={mixHex(colors.muted, shade, 0.3)} strokeWidth={0.8} />
      </g>
    </defs>

    <rect x={inner.left} y={inner.top} width={inner.right - inner.left} height={inner.bottom - inner.top} fill={colors.surface} />
    {!dark && <path d={`M${inner.left} ${inner.bottom}V${inner.top}H${inner.right}`} fill="none" stroke={colors.strong} strokeOpacity={0.08} strokeWidth={6} />}

    {layout.corners.map((corner, index) => {
      let top = corner.top;
      return <g key={index}>{corner.blocks.map((block, blockIndex) => {
        const y = top;
        top += block.height;
        return <TextLines key={blockIndex} textLines={block} x={corner.x} y={y} anchor={corner.anchor} textColor={blockIndex ? colors.muted : colors.strong} />;
      })}</g>;
    })}

    {layout.hopper.map((points, index) => <polygon key={index} points={points.map(point).join(" ")} fill={index ? tones.right : tones.left} stroke={outline} strokeWidth={0.8} strokeLinejoin="round" />)}
    {layout.pegs.map(([x, y], index) => <use key={index} href={`#${ids.peg}`} x={x} y={y} />)}
    {layout.dividers.map((x, index) => <Divider key={index} x={x} top={layout.dividerTop} bottom={layout.floor} tones={tones} outline={outline} />)}

    {layout.bins.map((bin) => <g key={bin.index}>
      {bin.balls.map(([x, y], index) => <use key={index} href={`#${ids.ball}`} x={x} y={y} />)}
      <TextLines textLines={bin.count} x={bin.cx} y={bin.countTop} anchor="middle" textColor={colors.strong} />
    </g>)}

    <Bevel outer={[frame.left, frame.top, frame.right, frame.bottom]} inner={[inner.left, inner.top, inner.right, inner.bottom]} tones={tones} outline={outline} />

    {layout.edges.map((edge) => <g key={edge.index}>
      <line x1={edge.x} y1={frame.bottom} x2={edge.x} y2={layout.tickBottom} stroke={colors.line} strokeWidth={1} />
      {edge.shown && <TextLines textLines={edge.text} x={edge.x} y={layout.edgeTop} anchor="middle" textColor={edge.target ? colors.strong : colors.muted} />}
    </g>)}
    <line x1={layout.target.x} y1={layout.dividerTop - 2} x2={layout.target.x} y2={layout.tickBottom} stroke={colors.strong} strokeWidth={1.6} strokeDasharray={DASH} />
    <TextLines textLines={layout.axis} x={layout.centerX} y={layout.axisTop} anchor="middle" textColor={colors.body} />

    {layout.keyEntries.map((entry, index) => <g key={index}>
      {index === 0
        ? <use href={`#${ids.ball}`} transform={`translate(${roundCoordinate(entry.x + keyBall)} ${centerOf(entry)}) scale(${KEY.ball / BALL.diameter})`} />
        : <line x1={entry.x} y1={centerOf(entry)} x2={entry.x + KEY.dash} y2={centerOf(entry)} stroke={colors.strong} strokeWidth={1.6} strokeDasharray={DASH} />}
      <TextLines textLines={entry.text} x={entry.x + (index === 0 ? KEY.ball : KEY.dash) + KEY.textGap} y={entry.top} textColor={colors.body} />
    </g>)}
  </g>;
}
