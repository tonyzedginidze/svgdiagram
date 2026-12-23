import React from "react";
import {
  Badge, BADGE_SIZES, Connector, Marker, Pill, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, markerExtent, measurePill, mixHex, roundCoordinate, scopedId, seededRandom,
  seriesColors, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The berg is halfWidth either side of its axis at its widest; the tip rises tipHeight above the waterline, each submerged
// layer takes bandHeight of the depth and the keel keelDepth more. Seams between submerged layers open seam px of water.
const BERG = Object.freeze({ halfWidth: 190, tipHeight: 150, bandHeight: 78, keelDepth: 36, seam: 3 });
// Outlines as [across, down] fractions: across of halfWidth from the axis, down of the tip's height (negative, upward) or
// of the submerged depth. The tip's base sits inside the hull's top, so the berg continues under the surface.
const TIP_OUTLINE = Object.freeze([
  [-0.64, 0], [-0.55, -0.22], [-0.46, -0.3], [-0.34, -0.58], [-0.24, -0.54], [-0.12, -0.86], [0.02, -1], [0.12, -0.8], [0.22, -0.84], [0.34, -0.5],
  [0.44, -0.42], [0.56, -0.16], [0.66, 0],
]);
const HULL_OUTLINE = Object.freeze([
  [-0.72, 0], [-0.86, 0.1], [-0.95, 0.24], [-1, 0.37], [-0.93, 0.5], [-0.97, 0.6], [-0.84, 0.72], [-0.7, 0.8], [-0.52, 0.88], [-0.34, 0.92],
  [-0.22, 1], [-0.1, 0.93], [0.02, 0.98], [0.16, 0.9], [0.34, 0.86], [0.54, 0.78], [0.72, 0.68], [0.86, 0.55], [0.95, 0.43], [0.91, 0.3],
  [0.98, 0.17], [0.86, 0.07], [0.74, 0],
]);
// Facets: a mesh of cell px whose vertices are jittered up to jitter of a cell and raised up to relief px, so each
// triangle faces the light (upper left, toward the viewer) by its own slope. A facet's lightness falls by across from the
// lit left to the shaded right and moves by slope with its facing.
const FACET = Object.freeze({ cell: 44, jitter: 0.34, relief: 30, seed: 11, light: [-0.45, -0.55, 0.7], across: 0.34, slope: 1.7, facing: 0.86 });
// Ice tone: the tip mixes the accent from tipShade to tipLit of the way toward the surface; submerged layers from
// hullShade to hullLit, losing fade of that with depth and deepening by deepen toward the accent's dark.
const ICE = Object.freeze({ tipLit: 0.86, tipShade: 0.42, hullLit: 0.72, hullShade: 0.34, fade: 0.6, deepen: 0.5, dark: 0.55, rim: 0.6 });
// Seams between submerged layers run as jagged lines of points segments, each rising or falling up to rise px.
const SEAM = Object.freeze({ points: 6, rise: 4, overhang: 12, seed: 5 });
// Water: the accent tint px below the waterline, a paler sheen just under it, the waterline itself, and ripples where the
// water meets the berg, each ripple a dash of its length starting gap px out from the berg at drop below the surface.
const WATER = Object.freeze({ tint: 0.86, sheen: 6, sheenTint: 0.93, line: 1.5, lineTint: 0.5, below: 18, rippleTint: 0.62 });
const RIPPLES = Object.freeze([{ gap: 10, length: 34, drop: 9 }, { gap: 26, length: 18, drop: 17 }]);
// Labels stand gap px beyond the berg's widest side; the tip's anchor sits tipAnchor of its height above the waterline.
const CALLOUT = Object.freeze({ gap: 46, text: 210, wordCap: 320, lineGap: 4, spread: 16, marker: "sm", textGap: 8, tipAnchor: 0.3 });
// The waterline keys sit keyGap px above and below the line at the left column's inner edge.
const KEY = Object.freeze({ size: "sm", gap: 6, aboveIcon: "tabler:eye", belowIcon: "tabler:eye-off" });
const BADGE = "md";
const NOTE = Object.freeze({ text: "Schematic shape", gap: 10 });

const pointsPath = (points, close = true) => `M${points.map((point) => point.map(roundCoordinate).join(" ")).join("L")}${close ? "Z" : ""}`;

// Where a horizontal line at y crosses the outline: its leftmost or rightmost crossing.
function outlineEdge(points, y, side) {
  const crossings = points.flatMap((point, index) => {
    const next = points[(index + 1) % points.length];
    if ((point[1] - y) * (next[1] - y) > 0 || point[1] === next[1]) return [];
    return [point[0] + (next[0] - point[0]) * (y - point[1]) / (next[1] - point[1])];
  });
  return side > 0 ? Math.max(...crossings) : Math.min(...crossings);
}

function facetMesh(box, cx) {
  const random = seededRandom(FACET.seed);
  const columns = Math.ceil((box.right - box.left) / FACET.cell), rows = Math.ceil((box.bottom - box.top) / FACET.cell);
  const vertices = Array.from({ length: rows + 1 }, (_, row) => Array.from({ length: columns + 1 }, (_, column) => [
    box.left + (column + (random() * 2 - 1) * FACET.jitter) * FACET.cell,
    box.top + (row + (random() * 2 - 1) * FACET.jitter) * FACET.cell,
    random() * FACET.relief,
  ]));
  const length = Math.hypot(...FACET.light), light = FACET.light.map((part) => part / length);
  const triangles = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const a = vertices[row][column], b = vertices[row][column + 1], c = vertices[row + 1][column + 1], d = vertices[row + 1][column];
      triangles.push(...((row + column) % 2 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]));
    }
  }
  return triangles.map((corners) => {
    const [a, b, c] = corners;
    const u = b.map((part, index) => part - a[index]), v = c.map((part, index) => part - a[index]);
    const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const size = Math.hypot(...normal) * Math.sign(normal[2]);
    const facing = normal.reduce((sum, part, index) => sum + part / size * light[index], 0);
    const across = (corners.reduce((sum, corner) => sum + corner[0], 0) / 3 - cx) / BERG.halfWidth;
    const lightness = Math.min(1, Math.max(0, 0.5 - FACET.across * across + (facing - FACET.facing) * FACET.slope));
    const ys = corners.map((corner) => corner[1]);
    return { d: pointsPath(corners.map((corner) => corner.slice(0, 2))), lightness, top: Math.min(...ys), bottom: Math.max(...ys) };
  });
}

