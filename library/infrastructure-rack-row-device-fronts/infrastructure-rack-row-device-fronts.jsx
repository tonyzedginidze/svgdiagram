import React from "react";
import {
  englishLabels,
  Connector, LegendItem, STATUS_TONES, SolidShadow, StyleSolid, TITLE_BLOCK_STYLE, TYPE_SCALE, TextFitError, TextLines, amountFormatter,
  boxFaces, contactShadow, evenCeil, measureLegendItem, measureLines, wrapLines, mixHex, paletteColor, readableInk, roundCoordinate, scopedId, seriesColors,
  styleGeometry, styleText, sumAmounts, useTheme, valuePosition,
} from "svgdiagram-ai/kit";

export const DEVICE_KINDS = Object.freeze(["server", "storage", "switch", "patch-panel", "pdu"]);
// Active equipment takes the theme's palette in this order; passive patch panels stay neutral steel.
const PALETTE_KINDS = Object.freeze(["server", "storage", "switch", "pdu"]);
const KIND_NAMES = Object.freeze({ server: "Server", storage: "Storage", switch: "Network switch", "patch-panel": "Patch panel", pdu: "Power distribution" });

// Page px per rack unit: every height, width and depth below is in rack units of this size.
const UNIT = 8;
// The oblique view: page px across and up per unit of cabinet depth, so fronts stay square to the reader and every
// rack unit lines up across the row while the top and right side recede.
const OBLIQUE = Object.freeze({ x: 0.34, y: 0.29 });
// The cabinet: frame post width, depth, how far the rails sit behind the front frame, rail and blanking plate thickness,
// how far a device front stands proud of the rails, plinth height, the device panel width, the seam left between
// stacked panels, and the least clear gap beside each cabinet's projected side panel.
const CABINET = Object.freeze({ post: 0.6, depth: 10, recess: 1.6, rail: 0.5, plate: 0.2, bezel: 1, plinth: 1, face: 12, seam: 0.14, clearance: 1.4 });
// A rail in px: padding around its unit numbers, the square mounting holes (three per unit) and their inset from the
// device side. Unit numbers stand at U1 and every fifth unit.
const RAIL = Object.freeze({ pad: 3, hole: 1.4, holeInset: 1.6, numberStep: 5 });
// The name plate on the top cap, in px of padding around the name.
const CAP = Object.freeze({ pad: 3 });
// Device fronts in px: mounting ear width, padding inside the ears, and the screw radius.
const FRONT = Object.freeze({ ear: 4, pad: 3, screw: 0.8 });
// The summary under each cabinet in px: gap below the plinth, gap around the load bar, bar height, budget tick reach,
// and the least gap between neighbouring summaries.
const SUMMARY = Object.freeze({ gap: 12, barGap: 6, bar: 6, tick: 3, columnGap: 16 });
// The key under the row in px: gap above it, gap between entries and rows, and the note's gap.
const KEY = Object.freeze({ gap: 18, entryGap: 18, rowGap: 6, noteGap: 6 });
// Colors as mixes: the steel frame toward the theme's dark role, rails and blanking plates toward the surface, device
// bezels toward the surface, and their dark ports and lit parts.
const COLOR = Object.freeze({ frame: 0.42, interior: 0.62, rail: 0.62, blank: 0.8, groove: 0.16, bezel: 0.3, ear: 0.16, port: 0.58, vent: 0.3, lit: 0.82 });

const SHADOW_SPREAD = 0.25;
const KEY_STYLE = Object.freeze({ ...TITLE_BLOCK_STYLE, title: TYPE_SCALE.small });

const project = ([u, v, z]) => [roundCoordinate(UNIT * (u - v * OBLIQUE.x)), roundCoordinate(UNIT * (v * OBLIQUE.y - z))];
const box = (at, size) => boxFaces(project, at, size);
const facePoints = (faces) => Object.values(faces).flat();

function freeRuns(capacity, occupied) {
  const runs = [];
  for (let unit = 1; unit <= capacity; unit++) {
    if (occupied.has(unit)) continue;
    const last = runs[runs.length - 1];
    if (last && last.end === unit - 1) last.end = unit;
    else runs.push({ start: unit, end: unit });
  }
  return runs;
}

