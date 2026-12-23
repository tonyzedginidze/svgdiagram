import React from "react";
import {
  Badge, BADGE_SIZES, Connector, Marker, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, markerExtent, mixHex, roundCoordinate, roundedPolygonPath, scopedId, seededRandom,
  spreadLabels, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The massif is halfWidth either side of center at its foot; each level takes stratum px of altitude. The summit stands
// apexShift of halfWidth left of center.
const MOUNTAIN = Object.freeze({ halfWidth: 236, stratum: 92, apexShift: -0.05 });
// Flank profiles as [altitude, reach]: altitude from foot (0) to summit (1), reach the fraction of the way from the summit
// out to the foot's corner. Flat runs are the shoulders that make it a massif rather than a pyramid.
const LEFT_FLANK = Object.freeze([[0, 1], [0.15, 0.88], [0.3, 0.82], [0.44, 0.62], [0.58, 0.53], [0.76, 0.28], [0.9, 0.12], [1, 0]]);
const RIGHT_FLANK = Object.freeze([[0, 1], [0.2, 0.82], [0.36, 0.68], [0.52, 0.62], [0.66, 0.37], [0.82, 0.2], [1, 0]]);
// The ridge winds from the summit down to the foot as [altitude, offset]: offset in halfWidth right of the summit.
const RIDGE = Object.freeze([[0, 0.26], [0.22, 0.2], [0.42, 0.17], [0.6, 0.11], [0.8, 0.05], [1, 0]]);
// Facets: each stratum splits into rows mesh rows; a row places a vertex every cell px along each flank, jittered by
// jitter of a step across and rowJitter px up or down (seamRise on a stratum seam, none at the foot). Vertices rise toward
// the ridge by up to relief px, varied by spread, and each facet's lightness follows its facing to the light (upper left,
// toward the viewer): 0.5 at facing ref, moving by slope.
const FACET = Object.freeze({ rows: 2, cell: 46, jitter: 0.3, rowJitter: 10, seamRise: 5, relief: 130, spread: 0.4, seed: 17, light: [-0.62, -0.5, 0.6], ref: 0.47, slope: 1.05 });
// Rock mixes the accent toward the surface from shade to lit with lightness, paling by rise with altitude; low shaded
// rock deepens by deep toward ink. The top stratum is snow, mixed from snowShade to snowLit.
const TONE = Object.freeze({ shade: 0.02, lit: 0.44, rise: 0.24, deep: 0.36, snowShade: 0.56, snowLit: 0.88 });
// Seams open width px of the panel between strata.
const SEAM = Object.freeze({ width: 3 });
// The ground strip under the foot reaches overhang px past each corner.
const GROUND = Object.freeze({ overhang: 26, height: 6 });
// The pennant flies from a pole rising above the summit by its cloth plus below px; its cloth holds the goal with pad px
// around the text and a notch px swallowtail.
const PENNANT = Object.freeze({ below: 22, padX: 12, padY: 8, notch: 14, text: 220, wordCap: 260, radius: 3, pole: 2 });
// Labels stand gap px beyond the foot's corners; the top stratum's anchor sits topAnchor of its altitude above its seam,
// where the peak is still wide enough for its badge with badgeRoom px to spare.
const CALLOUT = Object.freeze({ gap: 44, text: 200, wordCap: 300, lineGap: 4, spread: 16, marker: "sm", textGap: 8, topAnchor: 0.34, badgeRoom: 14 });
const BADGE = "md";
const NOTE = Object.freeze({ text: "Schematic shape", gap: 10 });

const pointsPath = (points, close = true) => `M${points.map((point) => [point.x, point.y].map(roundCoordinate).join(" ")).join("L")}${close ? "Z" : ""}`;

function profileAt(profile, altitude) {
  const index = profile.findIndex(([at], position) => position > 0 && altitude <= at);
  const [a0, r0] = profile[index - 1], [a1, r1] = profile[index];
  return r0 + (r1 - r0) * (altitude - a0) / (a1 - a0);
}

function massifShape(levelCount, cx, baseY) {
  const half = MOUNTAIN.halfWidth, height = levelCount * MOUNTAIN.stratum;
  const apex = { x: cx + MOUNTAIN.apexShift * half, y: baseY - height };
  const altitudeOf = (y) => Math.min(1, Math.max(0, (baseY - y) / height));
  return {
    apex, height,
    yAt: (altitude) => baseY - altitude * height,
    left: (y) => apex.x + (cx - half - apex.x) * profileAt(LEFT_FLANK, altitudeOf(y)),
    right: (y) => apex.x + (cx + half - apex.x) * profileAt(RIGHT_FLANK, altitudeOf(y)),
    ridge: (y) => apex.x + half * profileAt(RIDGE, altitudeOf(y)),
  };
}

// One mesh row: its vertices along the lit flank (left edge to ridge) and the shaded flank (ridge to right edge), the
// ridge vertex shared by both.
function meshRow(shape, y0, jitterY, random) {
  const vertexAt = (place, z) => {
    const y = y0 + (random() * 2 - 1) * jitterY;
    const left = shape.left(y), ridge = shape.ridge(y), right = shape.right(y);
    return { x: place({ left, ridge, right }), y, z };
  };
  const relief = () => FACET.relief * (1 - FACET.spread / 2 + random() * FACET.spread);
  // Interior vertices from one end of a flank to the other; height rises with along on the lit flank, falls on the shaded.
  const flankVertices = (from, to, rising) => {
    const count = Math.max(1, Math.round(Math.abs(to(y0) - from(y0)) / FACET.cell));
    return Array.from({ length: count - 1 }, (_, step) => {
      const along = (step + 1 + (random() * 2 - 1) * FACET.jitter) / count;
      return vertexAt((edges) => edges[from.key] + (edges[to.key] - edges[from.key]) * along, relief() * (rising ? along : 1 - along));
    });
  };
  const edge = (key) => Object.assign((y) => shape[key](y), { key });
  const leftEdge = vertexAt(({ left }) => left, 0);
  const lit = flankVertices(edge("left"), edge("ridge"), true);
  const ridge = vertexAt(({ ridge: x }) => x, FACET.relief);
  const shade = flankVertices(edge("ridge"), edge("right"), false);
  const rightEdge = vertexAt(({ right }) => right, 0);
  return { lit: [leftEdge, ...lit, ridge], shade: [ridge, ...shade, rightEdge] };
}

// Triangles joining a lower and an upper run of vertices, advancing along whichever run's next vertex comes first.
function stripTriangles(lower, upper) {
  const along = (run) => (run.length === 1 ? [0.5] : run.map((vertex) => (vertex.x - run[0].x) / (run.at(-1).x - run[0].x)));
  const a = along(lower), b = along(upper), triangles = [];
  let i = 0, j = 0;
  while (i < lower.length - 1 || j < upper.length - 1) {
    if (j === upper.length - 1 || (i < lower.length - 1 && a[i + 1] <= b[j + 1])) {
      triangles.push([lower[i], lower[i + 1], upper[j]]);
      i += 1;
    } else {
      triangles.push([lower[i], upper[j + 1], upper[j]]);
      j += 1;
    }
  }
  return triangles;
}

function facetLightness([a, b, c]) {
  const length = Math.hypot(...FACET.light), light = FACET.light.map((part) => part / length);
  const u = [b.x - a.x, b.y - a.y, b.z - a.z], v = [c.x - a.x, c.y - a.y, c.z - a.z];
  const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const size = Math.hypot(...normal) * Math.sign(normal[2]);
  const facing = normal.reduce((sum, part, index) => sum + part / size * light[index], 0);
  return Math.min(1, Math.max(0, 0.5 + (facing - FACET.ref) * FACET.slope));
}

function massifMesh(shape, levelCount, baseY) {
  const random = seededRandom(FACET.seed), rowCount = levelCount * FACET.rows;
  const rows = Array.from({ length: rowCount }, (_, row) => {
    const jitterY = row === 0 ? 0 : row % FACET.rows === 0 ? FACET.seamRise : FACET.rowJitter;
    return meshRow(shape, baseY - row / rowCount * shape.height, jitterY, random);
  });
  const summit = { ...shape.apex, z: FACET.relief };
  rows.push({ lit: [summit], shade: [summit] });
  const facets = rows.slice(0, -1).flatMap((row, index) => {
    const upper = rows[index + 1], stratum = Math.floor(index / FACET.rows);
    return [...stripTriangles(row.lit, upper.lit), ...stripTriangles(row.shade, upper.shade)].map((corners) => ({ d: pointsPath(corners), stratum, lightness: facetLightness(corners) }));
  });
  const seams = rows.slice(FACET.rows, -1).filter((_, index) => index % FACET.rows === 0).map((row) => pointsPath([...row.lit, ...row.shade.slice(1)], false));
  const outline = pointsPath([...rows.map((row) => row.lit[0]), ...rows.slice(0, -1).reverse().map((row) => row.shade.at(-1))]);
  return { facets, seams, outline };
}

function pennantShape(goal, apex, measureText) {
  const text = wrapLines(goal, { style: TYPE_SCALE.bodyStrong, maxWidth: PENNANT.text, wordCap: PENNANT.wordCap, measureText });
  const width = Math.ceil(text.width) + PENNANT.padX * 2 + PENNANT.notch, height = Math.ceil(text.height) + PENNANT.padY * 2;
  const poleTop = apex.y - height - PENNANT.below, left = apex.x + PENNANT.pole / 2, right = left + width;
  const corners = [[left, poleTop], [right, poleTop], [right - PENNANT.notch, poleTop + height / 2], [right, poleTop + height], [left, poleTop + height]]
    .map((point) => point.map(roundCoordinate));
  return { text, textX: roundCoordinate(left + PENNANT.padX), textY: roundCoordinate(poleTop + PENNANT.padY), path: roundedPolygonPath(corners, PENNANT.radius), right, poleTop: roundCoordinate(poleTop) };
}

export function layoutMountainStrata({ goal, levels }, measureText, options, label) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const half = MOUNTAIN.halfWidth, badgeSize = BADGE_SIZES[BADGE].badgeSize, count = levels.length;
  const blocks = levels.map((level) => {
    const title = wrapLines(level.title, { style: style.title, maxWidth: CALLOUT.text, wordCap: CALLOUT.wordCap, measureText });
    const description = wrapLines(level.description, { style: TYPE_SCALE.small, maxWidth: CALLOUT.text, wordCap: CALLOUT.wordCap, measureText });
    return { title, description, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + CALLOUT.lineGap + description.height };
  });
  // The top stratum labels on the left, away from the pennant, and the sides alternate down from it.
  const sideOf = (index) => ((count - 1 - index) % 2 === 0 ? -1 : 1);
  const sideWidth = (side) => Math.max(0, ...blocks.filter((_, index) => sideOf(index) === side).map((block) => block.width));
  const cx = Math.round(padding + sideWidth(-1) + CALLOUT.gap + half);

  const probe = pennantShape(goal, { x: 0, y: 0 }, measureText);
  const apexY = Math.ceil(padding - probe.poleTop);
  const baseY = apexY + count * MOUNTAIN.stratum;
  const shape = massifShape(count, cx, baseY);
  const pennant = pennantShape(goal, shape.apex, measureText);
  const textX = { [-1]: cx - half - CALLOUT.gap, [1]: cx + half + CALLOUT.gap };
  if (pennant.right > textX[1]) throw new Error("The goal pennant reaches the right labels");
  const mesh = massifMesh(shape, count, baseY);

  const strata = levels.map((_, index) => {
    const anchorY = shape.yAt((index + (index === count - 1 ? CALLOUT.topAnchor : 0.5)) / count);
    const left = shape.left(anchorY), right = shape.right(anchorY);
    if (right - left < badgeSize + CALLOUT.badgeRoom * 2) throw new Error(`Stratum ${index} is too narrow for its badge`);
    return { anchorY, left, right };
  });
  const markerReach = markerExtent(CALLOUT.marker);
  const tops = [];
  for (const side of [-1, 1]) {
    const members = strata.map((stratum, index) => ({ stratum, index })).filter(({ index }) => sideOf(index) === side);
    const placed = spreadLabels(members.map(({ stratum, index }) => ({ center: stratum.anchorY, height: blocks[index].height })), { top: padding, gap: CALLOUT.spread });
    members.forEach(({ index }, order) => { tops[index] = placed[order]; });
  }
  const labels = strata.map((stratum, index) => {
    const side = sideOf(index), block = blocks[index], top = tops[index], edgeX = side > 0 ? stratum.right : stratum.left;
    return {
      index, block, anchor: side > 0 ? "start" : "end", textX: roundCoordinate(textX[side]),
      titleY: roundCoordinate(top), descriptionY: roundCoordinate(top + block.title.height + CALLOUT.lineGap), bottom: top + block.height,
      marker: { x: roundCoordinate(edgeX), y: roundCoordinate(stratum.anchorY) },
      leader: { x1: roundCoordinate(edgeX + side * markerReach), y1: roundCoordinate(stratum.anchorY), x2: roundCoordinate(textX[side] - side * CALLOUT.textGap), y2: roundCoordinate(top + block.height / 2) },
    };
  });
  const badges = strata.map((stratum) => ({ x: roundCoordinate((stratum.left + stratum.right) / 2 - badgeSize / 2), y: roundCoordinate(stratum.anchorY - badgeSize / 2) }));

  const note = wrapLines(label(NOTE.text), { style: TYPE_SCALE.small, maxWidth: CALLOUT.text, measureText });
  const noteY = baseY + GROUND.height + NOTE.gap;
  const width = evenCeil(textX[1] + sideWidth(1) + padding);
  const height = evenCeil(Math.max(noteY + note.height, ...labels.map((label) => label.bottom)) + padding);
  return {
    width, height, cx, baseY, count, mesh, labels, badges, pennant, note, noteY: roundCoordinate(noteY),
    apex: { x: roundCoordinate(shape.apex.x), y: roundCoordinate(shape.apex.y) },
    ground: { x: roundCoordinate(cx - half - GROUND.overhang), width: half * 2 + GROUND.overhang * 2 },
    icons: levels.map((level) => level.icon),
  };
}

