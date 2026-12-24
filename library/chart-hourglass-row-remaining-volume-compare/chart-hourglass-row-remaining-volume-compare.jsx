import React from "react";
import {
  englishLabels,
  LegendItem, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, amountFormatter, contactShadow, cylinderFaces, evenCeil, isometricProjection, itemColors, legendColumns,
  measureLegendItem, mixHex, prismFaceFills, roundCoordinate, scopedId, shareTexts, styleGeometry, styleText, sumAmounts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The view: how flat a horizontal circle looks (its depth over its width), seen a little from above.
const TILT = 0.26;
// The glass: each bulb's height, widest outer radius, the neck radius, the wall between outline and sand, how far up the
// bulb its widest point sits (bulge), how far round its shoulder turns in toward the cap (shoulder), the volume sampling step and the drawn outline step.
const GLASS = Object.freeze({ bulb: 112, radius: 56, neck: 4.5, wall: 2.5, bulge: 0.78, taper: 1.25, step: 0.5, draw: 5 });
// The share of a bulb's inner volume one item's whole total fills, so a full bulb still shows glass above its sand.
const FILL = 0.82;
// Sand at rest in the lower bulb rises this much per unit of radius toward its peak; the falling stream's width.
const SAND = Object.freeze({ repose: 0.55, stream: 1.6, minimum: 2 });
// The caps closing both ends: overhang past the widest bulb and thickness; the contact shadow's spread below.
const CAP = Object.freeze({ overhang: 7, thickness: 12, shadow: 4 });
// The glass's sheen: the band of radius it covers on the lit side and the share of each bulb it runs along.
const SHEEN = Object.freeze({ outer: 0.8, inner: 0.66, from: 0.22, to: 0.9, opacity: 0.55 });
// Text under each glass: the column's widest wrap, the gaps from the cap to the name, the name to the key, between key
// rows and to the description; the gap between columns and the note's gap below the row.
const LABEL = Object.freeze({ maxWidth: 176, top: 16, name: 8, row: 4, description: 8, gap: 28, note: 18 });

const SQRT_HALF = Math.SQRT1_2;
const VIEW = Object.freeze({ unitX: SQRT_HALF, unitY: SQRT_HALF * TILT, unitZ: 1 });
const CAP_RADIUS = GLASS.radius + CAP.overhang;
const HEIGHT = 2 * GLASS.bulb;

// A bulb's outer radius at a distance from the neck: a smooth waist swelling to its widest point and turning in at its
// shoulder where it meets the cap.
function outerRadius(distance) {
  const t = Math.min(1, Math.max(0, distance / GLASS.bulb));
  return GLASS.neck + (GLASS.radius - GLASS.neck) * Math.sin(Math.PI * GLASS.bulge * t ** GLASS.taper);
}
const innerRadius = (distance) => Math.max(0, outerRadius(distance) - GLASS.wall);
// Radii at a height z above the lower cap, the neck at the middle.
const glassRadius = (z) => outerRadius(Math.abs(z - GLASS.bulb));
const lowerInner = (z) => innerRadius(GLASS.bulb - z);
const upperInner = (z) => innerRadius(z - GLASS.bulb);

const STATIONS = Array.from({ length: Math.round(GLASS.bulb / GLASS.step) + 1 }, (_, index) => index * GLASS.step);

// The volume of a solid of revolution from its radius at each height, as frustums between the stations below top.
function revolvedVolume(radiusAt, top) {
  const heights = STATIONS.filter((height) => height < top).concat(top);
  return heights.slice(1).reduce((volume, height, index) => {
    const low = radiusAt(heights[index]), high = radiusAt(height);
    return volume + (Math.PI * (height - heights[index]) * (low * low + low * high + high * high)) / 3;
  }, 0);
}

const BULB_VOLUME = revolvedVolume(innerRadius, GLASS.bulb);
// Sand resting on the neck of the upper bulb up to a level above it.
const upperSandVolume = (level) => revolvedVolume(innerRadius, level);
// A poured pile in the lower bulb: out to the glass, or to the cone falling from its peak.
const pileRadius = (peak) => (z) => Math.max(0, Math.min(lowerInner(z), (peak - z) / SAND.repose));
const pileVolume = (peak) => revolvedVolume(pileRadius(peak), Math.min(peak, GLASS.bulb));

// The value at which an increasing volume function reaches a target volume.
function solve(volumeAt, target, high) {
  let low = 0;
  for (let round = 0; round < 48; round += 1) {
    const middle = (low + high) / 2;
    if (volumeAt(middle) < target) low = middle; else high = middle;
  }
  return (low + high) / 2;
}

// The sand of one glass: the level of the upper sand above the neck and the peak of the lower pile, each holding exactly
// its share of FILL of a bulb's volume.
export function hourglassSand(capacity, value) {
  const remaining = sumAmounts([capacity, -value]);
  const volumeOf = (amount) => (amount / capacity) * FILL * BULB_VOLUME;
  const level = remaining > 0 ? solve(upperSandVolume, volumeOf(remaining), GLASS.bulb) : 0;
  const peak = value > 0 ? solve(pileVolume, volumeOf(value), GLASS.bulb + GLASS.radius * SAND.repose) : 0;
  return { remaining, level, peak };
}
export const minimumSand = SAND.minimum;

// The silhouette of a solid of revolution seen from above at TILT, between heights z0 and z1: its two side envelopes
// (where the view ray grazes the surface), closed by the back of its top circle and the front of its bottom circle.
function revolvedOutline(center, radiusAt, z0, z1) {
  const [cx, floorY] = center;
  const heights = [];
  for (let z = z0; z < z1; z += GLASS.draw) heights.push(z);
  heights.push(z1);
  const slope = (z) => (radiusAt(Math.min(z1, z + 0.25)) - radiusAt(Math.max(z0, z - 0.25))) / (Math.min(z1, z + 0.25) - Math.max(z0, z - 0.25));
  const grazing = (z) => Math.asin(Math.max(-1, Math.min(1, TILT * slope(z))));
  const point = (z, angle) => {
    const radius = radiusAt(z);
    return [cx + radius * Math.cos(angle), floorY - z + TILT * radius * Math.sin(angle)];
  };
  const arc = (z, from, sweep) => {
    if (radiusAt(z) <= 0) return [];
    const count = 12;
    return Array.from({ length: count - 1 }, (_, index) => point(z, from - (sweep * (index + 1)) / count));
  };
  const top = grazing(z1), bottom = grazing(z0);
  const points = [
    ...heights.map((z) => point(z, grazing(z))),
    ...arc(z1, top, Math.PI + 2 * top),
    ...heights.slice().reverse().map((z) => point(z, Math.PI - grazing(z))),
    ...arc(z0, Math.PI - bottom, Math.PI - 2 * bottom),
  ];
  return points.map(([x, y]) => [roundCoordinate(x), roundCoordinate(y)]);
}

// A horizontal circle at height z, seen from above.
function ellipsePoints([cx, floorY], radius, z) {
  return Array.from({ length: 36 }, (_, index) => {
    const angle = (index * 2 * Math.PI) / 36;
    return [roundCoordinate(cx + radius * Math.cos(angle)), roundCoordinate(floorY - z + TILT * radius * Math.sin(angle))];
  });
}

// The light catching the glass on its lit side: a band between two fractions of the bulb's outer radius.
function sheenPoints([cx, floorY], upper) {
  const stations = Array.from({ length: 33 }, (_, index) => SHEEN.from + ((SHEEN.to - SHEEN.from) * index) / 32);
  const at = (share) => (fraction) => {
    const distance = fraction * GLASS.bulb, radius = outerRadius(distance) * share;
    const z = upper ? GLASS.bulb + distance : GLASS.bulb - distance;
    return [roundCoordinate(cx - radius), roundCoordinate(floorY - z + TILT * radius * 0.35)];
  };
  return [...stations.map(at(SHEEN.outer)), ...stations.slice().reverse().map(at(SHEEN.inner))];
}

// The height where a pile's cone leaves the glass wall, so its sloped surface can be drawn as its own face.
function coneFoot(peak) {
  const top = Math.min(peak, GLASS.bulb);
  for (let z = 0; z <= top; z += 0.25) if ((peak - z) / SAND.repose <= lowerInner(z)) return z;
  return top;
}

function glassGeometry(center, { level, peak, remaining, value }) {
  const project = isometricProjection({ x: center[0], y: center[1], ...VIEW });
  const capFootprint = ellipseFloor(CAP_RADIUS);
  const pileTop = Math.min(peak, GLASS.bulb);
  const foot = coneFoot(peak);
  return {
    center,
    shadow: contactShadow(project, capFootprint, -CAP.thickness, CAP.shadow),
    lowerCap: cylinderFaces(project, [0, 0, -CAP.thickness], CAP_RADIUS, CAP.thickness),
    upperCap: cylinderFaces(project, [0, 0, HEIGHT], CAP_RADIUS, CAP.thickness),
    glass: revolvedOutline(center, glassRadius, 0, HEIGHT),
    sheens: [sheenPoints(center, false), sheenPoints(center, true)],
    upperSand: remaining > 0 ? {
      body: revolvedOutline(center, upperInner, GLASS.bulb, GLASS.bulb + level),
      top: ellipsePoints(center, upperInner(GLASS.bulb + level), GLASS.bulb + level),
    } : null,
    pile: value > 0 ? {
      body: revolvedOutline(center, pileRadius(peak), 0, pileTop),
      cone: foot < pileTop ? revolvedOutline(center, (z) => Math.min(lowerInner(z), Math.max(0, (peak - z) / SAND.repose)), foot, pileTop) : null,
    } : null,
    stream: remaining > 0 ? { x: center[0], from: roundCoordinate(center[1] - GLASS.bulb + 2), to: roundCoordinate(center[1] - pileTop) } : null,
  };
}

// A circle on the floor as [u, v] points, for the contact shadow under a cap.
function ellipseFloor(radius) {
  return Array.from({ length: 48 }, (_, index) => {
    const angle = (index * 2 * Math.PI) / 48;
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  });
}

const extent = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
  minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});