export function layoutRackRow({ racks, devices }, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.small) => measureLines([text], { style, measureText });
  const format = amountFormatter([...racks.map(({ powerBudget }) => powerBudget), ...devices.map(({ watts }) => watts)], undefined, localize.language);
  const watts = (value) => `${format(value)} W`;
  const numbers = racks.map(({ capacity }) => [1, ...Array.from({ length: Math.floor(capacity / RAIL.numberStep) }, (_, i) => (i + 1) * RAIL.numberStep)]);
  const numberWidth = Math.max(...numbers.flat().map((unit) => line(String(unit)).width));
  const rail = (numberWidth + 2 * RAIL.pad + RAIL.hole + RAIL.holeInset) / UNIT;
  const width = 2 * (CABINET.post + rail) + CABINET.face;
  const names = racks.map(({ name }) => line(name, TYPE_SCALE.smallStrong));
  const capHeight = (Math.max(...names.map(({ height }) => height)) + 2 * CAP.pad) / UNIT;
  names.forEach((name, index) => {
    if (name.width + 2 * CAP.pad > width * UNIT) throw new TextFitError(`Rack name ${racks[index].name} does not fit its top cap`);
  });

  const summaries = racks.map((rack) => {
    const own = devices.filter(({ group }) => group === rack.name).sort((a, b) => a.start - b.start);
    const occupied = new Set(own.flatMap(({ start, quantity }) => Array.from({ length: quantity }, (_, i) => start + i)));
    const runs = freeRuns(rack.capacity, occupied);
    const free = rack.capacity - occupied.size;
    const largest = Math.max(0, ...runs.map(({ start, end }) => end - start + 1));
    const load = sumAmounts([0, ...own.map(({ watts: value }) => value)]);
    const headroom = sumAmounts([rack.powerBudget, ...own.map(({ watts: value }) => -value)]);
    return {
      rack, devices: own, runs, load, over: headroom < 0,
      space: line(localize("{0} of {1} U free", [free, rack.capacity]), styleText(options).title),
      gap: line(free ? localize("Largest gap {0} U", [largest]) : localize("No free units")),
      power: line(localize("{0} of {1}", [watts(load), watts(rack.powerBudget)])),
      balance: line(headroom < 0 ? localize("{0} over budget", [watts(-headroom)]) : localize("{0} headroom", [watts(headroom)])),
    };
  });
  const summaryWidth = Math.max(...summaries.flatMap(({ space, gap, power, balance }) => [space.width, gap.width, power.width, balance.width]));
  const sideReach = CABINET.depth * OBLIQUE.x;
  const pitch = Math.max(width + sideReach + CABINET.clearance, (Math.max(summaryWidth, width * UNIT) + SUMMARY.columnGap) / UNIT);
  const scaleMax = Math.max(...summaries.flatMap(({ load, rack }) => [load, rack.powerBudget]));
  const barWidth = width * UNIT;
  const floorY = project([0, CABINET.depth, 0])[1];
  const summaryTop = floorY + SUMMARY.gap;

  const { depth, recess, plate, bezel, plinth, post, seam, face } = CABINET;
  const railFront = depth - recess;
  // Clear space above the top unit, so the top cap's front edge never hides the recessed top unit.
  const headroom = recess * OBLIQUE.y + 0.2;
  const placed = summaries.map((summary, index) => {
    const { rack } = summary;
    const u = index * pitch, height = rack.capacity + headroom;
    const faceU = u + post + rail;
    const unitBottom = (unit) => plinth + unit - 1;
    const footprint = [[u, 0], [u + width, 0], [u + width, depth], [u, depth]];
    const frontLeft = project([u, depth, 0])[0];
    const barY = summaryTop + summary.space.height + summary.gap.height + SUMMARY.barGap;
    return {
      ...summary,
      contact: contactShadow(project, footprint, 0, SHADOW_SPREAD),
      plinth: box([u, 0, 0], [width, depth, plinth]),
      leftPanel: box([u, 0, plinth], [post, depth, height]),
      interior: box([u + post, 0, plinth], [width - 2 * post, railFront - plate - 0.3, height]),
      rails: [u + post, faceU + face].map((left) => box([left, railFront - CABINET.rail, plinth], [rail, CABINET.rail, height])),
      rightPanel: box([u + width - post, 0, plinth], [post, depth, height]),
      cap: box([u, 0, plinth + height], [width, depth, capHeight]),
      name: { lines: names[index], at: project([u, depth, plinth + height + capHeight]), width: width * UNIT, height: capHeight * UNIT },
      railFaces: [u + post, faceU + face].map((left, side) => ({ at: project([left, railFront, plinth + rack.capacity]), side })),
      numbers: numbers[index].map((unit) => ({ lines: line(String(unit)), y: roundCoordinate((rack.capacity - unit + 0.5) * UNIT) })),
      units: rack.capacity,
      blanks: summary.runs.flatMap(({ start, end }) => Array.from({ length: end - start + 1 }, (_, i) => project([faceU, 0, unitBottom(start + i) + seam / 2]))),
      fronts: summary.devices.map((device) => ({ ...device, at: project([faceU, 0, unitBottom(device.start) + seam / 2]) })),
      text: {
        x: frontLeft,
        space: summaryTop,
        gap: summaryTop + summary.space.height,
        barY,
        power: barY + SUMMARY.bar + SUMMARY.barGap,
        balance: barY + SUMMARY.bar + SUMMARY.barGap + summary.power.height,
      },
      bar: {
        x: frontLeft,
        budget: roundCoordinate(valuePosition(rack.powerBudget, 0, scaleMax) * barWidth),
        load: roundCoordinate(valuePosition(summary.load, 0, scaleMax) * barWidth),
      },
    };
  });

  const prototype = (quantity, proud) => ({
    faces: box([0, railFront - plate, 0], [face, plate + proud, quantity - seam]),
    at: project([0, railFront + proud, quantity - seam]),
    width: face * UNIT, height: roundCoordinate((quantity - seam) * UNIT),
  });
  const shapes = [...new Set(devices.map(({ kind, quantity }) => `${kind}:${quantity}`))].map((shape) => {
    const [kind, quantity] = shape.split(":");
    return { shape, kind, quantity: Number(quantity), ...prototype(Number(quantity), bezel) };
  });
  const capacities = [...new Set(racks.map(({ capacity }) => capacity))];

  const solidPoints = placed.flatMap((rack) => [
    ...rack.contact, ...facePoints(rack.plinth), ...facePoints(rack.leftPanel), ...facePoints(rack.rightPanel), ...facePoints(rack.cap),
  ]);
  const summaryBottom = Math.max(...placed.map(({ text, balance }) => text.balance + balance.height));
  const minX = Math.min(...solidPoints.map(([x]) => x));
  const maxX = Math.max(...solidPoints.map(([x]) => x), ...placed.map(({ bar, text }) => Math.max(bar.x + barWidth, text.x + summaryWidth)));
  const minY = Math.min(...solidPoints.map(([, y]) => y));

  const kinds = DEVICE_KINDS.filter((kind) => devices.some((device) => device.kind === kind));
  const keyEntries = [
    ...kinds.map((kind) => ({ kind, item: measureLegendItem({ label: localize(KIND_NAMES[kind]) }, { size: "sm", maxWidth: 200, measureText, style: KEY_STYLE }) })),
    { kind: "blank", item: measureLegendItem({ label: localize("Free unit, blanking plate") }, { size: "sm", maxWidth: 200, measureText, style: KEY_STYLE }) },
  ];
  const keyWidth = maxX - minX;
  let cursorX = minX, cursorY = summaryBottom + KEY.gap, rowHeight = 0;
  const key = keyEntries.map(({ kind, item }) => {
    if (cursorX > minX && cursorX + item.width > minX + keyWidth) {
      cursorX = minX;
      cursorY += rowHeight + KEY.rowGap;
      rowHeight = 0;
    }
    const entry = { kind, item, x: cursorX, y: cursorY };
    cursorX += item.width + KEY.entryGap;
    rowHeight = Math.max(rowHeight, item.height);
    return entry;
  });
  const note = { lines: wrapLines(localize("Device fronts are schematic · load bars share one watt scale, each tick marks that rack's budget"), { style: TYPE_SCALE.small, maxWidth: keyWidth * 0.9, measureText }), x: minX, y: cursorY + rowHeight + KEY.noteGap };
  const maxY = note.y + note.lines.height;
  const right = Math.max(maxX, minX + note.lines.width);
  return {
    shift: [Math.ceil(-minX), Math.ceil(-minY)],
    width: evenCeil(right - minX + 2), height: evenCeil(maxY - minY + 2),
    racks: placed, rail: rail * UNIT, key, note, blank: prototype(1, 0), shapes, capacities,
  };
}

