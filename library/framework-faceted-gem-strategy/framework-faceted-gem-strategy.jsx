import React from "react";
import {
  Callout, SolidShadow, StyleShape, TITLE_BLOCK_STYLE, TYPE_SCALE, TextFitError, TitleBlock, contactShadow, evenCeil, measureCallout, mixHex, roundCoordinate,
  seriesColors, spreadLabels, styleGeometry, styleText, useTheme, visibleParts, wordFitWidth, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// A round brilliant cut in Tolkowsky's proportions, in girdle radii: the table's corner radius, how far the star points
// reach from the table's edge toward the girdle, the crown and pavilion angles in degrees, the girdle's thickness, and how
// far the lower girdle facets run from the girdle toward the culet. Eight main facets turn about the vertical axis.
const CUT = Object.freeze({ table: 0.6, star: 0.5, crownAngle: 34.5, pavilionAngle: 40.75, girdle: 0.035, lowerGirdle: 0.76, mains: 8 });
// The gem seen from the front and this many degrees above: enough to open the table into a face that holds the core while
// the far crown facets stay out of sight.
const ELEVATION = 18;
// The girdle radius the search starts from and may not pass, in steps of this many pixels, until the core's text fits
// inside the table.
const GEM = Object.freeze({ minRadius: 150, maxRadius: 460, step: 2 });
// The core's text on the table: wrap widths tried from widest to narrowest, and the clear room kept around it inside the
// table's projected outline.
const CORE = Object.freeze({ maxWidth: 260, minWidth: 120, widthStep: 20, pad: 10 });
// Element labels: their wrap width, the gap between stacked labels, and how far each column stands outside the gem.
const NOTE = Object.freeze({ maxWidth: 200, rowGap: 16, clearance: 24 });
// The one light, from above, in front and to the left; a facet facing it more squarely than `pivot` moves toward the
// theme's light role by up to `lit`, one facing away toward its shade role by up to `shaded`.
const LIGHT = Object.freeze(normalize([-0.5, -0.45, 0.75]));
const SHADE = Object.freeze({ pivot: 0.45, lit: 0.42, shaded: 0.42 });
// Facet edges: the hairline where two visible facets meet, the brighter girdle line, and the darker silhouette.
const EDGE = Object.freeze({ facet: { width: 1, opacity: 0.55 }, girdle: { width: 1.5, opacity: 0.95 }, silhouette: { width: 1.25, shade: 0.3 } });
// The floor under the culet: a wide soft shadow and a small dense contact, both centered where the culet touches it, in
// girdle radii.
const SHADOW = Object.freeze({ cast: 0.3, contact: 0.1, samples: 48 });
const FACING_TOLERANCE = 1e-6;

function normalize(vector) {
  const length = Math.hypot(...vector);
  return vector.map((part) => part / length);
}
const subtract = (a, b) => a.map((part, index) => part - b[index]);
const dot = (a, b) => a.reduce((sum, part, index) => sum + part * b[index], 0);
const radians = (degrees) => (degrees * Math.PI) / 180;

// A point at azimuth degrees (0 faces the viewer, 90 points right), radius and height.
const at = (azimuth, radius, z) => [radius * Math.sin(radians(azimuth)), -radius * Math.cos(radians(azimuth)), z];

// Newell's normal of a planar facet, turned to point away from the gem's interior point.
function facetNormal(points, inside) {
  const normal = [0, 0, 0];
  points.forEach((point, index) => {
    const next = points[(index + 1) % points.length];
    normal[0] += (point[1] - next[1]) * (point[2] + next[2]);
    normal[1] += (point[2] - next[2]) * (point[0] + next[0]);
    normal[2] += (point[0] - next[0]) * (point[1] + next[1]);
  });
  const unit = normalize(normal), center = points.reduce((sum, point) => sum.map((part, axis) => part + point[axis] / points.length), [0, 0, 0]);
  return dot(unit, subtract(center, inside)) < 0 ? unit.map((part) => -part) : unit;
}

// The brilliant at a girdle radius of 1: every vertex by name and every facet with the vertices it joins, its kind, and
// the main it belongs to (a crown or pavilion unit is one main facet and the two girdle facets that touch its girdle
// point). The table and stars form the core; the girdle band is neutral.
function brilliant() {
  const count = CUT.mains, half = 180 / count;
  const crownSlope = Math.tan(radians(CUT.crownAngle)), pavilionSlope = Math.tan(radians(CUT.pavilionAngle));
  const tableEdge = CUT.table * Math.cos(radians(half));
  const star = tableEdge + CUT.star * (1 - tableEdge);
  const lower = 1 - CUT.lowerGirdle;
  const crownHeight = (1 - CUT.table) * crownSlope;
  const culet = -CUT.girdle - pavilionSlope;
  const main = (index) => half + (index * 360) / count;
  const vertices = {};
  for (let index = 0; index < count; index += 1) {
    const middle = main(index) + half;
    vertices[`T${index}`] = at(main(index), CUT.table, crownHeight);
    vertices[`S${index}`] = at(middle, star, (1 - star * Math.cos(radians(half))) * crownSlope);
    vertices[`G${index}`] = at(main(index), 1, 0);
    vertices[`M${index}`] = at(middle, 1, 0);
    vertices[`g${index}`] = at(main(index), 1, -CUT.girdle);
    vertices[`m${index}`] = at(middle, 1, -CUT.girdle);
    vertices[`L${index}`] = at(middle, lower, -CUT.girdle - (1 - lower * Math.cos(radians(half))) * pavilionSlope);
  }
  vertices.C = [0, 0, culet];
  const next = (index) => (index + 1) % count, previous = (index) => (index + count - 1) % count;
  const facets = [{ ids: Array.from({ length: count }, (_, index) => `T${index}`), kind: "table", owner: "core" }];
  for (let index = 0; index < count; index += 1) {
    const j = next(index), p = previous(index);
    facets.push(
      { ids: [`T${index}`, `T${j}`, `S${index}`], kind: "star", owner: "core" },
      { ids: [`T${index}`, `S${p}`, `G${index}`, `S${index}`], kind: "kite", part: "crown", unit: index },
      { ids: [`S${index}`, `G${index}`, `M${index}`], kind: "upper", part: "crown", unit: index },
      { ids: [`S${index}`, `M${index}`, `G${j}`], kind: "upper", part: "crown", unit: j },
      { ids: [`G${index}`, `M${index}`, `m${index}`, `g${index}`], kind: "girdle", owner: "girdle" },
      { ids: [`M${index}`, `G${j}`, `g${j}`, `m${index}`], kind: "girdle", owner: "girdle" },
      { ids: [`g${index}`, `m${index}`, `L${index}`], kind: "lower", part: "pavilion", unit: index },
      { ids: [`m${index}`, `g${j}`, `L${index}`], kind: "lower", part: "pavilion", unit: j },
      { ids: [`g${index}`, `L${index}`, "C", `L${p}`], kind: "main", part: "pavilion", unit: index },
    );
  }
  const inside = [0, 0, -CUT.girdle / 2];
  return {
    vertices,
    crownHeight,
    culet,
    mains: Array.from({ length: count }, (_, index) => main(index)),
    facets: facets.map((facet) => ({ ...facet, normal: facetNormal(facet.ids.map((id) => vertices[id]), inside) })),
  };
}

const GEM_MODEL = brilliant();
const VIEW = Object.freeze([0, -Math.cos(radians(ELEVATION)), Math.sin(radians(ELEVATION))]);

// Orthographic projection from the front at ELEVATION, one girdle radius `radius` page pixels, the gem's axis at x.
function gemProjection({ x, y, radius }) {
  const [cosine, sine] = [Math.cos(radians(ELEVATION)), Math.sin(radians(ELEVATION))];
  return ([u, v, z]) => [roundCoordinate(x + u * radius), roundCoordinate(y - (z * cosine + v * sine) * radius)];
}

// Which facet groups each side holds, top to bottom: two sides of the crown and pavilion, or, with a third element on a
// side, its front crown unit split from the rest of its crown.
function sideGroups(units, front, count) {
  const crown = { part: "crown", units }, pavilion = { part: "pavilion", units };
  if (count === 2) return [crown, pavilion];
  return [{ part: "crown", units: units.filter((unit) => unit !== front) }, { part: "crown", units: [front] }, pavilion];
}

// The facet group each element owns: elements alternate left and right, top to bottom, the left taking the extra one.
function elementGroups(count) {
  const mains = GEM_MODEL.mains.map((azimuth, unit) => ({ azimuth, unit }));
  const left = mains.filter((main) => main.azimuth > 180), right = mains.filter((main) => main.azimuth < 180);
  const nearest = (side) => side.reduce((best, main) => (Math.cos(radians(main.azimuth)) > Math.cos(radians(best.azimuth)) ? main : best)).unit;
  const groups = {
    left: sideGroups(left.map((main) => main.unit), nearest(left), Math.ceil(count / 2)),
    right: sideGroups(right.map((main) => main.unit), nearest(right), Math.floor(count / 2)),
  };
  return Array.from({ length: count }, (_, index) => {
    const side = index % 2 === 0 ? "left" : "right";
    return { side, ...groups[side][Math.floor(index / 2)] };
  });
}

const visibleFacets = GEM_MODEL.facets.filter((facet) => dot(facet.normal, VIEW) > FACING_TOLERANCE);

function polygonArea(points) {
  return Math.abs(points.reduce((sum, [x, y], index) => {
    const [nextX, nextY] = points[(index + 1) % points.length];
    return sum + x * nextY - nextX * y;
  }, 0)) / 2;
}

function corners({ left, top, right, bottom }) {
  return [[left, top], [right, top], [right, bottom], [left, bottom]];
}

// The smallest girdle radius whose table holds the core's text, and the wrap that needs it.
function fitCore(core, style, measureText) {
  let best = null;
  for (let maxWidth = CORE.maxWidth; maxWidth >= CORE.minWidth; maxWidth -= CORE.widthStep) {
    const block = wrapTitleBlock(core, { maxWidth, wordCap: Infinity, measureText, style });
    const box = { left: -block.width / 2 - CORE.pad, right: block.width / 2 + CORE.pad, top: -block.height / 2 - CORE.pad, bottom: block.height / 2 + CORE.pad };
    for (let radius = GEM.minRadius; radius <= (best ? best.radius - GEM.step : GEM.maxRadius); radius += GEM.step) {
      const project = gemProjection({ x: 0, y: 0, radius });
      const [, centerY] = project([0, 0, GEM_MODEL.crownHeight]);
      const table = visibleFacets.find((facet) => facet.kind === "table").ids.map((id) => {
        const [x, y] = project(GEM_MODEL.vertices[id]);
        return [x, y - centerY];
      });
      if (!visibleParts(corners(box), [table]).length) {
        best = { radius, block };
        break;
      }
    }
    if (block.width < maxWidth - CORE.widthStep) maxWidth = block.width + CORE.widthStep;
  }
  if (!best) throw new TextFitError("The core's title and description must fit on the gem's table; shorten the hub title or description");
  return best;
}

export function layoutFacetedGem({ hub, pillars }, measureText, options) {
  const geometry = styleGeometry(options), titleStyle = styleText(options).title;
  const coreStyle = { ...TITLE_BLOCK_STYLE, title: titleStyle, description: TYPE_SCALE.body, gap: 4 };
  const noteStyle = { ...TITLE_BLOCK_STYLE, title: titleStyle, description: TYPE_SCALE.body, gap: 4 };
  const { radius, block } = fitCore(hub, coreStyle, measureText);
  const groups = elementGroups(pillars.length);
  const ownerOf = (facet) => {
    if (facet.owner) return facet.owner;
    const index = groups.findIndex((group) => group.part === facet.part && group.units.includes(facet.unit));
    if (index < 0) throw new Error(`Facet of unit ${facet.unit} has no owner`);
    return index;
  };
  const notes = pillars.map((pillar) => {
    const maxWidth = NOTE.maxWidth * geometry.textScale;
    const wordCap = Math.max(
      wordFitWidth(pillar.title, noteStyle.title, { maxWidth, wordCap: Infinity, measureText }),
      wordFitWidth(pillar.description, noteStyle.description, { maxWidth, wordCap: Infinity, measureText }),
    );
    return measureCallout({ title: pillar.title, description: pillar.description }, { maxWidth, wordCap, measureText, style: noteStyle });
  });

  const place = (project) => {
    const vertex = (id) => project(GEM_MODEL.vertices[id]);
    const facets = visibleFacets.map((facet) => ({ ...facet, owner: ownerOf(facet), points: facet.ids.map(vertex) }));
    const xs = facets.flatMap((facet) => facet.points.map(([x]) => x));
    const [gemLeft, gemRight] = [Math.min(...xs), Math.max(...xs)];
    const anchors = groups.map((group, index) => {
      const owned = facets.filter((facet) => facet.owner === index);
      if (!owned.length) throw new Error(`Element ${index} owns no visible facet`);
      const largest = owned.reduce((best, facet) => (polygonArea(facet.points) > polygonArea(best.points) ? facet : best));
      return [0, 1].map((axis) => roundCoordinate(largest.points.reduce((sum, point) => sum + point[axis], 0) / largest.points.length));
    });
    const labels = [];
    for (const side of ["left", "right"]) {
      const members = groups.map((group, index) => ({ group, index })).filter(({ group }) => group.side === side);
      const tops = spreadLabels(members.map(({ index }) => ({ center: anchors[index][1] - notes[index].lineY + notes[index].height / 2, height: notes[index].height })), { top: -Infinity, gap: NOTE.rowGap });
      members.forEach(({ index }, order) => labels.push({
        index, side, callout: notes[index], y: tops[order], anchorX: anchors[index][0], anchorY: anchors[index][1],
        x: roundCoordinate(side === "left" ? gemLeft - NOTE.clearance : gemRight + NOTE.clearance),
      }));
    }
    const [coreX, coreY] = project([0, 0, GEM_MODEL.crownHeight]);
    const floor = Array.from({ length: SHADOW.samples }, (_, index) => (index * 360) / SHADOW.samples);
    const disc = (share) => contactShadow(project, floor.map((azimuth) => at(azimuth, share, 0).slice(0, 2)), GEM_MODEL.culet, 0);
    return {
      facets,
      edges: facetEdges(facets),
      core: { block, x: coreX, y: roundCoordinate(coreY - block.height / 2) },
      shadows: [{ kind: "cast", points: disc(SHADOW.cast) }, { kind: "contact", points: disc(SHADOW.contact) }],
      labels,
    };
  };

  const ink = (layout) => [
    ...layout.shadows.flatMap((shadow) => shadow.points),
    ...layout.facets.flatMap((facet) => facet.points),
    ...layout.labels.flatMap((label) => (label.side === "right"
      ? [[label.x, label.y], [label.x + label.callout.width, label.y + label.callout.height]]
      : [[label.x - label.callout.width, label.y], [label.x, label.y + label.callout.height]])),
  ];
  const points = ink(place(gemProjection({ x: 0, y: 0, radius })));
  const [minX, minY] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis])));
  const [maxX, maxY] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
  const pad = geometry.padding;
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    geometry,
    ...place(gemProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), radius })),
  };
}