export function layoutHourglassRow({ prefix, suffix, valueLabel, remainingLabel, hourglasses }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const sand = hourglasses.map((item) => ({ ...hourglassSand(item.capacity, item.value), value: item.value }));
  const format = amountFormatter(hourglasses.flatMap((item, index) => [item.capacity, item.value, sand[index].remaining]), { prefix, suffix }, localize.language);

  const texts = hourglasses.map((item, index) => {
    const [remainingShare, valueShare] = shareTexts([sand[index].remaining, item.value], localize.language);
    const legend = (label, amount, share) => measureLegendItem({ label, value: format(amount), secondary: share }, { size: "sm", shape: "circle", maxWidth: LABEL.maxWidth, wordCap: Infinity, measureText });
    return {
      name: wrapLines(item.label, { style: style.title, maxWidth: LABEL.maxWidth, wordCap: Infinity, measureText }),
      legends: [legend(remainingLabel, sand[index].remaining, remainingShare), legend(valueLabel, item.value, valueShare)],
      description: item.description === undefined ? null : wrapLines(item.description, { style: TYPE_SCALE.small, maxWidth: LABEL.maxWidth, wordCap: Infinity, measureText }),
    };
  });
  const columns = legendColumns(texts.flatMap((text) => text.legends));
  const probe = glassGeometry([0, 0], { level: 0, peak: 0, remaining: 0, value: 0 });
  const solid = extent([...probe.glass, ...probe.lowerCap.top, ...probe.lowerCap.sides[0].points, ...probe.upperCap.top, ...probe.upperCap.sides[0].points, ...probe.shadow]);
  const columnWidth = Math.ceil(Math.max(solid.maxX - solid.minX, columns.width, ...texts.flatMap((text) => [text.name.width, text.description?.width ?? 0])));
  const pitch = columnWidth + LABEL.gap;

  const floorY = roundCoordinate(padding - solid.minY);
  const labelTop = roundCoordinate(floorY + solid.maxY + LABEL.top);
  const items = hourglasses.map((item, index) => {
    const columnX = padding + index * pitch;
    const centerX = roundCoordinate(columnX + columnWidth / 2);
    const text = texts[index];
    const nameY = labelTop;
    const legendY = nameY + text.name.height + LABEL.name;
    let rowTop = legendY;
    const legendRows = text.legends.map((legend) => {
      const y = roundCoordinate(rowTop);
      rowTop += legend.height + LABEL.row;
      return { legend, y };
    });
    const legendBottom = legendY + text.legends.reduce((sum, legend) => sum + legend.height, 0) + LABEL.row * (text.legends.length - 1);
    const descriptionY = roundCoordinate(legendBottom + LABEL.description);
    return {
      index, centerX, text,
      geometry: glassGeometry([centerX, floorY], sand[index]),
      nameY, legendX: roundCoordinate(centerX - columns.width / 2), legendRows, descriptionY,
      bottom: text.description ? descriptionY + text.description.height : legendBottom,
    };
  });
  const rowWidth = hourglasses.length * pitch - LABEL.gap;
  const note = wrapLines(localize("Each glass holds its own total · sand volumes drawn to scale"), { style: TYPE_SCALE.small, maxWidth: Math.max(rowWidth, 240), measureText });
  const noteY = roundCoordinate(Math.max(...items.map((item) => item.bottom)) + LABEL.note);
  return {
    width: evenCeil(padding * 2 + Math.max(rowWidth, note.width)),
    height: evenCeil(noteY + note.height + padding),
    items, columns,
    note: { textLines: note, x: roundCoordinate(padding + Math.max(rowWidth, note.width) / 2), y: noteY },
  };
}

