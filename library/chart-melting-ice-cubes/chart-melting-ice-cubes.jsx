import React from "react";
import {
  englishLabels,
  SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, amountFormatter, castShadow, contactShadow, diagonalFloor, diagonalFloorPoint, evenCeil, extrusionFaces,
  isometricProjection, mixHex, paletteColor, prismFaces, roundCoordinate, shadowFootprint, styleGeometry, styleText, sumAmounts, unionParts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// One grid unit's projected half-width; a true cube rises 2 / sqrt(3) of it, so equal edges look equal.
const VIEW = Object.freeze({ unitX: 10 });
const unitZ = (2 * VIEW.unitX) / Math.sqrt(3);
// The first period's cube edge in grid units; how round its vertical edges are, as a share of the edge, when fresh and
// when fully melted; samples per rounded corner; how far the ice hue is mixed toward the card surface.
const ICE = Object.freeze({ side: 6, freshRounding: 0.1, meltedRounding: 0.3, arcSteps: 6, pastel: 0.7 });
// Water: the area, in squared first-cube edges, that the whole first value would cover once melted; the pool's height;
// its edge's ripple (share of the pool's reach, waves around it); samples per grid unit along a straight run; how far
// its hue is mixed toward the surface; where the inner ripple line runs, as a share of the pool's reach.
const WATER = Object.freeze({ fullArea: 2.2, thickness: 0.22, wobble: 0.16, waves: 9, density: 2, pastel: 0.5, ripple: 0.5 });
// The least clear run between neighbouring pools or outlines along the row, in grid units.
const ROW = Object.freeze({ gap: 1.1 });
// The floor's room around pools and shadows (grid units) and the padding of its front label band.
const FLOOR = Object.freeze({ margin: { back: 0.9, front: 0.9, side: 0.9 }, labelPadding: 8 });
// Value labels above the cubes, period and loss labels on the floor's front: text width cap, one long word's cap,
// the least gap between neighbouring labels, the gap above the tallest outline, and the gap between stacked lines.
const LABEL = Object.freeze({ maxWidth: 110, wordCap: 250, apart: 14, valueGap: 10, lineGap: 2 });
// The key under the floor: its ice cube and pool glyph sizes (grid units), the gap after a glyph and between entries.
const KEY = Object.freeze({ gap: 14, cube: 1.5, pool: 1.3, glyphGap: 8, entryGap: 26, maxWidth: 360 });
// Ice details: a faint line for the edges seen through the ice, the light glint on its lit face, the contact band.
const DETAIL = Object.freeze({ hidden: 0.3, hiddenOpacity: 0.45, glintOpacity: 0.8, glintWidth: 1.5, glintFrom: 2, contact: 0.06 });

// Volume of a cube with rounded vertical edges keeps (1 - ROUNDED_LOSS * rounding^2) of the plain cube's.
const ROUNDED_LOSS = 4 - Math.PI;

const area = (points) => Math.abs(points.reduce((sum, [x, y], index) => {
  const [nextX, nextY] = points[(index + 1) % points.length];
  return sum + x * nextY - nextX * y;
}, 0)) / 2;

// The outline of a square of edge side around center with corners rounded by radius, counter-clockwise, as points with
// their outward normals, so a pool can spread from it. A zero edge leaves only the normals' fan around the center.
function ringSamples([cu, cv], side, radius, density) {
  const inner = side / 2 - radius;
  const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  const samples = [];
  corners.forEach(([su, sv], index) => {
    const center = [cu + su * inner, cv + sv * inner];
    for (let step = inner > 0 ? 0 : 1; step <= ICE.arcSteps; step++) {
      const angle = ((index + step / ICE.arcSteps) * Math.PI) / 2, normal = [Math.cos(angle), Math.sin(angle)];
      samples.push({ point: [center[0] + radius * normal[0], center[1] + radius * normal[1]], normal });
    }
    const [nu, nv] = corners[(index + 1) % 4], next = [cu + nu * inner, cv + nv * inner];
    const normal = samples.at(-1).normal, from = samples.at(-1).point, to = [next[0] + radius * normal[0], next[1] + radius * normal[1]];
    const count = Math.round(2 * inner * density);
    for (let step = 1; step < count; step++) {
      const share = step / count;
      samples.push({ point: [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share], normal });
    }
  });
  return samples;
}

// Where each sample sits around the ring, from 0 to 1 by length one unit outside it, so ripples keep an even pitch.
function ringShares(samples) {
  const outside = samples.map(({ point, normal }) => [point[0] + normal[0], point[1] + normal[1]]);
  const steps = outside.map((point, index) => (index ? Math.hypot(point[0] - outside[index - 1][0], point[1] - outside[index - 1][1]) : 0));
  const total = steps.reduce((sum, step) => sum + step, 0) + Math.hypot(outside[0][0] - outside.at(-1)[0], outside[0][1] - outside.at(-1)[1]);
  let run = 0;
  return steps.map((step) => (run += step) / total);
}

// The pool's [u, v] outline reach beyond the ring, rippled around it.
function poolOutline(samples, shares, reach, phase) {
  return samples.map(({ point, normal }, index) => {
    const spread = reach * (1 + WATER.wobble * Math.sin(2 * Math.PI * WATER.waves * shares[index] + phase));
    return [point[0] + normal[0] * spread, point[1] + normal[1] * spread];
  });
}

// The reach whose rippled outline encloses exactly the ring's own area plus the water area.
function poolReach(samples, shares, water, phase) {
  const base = area(samples.map((sample) => sample.point)), target = base + water;
  const enclosed = (reach) => area(poolOutline(samples, shares, reach, phase));
  let low = 0, high = 1;
  while (enclosed(high) < target) high *= 2;
  for (let step = 0; step < 60; step++) {
    const middle = (low + high) / 2;
    if (enclosed(middle) < target) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

// One period's ice and water around the floor origin: the cube keeps exactly value / first of the first cube's volume
// (rounder as it melts), and the pool covers exactly the water area of the value lost since the first period.
function periodSolid(value, first, lost, index) {
  const share = value / first, rounding = ICE.freshRounding + (ICE.meltedRounding - ICE.freshRounding) * (1 - share);
  const side = ICE.side * Math.cbrt((share * (1 - ROUNDED_LOSS * ICE.freshRounding ** 2)) / (1 - ROUNDED_LOSS * rounding ** 2));
  const samples = ringSamples([0, 0], side, side * rounding, WATER.density), shares = ringShares(samples);
  const phase = index * 2.1;
  const water = (lost / first) * WATER.fullArea * ICE.side ** 2;
  const reach = water > 0 ? poolReach(samples, shares, water, phase) : 0;
  return {
    side,
    footprint: side > 0 ? samples.map((sample) => sample.point) : null,
    pool: reach > 0 ? poolOutline(samples, shares, reach, phase) : null,
    ripple: reach > 0 ? poolOutline(samples, shares, reach * WATER.ripple, phase) : null,
  };
}

const shift = (points, [du, dv]) => points.map(([u, v]) => [u + du, v + dv]);
const alongReach = (points) => [Math.min(...points.map(([u, v]) => u - v)), Math.max(...points.map(([u, v]) => u - v))];

export function layoutIceCubes({ periods, valueLabel, lostLabel, prefix = "", suffix = "" }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options);
  const first = periods[0].value;
  const losses = periods.map((period) => sumAmounts([first, -period.value]));
  const format = amountFormatter([...periods.map((period) => period.value), ...losses], { prefix, suffix }, localize.language);
  const wrap = (text, type) => wrapLines(text, { style: type, maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText });
  const values = periods.map((period) => wrap(format(period.value), style.title));
  const names = periods.map((period) => wrap(period.label, TYPE_SCALE.bodyStrong));
  const lost = losses.map((loss) => wrap(format(loss > 0 ? -loss : 0), TYPE_SCALE.small));
  const keyText = [
    wrapLines(localize("Ice volume = {0}", [valueLabel]), { style: style.description, maxWidth: KEY.maxWidth, measureText }),
    wrapLines(localize("Water area = {0} since {1}", [lostLabel, periods[0].label]), { style: style.description, maxWidth: KEY.maxWidth, measureText }),
  ];

  const ghost = periodSolid(first, first, 0, 0);
  const solids = periods.map((period, index) => periodSolid(period.value, first, losses[index], index));
  const reaches = solids.map((solid) => alongReach([...ghost.footprint, ...(solid.pool ?? [])]));
  const labelWidth = Math.max(...[...values, ...names, ...lost].map((text) => text.width));
  const pitch = Math.max(
    (labelWidth + LABEL.apart) / VIEW.unitX,
    ...reaches.slice(1).map((reach, index) => reaches[index][1] - reach[0] + ROW.gap),
  );
  const centers = periods.map((_, index) => diagonalFloorPoint([pitch * index, 0]));
  const slots = solids.map((solid, index) => ({
    ...solid,
    center: centers[index],
    footprint: solid.footprint && shift(solid.footprint, centers[index]),
    pool: solid.pool && shift(solid.pool, centers[index]),
    ripple: solid.ripple && shift(solid.ripple, centers[index]),
    ghost: shift(ghost.footprint, centers[index]),
  }));

  const floorProjection = isometricProjection({ x: 0, y: 0, unitX: VIEW.unitX, unitZ });
  const standing = slots.flatMap((slot) => [...slot.ghost, ...(slot.pool ?? [])]);
  const front = Math.max(...standing.map(([u, v]) => u + v));
  const nameEnds = slots.flatMap((slot, index) => {
    const along = pitch * index, half = Math.max(names[index].width, lost[index].width) / 2 / VIEW.unitX;
    return [diagonalFloorPoint([along - half, front]), diagonalFloorPoint([along + half, front])];
  });
  const shadows = slots.filter((slot) => slot.footprint).map((slot) => shadowFootprint(floorProjection, slot.footprint, slot.side));
  const floorOutline = diagonalFloor([...standing, ...nameEnds], shadows.flat(), FLOOR.margin);
  const band = evenCeil(Math.max(...names.map((name, index) => name.height + LABEL.lineGap + lost[index].height)) + FLOOR.labelPadding * 2);

  const place = (project) => {
    const floor = prismFaces(project, floorOutline, -band / unitZ, band / unitZ);
    const frontY = Math.max(...floor.top.map(([, y]) => y));
    const frontLeft = Math.min(...floor.top.filter(([, y]) => y === frontY).map(([x]) => x));
    const cubes = slots.map((slot, index) => {
      const [x] = project([...slot.center, 0]);
      const ice = slot.footprint && {
        faces: extrusionFaces(project, [slot.footprint], 0, slot.side),
        bottom: slot.footprint.map(([u, v]) => project([u, v, 0])),
        back: (() => {
          const [u, v] = slot.footprint.reduce((farthest, point) => (point[0] + point[1] < farthest[0] + farthest[1] ? point : farthest));
          return [project([u, v, 0]), project([u, v, slot.side])];
        })(),
        glint: slot.side >= DETAIL.glintFrom && (() => {
          const s = slot.side, u0 = slot.center[0] - s / 2, v = slot.center[1] + s / 2;
          return [
            [project([u0 + 0.2 * s, v, 0.84 * s]), project([u0 + 0.44 * s, v, 0.6 * s])],
            [project([u0 + 0.32 * s, v, 0.86 * s]), project([u0 + 0.42 * s, v, 0.76 * s])],
          ];
        })(),
        shadow: { cast: castShadow(project, slot.footprint, 0, slot.side), contact: contactShadow(project, slot.footprint, 0, DETAIL.contact) },
      };
      const ghostFaces = extrusionFaces(project, [slot.ghost], 0, ICE.side);
      return {
        x,
        ice,
        pool: slot.pool && extrusionFaces(project, [slot.pool], 0, WATER.thickness),
        ripple: slot.ripple && slot.ripple.map(([u, v]) => project([u, v, WATER.thickness])),
        ghost: index > 0 && periods[index].value < first ? unionParts([ghostFaces.top, ...ghostFaces.sides.map((side) => side.points)])[0][0] : null,
        ghostTop: Math.min(...ghostFaces.top.map(([, y]) => y)),
        name: { textLines: names[index], y: roundCoordinate(frontY + FLOOR.labelPadding) },
        lost: { textLines: lost[index], y: roundCoordinate(frontY + FLOOR.labelPadding + names[index].height + LABEL.lineGap) },
      };
    });
    const valueBottom = Math.min(...cubes.map((cube) => cube.ghostTop)) - LABEL.valueGap;
    cubes.forEach((cube, index) => {
      cube.value = { textLines: values[index], y: roundCoordinate(valueBottom - values[index].height) };
    });

    const keyY = roundCoordinate(frontY + band + KEY.gap);
    const glyph = (build, left) => {
      const draft = build(isometricProjection({ x: 0, y: 0, unitX: VIEW.unitX, unitZ }));
      const points = [draft.top, ...draft.sides.map((side) => side.points)].flat();
      const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y)), maxY = Math.max(...points.map(([, y]) => y));
      const rowHeight = Math.max(maxY - minY, ...keyText.map((text) => text.height));
      const faces = build(isometricProjection({ x: roundCoordinate(left - minX), y: roundCoordinate(keyY + (rowHeight - (maxY - minY)) / 2 - minY), unitX: VIEW.unitX, unitZ }));
      const right = left + Math.max(...points.map(([x]) => x)) - minX;
      return { faces, right, rowHeight };
    };
    const cubeKey = glyph((project) => extrusionFaces(project, [ringSamples([0, 0], KEY.cube, KEY.cube * ICE.freshRounding, WATER.density).map((sample) => sample.point)], 0, KEY.cube), frontLeft);
    const cubeText = { textLines: keyText[0], x: roundCoordinate(cubeKey.right + KEY.glyphGap), y: roundCoordinate(keyY + (cubeKey.rowHeight - keyText[0].height) / 2) };
    const poolSamples = ringSamples([0, 0], 0, 0, WATER.density), poolShares = ringShares(poolSamples);
    const poolKey = glyph((project) => extrusionFaces(project, [poolOutline(poolSamples, poolShares, KEY.pool, 0)], 0, WATER.thickness), cubeText.x + keyText[0].width + KEY.entryGap);
    const poolText = { textLines: keyText[1], x: roundCoordinate(poolKey.right + KEY.glyphGap), y: roundCoordinate(keyY + (poolKey.rowHeight - keyText[1].height) / 2) };
    return { floor, cubes, key: { cube: cubeKey.faces, cubeText, pool: poolKey.faces, poolText, bottom: keyY + Math.max(cubeKey.rowHeight, poolKey.rowHeight) } };
  };

  const extent = (layout) => {
    const points = [
      ...layout.floor.top, ...layout.floor.sides.flatMap((side) => side.points),
      ...layout.cubes.flatMap((cube) => [
        ...(cube.ghost ?? []), ...(cube.ice ? [cube.ice.faces.top, ...cube.ice.faces.sides.map((side) => side.points), cube.ice.shadow.cast].flat() : []),
        ...(cube.pool ? [cube.pool.top, ...cube.pool.sides.map((side) => side.points)].flat() : []),
        [cube.x - cube.value.textLines.width / 2, cube.value.y], [cube.x + cube.value.textLines.width / 2, cube.value.y],
      ]),
      [layout.key.poolText.x + layout.key.poolText.textLines.width, layout.key.bottom],
      [layout.key.cubeText.x + layout.key.cubeText.textLines.width, layout.key.bottom],
    ];
    return {
      minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
      minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
    };
  };
  const draft = extent(place(isometricProjection({ x: 0, y: 0, unitX: VIEW.unitX, unitZ })));
  const pad = geometry.padding;
  return {
    width: evenCeil(draft.maxX - draft.minX + pad * 2),
    height: evenCeil(draft.maxY - draft.minY + pad * 2),
    ...place(isometricProjection({ x: roundCoordinate(pad - draft.minX), y: roundCoordinate(pad - draft.minY), unitX: VIEW.unitX, unitZ })),
  };
}