function seamLine(y, left, right, random) {
  return Array.from({ length: SEAM.points + 1 }, (_, index) => [
    left + (right - left) * index / SEAM.points,
    y + (index === 0 || index === SEAM.points ? 0 : (random() * 2 - 1) * SEAM.rise),
  ]);
}

export function layoutIcebergBands({ aboveLabel, belowLabel, layers }, measureText, options, label) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[BADGE].badgeSize, half = BERG.halfWidth;
  const blocks = layers.map((layer) => {
    const title = wrapLines(layer.title, { style: style.title, maxWidth: CALLOUT.text, wordCap: CALLOUT.wordCap, measureText });
    const description = wrapLines(layer.description, { style: TYPE_SCALE.small, maxWidth: CALLOUT.text, wordCap: CALLOUT.wordCap, measureText });
    return { title, description, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + CALLOUT.lineGap + description.height };
  });
  const keys = { above: measurePill(aboveLabel, { size: KEY.size, icon: KEY.aboveIcon, measureText }), below: measurePill(belowLabel, { size: KEY.size, icon: KEY.belowIcon, measureText }) };
  const sideOf = (index) => (index % 2 === 0 ? 1 : -1);
  const sideWidth = (side) => Math.max(...blocks.filter((_, index) => sideOf(index) === side).map((block) => block.width), side < 0 ? Math.max(keys.above.width, keys.below.width) : 0);
  const leftWidth = sideWidth(-1), rightWidth = sideWidth(1);
  const cx = Math.round(padding + leftWidth + CALLOUT.gap + half);

  const tipOffset = BERG.tipHeight * CALLOUT.tipAnchor;
  const tipLabelHeight = blocks[0].height;
  const tipLabelOffset = Math.max(tipOffset + tipLabelHeight / 2, tipLabelHeight + CALLOUT.spread);
  const waterY = Math.ceil(padding + Math.max(BERG.tipHeight, tipLabelOffset, keys.above.height + KEY.gap));
  const bands = layers.length - 1, depth = bands * BERG.bandHeight + BERG.keelDepth;
  const tip = TIP_OUTLINE.map(([across, down]) => [cx + across * half, waterY + down * BERG.tipHeight]);
  const hull = HULL_OUTLINE.map(([across, down]) => [cx + across * half, waterY + down * depth]);
  const keelY = waterY + depth;

  const left = cx - half - SEAM.overhang, right = cx + half + SEAM.overhang, random = seededRandom(SEAM.seed);
  const seams = Array.from({ length: bands - 1 }, (_, index) => seamLine(waterY + (index + 1) * BERG.bandHeight, left, right, random));
  const shift = (line, dy) => line.map(([x, y]) => [x, y + dy]);
  const regions = [
    { outline: tip, top: waterY - BERG.tipHeight, bottom: waterY, depth: 0, anchorY: waterY - tipOffset },
    ...Array.from({ length: bands }, (_, band) => {
      const upper = band === 0 ? [[left, waterY], [right, waterY]] : shift(seams[band - 1], BERG.seam / 2);
      const lower = band === bands - 1 ? [[right, keelY + SEAM.overhang], [left, keelY + SEAM.overhang]] : shift(seams[band], -BERG.seam / 2).reverse();
      const top = waterY + band * BERG.bandHeight;
      return {
        outline: hull, slab: pointsPath([...upper, ...lower]), rim: band === 0 ? null : pointsPath(upper, false),
        top: top - SEAM.rise, bottom: band === bands - 1 ? keelY : top + BERG.bandHeight + SEAM.rise, depth: (band + 1) / bands, anchorY: top + BERG.bandHeight / 2,
      };
    }),
  ];
  const mesh = facetMesh({ left: left - FACET.cell, right: right + FACET.cell, top: waterY - BERG.tipHeight - FACET.cell, bottom: keelY + FACET.cell }, cx);

  const markerReach = markerExtent(CALLOUT.marker);
  const keyBelowBottom = waterY + KEY.gap + keys.below.height;
  const labelTops = [waterY - tipLabelOffset];
  const submerged = regions.map((region, index) => ({ region, index })).slice(1);
  for (const side of [-1, 1]) {
    const members = submerged.filter(({ index }) => sideOf(index) === side);
    const tops = spreadLabels(members.map(({ region, index }) => ({ center: region.anchorY, height: blocks[index].height })), {
      top: (side < 0 ? keyBelowBottom : waterY) + CALLOUT.spread, gap: CALLOUT.spread,
    });
    members.forEach(({ index }, order) => { labelTops[index] = tops[order]; });
  }
  const labels = regions.map((region, index) => {
    const side = sideOf(index), block = blocks[index], edgeX = outlineEdge(region.outline, region.anchorY, side);
    const textX = cx + side * (half + CALLOUT.gap), top = labelTops[index];
    return {
      index, block, anchor: side > 0 ? "start" : "end", textX: roundCoordinate(textX),
      titleY: roundCoordinate(top), descriptionY: roundCoordinate(top + block.title.height + CALLOUT.lineGap), bottom: top + block.height,
      marker: { x: roundCoordinate(edgeX), y: roundCoordinate(region.anchorY) },
      leader: { x1: roundCoordinate(edgeX + side * markerReach), y1: roundCoordinate(region.anchorY), x2: roundCoordinate(textX - side * CALLOUT.textGap), y2: roundCoordinate(top + block.height / 2) },
    };
  });

  const badges = regions.map((region) => {
    const middle = (outlineEdge(region.outline, region.anchorY, -1) + outlineEdge(region.outline, region.anchorY, 1)) / 2;
    return { x: roundCoordinate(middle - badgeSize / 2), y: roundCoordinate(region.anchorY - badgeSize / 2) };
  });
  const ripples = [-1, 1].flatMap((side) => RIPPLES.map((ripple) => {
    const start = outlineEdge(hull, waterY + ripple.drop, side) + side * ripple.gap;
    return { x1: roundCoordinate(start), x2: roundCoordinate(start + side * ripple.length), y: roundCoordinate(waterY + ripple.drop) };
  }));
  const note = wrapLines(label(NOTE.text), { style: TYPE_SCALE.small, maxWidth: CALLOUT.text, measureText });
  const noteY = keelY + NOTE.gap;
  const width = evenCeil(cx + half + CALLOUT.gap + rightWidth + padding);
  const height = evenCeil(Math.max(noteY + note.height, ...labels.map((label) => label.bottom)) + WATER.below + padding);
  return {
    width, height, cx, waterY, labels, badges, ripples, note, noteY: roundCoordinate(noteY),
    tipPath: pointsPath(tip), hullPath: pointsPath(hull),
    regions: regions.map((region) => ({ ...region, facets: mesh.filter((facet) => facet.bottom >= region.top && facet.top <= region.bottom) })),
    keys: { ...keys, x: roundCoordinate(cx - half - CALLOUT.gap - Math.max(keys.above.width, keys.below.width)), aboveY: waterY - KEY.gap - keys.above.height, belowY: waterY + KEY.gap },
    icons: layers.map((layer) => layer.icon),
  };
}

