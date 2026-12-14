import React from "react";
import {
  Badge, BADGE_SIZES, Connector, LINE_WIDTHS, Marker, Surface, TYPE_SCALE, TextLines, evenCeil, markerExtent, measureBadgeLabel, mixHex, roundCoordinate,
  seriesColors, spreadLabels, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A brilliant cut with twice as many sides as pillars, as fractions of the girdle radius: the table's radius, the crown's
// height above the girdle, the girdle band's thickness and the pavilion's depth below it to the culet. Star facets reach
// down to star of the crown height; lower girdle facets reach lower of the way down the pavilion. Item sectors are pastel toward the surface; the table, stars and
// back sectors are crystal of the way from the edge role toward the muted role.
const GEM = Object.freeze({ radius: 180, table: 0.6, crown: 0.3, girdle: 0.035, pavilion: 1.02, star: 0.42, lower: 0.72, pastel: 0.22, crystal: 0.22 });
// The stone is seen from tilt degrees above, so the table and the crown's facets face the viewer.
const VIEW = Object.freeze({ tilt: 21 });
// One light for every facet, from above, the left and the front; a facet's fill lightens toward the light role by up to
// lift and deepens toward the shade role by up to shade around the brightness base takes its own color; seams are
// hairlines in the light role at seam opacity.
const LIGHT = Object.freeze({ direction: [-0.48, 0.78, 0.4], base: 0.3, lift: 0.5, shade: 0.34, seam: 0.7 });
// The center heading fills at most fill of the table's inscribed box.
const TABLE = Object.freeze({ fill: 0.86, wordCap: 250 });
// Each pillar's marker sits at its crown facet's middle; its leader curves gap px out past the girdle to a numbered
// entry, the text textGap past the number, entries entryGap apart.
const LEADER = Object.freeze({ marker: "sm", badge: "sm", gap: 44, textGap: 10, entryGap: 18 });
const ENTRY = Object.freeze({ text: 220, wordCap: 320, titleGap: 2 });

const radians = (degrees) => (degrees * Math.PI) / 180;
const subtract = (a, b) => a.map((value, index) => value - b[index]);
const dot = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0);
const normalize = (vector) => vector.map((value) => value / Math.hypot(...vector));
const average = (points) => points[0].map((_, axis) => points.reduce((sum, point) => sum + point[axis], 0) / points.length);

function newellNormal(points) {
  const normal = [0, 0, 0];
  points.forEach((point, index) => {
    const next = points[(index + 1) % points.length];
    normal[0] += (point[1] - next[1]) * (point[2] + next[2]);
    normal[1] += (point[2] - next[2]) * (point[0] + next[0]);
    normal[2] += (point[0] - next[0]) * (point[1] + next[1]);
  });
  return normalize(normal);
}

// Every facet of the stone in stone space (x right, y up, z toward the viewer), each with the pillar whose sector it
// belongs to (null for the table, the stars and the back sectors). Direction j sits at angle 180° − (j + ½) · 180° / n, so
// the first n directions face the viewer from left to right.
function brilliantFacets(count, radius) {
  const sides = count * 2, half = 90 / count;
  const rt = radius * GEM.table, ht = radius * GEM.crown, g = radius * GEM.girdle, hp = radius * GEM.pavilion;
  const ys = ht * GEM.star, depth = hp * GEM.lower;
  const angle = (j) => 180 - (j + 0.5) * (180 / count);
  const at = (radius, degrees, y) => [radius * Math.cos(radians(degrees)), y, radius * Math.sin(radians(degrees))];
  const wrap = (j) => (j + sides) % sides;
  const starRadius = (radius - ((radius - rt) * ys) / ht) / Math.cos(radians(half));
  const lowerRadius = (radius * (1 - depth / hp)) / Math.cos(radians(half));
  const T = (j) => at(rt, angle(wrap(j)), ht);
  const S = (j) => at(starRadius, angle(wrap(j)) - half, ys);
  const G = (j, y = 0) => at(radius, angle(wrap(j)), y);
  const M = (j, y = 0) => at(radius, angle(wrap(j)) - half, y);
  const L = (j) => at(lowerRadius, angle(wrap(j)) - half, -g - depth);
  const culet = [0, -g - hp, 0];
  const owner = (j) => (wrap(j) < count ? wrap(j) : null);
  const facets = [{ points: Array.from({ length: sides }, (_, j) => T(j)), owner: null, table: true }];
  for (let j = 0; j < sides; j += 1) {
    facets.push(
      { points: [T(j), T(j + 1), S(j)], owner: null },
      { points: [T(j), S(j - 1), G(j), S(j)], owner: owner(j), crown: true },
      { points: [S(j), G(j), M(j)], owner: owner(j) },
      { points: [S(j), M(j), G(j + 1)], owner: owner(j + 1) },
      { points: [G(j), M(j), M(j, -g), G(j, -g)], owner: owner(j) },
      { points: [M(j), G(j + 1), G(j + 1, -g), M(j, -g)], owner: owner(j + 1) },
      { points: [G(j, -g), L(j - 1), culet, L(j)], owner: owner(j) },
      { points: [G(j, -g), M(j, -g), L(j)], owner: owner(j) },
      { points: [M(j, -g), G(j + 1, -g), L(j)], owner: owner(j + 1) },
    );
  }
  const center = [0, -g / 2, 0];
  return facets.map((facet) => {
    const normal = newellNormal(facet.points);
    return { ...facet, normal: dot(normal, subtract(average(facet.points), center)) < 0 ? normal.map((value) => -value) : normal };
  });
}

