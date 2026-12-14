import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { geoAlbersUsa, geoArea, geoAzimuthalEqualArea, geoCentroid, geoDistance, geoEqualEarth, geoGraticule10, geoMercator, geoOrthographic, geoPath } from "d3-geo";
import { feature, mesh } from "topojson-client";
import { roundCoordinate } from "./coordinates.js";
import { COUNTRY_CODES, STATE_CODES } from "./geographic-codes.js";
import { geographicPath, groupRings } from "./geographic-geometry.js";
import { interiorLabelPoint, polygonClearance } from "./label-point.js";

export const GEOGRAPHY_PROVENANCE = Object.freeze({
  world: "Natural Earth 1:110m Admin 0 countries, through world-atlas 2.0.2 (public domain)",
  unitedStates: "US Census Bureau 2017 cartographic boundaries 1:10m, through us-atlas 3.0.1 (public domain)",
});

// Projections that turn the whole globe about its center take a [longitude, latitude] center; the flat world
// projections turn only about the axis, so their center moves the middle meridian and north stays up.
const WORLD_PROJECTIONS = Object.freeze({
  equalEarth: { create: geoEqualEarth, tilts: false },
  mercator: { create: geoMercator, tilts: false },
  azimuthalEqualArea: { create: geoAzimuthalEqualArea, tilts: true },
  orthographic: { create: geoOrthographic, tilts: true },
});

export const GEOGRAPHIC_PROJECTIONS = Object.freeze(Object.keys(WORLD_PROJECTIONS));

const RENAMED = Object.freeze({ Macedonia: "North Macedonia" });

function atlasFeatures(atlas, object, codeOf) {
  return feature(atlas, atlas.objects[object]).features.flatMap((shape) => {
    const id = codeOf(shape);
    return id ? [{ id, name: RENAMED[shape.properties.name] ?? shape.properties.name, shape }] : [];
  });
}

function countryCode(shape) {
  const code = COUNTRY_CODES[shape.properties.name];
  if (!code) throw new Error(`The world atlas country ${shape.properties.name} has no code in geographic-codes.js`);
  return code;
}

const REGION_SPECS = Object.freeze({
  world: {
    pkg: "world-atlas/countries-110m.json",
    object: "countries",
    codeOf: countryCode,
    borderFilter: (a, b) => a !== b,
  },
  unitedStates: {
    pkg: "us-atlas/states-10m.json",
    object: "states",
    codeOf: (shape) => STATE_CODES[shape.id],
    borderFilter: (a, b) => a !== b && STATE_CODES[a.id] && STATE_CODES[b.id],
  },
});
const loadedRegions = new Map();
const loadedFeatures = new Map();

function loadRegion(region) {
  if (!Object.hasOwn(REGION_SPECS, region)) return null;
  if (!loadedRegions.has(region)) {
    const spec = REGION_SPECS[region];
    const atlas = JSON.parse(readFileSync(fileURLToPath(import.meta.resolve(spec.pkg)), "utf8"));
    loadedRegions.set(region, {
      features: atlasFeatures(atlas, spec.object, spec.codeOf),
      borders: mesh(atlas, atlas.objects[spec.object], spec.borderFilter),
    });
  }
  return loadedRegions.get(region);
}

function regionFeatures(region) {
  if (!loadedFeatures.has(region)) {
    loadedFeatures.set(region, Object.freeze(loadRegion(region).features.map(({ id, name }) => Object.freeze({ id, name }))));
  }
  return loadedFeatures.get(region);
}

// The id and name of every feature a region draws: countries by three-letter code, states by postal code.
// Loaded lazily per region so non-map renders never parse TopoJSON atlases.
export const GEOGRAPHIC_FEATURES = Object.freeze({
  get world() { return regionFeatures("world"); },
  get unitedStates() { return regionFeatures("unitedStates"); },
});

function requireCoordinates(value, name) {
  if (!Array.isArray(value) || value.length !== 2 || !value.every(Number.isFinite) || Math.abs(value[0]) > 180 || Math.abs(value[1]) > 90) throw new RangeError(`${name} must be [longitude, latitude] in degrees`);
  return value;
}

function projectedPolygons(projection, shape) {
  const rings = [];
  const context = {
    moveTo: (x, y) => rings.push([[roundCoordinate(x), roundCoordinate(y)]]),
    lineTo: (x, y) => rings.at(-1).push([roundCoordinate(x), roundCoordinate(y)]),
    closePath: () => {},
  };
  geoPath(projection, context)(shape);
  return groupRings(rings).filter((polygon) => polygonClearance(polygon) > 0);
}

const NEARBY_COAST_ANGLE = 3 * Math.PI / 180;

function focusedLand({ geometry }, focusParts) {
  if (geometry.type !== "MultiPolygon") return geometry;
  const parts = geometry.coordinates.map((coordinates) => ({ type: "Polygon", coordinates }));
  const mainland = parts.reduce((largest, part) => (geoArea(part) > geoArea(largest) ? part : largest));
  if (focusParts === "mainland") return mainland;

  const connected = [mainland];
  const remaining = new Set(parts.filter((part) => part !== mainland));
  for (const land of connected) {
    const coast = land.coordinates[0];
    for (const island of remaining) {
      if (coast.some((point) => island.coordinates[0].some((neighbor) => geoDistance(point, neighbor) <= NEARBY_COAST_ANGLE))) {
        connected.push(island);
        remaining.delete(island);
      }
    }
  }
  return connected.length === 1 ? mainland : { type: "MultiPolygon", coordinates: connected.map(({ coordinates }) => coordinates) };
}

