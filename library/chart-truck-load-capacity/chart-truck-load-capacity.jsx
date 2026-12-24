import React from "react";
import {
  englishLabels,
  Connector, TITLE_BLOCK_STYLE, TYPE_SCALE, TextLines, TitleBlock, accentShade, amountFormatter, countShareText, evenCeil, itemColors, measureLines, mixHex, roundCoordinate, roundedPolygonPath,
  roundedRectPath, scopedId, styleGeometry, styleText, useTheme, valueScale, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The cargo hold: the largest capacity's inside length, the most cells it may be divided into, the hold's height, the rib
// between cells, headroom above the cargo, the pallet under each crate, and the smallest capacity as a share of the largest.
export const HOLD = Object.freeze({ length: 420, maxCells: 18, height: 56, rib: 4, headroom: 5, pallet: 6, minShare: 0.15 });
// The box body around the hold: roof rail, floor sill, front wall and rear door frame thicknesses, and its corner radius.
const BOX = Object.freeze({ roof: 5, sill: 7, front: 6, rear: 9, radius: 4 });
// Wheels: tire radius, rim and hub radii, lug nuts on a ring, mudguard reach above the tire, and clearance under the box.
const WHEEL = Object.freeze({ radius: 15, rim: 9, hub: 3.5, nuts: 5, nutRing: 6, nut: 1.1, guard: 3, clear: 2 });
// The cab: width, gap to the box, mirror reach ahead of it, roof drop below the box top, windshield rake and length, front
// wheel center from the cab front and its arch radius, corner rounding.
const CAB = Object.freeze({ width: 78, gap: 6, mirror: 8, drop: 10, rake: 6, windshield: 30, wheel: 36, arch: 19, radius: 4, archSteps: 16 });
// Rear axles measured back from the box's rear end: the last axle, the spacing to a second one, and the hold length from
// which a truck runs a tandem pair rather than a single axle.
const AXLE = Object.freeze({ rear: 32, tandem: 35, tandemFrom: 170 });
// The fuel tank under the box, its start from the cab front, length, height and rise above the axle line.
const TANK = Object.freeze({ from: 82, length: 26, height: 14, rise: 12 });
// Text columns and gaps: the name column's bounds, gaps either side of the trucks, row gap, and the key below.
const TEXT = Object.freeze({ width: 180, wordCap: 300, truckGap: 26, valueGap: 28, valueLineGap: 2, rowGap: 20, keyGap: 18, keySwatch: 14, keyItemGap: 26, keyTextGap: 8 });
const CONTACT = Object.freeze({ spread: 2, depth: 2.5, opacity: 0.1 });

const BOX_HEIGHT = BOX.roof + HOLD.height + BOX.sill;
const AXLE_Y = BOX_HEIGHT + WHEEL.clear + WHEEL.radius;
const TRUCK_HEIGHT = AXLE_Y + WHEEL.radius + CONTACT.depth;
const r = roundCoordinate;

// The capacity one cell holds: the smallest round step (1, 2 or 5 times a power of ten, never below one unit) that keeps
// the largest hold within the most cells.
function cellStep(largest) {
  const scale = valueScale([0, largest], { ticks: HOLD.maxCells + 1 });
  return Math.max(1, scale.ticks[1] - scale.ticks[0]);
}

// The cab's side outline, front at cf facing left: a raked windshield, the roof, the back wall, and a wheel arch.
function cabOutline(cf, top, bottom) {
  const arch = Array.from({ length: CAB.archSteps + 1 }, (_, index) => {
    const angle = (Math.PI * index) / CAB.archSteps;
    return [r(cf + CAB.wheel + CAB.arch * Math.cos(angle)), r(bottom - CAB.arch * Math.sin(angle))];
  });
  return roundedPolygonPath([[cf, bottom], [cf, top + CAB.windshield], [cf + CAB.rake, top], [cf + CAB.width, top], [cf + CAB.width, bottom], ...arch], CAB.radius);
}

// The side window, inset from the windshield line and the roof.
function cabWindow(cf, top) {
  const along = (y) => cf + CAB.rake - (CAB.rake * (y - top)) / CAB.windshield;
  const upper = top + 7, lower = top + 27;
  return roundedPolygonPath([[r(along(upper) + 5), upper], [cf + 46, upper], [cf + 46, lower], [r(along(lower) + 5), lower]], 3);
}

function wheelAt(cx, cy) {
  const nuts = Array.from({ length: WHEEL.nuts }, (_, index) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * index) / WHEEL.nuts;
    return { x: r(cx + WHEEL.nutRing * Math.cos(angle)), y: r(cy + WHEEL.nutRing * Math.sin(angle)) };
  });
  const guardRadius = WHEEL.radius + WHEEL.guard;
  const start = Math.PI * 1.08, end = Math.PI * 1.92;
  const guard = `M${r(cx + guardRadius * Math.cos(start))} ${r(cy + guardRadius * Math.sin(start))}A${guardRadius} ${guardRadius} 0 0 1 ${r(cx + guardRadius * Math.cos(end))} ${r(cy + guardRadius * Math.sin(end))}`;
  return { cx: r(cx), cy: r(cy), nuts, guard };
}

