const TWO_PI = 2 * Math.PI;

// Observations per unit area at a point: one axis-aligned normal hill per group, weighted by its count.
export function mixtureDensity(groups) {
  const hills = groups.map(({ x, y, width, height, count }) => ({ x, y, width, height, peak: count / (TWO_PI * width * height) }));
  return (px, py) => hills.reduce((sum, hill) => sum + hill.peak * Math.exp(-(((px - hill.x) / hill.width) ** 2 + ((py - hill.y) / hill.height) ** 2) / 2), 0);
}

// Observations per unit of one axis alone ("x" or "y"), every group's hill summed over the other axis.
export function marginalDensity(groups, axis) {
  const spreadOf = axis === "x" ? "width" : "height";
  return (value) => groups.reduce((sum, group) => sum + (group.count / (Math.sqrt(TWO_PI) * group[spreadOf])) * Math.exp(-(((value - group[axis]) / group[spreadOf]) ** 2) / 2), 0);
}

// Density sampled at the nodes of a regular grid, row by row; cellArea is one cell's area in data units.
export function densityGrid(density, { columns, rows, xAt, yAt }) {
  return Array.from({ length: rows + 1 }, (_, row) => Array.from({ length: columns + 1 }, (_, column) => density(xAt(column), yAt(row))));
}

// The density above which the densest regions hold each share of all observations: the grid's cells are taken from the
// densest down until their mass reaches the share of the supplied total.
export function enclosingLevels(grid, { cellArea, total, shares }) {
  const masses = grid.flat().sort((a, b) => b - a);
  const targets = [...shares].sort((a, b) => a - b);
  const levels = new Map();
  let held = 0, next = 0;
  for (const value of masses) {
    held += value * cellArea;
    while (next < targets.length && held >= targets[next] * total) levels.set(targets[next++], value);
    if (next === targets.length) break;
  }
  if (next < targets.length) throw new RangeError("The density grid holds too little of the total to enclose every share");
  return shares.map((share) => levels.get(share));
}

const EDGE = Object.freeze({ top: 0, right: 1, bottom: 2, left: 3 });
const { top: T, right: R, bottom: B, left: L } = EDGE;
// Marching-squares segments by corner pattern (top-left 8, top-right 4, bottom-right 2, bottom-left 1); the two saddle
// patterns are resolved by the cell's center value.
const CELL_SEGMENTS = Object.freeze([
  [], [[L, B]], [[B, R]], [[L, R]], [[T, R]], undefined, [[T, B]], [[T, L]],
  [[T, L]], [[T, B]], undefined, [[T, R]], [[L, R]], [[B, R]], [[L, B]], [],
]);
const SADDLE_SEGMENTS = Object.freeze({
  5: { joined: [[T, L], [B, R]], apart: [[T, R], [L, B]] },
  10: { joined: [[T, R], [L, B]], apart: [[T, L], [B, R]] },
});

// Closed loops of the level's contour, as grid coordinates. A rim of zeros surrounds the grid so every contour closes.
export function traceContours(grid, level) {
  const rows = grid.length + 1, columns = grid[0].length + 1;
  const valueAt = (column, row) => (row < 1 || column < 1 || row > rows - 1 || column > columns - 1 ? 0 : grid[row - 1][column - 1]);
  const crossing = (a, b) => (level - a) / (b - a);
  const edgePoint = (column, row, edge) => {
    const tl = valueAt(column, row), tr = valueAt(column + 1, row), br = valueAt(column + 1, row + 1), bl = valueAt(column, row + 1);
    if (edge === T) return { key: `h${column}:${row}`, point: [column + crossing(tl, tr) - 1, row - 1] };
    if (edge === B) return { key: `h${column}:${row + 1}`, point: [column + crossing(bl, br) - 1, row] };
    if (edge === L) return { key: `v${column}:${row}`, point: [column - 1, row + crossing(tl, bl) - 1] };
    return { key: `v${column + 1}:${row}`, point: [column, row + crossing(tr, br) - 1] };
  };
  const points = new Map(), links = new Map();
  const link = (from, to) => links.set(from, [...(links.get(from) ?? []), to]);
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const corners = [valueAt(column, row), valueAt(column + 1, row), valueAt(column + 1, row + 1), valueAt(column, row + 1)];
      const pattern = corners.reduce((bits, value) => bits * 2 + (value >= level ? 1 : 0), 0);
      const saddle = SADDLE_SEGMENTS[pattern];
      const segments = saddle ? (corners.reduce((sum, value) => sum + value, 0) / 4 >= level ? saddle.joined : saddle.apart) : CELL_SEGMENTS[pattern];
      for (const [first, second] of segments) {
        const a = edgePoint(column, row, first), b = edgePoint(column, row, second);
        points.set(a.key, a.point);
        points.set(b.key, b.point);
        link(a.key, b.key);
        link(b.key, a.key);
      }
    }
  }
  const loops = [], visited = new Set();
  for (const start of points.keys()) {
    if (visited.has(start)) continue;
    const loop = [];
    let previous, current = start;
    while (current !== undefined && !visited.has(current)) {
      visited.add(current);
      loop.push(points.get(current));
      const [first, second] = links.get(current);
      const following = first !== previous && !visited.has(first) ? first : second;
      previous = current;
      current = following;
    }
    if (loop.length > 2) loops.push(loop);
  }
  return loops;
}