function rackTones(theme) {
  const { colors } = theme, slate = paletteColor("slate");
  const dark = theme.mode === "dark" ? colors.surface : colors.strong;
  const palette = seriesColors(PALETTE_KINDS.length, { palette: colors.palette, theme });
  const kinds = DEVICE_KINDS.map((kind) => (kind === "patch-panel" ? slate : palette[PALETTE_KINDS.indexOf(kind)]));
  const kindTones = Object.fromEntries(DEVICE_KINDS.map((kind, index) => {
    const bezel = mixHex(kinds[index], colors.surface, COLOR.bezel);
    return [kind, { bezel, ear: mixHex(bezel, dark, COLOR.ear), port: mixHex(kinds[index], dark, COLOR.port), vent: mixHex(bezel, dark, COLOR.vent), lit: mixHex(kinds[index], colors.surface, COLOR.lit) }];
  }));
  const blank = mixHex(slate, colors.surface, COLOR.blank);
  return {
    frame: mixHex(slate, dark, COLOR.frame),
    interior: mixHex(slate, dark, COLOR.interior),
    rail: mixHex(slate, colors.surface, COLOR.rail),
    hole: mixHex(slate, dark, COLOR.frame),
    blank, groove: mixHex(blank, dark, COLOR.groove), kinds: kindTones,
  };
}