// The hold's cells, each step units except a shorter last one, and the share of each that the load fills from the cab end.
function holdCells(capacity, load, step, x, top, unitLength) {
  const count = Math.ceil(capacity / step);
  return Array.from({ length: count }, (_, index) => {
    const start = index * step, end = Math.min(capacity, start + step);
    const left = x + start * unitLength + HOLD.rib / 2, width = (end - start) * unitLength - HOLD.rib;
    const fill = Math.min(1, Math.max(0, (load - start) / (end - start)));
    return width > 0 ? { index, fill, x: r(left), y: top, width: r(width), fillWidth: r(width * fill), front: r(left + width * fill) } : null;
  }).filter(Boolean);
}

export function layoutTruckLoads({ unit, metrics }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const blockStyle = { ...TITLE_BLOCK_STYLE, title: style.title };
  const largest = Math.max(...metrics.map((metric) => metric.capacity));
  const step = cellStep(largest), unitLength = HOLD.length / largest;
  const format = amountFormatter(metrics.flatMap((metric) => [metric.capacity, metric.value, step]), undefined, localize.language);
  const blocks = metrics.map((metric) => wrapTitleBlock(metric, { maxWidth: TEXT.width, wordCap: TEXT.wordCap, measureText, style: blockStyle }));
  const shares = metrics.map((metric) => measureLines([countShareText(metric.value, metric.capacity, localize.language)], { style: TYPE_SCALE.display, measureText }));
  const loads = metrics.map((metric) => measureLines([localize("{0} of {1} {2}", [format(metric.value), format(metric.capacity), unit])], { style: TYPE_SCALE.small, measureText }));

  const truckX = padding + Math.max(...blocks.map((block) => block.width)) + TEXT.truckGap;
  const cf = truckX + CAB.mirror, boxX = cf + CAB.width + CAB.gap, holdX = boxX + BOX.front;
  const holdEnds = metrics.map((metric) => holdX + metric.capacity * unitLength);
  const truckRight = Math.max(...holdEnds) + BOX.rear + 1;
  const valueX = r(truckRight + TEXT.valueGap);
  const valueWidth = Math.max(...shares.map((share, index) => Math.max(share.width, loads[index].width)));

  let top = padding;
  const trucks = metrics.map((metric, index) => {
    const valueHeight = shares[index].height + TEXT.valueLineGap + loads[index].height;
    const rowHeight = Math.max(TRUCK_HEIGHT, blocks[index].height, valueHeight);
    const y0 = r(top + (rowHeight - TRUCK_HEIGHT) / 2), middle = y0 + AXLE_Y / 2 + 4;
    const boxEnd = r(holdEnds[index] + BOX.rear), boxBottom = y0 + BOX_HEIGHT, axleY = y0 + AXLE_Y, cabTop = y0 + CAB.drop;
    const holdLength = holdEnds[index] - holdX;
    const rearAxles = holdLength >= AXLE.tandemFrom ? [boxEnd - AXLE.rear - AXLE.tandem, boxEnd - AXLE.rear] : [boxEnd - AXLE.rear];
    const truck = {
      index, y0, boxBottom, axleY, ground: axleY + WHEEL.radius, boxX, boxEnd, holdEnd: r(holdEnds[index]), cabTop,
      box: roundedRectPath({ x: boxX, y: y0, width: boxEnd - boxX, height: BOX_HEIGHT, radius: [BOX.radius, BOX.radius, 2, 2] }),
      rim: roundedRectPath({ x: boxX + 1, y: y0 + 1, width: boxEnd - boxX - 2, height: BOX_HEIGHT - 2, radius: [BOX.radius - 1, BOX.radius - 1, 1, 1] }),
      sill: { x: boxX + 1, y: boxBottom - BOX.sill, width: boxEnd - boxX - 2, height: BOX.sill - 1 },
      cells: holdCells(metric.capacity, metric.value, step, holdX, y0 + BOX.roof, unitLength),
      cab: cabOutline(cf, cabTop, axleY),
      window: cabWindow(cf, cabTop),
      cf, wheels: [wheelAt(cf + CAB.wheel, axleY), ...rearAxles.map((x) => wheelAt(x, axleY))],
      tank: { x: cf + TANK.from, y: axleY - TANK.rise, width: TANK.length, height: TANK.height },
      chassis: { x: cf + CAB.width - 10, y: boxBottom + 1, width: boxEnd - 6 - (cf + CAB.width - 10), height: 6 },
      share: shares[index], load: loads[index],
      shareY: r(middle - (valueHeight / 2)), loadY: r(middle - valueHeight / 2 + shares[index].height + TEXT.valueLineGap),
      block: blocks[index], blockY: r(middle - blocks[index].height / 2),
    };
    top += rowHeight + TEXT.rowGap;
    return truck;
  });

  const keyY = top - TEXT.rowGap + TEXT.keyGap;
  const keyTexts = [localize("Loaded {0}, {1} per cell", [unit, format(step)]), localize("Unused capacity; hold length is to scale")].map((text) => measureLines([text], { style: TYPE_SCALE.small, measureText }));
  let keyX = holdX;
  const key = keyTexts.map((text, index) => {
    const item = { index, text, swatchX: keyX, textX: keyX + TEXT.keySwatch + TEXT.keyTextGap };
    keyX = item.textX + text.width + TEXT.keyItemGap;
    return item;
  });
  const keyHeight = Math.max(TEXT.keySwatch, ...keyTexts.map((text) => text.height));
  return {
    width: evenCeil(Math.max(valueX + valueWidth, keyX - TEXT.keyItemGap) + padding),
    height: evenCeil(keyY + keyHeight + padding),
    padding, valueX, truckX, truckRight: r(truckRight), trucks,
    key: { items: key, y: keyY, height: keyHeight },
  };
}

