import React from "react";
import {
  englishLabels,
  StyleShape, StyleSolid, TYPE_SCALE, TextLines, boxFaces, cylinderFaces, evenCeil, extrusionFaces, flowRows, isometricPaintOrder, mixHex, paletteColor, prismFaceFills,
  roundCoordinate, scopedId, seriesColors, styleGeometry, styleText, sumAmounts, useTheme, wrapLines, SOLID_FACE_RADIUS,
} from "svgdiagram-ai/kit";

// The view: page px per grid unit, turned azimuth degrees from the ship's length, seen from elevation degrees above.
const VIEW = Object.freeze({ scale: 30, azimuth: 20, elevation: 30 });
// A container in grid units (length, width, height), the pitch of rows across a bay and of bays along the ship, and a
// bay's rows across and tiers high.
const BOX = Object.freeze({ size: [2.2, 0.9, 0.95], row: 0.96, bay: 2.42, rows: 3, tiers: 4 });
export const BAY_SLOTS = BOX.rows * BOX.tiers;
// Stacked containers touch, so the paint order compares them a hair smaller than drawn: float sums of tier heights
// must not read as an overlap.
const TOUCH = 1e-6;
const ORDER_SIZE = BOX.size.map((length) => length - TOUCH);
// A hatch cover under each bay: how far it reaches past the stack and its thickness.
const HATCH = Object.freeze({ lip: 0.08, height: 0.16 });
// The hull: deck margin beside the rows, where the first bay starts behind the bridge, deck between the last bay and the
// bow, bow length, freeboard above the waterline, height of the waterline band, how much narrower the hull is at the
// waterline, how far the bow rakes and the transom overhangs there, the transom's corner radius and the samples of a
// curve.
const HULL = Object.freeze({ margin: 0.32, stern: 3.05, bowGap: 0.45, bow: 3.1, freeboard: 1.35, band: 0.34, flare: 0.14, rake: 0.9, overhang: 0.4, round: 0.55, samples: 12 });
// The forecastle: where it starts before the bow, its height; the mast on it: its setback from the stem, radius, height
// and yard.
const BOW = Object.freeze({ start: 0.25, height: 0.5, mast: 1.25, mastRadius: 0.07, mastHeight: 1.55, yard: [0.1, 0.9, 0.07], yardDrop: 0.4 });
// The superstructure: the house (from u, inset from each side, height), the wheelhouse and its bridge wings (from u,
// length, overhang past the hull, height), the funnel (from u, length, width, height, soot cap) and its window rows.
const HOUSE = Object.freeze({
  at: 0.4, length: 2.25, inset: 0.55, height: 4.3,
  bridge: [1.55, 1.1], wing: 0.22, bridgeHeight: 0.6,
  funnel: [0.5, 0.8, 0.84, 1.0], cap: 0.22,
  deck: 0.95, window: [0.48, 0.66], pane: 0.32, paneWidth: 0.18, paneInset: 0.2, glass: [0.14, 0.4],
});
// Container line work: corrugation ribs along the side and the door's center seam and lock bars on the end.
const LINES = Object.freeze({ ribs: 11, edge: 0.07, locks: [0.3, 0.7] });
// Water around the hull, in grid units past the bow, stern and sides, sampled around.
const WATER = Object.freeze({ reach: [1.6, 2.0], samples: 64 });
// Colors: hull slate toward the ink, waterline band amber toward the ink, house, hatch covers and water pale; corrugation
// and windows toward the ink; empty slots a surface wash with a dashed edge.
const COLOR = Object.freeze({ hull: 0.3, band: 0.35, house: 0.86, hatch: 0.6, water: 0.7, corrugation: 0.35, windows: 0.55, slotFill: 0.55, slotEdge: 0.6 });
const SLOT_DASH = "3 2.5";
// Key: the small container swatch's scale against the scene, gaps, text widths and the total's offset.
const KEY = Object.freeze({ scale: 0.34, gap: 30, swatchGap: 10, entryGap: 28, rowGap: 14, lineGap: 2, width: 150, wordCap: 260, totalGap: 40 });