// Repeated marks in a row from x0 to x1: count marks of the given width split into groups of group, with gap between
// marks and groupGap between groups.
function rowMarks(x0, x1, count, group, gap, groupGap) {
  const groups = Math.ceil(count / group);
  const markWidth = (x1 - x0 - (count - groups) * gap - (groups - 1) * groupGap) / count;
  return Array.from({ length: count }, (_, i) => roundCoordinate(x0 + i * (markWidth + gap) + Math.floor(i / group) * (groupGap - gap))).map((x) => ({ x, width: roundCoordinate(markWidth) }));
}

function Ears({ width, height, tone, quantity }) {
  return <g>
    {[0, width - FRONT.ear].map((x) => <rect key={x} x={x} y={0} width={FRONT.ear} height={height} fill={tone.ear} />)}
    {Array.from({ length: quantity }, (_, i) => [FRONT.ear / 2, width - FRONT.ear / 2].map((x) => (
      <circle key={`${i}-${x}`} cx={x} cy={roundCoordinate((i + 0.5) * height / quantity)} r={FRONT.screw} fill={tone.lit} />
    )))}
  </g>;
}

function ServerFront({ width, height, quantity, tone }) {
  const x0 = FRONT.ear + FRONT.pad, x1 = width - FRONT.ear - FRONT.pad;
  const baysEnd = roundCoordinate(x0 + (x1 - x0) * 0.6);
  const rows = Math.max(1, Math.floor(quantity / 2));
  const rowHeight = (height - 3) / rows;
  const bays = rowMarks(x0, baysEnd, quantity === 1 ? 8 : 12, quantity === 1 ? 8 : 6, 1, 2.5);
  const ventStart = baysEnd + 4, button = x1 - 2;
  const vents = Array.from({ length: Math.max(0, Math.floor((button - 4 - ventStart) / 2.5)) }, (_, i) => roundCoordinate(ventStart + i * 2.5));
  return <g>
    {Array.from({ length: rows }, (_, row) => bays.map(({ x, width: bayWidth }) => {
      const y = roundCoordinate(1.5 + row * rowHeight), bayHeight = roundCoordinate(rowHeight - 1);
      return <g key={`${row}-${x}`}>
        <rect x={x} y={y} width={bayWidth} height={bayHeight} rx={0.5} fill={tone.port} />
        {bayHeight >= 8 && <rect x={x + 0.6} y={roundCoordinate(y + bayHeight - 2.2)} width={roundCoordinate(bayWidth - 1.2)} height={1} fill={tone.lit} />}
      </g>;
    }))}
    {vents.map((x) => <rect key={x} x={x} y={2} width={1} height={roundCoordinate(height - 4)} fill={tone.vent} />)}
    <circle cx={button} cy={roundCoordinate(height / 2)} r={Math.min(1.8, height / 4)} fill={tone.lit} stroke={tone.port} strokeWidth={0.6} />
  </g>;
}

