import { decimalIntegerGrid } from './amount-sum.js';
import { rationalNumber } from './rational-number.js';
import { nodeIds } from '../stable/graph-parameters.js';
import { requiredNumber } from '../stable/chart-parameters.js';
import { requireKnownFields, requireList, requiredExactText } from '../stable/parameter-validation.js';
import { halfPlaneVertices, requireRepresentedPolygon } from './half-plane-vertices.js';

export function voronoiCells(input) {
  requireKnownFields(input, 'diagram', { nodes: true, xAxis: true, yAxis: true });
  const nodes = requireList(input.nodes, 'nodes', { min: 3, max: 6 }).map((node, i) => {
    requireKnownFields(node, `nodes[${i}]`, { id: true, x: true, y: true });
    return { id: requiredExactText(node.id, `nodes[${i}].id`, { max: 24 }), x: requiredNumber(node.x, `nodes[${i}].x`), y: requiredNumber(node.y, `nodes[${i}].y`) };
  });
  nodeIds(nodes);
  if (new Set(nodes.map(node => JSON.stringify([node.x, node.y]))).size !== nodes.length) throw new TypeError('Sites must have distinct exact coordinates');
  const axes = ['xAxis', 'yAxis'].map(field => {
    requireKnownFields(input[field], field, { start: true, end: true });
    const start = requiredNumber(input[field].start, `${field}.start`), end = requiredNumber(input[field].end, `${field}.end`);
    if (end <= start) throw new RangeError(`${field} requires an increasing explicit finite interval`);
    return { start, end };
  });
  if (nodes.some(node => node.x < axes[0].start || node.x > axes[0].end || node.y < axes[1].start || node.y > axes[1].end)) throw new RangeError('Every site must lie inside the supplied clipping bounds');
  const grid = decimalIntegerGrid([...axes.flatMap(axis => [axis.start, axis.end]), ...nodes.flatMap(node => [node.x, node.y])]);
  const [xmin, xmax, ymin, ymax] = grid.values;
  const sites = nodes.map((node, i) => ({ ...node, ix: grid.values[4 + i * 2], iy: grid.values[5 + i * 2] }));
  const rectangle = [{ a: -1n, b: 0n, c: -xmin }, { a: 1n, b: 0n, c: xmax }, { a: 0n, b: -1n, c: -ymin }, { a: 0n, b: 1n, c: ymax }];
  const shared = new Map();
  const cells = sites.map(site => {
    const planes = [...rectangle, ...sites.filter(other => other !== site).map(other => ({ a: 2n * (other.ix - site.ix), b: 2n * (other.iy - site.iy), c: other.ix ** 2n + other.iy ** 2n - site.ix ** 2n - site.iy ** 2n }))];
    const vertices = halfPlaneVertices(planes);
    if (vertices.length < 3) throw new RangeError(`Site ${site.id} cannot retain a positive clipped cell`);
    const polygon = vertices.map(p => {
      const key = `${p.x}/${p.d},${p.y}/${p.d}`;
      if (!shared.has(key)) {
        const x = rationalNumber(p.x, p.d, grid.exponent), y = rationalNumber(p.y, p.d, grid.exponent);
        if (![x, y].every(Number.isFinite)) throw new RangeError('A cell vertex cannot retain finite represented coordinates');
        const distance = other => (p.x - other.ix * p.d) ** 2n + (p.y - other.iy * p.d) ** 2n;
        const squared = distance(site), ties = sites.filter(other => distance(other) === squared).map(other => other.id);
        shared.set(key, { key, x, y, ties });
      }
      return shared.get(key);
    });
    requireRepresentedPolygon(polygon, `Cell ${site.id}`);
    return { id: site.id, site: { x: site.x, y: site.y }, polygon: [...polygon, polygon[0]] };
  });
  return { cells };
}
