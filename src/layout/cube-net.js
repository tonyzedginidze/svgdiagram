import { nodeIds } from '../stable/graph-parameters.js';
import { requiredNumber } from '../stable/chart-parameters.js';
import { requireKnownFields, requireList, requiredExactText } from '../stable/parameter-validation.js';

const add = (a, b) => a.map((value, index) => value + b[index]);
const negate = vector => vector.map(value => -value);
const same = (a, b) => a.every((value, index) => value === b[index]);
const vertexKey = point => point.join(',');
const edgeKey = (first, last) => JSON.stringify([vertexKey(first), vertexKey(last)].sort());
const DIRECTIONS = Object.freeze([[1, 0], [-1, 0], [0, 1], [0, -1]]);
const SIDES = Object.freeze(['bottom', 'right', 'top', 'left']);

function foldedNeighbor(frame, dx, dy) {
  const { origin, right, up, normal } = frame;
  if (dx === 1) return { origin: add(origin, right), right: negate(normal), up, normal: right };
  if (dx === -1) return { origin: add(origin, negate(normal)), right: normal, up, normal: negate(right) };
  if (dy === 1) return { origin: add(origin, up), right, up: negate(normal), normal: up };
  return { origin: add(origin, negate(normal)), right, up: normal, normal: negate(up) };
}
const cornersOf = ({ origin, right, up }) => [origin, add(origin, right), add(add(origin, right), up), add(origin, up)];

export function cubeNetFaces(input) {
  requireKnownFields(input, 'net', { faces: true, baseId: true });
  const faces = requireList(input.faces, 'faces', { min: 6, max: 6 }).map((face, index) => {
    const field = `faces[${index}]`; requireKnownFields(face, field, { id: true, x: true, y: true });
    return { id: requiredExactText(face.id, `${field}.id`, { max: 12 }), x: requiredNumber(face.x, `${field}.x`, { min: 0, max: 4, integer: true }), y: requiredNumber(face.y, `${field}.y`, { min: 0, max: 4, integer: true }) };
  });
  nodeIds(faces);
  const cells = new Map(faces.map(face => [`${face.x},${face.y}`, face]));
  if (cells.size !== faces.length) throw new TypeError('Every supplied face needs a distinct planar cell');
  const baseId = requiredExactText(input.baseId, 'baseId', { max: 12 });
  const base = faces.find(face => face.id === baseId);
  if (!base) throw new TypeError('baseId must name an exact supplied face');
  const frames = new Map([[baseId, { origin: [0, 0, 1], right: [1, 0, 0], up: [0, 1, 0], normal: [0, 0, 1] }]]);
  const queue = [base], creases = new Map();
  for (let index = 0; index < queue.length; index++) {
    const face = queue[index], frame = frames.get(face.id);
    for (const [dx, dy] of DIRECTIONS) {
      const neighbor = cells.get(`${face.x + dx},${face.y + dy}`);
      if (!neighbor) continue;
      const proposed = foldedNeighbor(frame, dx, dy), existing = frames.get(neighbor.id);
      if (existing && !['origin', 'right', 'up', 'normal'].every(field => same(existing[field], proposed[field]))) throw new TypeError('Shared planar creases imply inconsistent folded face orientations');
      if (!existing) { frames.set(neighbor.id, proposed); queue.push(neighbor); }
      const pair = JSON.stringify([face.id, neighbor.id].sort());
      if (!creases.has(pair)) {
        const corners = cornersOf(frame), side = dx === 1 ? 1 : dx === -1 ? 3 : dy === 1 ? 2 : 0;
        const first = corners[side], last = corners[(side + 1) % 4];
        const netEdge = dx ? [[face.x + (dx === 1 ? 1 : 0), face.y], [face.x + (dx === 1 ? 1 : 0), face.y + 1]] : [[face.x, face.y + (dy === 1 ? 1 : 0)], [face.x + 1, face.y + (dy === 1 ? 1 : 0)]];
        creases.set(pair, { faceIds: [face.id, neighbor.id], first, last, key: edgeKey(first, last), netEdge });
      }
    }
  }
  if (frames.size !== 6) throw new TypeError('All six face cells must be connected through shared edges');
  if (creases.size !== 5) throw new TypeError('A cube net must retain exactly five uncut shared creases');
  const folded = faces.map(face => ({ ...face, ...frames.get(face.id), corners: cornersOf(frames.get(face.id)) }));
  if (new Set(folded.map(face => vertexKey(face.normal))).size !== 6) throw new TypeError('The supplied panels fold onto duplicate cube faces');
  if (folded.some(face => face.corners.some(point => point.some(value => value !== 0 && value !== 1)))) throw new TypeError('The supplied panels do not close one unit cube');
  const edges = new Map(), vertexFaces = new Map();
  for (const face of folded) for (let side = 0; side < 4; side++) {
    const first = face.corners[side], last = face.corners[(side + 1) % 4], key = edgeKey(first, last);
    if (!edges.has(key)) edges.set(key, { key, first, last, faces: [] });
    edges.get(key).faces.push({ id: face.id, side: SIDES[side] });
    const pointKey = vertexKey(first);
    if (!vertexFaces.has(pointKey)) vertexFaces.set(pointKey, new Set());
    vertexFaces.get(pointKey).add(face.id);
  }
  if (edges.size !== 12 || [...edges.values()].some(edge => edge.faces.length !== 2) || vertexFaces.size !== 8 || [...vertexFaces.values()].some(ids => ids.size !== 3)) throw new TypeError('The folded panels must retain a closed six-face cube shell');
  const creaseKeys = new Set([...creases.values()].map(crease => crease.key));
  const seen = new Set(), opposites = [];
  for (const face of folded) {
    if (seen.has(face.id)) continue;
    const opposite = folded.find(other => same(other.normal, negate(face.normal)));
    opposites.push([face.id, opposite.id]); seen.add(face.id); seen.add(opposite.id);
  }
  return { faces: folded, creases: [...creases.values()], opposites, edges: [...edges.values()].map(edge => ({ ...edge, crease: creaseKeys.has(edge.key) })) };
}