function StorageFront({ width, height, quantity, tone }) {
  const x0 = FRONT.ear + FRONT.pad, x1 = width - FRONT.ear - FRONT.pad;
  const rows = quantity === 1 ? 1 : Math.ceil(quantity * 1.5);
  const pitch = (height - 2) / rows;
  const columns = rowMarks(x0, x1, 4, 4, 1.2, 0);
  return <g>
    {Array.from({ length: rows }, (_, row) => columns.map(({ x, width: carrier }) => {
      const y = roundCoordinate(1 + row * pitch), carrierHeight = roundCoordinate(pitch - 0.9);
      return <g key={`${row}-${x}`}>
        <rect x={x} y={y} width={carrier} height={carrierHeight} rx={0.6} fill={tone.vent} />
        <rect x={roundCoordinate(x + carrier * 0.12)} y={roundCoordinate(y + carrierHeight / 2 - 0.5)} width={roundCoordinate(carrier * 0.55)} height={1} fill={tone.lit} />
        <circle cx={roundCoordinate(x + carrier - 2)} cy={roundCoordinate(y + carrierHeight / 2)} r={0.7} fill={tone.lit} />
      </g>;
    }))}
  </g>;
}

function SwitchFront({ width, height, quantity, tone }) {
  const x0 = FRONT.ear + FRONT.pad, x1 = width - FRONT.ear - FRONT.pad;
  const portsEnd = roundCoordinate(x0 + (x1 - x0) * 0.74);
  const rows = quantity === 1 ? 1 : 2;
  const ports = rowMarks(x0, portsEnd, quantity === 1 ? 16 : 24, quantity === 1 ? 8 : 6, 0.7, 2.4);
  const portHeight = roundCoordinate(Math.min(4, (height - 3 - (rows - 1)) / rows));
  const top = roundCoordinate((height - rows * portHeight - (rows - 1)) / 2);
  const uplinks = rowMarks(portsEnd + 3, x1, 2, 2, 1, 0);
  return <g>
    {Array.from({ length: rows }, (_, row) => ports.map(({ x, width: portWidth }) => (
      <rect key={`${row}-${x}`} x={x} y={roundCoordinate(top + row * (portHeight + 1))} width={portWidth} height={portHeight} fill={tone.port} />
    )))}
    {uplinks.map(({ x, width: cage }) => (
      <rect key={x} x={x} y={top} width={cage} height={roundCoordinate(Math.min(portHeight, height - 2 * top))} fill={tone.lit} stroke={tone.port} strokeWidth={0.6} />
    ))}
  </g>;
}

function PatchPanelFront({ width, height, quantity, tone }) {
  const x0 = FRONT.ear + FRONT.pad, x1 = width - FRONT.ear - FRONT.pad;
  const pitch = height / quantity;
  const jacks = rowMarks(x0, x1, 24, 6, 0.8, 3);
  return <g>
    {Array.from({ length: quantity }, (_, row) => jacks.map(({ x, width: jack }) => {
      const y = roundCoordinate(row * pitch + 1.5), jackHeight = roundCoordinate(Math.min(4.5, pitch - 3));
      return <g key={`${row}-${x}`}>
        <rect x={x} y={y} width={jack} height={jackHeight} fill={tone.lit} />
        <rect x={roundCoordinate(x + jack * 0.2)} y={roundCoordinate(y + jackHeight * 0.3)} width={roundCoordinate(jack * 0.6)} height={roundCoordinate(jackHeight * 0.55)} fill={tone.port} />
      </g>;
    }))}
  </g>;
}

