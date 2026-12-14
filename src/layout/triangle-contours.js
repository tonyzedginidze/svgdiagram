import { decimalIntegerGrid } from "./amount-sum.js";
import { rationalNumber } from "./rational-number.js";
import { nodeIds, requireConnectedGraph } from "../stable/graph-parameters.js";
import { requiredNumber } from "../stable/chart-parameters.js";
import { requireKnownFields, requireList, requiredExactText } from "../stable/parameter-validation.js";

const orient = (a, b, c) => (b.ix - a.ix) * (c.iy - a.iy) - (b.iy - a.iy) * (c.ix - a.ix);
const sign = value => value < 0n ? -1 : value > 0n ? 1 : 0;
const within = (value, a, b) => value >= (a < b ? a : b) && value <= (a > b ? a : b);
const onSegment = (p, a, b) => orient(a, b, p) === 0n && within(p.ix, a.ix, b.ix) && within(p.iy, a.iy, b.iy);
const insideTriangle = (p, triangle) => {
  const turns = triangle.map((a, i) => sign(orient(a, triangle[(i + 1) % 3], p)));
  return turns.every(turn => turn > 0) || turns.every(turn => turn < 0);
};
const edgeKey = (a, b) => JSON.stringify([a, b].sort());

export function triangleContours(input) {
  requireKnownFields(input, 'field', { nodes: true, triangles: true, levels: true });
  const nodes = requireList(input.nodes, 'nodes', { min: 3, max: 9 }).map((node, i) => {
    requireKnownFields(node, `nodes[${i}]`, { id: true, x: true, y: true, value: true });
    return { id: requiredExactText(node.id, `nodes[${i}].id`, { max: 24 }), x: requiredNumber(node.x, `nodes[${i}].x`), y: requiredNumber(node.y, `nodes[${i}].y`), value: requiredNumber(node.value, `nodes[${i}].value`) };
  });
  const ids = nodeIds(nodes);
  if (new Set(nodes.map(node => JSON.stringify([node.x, node.y]))).size !== nodes.length) throw new TypeError('Mesh nodes must have distinct exact coordinates');
  const levels = requireList(input.levels, 'levels', { min: 1, max: 4 }).map((level, i) => requiredNumber(level, `levels[${i}]`));
  if (levels.some((level, i) => i && level <= levels[i - 1])) throw new TypeError('Contour levels must be strictly increasing');
  const min = Math.min(...nodes.map(node => node.value)), max = Math.max(...nodes.map(node => node.value));
  if (levels.some(level => level < min || level > max)) throw new TypeError('Contour levels must lie within the supplied nodal range');
  const xGrid = decimalIntegerGrid(nodes.map(node => node.x)), yGrid = decimalIntegerGrid(nodes.map(node => node.y)), valueGrid = decimalIntegerGrid([...nodes.map(node => node.value), ...levels]);
  const byId = new Map(nodes.map((node, i) => [node.id, { ...node, ix: xGrid.values[i], iy: yGrid.values[i], iv: valueGrid.values[i] }]));
  const seen = new Set(), edges = new Map();
  const triangles = requireList(input.triangles, 'triangles', { min: 1, max: 12 }).map((triangle, i) => {
    requireKnownFields(triangle, `triangles[${i}]`, { nodes: true });
    const members = requireList(triangle.nodes, `triangles[${i}].nodes`, { min: 3, max: 3 }).map((id, j) => requiredExactText(id, `triangles[${i}].nodes[${j}]`, { max: 24 }));
    if (new Set(members).size !== 3 || members.some(id => !ids.has(id))) throw new TypeError(`triangles[${i}] needs three distinct exact supplied node IDs`);
    const key = JSON.stringify([...members].sort());
    if (seen.has(key)) throw new TypeError('Duplicate triangle membership is not a second region');
    seen.add(key);
    const points = members.map(id => byId.get(id));
    if (orient(...points) === 0n) throw new TypeError(`triangles[${i}] has collinear nodes`);
    for (let j = 0; j < 3; j++) {
      const pair = [members[j], members[(j + 1) % 3]], key = edgeKey(...pair);
      const edge = edges.get(key) ?? { key, nodes: pair, triangles: [] };
      edge.triangles.push(i); edges.set(key, edge);
      if (edge.triangles.length > 2) throw new TypeError('A mesh edge cannot belong to more than two triangles');
    }
    return points;
  });
  const used = new Set(triangles.flatMap(triangle => triangle.map(node => node.id)));
  if (used.size !== nodes.length) throw new TypeError('Every supplied node must belong to a triangle');
  const meshEdges = [...edges.values()];
  for (let i = 0; i < meshEdges.length; i++) for (let j = i + 1; j < meshEdges.length; j++) {
    const first = meshEdges[i].nodes.map(id => byId.get(id)), second = meshEdges[j].nodes.map(id => byId.get(id));
    const common = first.find(node => second.includes(node));
    if (common) {
      const a = first.find(node => node !== common), b = second.find(node => node !== common);
      if (onSegment(a, common, b) || onSegment(b, common, a)) throw new TypeError('Partial coincident edges or T-junctions are not a conforming mesh');
      continue;
    }
    const turns = [orient(...first, second[0]), orient(...first, second[1]), orient(...second, first[0]), orient(...second, first[1])].map(sign);
    if ((turns[0] * turns[1] < 0 && turns[2] * turns[3] < 0) || second.some(p => onSegment(p, ...first)) || first.some(p => onSegment(p, ...second))) throw new TypeError('Mesh edges cross or meet without a shared supplied node');
  }
  for (let i = 0; i < triangles.length; i++) for (let j = i + 1; j < triangles.length; j++) {
    if (triangles[i].some(p => insideTriangle(p, triangles[j])) || triangles[j].some(p => insideTriangle(p, triangles[i]))) throw new TypeError('Triangle interiors overlap');
  }
  requireConnectedGraph(triangles.map((_, id) => ({ id })), meshEdges.filter(edge => edge.triangles.length === 2).map(edge => ({ from: edge.triangles[0], to: edge.triangles[1] })), 'The supplied mesh through complete shared edges');
  const contours = levels.map((level, levelIndex) => {
    const target = valueGrid.values[nodes.length + levelIndex], points = new Map(), segments = new Map(), candidates = new Set(), plateaus = [];
    function vertex(node) {
      const key = JSON.stringify(['node', node.id, level]);
      if (!points.has(key)) points.set(key, { key, x: node.x, y: node.y, node: node.id });
      return points.get(key);
    }
    function crossing(a, b) {
      if (a.iv === target) return vertex(a);
      if (b.iv === target) return vertex(b);
      const key = JSON.stringify(['edge', ...[a.id, b.id].sort(), level]);
      if (!points.has(key)) {
        let numerator = target - a.iv, denominator = b.iv - a.iv;
        if (denominator < 0n) { numerator = -numerator; denominator = -denominator; }
        const coordinate = (axis, grid) => rationalNumber(a[axis] * denominator + (b[axis] - a[axis]) * numerator, denominator, grid.exponent);
        const x = coordinate('ix', xGrid), y = coordinate('iy', yGrid);
        if (![x, y].every(Number.isFinite) || ((x === a.x && y === a.y) || (x === b.x && y === b.y))) throw new RangeError('A strict edge crossing cannot retain a distinct finite coordinate');
        points.set(key, { key, x, y, edge: [a.id, b.id].sort() });
      }
      return points.get(key);
    }
    function segment(from, to, triangle, kind) {
      const key = JSON.stringify([from.key, to.key].sort());
      if (from.key === to.key || (from.x === to.x && from.y === to.y)) throw new RangeError('Distinct contour endpoints cannot collapse to one coordinate');
      if (!segments.has(key)) segments.set(key, { key, from, to, kind, triangles: [] });
      const result = segments.get(key);
      if (kind === 'plateau-boundary') result.kind = kind;
      if (!result.triangles.includes(triangle)) result.triangles.push(triangle);
    }
    triangles.forEach((triangle, index) => {
      const equal = triangle.filter(node => node.iv === target);
      if (equal.length === 3) { plateaus.push(index); return; }
      if (equal.length === 2) { segment(vertex(equal[0]), vertex(equal[1]), index, 'flat-edge'); return; }
      const intersections = new Map(equal.map(node => { const p = vertex(node); return [p.key, p]; }));
      triangle.forEach((a, i) => { const b = triangle[(i + 1) % 3]; if ((a.iv < target && b.iv > target) || (a.iv > target && b.iv < target)) { const p = crossing(a, b); intersections.set(p.key, p); } });
      if (intersections.size === 2) segment(...intersections.values(), index, 'line');
      else if (intersections.size === 1) candidates.add([...intersections.values()][0].key);
    });
    for (const edge of meshEdges) {
      const plateauMembers = edge.triangles.filter(index => plateaus.includes(index));
      if (plateauMembers.length && plateauMembers.length !== 2) for (const index of plateauMembers) segment(vertex(byId.get(edge.nodes[0])), vertex(byId.get(edge.nodes[1])), index, 'plateau-boundary');
    }
    const attached = new Set([...segments.values()].flatMap(segment => [segment.from.key, segment.to.key]));
    return { level, segments: [...segments.values()], points: [...candidates].filter(key => !attached.has(key)).map(key => points.get(key)), plateaus };
  });
  return { edges: meshEdges, contours };
}