const pathOf = (points) => `M${points.map(([x, y]) => `${x} ${y}`).join("L")}Z`;

// Sand as a rounded body under the shared light: lit on its left flank, its base color, shaded toward the right.
function RoundShade({ id, cx, tone }) {
  const theme = useTheme(), fills = prismFaceFills(tone, theme);
  return <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={cx - GLASS.radius} y1={0} x2={cx + GLASS.radius} y2={0}>
    <stop offset={0} stopColor={fills.top} />
    <stop offset={0.4} stopColor={fills.left} />
    <stop offset={1} stopColor={fills.right} />
  </linearGradient>;
}

function Hourglass({ item, color, spentColor, paint, capColor }) {
  const theme = useTheme(), { colors } = theme;
  const g = item.geometry;
  const [cx] = g.center;
  const glassId = scopedId("hourglass-row-glass", [cx, colors.line, colors.surface]);
  const outline = pathOf(g.glass);
  return <g>
    <SolidShadow points={g.shadow} kind="contact" />
    <StyleSolid faces={g.lowerCap} color={capColor} treatment={paint} />
    <defs>
      <linearGradient id={glassId} gradientUnits="userSpaceOnUse" x1={cx - GLASS.radius} y1={0} x2={cx + GLASS.radius} y2={0}>
        <stop offset={0} stopColor={colors.line} stopOpacity={0.55} />
        <stop offset={0.22} stopColor={colors.soft} stopOpacity={0.35} />
        <stop offset={0.55} stopColor={colors.soft} stopOpacity={0.2} />
        <stop offset={0.85} stopColor={colors.line} stopOpacity={0.3} />
        <stop offset={1} stopColor={colors.line} stopOpacity={0.6} />
      </linearGradient>
    </defs>
    <path d={outline} fill={`url(#${glassId})`} />
    <defs>
      {[color, spentColor].map((tone) => <RoundShade key={tone} id={scopedId("hourglass-row-sand", [cx, tone])} cx={cx} tone={tone} />)}
    </defs>
    {g.pile ? <path d={pathOf(g.pile.body)} fill={`url(#${scopedId("hourglass-row-sand", [cx, spentColor])})`} /> : null}
    {g.pile?.cone ? <path d={pathOf(g.pile.cone)} fill={prismFaceFills(spentColor, theme).top} /> : null}
    {g.upperSand ? <path d={pathOf(g.upperSand.body)} fill={`url(#${scopedId("hourglass-row-sand", [cx, color])})`} /> : null}
    {g.upperSand ? <path d={pathOf(g.upperSand.top)} fill={prismFaceFills(color, theme).top} /> : null}
    {g.stream ? <rect x={roundCoordinate(g.stream.x - SAND.stream / 2)} y={g.stream.from} width={SAND.stream} height={Math.max(0, g.stream.to - g.stream.from)} fill={color} /> : null}
    {theme.mode === "dark" ? null : g.sheens.map((points, index) => <path key={index} d={pathOf(points)} fill={colors.surface} opacity={SHEEN.opacity} />)}
    <path d={outline} fill="none" stroke={mixHex(colors.line, colors.muted, 0.25)} strokeWidth={1.25} strokeLinejoin="round" />
    <StyleSolid faces={g.upperCap} color={capColor} treatment={paint} />
  </g>;
}

export function HourglassRowBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const tones = itemColors(layout.items.length, { ...options, accent, palette: options.palette || colors.palette });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const capColor = mixHex(colors.muted, colors.line, 0.25);
  return <g>
    {layout.items.map((item) => {
      const color = tones[item.index], spentColor = mixHex(color, colors.surface, 0.5);
      return <g key={item.index}>
        <Hourglass item={item} color={color} spentColor={spentColor} paint={paint} capColor={capColor} />
        <TextLines textLines={item.text.name} x={item.centerX} y={item.nameY} anchor="middle" textColor={colors.strong} />
        {item.legendRows.map((row, index) => <LegendItem key={index} legendItem={row.legend} x={item.legendX} y={row.y} columns={layout.columns} color={index === 0 ? color : spentColor} />)}
        {item.text.description ? <TextLines textLines={item.text.description} x={item.centerX} y={item.descriptionY} anchor="middle" textColor={colors.muted} /> : null}
      </g>;
    })}
    <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} anchor="middle" textColor={colors.muted} />
  </g>;
}
