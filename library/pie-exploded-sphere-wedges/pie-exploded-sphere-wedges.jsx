import React from "react";
import {
  englishLabels,
  Callout, SOLID_FACE_RADIUS, SolidShadow, StyleShape, TYPE_SCALE, TextLines, amountFormatter, contactShadow, evenCeil, floorCirclePoint, interiorLabelPoint,
  isometricProjection, markerExtent, measureCallout, measureLines, pieSlices, prismFaceFills, roundCoordinate, roundedPolygonPath, scopedId, seriesColors,
  shareTexts, spreadLabels, styleGeometry, styleText, sumAmounts, useTheme, visibleParts,
} from "svgdiagram-ai/kit";

// The percentage of the whole one wedge may take: below min its cut faces close into a sliver, above max the wedge is no
// longer convex and cannot be pulled apart cleanly.
export const WEDGE_PERCENT = Object.freeze({ min: 5, max: 50 });
// The camera looks down on the sphere from elevation degrees above the horizon, so the top pole and the cut faces show.
const VIEW = Object.freeze({ elevation: 40 });
// The sphere: its radius, how far each wedge is pulled out from the axis along its middle, the angle step its curved
// skin and cut faces are sampled at (degrees), and the contact shadow under each wedge: its plan cut to contactReach of
// the radius, grown by spread.
const SPHERE = Object.freeze({ radius: 150, pull: 54, step: 7.5, contactReach: 0.62, spread: 3 });
// The sphere turns at most reach degrees, in whole degrees, from its largest wedge standing at the back.
const TURN = Object.freeze({ reach: 40 });
// The shared light comes from above the front-left of the floor (floor angle, elevation degrees); the skin is brightest
// where it faces the light and darkens toward the far side, reach radii from that point, as [offset, role, opacity].
const SHADE = Object.freeze({ angle: 225, elevation: 50, reach: 1.9, stops: [[0, "surface", 0.42], [0.3, "surface", 0.08], [0.55, "strong", 0], [1, "strong", 0.3]] });
// Callouts stand gap px outside the sphere in a column on each side, between px apart, wrapped to maxWidth.
const LABEL = Object.freeze({ gap: 40, between: 12, maxWidth: 176, wordCap: 350, marker: "sm", inkGutter: 8 });
// The note under the sphere sits gap px below its shadow.
const NOTE = Object.freeze({ gap: 16 });

const radians = (degrees) => (degrees * Math.PI) / 180;
const elevation = radians(VIEW.elevation);

// The polar angle (from the top pole) where the skin at floor angle alpha turns away from the viewer.
const horizon = (alpha) => Math.atan2(Math.sin(elevation), Math.cos(radians(alpha)) * Math.cos(elevation));

// The sampled polar angles of a meridian from the top pole down to limit, the limit included.
function meridianAngles(limit) {
  const step = radians(SPHERE.step), angles = [];
  for (let index = 0; index * step < limit - 1e-9; index += 1) angles.push(index * step);
  return [...angles, limit];
}

// The floor angles strictly between start and end on the sampling grid.
function innerAngles(start, end) {
  const angles = [];
  for (let index = Math.floor(start / SPHERE.step) + 1; index * SPHERE.step < end; index += 1) angles.push(index * SPHERE.step);
  return angles;
}

// The wedge's floor plan, a sector from its pulled-out center, as [u, v] points.
function planSector(center, reach, start, end) {
  return [center, ...[start, ...innerAngles(start, end), end].map((alpha) => floorCirclePoint(center, reach, alpha))];
}

