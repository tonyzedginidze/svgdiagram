import React from "react";
import {
  LegendItem, STATUS_TONES, StyleShape, StyleSolid, TextLines, accentShade, boxFaces, cylinderFaces, evenCeil, measureLegendItem, mixHex, paletteColor, roundCoordinate, scopedId,
  styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The view looks down on the string from the front: depth (v) squashes by squash and slides shear px left per unit.
const VIEW = Object.freeze({ squash: 0.34, shear: 0.22 });
// A socket hangs from the wire: a collar (radius, height) over a screw base of threads frusta, each pitch tall,
// narrowing from outer at its top to inner at its foot.
const SOCKET = Object.freeze({ radius: 12, height: 15, threads: 4, pitch: 4.5, outer: 10, inner: 8.5 });
// The glass globe: a neck half wide, tucked tuck px up into the base, tangent to a bulb of radius whose centre hangs
// drop below the neck; the round bottom is sampled samples times.
const GLOBE = Object.freeze({ neck: 7.5, tuck: 3, radius: 21, drop: 30, samples: 28 });
// The filament: leads from the neck to a coil of loops bumps, each rise tall, spanning half either side of the centre,
// lifted lift above it; a snapped coil leaves a gap and droops its ends by droop.
const FILAMENT = Object.freeze({ half: 7, lift: 4, loops: 5, rise: 2.4, gap: 2.5, droop: 6, width: 1.3 });
// The glass highlight: an arc at this share of the radius between two angles (degrees, screen), and its stroke.
const HIGHLIGHT = Object.freeze({ reach: 0.68, from: 196, to: 238, width: 2.4, opacity: 0.7 });
// A crack across a failed globe as polylines in units of the radius from its centre, and its stroke width.
const CRACK = Object.freeze({
  lines: [[[0.86, -0.4], [0.5, -0.2], [0.34, 0.08], [0.06, 0.16], [-0.16, 0.46]], [[0.5, -0.2], [0.26, -0.5]], [[0.34, 0.08], [0.58, 0.4]]],
  width: 1.6,
});
// The plug body (length along the wire, depth, height), its two flat prongs (length, thickness, height, v offsets),
// and the gap from the plug to the first bulb's column.
const PLUG = Object.freeze({ length: 30, depth: 20, height: 22, prong: [11, 2, 6], prongAt: [-7, 5], gap: 26 });
// The wire between attachments sags sag px in a catenary sampled samples times, stroked width.
const WIRE = Object.freeze({ sag: 22, samples: 18, width: 2.2 });
// Each bulb's column is at least minPitch wide; names wrap at text px and keep spread apart; names sit gap below the
// lowest globe, the key keyGap below the names with keyItemGap between entries.
const LABEL = Object.freeze({ minPitch: 80, text: 92, spread: 14, gap: 14, keyGap: 22, keyItemGap: 26, keyText: 220 });
// Glass colors: a lit globe mixes amber lamp light this far toward the surface; a dark one mixes muted ink this far.
const GLASS = Object.freeze({ lit: 0.3, dark: 0.55, socket: 0.2, plug: 0.04 });

const project = ([u, v, z]) => [roundCoordinate(u - v * VIEW.shear), roundCoordinate(v * VIEW.squash - z)];

// The socket's solids from the foot up, so each higher one covers the caps below it; the attachment is the origin.
function socketSolids() {
  const baseTop = -SOCKET.height;
  const threads = Array.from({ length: SOCKET.threads }, (_, index) => {
    const foot = baseTop - (SOCKET.threads - index) * SOCKET.pitch;
    return cylinderFaces(project, [0, 0, foot], SOCKET.inner, SOCKET.pitch, SOCKET.outer);
  });
  return [...threads, cylinderFaces(project, [0, 0, baseTop], SOCKET.radius, SOCKET.height)];
}

// The globe's outline: straight sides from the neck tangent to the round bulb, sampled around its bottom.
function globeOutline(neckY) {
  const centerY = neckY + GLOBE.drop, { neck, radius } = GLOBE;
  const distance = Math.hypot(neck, neckY - centerY);
  const right = Math.atan2(neckY - centerY, neck) + Math.acos(radius / distance), left = Math.PI - right;
  const arc = Array.from({ length: GLOBE.samples + 1 }, (_, index) => {
    const angle = right + ((left - right) * index) / GLOBE.samples;
    return [roundCoordinate(radius * Math.cos(angle)), roundCoordinate(centerY + radius * Math.sin(angle))];
  });
  return { points: [[-neck, neckY], [neck, neckY], ...arc], center: [0, centerY] };
}

const coil = (from, to, y, loops) => {
  const step = (to - from) / loops;
  return Array.from({ length: loops }, (_, index) => `Q${roundCoordinate(from + step * (index + 0.5))} ${roundCoordinate(y - FILAMENT.rise * 2)} ${roundCoordinate(from + step * (index + 1))} ${y}`).join(" ");
};

// The filament as path data: two leads into a coil, whole or snapped in the middle with both ends drooping.
function filamentPaths(neckY, [, centerY]) {
  const y = roundCoordinate(centerY - FILAMENT.lift), { half, gap, droop } = FILAMENT;
  const leads = `M-3 ${neckY + 4} L${-half} ${y} M3 ${neckY + 4} L${half} ${y}`;
  const sideLoops = Math.floor(FILAMENT.loops / 2);
  return {
    whole: `${leads} M${-half} ${y} ${coil(-half, half, y, FILAMENT.loops)}`,
    snapped: `${leads} M${-half} ${y} ${coil(-half, -gap, y, sideLoops)} L${-gap - 1} ${y + droop} M${half} ${y} ${coil(half, gap, y, sideLoops)} L${gap + 1} ${y + droop}`,
  };
}

function highlightPath([cx, cy]) {
  const point = (degrees) => [roundCoordinate(cx + GLOBE.radius * HIGHLIGHT.reach * Math.cos((degrees * Math.PI) / 180)), roundCoordinate(cy + GLOBE.radius * HIGHLIGHT.reach * Math.sin((degrees * Math.PI) / 180))];
  const [from, to] = [point(HIGHLIGHT.from), point(HIGHLIGHT.to)];
  const reach = roundCoordinate(GLOBE.radius * HIGHLIGHT.reach);
  return `M${from[0]} ${from[1]} A${reach} ${reach} 0 0 1 ${to[0]} ${to[1]}`;
}

const crackPaths = ([cx, cy]) => CRACK.lines.map((line) => line.map(([x, y], index) => `${index ? "L" : "M"}${roundCoordinate(cx + x * GLOBE.radius)} ${roundCoordinate(cy + y * GLOBE.radius)}`).join(" "));

// A catenary from a to b (same height) sagging sag at its middle.
function catenary([x0, y], [x1], sag) {
  const half = (x1 - x0) / 2;
  let low = 0.5, high = 1e6;
  for (let step = 0; step < 80; step += 1) {
    const a = (low + high) / 2;
    if (a * (Math.cosh(half / a) - 1) > sag) low = a;
    else high = a;
  }
  const a = (low + high) / 2;
  return Array.from({ length: WIRE.samples + 1 }, (_, index) => {
    const x = x0 + (2 * half * index) / WIRE.samples;
    return [roundCoordinate(x), roundCoordinate(y + sag - a * (Math.cosh((x - x0 - half) / a) - 1))];
  });
}

// The plug's solids: two prongs behind, then the body whose right face centre is where the wire leaves (the origin).
function plugSolids() {
  const [length, thickness, height] = PLUG.prong;
  const prongs = PLUG.prongAt.map((v) => boxFaces(project, [-PLUG.length - length, v - thickness / 2, -height / 2], [length, thickness, height]));
  return [...prongs, boxFaces(project, [-PLUG.length, -PLUG.depth / 2, -PLUG.height / 2], [PLUG.length, PLUG.depth, PLUG.height])];
}

const allPoints = (faces) => [...faces.top, ...(faces.left ?? []), ...(faces.right ?? []), ...(faces.sides ?? []).flatMap((side) => side.points)];

export function layoutSeriesLightString({ startLabel, reachedLabel, fragileLabel, atRiskLabel, services }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const firstDown = services.findIndex((service) => service.status === "down");
  const states = services.map((service, index) => (service.status === "down" ? "failed" : firstDown >= 0 && index > firstDown ? "dark" : "lit"));

  const socket = socketSolids();
  const neckY = roundCoordinate(SOCKET.height + SOCKET.threads * SOCKET.pitch - GLOBE.tuck);
  const globe = globeOutline(neckY);
  const bulbBottom = Math.max(...globe.points.map(([, y]) => y));
  const bulbTop = Math.min(...socket.flatMap(allPoints).map(([, y]) => y));

  const names = services.map((service) => wrapLines(service.name, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText }));
  const start = wrapLines(startLabel, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
  const pitch = evenCeil(Math.max(LABEL.minPitch, ...names.map((name) => name.width + LABEL.spread)));

  const plug = plugSolids();
  const plugPoints = plug.flatMap(allPoints);
  const plugLeft = Math.min(...plugPoints.map(([x]) => x)), plugRight = Math.max(...plugPoints.map(([x]) => x));
  const plugCenter = (plugLeft + plugRight) / 2;
  const plugColumnRight = Math.max(plugRight, plugCenter + start.width / 2 + LABEL.spread / 2);
  const firstX = plugColumnRight + PLUG.gap + pitch / 2;
  const xs = services.map((_, index) => roundCoordinate(firstX + pitch * index));

  const anchors = [[0, 0], ...xs.map((x) => [x, 0])];
  const wire = anchors.slice(0, -1).flatMap((from, index) => catenary(from, anchors[index + 1], WIRE.sag).slice(index ? 1 : 0));

  const nameTop = roundCoordinate(bulbBottom + LABEL.gap);
  const startTop = roundCoordinate(Math.max(...plugPoints.map(([, y]) => y)) + LABEL.gap);
  const left = Math.min(plugLeft, plugCenter - start.width / 2);
  const right = Math.max(xs.at(-1) + pitch / 2 - LABEL.spread / 2, xs.at(-1) + GLOBE.radius + 2);
  const textBottom = Math.max(nameTop + Math.max(...names.map((name) => name.height)), startTop + start.height);

  const count = (state) => states.filter((entry) => entry === state).length;
  const keyItems = [[reachedLabel, "lit"], [fragileLabel, "failed"], [atRiskLabel, "dark"]].map(([label, state]) => ({
    state, item: measureLegendItem({ label: `${label} · ${count(state)}` }, { size: "sm", shape: "circle", maxWidth: LABEL.keyText, wordCap: Infinity, measureText }),
  }));
  const keyWidth = keyItems.reduce((sum, { item }) => sum + item.width, 0) + LABEL.keyItemGap * (keyItems.length - 1);

  const top = Math.min(bulbTop, ...plugPoints.map(([, y]) => y));
  const drawingWidth = right - left;
  const width = evenCeil(Math.max(drawingWidth, keyWidth) + padding * 2);
  const offset = [roundCoordinate(padding - left + Math.max(0, (keyWidth - drawingWidth) / 2)), roundCoordinate(padding - top)];
  const keyY = roundCoordinate(textBottom + LABEL.keyGap + offset[1]);
  let keyX = roundCoordinate((width - keyWidth) / 2);
  const key = keyItems.map(({ state, item }) => {
    const entry = { state, item, x: keyX };
    keyX = roundCoordinate(keyX + item.width + LABEL.keyItemGap);
    return entry;
  });

  return {
    offset, plug, socket, globe, filament: filamentPaths(neckY, globe.center), highlight: highlightPath(globe.center), crack: crackPaths(globe.center),
    wire, xs, states, names, nameTop, start, startX: roundCoordinate(plugCenter), startTop, key, keyY,
    width, height: evenCeil(keyY + Math.max(...key.map(({ item }) => item.height)) + padding),
  };
}

const pointsText = (points) => points.map((point) => point.join(",")).join(" ");

export function SeriesLightStringBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const lamp = paletteColor("amber");
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const glass = { lit: mixHex(lamp, colors.surface, GLASS.lit), dark: mixHex(colors.muted, colors.surface, GLASS.dark) };
  glass.failed = glass.dark;
  const filamentInk = { lit: accentShade(lamp, theme), dark: colors.muted, failed: colors.muted };
  const nameInk = { lit: colors.strong, dark: colors.muted, failed: accentShade(STATUS_TONES.negative, theme) };
  const swatch = { lit: glass.lit, dark: glass.dark, failed: STATUS_TONES.negative };
  const socketColor = mixHex(colors.muted, colors.surface, GLASS.socket);
  const ids = Object.fromEntries(["lit", "dark", "failed"].map((state) => [state, scopedId("light-string-bulb", [state, glass[state], filamentInk[state], socketColor, pointsText(layout.globe.points)])]));
  const used = [...new Set(layout.states)];
  return <g>
    <defs>
      {used.map((state) => <g key={state} id={ids[state]}>
        <StyleShape points={layout.globe.points} color={glass[state]} treatment={paint} radius={0} light="round" />
        <path d={state === "failed" ? layout.filament.snapped : layout.filament.whole} fill="none" stroke={filamentInk[state]} strokeWidth={FILAMENT.width} strokeLinecap="round" strokeLinejoin="round" />
        <path d={layout.highlight} fill="none" stroke={colors.surface} strokeOpacity={HIGHLIGHT.opacity} strokeWidth={HIGHLIGHT.width} strokeLinecap="round" />
        {state === "failed" && layout.crack.map((d, index) => <path key={index} d={d} fill="none" stroke={STATUS_TONES.negative} strokeWidth={CRACK.width} strokeLinecap="round" strokeLinejoin="round" />)}
        {layout.socket.map((faces, index) => <StyleSolid key={index} faces={faces} color={socketColor} treatment={paint} />)}
      </g>)}
    </defs>
    <g transform={`translate(${layout.offset[0]} ${layout.offset[1]})`}>
      {layout.plug.map((faces, index) => <StyleSolid key={index} faces={faces} color={index < layout.plug.length - 1 ? socketColor : mixHex(colors.surface, colors.muted, GLASS.plug)} treatment={paint} />)}
      <path d={`M${layout.wire.map((point) => point.join(" ")).join(" L")}`} fill="none" stroke={colors.strong} strokeWidth={WIRE.width} strokeLinecap="round" strokeLinejoin="round" />
      {layout.xs.map((x, index) => <use key={index} href={`#${ids[layout.states[index]]}`} x={x} y={0} />)}
      <TextLines textLines={layout.start} x={layout.startX} y={layout.startTop} anchor="middle" textColor={colors.body} />
      {layout.names.map((name, index) => <TextLines key={index} textLines={name} x={layout.xs[index]} y={layout.nameTop} anchor="middle" textColor={nameInk[layout.states[index]]} />)}
    </g>
    {layout.key.map(({ state, item, x }) => <LegendItem key={state} legendItem={item} x={x} y={layout.keyY} color={swatch[state]} />)}
  </g>;
}