export function MountainStrataBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const clipId = scopedId("mountain-strata-clip", [layout.width, layout.height, layout.count, layout.cx]);
  const facetFill = (stratum, lightness) => {
    if (stratum === layout.count - 1) return mixHex(accent, colors.surface, TONE.snowShade + (TONE.snowLit - TONE.snowShade) * lightness);
    const altitude = stratum / (layout.count - 1);
    const rock = mixHex(accent, colors.surface, TONE.shade + (TONE.lit - TONE.shade) * lightness + TONE.rise * altitude);
    return mixHex(rock, colors.strong, TONE.deep * (1 - altitude) * (1 - lightness));
  };
  const cloth = accentShade(accent, theme);
  return <g>
    <defs><clipPath id={clipId}><path d={layout.mesh.outline} /></clipPath></defs>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} radius={0} />
    <Surface x={layout.ground.x} y={layout.baseY} width={layout.ground.width} height={GROUND.height} fill={colors.edge} border={false} finish="flat" lift={false} radius={GROUND.height / 2} />
    <g clipPath={`url(#${clipId})`}>
      {layout.mesh.facets.map((facet, index) => {
        const fill = facetFill(facet.stratum, facet.lightness);
        return <path key={index} d={facet.d} fill={fill} stroke={fill} strokeWidth={0.6} strokeLinejoin="round" />;
      })}
      {layout.mesh.seams.map((seam, index) => <path key={index} d={seam} fill="none" stroke={colors.soft} strokeWidth={SEAM.width} strokeLinejoin="round" />)}
    </g>
    <Connector x1={layout.apex.x} y1={layout.apex.y} x2={layout.apex.x} y2={layout.pennant.poleTop} color={colors.strong} lineWidth={PENNANT.pole} />
    <path d={layout.pennant.path} fill={cloth} />
    <TextLines textLines={layout.pennant.text} x={layout.pennant.textX} y={layout.pennant.textY} textColor={textOn(cloth)} />
    {layout.labels.map((label) => <Connector key={label.index} x1={label.leader.x1} y1={label.leader.y1} x2={label.leader.x2} y2={label.leader.y2} route={label.leader.y1 === label.leader.y2 ? "straight" : "elbow"} color={colors.muted} lineWidth={1} />)}
    {layout.badges.map((badge, index) => <Badge key={index} icon={layout.icons[index]} size={BADGE} x={badge.x} y={badge.y} radius="full" color={accent} />)}
    {layout.labels.map((label) => <g key={label.index}>
      <Marker x={label.marker.x} y={label.marker.y} size={CALLOUT.marker} color={accent} />
      <TextLines textLines={label.block.title} x={label.textX} y={label.titleY} anchor={label.anchor} textColor={accentShade(accent, theme)} />
      <TextLines textLines={label.block.description} x={label.textX} y={label.descriptionY} anchor={label.anchor} textColor={colors.muted} />
    </g>)}
    <TextLines textLines={layout.note} x={layout.cx} y={layout.noteY} anchor="middle" textColor={colors.muted} />
  </g>;
}