const pointsAttribute = (points) => points.map((point) => point.join(",")).join(" ");

function FloorLabels({ cubes }) {
  const { colors } = useTheme();
  return <g>{cubes.map((cube, index) => <g key={index}>
    <TextLines textLines={cube.name.textLines} x={cube.x} y={cube.name.y} anchor="middle" textColor={colors.strong} />
    <TextLines textLines={cube.lost.textLines} x={cube.x} y={cube.lost.y} anchor="middle" textColor={colors.muted} />
  </g>)}</g>;
}

export function IceCubesBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const cyan = paletteColor("cyan"), light = theme.mode === "dark" ? colors.strong : colors.surface;
  const ice = mixHex(cyan, colors.surface, ICE.pastel), water = mixHex(cyan, colors.surface, WATER.pastel);
  const hidden = mixHex(ice, colors.strong, DETAIL.hidden);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.floor} color={colors.edge} treatment={paint} labels={{ left: <FloorLabels cubes={layout.cubes} /> }} />
    {layout.cubes.map((cube, index) => cube.pool && <g key={index}>
      <StyleSolid faces={cube.pool} color={water} treatment={paint} />
      <polygon points={pointsAttribute(cube.ripple)} fill="none" stroke={light} strokeOpacity={0.6} strokeWidth={1} />
    </g>)}
    {layout.cubes.map((cube, index) => cube.ice && <SolidShadow key={index} kind="cast" points={cube.ice.shadow.cast} />)}
    {layout.cubes.map((cube, index) => cube.ice && <SolidShadow key={index} kind="contact" points={cube.ice.shadow.contact} />)}
    {layout.cubes.map((cube, index) => cube.ghost && <polygon key={index} points={pointsAttribute(cube.ghost)} fill="none" stroke={colors.line} strokeWidth={1} strokeDasharray="4 3" />)}
    {layout.cubes.map((cube, index) => cube.ice && <g key={index}>
      <StyleSolid faces={cube.ice.faces} color={ice} treatment={paint} />
      <polygon points={pointsAttribute(cube.ice.bottom)} fill="none" stroke={hidden} strokeOpacity={DETAIL.hiddenOpacity} strokeWidth={1} />
      <line x1={cube.ice.back[0][0]} y1={cube.ice.back[0][1]} x2={cube.ice.back[1][0]} y2={cube.ice.back[1][1]} stroke={hidden} strokeOpacity={DETAIL.hiddenOpacity} strokeWidth={1} />
      {cube.ice.glint && cube.ice.glint.map(([[x1, y1], [x2, y2]], at) => <line key={at} x1={x1} y1={y1} x2={x2} y2={y2} stroke={light} strokeOpacity={DETAIL.glintOpacity} strokeWidth={DETAIL.glintWidth} strokeLinecap="round" />)}
    </g>)}
    {layout.cubes.map((cube, index) => <TextLines key={index} textLines={cube.value.textLines} x={cube.x} y={cube.value.y} anchor="middle" textColor={colors.strong} />)}
    <StyleSolid faces={layout.key.cube} color={ice} treatment={paint} />
    <TextLines textLines={layout.key.cubeText.textLines} x={layout.key.cubeText.x} y={layout.key.cubeText.y} textColor={colors.muted} />
    <StyleSolid faces={layout.key.pool} color={water} treatment={paint} />
    <TextLines textLines={layout.key.poolText.textLines} x={layout.key.poolText.x} y={layout.key.poolText.y} textColor={colors.muted} />
  </g>;
}