export function layoutGemstone({ pillars, center }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const count = pillars.length;
  const tilt = radians(VIEW.tilt), view = [0, Math.sin(tilt), Math.cos(tilt)], light = normalize(LIGHT.direction);
  const project = ([x, y, z]) => [x, -(y * Math.cos(tilt) - z * Math.sin(tilt))];

  const tableWidth = Math.SQRT2 * GEM.radius * GEM.table * Math.cos(radians(90 / count)) * TABLE.fill;
  const tableHeight = tableWidth * Math.sin(tilt);
  const heading = center === undefined ? null : wrapLines(center, { style: TYPE_SCALE.smallStrong, maxWidth: tableWidth, wordCap: TABLE.wordCap, measureText });
  const scale = heading ? Math.max(1, heading.width / tableWidth, heading.height / tableHeight) : 1;
  const radius = evenCeil(GEM.radius * scale), crownHeight = radius * GEM.crown;

  const facets = brilliantFacets(count, radius)
    .filter((facet) => dot(facet.normal, view) > 1e-6)
    .map((facet) => ({ ...facet, brightness: dot(facet.normal, light), page: facet.points.map(project), middle: project(average(facet.points)) }));
  const markers = Array.from({ length: count }, (_, index) => facets.find((facet) => facet.crown && facet.owner === index).middle);

  const entries = pillars.map((pillar, index) => {
    const title = wrapLines(pillar.title, { style: style.title, maxWidth: ENTRY.text, wordCap: ENTRY.wordCap, measureText });
    const description = wrapLines(pillar.description, { style: TYPE_SCALE.small, maxWidth: ENTRY.text, wordCap: ENTRY.wordCap, measureText });
    const number = measureBadgeLabel(String(index + 1).padStart(2, "0"), { size: LEADER.badge, measureText });
    return { title, description, number, width: Math.max(title.width, description.width), height: title.height + ENTRY.titleGap + description.height };
  });

  const badgeSize = BADGE_SIZES[LEADER.badge].badgeSize, markerReach = markerExtent(LEADER.marker);
  const textWidth = Math.ceil(Math.max(...entries.map((entry) => entry.width)));
  const reach = textWidth + LEADER.textGap + badgeSize + LEADER.gap;
  const cx = padding + reach + radius;
  const stoneYs = facets.flatMap((facet) => facet.page.map(([, y]) => y));
  const stoneTop = Math.min(...stoneYs), stoneBottom = Math.max(...stoneYs);
  const leftCount = Math.ceil(count / 2);
  const sides = [{ side: -1, members: entries.map((_, index) => index).slice(0, leftCount) }, { side: 1, members: entries.map((_, index) => index).slice(leftCount) }];
  const rows = sides.flatMap(({ side, members }) => {
    const tops = spreadLabels(members.map((index) => ({ center: markers[index][1], height: entries[index].height })), { top: stoneTop, gap: LEADER.entryGap });
    return members.map((index, order) => {
      const entry = entries[index], top = tops[order], middle = top + entry.height / 2;
      const badgeX = side < 0 ? cx - radius - LEADER.gap - badgeSize : cx + radius + LEADER.gap;
      const textX = side < 0 ? badgeX - LEADER.textGap : badgeX + badgeSize + LEADER.textGap;
      const marker = [cx + markers[index][0], markers[index][1]];
      return {
        ...entry, index, top, anchor: side < 0 ? "end" : "start", marker: marker.map(roundCoordinate),
        badgeX: roundCoordinate(badgeX), badgeY: roundCoordinate(middle - badgeSize / 2), textX: roundCoordinate(textX),
        leader: { x1: roundCoordinate(marker[0] + side * markerReach), y1: roundCoordinate(marker[1]), x2: roundCoordinate(side < 0 ? badgeX + badgeSize : badgeX), y2: roundCoordinate(middle) },
      };
    });
  });

  const top = Math.min(stoneTop, ...rows.map((row) => row.top)), bottom = Math.max(stoneBottom, ...rows.map((row) => row.top + row.height));
  const shift = padding - top;
  const place = ([x, y]) => [roundCoordinate(cx + x), roundCoordinate(y + shift)];
  const right = Math.max(cx + radius, ...rows.map((row) => (row.anchor === "start" ? row.textX + row.width : row.textX)));
  return {
    width: evenCeil(right + padding), height: evenCeil(bottom + shift + padding), shift: roundCoordinate(shift),
    facets: facets.map((facet) => ({ owner: facet.owner, table: Boolean(facet.table), brightness: facet.brightness, points: facet.page.map(place) })),
    heading: heading && { lines: heading, x: roundCoordinate(cx), y: roundCoordinate(-crownHeight * Math.cos(tilt) + shift - heading.height / 2) },
    rows,
  };
}

