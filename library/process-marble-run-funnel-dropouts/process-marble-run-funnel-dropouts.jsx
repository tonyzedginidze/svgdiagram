import React from "react";
import {
  englishLabels,
  SolidShadow, StyleSolid, TYPE_SCALE, TextLines, amountFormatter, boxFaces, contactShadow, countShareText, evenCeil, itemColors, measureLines, mixHex, paletteColor,
  rampColors, roundCoordinate, scopedId, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The run is seen square to its board: u runs right, z up, v out of the board toward the viewer, drawn down and left
// these shares of a unit, so the tops and right ends of the tracks show.
const VIEW = Object.freeze({ depthX: 0.42, depthY: 0.3 });
// One marble: its diameter.
const MARBLE = Object.freeze({ diameter: 18 });
// A track: its fall per unit of run, the run's least length, the empty run left above the longest queue, plank
// thickness, and its depth out of the board (a marble's channel plus the front lip).
const TRACK = Object.freeze({ slope: 0.08, minRun: 380, headroom: 44, thickness: 10, channel: MARBLE.diameter + 2 });
// The front lip that keeps marbles in their channel: its depth and its height above the track.
const LIP = Object.freeze({ depth: 5, height: 6 });
// The gate pin at a track's low end that holds its queue: width along the track, height, and inset from the end.
const GATE = Object.freeze({ width: 6, height: 16, inset: 4 });
// The chute off a track's low end: its fall per unit of run, and the gap from the track's end to its tray.
const CHUTE = Object.freeze({ slope: 0.34, edge: 22 });
// A tray of lost marbles: marbles per row, wall and floor thickness, front wall height, the room above its top row and
// the clearance under the chute's end.
const TRAY = Object.freeze({ columns: 4, wall: 5, floor: 6, front: 8, headroom: 4, clear: 5 });
// The least drop from one track's low end to the next track's high end, beyond the plank and its depth.
const TURN = Object.freeze({ clearance: 14 });
// Text on the board: stage label width, its inset from the track's end, the gap to the track and to what is above,
// the tray label width and its gap under the tray, and the gap between label lines.
const LABEL = Object.freeze({ width: 176, inset: 8, gap: 8, lossWidth: 104, lossGap: 8, lineGap: 2 });
// The backboard: thickness, room above the top label and track, beside the trays and under the lowest part.
const BOARD = Object.freeze({ thickness: 12, top: 14, side: 18, bottom: 16 });
// The plinth the board stands in: overhang past the board, depth behind and in front, padding around its note.
const PLINTH = Object.freeze({ overhang: 12, back: 6, front: 30, pad: 8, contact: 3 });
// Wood is a fixed amber mixed toward the card surface: pale for the board, deeper for tracks and trays, darker pins.
const WOOD = Object.freeze({ board: 0.74, plinth: 0.55, track: 0.4, gate: 0.32, grain: 0.3, grainOpacity: 0.35 });
// Ramp of stage colors when one accent is used: the first stage's mix toward the card surface.
const RAMP = Object.freeze({ faintest: 0.45 });

const project = ([u, v, z]) => [roundCoordinate(u - v * VIEW.depthX), roundCoordinate(-z + v * VIEW.depthY)];
const ROW_PITCH = (MARBLE.diameter * Math.sqrt(3)) / 2;
const RISE = Math.hypot(1, TRACK.slope);

// A plank following a profile of [u, z] top points from left to right, thickness below its top, spanning v0 to v1:
// its top strip, its front face (+v) and its right end, in StyleSolid's face shape.
function plankFaces(profile, thickness, [v0, v1]) {
  const back = profile.map(([u, z]) => project([u, v0, z])), front = profile.map(([u, z]) => project([u, v1, z]));
  const under = profile.map(([u, z]) => project([u, v1, z - thickness]));
  const [u, z] = profile.at(-1);
  return {
    top: [...back, ...[...front].reverse()],
    sides: [
      { facing: "left", points: [...front, ...[...under].reverse()] },
      { facing: "right", points: [[u, v1, z - thickness], [u, v0, z - thickness], [u, v0, z], [u, v1, z]].map(project) },
    ],
  };
}

// The track's top height at u: its high end at `high`, falling toward its low end on side `dir` (1 right, -1 left).
const trackTop = (track, u) => track.high - TRACK.slope * (track.dir > 0 ? u - track.from : track.to - u);

export function layoutMarbleRun({ lostLabel, markValue, stages, unit }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const r = MARBLE.diameter / 2, depth = TRACK.channel + LIP.depth, channelMiddle = TRACK.channel / 2;
  const values = stages.map((stage) => stage.value), counts = values.map((value) => value / markValue);
  const losses = values.slice(1).map((value, index) => values[index] - value);
  const format = amountFormatter([markValue, ...values, ...losses], undefined, localize.language);
  const line = (text, textStyle) => measureLines([text], { style: textStyle, measureText });

  const labels = stages.map((stage, index) => {
    const name = wrapLines(stage.title, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText });
    const count = line(`${format(stage.value)} ${unit}`, TYPE_SCALE.bodyStrong);
    const rate = index ? line(localize("{0} of previous", [countShareText(stage.value, values[index - 1], localize.language)]), TYPE_SCALE.small) : null;
    const parts = [{ lines: name, tone: "strong" }, { lines: count, tone: "strong" }, ...(rate ? [{ lines: rate, tone: "body" }] : [])];
    const height = parts.reduce((sum, part) => sum + part.lines.height, 0) + LABEL.lineGap * (parts.length - 1);
    return { parts, height, width: Math.ceil(Math.max(...parts.map((part) => part.lines.width))) };
  });
  const lossLabels = losses.map((loss) => {
    const amount = line(format(loss), TYPE_SCALE.bodyStrong);
    const name = wrapLines(lostLabel, { style: TYPE_SCALE.small, maxWidth: LABEL.lossWidth, wordCap: Infinity, measureText });
    return { amount, name, height: amount.height + name.height, width: Math.ceil(Math.max(amount.width, name.width)) };
  });

  // Trays: one size for all, as deep as the largest loss needs; centered in a side margin wide enough for its label.
  const lossCounts = losses.map((loss) => loss / markValue);
  const rows = Math.max(1, Math.ceil(Math.max(...lossCounts) / TRAY.columns));
  const trayInner = TRAY.columns * MARBLE.diameter + r + 2, trayHalf = trayInner / 2 + TRAY.wall;
  const trayHeight = MARBLE.diameter + (rows - 1) * ROW_PITCH + TRAY.headroom, trayDepth = MARBLE.diameter + 4 + TRAY.wall;
  const region = Math.max(trayHalf * 2, ...lossLabels.map((label) => label.width));
  const chuteRun = CHUTE.edge + region / 2;
  const margin = Math.ceil(chuteRun + region / 2 + BOARD.side);
  const run = Math.ceil(Math.max(TRACK.minRun, Math.max(...counts) * MARBLE.diameter / RISE + GATE.inset + GATE.width + TRACK.headroom, Math.max(...labels.map((label) => label.width)) + LABEL.inset * 2));
  const from = margin, to = margin + run, boardWidth = margin * 2 + run, fall = TRACK.slope * run;

  // How far a tray's label reaches below its track's low end: chute, rim, marbles, floor and label.
  const chuteFall = chuteRun * CHUTE.slope;
  const rimBelow = chuteFall + TRACK.thickness + TRAY.clear, floorBelow = rimBelow + trayHeight;
  const trayReach = floorBelow + TRAY.floor + trayDepth * VIEW.depthY + LABEL.lossGap + Math.max(...lossLabels.map((label) => label.height));
  // Trays on one side are two turns apart; the turns between make room for each tray and its label.
  const trayDrop = Math.ceil((trayReach + LABEL.gap + LIP.height - 2 * fall) / 2);
  const minDrop = Math.max(TRACK.thickness + depth * VIEW.depthY + TURN.clearance, trayDrop);

  // Where a stage label may sit: on the board just above its own queue, at the track's low end.
  const labelSpan = (track, label) => (track.dir > 0 ? [to - LABEL.inset - label.width, to - LABEL.inset] : [from + LABEL.inset, from + LABEL.inset + label.width]);
  const marbleTopY = (track, u) => -(trackTop(track, u) + r * RISE + r) + channelMiddle * VIEW.depthY;
  const plankBottomY = (track, u) => -(trackTop(track, u) - TRACK.thickness) + depth * VIEW.depthY;

  const tracks = [];
  stages.forEach((stage, index) => {
    const dir = index % 2 === 0 ? 1 : -1, label = labels[index];
    const track = { index, dir, from, to, high: 0 };
    if (index) {
      const above = tracks[index - 1];
      track.high = above.high - fall;
      const span = labelSpan(track, label);
      const floor = Math.min(...span.map((u) => marbleTopY(track, u)));
      const ceiling = Math.max(...span.map((u) => plankBottomY(above, u)));
      track.high -= Math.max(minDrop, Math.ceil(ceiling + LABEL.gap * 2 + label.height - floor));
    }
    const span = labelSpan(track, label);
    track.labelTop = roundCoordinate(Math.min(...span.map((u) => marbleTopY(track, u))) - LABEL.gap - label.height);
    track.labelX = track.dir > 0 ? span[1] : span[0];
    tracks.push(track);
  });

  const solids = tracks.map((track) => {
    const low = track.dir > 0 ? to : from, lowTop = track.high - fall;
    const chute = track.index < stages.length - 1 ? [low + track.dir * chuteRun, lowTop - chuteFall] : null;
    const ends = track.dir > 0 ? [[from, track.high], [to, lowTop]] : [[from, lowTop], [to, track.high]];
    const profile = chute ? (track.dir > 0 ? [...ends, chute] : [chute, ...ends]) : ends;
    const gateUphill = low - track.dir * (GATE.inset + GATE.width);
    const gateFrom = Math.min(gateUphill, low - track.dir * GATE.inset);
    const marbles = Array.from({ length: counts[track.index] }, (_, at) => {
      const u = gateUphill - (track.dir * (r + at * MARBLE.diameter)) / RISE;
      return project([u, channelMiddle, trackTop(track, u) + r * RISE]);
    });
    return {
      index: track.index,
      plank: plankFaces(profile, TRACK.thickness, [0, depth]),
      lip: plankFaces(profile.map(([u, z]) => [u, z + LIP.height]), LIP.height, [TRACK.channel, depth]),
      grain: profile.map(([u, z]) => project([u, depth, z - TRACK.thickness / 2])),
      gate: boxFaces(project, [gateFrom, 1, trackTop(track, gateUphill)], [GATE.width, TRACK.channel - 1, GATE.height]),
      marbles,
      chute,
    };
  });

  const trays = solids.filter((solid) => solid.chute).map((solid) => {
    const [center, chuteEnd] = solid.chute;
    const rim = chuteEnd - TRACK.thickness - TRAY.clear, floor = rim - trayHeight, left = center - trayInner / 2;
    const marbles = Array.from({ length: lossCounts[solid.index] }, (_, slot) => {
      const row = Math.floor(slot / TRAY.columns), column = slot % TRAY.columns;
      return project([left + 1 + r + column * MARBLE.diameter + (row % 2 ? r : 0), (trayDepth - TRAY.wall) / 2, floor + r + row * ROW_PITCH]);
    });
    const label = lossLabels[solid.index];
    const labelTop = roundCoordinate(project([center, trayDepth, floor - TRAY.floor])[1] + LABEL.lossGap);
    return {
      index: solid.index, marbles, label, labelTop, x: roundCoordinate(center),
      floor: boxFaces(project, [center - trayHalf, 0, floor - TRAY.floor], [trayHalf * 2, trayDepth, TRAY.floor]),
      left: boxFaces(project, [center - trayHalf, 0, floor], [TRAY.wall, trayDepth, trayHeight]),
      right: boxFaces(project, [center + trayInner / 2, 0, floor], [TRAY.wall, trayDepth, trayHeight]),
      front: boxFaces(project, [left, trayDepth - TRAY.wall, floor], [trayInner, TRAY.wall, TRAY.front]),
    };
  });

  // The board spans from above the top label to below the lowest track, tray and label.
  const contentBottom = Math.max(
    ...tracks.map((track) => Math.max(plankBottomY(track, from), plankBottomY(track, to))),
    ...trays.map((tray) => tray.labelTop + tray.label.height),
  );
  const topY = Math.min(tracks[0].labelTop, -tracks[0].high - LIP.height - GATE.height) - BOARD.top;
  const boardTop = -topY, boardBottom = -(contentBottom + BOARD.bottom);
  const board = boxFaces(project, [0, -BOARD.thickness, boardBottom], [boardWidth, BOARD.thickness, boardTop - boardBottom]);

  const note = wrapLines(localize("Each marble = {0} {1}", [format(markValue), unit]), { style: TYPE_SCALE.small, maxWidth: boardWidth, measureText });
  const plinthHeight = note.height + PLINTH.pad * 2, plinthBase = boardBottom - plinthHeight;
  const plinthOrigin = [-PLINTH.overhang, -BOARD.thickness - PLINTH.back, plinthBase];
  const plinthSize = [boardWidth + PLINTH.overhang * 2, BOARD.thickness + PLINTH.back + PLINTH.front, plinthHeight];
  const plinth = boxFaces(project, plinthOrigin, plinthSize);
  const footprint = [[plinthOrigin[0], plinthOrigin[1]], [plinthOrigin[0] + plinthSize[0], plinthOrigin[1]], [plinthOrigin[0] + plinthSize[0], plinthOrigin[1] + plinthSize[1]], [plinthOrigin[0], plinthOrigin[1] + plinthSize[1]]];
  const shadow = contactShadow(project, footprint, plinthBase, PLINTH.contact);
  const noteAt = project([boardWidth / 2, PLINTH.front, boardBottom]);

  const points = [
    ...Object.values(board).flat(), ...Object.values(plinth).flat(), ...shadow,
    ...solids.flatMap((solid) => [...solid.plank.top, ...solid.plank.sides.flatMap((side) => side.points), ...solid.lip.top, ...Object.values(solid.gate).flat()]),
    ...trays.flatMap((tray) => [tray.floor, tray.left, tray.right, tray.front].flatMap((faces) => Object.values(faces).flat())),
  ];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y));
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  const shift = [roundCoordinate(padding - minX), roundCoordinate(padding - minY)];

  return {
    width: evenCeil(maxX - minX + padding * 2), height: evenCeil(maxY - minY + padding * 2), shift, count: stages.length,
    board, plinth, shadow, note, noteX: noteAt[0], noteY: roundCoordinate(noteAt[1] + PLINTH.pad),
    tracks: tracks.map((track, index) => ({ ...solids[index], label: labels[index], labelTop: track.labelTop, labelX: track.labelX, anchor: track.dir > 0 ? "end" : "start" })),
    trays, radius: r,
  };
}

