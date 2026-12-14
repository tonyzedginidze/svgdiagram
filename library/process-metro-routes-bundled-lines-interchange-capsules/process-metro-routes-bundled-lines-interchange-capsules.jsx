import React from "react";
import {
  Connector, Marker, Surface, TitleBlock, TextFitError,
  boxesOverlap, evenCeil, markerExtent, roundCoordinate, segmentBoxRange, seriesColors, styleGeometry, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// width is a route's stroke; spacing the distance between neighboring routes that run together; run the straight length a
// route keeps beside a station before it bends 45° toward the next one.
const LINE = Object.freeze({ width: 6, spacing: 9, run: 18 });
// A station on one route is a ring marker of this size, solid where the route ends; an interchange is a capsule radius wide around every route through it.
const STATION = Object.freeze({ marker: "md", radius: 9, ring: 2.5 });
// Station names wrap at maxWidth, widened up to wordCap for one long word, and sit gap off their marker; clearance keeps
// a name off every route and other names.
const LABEL = Object.freeze({ maxWidth: 128, wordCap: 260, gap: 7, clearance: 6 });
// row is the first pitch tried between route home rows, grown by step until every name fits; field pads the neutral
// panel; the key sits keyGap above the map with entries entryGap apart and swatch long.
const GRID = Object.freeze({ row: 52, step: 4, attempts: 160, field: 18, keyGap: 18, entryGap: 22, swatch: 26, swatchGap: 8 });
const EPSILON = 1e-6;

// Columns follow the longest chain of stops before each station, so every route reads left to right. order lists the
// routes top to bottom, each on its own home row; a station's row is the mean of the home rows of the routes through
// it, so shared stations sit between the routes that meet there, and routes run through a bundle in row order.
export function metroTopology(routes, order = routes.map((_, index) => index)) {
  const home = (routeIndex) => order.indexOf(routeIndex);
  const names = [];
  const membership = new Map();
  routes.forEach((route, routeIndex) => route.stations.forEach((name) => {
    if (!membership.has(name)) { membership.set(name, []); names.push(name); }
    membership.get(name).push(routeIndex);
  }));
  const before = new Map(names.map((name) => [name, new Set()]));
  for (const route of routes) route.stations.slice(1).forEach((name, index) => before.get(name).add(route.stations[index]));
  const column = new Map();
  const visiting = new Set();
  const columnOf = (name) => {
    if (column.has(name)) return column.get(name);
    if (visiting.has(name)) throw new TypeError(`The routes visit their shared stations in conflicting orders around ${name}; every route must pass shared stations in the same order`);
    visiting.add(name);
    const value = Math.max(-1, ...[...before.get(name)].map(columnOf)) + 1;
    visiting.delete(name);
    column.set(name, value);
    return value;
  };
  const stations = names.map((name) => {
    const through = membership.get(name).toSorted((a, b) => home(a) - home(b));
    return { name, routes: through, column: columnOf(name), row: through.reduce((sum, index) => sum + home(index), 0) / through.length };
  });
  return { stations, byName: new Map(stations.map((station) => [station.name, station])), routes, order };
}

function permutations(items) {
  if (items.length <= 1) return [items];
  return items.flatMap((item, index) => permutations([...items.slice(0, index), ...items.slice(index + 1)]).map((rest) => [item, ...rest]));
}

const inversions = (order) => order.reduce((count, value, index) => count + order.slice(index + 1).filter((later) => later < value).length, 0);

// The top-to-bottom route order nearest the supplied one (fewest swapped pairs) in which routes meet only at the
// stations they share, tested at the given row pitch and the narrowest columns that hold its bends and names; null when
// none does.
export function drawableTopology(routes, rowPitch, runs, gapsFor = () => []) {
  const orders = permutations(routes.map((_, index) => index)).toSorted((a, b) => inversions(a) - inversions(b));
  for (const order of orders) {
    const topology = metroTopology(routes, order);
    if (!routeConflict(topology, columnPositions(topology, rowPitch, runs, gapsFor(topology)), rowPitch, runs)) return topology;
  }
  return null;
}

const offsetOf = (station, routeIndex) => (station.routes.indexOf(routeIndex) - (station.routes.length - 1) / 2) * LINE.spacing;

// Half the height of a station's mark around its row: one route's ring, or the capsule around every route through it.
export function stationReach(station) {
  return station.routes.length > 1 ? ((station.routes.length - 1) / 2) * LINE.spacing + STATION.radius + STATION.ring / 2 : markerExtent(STATION.marker);
}

// The vertical distance a route covers between two stops, including the change in its place within each bundle.
function rise(topology, from, to, routeIndex, rowPitch) {
  return Math.abs((to.row - from.row) * rowPitch + offsetOf(to, routeIndex) - offsetOf(from, routeIndex));
}

const runOf = (runs, station) => runs?.get(station.name) ?? LINE.run;

// Each column's x, as near the previous column as its legs and names allow: a leg needs room for its runs and 45° bend,
// and neighboring columns need gaps (gaps[c] before column c; default two runs).
export function columnPositions(topology, rowPitch, runs, gaps = []) {
  const count = Math.max(...topology.stations.map((station) => station.column)) + 1;
  const needs = Array.from({ length: count }, () => []);
  topology.routes.forEach((route, routeIndex) => route.stations.slice(1).forEach((name, index) => {
    const from = topology.byName.get(route.stations[index]), to = topology.byName.get(name);
    const drop = rise(topology, from, to, routeIndex, rowPitch);
    if (drop > EPSILON) needs[to.column].push({ column: from.column, length: drop + runOf(runs, from) + runOf(runs, to) });
  }));
  const xs = [0];
  for (let column = 1; column < count; column++) {
    xs.push(evenCeil(Math.max(xs[column - 1] + (gaps[column] ?? 2 * LINE.run), ...needs[column].map((need) => xs[need.column] + need.length))));
  }
  return xs;
}

// Each route as an octilinear polyline: level at each station for its run, bending 45° right after a station it leaves a
// bundle at, right before one it joins a bundle at, and midway between the runs otherwise.
export function routePaths(topology, columnX, rowPitch, runs) {
  const at = (station, routeIndex) => [columnX[station.column], station.row * rowPitch + offsetOf(station, routeIndex)];
  return topology.routes.map((route, routeIndex) => {
    const stops = route.stations.map((name) => topology.byName.get(name));
    const points = [at(stops[0], routeIndex)];
    stops.slice(1).forEach((to, index) => {
      const from = stops[index];
      const [x1, y1] = at(from, routeIndex), [x2, y2] = at(to, routeIndex);
      const drop = Math.abs(y2 - y1);
      if (drop > EPSILON) {
        const earliest = x1 + runOf(runs, from), latest = x2 - runOf(runs, to) - drop;
        const start = from.routes.length > to.routes.length ? earliest : to.routes.length > from.routes.length ? latest : (earliest + latest) / 2;
        points.push([start, y1], [start + drop, y2]);
      }
      points.push([x2, y2]);
    });
    return points;
  });
}

const pieces = (points) => points.slice(1).map((point, index) => [points[index], point]);

function orientation([ax, ay], [bx, by], [cx, cy]) {
  const value = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  return Math.abs(value) < EPSILON ? 0 : Math.sign(value);
}

function onSegment([ax, ay], [bx, by], [cx, cy]) {
  return Math.min(ax, bx) - EPSILON <= cx && cx <= Math.max(ax, bx) + EPSILON && Math.min(ay, by) - EPSILON <= cy && cy <= Math.max(ay, by) + EPSILON;
}

function segmentsMeet([a, b], [c, d]) {
  const [o1, o2, o3, o4] = [orientation(a, b, c), orientation(a, b, d), orientation(c, d, a), orientation(c, d, b)];
  if (o1 !== o2 && o3 !== o4) return true;
  return (!o1 && onSegment(a, b, c)) || (!o2 && onSegment(a, b, d)) || (!o3 && onSegment(c, d, a)) || (!o4 && onSegment(c, d, b));
}

const stationBox = (station, columnX, rowPitch, pad = 0) => {
  const x = columnX[station.column], y = station.row * rowPitch, reach = stationReach(station) + pad, half = STATION.radius + STATION.ring / 2 + pad;
  return { x: x - half, y: y - reach, width: half * 2, height: reach * 2 };
};

// Routes may only meet at the stations they share: a crossing, or a route running through another route's station,
// would read as an interchange the content never gave.
export function routeConflict(topology, columnX, rowPitch, runs) {
  const paths = routePaths(topology, columnX, rowPitch, runs).map(pieces);
  for (let first = 0; first < paths.length; first++) {
    for (let second = first + 1; second < paths.length; second++) {
      if (paths[first].some((piece) => paths[second].some((other) => segmentsMeet(piece, other)))) {
        return `routes ${topology.routes[first].name} and ${topology.routes[second].name} would cross between stations`;
      }
    }
  }
  for (const [routeIndex, path] of paths.entries()) {
    for (const station of topology.stations.filter((candidate) => !candidate.routes.includes(routeIndex))) {
      const box = stationBox(station, columnX, rowPitch, LINE.width / 2);
      if (path.some(([a, b]) => segmentBoxRange(a, b, box))) return `route ${topology.routes[routeIndex].name} would run through station ${station.name}, which it does not stop at`;
    }
  }
  return null;
}

const expand = (box, pad) => ({ x: box.left - pad, y: box.top - pad, width: box.right - box.left + pad * 2, height: box.bottom - box.top + pad * 2 });

// Each name above or below its station, nearer its own routes' side first, clear of every route, station and placed name.
function placeLabels(topology, blocks, paths, columnX, rowPitch) {
  const middle = (topology.routes.length - 1) / 2;
  const segments = paths.flatMap(pieces);
  const marks = topology.stations.map((station) => {
    const box = stationBox(station, columnX, rowPitch);
    return { left: box.x, right: box.x + box.width, top: box.y, bottom: box.y + box.height };
  });
  const placed = [];
  for (const [index, station] of topology.stations.entries()) {
    const block = blocks[index], x = columnX[station.column], mark = marks[index];
    const above = { left: x - block.width / 2, right: x + block.width / 2, top: mark.top - LABEL.gap - block.height, bottom: mark.top - LABEL.gap };
    const below = { left: x - block.width / 2, right: x + block.width / 2, top: mark.bottom + LABEL.gap, bottom: mark.bottom + LABEL.gap + block.height };
    const centerY = station.row * rowPitch;
    const side = (anchor) => {
      const left = anchor === "end" ? mark.left - LABEL.gap - block.width : mark.right + LABEL.gap;
      return { left, right: left + block.width, top: centerY - block.height / 2, bottom: centerY + block.height / 2, anchor };
    };
    const order = [...(station.row > middle ? [below, above] : [above, below]), side("end"), side("start")];
    const fit = order.find((box) => !segments.some(([a, b]) => segmentBoxRange(a, b, expand(box, LINE.width / 2 + LABEL.clearance)))
      && !marks.some((other, otherIndex) => otherIndex !== index && boxesOverlap(box, other, LABEL.clearance))
      && !placed.some((other) => boxesOverlap(box, other, LABEL.clearance)));
    if (!fit) return null;
    placed.push(fit);
  }
  return placed;
}

function measureKey(routes, measureText, style) {
  let x = 0;
  const entries = routes.map((route) => {
    const block = wrapTitleBlock({ title: route.name }, { maxWidth: 200, wordCap: 300, measureText, style });
    const entry = { block, x };
    x += GRID.swatch + GRID.swatchGap + block.width + GRID.entryGap;
    return entry;
  });
  return { entries, width: x - GRID.entryGap, height: Math.max(...entries.map(({ block }) => block.height)) };
}

export function layoutMetro({ routes }, measureText, options) {
  const treatment = styleGeometry(options), style = styleText(options);
  const names = metroTopology(routes).stations.map((station) => station.name);
  const blocks = names.map((name) => wrapTitleBlock({ title: name }, { maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap * treatment.textScale, measureText, style }));
  // Routes stay level under a name set above or below its station, so a bend never cuts through it.
  const runs = new Map(names.map((name, index) => [name, Math.max(LINE.run, evenCeil(blocks[index].width / 2 + LABEL.clearance + LINE.width / 2))]));
  // Neighboring columns keep their widest names apart, as if both sat on the same side.
  const gapsFor = (topology) => {
    const halves = [];
    topology.stations.forEach((station, index) => { halves[station.column] = Math.max(halves[station.column] ?? 0, blocks[index].width / 2); });
    return halves.map((half, column) => (column ? half + halves[column - 1] + LABEL.clearance * 2 : 0));
  };
  let found = null;
  for (let attempt = 0, rowPitch = GRID.row + treatment.spacing * 6; attempt < GRID.attempts && !found; attempt++, rowPitch += GRID.step) {
    const topology = drawableTopology(routes, rowPitch, runs, gapsFor);
    if (!topology) continue;
    const columnX = columnPositions(topology, rowPitch, runs, gapsFor(topology));
    const paths = routePaths(topology, columnX, rowPitch, runs);
    const labels = placeLabels(topology, blocks, paths, columnX, rowPitch);
    if (labels) found = { topology, columnX, rowPitch, paths, labels };
  }
  if (!found) throw new TextFitError("Metro map could not place every station name clear of the routes");
  const { topology } = found;
  const key = measureKey(routes, measureText, style);
  const lineReach = LINE.width / 2;
  const xs = [...found.paths.flat().map(([x]) => x), ...found.labels.flatMap((box) => [box.left, box.right])];
  const ys = [...found.paths.flat().map(([, y]) => y), ...found.labels.flatMap((box) => [box.top, box.bottom]), ...topology.stations.map((station) => station.row * found.rowPitch - stationReach(station)), ...topology.stations.map((station) => station.row * found.rowPitch + stationReach(station))];
  const left = Math.min(...xs) - Math.max(lineReach, STATION.radius + STATION.ring), right = Math.max(...xs) + Math.max(lineReach, STATION.radius + STATION.ring);
  const top = Math.min(...ys) - lineReach, bottom = Math.max(...ys) + lineReach;
  const mapWidth = right - left;
  const width = Math.ceil(Math.max(mapWidth, key.width) + GRID.field * 2);
  const ox = Math.ceil(GRID.field - left + Math.max(0, (key.width - mapWidth) / 2));
  const oy = Math.ceil(GRID.field + key.height + GRID.keyGap - top);
  return {
    width, height: Math.ceil(oy + bottom + GRID.field), ox, oy, key, keyX: GRID.field, keyY: GRID.field,
    blocks, ...found,
  };
}

function Interchange({ x, y, station }) {
  const theme = useTheme();
  const half = ((station.routes.length - 1) / 2) * LINE.spacing;
  return <rect x={roundCoordinate(x - STATION.radius)} y={roundCoordinate(y - half - STATION.radius)} width={STATION.radius * 2} height={roundCoordinate(half * 2 + STATION.radius * 2)} rx={STATION.radius} fill={theme.colors.surface} stroke={theme.colors.strong} strokeWidth={STATION.ring} />;
}

export function MetroBody({ layout, options }) {
  const theme = useTheme();
  const colors = seriesColors(layout.topology.routes.length, { palette: options.palette || theme.colors.palette, theme });
  const { ox, oy, columnX, rowPitch, topology } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.key.entries.map(({ block, x }, index) => {
      const center = roundCoordinate(layout.keyY + block.title.style.lineSpacing / 2);
      return <g key={index}>
        <Connector x1={layout.keyX + x} y1={center} x2={layout.keyX + x + GRID.swatch} y2={center} color={colors[index]} lineWidth={LINE.width} cap="round" />
        <TitleBlock titleBlock={block} x={layout.keyX + x + GRID.swatch + GRID.swatchGap} y={layout.keyY} />
      </g>;
    })}
    {layout.paths.map((points, routeIndex) => pieces(points).map(([[x1, y1], [x2, y2]], index) => (
      <Connector key={`${routeIndex}-${index}`} x1={roundCoordinate(ox + x1)} y1={roundCoordinate(oy + y1)} x2={roundCoordinate(ox + x2)} y2={roundCoordinate(oy + y2)} color={colors[routeIndex]} lineWidth={LINE.width} cap="round" />
    )))}
    {topology.stations.map((station, index) => {
      const x = ox + columnX[station.column], y = oy + station.row * rowPitch;
      const label = layout.labels[index];
      return <g key={station.name}>
        {station.routes.length > 1
          ? <Interchange x={x} y={y} station={station} />
          : <Marker x={roundCoordinate(x)} y={roundCoordinate(y)} size={STATION.marker} color={colors[station.routes[0]]} kind={topology.routes[station.routes[0]].stations.at(-1) === station.name ? "solid" : "ring"} />}
        <TitleBlock titleBlock={layout.blocks[index]} x={roundCoordinate(ox + (label.anchor === "end" ? label.right : label.anchor === "start" ? label.left : (label.left + label.right) / 2))} y={roundCoordinate(oy + label.top)} anchor={label.anchor ?? "middle"} />
      </g>;
    })}
  </g>;
}
