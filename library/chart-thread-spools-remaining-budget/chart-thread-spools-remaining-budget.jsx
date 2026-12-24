import React from "react";
import {
  englishLabels,
  DASHES, LegendItem, SolidShadow, StyleShape, StyleSolid, TYPE_SCALE, TextLines, amountFormatter, contactShadow, cylinderFaces, evenCeil, floorCirclePoint,
  isometricProjection, itemColors, legendColumns, measureLegendItem, mixHex, paletteColor, prismFaceFills, readableInk, roundCoordinate, scopedId, smoothPath,
  styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The view: how flat a floor circle looks (its depth over its width), seen a little from above.
const TILT = 0.34;
const VIEW = Object.freeze({ unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * TILT, unitZ: 1 });
// The spool, in page pixels: the core's radius, the thread radius of the largest original amount, the flange's overhang
// past that, each flange's thickness, the wound height between the flanges, and the spindle hole. Every spool shares one
// flange, so only the thread and the dashed ring carry data.
const SPOOL = Object.freeze({ core: 12, full: 54, rim: 9, flange: 11, wound: 78, hole: 4.5 });
// The thinnest wound layer drawn for an amount above zero, and the least gap between core and original ring, in pixels.
export const MIN_WOUND = Object.freeze({ value: 2, capacity: 10 });
// The windings striped across the thread's front: their pitch and how far each climbs across one front half.
const WINDING = Object.freeze({ pitch: 4.5, climb: 0.5, step: 15 });
// The loose end: floor angles and radii past the flange (pixels) of the points it passes from the thread to the floor.
const LOOSE = Object.freeze({ start: 128, height: 0.3, rim: 136, floor: [[150, 9], [172, 17], [196, 14]] });
// The floor samples of the contact shadow's footprint and its spread in pixels.
const SHADOW = Object.freeze({ samples: 24, spread: 1.5 });
// Text under each spool: the widest wrap, the gaps from the floor to the name, the name to the key and between key rows,
// the gap between columns and the note's gap below the row.
const LABEL = Object.freeze({ maxWidth: 156, top: 12, name: 8, row: 4, gap: 16, note: 18 });
// The wood's mix of amber toward the card surface; the spindle hole's mix toward the ink.
const WOOD = Object.freeze({ mix: 0.5, hole: 0.55 });
// The windings' mix of thread toward the ink, and their opacity.
const STRIPE = Object.freeze({ mix: 0.3, opacity: 0.45 });

const FRONT_ANGLES = Array.from({ length: 180 / WINDING.step + 1 }, (_, index) => 270 + index * WINDING.step).map((angle) => angle % 360);
const HEIGHT = 2 * SPOOL.flange + SPOOL.wound;
const FLANGE = SPOOL.full + SPOOL.rim;
const UPPER_RISE = SPOOL.flange + SPOOL.wound;

// The thread's radius when its wound cross-section holds amount on the scale where the largest original fills SPOOL.full.
export function threadRadius(amount, largest) {
  return Math.sqrt(SPOOL.core ** 2 + ((SPOOL.full ** 2 - SPOOL.core ** 2) * amount) / largest);
}

function spoolGeometry(centerX, floorY, capacityRadius, radius) {
  const project = isometricProjection({ x: centerX, y: floorY, ...VIEW });
  const at = (r, angle, z) => project([...floorCirclePoint([0, 0], r, angle), z]);
  const ring = (r, z) => Array.from({ length: 360 / WINDING.step }, (_, index) => at(r, index * WINDING.step, z));
  const windings = radius > SPOOL.core ? Array.from({ length: Math.floor(SPOOL.wound / WINDING.pitch) - 1 }, (_, index) => {
    const z = SPOOL.flange + (index + 1) * WINDING.pitch;
    return FRONT_ANGLES.map((angle, step) => at(radius, angle, z + (WINDING.climb * WINDING.pitch * step) / (FRONT_ANGLES.length - 1)));
  }) : [];
  const loose = radius > SPOOL.core ? [
    at(radius, LOOSE.start, SPOOL.flange + SPOOL.wound * LOOSE.height),
    at(FLANGE + 1, LOOSE.rim, SPOOL.flange + 1),
    ...LOOSE.floor.map(([angle, past]) => at(FLANGE + past, angle, 0)),
  ] : null;
  const footprint = Array.from({ length: SHADOW.samples }, (_, index) => floorCirclePoint([0, 0], FLANGE, (index * 360) / SHADOW.samples));
  return {
    thread: cylinderFaces(project, [0, 0, SPOOL.flange], radius, SPOOL.wound).sides[0].points,
    hole: ring(SPOOL.hole, HEIGHT),
    capacityTop: ring(capacityRadius, HEIGHT),
    capacityFront: FRONT_ANGLES.map((angle) => at(capacityRadius, angle, SPOOL.flange)),
    capacitySides: radius < capacityRadius ? [270, 90].map((angle) => [at(capacityRadius, angle, SPOOL.flange), at(capacityRadius, angle, UPPER_RISE)]) : [],
    windings, loose,
    shadow: contactShadow(project, footprint, 0, SHADOW.spread),
    extent: { left: centerX - FLANGE, right: centerX + FLANGE, top: floorY - HEIGHT - TILT * FLANGE, bottom: Math.max(floorY + TILT * FLANGE, ...(loose ?? []).map(([, y]) => y)) },
  };
}

export function layoutThreadSpools({ prefix, suffix, valueLabel, capacityLabel, spools }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const largest = Math.max(...spools.map(({ capacity }) => capacity));
  const radii = spools.map(({ capacity, value }) => ({ capacity: threadRadius(capacity, largest), value: threadRadius(value, largest) }));
  const format = amountFormatter(spools.flatMap(({ capacity, value }) => [capacity, value]), { prefix, suffix }, localize.language);
  const texts = spools.map(({ label, capacity, value }) => ({
      name: wrapLines(label, { style: style.title, maxWidth: LABEL.maxWidth, wordCap: Infinity, measureText }),
      legends: [
        measureLegendItem({ label: valueLabel, value: format(value) }, { size: "sm", shape: "circle", maxWidth: LABEL.maxWidth, wordCap: Infinity, measureText }),
        measureLegendItem({ label: capacityLabel, value: format(capacity) }, { size: "sm", shape: "line", maxWidth: LABEL.maxWidth, wordCap: Infinity, measureText }),
      ],
  }));
  const columns = legendColumns(texts.flatMap((text) => text.legends));
  const widest = 2 * FLANGE;
  const columnWidth = Math.ceil(Math.max(widest, columns.width, ...texts.map((text) => text.name.width)));
  const pitch = columnWidth + LABEL.gap;
  const floorY = roundCoordinate(padding + HEIGHT + TILT * widest / 2);

  const items = spools.map((spool, index) => {
    const centerX = roundCoordinate(padding + index * pitch + columnWidth / 2);
    const geometry = spoolGeometry(centerX, floorY, radii[index].capacity, radii[index].value);
    return { index, centerX, geometry, text: texts[index] };
  });
  const nameY = roundCoordinate(Math.max(...items.map((item) => item.geometry.extent.bottom)) + LABEL.top);
  const placed = items.map((item) => {
    const legendY = nameY + item.text.name.height + LABEL.name;
    const rows = item.text.legends.reduce((list, legend) => [...list, { legend, y: roundCoordinate(list.length ? list.at(-1).y + list.at(-1).legend.height + LABEL.row : legendY) }], []);
    return { ...item, nameY, legendX: roundCoordinate(item.centerX - columns.width / 2), rows, bottom: rows.at(-1).y + rows.at(-1).legend.height };
  });
  const rowWidth = spools.length * pitch - LABEL.gap;
  const note = wrapLines(localize("Wound thread area to scale on one shared scale · dashed ring marks the original amount"), { style: TYPE_SCALE.small, maxWidth: Math.max(rowWidth, 240), measureText });
  const noteY = roundCoordinate(Math.max(...placed.map((item) => item.bottom)) + LABEL.note);
  const contentWidth = Math.max(rowWidth, note.width);
  return {
    flange: cylinderFaces(isometricProjection({ x: 0, y: 0, ...VIEW }), [0, 0, 0], FLANGE, SPOOL.flange),
    width: evenCeil(padding * 2 + contentWidth),
    height: evenCeil(noteY + note.height + padding),
    items: placed, columns, floorY,
    note: { textLines: note, x: roundCoordinate(padding + contentWidth / 2), y: noteY },
  };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

function Spool({ geometry: g, centerX, floorY, flangeId, tone, wood, paint, ghost }) {
  const theme = useTheme(), { colors } = theme;
  const woodTop = prismFaceFills(wood, theme).top;
  const stripe = mixHex(tone, colors.strong, STRIPE.mix);
  const ringInk = readableInk(ghost, colors.contrast, woodTop, 3);
  return <g>
    <SolidShadow points={g.shadow} kind="contact" />
    <use href={`#${flangeId}`} transform={`translate(${centerX} ${floorY})`} />
    <StyleShape points={g.thread} color={g.windings.length ? tone : wood} treatment={paint} radius={0} light="round" />
    {g.windings.length ? <path d={g.windings.map((points) => `M${points.map((point) => point.join(" ")).join("L")}`).join("")} fill="none" stroke={stripe} strokeOpacity={STRIPE.opacity} strokeWidth={1} strokeLinecap="round" /> : null}
    <polyline points={pointList(g.capacityFront)} fill="none" stroke={ringInk} strokeWidth={1.5} strokeDasharray={DASHES.dashed} strokeLinecap="round" />
    {g.capacitySides.map(([from, to], index) => <line key={index} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={ghost} strokeWidth={1.5} strokeDasharray={DASHES.dashed} />)}
    {g.loose ? <path d={smoothPath(g.loose)} fill="none" stroke={stripe} strokeWidth={1.75} strokeLinecap="round" /> : null}
    <use href={`#${flangeId}`} transform={`translate(${centerX} ${floorY - UPPER_RISE})`} />
    <polygon points={pointList(g.capacityTop)} fill="none" stroke={ringInk} strokeWidth={1.5} strokeDasharray={DASHES.dashed} strokeLinejoin="round" />
    <polygon points={pointList(g.hole)} fill={mixHex(wood, colors.strong, WOOD.hole)} />
  </g>;
}

export function ThreadSpoolsBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const tones = itemColors(layout.items.length, { ...options, accent, palette: options.palette || colors.palette });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const wood = mixHex(paletteColor("amber"), colors.surface, WOOD.mix);
  const ghost = colors.muted;
  const flangeId = scopedId("thread-spool-flange", [FLANGE, wood, colors.surface, colors.strong, theme.mode, paint.options.finish]);
  return <g>
    <defs><g id={flangeId}><StyleSolid faces={layout.flange} color={wood} treatment={paint} /></g></defs>
    {layout.items.map((item) => <g key={item.index}>
      <Spool geometry={item.geometry} centerX={item.centerX} floorY={layout.floorY} flangeId={flangeId} tone={tones[item.index]} wood={wood} paint={paint} ghost={ghost} />
      <TextLines textLines={item.text.name} x={item.centerX} y={item.nameY} anchor="middle" textColor={colors.strong} />
      {item.rows.map((row, index) => (
        <LegendItem key={index} legendItem={row.legend} x={item.legendX} y={row.y} columns={layout.columns} color={index === 0 ? tones[item.index] : ghost} {...(index === 1 && { dash: DASHES.dashed })} />
      ))}
    </g>)}
    <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} anchor="middle" textColor={colors.muted} />
  </g>;
}
