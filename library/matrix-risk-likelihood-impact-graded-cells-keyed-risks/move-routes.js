import { CONNECTOR_HEAD, roundCoordinate, segmentBoxRange } from "svgdiagram-ai/kit";

// A move runs straight from its assessed marker to its residual marker when nothing is in the way, otherwise along the
// gentlest clear arc. Bows are shares of the cell size, tried on the side facing the grid's center first and never past
// a half circle. clearance is the room a move keeps from every other marker, arrowhead and the grid's edge; step is the
// arc length between the points a route is checked at; tries bounds the search for routes that fit beside each other.
export const ROUTE = Object.freeze({ lineWidth: 1.5, clearance: 3, bows: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1], step: 6, tries: 4000 });
const DEGREES = 180 / Math.PI;

// The slot layouts a cell can hold count markers in, as offsets from the cell's center on a pitch of extent + gap: one
// centered marker; a pair side by side, stacked or diagonal; three or four in a two-by-two block; five or six in a block of
// two rows of three or three rows of two.
function slotLayouts(count, { extent, gap }) {
  const pitch = extent + gap;
  const grid = (rows, columns) => Array.from({ length: rows * columns }, (_, slot) => [((slot % columns) - (columns - 1) / 2) * pitch, (Math.floor(slot / columns) - (rows - 1) / 2) * pitch]);
  const without = (slots) => slots.map((_, skip) => slots.filter((__, slot) => slot !== skip));
  if (count === 1) return [[[0, 0]]];
  if (count === 2) {
    const [topLeft, topRight, bottomLeft, bottomRight] = grid(2, 2);
    return [grid(1, 2), grid(2, 1), [topLeft, bottomRight], [bottomLeft, topRight]];
  }
  if (count <= 4) return count === 4 ? [grid(2, 2)] : without(grid(2, 2));
  const blocks = [grid(2, 3), grid(3, 2)];
  return count === 6 ? blocks : blocks.flatMap(without);
}

// How many markers the widest side of the blocks slotLayouts uses for count markers holds.
const slotsAcross = (count) => (count === 1 ? 1 : count <= 4 ? 2 : 3);

// The widest side of those blocks.
export function slotBlockSize(count, { extent, gap }) {
  const across = slotsAcross(count);
  return across * extent + (across - 1) * gap;
}

function* permutations(items) {
  if (items.length <= 1) { yield items; return; }
  for (let at = 0; at < items.length; at++) {
    for (const rest of permutations([...items.slice(0, at), ...items.slice(at + 1)])) yield [items[at], ...rest];
  }
}

// The slots of one cell's markers, their gaps widened so the block grows by spread. Every marker that moves (its assessed
// or its residual marker) faces the cell at the other end of its move: the layout and order keep the fewest cell-mates in
// its way toward that cell, then put it furthest toward it; ties keep the first layout and the markers in source order.
export function arrangeCell(occupants, { center, extent, gap, spread }) {
  gap += spread / Math.max(1, slotsAcross(occupants.length) - 1);
  const corridor = extent + ROUTE.clearance * 2 + ROUTE.lineWidth;
  let best, bestCost = [Infinity, Infinity];
  for (const layout of slotLayouts(occupants.length, { extent, gap })) {
    for (const order of permutations(layout.map((_, slot) => slot))) {
      let blocked = 0, reach = 0;
      occupants.forEach(({ partner }, at) => {
        if (!partner) return;
        const own = layout[order[at]], toward = [partner[0] - center[0] - own[0], partner[1] - center[1] - own[1]];
        const length = Math.hypot(...toward), direction = [toward[0] / length, toward[1] / length];
        reach += own[0] * direction[0] + own[1] * direction[1];
        blocked += layout.filter((other, slot) => {
          if (slot === order[at]) return false;
          const offset = [other[0] - own[0], other[1] - own[1]];
          return offset[0] * direction[0] + offset[1] * direction[1] > 0 && Math.abs(offset[0] * direction[1] - offset[1] * direction[0]) < corridor;
        }).length;
      });
      const cost = [blocked, -Math.round(reach * 100)];
      if (cost[0] < bestCost[0] || (cost[0] === bestCost[0] && cost[1] < bestCost[1])) [best, bestCost] = [{ layout, order }, cost];
    }
  }
  return occupants.map((occupant, at) => ({ ...occupant, center: [center[0] + best.layout[best.order[at]][0], center[1] + best.layout[best.order[at]][1]] }));
}

const inflate = ({ x, y, width, height }, by) => ({ x: x - by, y: y - by, width: width + by * 2, height: height + by * 2 });

function touches(points, box) {
  for (let at = 1; at < points.length; at++) {
    const [a, b] = [points[at - 1], points[at]];
    if (Math.max(a[0], b[0]) < box.x || Math.min(a[0], b[0]) > box.x + box.width || Math.max(a[1], b[1]) < box.y || Math.min(a[1], b[1]) > box.y + box.height) continue;
    if (segmentBoxRange(a, b, box)) return true;
  }
  return false;
}

const roundPoint = ([x, y]) => [roundCoordinate(x), roundCoordinate(y)];

function straightRoute(start, end, trim) {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1]), [ux, uy] = [(end[0] - start[0]) / length, (end[1] - start[1]) / length];
  const first = roundPoint([start[0] + ux * trim, start[1] + uy * trim]), last = roundPoint([end[0] - ux * trim, end[1] - uy * trim]);
  const count = Math.max(1, Math.ceil(Math.hypot(last[0] - first[0], last[1] - first[1]) / ROUTE.step));
  const points = Array.from({ length: count + 1 }, (_, at) => roundPoint([first[0] + ((last[0] - first[0]) * at) / count, first[1] + ((last[1] - first[1]) * at) / count]));
  return { route: { first, last }, points };
}

