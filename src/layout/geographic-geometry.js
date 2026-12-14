import polygonClipping from "polygon-clipping";

function insideRing(point, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if ((a[1] > point[1]) !== (b[1] > point[1]) && point[0] < (b[0] - a[0]) * (point[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

export function insidePolygon(point, polygon) {
  return insideRing(point, polygon[0]) && !polygon.slice(1).some(ring => insideRing(point, ring));
}

function ringArea(ring) {
  return Math.abs(ring.reduce((sum, point, index) => sum + point[0] * ring[(index + 1) % ring.length][1] - ring[(index + 1) % ring.length][0] * point[1], 0)) / 2;
}

// Loose projected rings sorted into polygons: each outer ring followed by the holes it contains. Rings with no area,
// which a projection leaves where a shape collapses at this scale, are dropped.
export function groupRings(rings) {
  const polygons = [];
  for (const ring of rings.filter((ring) => ring.length >= 3 && ringArea(ring) > 0).sort((a, b) => ringArea(b) - ringArea(a))) {
    const outer = polygons.find((polygon) => insidePolygon(ring[0], polygon));
    if (outer) outer.push(ring);
    else polygons.push([ring]);
  }
  return polygons;
}

export function geographicPath(polygons) {
  return polygons.map(polygon => polygon.map(ring => `M${ring.map(point => point.join(' ')).join('L')}Z`).join(' ')).join(' ');
}

// Clip complete projected multipolygons to a rectangular detail window, preserving inner rings.
export function clipGeographicPolygons(polygons, { x, y, width, height }) {
  if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) throw new RangeError("Geographic crop needs a finite positive rectangle");
  const rectangle = [[[x, y], [x + width, y], [x + width, y + height], [x, y + height], [x, y]]];
  return polygonClipping.intersection(polygons, [rectangle]);
}

// The page box that holds the given map features: the extent of every ring of every polygon, on whole pixels.
export function featureBounds(features) {
  const points = features.flatMap((feature) => feature.polygons.flatMap((polygon) => polygon[0]));
  if (!points.length) throw new TypeError("Feature bounds need at least one feature with a polygon");
  const left = Math.floor(Math.min(...points.map(([x]) => x))), top = Math.floor(Math.min(...points.map(([, y]) => y)));
  return { x: left, y: top, width: Math.ceil(Math.max(...points.map(([x]) => x))) - left, height: Math.ceil(Math.max(...points.map(([, y]) => y))) - top };
}
