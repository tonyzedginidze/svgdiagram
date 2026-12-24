import React from "react";
import {
  englishLabels,
  Connector, Pill, STATUS_TONES, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, accentTint, amountFormatter, boxFaces, castShadow, contactShadow, evenCeil,
  measurePill, mixHex, paletteColor, prismFaceFills, roundCoordinate, styleGeometry, textOn, uprightFaceTransform, useTheme, wordFitWidth, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// The view: page px per grid unit, turned azimuth degrees so the panel's open front faces the reader with its right side
// in view, seen from elevation degrees above the floor.
const VIEW = Object.freeze({ scale: 30, azimuth: 28, elevation: 22 });
// The steel box in grid units: wall thickness, depth front to back, side margin inside the walls, room above the top
// row (for the 100% labels and the top wall's overhang) and below the bottom row.
const PANEL = Object.freeze({ wall: 0.18, depth: 1.2, margin: 0.4, top: 1.3, bottom: 0.55 });
// A breaker: width, height, how far it stands off the back plate, the row pitch (stretched up to maxPitch when the
// directory card makes the panel taller), its gap to its load bar, and the gap to the bus bar between the columns.
const BREAKER = Object.freeze({ width: 2.2, height: 0.9, depth: 0.6, pitch: 1.25, maxPitch: 1.7, gap: 0.4, busGap: 0.3 });
// The bus bar between the two columns: width and stand-off.
const BUS = Object.freeze({ width: 0.5, depth: 0.25 });
// The switch: slot length, height and inset from the breaker's inner end; the handle's width, height and stand-off;
// the circuit number's inset from the outer end.
const SWITCH = Object.freeze({ slot: 1.1, slotHeight: 0.34, inset: 0.15, handle: [0.34, 0.24, 0.25], number: 0.18 });
// The load bar: full track length (the scale's top), bar height and stand-off, the recessed track's margin around it,
// and how far the 100% tick reaches past the track.
const BAR = Object.freeze({ length: 2.2, height: 0.3, depth: 0.1, track: 0.06, tick: 0.16, labelGap: 0.08 });
// The door: thickness, hinge knuckle size (u, v, z) and the knuckles' inset from the door's top and bottom.
const DOOR = Object.freeze({ thickness: 0.3, hinge: [0.16, 0.16, 0.7], hingeInset: 0.7 });
// The directory card on the door in page px: its inset from the door's edges, padding, column gap and row gap.
const CARD = Object.freeze({ inset: 12, padding: 12, gap: 10, rowGap: 6, headerGap: 4, rowPad: 3 });
// Colors: steel is slate mixed pale toward the surface, the interior plate paler, breakers slate deepened toward the
// ink, and recesses (switch slots, bar tracks) steel shaded toward the ink.
const COLOR = Object.freeze({ steel: 0.55, plate: 0.45, breaker: 0.45, recess: 0.45 });
const SHADOW = Object.freeze({ contact: 0.15 });
// The scale's floor: the track always reaches at least 100%.
const FULL_LOAD = 100;

const radians = (degrees) => (degrees * Math.PI) / 180;
const turn = [Math.cos(radians(VIEW.azimuth)), Math.sin(radians(VIEW.azimuth))];
const tilt = [Math.sin(radians(VIEW.elevation)), Math.cos(radians(VIEW.elevation))];
const project = ([u, v, z]) => [
  roundCoordinate(VIEW.scale * (u * turn[0] - v * turn[1])),
  roundCoordinate(VIEW.scale * ((u * turn[1] + v * turn[0]) * tilt[0] - z * tilt[1])),
];
const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});
const box = (from, to) => boxFaces(project, from, [to[0] - from[0], to[1] - from[1], to[2] - from[2]]);
// A flat rectangle on a plane facing the reader (constant v), from u0 to u1 and z0 to z1.
const plane = (u0, u1, v, z0, z1) => [[u0, v, z0], [u1, v, z0], [u1, v, z1], [u0, v, z1]].map(project);

// The u positions of the two columns, left to right: load track then breaker on the left, breaker then load track on
// the right, the bus bar between, and the right margin widened so the right wall's front edge never hides a track.
function columnsAcross(extraWidth = 0) {
  const { wall, depth, margin } = PANEL;
  const rightMargin = margin + (depth - wall) * (turn[1] / turn[0]);
  const leftTrack = wall + margin + extraWidth / 2, leftBreaker = leftTrack + BAR.length + BREAKER.gap;
  const bus = leftBreaker + BREAKER.width + BREAKER.busGap, rightBreaker = bus + BUS.width + BREAKER.busGap;
  const rightTrack = rightBreaker + BREAKER.width + BREAKER.gap;
  return { columns: [{ track: leftTrack, breaker: leftBreaker, inward: 1 }, { track: rightTrack, breaker: rightBreaker, inward: -1 }], bus, width: rightTrack + BAR.length + rightMargin + wall + extraWidth / 2 };
}