function PduFront({ width, height, quantity, tone }) {
  const x0 = FRONT.ear + FRONT.pad, x1 = width - FRONT.ear - FRONT.pad;
  const display = 12;
  const outletHeight = roundCoordinate(Math.min(5, height - 3));
  const y = roundCoordinate((height - outletHeight) / 2);
  const outlets = rowMarks(x0 + display + 4, x1, 8 * quantity, 4, 1.4, 3);
  return <g>
    <rect x={x0} y={y} width={display} height={outletHeight} rx={0.6} fill={tone.port} />
    {[2, 5.5].map((dx) => <rect key={dx} x={x0 + dx} y={roundCoordinate(y + outletHeight / 2 - 0.75)} width={2.5} height={1.5} fill={tone.lit} />)}
    {outlets.map(({ x, width: outlet }) => <g key={x}>
      <rect x={x} y={y} width={outlet} height={outletHeight} rx={0.9} fill={tone.port} />
      <rect x={roundCoordinate(x + outlet * 0.3)} y={roundCoordinate(y + outletHeight / 2 - 0.5)} width={roundCoordinate(outlet * 0.4)} height={1} fill={tone.lit} />
    </g>)}
  </g>;
}

const FRONTS = { server: ServerFront, storage: StorageFront, switch: SwitchFront, "patch-panel": PatchPanelFront, pdu: PduFront };

const translate = ([x, y]) => `translate(${x} ${y})`;

// The rail's mounting holes, three per unit, in one column from the rail's top.
function HoleColumn({ units, tones }) {
  return <g>
    {Array.from({ length: units * 3 }, (_, i) => (
      <rect key={i} x={0} y={roundCoordinate((i + 0.5) * UNIT / 3 - RAIL.hole / 2)} width={RAIL.hole} height={RAIL.hole} fill={tones.hole} />
    ))}
  </g>;
}

// A free unit's blanking plate, flush with the rails, with its groove and two screws.
function BlankPlate({ blank, tones, paint }) {
  const inset = FRONT.ear + FRONT.pad, middle = roundCoordinate(blank.height / 2);
  return <g>
    <StyleSolid faces={blank.faces} color={tones.blank} treatment={paint} />
    <g transform={translate(blank.at)}>
      <rect x={inset} y={roundCoordinate(middle - 0.5)} width={blank.width - 2 * inset} height={1} fill={tones.groove} />
      {[FRONT.ear / 2, blank.width - FRONT.ear / 2].map((x) => <circle key={x} cx={x} cy={middle} r={FRONT.screw} fill={tones.groove} />)}
    </g>
  </g>;
}

// One device of a kind and height: its proud bezel as a solid and its crafted front panel.
function DevicePanel({ shape, tones, paint }) {
  const tone = tones.kinds[shape.kind], Front = FRONTS[shape.kind];
  return <g>
    <StyleSolid faces={shape.faces} color={tone.bezel} treatment={paint} />
    <g transform={translate(shape.at)}>
      <Ears width={shape.width} height={shape.height} tone={tone} quantity={shape.quantity} />
      <Front width={shape.width} height={shape.height} quantity={shape.quantity} tone={tone} />
    </g>
  </g>;
}