const radians = (degrees) => (degrees * Math.PI) / 180;
const turn = [Math.cos(radians(VIEW.azimuth)), Math.sin(radians(VIEW.azimuth))];
const tilt = [Math.sin(radians(VIEW.elevation)), Math.cos(radians(VIEW.elevation))];
const projector = (scale, [x, y] = [0, 0]) => ([u, v, z]) => [
  roundCoordinate(x + scale * (u * turn[0] - v * turn[1])),
  roundCoordinate(y + scale * ((u * turn[1] + v * turn[0]) * tilt[0] - z * tilt[1])),
];
const project = projector(VIEW.scale);
const faceAt = (corners) => corners.map(project);
const pointsOf = (points) => points.map((point) => point.join(",")).join(" ");
const facesOf = (faces) => [...(faces.top ?? []), ...(faces.left ?? []), ...(faces.right ?? []), ...(faces.sides ?? []).flatMap((side) => side.points)];
const extentOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});
const ringArea = (ring) => ring.reduce((sum, [u, v], index) => {
  const [nextU, nextV] = ring[(index + 1) % ring.length];
  return sum + u * nextV - nextU * v;
}, 0);
// The floor direction toward the viewer: points along it sit lower on the page.
const toward = [turn[1], turn[0]];

// The hull's outline at a height share (0 at the waterline, 1 at the deck): a transom with rounded corners, parallel
// sides, and a bow tapering to its stem. It narrows by the flare and the stem and transom move in by the rake and
// overhang toward the waterline. Every share gives the same number of points, so outlines loft into side faces.
function hullOutline(share, { beam, bodyEnd }) {
  const lower = 1 - share, center = beam / 2, half = center - HULL.flare * lower;
  const sternU = HULL.overhang * lower, tipU = bodyEnd + HULL.bow - HULL.rake * lower, radius = HULL.round;
  const bow = Array.from({ length: HULL.samples + 1 }, (_, step) => {
    const t = step / HULL.samples;
    return [bodyEnd + (tipU - bodyEnd) * t, half * (1 - t * t)];
  });
  const corner = ([cu, cv], from, to) => Array.from({ length: 5 }, (_, step) => {
    const angle = radians(from + ((to - from) * step) / 4);
    return [cu + radius * Math.cos(angle), cv + radius * Math.sin(angle)];
  });
  return [
    ...corner([sternU + radius, center + half - radius], 180, 90),
    ...bow.map(([u, w]) => [u, center + w]),
    ...bow.slice(0, -1).reverse().map(([u, w]) => [u, center - w]),
    ...corner([sternU + radius, center - half + radius], 270, 180),
  ];
}

// The side faces between two outlines of one hull, lower at zLow and upper at zHigh: each run of consecutive edges the
// viewer sees and the light shades alike becomes one face, upper edge forward and lower edge back.
function loftSides(lower, upper, zLow, zHigh) {
  const sign = Math.sign(ringArea(upper)), count = upper.length;
  const edges = upper.map(([u, v], index) => {
    const [nextU, nextV] = upper[(index + 1) % count];
    const normal = [sign * (nextV - v), -sign * (nextU - u)], length = Math.hypot(...normal);
    const seen = (normal[0] * toward[0] + normal[1] * toward[1]) / length > 1e-6;
    return seen ? ((normal[1] - normal[0]) / length >= -1e-6 ? "left" : "right") : null;
  });
  const start = edges.findIndex((facing) => !facing);
  const runs = [];
  for (let offset = 1; offset <= count; offset += 1) {
    const index = (start + offset) % count, facing = edges[index];
    if (!facing) continue;
    const run = runs.at(-1);
    if (run && run.facing === facing && run.last === (index - 1 + count) % count) {
      run.indices.push(index);
      run.last = index;
    } else runs.push({ facing, indices: [index], last: index });
  }
  return runs.map(({ facing, indices }) => {
    const corners = [...indices, (indices.at(-1) + 1) % count];
    return {
      facing,
      points: [...corners.map((index) => project([...upper[index], zHigh])), ...corners.reverse().map((index) => project([...lower[index], zLow]))],
    };
  });
}