// A glass marble lit from the upper left: a bright crown falling off to a deeper rim, with one small highlight.
function MarbleGradient({ id, tone, light, ink }) {
  return <radialGradient id={id} cx="0.4" cy="0.36" r="0.68" fx="0.32" fy="0.26">
    <stop offset={0} stopColor={mixHex(tone, light, 0.6)} />
    <stop offset={0.45} stopColor={tone} />
    <stop offset={0.85} stopColor={mixHex(tone, ink, 0.22)} />
    <stop offset={1} stopColor={mixHex(tone, ink, 0.4)} />
  </radialGradient>;
}

function Marble({ at: [x, y], r, gradient, outline, shine }) {
  const hx = roundCoordinate(x - r * 0.32), hy = roundCoordinate(y - r * 0.4);
  return <g>
    <circle cx={x} cy={y} r={roundCoordinate(r - 0.4)} fill={`url(#${gradient})`} stroke={outline} strokeWidth={0.8} />
    <ellipse cx={hx} cy={hy} rx={roundCoordinate(r * 0.3)} ry={roundCoordinate(r * 0.17)} transform={`rotate(-30 ${hx} ${hy})`} fill={shine} fillOpacity={0.75} />
  </g>;
}

const polyline = (points) => points.map((point) => point.join(",")).join(" ");