// The circular arc through start and end whose middle sits bow off their chord (positive to the chord's left), trimmed
// by trim at both ends. A connector arc runs clockwise, so an arc that runs counterclockwise toward end is drawn from
// end with its head at the start.
function bowedRoute(start, end, bow, trim) {
  const chord = Math.hypot(end[0] - start[0], end[1] - start[1]);
  const normal = [-(end[1] - start[1]) / chord, (end[0] - start[0]) / chord];
  const radius = roundCoordinate((chord * chord / 4 + bow * bow) / (2 * Math.abs(bow)));
  const offset = bow - Math.sign(bow) * radius;
  const [cx, cy] = roundPoint([(start[0] + end[0]) / 2 + normal[0] * offset, (start[1] + end[1]) / 2 + normal[1] * offset]);
  const angle = ([x, y]) => (Math.atan2(y - cy, x - cx) * DEGREES + 450) % 360;
  const apex = angle([(start[0] + end[0]) / 2 + normal[0] * bow, (start[1] + end[1]) / 2 + normal[1] * bow]);
  const clockwise = (from, to) => (to - from + 360) % 360;
  const forward = clockwise(angle(start), apex) < clockwise(angle(start), angle(end));
  const [from, to] = forward ? [angle(start), angle(end)] : [angle(end), angle(start)];
  const cut = 2 * Math.asin(trim / (2 * radius)) * DEGREES;
  const arc = { cx, cy, radius, start: from + cut, end: from + clockwise(from, to) - cut };
  const count = Math.max(2, Math.ceil(((arc.end - arc.start) / DEGREES) * radius / ROUTE.step));
  const points = Array.from({ length: count + 1 }, (_, at) => {
    const radians = (arc.start + ((arc.end - arc.start) * at) / count - 90) / DEGREES;
    return roundPoint([cx + radius * Math.cos(radians), cy + radius * Math.sin(radians)]);
  });
  return { route: { arc, forward }, points: forward ? points : points.reverse() };
}

// The points of a route within one arrowhead of its end, and the box its head takes.
function headOf(points) {
  const tip = points.at(-1);
  let at = points.length - 1;
  while (at > 0 && Math.hypot(points[at - 1][0] - tip[0], points[at - 1][1] - tip[1]) <= CONNECTOR_HEAD.length) at--;
  const head = points.slice(Math.max(0, at - 1));
  const xs = head.map(([x]) => x), ys = head.map(([, y]) => y);
  const box = { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
  return { head, box: inflate(box, CONNECTOR_HEAD.halfWidth) };
}

// The routes a move can take clear of every marker but its own two and inside the bounds, in order of preference.
function clearRoutes(move, { markers, extent, size, bounds, trim }) {
  const { start, end } = move;
  const chord = Math.hypot(end[0] - start[0], end[1] - start[1]);
  const middle = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2];
  const inward = (-(end[1] - start[1]) * (bounds.width / 2 - middle[0]) + (end[0] - start[0]) * (bounds.height / 2 - middle[1])) >= 0 ? 1 : -1;
  const bows = [0, ...ROUTE.bows.flatMap((share) => [share * size * inward, -share * size * inward])].filter((bow) => Math.abs(bow) <= chord / 2);
  const others = markers.filter((marker) => marker !== move.from && marker !== move.to)
    .map(({ center: [x, y] }) => ({ x: x - extent / 2, y: y - extent / 2, width: extent, height: extent }));
  const inside = ({ x, y, width, height }) => x >= 0 && y >= 0 && x + width <= bounds.width && y + height <= bounds.height;
  return bows.map((bow) => (bow ? bowedRoute(start, end, bow, trim) : straightRoute(start, end, trim))).flatMap((route) => {
    const { head, box } = headOf(route.points);
    const line = inflate({ x: 0, y: 0, ...bounds }, -ROUTE.clearance);
    const clear = route.points.every(([x, y]) => x >= line.x && y >= line.y && x <= line.x + line.width && y <= line.y + line.height) && inside(box)
      && !others.some((other) => touches(route.points, inflate(other, ROUTE.clearance + ROUTE.lineWidth / 2)) || touches(head, inflate(other, ROUTE.clearance + CONNECTOR_HEAD.halfWidth)));
    return clear ? [{ ...route, headBox: box }] : [];
  });
}

const crosses = (a, b) => touches(a.points, inflate(b.headBox, ROUTE.clearance)) || touches(b.points, inflate(a.headBox, ROUTE.clearance));

// Routes every move between the centers of its two markers (each a box of extent), clear of every other marker, every
// other move's arrowhead and the bounds, taking each move's most preferred route that fits beside the others; returns null
// when the moves have no such routes at this cell size. The most constrained moves are placed first, and a move whose
// routes all meet an earlier one sends the search back to that one's next route, within a budget of tries.
export function routeMoves(moves, geometry) {
  const options = moves.map((move) => ({ move, routes: clearRoutes(move, geometry) }));
  if (options.some(({ routes }) => !routes.length)) return null;
  const order = options.map((_, at) => at).sort((a, b) => options[a].routes.length - options[b].routes.length || a - b);
  const chosen = [];
  let tries = ROUTE.tries;
  const place = (depth) => {
    if (depth === order.length) return true;
    for (const route of options[order[depth]].routes) {
      if (--tries < 0) return false;
      if (chosen.some((other) => crosses(route, other))) continue;
      chosen.push(route);
      if (place(depth + 1)) return true;
      chosen.pop();
    }
    return false;
  };
  if (!place(0)) return null;
  return order.map((at, depth) => ({ ...options[at].move, ...chosen[depth] }));
}