// One wedge of the sphere between floor angles start and end, pulled out along its middle: the visible part of its curved
// skin (bounded by its two meridians and the horizon), each cut face that turns toward the viewer, and its contact shadow.
// Skin and cut faces share their meridian points, so they meet edge to edge.
function wedgeSolid(project, { start, end, middle }, index) {
  const radius = SPHERE.radius, center = floorCirclePoint([0, 0], SPHERE.pull, middle);
  const at = (alpha, theta) => project([...floorCirclePoint(center, radius * Math.sin(theta), alpha), radius * Math.cos(theta)]);
  const fullMeridian = (alpha) => [...new Set([...meridianAngles(Math.PI), horizon(alpha)])].sort((a, b) => a - b);
  const skin = [
    ...meridianAngles(horizon(start)).map((theta) => at(start, theta)),
    ...innerAngles(start, end).map((alpha) => at(alpha, horizon(alpha))),
    ...meridianAngles(horizon(end)).slice(1).reverse().map((theta) => at(end, theta)),
  ];
  // A cut at the wedge's start faces counter-clockwise, at its end clockwise; it faces the viewer on the left or right
  // half of the floor, and shades like a box's left face when it turns toward +v.
  const cuts = [
    { alpha: start, visible: Math.sin(radians(start)) < -1e-9, facing: Math.cos(radians(start)) >= 0 ? "left" : "right" },
    { alpha: end, visible: Math.sin(radians(end)) > 1e-9, facing: Math.cos(radians(end)) <= 0 ? "left" : "right" },
  ].filter(({ visible }) => visible).map(({ alpha, facing }) => ({ facing, points: fullMeridian(alpha).map((theta) => at(alpha, theta)) }));
  const halfAngle = radians(end - start) / 2;
  const centroid = SPHERE.pull + ((3 * Math.PI * radius) / 16) * (Math.sin(halfAngle) / halfAngle);
  return {
    index, skin, cuts, nearness: -Math.cos(radians(middle)) * centroid,
    highlight: project([...floorCirclePoint(center, radius * Math.cos(radians(SHADE.elevation)), SHADE.angle), radius * Math.sin(radians(SHADE.elevation))]),
    contact: contactShadow(project, planSector(center, radius * SPHERE.contactReach, start, end), -radius, SPHERE.spread),
  };
}

// How far the sphere turns: its largest wedge near the back, its cut faces open toward the viewer and the smaller wedges
// forward where nothing hides them, turned within TURN.reach degrees of that so no cut stands edge-on to the viewer
// (at the back or front of the floor), where it would show neither of its faces.
function sphereTurn(values) {
  const slices = pieSlices(values), largest = slices[values.indexOf(Math.max(...values))].middle;
  const edgeOn = (turn) => Math.min(...slices.map(({ start }) => {
    const angle = ((((start + turn) % 180) + 180) % 180);
    return Math.min(angle, 180 - angle);
  }));
  const turns = Array.from({ length: TURN.reach * 2 + 1 }, (_, step) => step - TURN.reach).sort((a, b) => Math.abs(a) - Math.abs(b) || a - b);
  return turns.reduce((best, turn) => (edgeOn(turn - largest) > edgeOn(best - largest) + 1e-9 ? turn : best)) - largest;
}