// A container's line work: ribs along its +v side and the door seam and lock bars on its +u end, as one path.
function containerLines([u, v, z]) {
  const [length, width, height] = BOX.size, front = v + width, end = u + length;
  const segment = (from, to) => `M${project(from).join(",")}L${project(to).join(",")}`;
  const ribs = Array.from({ length: LINES.ribs }, (_, index) => {
    const at = u + (length * (index + 1)) / (LINES.ribs + 1);
    return segment([at, front, z + LINES.edge], [at, front, z + height - LINES.edge]);
  });
  const door = [0.5, ...LINES.locks].map((share) => segment([end, v + width * share, z + LINES.edge], [end, v + width * share, z + height - LINES.edge]));
  return [...ribs, ...door].join("");
}

// Slot index in stowage order: bays from the bridge to the bow, each filled from the bottom tier up, a tier from the
// far row to the near one.
function slotAt(index, deck) {
  const bay = Math.floor(index / BAY_SLOTS), within = index % BAY_SLOTS, tier = Math.floor(within / BOX.rows), row = within % BOX.rows;
  return [HULL.stern + bay * BOX.bay, HULL.margin + row * BOX.row, deck + HATCH.height + tier * BOX.size[2]];
}

function windowRow(face, from, to, z, [low, high]) {
  const count = Math.floor((to - from) / HOUSE.pane), span = count * HOUSE.pane - (HOUSE.pane - HOUSE.paneWidth), start = (from + to - span) / 2;
  return Array.from({ length: count }, (_, index) => {
    const a = start + index * HOUSE.pane, b = a + HOUSE.paneWidth;
    return faceAt([face(a, z + low), face(b, z + low), face(b, z + high), face(a, z + high)]);
  });
}

function measureKey({ segments, capacity, unit, totalLabel, remainingLabel }, measureText, options, localize) {
  const style = styleText(options);
  const wrap = (text, textStyle, maxWidth = KEY.width) => wrapLines(text, { style: textStyle, maxWidth, wordCap: KEY.wordCap, measureText });
  const mini = projector(VIEW.scale * KEY.scale);
  const swatchFaces = boxFaces(mini, [0, 0, 0], BOX.size), swatch = extentOf(facesOf(swatchFaces));
  const swatchSize = [Math.ceil(swatch.maxX - swatch.minX), Math.ceil(swatch.maxY - swatch.minY)];
  const loaded = sumAmounts(segments.map((segment) => segment.value));
  const entries = [...segments.map((segment, index) => ({ label: segment.label, value: segment.value, color: index })), { label: remainingLabel, value: capacity - loaded, color: null }].map((entry) => {
    const count = wrap(String(entry.value), TYPE_SCALE.bodyStrong), label = wrap(entry.label, TYPE_SCALE.small);
    const height = Math.max(swatchSize[1], count.height + KEY.lineGap + label.height);
    return { ...entry, count, label, width: swatchSize[0] + KEY.swatchGap + Math.ceil(Math.max(count.width, label.width)), height };
  });
  const total = [wrap(totalLabel, TYPE_SCALE.small), wrap(localize("{0} of {1}", [loaded, capacity]), style.title), wrap(unit, TYPE_SCALE.small)];
  return {
    entries, total, swatchSize, swatchOrigin: [-swatch.minX, -swatch.minY],
    totalWidth: Math.ceil(Math.max(...total.map((lines) => lines.width))), totalHeight: Math.ceil(total.reduce((sum, lines) => sum + lines.height, 0) + KEY.lineGap * 2),
  };
}

