// A route in two pieces with room between them for a label centered at (x, y) on one of its straight runs, horizontal or
// vertical, so the line never shows through the label. size is the label's width and height; gap is the room left
// between the label and the line on each side. Each piece keeps the route's direction, and the second ends where the
// route does, so it carries the arrowhead.
export function routeAroundLabel(points, { x, y }, { width, height }, gap = 4) {
  const within = (value, from, to) => Math.min(from, to) <= value && value <= Math.max(from, to);
  const run = points.slice(1).findIndex((end, at) => {
    const start = points[at];
    const horizontal = start[1] === end[1] && Math.abs(start[1] - y) <= 1 && within(x, start[0], end[0]);
    const vertical = start[0] === end[0] && Math.abs(start[0] - x) <= 1 && within(y, start[1], end[1]);
    return horizontal || vertical;
  });
  if (run === -1) throw new RangeError("A label must sit on a straight run of its link");
  const [start, end] = [points[run], points[run + 1]];
  const horizontal = start[1] === end[1];
  const reach = (horizontal ? width : height) / 2 + gap;
  const sign = Math.sign(horizontal ? end[0] - start[0] : end[1] - start[1]);
  const [before, after] = horizontal
    ? [[x - sign * reach, start[1]], [x + sign * reach, start[1]]]
    : [[start[0], y - sign * reach], [start[0], y + sign * reach]];
  return [[...points.slice(0, run + 1), before], [after, ...points.slice(run + 1)]];
}