function Gradient({ id, stops, horizontal = false }) {
  return <linearGradient id={id} x1="0" y1="0" x2={horizontal ? "1" : "0"} y2={horizontal ? "0" : "1"}>
    {stops.map(([offset, color, opacity = 1]) => <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />)}
  </linearGradient>;
}

// A crate on its pallet filling one cell, clipped to the loaded share of a partly used cell.
function Cargo({ cell, tone, cargo, ink, colors }) {
  const crateTop = cell.y + HOLD.headroom, palletTop = cell.y + HOLD.height - HOLD.pallet;
  const crate = roundedRectPath({ x: cell.x, y: crateTop, width: cell.width, height: palletTop - crateTop - 1, radius: [2, 2, 0, 0] });
  const pallet = mixHex(ink, colors.muted, 0.45), pocket = mixHex(ink, colors.muted, 0.1);
  const pockets = [0.16, 0.6].map((at) => ({ x: r(cell.x + cell.width * at), width: r(cell.width * 0.24) }));
  const clip = scopedId("truck-load", [cell.x, cell.y, cell.fillWidth]);
  const partial = cell.fill < 1;
  return <g>
    {partial && <defs><clipPath id={clip}><rect x={cell.x} y={cell.y} width={cell.fillWidth} height={HOLD.height} /></clipPath></defs>}
    <g clipPath={partial ? `url(#${clip})` : undefined}>
      <path d={crate} fill={`url(#${cargo})`} />
      <line x1={cell.x + 1} y1={crateTop + 0.5} x2={cell.x + cell.width - 1} y2={crateTop + 0.5} stroke={colors.surface} strokeOpacity={0.55} strokeWidth={1} />
      <rect x={cell.x} y={palletTop} width={cell.width} height={HOLD.pallet} fill={pallet} />
      {cell.width >= 12 && pockets.map((part) => <rect key={part.x} x={part.x} y={palletTop + 2} width={part.width} height={HOLD.pallet - 3} fill={pocket} />)}
    </g>
    {partial && <line x1={cell.front} y1={crateTop} x2={cell.front} y2={cell.y + HOLD.height} stroke={mixHex(tone, ink, 0.4)} strokeWidth={1.5} />}
  </g>;
}