function facetFill(base, brightness, theme) {
  const [light, shade] = theme.mode === "dark" ? [theme.colors.strong, theme.colors.surface] : [theme.colors.surface, theme.colors.strong];
  return brightness >= LIGHT.base
    ? mixHex(base, light, (LIGHT.lift * (brightness - LIGHT.base)) / (1 - LIGHT.base))
    : mixHex(base, shade, (LIGHT.shade * (LIGHT.base - brightness)) / (1 + LIGHT.base));
}

export function GemstoneBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme, lit = theme.mode !== "dark";
  const tones = seriesColors(layout.rows.length, { palette: options.palette || colors.palette, theme });
  const bases = tones.map((tone) => mixHex(tone, colors.surface, GEM.pastel));
  const crystal = mixHex(colors.edge, colors.muted, GEM.crystal);
  const table = layout.facets.find((facet) => facet.table);
  const tableFill = facetFill(crystal, table.brightness, theme);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    {layout.facets.map((facet, index) => {
      const fill = facetFill(facet.owner === null ? crystal : bases[facet.owner], facet.brightness, theme);
      return <polygon key={index} points={facet.points.map((point) => point.join(",")).join(" ")} fill={fill}
        stroke={lit ? colors.surface : fill} strokeOpacity={lit ? LIGHT.seam : 1} strokeWidth={LINE_WIDTHS.hairline} strokeLinejoin="round" />;
    })}
    {layout.heading && <TextLines textLines={layout.heading.lines} x={layout.heading.x} y={layout.heading.y} anchor="middle" textColor={textOn(tableFill)} />}
    <g transform={`translate(0 ${layout.shift})`}>
      {layout.rows.map((row) => <g key={row.index}>
        <Connector {...row.leader} route="curve" orientation="horizontal" color={colors.muted} lineWidth={LINE_WIDTHS.light} />
        <Marker x={row.marker[0]} y={row.marker[1]} size={LEADER.marker} color={tones[row.index]} />
        <Badge label={row.number} size={LEADER.badge} x={row.badgeX} y={row.badgeY} radius="full" color={tones[row.index]} variant="solid" />
        <TextLines textLines={row.title} x={row.textX} y={row.top} anchor={row.anchor} textColor={colors.strong} />
        <TextLines textLines={row.description} x={row.textX} y={row.top + row.title.height + ENTRY.titleGap} anchor={row.anchor} textColor={colors.muted} />
      </g>)}
    </g>
  </g>;
}
