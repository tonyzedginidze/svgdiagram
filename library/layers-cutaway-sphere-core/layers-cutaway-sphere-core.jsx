import React from "react";
import {
  Badge, BADGE_SIZES, Connector, LINE_WIDTHS, Marker, SOLID_FACE_RADIUS, SolidShadow, StyleShape, TYPE_SCALE, TextLines, contactShadow, evenCeil, markerExtent,
  measureBadgeLabel, mixHex, prismFaceFills, roundCoordinate, scopedId, seriesColors, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The view: the sphere turns turn° about its vertical axis and tilts tilt° toward the viewer, so the removed octant
// (x, y, z all positive) opens toward the front and its three cut faces all show.
const VIEW = Object.freeze({ turn: -25, tilt: 28 });
// The sphere's radius follows the label stack's height over fill, between minRadius and maxRadius; curves are sampled
// every 90 / quarterSteps degrees on a cut face and 360 / skinSteps around the outline.
const SPHERE = Object.freeze({ fill: 0.62, minRadius: 150, maxRadius: 220, quarterSteps: 24, skinSteps: 96, pastel: 0.08 });
// The skin's light falls from the upper left: a soft highlight at focus fading to a shaded far side (fractions of the
// sphere's box), and a lit rim where the cut meets the skin.
const SKIN = Object.freeze({ focus: [0.32, 0.26], highlight: 0.34, shade: 0.16, rim: 0.75 });
// Floor shadows: a faint cast disc pushed back × radius away from the light, and a tight contact disc under the sphere's
// foot, each reach × radius across and grown by spread, so the darkness gathers where the sphere touches the floor.
const SHADOW = Object.freeze({ cast: { reach: 0.58, back: 0.3 }, contact: { reach: 0.22, back: 0 }, spread: 4, steps: 32 });
// Each layer's marker sits on its band of the cut, kept margin degrees from the face edges and markerGap px clear of the
// next marker; entries gather toward the height of their band halfway across the front wall (idealAngle), outer ones
// higher, so they keep the layers' order; the leader curves to its
// numbered entry, gap px right of the sphere, entries textGap right of their number and gap apart.
const LEADER = Object.freeze({ margin: 10, step: 1, markerGap: 4, idealAngle: 45, gap: 48, marker: "sm", badge: "sm", textGap: 12, entryGap: 16 });
const ENTRY = Object.freeze({ text: 280, wordCap: 320, titleGap: 2 });

const radians = (degrees) => (degrees * Math.PI) / 180;

// Sphere-frame [x, y, z] (y up) to the page around cx, cy.
function sphereProjection(cx, cy) {
  const turnCos = Math.cos(radians(VIEW.turn)), turnSin = Math.sin(radians(VIEW.turn));
  const tiltCos = Math.cos(radians(VIEW.tilt)), tiltSin = Math.sin(radians(VIEW.tilt));
  return ([x, y, z]) => {
    const across = x * turnCos + z * turnSin, toward = z * turnCos - x * turnSin;
    return [roundCoordinate(cx + across), roundCoordinate(cy - (y * tiltCos - toward * tiltSin))];
  };
}

// The three cut faces of the removed octant, each as the point at radius and angle (0–90°) across its quarter disc, and
// the solid face it shades like: the floor is lit as a top, the wall facing the viewer takes the base color, the wall
// facing right is shaded.
const CUT_FACES = Object.freeze([
  { facing: "top", at: (radius, angle) => [radius * Math.cos(radians(angle)), 0, radius * Math.sin(radians(angle))] },
  { facing: "left", at: (radius, angle) => [radius * Math.cos(radians(angle)), radius * Math.sin(radians(angle)), 0] },
  { facing: "right", at: (radius, angle) => [0, radius * Math.sin(radians(angle)), radius * Math.cos(radians(angle))] },
]);

const quarterAngles = () => Array.from({ length: SPHERE.quarterSteps + 1 }, (_, step) => (90 * step) / SPHERE.quarterSteps);

function bandPoints(project, face, inner, outer) {
  const angles = quarterAngles();
  const outerArc = angles.map((angle) => project(face.at(outer, angle)));
  const innerArc = inner > 0 ? [...angles].reverse().map((angle) => project(face.at(inner, angle))) : [project([0, 0, 0])];
  return [...outerArc, ...innerArc];
}

// Where a layer's marker may sit: on its band's centroid radius (two thirds out on the core), down the front wall from
// its top to the floor crease, then across the floor toward the viewer, clear of every face edge.
function anchorCandidates(project, radius) {
  const wall = CUT_FACES.find((face) => face.facing === "left"), floor = CUT_FACES.find((face) => face.facing === "top");
  const candidates = [];
  for (let angle = 90 - LEADER.margin; angle >= LEADER.margin; angle -= LEADER.step) candidates.push(project(wall.at(radius, angle)));
  for (let angle = LEADER.margin; angle <= 90 - LEADER.margin; angle += LEADER.step) candidates.push(project(floor.at(radius, angle)));
  return candidates;
}

// Each layer's marker as level with its entry as its band allows. Inner bands cannot reach as low as outer ones, so
// markers are chosen from the core outward, each at least separation above the one inside it: leaders then leave in
// the entries' order and never run through another marker.
function placeAnchors(candidates, centers, separation) {
  const anchors = [];
  for (let index = candidates.length - 1; index >= 0; index -= 1) {
    const ceiling = index === candidates.length - 1 ? Infinity : anchors[index + 1][1] - separation;
    const allowed = candidates[index].filter(([, y]) => y <= ceiling);
    if (!allowed.length) throw new Error(`No marker position on layer ${index + 1} clears the layer inside it`);
    anchors[index] = allowed.reduce((best, point) => (Math.abs(point[1] - centers[index]) < Math.abs(best[1] - centers[index]) ? point : best));
  }
  return anchors;
}

export function layoutCutawaySphere({ layers }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const entries = layers.map((layer, index) => {
    const title = wrapLines(layer.title, { style: style.title, maxWidth: ENTRY.text, wordCap: ENTRY.wordCap, measureText });
    const description = wrapLines(layer.description, { style: TYPE_SCALE.small, maxWidth: ENTRY.text, wordCap: ENTRY.wordCap, measureText });
    const number = measureBadgeLabel(String(index + 1).padStart(2, "0"), { size: LEADER.badge, measureText });
    return { title, description, number, height: title.height + ENTRY.titleGap + description.height };
  });
  const count = layers.length, badgeSize = BADGE_SIZES[LEADER.badge].badgeSize;
  const stackHeight = entries.reduce((sum, entry) => sum + entry.height, 0) + (count - 1) * LEADER.entryGap;
  const radius = Math.round(Math.min(SPHERE.maxRadius, Math.max(SPHERE.minRadius, stackHeight * SPHERE.fill)));
  const cx = padding + radius, cy = padding + radius;
  const project = sphereProjection(cx, cy);
  const tiltCos = Math.cos(radians(VIEW.tilt));

  const bands = layers.map((layer, index) => {
    const outer = (radius * (count - index)) / count, inner = (radius * (count - index - 1)) / count;
    return { index, outer, inner, faces: CUT_FACES.map((face) => ({ facing: face.facing, points: bandPoints(project, face, inner, outer) })) };
  });
  const rimArcs = CUT_FACES.map((face) => quarterAngles().map((angle) => project(face.at(radius, angle))));
  const skin = Array.from({ length: SPHERE.skinSteps }, (_, step) => {
    const angle = (2 * Math.PI * step) / SPHERE.skinSteps;
    return [roundCoordinate(cx + radius * Math.cos(angle)), roundCoordinate(cy + radius * Math.sin(angle))];
  });

  const floorProject = ([u, v, height]) => project([u, height - radius, v]);
  const floorDisc = ({ reach, back }) => contactShadow(floorProject, Array.from({ length: SHADOW.steps }, (_, step) => {
    const angle = (2 * Math.PI * step) / SHADOW.steps;
    return [radius * reach * Math.cos(angle), radius * (reach * Math.sin(angle) - back)];
  }), 0, SHADOW.spread);
  const shadows = { cast: floorDisc(SHADOW.cast), contact: floorDisc(SHADOW.contact) };

  const wall = CUT_FACES.find((face) => face.facing === "left");
  const anchorRadii = bands.map((band) => (2 * (band.outer ** 3 - band.inner ** 3)) / (3 * (band.outer ** 2 - band.inner ** 2)));
  const candidates = anchorRadii.map((anchorRadius) => anchorCandidates(project, anchorRadius));
  const ideal = anchorRadii.map((anchorRadius) => project(wall.at(anchorRadius, LEADER.idealAngle))[1]);
  const tops = spreadLabels(entries.map((entry, index) => ({ center: ideal[index], height: entry.height })), { top: cy - radius, bottom: cy + radius * tiltCos, gap: LEADER.entryGap });
  const badgeX = cx + radius + LEADER.gap, textX = badgeX + badgeSize + LEADER.textGap;
  const markerReach = markerExtent(LEADER.marker);
  const centers = entries.map((entry, index) => tops[index] + entry.height / 2);
  const anchors = placeAnchors(candidates, centers, markerReach * 2 + LEADER.markerGap);
  const rows = entries.map((entry, index) => {
    const centerY = centers[index], anchor = anchors[index];
    return {
      ...entry, anchor, badgeX: roundCoordinate(badgeX), badgeY: roundCoordinate(centerY - badgeSize / 2), textX: roundCoordinate(textX), textY: roundCoordinate(tops[index]),
      leader: { x1: roundCoordinate(anchor[0] + markerReach), y1: anchor[1], x2: roundCoordinate(badgeX), y2: roundCoordinate(centerY) },
    };
  });

  const right = Math.max(...rows.map((row) => row.textX + Math.max(row.title.width, row.description.width)));
  const bottom = Math.max(cy + radius, ...shadows.cast.map(([, y]) => y), ...rows.map((row) => row.textY + row.height));
  return { width: evenCeil(right + padding), height: evenCeil(bottom + padding), cx, cy, radius, skin, bands, rimArcs, shadows, rows };
}

function SkinLight({ cx, cy, radius }) {
  const { colors } = useTheme();
  const id = scopedId("sphere-light", [cx, cy, radius, colors.surface, colors.strong]);
  return <g>
    <defs>
      <radialGradient id={id} cx={SKIN.focus[0]} cy={SKIN.focus[1]} r="0.78" fx={SKIN.focus[0]} fy={SKIN.focus[1]}>
        <stop offset="0" stopColor={colors.surface} stopOpacity={SKIN.highlight} />
        <stop offset="0.45" stopColor={colors.surface} stopOpacity="0" />
        <stop offset="1" stopColor={colors.strong} stopOpacity={SKIN.shade} />
      </radialGradient>
    </defs>
    <circle cx={cx} cy={cy} r={radius} fill={`url(#${id})`} />
  </g>;
}

export function CutawaySphereBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme, lit = theme.mode !== "dark";
  const fills = seriesColors(layout.bands.length, { palette: options.palette || colors.palette, theme }).map((color) => mixHex(color, colors.surface, SPHERE.pastel));
  const faceFills = fills.map((color) => prismFaceFills(color, theme));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <SolidShadow kind="cast" points={layout.shadows.cast} />
    <SolidShadow kind="contact" points={layout.shadows.contact} />
    <StyleShape points={layout.skin} color={fills[0]} treatment={paint} radius={0} />
    {lit && <SkinLight cx={layout.cx} cy={layout.cy} radius={layout.radius} />}
    {layout.bands.map((band) => band.faces.map((face) => (
      <StyleShape key={`${band.index}-${face.facing}`} points={face.points} color={faceFills[band.index][face.facing]} treatment={paint} radius={SOLID_FACE_RADIUS} />
    )))}
    {lit && layout.rimArcs.map((arc, index) => (
      <polyline key={index} points={arc.map((point) => point.join(",")).join(" ")} fill="none" stroke={colors.surface} strokeOpacity={SKIN.rim} strokeWidth={LINE_WIDTHS.hairline} strokeLinecap="round" />
    ))}
    {layout.rows.map((row, index) => <g key={index}>
      <Connector {...row.leader} route="curve" orientation="horizontal" color={colors.muted} lineWidth={LINE_WIDTHS.light} />
      <Marker x={row.anchor[0]} y={row.anchor[1]} size={LEADER.marker} color={fills[index]} />
      <Badge label={row.number} size={LEADER.badge} x={row.badgeX} y={row.badgeY} radius="full" color={fills[index]} variant="solid" />
      <TextLines textLines={row.title} x={row.textX} y={row.textY} textColor={colors.strong} />
      <TextLines textLines={row.description} x={row.textX} y={row.textY + row.title.height + ENTRY.titleGap} textColor={colors.muted} />
    </g>)}
  </g>;
}