function Wheel({ wheel, paint }) {
  return <g>
    <path d={wheel.guard} fill="none" stroke={paint.chassis} strokeWidth={2.5} strokeLinecap="round" />
    <circle cx={wheel.cx} cy={wheel.cy} r={WHEEL.radius} fill={paint.tire} />
    <circle cx={wheel.cx} cy={wheel.cy} r={WHEEL.radius - 2.5} fill="none" stroke={paint.sidewall} strokeWidth={1} />
    <circle cx={wheel.cx} cy={wheel.cy} r={WHEEL.rim} fill={`url(#${paint.metal})`} stroke={paint.edge} strokeWidth={1} />
    {wheel.nuts.map((nut) => <circle key={`${nut.x}-${nut.y}`} cx={nut.x} cy={nut.y} r={WHEEL.nut} fill={paint.nut} />)}
    <circle cx={wheel.cx} cy={wheel.cy} r={WHEEL.hub} fill={paint.hub} stroke={paint.edge} strokeWidth={0.75} />
  </g>;
}

function Truck({ truck, tone, paint, dark }) {
  const theme = useTheme();
  const { colors } = theme;
  const cargoStops = [[0, mixHex(tone, colors.surface, 0.3)], [0.45, tone], [1, mixHex(tone, paint.ink, 0.18)]];
  const cargo = scopedId("truck-cargo", cargoStops.flat());
  const { cf, cabTop: top, axleY } = truck;
  const hinge = (y) => <rect key={y} x={truck.boxEnd - 2} y={y} width={3} height={7} rx={1} fill={`url(#${paint.metal})`} stroke={paint.edge} strokeWidth={0.75} />;
  return <g>
    <defs><Gradient id={cargo} stops={cargoStops} /></defs>
    {!dark && truck.wheels.map((wheel) => <ellipse key={wheel.cx} cx={wheel.cx} cy={truck.ground} rx={WHEEL.radius + CONTACT.spread} ry={CONTACT.depth} fill={paint.ink} fillOpacity={CONTACT.opacity} />)}
    <rect {...truck.chassis} rx={1.5} fill={paint.chassis} />
    <rect {...truck.tank} rx={TANK.height / 2} fill={`url(#${paint.metal})`} stroke={paint.edge} strokeWidth={1} />
    {[7, 19].map((at) => <line key={at} x1={truck.tank.x + at} y1={truck.tank.y} x2={truck.tank.x + at} y2={truck.tank.y + TANK.height} stroke={paint.edge} strokeWidth={1.5} />)}
    <rect x={truck.boxEnd - 10} y={truck.boxBottom} width={3} height={12} fill={paint.chassis} />
    <rect x={truck.boxEnd - 15} y={truck.boxBottom + 11} width={15} height={4} rx={1} fill={paint.chassis} />

    <path d={truck.box} fill={`url(#${paint.body})`} stroke={paint.edge} strokeWidth={1} />
    <path d={truck.rim} fill="none" stroke={`url(#${paint.rim})`} strokeWidth={1.5} />
    <rect {...truck.sill} fill={paint.sill} />
    <line x1={truck.sill.x} y1={truck.sill.y + 0.5} x2={truck.sill.x + truck.sill.width} y2={truck.sill.y + 0.5} stroke={paint.edge} strokeWidth={1} />
    {truck.cells.map((cell) => {
      const slot = roundedRectPath({ x: cell.x, y: cell.y, width: cell.width, height: HOLD.height, radius: 2 });
      return <g key={cell.index}>
        <path d={slot} fill={paint.recess} />
        <path d={slot} fill={`url(#${paint.shade})`} />
        {cell.fill > 0 && <Cargo cell={cell} tone={tone} cargo={cargo} ink={paint.ink} colors={colors} />}
      </g>;
    })}
    <line x1={truck.holdEnd + BOX.rear / 2} y1={truck.y0 + BOX.roof + 3} x2={truck.holdEnd + BOX.rear / 2} y2={truck.boxBottom - BOX.sill - 3} stroke={paint.chassis} strokeWidth={1.5} strokeLinecap="round" />
    <rect x={truck.holdEnd + BOX.rear / 2 - 2} y={truck.y0 + BOX.roof + HOLD.height / 2 - 4} width={4} height={8} rx={1} fill={paint.chassis} />
    {[truck.y0 + 10, truck.y0 + BOX_HEIGHT - 20].map(hinge)}

    <rect x={cf + CAB.width + 1} y={top - 4} width={4} height={truck.boxBottom - top + 4} rx={1.5} fill={`url(#${paint.pipe})`} stroke={paint.edge} strokeWidth={0.75} />
    <rect x={cf + CAB.width} y={top + 12} width={CAB.gap} height={26} rx={1.5} fill={`url(#${paint.metal})`} stroke={paint.edge} strokeWidth={0.75} />
    <path d={truck.cab} fill={`url(#${paint.body})`} stroke={paint.edge} strokeWidth={1} strokeLinejoin="round" />
    <path d={truck.window} fill={`url(#${paint.glass})`} stroke={paint.edge} strokeWidth={1} />
    <path d={`M${cf + 14} ${top + 9}L${cf + 22} ${top + 9}L${cf + 13} ${top + 25}L${cf + 8} ${top + 25}Z`} fill={colors.surface} fillOpacity={dark ? 0.12 : 0.35} />
    <line x1={cf + 1} y1={top + 33} x2={cf + CAB.width - 1} y2={top + 33} stroke={paint.edge} strokeWidth={1} />
    <line x1={cf + 52} y1={top + 3} x2={cf + 52} y2={axleY - CAB.arch - 3} stroke={paint.edge} strokeWidth={1} />
    <rect x={cf + 40} y={top + 37} width={8} height={3} rx={1.5} fill={paint.chassis} />
    <path d={`M${cf + 2} ${top + 15}L${cf - 5} ${top + 13}`} stroke={paint.chassis} strokeWidth={1.5} strokeLinecap="round" />
    <rect x={cf - CAB.mirror} y={top + 5} width={4} height={17} rx={2} fill={paint.chassis} />
    <rect x={cf - 1} y={axleY - 28} width={6} height={7} rx={2} fill={colors.surface} stroke={paint.edge} strokeWidth={1} />
    <rect x={cf - 4} y={axleY - 16} width={24} height={9} rx={3} fill={`url(#${paint.bumper})`} stroke={paint.edge} strokeWidth={1} />
    {truck.wheels.map((wheel) => <Wheel key={wheel.cx} wheel={wheel} paint={paint} />)}
  </g>;
}