export function layoutContainerShip(parameters, measureText, options, localize = englishLabels) {
  const { segments, capacity } = parameters, { padding } = styleGeometry(options);
  const bays = Math.ceil(capacity / BAY_SLOTS), deck = HULL.freeboard;
  const beam = HULL.margin * 2 + BOX.rows * BOX.row - (BOX.row - BOX.size[1]), center = beam / 2;
  const bodyEnd = HULL.stern + bays * BOX.bay - (BOX.bay - BOX.size[0]) + HULL.bowGap, tipU = bodyEnd + HULL.bow;
  const shape = { beam, bodyEnd };

  const waterline = hullOutline(0, shape), bandTop = hullOutline(HULL.band / deck, shape), deckEdge = hullOutline(1, shape);
  const band = loftSides(waterline, bandTop, 0, HULL.band);
  const hull = { top: deckEdge.map(([u, v]) => project([u, v, deck])), sides: loftSides(bandTop, deckEdge, HULL.band, deck) };
  const foam = band.map((side) => side.points.slice(side.points.length / 2));

  const owners = segments.flatMap((segment, index) => Array(segment.value).fill(index));
  const slots = Array.from({ length: capacity }, (_, index) => {
    const at = slotAt(index, deck), group = owners[index];
    return { kind: group === undefined ? "slot" : "container", at, size: ORDER_SIZE, group, offset: project(at), faces: boxFaces(project, at, BOX.size) };
  });
  const hatches = Array.from({ length: bays }, (_, bay) => {
    const at = [HULL.stern + bay * BOX.bay - HATCH.lip, HULL.margin - HATCH.lip, deck], span = beam - HULL.margin * 2;
    const size = [BOX.size[0] + HATCH.lip * 2, span + HATCH.lip * 2, HATCH.height];
    return { kind: "hatch", at, size, faces: boxFaces(project, at, size) };
  });

  const houseAt = [HOUSE.at, HOUSE.inset, deck], houseSize = [HOUSE.length, beam - HOUSE.inset * 2, HOUSE.height];
  const houseTop = deck + HOUSE.height, houseFront = HOUSE.at + HOUSE.length, houseSide = beam - HOUSE.inset;
  const bridgeAt = [HOUSE.bridge[0], -HOUSE.wing, houseTop], bridgeSize = [HOUSE.bridge[1], beam + HOUSE.wing * 2, HOUSE.bridgeHeight];
  const bridgeFront = bridgeAt[0] + bridgeSize[0], bridgeSide = beam + HOUSE.wing;
  const [funnelU, funnelLength, funnelWidth, funnelHeight] = HOUSE.funnel;
  const funnelAt = [funnelU, center - funnelWidth / 2, houseTop], funnelSize = [funnelLength, funnelWidth, funnelHeight];
  const capAt = [funnelU, center - funnelWidth / 2, houseTop + funnelHeight], capSize = [funnelLength, funnelWidth, HOUSE.cap];
  const levels = Array.from({ length: Math.floor(HOUSE.height / HOUSE.deck) }, (_, level) => deck + level * HOUSE.deck);
  const windows = [
    ...levels.flatMap((z) => windowRow((a, height) => [a, houseSide, height], HOUSE.at + HOUSE.paneInset, houseFront - HOUSE.paneInset, z, HOUSE.window)),
    ...levels.flatMap((z) => windowRow((a, height) => [houseFront, beam - a, height], HOUSE.inset + HOUSE.paneInset, houseSide - HOUSE.paneInset, z, HOUSE.window)),
  ];
  const glass = [
    ...windowRow((a, height) => [bridgeFront, beam - a, height], -HOUSE.wing + HOUSE.paneInset / 2, bridgeSide - HOUSE.paneInset / 2, houseTop, HOUSE.glass),
    ...windowRow((a, height) => [a, bridgeSide, height], bridgeAt[0] + HOUSE.paneInset / 2, bridgeFront - HOUSE.paneInset / 2, houseTop, HOUSE.glass),
  ];

  const forecastleStart = bodyEnd - BOW.start;
  const forecastleRing = [[forecastleStart, beam], ...deckEdge.filter(([u]) => u > forecastleStart), [forecastleStart, 0]];
  const forecastleFaces = extrusionFaces(project, [ringArea(forecastleRing) > 0 ? forecastleRing : [...forecastleRing].reverse()], deck, BOW.height);
  const mastAt = [tipU - BOW.mast, center, deck + BOW.height];
  const yardAt = [mastAt[0] - BOW.yard[0] / 2, center - BOW.yard[1] / 2, mastAt[2] + BOW.mastHeight - BOW.yardDrop];
  const mast = { kind: "mast", at: [mastAt[0] - BOW.yard[0] / 2, center - BOW.yard[1] / 2, mastAt[2]], size: [BOW.yard[0], BOW.yard[1], BOW.mastHeight], faces: cylinderFaces(project, mastAt, BOW.mastRadius, BOW.mastHeight), yard: boxFaces(project, yardAt, BOW.yard) };

  const onDeck = isometricPaintOrder([
    { kind: "house", at: houseAt, size: houseSize, faces: boxFaces(project, houseAt, houseSize) },
    { kind: "bridge", at: bridgeAt, size: bridgeSize, faces: boxFaces(project, bridgeAt, bridgeSize) },
    { kind: "funnel", at: funnelAt, size: funnelSize, faces: boxFaces(project, funnelAt, funnelSize) },
    { kind: "cap", at: capAt, size: capSize, faces: boxFaces(project, capAt, capSize) },
    ...hatches, ...slots,
    { kind: "forecastle", at: [forecastleStart, 0, deck], size: [tipU - forecastleStart, beam, BOW.height], faces: forecastleFaces },
    mast,
  ]);

  const water = Array.from({ length: WATER.samples }, (_, step) => {
    const angle = (2 * Math.PI * step) / WATER.samples;
    return project([tipU / 2 + (tipU / 2 + WATER.reach[0]) * Math.cos(angle), center + (center + WATER.reach[1]) * Math.sin(angle), 0]);
  });

  const scene = extentOf([...water, ...facesOf(hull), ...onDeck.flatMap((item) => facesOf(item.faces))]);
  const key = measureKey(parameters, measureText, options, localize);
  const sceneWidth = scene.maxX - scene.minX;
  const rowHeight = Math.max(...key.entries.map((entry) => entry.height));
  const rows = flowRows(key.entries, { maxWidth: Math.max(sceneWidth - key.totalWidth - KEY.totalGap, Math.max(...key.entries.map((entry) => entry.width))), gap: KEY.entryGap, rowGap: KEY.rowGap, rowHeight });
  const keyTop = Math.ceil(scene.maxY + KEY.gap), keyLeft = Math.round(scene.minX);
  const keyWidth = rows.width + KEY.totalGap + key.totalWidth, keyRight = keyLeft + Math.max(Math.ceil(sceneWidth), keyWidth);
  const entries = rows.lines.flatMap((line) => line.items.map(({ item, x }) => ({ ...item, x: keyLeft + x, y: keyTop + line.y + (rowHeight - item.height) / 2 })));
  const totalTop = keyTop + Math.round((Math.max(rows.height, key.totalHeight) - key.totalHeight) / 2);
  const keyBottom = keyTop + Math.max(rows.height, key.totalHeight);
  const totalYs = key.total.reduce((ys, lines, index) => [...ys, index ? ys[index - 1] + key.total[index - 1].height + KEY.lineGap : totalTop], []);

  const shift = [Math.ceil(padding - scene.minX), Math.ceil(padding - scene.minY)];
  return {
    width: evenCeil(keyRight + shift[0] + padding), height: evenCeil(keyBottom + shift[1] + padding), shift,
    water, band, hull, foam, onDeck, windows, glass, unit: { faces: boxFaces(project, [0, 0, 0], BOX.size), lines: containerLines([0, 0, 0]) },
    key: { ...key, entries, totalYs, keyRight },
  };
}