function worldProjection({ projection, center, focusShapes }) {
  const kind = WORLD_PROJECTIONS[projection];
  if (!kind) throw new RangeError(`No world projection named ${projection}; use one of ${GEOGRAPHIC_PROJECTIONS.join(", ")}`);
  const [longitude, latitude] = center ? requireCoordinates(center, "A map center") : focusShapes ? geoCentroid({ type: "GeometryCollection", geometries: focusShapes }) : [0, 0];
  return kind.create().rotate([-longitude, kind.tilts ? -latitude : 0]);
}

// A projected map sized to a width: the world's countries or the United States' states as filled outlines, with the
// functions that put the design's own places and routes on the same projection.
//
// - region "world" takes a projection (equalEarth by default; orthographic is a globe), a center to turn it to, and
//   focus, the ids whose mainlands fill the frame. With focusParts "nearby", the fit and the focused outlines use the
//   connected coastal group of each mainland. "unitedStates" is always Albers USA, with Alaska and Hawaii inset.
// - height is measured from the fitted map unless given, when the map is centered inside width by height.
// - features holds each visible feature: id, name, path, polygons (outer ring then holes, for clipping or extrusion),
//   and anchor with its clearance, the roomiest point for a label or mark.
// - borders is the shared edges drawn once, outline the globe's edge, graticule the 10 degree grid.
// - point([longitude, latitude]) and route(from, to), a great-circle arc, return null when hidden or outside the map.
export function geographicMap({ region = "world", projection = "equalEarth", center, focus, focusParts = "mainland", width, height, padding = 0 }) {
  const source = loadRegion(region);
  if (!source) throw new RangeError(`No map region named ${region}; use one of ${Object.keys(REGION_SPECS).join(", ")}`);
  if (![width, height ?? 1].every((value) => Number.isFinite(value) && value > 0) || !Number.isFinite(padding) || padding < 0 || padding * 2 >= Math.min(width, height ?? width)) throw new RangeError("A map needs a positive width, a positive height when given, and padding that leaves room inside them");
  const world = region === "world";
  if (!world && (projection !== "equalEarth" || center || focus)) throw new TypeError("The United States map has one projection and frame; it takes no projection, center or focus");
  if (focus != null && (!Array.isArray(focus) || !focus.length || new Set(focus).size !== focus.length)) throw new TypeError("A map focus is a list of distinct feature ids");
  if (focusParts !== "mainland" && (focusParts !== "nearby" || !focus)) throw new TypeError('A focused world map supports "mainland" or "nearby" focus parts');
  const focused = focus && new Map(focus.map((id) => {
    const found = source.features.find((entry) => entry.id === id);
    if (!found) throw new RangeError(`No ${region} feature has the id ${id}`);
    return [id, focusedLand(found.shape, focusParts)];
  }));
  const focusShapes = focused && [...focused.values()];
  const projected = world ? worldProjection({ projection, center, focusShapes }) : geoAlbersUsa();
  const frame = focusShapes ? { type: "GeometryCollection", geometries: focusShapes } : world ? { type: "Sphere" } : { type: "FeatureCollection", features: source.features.map((entry) => entry.shape) };
  if (height === undefined) {
    projected.fitWidth(width - padding * 2, frame);
    const [, [, bottom]] = geoPath(projected).bounds(frame), [x, y] = projected.translate();
    projected.translate([x + padding, y + padding]);
    height = Math.ceil(bottom) + padding * 2;
  } else projected.fitExtent([[padding, padding], [width - padding, height - padding]], frame);
  if (world) projected.clipExtent([[0, 0], [width, height]]);
  const path = geoPath(projected).digits(2);
  const features = source.features.flatMap(({ id, name, shape }) => {
    const visibleShape = focusParts === "nearby" ? focused.get(id) ?? shape : shape;
    const polygons = projectedPolygons(projected, visibleShape);
    if (!polygons.length) return [];
    const { x, y, clearance } = interiorLabelPoint(polygons);
    return [{ id, name, polygons, path: geographicPath(polygons), anchor: [x, y], clearance }];
  });
  const place = (coordinates) => {
    if (!path({ type: "Point", coordinates })) return null;
    const [x, y] = projected(coordinates);
    return [roundCoordinate(x), roundCoordinate(y)];
  };
  return {
    width,
    height,
    features,
    borders: path(source.borders),
    outline: world ? path({ type: "Sphere" }) : null,
    graticule: world ? path(geoGraticule10()) : null,
    point: (coordinates) => place(requireCoordinates(coordinates, "A map point")),
    route: (from, to) => path({ type: "LineString", coordinates: [requireCoordinates(from, "A route start"), requireCoordinates(to, "A route end")] }),
  };
}
