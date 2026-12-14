const absolute = value => value < 0n ? -value : value;
function gcd(a, b) { a = absolute(a); b = absolute(b); while (b) [a, b] = [b, a % b]; return a; }
export function rationalText(numerator, denominator) {
  const divisor = gcd(numerator, denominator);
  const n = numerator / divisor, d = denominator / divisor;
  return d === 1n ? String(n) : `${n}/${d}`;
}
function intersection(a, b) {
  let d = a.a * b.b - b.a * a.b;
  if (!d) return null;
  let x = a.c * b.b - b.c * a.b, y = a.a * b.c - b.a * a.c;
  if (d < 0n) { d = -d; x = -x; y = -y; }
  const factor = gcd(gcd(x, y), d);
  return { x: x / factor, y: y / factor, d: d / factor };
}
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const order = (a, b) => compare(a.x * b.d, b.x * a.d) || compare(a.y * b.d, b.y * a.d);
export const rationalTurn = (a, b, c) => (b.x * a.d - a.x * b.d) * (c.y * a.d - a.y * c.d) - (b.y * a.d - a.y * b.d) * (c.x * a.d - a.x * c.d);
function hull(points) {
  const sorted = [...points].sort(order), lower = [], upper = [];
  if (sorted.length < 2) return sorted;
  for (const p of sorted) { while (lower.length > 1 && rationalTurn(lower.at(-2), lower.at(-1), p) <= 0n) lower.pop(); lower.push(p); }
  for (const p of [...sorted].reverse()) { while (upper.length > 1 && rationalTurn(upper.at(-2), upper.at(-1), p) <= 0n) upper.pop(); upper.push(p); }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

export function halfPlaneVertices(planes) {
  const candidates = new Map();
  for (let i = 0; i < planes.length; i++) for (let j = i + 1; j < planes.length; j++) {
    const point = intersection(planes[i], planes[j]);
    if (!point || planes.some(plane => plane.a * point.x + plane.b * point.y > plane.c * point.d)) continue;
    candidates.set(`${point.x}/${point.d},${point.y}/${point.d}`, point);
  }
  return hull([...candidates.values()]);
}
import { decimalIntegerGrid } from './amount-sum.js';


export function requireRepresentedPolygon(polygon, field) {
  if (polygon.some(point => ![point.x, point.y].every(Number.isFinite))) throw new RangeError(`${field} cannot retain finite represented coordinates`);
  if (new Set(polygon.map(point => JSON.stringify([point.x, point.y]))).size !== polygon.length) throw new RangeError(`${field}: distinct vertices collapse in represented coordinates`);
  const grid = decimalIntegerGrid(polygon.flatMap(point => [point.x, point.y]));
  const points = polygon.map((_, index) => ({ x: grid.values[index * 2], y: grid.values[index * 2 + 1], d: 1n }));
  if (points.some((point, index) => rationalTurn(point, points[(index + 1) % points.length], points[(index + 2) % points.length]) < 0n)) throw new RangeError(`${field}: a corner reverses after representing exact vertices`);
  const area = points.reduce((sum, point, index) => sum + point.x * points[(index + 1) % points.length].y - point.y * points[(index + 1) % points.length].x, 0n);
  if (area <= 0n) throw new RangeError(`${field}: positive area collapses in represented coordinates`);
}
