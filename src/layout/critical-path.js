import { decimalIntegerGrid, decimalSum } from './amount-sum.js';
import { rationalNumber } from './rational-number.js';
import { nodeIds, requireConnectedGraph } from '../stable/graph-parameters.js';

export function criticalPath({ nodes, edges }) {
  if (!Array.isArray(nodes) || nodes.length < 2 || !Array.isArray(edges) || !edges.length) throw new TypeError('A critical-path network needs event nodes and activity edges');
  const ids = nodeIds(nodes), edgeIds = nodeIds(edges);
  if ([...ids, ...edgeIds].some(id => typeof id !== 'string' || !id || id !== id.trim())) throw new TypeError('Event and activity IDs must be exact nonempty unpadded strings');
  const incoming = new Map(nodes.map(node => [node.id, []])), outgoing = new Map(nodes.map(node => [node.id, []]));
  for (const edge of edges) {
    if (!ids.has(edge.from) || !ids.has(edge.to) || edge.from === edge.to) throw new TypeError('Activities must join distinct exact supplied event IDs');
    if (!Number.isFinite(edge.duration) || !(edge.duration > 0)) throw new TypeError('Every activity duration must be finite and positive; dummy edges are unsupported');
    incoming.get(edge.to).push(edge); outgoing.get(edge.from).push(edge);
  }
  requireConnectedGraph(nodes, edges, 'activity-on-arrow network');
  const starts = nodes.filter(node => !incoming.get(node.id).length), finishes = nodes.filter(node => !outgoing.get(node.id).length);
  if (starts.length !== 1 || finishes.length !== 1) throw new TypeError('The network needs exactly one source and one sink');
  const pendingCounts = new Map(nodes.map(node => [node.id, incoming.get(node.id).length])), ready = [starts[0].id], order = [];
  for (let at = 0; at < ready.length; at++) {
    const id = ready[at]; order.push(id);
    for (const edge of outgoing.get(id)) { const count = pendingCounts.get(edge.to) - 1; pendingCounts.set(edge.to, count); if (!count) ready.push(edge.to); }
  }
  if (order.length !== nodes.length) throw new TypeError('The complete activity-on-arrow network must be acyclic');
  const grid = decimalIntegerGrid(edges.map(edge => edge.duration)), durations = new Map(edges.map((edge, i) => [edge.id, grid.values[i]]));
  const earliest = new Map(nodes.map(node => [node.id, 0n]));
  for (const id of order) for (const edge of outgoing.get(id)) { const finish = earliest.get(id) + durations.get(edge.id); if (finish > earliest.get(edge.to)) earliest.set(edge.to, finish); }
  const completion = earliest.get(finishes[0].id), latest = new Map(nodes.map(node => [node.id, completion]));
  for (const id of [...order].reverse()) for (const edge of outgoing.get(id)) { const start = latest.get(edge.to) - durations.get(edge.id); if (start < latest.get(id)) latest.set(id, start); }
  const number = (coefficient, field) => {
    const value = rationalNumber(coefficient, 1n, grid.exponent);
    if (!Number.isFinite(value) || (coefficient > 0n && !(value > 0))) throw new RangeError(`${field} is not a finite represented positive quantity`);
    const represented = decimalSum([value]), exponent = Math.min(grid.exponent, represented.exponent);
    if (coefficient * 10n ** BigInt(grid.exponent - exponent) !== represented.coefficient * 10n ** BigInt(represented.exponent - exponent)) throw new RangeError(`${field} cannot preserve the exact supplied decimal timing as a number`);
    return value;
  };
  return {
    nodes: nodes.map(node => ({ id: node.id, earliest: number(earliest.get(node.id), `event ${node.id} earliest time`), latest: number(latest.get(node.id), `event ${node.id} latest time`) })),
    edges: edges.map(edge => {
      const earliestStart = earliest.get(edge.from), earliestFinish = earliestStart + durations.get(edge.id), joinWait = earliest.get(edge.to) - earliestFinish, totalFloat = latest.get(edge.to) - earliestFinish;
      if (joinWait < 0n || totalFloat < joinWait) throw new RangeError('Derived floats contradict the supplied dependency network');
      return { id: edge.id, from: edge.from, to: edge.to, duration: edge.duration, earliestStart: number(earliestStart, `activity ${edge.id} earliest start`), earliestFinish: number(earliestFinish, `activity ${edge.id} earliest finish`), joinWait: number(joinWait, `activity ${edge.id} join wait`), freeFloat: number(joinWait, `activity ${edge.id} free float`), totalFloat: number(totalFloat, `activity ${edge.id} total float`), critical: totalFloat === 0n };
    }),
    duration: number(completion, 'earliest completion'), start: starts[0].id, end: finishes[0].id,
  };
}