export function MarbleRunBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const dark = theme.mode === "dark", ink = dark ? colors.soft : colors.strong;
  const accent = options.accent ?? colors.accent;
  const tones = options.colors === "palette"
    ? itemColors(layout.count, { colors: "palette", accent, palette: options.palette || colors.palette })
    : rampColors(accent, layout.count, { faintest: RAMP.faintest, theme });
  const gradients = tones.map((tone) => scopedId("marble-run", [tone, colors.surface, ink]));
  const outlines = tones.map((tone) => mixHex(tone, ink, 0.45));
  const amber = paletteColor("amber");
  const wood = { board: mixHex(amber, colors.surface, WOOD.board), plinth: mixHex(amber, colors.surface, WOOD.plinth), track: mixHex(amber, colors.surface, WOOD.track) };
  const pin = mixHex(wood.track, colors.strong, WOOD.gate), grain = mixHex(wood.track, colors.strong, WOOD.grain);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const marble = (at, index, key) => <Marble key={key} at={at} r={layout.radius} gradient={gradients[index]} outline={outlines[index]} shine={colors.surface} />;

  return <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
    <defs>{tones.map((tone, index) => <MarbleGradient key={index} id={gradients[index]} tone={tone} light={colors.surface} ink={ink} />)}</defs>
    <SolidShadow points={layout.shadow} kind="contact" />
    <StyleSolid faces={layout.plinth} color={wood.plinth} treatment={paint} />
    <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteY} anchor="middle" textColor={colors.strong} />
    <StyleSolid faces={layout.board} color={wood.board} treatment={paint} />

    {layout.tracks.map((track) => <g key={`label-${track.index}`}>
      {track.label.parts.reduce((placed, part, at) => {
        const y = at ? placed.y + track.label.parts[at - 1].lines.height + LABEL.lineGap : track.labelTop;
        placed.items.push(<TextLines key={at} textLines={part.lines} x={track.labelX} y={y} anchor={track.anchor} textColor={colors[part.tone]} />);
        placed.y = y;
        return placed;
      }, { items: [], y: 0 }).items}
    </g>)}

    {layout.trays.map((tray) => <g key={`tray-${tray.index}`}>
      <StyleSolid faces={tray.floor} color={wood.track} treatment={paint} />
      <StyleSolid faces={tray.left} color={wood.track} treatment={paint} />
      {tray.marbles.map((at, slot) => marble(at, tray.index, slot))}
      <StyleSolid faces={tray.front} color={wood.track} treatment={paint} />
      <StyleSolid faces={tray.right} color={wood.track} treatment={paint} />
      <TextLines textLines={tray.label.amount} x={tray.x} y={tray.labelTop} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={tray.label.name} x={tray.x} y={tray.labelTop + tray.label.amount.height} anchor="middle" textColor={colors.body} />
    </g>)}

    {layout.tracks.map((track) => <g key={`track-${track.index}`}>
      <StyleSolid faces={track.plank} color={wood.track} treatment={paint} />
      <polyline points={polyline(track.grain)} fill="none" stroke={grain} strokeOpacity={WOOD.grainOpacity} strokeWidth={0.8} strokeLinecap="round" />
      <StyleSolid faces={track.gate} color={pin} treatment={paint} />
      {track.marbles.map((at, slot) => marble(at, track.index, slot))}
      <StyleSolid faces={track.lip} color={wood.track} treatment={paint} />
    </g>)}
  </g>;
}