export function IcebergBandsBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const ice = colors.accent, iceDark = mixHex(ice, colors.strong, ICE.dark);
  const tones = seriesColors(layout.regions.length, { palette: options.palette || colors.palette, theme });
  const water = mixHex(ice, colors.surface, WATER.tint);
  const clipId = (name, index) => scopedId("iceberg-clip", [name, index, layout.width, layout.height, layout.waterY]);
  const facetFill = (region, lightness) => {
    if (region.depth === 0) return mixHex(ice, colors.surface, ICE.tipShade + (ICE.tipLit - ICE.tipShade) * lightness);
    const lit = mixHex(ice, colors.surface, (ICE.hullShade + (ICE.hullLit - ICE.hullShade) * lightness) * (1 - ICE.fade * region.depth));
    return mixHex(lit, iceDark, ICE.deepen * region.depth);
  };
  return <g>
    <defs>
      <clipPath id={clipId("tip", 0)}><path d={layout.tipPath} /></clipPath>
      <clipPath id={clipId("hull", 0)}><path d={layout.hullPath} /></clipPath>
      {layout.regions.map((region, index) => region.slab && <clipPath key={index} id={clipId("band", index)}><path d={region.slab} /></clipPath>)}
    </defs>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} radius={0} />
    <Surface x={0} y={layout.waterY} width={layout.width} height={layout.height - layout.waterY} fill={water} border={false} finish="flat" lift={false} radius={0} />
    <rect x={0} y={layout.waterY} width={layout.width} height={WATER.sheen} fill={mixHex(ice, colors.surface, WATER.sheenTint)} />
    <Connector x1={0} y1={layout.waterY} x2={layout.width} y2={layout.waterY} color={mixHex(ice, colors.surface, WATER.lineTint)} lineWidth={WATER.line} />
    {layout.regions.map((region, index) => {
      const facets = region.facets.map((facet, facetIndex) => {
        const fill = facetFill(region, facet.lightness);
        return <path key={facetIndex} d={facet.d} fill={fill} stroke={fill} strokeWidth={0.6} strokeLinejoin="round" />;
      });
      if (!region.slab) return <g key={index} clipPath={`url(#${clipId("tip", 0)})`}>{facets}</g>;
      return <g key={index} clipPath={`url(#${clipId("hull", 0)})`}>
        <g clipPath={`url(#${clipId("band", index)})`}>
          {facets}
          {region.rim && <path d={region.rim} fill="none" stroke={mixHex(ice, colors.surface, ICE.rim * (1 - ICE.fade * region.depth))} strokeWidth={1} />}
        </g>
      </g>;
    })}
    {layout.ripples.map((ripple, index) => <Connector key={index} x1={ripple.x1} y1={ripple.y} x2={ripple.x2} y2={ripple.y} color={mixHex(ice, colors.surface, WATER.rippleTint)} lineWidth={1.5} />)}
    <Pill pill={layout.keys.above} x={layout.keys.x + Math.max(layout.keys.above.width, layout.keys.below.width) - layout.keys.above.width} y={layout.keys.aboveY} color={ice} variant="tint" />
    <Pill pill={layout.keys.below} x={layout.keys.x + Math.max(layout.keys.above.width, layout.keys.below.width) - layout.keys.below.width} y={layout.keys.belowY} color={iceDark} variant="solid" />
    {layout.labels.map((label) => <Connector key={label.index} x1={label.leader.x1} y1={label.leader.y1} x2={label.leader.x2} y2={label.leader.y2} route={label.leader.y1 === label.leader.y2 ? "straight" : "elbow"} color={colors.muted} lineWidth={1} />)}
    {layout.badges.map((badge, index) => <Badge key={index} icon={layout.icons[index]} size={BADGE} x={badge.x} y={badge.y} radius="full" color={tones[index]} variant="solid" />)}
    {layout.labels.map((label) => <g key={label.index}>
      <Marker x={label.marker.x} y={label.marker.y} size={CALLOUT.marker} color={tones[label.index]} />
      <TextLines textLines={label.block.title} x={label.textX} y={label.titleY} anchor={label.anchor} textColor={accentShade(tones[label.index], theme)} />
      <TextLines textLines={label.block.description} x={label.textX} y={label.descriptionY} anchor={label.anchor} textColor={colors.muted} />
    </g>)}
    <TextLines textLines={layout.note} x={layout.cx} y={layout.noteY} anchor="middle" textColor={colors.muted} />
  </g>;
}
