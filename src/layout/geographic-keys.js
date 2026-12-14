import { LINE_WIDTHS } from '../primitives/lines.js';
import { markerExtent } from '../primitives/marker.jsx';
import { placePointLabels } from './point-labels.js';
import { segmentBoxRange } from './segment-box.js';
import { TextFitError } from '../text/text-fit-error.js';

const KEY = Object.freeze({ size: 'lg', kind: 'solid', gap: 10, leader: 32, anchorReach: LINE_WIDTHS.hairline });

function crosses(a, b) {
  const cross = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  const [p, q] = a, [r, s] = b;
  const u = cross(p, q, r), v = cross(p, q, s), w = cross(r, s, p), x = cross(r, s, q);
  const on = (a, b, c, area) => Math.abs(area) < 1e-8 && c[0] >= Math.min(a[0], b[0]) && c[0] <= Math.max(a[0], b[0]) && c[1] >= Math.min(a[1], b[1]) && c[1] <= Math.max(a[1], b[1]);
  return (u * v < 0 && w * x < 0) || on(p, q, r, u) || on(p, q, s, v) || on(r, s, p, w) || on(r, s, q, x);
}

function distanceToSegment(point, first, last) {
  const dx = last[0] - first[0], dy = last[1] - first[1], lengthSquared = dx * dx + dy * dy;
  const position = Math.max(0, Math.min(1, ((point[0] - first[0]) * dx + (point[1] - first[1]) * dy) / lengthSquared));
  return Math.hypot(point[0] - first[0] - position * dx, point[1] - first[1] - position * dy);
}

function routeKeys(placed, extent) {
  return placed.map(point => {
    const center = [point.label.x + extent, point.label.y + extent], dx = center[0] - point.x, dy = center[1] - point.y, distance = Math.hypot(dx, dy);
    const first = [point.x, point.y], last = [center[0] - dx * extent / distance, center[1] - dy * extent / distance];
    return { id: point.key, center, label: point.label, first, last };
  });
}

function routesClear(keys) {
  for (let i = 0; i < keys.length; i++) for (let j = 0; j < i; j++) {
    const a = keys[i], b = keys[j];
    if (segmentBoxRange(a.first, a.last, b.label) || segmentBoxRange(b.first, b.last, a.label) || crosses([a.first, a.last], [b.first, b.last]) || distanceToSegment(a.first, b.first, b.last) < KEY.anchorReach || distanceToSegment(b.first, a.first, a.last) < KEY.anchorReach) return false;
  }
  return true;
}

export function layoutGeographicKeys(nodes, features, regions) {
  const extent = markerExtent(KEY.size, KEY.kind), result = [];
  for (const [panel, bounds] of Object.entries(regions)) {
    const points = nodes.filter(node => (features.find(feature => feature.id === node.id).panel ?? 'main') === panel).map(node => {
      const feature = features.find(item => item.id === node.id);
      return { key: node.id, x: feature.anchor[0], y: feature.anchor[1], reach: KEY.anchorReach, text: { width: 2 * extent, height: 2 * extent } };
    });
    let placed;
    try {
      placed = placePointLabels(points, { bounds, gap: KEY.gap, round: true, leader: KEY.leader, acceptLayout: candidate => routesClear(routeKeys(candidate, extent)) });
    } catch (error) {
      if (!(error instanceof TextFitError)) throw error;
      throw new TextFitError(`Geographic keys for ${points.map(point => point.key).join(', ')}: ${error.message}`);
    }
    result.push(...routeKeys(placed, extent));
  }
  if (result.length !== nodes.length) throw new TypeError('Every selected geographic feature must belong to a configured map panel');
  if (!routesClear(result)) throw new TypeError(`Geographic key leaders for ${nodes.map(node => node.id).join(', ')} cannot be separated at this map scale`);
  return result;
}