export function TruckLoadBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.soft : colors.strong;
  const tones = itemColors(layout.trucks.length, { accent: options.accent, colors: options.colors, palette: options.palette || colors.palette });
  const edge = mixHex(colors.edge, colors.muted, 0.35);
  const stops = {
    body: [[0, colors.surface], [0.6, colors.soft], [1, mixHex(colors.soft, colors.edge, 0.7)]],
    rim: [[0, colors.surface, 0.95], [0.35, colors.surface, 0], [0.7, ink, 0], [1, ink, 0.1]],
    metal: [[0, mixHex(colors.soft, colors.edge, 0.4)], [0.35, colors.surface], [1, mixHex(colors.edge, colors.muted, 0.55)]],
    bumper: [[0, mixHex(colors.muted, colors.surface, 0.55)], [0.4, mixHex(colors.muted, colors.surface, 0.2)], [1, mixHex(colors.muted, ink, 0.35)]],
    glass: [[0, mixHex(colors.muted, ink, 0.25)], [1, mixHex(colors.muted, colors.surface, 0.35)]],
    shade: [[0, ink, 0.2], [0.22, ink, 0]],
  };
  const pipeStops = [[0, mixHex(colors.muted, ink, 0.2)], [0.45, mixHex(colors.muted, colors.surface, 0.6)], [1, mixHex(colors.muted, ink, 0.3)]];
  const ids = Object.fromEntries(Object.entries(stops).map(([name, list]) => [name, scopedId(`truck-${name}`, list.flat())]));
  const pipe = scopedId("truck-pipe", pipeStops.flat());
  const paint = {
    ...ids, pipe, ink, edge,
    recess: mixHex(colors.soft, colors.edge, 0.85),
    sill: mixHex(colors.soft, colors.edge, 0.6),
    chassis: mixHex(ink, colors.muted, 0.5),
    tire: mixHex(ink, colors.muted, 0.12),
    sidewall: mixHex(ink, colors.muted, 0.45),
    nut: mixHex(colors.muted, ink, 0.4),
    hub: mixHex(colors.muted, colors.surface, 0.3),
  };
  return <g>
    <defs>
      {Object.entries(stops).map(([name, list]) => <Gradient key={name} id={ids[name]} stops={list} />)}
      <Gradient id={pipe} stops={pipeStops} horizontal />
    </defs>
    {layout.trucks.map((truck) => <g key={truck.index}>
      <Connector x1={layout.truckX} y1={truck.ground + 1} x2={layout.truckRight} y2={truck.ground + 1} color={colors.line} lineWidth={1.5} />
      <Truck truck={truck} tone={tones[truck.index]} paint={paint} dark={dark} />
      <TitleBlock titleBlock={truck.block} x={layout.padding} y={truck.blockY} />
      <TextLines textLines={truck.share} x={layout.valueX} y={truck.shareY} textColor={accentShade(tones[truck.index], theme)} />
      <TextLines textLines={truck.load} x={layout.valueX} y={truck.loadY} textColor={colors.muted} />
    </g>)}
    {layout.key.items.map((item) => {
      const y = layout.key.y + (layout.key.height - TEXT.keySwatch) / 2;
      const swatch = roundedRectPath({ x: item.swatchX, y, width: TEXT.keySwatch, height: TEXT.keySwatch, radius: 2 });
      return <g key={item.index}>
        <path d={swatch} fill={item.index === 0 ? tones[0] : paint.recess} />
        {item.index === 0 && <rect x={item.swatchX} y={y + TEXT.keySwatch - 4} width={TEXT.keySwatch} height={4} fill={paint.chassis} />}
        <TextLines textLines={item.text} x={item.textX} y={layout.key.y + (layout.key.height - item.text.height) / 2} textColor={colors.muted} />
      </g>;
    })}
  </g>;
}