// One breaker at column and its slot's bottom height z: body, switch slot and handle (thrown inward when on, centered
// when tripped), the load bar to scale on its recessed track, the 100% tick, and where its number sits.
function breakerAt(breaker, column, z, scaleTop) {
  const { wall } = PANEL, front = wall + BREAKER.depth, middle = z + BREAKER.height / 2;
  const u0 = column.breaker, u1 = u0 + BREAKER.width;
  const slotInner = column.inward > 0 ? u1 - SWITCH.inset : u0 + SWITCH.inset, slotOuter = slotInner - column.inward * SWITCH.slot;
  const slotCenter = (slotInner + slotOuter) / 2, [handleWidth, handleHeight, handleDepth] = SWITCH.handle;
  const handleCenter = breaker.flagged ? slotCenter : slotInner - column.inward * (SWITCH.inset / 2 + handleWidth / 2);
  const barLow = middle - BAR.height / 2, barHigh = middle + BAR.height / 2, barEnd = column.track + (BAR.length * breaker.loadPercent) / scaleTop;
  const tickU = column.track + (BAR.length * FULL_LOAD) / scaleTop, trackLow = barLow - BAR.track, trackHigh = barHigh + BAR.track;
  const numberU = column.inward > 0 ? u0 + SWITCH.number : u1 - SWITCH.number;
  return {
    ...breaker,
    body: box([u0, wall, z], [u1, front, z + BREAKER.height]),
    slot: plane(Math.min(slotInner, slotOuter), Math.max(slotInner, slotOuter), front, middle - SWITCH.slotHeight / 2, middle + SWITCH.slotHeight / 2),
    handle: box([handleCenter - handleWidth / 2, front, middle - handleHeight / 2], [handleCenter + handleWidth / 2, front + handleDepth, middle + handleHeight / 2]),
    track: plane(column.track - BAR.track, column.track + BAR.length + BAR.track, wall, trackLow, trackHigh),
    bar: breaker.loadPercent > 0 ? box([column.track, wall, barLow], [barEnd, wall + BAR.depth, barHigh]) : null,
    ticks: [[project([tickU, wall, trackHigh]), project([tickU, wall, trackHigh + BAR.tick])], [project([tickU, wall, trackLow - BAR.tick]), project([tickU, wall, trackLow])]],
    tickTop: [tickU, wall, trackHigh + BAR.tick + BAR.labelGap],
    number: { at: [numberU, front, middle], anchor: column.inward > 0 ? "start" : "end" },
  };
}

// The directory card's rows, measured for a card of the given width.
function directoryCard({ breakers, valueLabel, flagLabel }, measureText, width, localize) {
  const format = amountFormatter(breakers.map((breaker) => breaker.loadPercent), undefined, localize.language);
  const numbers = breakers.map((_, index) => wrapLines(String(index + 1), { style: TYPE_SCALE.smallStrong, maxWidth: 40, measureText }));
  const loads = breakers.map((breaker) => wrapLines(`${format(breaker.loadPercent)}${localize.percent}`, { style: TYPE_SCALE.bodyStrong, maxWidth: 80, measureText }));
  const heading = wrapEyebrow(valueLabel, { maxWidth: 160, measureText });
  const flag = measurePill(flagLabel, { size: "sm", measureText });
  const numberWidth = Math.ceil(Math.max(...numbers.map((lines) => lines.width)));
  const loadWidth = Math.ceil(Math.max(heading.width, ...loads.map((lines) => lines.width)));
  const fixedWidth = 2 * CARD.padding + numberWidth + loadWidth + flag.width + 3 * CARD.gap;
  const baseNameWidth = Math.max(1, width - fixedWidth);
  const nameWidth = Math.max(...breakers.map(({ label }) => wordFitWidth(label, TYPE_SCALE.bodyStrong, { maxWidth: baseNameWidth, wordCap: Infinity, measureText })));
  width = Math.max(width, fixedWidth + nameWidth);
  const names = breakers.map((breaker) => wrapLines(breaker.label, { style: TYPE_SCALE.bodyStrong, maxWidth: nameWidth, measureText }));
  let y = CARD.padding + heading.height + CARD.headerGap;
  const rows = breakers.map((breaker, index) => {
    const height = Math.max(names[index].height, flag.height) + 2 * CARD.rowPad, row = { top: y, height, number: numbers[index], name: names[index], load: loads[index], flagged: breaker.flagged };
    y += height + CARD.rowGap;
    return row;
  });
  const columns = { number: CARD.padding, name: CARD.padding + numberWidth + CARD.gap, loadEnd: width - CARD.padding - flag.width - CARD.gap, flag: width - CARD.padding - flag.width };
  return { width, height: y - CARD.rowGap + CARD.padding, heading, flag, rows, columns };
}