export function layoutExplodedSphere({ segments, prefix = "", suffix = "" }, measureText, options = {}, localize = englishLabels) {
  const values = segments.map(({ value }) => value), total = sumAmounts(values);
  const format = amountFormatter([...values, total], { prefix, suffix }, localize.language), shares = shareTexts(values, localize.language);
  const project = isometricProjection({ x: 0, y: 0, unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * Math.sin(elevation), unitZ: Math.cos(elevation) });
  const wedges = pieSlices(values, { start: sphereTurn(values) }).map(wedgeSolid.bind(null, project));
  const painted = [...wedges].sort((a, b) => a.nearness - b.nearness);
  const faces = (wedge) => [wedge.skin, ...wedge.cuts.map(({ points: cut }) => cut)];
  const points = wedges.flatMap((wedge) => [...faces(wedge).flat(), ...wedge.contact]);
  const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  const solid = { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };

  const style = styleText(options);
  // Each leader meets its wedge where nearer wedges leave it in view: on its skin when there is room for the marker,
  // otherwise on its roomiest visible face.
  const room = markerExtent(LABEL.marker) * 2;
  const entries = wedges.map((wedge) => {
    const covers = painted.slice(painted.indexOf(wedge) + 1).flatMap(faces);
    const [skin, ...cuts] = faces(wedge).map((face) => visibleParts(face, covers));
    const skinPoint = skin.length ? interiorLabelPoint(skin) : null;
    const anchor = skinPoint && skinPoint.clearance >= room ? skinPoint : interiorLabelPoint([...skin, ...cuts.flat()]);
    const description = suffix === "%" ? format(values[wedge.index]) : `${format(values[wedge.index])} · ${shares[wedge.index]}`;
    const callout = measureCallout({ title: segments[wedge.index].label, description }, { maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText, style });
    return { index: wedge.index, anchor, side: anchor.x < 0 ? "left" : "right", callout };
  });
  const placed = [];
  for (const side of ["left", "right"]) {
    const members = entries.filter((entry) => entry.side === side);
    const tops = spreadLabels(members.map(({ anchor, callout }) => ({ center: anchor.y - callout.lineY + callout.height / 2, height: callout.height })), { top: solid.top, gap: LABEL.between });
    members.forEach((entry, position) => placed.push({ ...entry, x: roundCoordinate(side === "left" ? solid.left - LABEL.gap : solid.right + LABEL.gap), y: tops[position] }));
  }
  placed.sort((a, b) => a.index - b.index);

  const exactness = localize("Each wedge's angle is its exact share");
  const note = measureLines([suffix === "%" ? exactness : localize("Total {0} · {1}", [format(total), exactness.toLocaleLowerCase(localize.language ?? "en")])], { measureText, style: TYPE_SCALE.small });
  const noteY = roundCoordinate(solid.bottom + NOTE.gap);
  const left = Math.min(solid.left, -note.width / 2, ...placed.map((entry) => (entry.side === "left" ? entry.x - entry.callout.width : entry.x))) - LABEL.inkGutter;
  const right = Math.max(solid.right, note.width / 2, ...placed.map((entry) => (entry.side === "right" ? entry.x + entry.callout.width : entry.x))) + LABEL.inkGutter;
  const top = Math.min(solid.top, ...placed.map((entry) => entry.y));
  const bottom = Math.max(noteY + note.height, ...placed.map((entry) => entry.y + entry.callout.height));
  return {
    width: evenCeil(right - left), height: evenCeil(bottom - top), shiftX: roundCoordinate(-left), shiftY: roundCoordinate(-top),
    wedges, painted, callouts: placed, note, noteX: roundCoordinate(-note.width / 2), noteY,
  };
}

// The round light over a wedge's curved skin: a radial falloff from the point facing the light, so every wedge shades as
// part of one sphere. Dark grounds keep the flat faces alone, as solids do.
function SkinShade({ points, highlight }) {
  const theme = useTheme();
  if (theme.mode === "dark") return null;
  const [x, y] = highlight, reach = roundCoordinate(SPHERE.radius * SHADE.reach);
  const id = scopedId("sphere-shade", [x, y, reach, theme.colors.surface, theme.colors.strong]);
  return <g>
    <defs>
      <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={x} cy={y} r={reach}>
        {SHADE.stops.map(([offset, role, opacity]) => <stop key={offset} offset={offset} stopColor={theme.colors[role]} stopOpacity={opacity} />)}
      </radialGradient>
    </defs>
    <path d={roundedPolygonPath(points, SOLID_FACE_RADIUS)} fill={`url(#${id})`} />
  </g>;
}

export function ExplodedSphereBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const fills = seriesColors(layout.wedges.length, { palette: options.palette || colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
    {layout.wedges.map((wedge) => <SolidShadow key={wedge.index} kind="contact" points={wedge.contact} />)}
    {layout.painted.map((wedge) => {
      const skin = fills[wedge.index], inside = prismFaceFills(prismFaceFills(skin, theme).right, theme);
      return <g key={wedge.index}>
        <StyleShape points={wedge.skin} color={skin} treatment={paint} radius={SOLID_FACE_RADIUS} />
        <SkinShade points={wedge.skin} highlight={wedge.highlight} />
        {wedge.cuts.map((cut, position) => <StyleShape key={position} points={cut.points} color={inside[cut.facing]} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />)}
      </g>;
    })}
    {layout.callouts.map((entry) => (
      <Callout key={entry.index} callout={entry.callout} x={entry.x} y={entry.y} side={entry.side} anchorX={entry.anchor.x} anchorY={entry.anchor.y} marker={{ size: LABEL.marker }} color={fills[entry.index]} />
    ))}
    <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteY} textColor={colors.muted} />
  </g>;
}