// Every edge between visible facets once, with the facets on either side: an edge with one visible facet is the
// silhouette, and the ring where the crown meets the girdle band is the girdle line.
function facetEdges(facets) {
  const edges = new Map();
  facets.forEach((facet, index) => facet.ids.forEach((id, corner) => {
    const other = facet.ids[(corner + 1) % facet.ids.length];
    const key = [id, other].sort().join("|");
    const edge = edges.get(key) ?? { ids: [id, other], points: [facet.points[corner], facet.points[(corner + 1) % facet.ids.length]], facets: [] };
    edge.facets.push(index);
    edges.set(key, edge);
  }));
  return [...edges.values()].map((edge) => {
    const kinds = edge.facets.map((index) => facets[index].kind);
    const kind = edge.facets.length === 1 ? "silhouette" : kinds.includes("girdle") && kinds.includes("upper") ? "girdle" : "facet";
    return { kind, points: edge.points, facet: edge.facets[0] };
  });
}

// A facet's color under the one light: toward the theme's light role as it faces the light, toward its shade as it turns
// away, the light and shade roles swapping on Dark as prismFaceFills' do.
function facetColor(base, normal, theme) {
  const [light, shade] = theme.mode === "dark" ? [theme.colors.strong, theme.colors.surface] : [theme.colors.surface, theme.colors.strong];
  const intensity = dot(normal, LIGHT);
  return intensity >= SHADE.pivot
    ? mixHex(base, light, (SHADE.lit * (intensity - SHADE.pivot)) / (1 - SHADE.pivot))
    : mixHex(base, shade, (SHADE.shaded * (SHADE.pivot - intensity)) / (1 + SHADE.pivot));
}

