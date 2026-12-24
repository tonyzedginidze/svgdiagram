import React from "react";
import {
  englishLabels,
  Connector, LINE_WIDTHS, Marker, SolidShadow, TYPE_SCALE, TextLines, accentShade, amountFormatter, contactShadow, evenCeil, extrudedWalls, extrusionFaces, markerExtent, mixHex,
  offsetBand, prismFaceFills, roundCoordinate, scopedId, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Page pixels one unit of ribbon width moves: across to the left and up, so the ribbon's far edge recedes up and left.
const VIEW = Object.freeze({ across: 0.56, up: 0.44 });
// The ribbon is width wide and thickness thick. It lies flat for lead, climbs over rise to each crest and falls over
// fall to the next trough, its fall curling forward by curl of the fall's length and tucking back under; after the last
// crest it runs level for plateau into an arrowhead head long, whose barbs reach barb past the ribbon's edges. Its
// centerline is sampled about every step pixels.
const RIBBON = Object.freeze({ width: 64, thickness: 8, lead: 34, rise: 112, fall: 58, curl: 0.24, plateau: 46, head: 64, barb: 20, step: 3 });
// The largest value's crest stands plotHeight above the floor.
const PLOT = Object.freeze({ plotHeight: 190 });
// The inner face mixes this far toward the shade role, so it reads as the ribbon's underside.
const INNER = Object.freeze({ shade: 0.3 });
// Contact shadows reach spread past the ribbon where it rests on the floor, along trough either side of a trough.
const CONTACT = Object.freeze({ spread: 3, trough: 12 });
// The floor reaches margin past the ribbon on every side.
const FLOOR = Object.freeze({ margin: 18 });
// Each face is stroked this wide in its own paint, so neighbouring faces meet without a hairline gap.
const SEAM = 1;
// Each milestone's label column is width wide, gap above the ribbon's top; its lines stack lineGap apart, and its
// leader stops leaderGap short of the label.
const LABEL = Object.freeze({ width: 150, gap: 18, lineGap: 3, leaderGap: 6, marker: "sm" });
// The scale note is width wide, gap below the floor, lineGap under its heading.
const NOTE = Object.freeze({ width: 360, gap: 16, lineGap: 2 });

const easeIn = (t) => (1 - Math.cos(Math.PI * t)) / 2;

// The ribbon's centerline in [s, z], s forward and z up: flat on the floor, then for every crest a rise eased from the
// trough to the crest's height and a fall that curls forward past the crest, tucks back under it and meets the next
// trough level; the last crest runs on level into the arrowhead. Returns the samples and each crest's s.
function centerline(heights, rise) {
  const half = RIBBON.thickness / 2, points = [[0, half], [RIBBON.lead, half]], crests = [];
  const curl = RIBBON.curl * RIBBON.fall;
  const sweep = (run, rise, at) => {
    const steps = Math.ceil(Math.max(run, Math.abs(rise) * 1.6) / RIBBON.step);
    for (let step = 1; step <= steps; step++) points.push(at(step / steps));
  };
  let s = RIBBON.lead;
  heights.forEach((height, index) => {
    const top = height - half, start = s;
    sweep(rise, top - half, (t) => [start + rise * t, half + (top - half) * easeIn(t)]);
    s += rise;
    crests.push(s);
    if (index === heights.length - 1) {
      points.push([s + RIBBON.plateau, top]);
      s += RIBBON.plateau;
      return;
    }
    const crest = s;
    sweep(RIBBON.fall, top - half, (t) => [crest + RIBBON.fall * t + curl * Math.sin(2 * Math.PI * t), top - (top - half) * easeIn(t)]);
    s += RIBBON.fall;
  });
  return { points, crests, end: s };
}

const pointKey = ([x, y]) => `${x},${y}`;

// The outward [s, z] normal of each edge of a ring (from point i to i + 1), unit length.
function ringNormals(ring) {
  const area = ring.reduce((sum, [u, v], index) => {
    const [nextU, nextV] = ring[(index + 1) % ring.length];
    return sum + u * nextV - nextU * v;
  }, 0);
  const sign = Math.sign(area);
  return ring.map(([u, v], index) => {
    const [nextU, nextV] = ring[(index + 1) % ring.length];
    const normal = [sign * (nextV - v), -sign * (nextU - u)], length = Math.hypot(...normal);
    return [normal[0] / length, normal[1] / length];
  });
}

// The ring indices a projected face's points start with: the run of the ring it was extruded from.
function runIndices(points, indexOf) {
  const indices = [];
  for (const point of points) {
    const index = indexOf.get(pointKey(point));
    if (index === undefined) break;
    indices.push(index);
  }
  return indices;
}

export function layoutRollingRibbon({ milestones, valueLabel, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const values = milestones.map((milestone) => milestone.value), top = Math.max(...values);
  const format = amountFormatter(values, { prefix, suffix }, localize.language);
  const line = (text, textStyle) => wrapLines(text, { style: textStyle, maxWidth: LABEL.width, wordCap: Infinity, measureText });
  const texts = milestones.map((milestone) => {
    const parts = [line(milestone.date, TYPE_SCALE.smallStrong), line(milestone.title, style.title), line(format(milestone.value), TYPE_SCALE.bodyStrong), line(milestone.description, TYPE_SCALE.small)];
    return { parts, height: parts.reduce((sum, part) => sum + part.height, 0) + LABEL.lineGap * (parts.length - 1) };
  });
  const labelHeight = Math.max(...texts.map((text) => text.height));
  const noteHeading = wrapLines(valueLabel, { style: TYPE_SCALE.smallStrong, maxWidth: NOTE.width, measureText });
  const noteText = wrapLines(localize("Crest height to scale from 0 at the floor to {0}. Even spacing shows order only.", [format(top)]), { style: TYPE_SCALE.small, maxWidth: NOTE.width, measureText });

  const { width, thickness } = RIBBON, half = thickness / 2;
  const heights = values.map((value) => (value / top) * PLOT.plotHeight);
  const widest = Math.max(...texts.flatMap(({ parts }) => parts.map(({ width }) => width)));
  const rise = Math.max(RIBBON.rise, Math.ceil(widest + LABEL.gap - RIBBON.fall));
  const spine = centerline(heights, rise);
  const band = offsetBand(spine.points.map(([s, z]) => [s, -z]), half);
  const outer = band.left.map(([s, y]) => [s, -y]), inner = band.right.map(([s, y]) => [s, -y]);
  const ring = [...outer, ...[...inner].reverse()];
  const normals = ringNormals(ring);
  // Each ring edge's material: the outer face, the inner face, or a cut end of the ribbon.
  const material = ring.map((_, index) => index < outer.length - 1 ? "outer" : index >= outer.length && index < ring.length - 1 ? "inner" : "cap");
  const headStart = spine.end, tip = headStart + RIBBON.head, lastHeight = heights.at(-1);

  const sceneAt = (origin) => {
    // [s, u, z]: s forward, u across the ribbon away from the viewer, z up.
    const page = ([s, u, z]) => [roundCoordinate(origin.x + s - VIEW.across * u), roundCoordinate(origin.y - z - VIEW.up * u)];
    // The ribbon as an extrusion of its cross-section ring toward the viewer: w runs from the far edge (0) to the near (width).
    const ribbonAt = ([s, z, w]) => page([s, width - w, z]);
    const faces = extrusionFaces(ribbonAt, [ring], 0, width);
    const indexOf = new Map(ring.map((point, index) => [pointKey(ribbonAt([...point, 0])), index]));
    const sides = faces.sides.map((side) => ({ points: side.points, indices: runIndices(side.points, indexOf) })).filter((side) => side.indices.length >= 2);

    const headRing = [[headStart, 0], [headStart, -RIBBON.barb], [tip, width / 2], [headStart, width + RIBBON.barb], [headStart, width]];
    const headTop = headRing.map(([s, u]) => page([s, u, lastHeight]));
    const headIndexOf = new Map(headTop.map((point, index) => [pointKey(point), index]));
    const headNormals = ringNormals(headRing);
    const headWalls = extrudedWalls(headTop, [0, thickness], { cuts: [headRing.length - 1] }).map((wall) => {
      const [index] = runIndices(wall.points, headIndexOf);
      return { points: wall.points, cut: headNormals[index][0] < 0 };
    });

    const troughs = spine.crests.slice(0, -1).map((crest) => crest + RIBBON.fall);
    const shadows = [[0, RIBBON.lead], ...troughs.map((trough) => [trough - CONTACT.trough, trough + CONTACT.trough])]
      .map(([from, to]) => contactShadow(page, [[from, 0], [to, 0], [to, width], [from, width]], 0, CONTACT.spread));

    const floor = [[-FLOOR.margin, -FLOOR.margin], [tip + FLOOR.margin, -FLOOR.margin], [tip + FLOOR.margin, width + FLOOR.margin], [-FLOOR.margin, width + FLOOR.margin]].map(([s, u]) => page([s, u, 0]));
    const scene = [floor, ...sides.map((side) => side.points), faces.top, headTop, ...headWalls.map((wall) => wall.points), ...shadows];
    const sceneTop = Math.min(...scene.flat().map(([, y]) => y)), sceneBottom = Math.max(...scene.flat().map(([, y]) => y));
    const labelTop = roundCoordinate(sceneTop - LABEL.gap - labelHeight);
    const extent = markerExtent(LABEL.marker);
    const labels = spine.crests.map((crest, index) => {
      const [x, y] = page([crest, width / 2, heights[index]]);
      return { index, text: texts[index], x, reach: Math.max(...texts[index].parts.map((part) => part.width)) / 2, y: labelTop, marker: { x, y }, leader: { from: roundCoordinate(labelTop + texts[index].height + LABEL.leaderGap), to: roundCoordinate(y - extent) } };
    });
    const sceneLeft = Math.min(...scene.flat().map(([x]) => x));
    const note = { heading: noteHeading, text: noteText, x: roundCoordinate(sceneLeft), y: roundCoordinate(sceneBottom + NOTE.gap) };
    note.textY = roundCoordinate(note.y + noteHeading.height + NOTE.lineGap);
    const xs = [...scene.flat().map(([x]) => x), ...labels.flatMap((label) => [label.x - label.reach, label.x + label.reach]), note.x + Math.max(noteHeading.width, noteText.width)];
    const bounds = { left: Math.min(...xs), right: Math.max(...xs), top: labelTop, bottom: note.textY + noteText.height };
    return { floor, sides, nearWall: faces.top, headTop, headWalls, shadows, labels, note, gradientAxis: gradientAxis(), bounds };
  };

  const draft = sceneAt({ x: 0, y: 0 });
  const scene = sceneAt({ x: padding - draft.bounds.left, y: padding - draft.bounds.top });
  return { ...scene, ring, normals, material, width: evenCeil(scene.bounds.right + padding), height: evenCeil(scene.bounds.bottom + padding) };
}

// The page direction across the ribbon's generators: every line along the ribbon's width keeps one shade, so a face
// shades as a linear gradient along this unit direction.
function gradientAxis() {
  const length = Math.hypot(VIEW.across, VIEW.up);
  return [VIEW.up / length, -VIEW.across / length];
}

// The shade of a face with this outward [s, z] normal: the outer face lit on top, in its base color as it turns back
// toward the viewer and shaded as it turns forward; the inner face the same, deepened toward the shade role.
function faceShade(fills, shadeRole, materialName, [ns]) {
  if (materialName === "cap") return fills.left;
  const outer = ns <= 0 ? mixHex(fills.top, fills.left, Math.min(1, -ns)) : mixHex(fills.top, fills.right, Math.min(1, ns));
  return materialName === "inner" ? mixHex(outer, shadeRole, INNER.shade) : outer;
}

// One visible run of the ribbon's surface, shaded along the page across its generators: a stop at every sample of the
// run, a hard step where it turns from one material to another.
function RibbonSide({ side, layout, fills, shadeRole, flat }) {
  const { ring, normals, material, gradientAxis: [gx, gy] } = layout;
  const edges = side.indices.slice(0, -1);
  const colorOf = (edge, toward) => {
    const neighbor = toward === undefined || material[toward] !== material[edge] ? normals[edge] : [(normals[edge][0] + normals[toward][0]) / 2, (normals[edge][1] + normals[toward][1]) / 2];
    return faceShade(fills, shadeRole, material[edge], neighbor);
  };
  const along = (index) => {
    const [x, y] = side.points[side.indices.indexOf(index)];
    return x * gx + y * gy;
  };
  const stops = edges.flatMap((edge, position) => {
    const previous = edges[position - 1], next = edges[position + 1];
    const start = { at: along(side.indices[position]), color: colorOf(edge, previous) };
    const end = next === undefined ? [{ at: along(side.indices[position + 1]), color: colorOf(edge) }] : [];
    return previous !== undefined && material[previous] !== material[edge] ? [{ at: start.at, color: colorOf(previous) }, start, ...end] : [start, ...end];
  });
  const path = `M${side.points.map((point) => point.join(" ")).join("L")}Z`;
  if (flat) return <SeamedPath d={path} paint={stops[Math.floor(stops.length / 2)].color} />;
  const from = Math.min(...stops.map((stop) => stop.at)), to = Math.max(...stops.map((stop) => stop.at));
  if (to - from < 0.5) return <SeamedPath d={path} paint={stops[0].color} />;
  const kept = stops.filter((stop, index) => index === 0 || index === stops.length - 1 || stop.color !== stops[index - 1].color || stop.color !== stops[index + 1].color);
  const id = scopedId("ribbon-side", [path, ...kept.map((stop) => stop.color)]);
  return <g>
    <defs>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={roundCoordinate(gx * from)} y1={roundCoordinate(gy * from)} x2={roundCoordinate(gx * to)} y2={roundCoordinate(gy * to)}>
        {kept.map((stop, index) => <stop key={index} offset={roundCoordinate((stop.at - from) / (to - from))} stopColor={stop.color} />)}
      </linearGradient>
    </defs>
    <SeamedPath d={path} paint={`url(#${id})`} />
  </g>;
}

const polygonPath = (points) => `M${points.map((point) => point.join(" ")).join("L")}Z`;

const SeamedPath = ({ d, paint }) => <path d={d} fill={paint} stroke={paint} strokeWidth={SEAM} strokeLinejoin="round" />;

export function RollingRibbonBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const fills = prismFaceFills(accent, theme);
  const shadeRole = theme.mode === "dark" ? theme.colors.surface : theme.colors.strong;
  const flat = theme.mode === "dark";
  const ink = accentShade(accent, theme);
  return <g>
    <path d={polygonPath(layout.floor)} fill={theme.colors.soft} stroke={theme.colors.edge} strokeWidth={LINE_WIDTHS.hairline} strokeLinejoin="round" />
    {layout.shadows.map((points, index) => <SolidShadow key={index} points={points} kind="contact" />)}
    {layout.sides.map((side, index) => <RibbonSide key={index} side={side} layout={layout} fills={fills} shadeRole={shadeRole} flat={flat} />)}
    <SeamedPath d={polygonPath(layout.nearWall)} paint={fills.right} />
    {layout.headWalls.map((wall, index) => <SeamedPath key={index} d={polygonPath(wall.points)} paint={wall.cut ? fills.left : fills.right} />)}
    <SeamedPath d={polygonPath(layout.headTop)} paint={fills.top} />
    {layout.labels.map((label) => {
      const [date, title, value, description] = label.text.parts;
      let y = label.y;
      const place = (part) => {
        const at = y;
        y += part.height + LABEL.lineGap;
        return at;
      };
      return <g key={label.index}>
        <Connector x1={label.x} y1={label.leader.from} x2={label.x} y2={label.leader.to} lineWidth={LINE_WIDTHS.hairline} />
        <Marker x={label.marker.x} y={label.marker.y} size={LABEL.marker} color={accent} />
        <TextLines textLines={date} x={label.x} y={place(date)} anchor="middle" textColor={ink} />
        <TextLines textLines={title} x={label.x} y={place(title)} anchor="middle" textColor={theme.colors.strong} />
        <TextLines textLines={value} x={label.x} y={place(value)} anchor="middle" textColor={ink} />
        <TextLines textLines={description} x={label.x} y={place(description)} anchor="middle" textColor={theme.colors.muted} />
      </g>;
    })}
    <TextLines textLines={layout.note.heading} x={layout.note.x} y={layout.note.y} textColor={theme.colors.strong} />
    <TextLines textLines={layout.note.text} x={layout.note.x} y={layout.note.textY} textColor={theme.colors.muted} />
  </g>;
}