function Slot({ faces }) {
  const { colors } = useTheme();
  return <g fill={colors.surface} fillOpacity={COLOR.slotFill} stroke={colors.muted} strokeOpacity={COLOR.slotEdge} strokeWidth={0.9} strokeDasharray={SLOT_DASH} strokeLinejoin="round">
    {[faces.left, faces.right, faces.top].map((face, index) => <polygon key={index} points={pointsOf(face)} />)}
  </g>;
}

function Container({ faces, lines, color, treatment }) {
  const { colors } = useTheme();
  return <g>
    <StyleSolid faces={faces} color={color} treatment={treatment} />
    {lines && <path d={lines} fill="none" stroke={mixHex(color, colors.strong, COLOR.corrugation)} strokeOpacity={0.5} strokeWidth={0.8} strokeLinecap="round" />}
  </g>;
}

// Containers and empty slots repeat one box, so each color is drawn once at the origin and placed by reference.
const unitId = (color) => scopedId("ship-container", [color ?? "slot", ...BOX.size]);

// A key swatch: a small container in the category's color, or an empty slot frame for the free capacity.
function Swatch({ entry, swatchSize, swatchOrigin, color, treatment }) {
  const mini = projector(VIEW.scale * KEY.scale, [entry.x + swatchOrigin[0], entry.y + (entry.height - swatchSize[1]) / 2 + swatchOrigin[1]]);
  const faces = boxFaces(mini, [0, 0, 0], BOX.size);
  return color ? <Container faces={faces} color={color} treatment={treatment} /> : <Slot faces={faces} />;
}