export function layoutBreakerPanel(parameters, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const { breakers } = parameters, { wall, depth, top, bottom } = PANEL;
  const baseWidth = columnsAcross().width;
  const card = directoryCard(parameters, measureText, VIEW.scale * baseWidth - 2 * CARD.inset, localize);
  const { columns, bus, width } = columnsAcross(Math.max(0, (card.width + 2 * CARD.inset) / VIEW.scale - baseWidth));
  const rows = Math.ceil(breakers.length / 2);
  const breakersHeight = 2 * wall + bottom + top + (rows - 1) * BREAKER.pitch + BREAKER.height;
  const height = Math.max(breakersHeight, (card.height + 2 * CARD.inset) / (VIEW.scale * tilt[1]));
  const scaleTop = Math.max(FULL_LOAD, ...breakers.map((breaker) => breaker.loadPercent));
  const room = height - 2 * wall - bottom - top - BREAKER.height;
  const pitch = rows > 1 ? Math.min(BREAKER.maxPitch, room / (rows - 1)) : 0;
  const lowest = wall + bottom + (room - (rows - 1) * pitch) / 2;
  const placed = breakers.map((breaker, index) => breakerAt(breaker, columns[index % 2], lowest + (rows - 1 - Math.floor(index / 2)) * pitch, scaleTop));
  placed.forEach((breaker, index) => { breaker.number.lines = wrapLines(String(index + 1), { style: TYPE_SCALE.smallStrong, maxWidth: 40, measureText }); });
  const topRow = placed.slice(0, 2);

  const shell = {
    back: box([0, 0, 0], [width, wall, height]),
    left: box([0, wall, 0], [wall, depth, height]),
    bottom: box([wall, wall, 0], [width - wall, depth, wall]),
    top: box([wall, wall, height - wall], [width - wall, depth, height]),
    right: box([width - wall, wall, 0], [width, depth, height]),
    plate: plane(wall, width - wall, wall, wall, height - wall),
    bus: box([bus, wall, wall + bottom / 2], [bus + BUS.width, wall + BUS.depth, height - wall - top / 2]),
  };

  // The door swung open about its hinge at the front-left edge until it faces the reader squarely.
  const along = [-turn[0], turn[1]], inward = [turn[1], turn[0]];
  const doorPoint = (s, w, z) => [along[0] * s + inward[0] * w, depth + along[1] * s + inward[1] * w, z];
  const door = {
    top: [doorPoint(0, 0, height), doorPoint(width, 0, height), doorPoint(width, -DOOR.thickness, height), doorPoint(0, -DOOR.thickness, height)].map(project),
    left: [doorPoint(0, 0, 0), doorPoint(width, 0, 0), doorPoint(width, 0, height), doorPoint(0, 0, height)].map(project),
  };
  const [hingeU, hingeV, hingeZ] = DOOR.hinge;
  const hinges = [DOOR.hingeInset, height - DOOR.hingeInset - hingeZ].map((z) => box([-hingeU / 2, depth - hingeV / 2, z], [hingeU / 2, depth + hingeV / 2, z + hingeZ]));
  const doorFace = extentOf(door.left);
  card.x = doorFace.minX + CARD.inset;
  card.y = doorFace.minY + CARD.inset;

  const boxFootprint = [[0, 0], [width, 0], [width, depth], [0, depth]];
  const doorFootprint = [doorPoint(0, 0, 0), doorPoint(width, 0, 0), doorPoint(width, -DOOR.thickness, 0), doorPoint(0, -DOOR.thickness, 0)].map(([u, v]) => [u, v]);
  const shadows = [
    { kind: "cast", points: castShadow(project, boxFootprint, 0, height) },
    { kind: "cast", points: castShadow(project, doorFootprint, 0, height) },
    { kind: "contact", points: contactShadow(project, boxFootprint, 0, SHADOW.contact) },
    { kind: "contact", points: contactShadow(project, doorFootprint, 0, SHADOW.contact) },
  ];
  const fullLabel = wrapLines(localize.decimal(`${FULL_LOAD}%`), { style: TYPE_SCALE.small, maxWidth: 60, measureText });
  const fullLabels = topRow.map((breaker) => ({ at: breaker.tickTop, lines: fullLabel }));
  const fullPoints = fullLabels.flatMap(({ at }) => {
    const [x, y] = project(at);
    return [[x - fullLabel.width / 2, y - fullLabel.height], [x + fullLabel.width / 2, y]];
  });

  const bounds = extentOf([
    ...[shell.back, shell.left, shell.right, shell.top, shell.bottom].flatMap((faces) => Object.values(faces).flat()),
    ...door.top, ...door.left, ...shadows.flatMap((shadow) => shadow.points), ...fullPoints,
    [card.x, card.y], [card.x + card.width, card.y + card.height],
  ]);
  const shift = [Math.ceil(padding - bounds.minX), Math.ceil(padding - bounds.minY)];
  return { width: evenCeil(bounds.maxX + shift[0] + padding), height: evenCeil(bounds.maxY + shift[1] + padding), shift, shell, door, hinges, shadows, breakers: placed, card, fullLabels };
}