// The core's text on the table, in the table's own contrast context.
function CoreLabel({ block, x, y }) {
  const { colors } = useTheme();
  return <TitleBlock titleBlock={block} x={x} y={y} anchor="middle" textColor={colors.strong} mutedColor={colors.body} />;
}

const segmentPath = (edges) => edges.map(({ points: [[x1, y1], [x2, y2]] }) => `M${x1} ${y1}L${x2} ${y2}`).join("");

export function FacetedGemBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const bases = seriesColors(layout.labels.length, { palette: options.palette || colors.palette, theme });
  const baseOf = (owner) => (owner === "core" ? colors.muted : owner === "girdle" ? colors.edge : bases[owner]);
  const fills = layout.facets.map((facet) => facetColor(baseOf(facet.owner), facet.normal, theme));
  const paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const light = theme.mode === "dark" ? colors.strong : colors.surface, shade = theme.mode === "dark" ? colors.surface : colors.strong;
  const byKind = (kind) => layout.edges.filter((edge) => edge.kind === kind);
  return <g>
    {layout.shadows.map((shadow) => <SolidShadow key={shadow.kind} kind={shadow.kind} points={shadow.points} />)}
    {layout.facets.map((facet, index) => (
      <StyleShape key={index} points={facet.points} color={fills[index]} treatment={paint} radius={0}>
        {facet.kind === "table" && <CoreLabel {...layout.core} />}
      </StyleShape>
    ))}
    <path d={segmentPath(byKind("facet"))} fill="none" stroke={light} strokeOpacity={EDGE.facet.opacity} strokeWidth={EDGE.facet.width} strokeLinecap="round" />
    <path d={segmentPath(byKind("girdle"))} fill="none" stroke={light} strokeOpacity={EDGE.girdle.opacity} strokeWidth={EDGE.girdle.width} strokeLinecap="round" />
    {byKind("silhouette").map((edge, index) => (
      <path key={index} d={segmentPath([edge])} fill="none" stroke={mixHex(fills[edge.facet], shade, EDGE.silhouette.shade)} strokeWidth={EDGE.silhouette.width} strokeLinecap="round" />
    ))}
    {layout.labels.map((label) => (
      <Callout key={label.index} callout={label.callout} x={label.x} y={label.y} side={label.side} anchorX={label.anchorX} anchorY={label.anchorY} marker color={bases[label.index]} />
    ))}
  </g>;
}