export function ContainerShipBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const tones = seriesColors(layout.key.entries.length - 1, { palette: options.palette || colors.palette, theme });
  const slate = paletteColor("slate"), hull = mixHex(slate, colors.strong, COLOR.hull), band = mixHex(paletteColor("amber"), colors.strong, COLOR.band);
  const house = mixHex(slate, colors.surface, COLOR.house), hatch = mixHex(slate, colors.surface, COLOR.hatch), windows = mixHex(slate, colors.strong, COLOR.windows);
  const water = mixHex(paletteColor("cyan"), colors.surface, COLOR.water), bandFills = prismFaceFills(band, theme);
  const { key } = layout, swatchSpace = key.swatchSize[0] + KEY.swatchGap;
  return <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
    <defs>
      {tones.map((tone) => <g key={tone} id={unitId(tone)}><Container faces={layout.unit.faces} lines={layout.unit.lines} color={tone} treatment={paint} /></g>)}
      <g id={unitId(null)}><Slot faces={layout.unit.faces} /></g>
    </defs>
    <polygon points={pointsOf(layout.water)} fill={water} />
    {layout.band.map((side, index) => <StyleShape key={index} points={side.points} color={side.facing === "right" ? bandFills.right : bandFills.left} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />)}
    {layout.foam.map((run, index) => <polyline key={index} points={pointsOf(run)} fill="none" stroke={colors.surface} strokeOpacity={0.85} strokeWidth={1.5} strokeLinecap="round" />)}
    <StyleSolid faces={layout.hull} color={hull} treatment={paint} />
    {layout.onDeck.map((item, index) => {
      if (item.kind === "container" || item.kind === "slot") return <use key={index} href={`#${unitId(item.kind === "slot" ? null : tones[item.group])}`} x={item.offset[0]} y={item.offset[1]} />;
      if (item.kind === "hatch") return <StyleSolid key={index} faces={item.faces} color={hatch} treatment={paint} />;
      if (item.kind === "house") return <g key={index}>
        <StyleSolid faces={item.faces} color={house} treatment={paint} />
        {layout.windows.map((pane, at) => <polygon key={at} points={pointsOf(pane)} fill={windows} />)}
      </g>;
      if (item.kind === "bridge") return <g key={index}>
        <StyleSolid faces={item.faces} color={house} treatment={paint} />
        {layout.glass.map((pane, at) => <polygon key={at} points={pointsOf(pane)} fill={windows} />)}
      </g>;
      if (item.kind === "funnel") return <StyleSolid key={index} faces={item.faces} color={house} treatment={paint} />;
      if (item.kind === "mast") return <g key={index}>
        <StyleSolid faces={item.yard} color={hull} treatment={paint} />
        <StyleSolid faces={item.faces} color={hull} treatment={paint} />
      </g>;
      return <StyleSolid key={index} faces={item.faces} color={hull} treatment={paint} />;
    })}
    {key.entries.map((entry, index) => <g key={index}>
      <Swatch entry={entry} swatchSize={key.swatchSize} swatchOrigin={key.swatchOrigin} color={entry.color === null ? null : tones[entry.color]} treatment={paint} />
      <TextLines textLines={entry.count} x={entry.x + swatchSpace} y={entry.y} textColor={colors.strong} />
      <TextLines textLines={entry.label} x={entry.x + swatchSpace} y={entry.y + entry.count.height + KEY.lineGap} textColor={colors.muted} />
    </g>)}
    {key.total.map((lines, index) => <TextLines key={index} textLines={lines} x={key.keyRight} y={key.totalYs[index]} anchor="end" textColor={index === 1 ? colors.strong : colors.muted} />)}
  </g>;
}