const pointsOf = (points) => points.map((point) => point.join(",")).join(" ");

function Breaker({ breaker, paint, colors: palette }) {
  const theme = useTheme();
  const handleColor = breaker.flagged ? STATUS_TONES.negative : palette.handle;
  const numberInk = textOn(prismFaceFills(palette.breaker, theme).left);
  const number = breaker.number;
  return <g>
    <StyleSolid faces={breaker.body} color={palette.breaker} treatment={paint} />
    <polygon points={pointsOf(breaker.slot)} fill={palette.slot} />
    <StyleSolid faces={breaker.handle} color={handleColor} treatment={paint} />
    <g transform={uprightFaceTransform(project, number.at, [1, 0])}>
      <TextLines textLines={number.lines} x={0} y={-number.lines.height / 2} anchor={number.anchor} textColor={numberInk} />
    </g>
  </g>;
}

export function BreakerPanelBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const steel = mixHex(paletteColor("slate"), colors.surface, COLOR.steel);
  const palette = {
    steel, plate: mixHex(steel, colors.surface, COLOR.plate), breaker: mixHex(paletteColor("slate"), colors.strong, COLOR.breaker),
    slot: mixHex(steel, colors.strong, COLOR.recess), handle: steel,
  };
  const plateInk = textOn(palette.plate);
  const { shell, door, card } = layout;
  const tripped = STATUS_TONES.negative;
  return <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
    {layout.shadows.map((shadow, index) => <SolidShadow key={index} points={shadow.points} kind={shadow.kind} />)}
    <StyleSolid faces={door} color={steel} treatment={paint} />
    <Surface x={card.x} y={card.y} width={card.width} height={card.height} radius={4} />
    <g transform={`translate(${card.x} ${card.y})`}>
      <TextLines textLines={card.heading} x={card.columns.loadEnd} y={CARD.padding} anchor="end" textColor={colors.muted} />
      {card.rows.map((row, index) => {
        const middle = row.top + row.height / 2;
        return <g key={index}>
          {row.flagged && <rect x={CARD.padding / 2} y={row.top} width={card.width - CARD.padding} height={row.height} rx={4} fill={accentTint(tripped, theme)} />}
          <TextLines textLines={row.number} x={card.columns.number} y={middle - row.number.height / 2} textColor={colors.muted} />
          <TextLines textLines={row.name} x={card.columns.name} y={middle - row.name.height / 2} textColor={colors.strong} />
          <TextLines textLines={row.load} x={card.columns.loadEnd} y={middle - row.load.height / 2} anchor="end" textColor={row.flagged ? colors.strong : colors.body} />
          {row.flagged && <Pill pill={card.flag} x={card.columns.flag} y={middle - card.flag.height / 2} variant="solid" color={tripped} />}
        </g>;
      })}
    </g>
    <StyleSolid faces={shell.back} color={steel} treatment={paint} />
    <StyleSolid faces={shell.left} color={steel} treatment={paint} />
    <StyleSolid faces={shell.bottom} color={steel} treatment={paint} />
    <polygon points={pointsOf(shell.plate)} fill={palette.plate} />
    {layout.breakers.map((breaker, index) => <g key={index}>
      <polygon points={pointsOf(breaker.track)} fill={palette.slot} />
      {breaker.bar && <StyleSolid faces={breaker.bar} color={breaker.flagged ? tripped : accent} treatment={paint} />}
      {breaker.ticks.map(([from, to], at) => <Connector key={at} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} color={plateInk} lineWidth={1} />)}
    </g>)}
    {layout.fullLabels.map((label, index) => <g key={index} transform={uprightFaceTransform(project, label.at, [1, 0])}>
      <TextLines textLines={label.lines} x={0} y={-label.lines.height} anchor="middle" textColor={plateInk} />
    </g>)}
    <StyleSolid faces={shell.bus} color={palette.slot} treatment={paint} />
    {layout.breakers.map((breaker, index) => <Breaker key={index} breaker={breaker} paint={paint} colors={palette} />)}
    <StyleSolid faces={shell.top} color={steel} treatment={paint} />
    <StyleSolid faces={shell.right} color={steel} treatment={paint} />
    {layout.hinges.map((hinge, index) => <StyleSolid key={index} faces={hinge} color={palette.slot} treatment={paint} />)}
  </g>;
}