function Rack({ rack, ids, tones, paint, rail, colors }) {
  const railInk = readableInk(colors.strong, colors.strong, tones.rail);
  const nameInk = readableInk(colors.surface, colors.surface, tones.frame);
  const powerColor = rack.over ? STATUS_TONES.negative : colors.accent;
  const balanceColor = rack.over ? readableInk(STATUS_TONES.negative, colors.contrast, colors.surface) : colors.muted;
  const holeX = [roundCoordinate(rail - RAIL.holeInset - RAIL.hole), RAIL.holeInset];
  const numberX = roundCoordinate((rail - RAIL.holeInset - RAIL.hole) / 2);
  return <g>
    <SolidShadow points={rack.contact} kind="contact" />
    <StyleSolid faces={rack.plinth} color={tones.frame} treatment={paint} />
    <StyleSolid faces={rack.leftPanel} color={tones.frame} treatment={paint} />
    <StyleSolid faces={rack.interior} color={tones.interior} treatment={paint} />
    {rack.rails.map((faces, index) => <StyleSolid key={index} faces={faces} color={tones.rail} treatment={paint} />)}
    {rack.railFaces.map(({ at, side }) => <g key={side} transform={translate(at)}>
      <use href={`#${ids.holes[rack.units]}`} x={holeX[side]} y={0} />
      {side === 0 && rack.numbers.map(({ lines, y }) => (
        <TextLines key={lines.lines[0]} textLines={lines} x={numberX} y={roundCoordinate(y - lines.height / 2)} anchor="middle" textColor={railInk} />
      ))}
    </g>)}
    {rack.blanks.map(([x, y]) => <use key={`blank-${y}`} href={`#${ids.blank}`} x={x} y={y} />)}
    {rack.fronts.map(({ kind, quantity, start, at: [x, y] }) => <use key={`device-${start}`} href={`#${ids.shapes[`${kind}:${quantity}`]}`} x={x} y={y} />)}
    <StyleSolid faces={rack.rightPanel} color={tones.frame} treatment={paint} />
    <StyleSolid faces={rack.cap} color={tones.frame} treatment={paint} />
    <g transform={translate(rack.name.at)}>
      <TextLines textLines={rack.name.lines} x={roundCoordinate(rack.name.width / 2)} y={roundCoordinate((rack.name.height - rack.name.lines.height) / 2)} anchor="middle" textColor={nameInk} />
    </g>
    <TextLines textLines={rack.space} x={rack.text.x} y={rack.text.space} textColor={colors.strong} />
    <TextLines textLines={rack.gap} x={rack.text.x} y={rack.text.gap} textColor={colors.muted} />
    <rect x={rack.bar.x} y={rack.text.barY} width={rack.bar.budget} height={SUMMARY.bar} fill={colors.edge} />
    <rect x={rack.bar.x} y={rack.text.barY} width={rack.bar.load} height={SUMMARY.bar} fill={powerColor} />
    <Connector x1={rack.bar.x + rack.bar.budget} x2={rack.bar.x + rack.bar.budget} y1={rack.text.barY - SUMMARY.tick} y2={rack.text.barY + SUMMARY.bar + SUMMARY.tick} color={colors.strong} lineWidth={1} />
    <TextLines textLines={rack.power} x={rack.text.x} y={rack.text.power} textColor={colors.strong} />
    <TextLines textLines={rack.balance} x={rack.text.x} y={rack.text.balance} textColor={balanceColor} />
  </g>;
}

export function RackRowBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme, tones = rackTones(theme);
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const toneParts = [tones.frame, tones.rail, tones.blank, tones.groove, tones.hole];
  const ids = {
    blank: scopedId("rack-row-blank", toneParts),
    holes: Object.fromEntries(layout.capacities.map((units) => [units, scopedId("rack-row-holes", [units, tones.hole])])),
    shapes: Object.fromEntries(layout.shapes.map(({ shape, kind, quantity }) => {
      const tone = tones.kinds[kind];
      return [shape, scopedId("rack-row-device", [kind, quantity, tone.bezel, tone.port, tone.lit])];
    })),
  };
  return <g transform={translate(layout.shift)}>
    <defs>
      <g id={ids.blank}><BlankPlate blank={layout.blank} tones={tones} paint={paint} /></g>
      {layout.capacities.map((units) => <g key={units} id={ids.holes[units]}><HoleColumn units={units} tones={tones} /></g>)}
      {layout.shapes.map((shape) => <g key={shape.shape} id={ids.shapes[shape.shape]}><DevicePanel shape={shape} tones={tones} paint={paint} /></g>)}
    </defs>
    {layout.racks.map((rack) => <Rack key={rack.rack.name} rack={rack} ids={ids} tones={tones} paint={paint} rail={layout.rail} colors={colors} />)}
    {layout.key.map(({ kind, item, x, y }) => (
      <LegendItem key={kind} legendItem={item} x={x} y={y} color={kind === "blank" ? tones.blank : tones.kinds[kind].bezel} swatchBorder textColor={colors.strong} />
    ))}
    <TextLines textLines={layout.note.lines} x={layout.note.x} y={layout.note.y} textColor={colors.muted} />
  </g>;
}
