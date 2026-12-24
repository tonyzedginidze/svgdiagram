import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, Marker, SOLID_FACE_RADIUS, SolidShadow, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextLines, boxFaces, contactShadow, evenCeil,
  isometricProjection, markerExtent, mixHex, prismFaceFills, roundCoordinate, seriesColors, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// True isometric view in grid pixels: edges run at 30° and upright edges keep their length. A viewer looks along
// -VIEW_DIRECTION, so a facet whose outward normal points along it is seen.
const VIEW = Object.freeze({ unitX: Math.sqrt(3) / 2, unitY: 0.5, unitZ: 1 });
const VIEW_DIRECTION = Object.freeze([1, 1, (2 * VIEW.unitY) / VIEW.unitZ]);
// The core cube's edge in grid pixels, and how far its contact band reaches past its footprint.
const CUBE = Object.freeze({ size: 150, shadowSpread: 8 });
// Each pyramid stands on a square inset in the middle of its face, `base` cube edges from the face's center to each
// side, and rises `height` cube edges. Taller than half the cube, so a pyramid on a hidden face still shows its apex
// past the cube's outline.
const PYRAMID = Object.freeze({ base: 0.34, height: 0.9 });
// The cube's faces as an axis and its sign, and the label column each face's pyramid leads to: left (+v) and right (+u)
// face the viewer with the top, backLeft (-u) and backRight (-v) stand behind the cube.
const FACES = Object.freeze({
  top: { axis: 2, sign: 1, side: "left" },
  backLeft: { axis: 0, sign: -1, side: "left" },
  left: { axis: 1, sign: 1, side: "left" },
  backRight: { axis: 1, sign: -1, side: "right" },
  right: { axis: 0, sign: 1, side: "right" },
});
// Which faces carry a pyramid for each count: the top and the two front faces, the four side faces, or all five.
const ASSEMBLIES = Object.freeze({
  3: ["top", "left", "right"],
  4: ["backLeft", "backRight", "left", "right"],
  5: ["top", "backLeft", "backRight", "left", "right"],
});
// The shared light from above and the +v side, as a unit direction: a facet facing it fully takes the top fill, one
// facing +v as squarely as a box side takes the base color, one facing across it the +u shade, and one turned away
// deepens toward the shade by up to `away`.
const LIGHT = Object.freeze({ direction: [0, 0.6, 0.8], top: 0.8, side: 0.6, away: 0.22 });
// Labels: the text column's widest line, the icon badge on the column's inner side, and the gaps between them. A leader
// leaves its apex level, steps stub px past the structure's outline, slants across the gutter and meets the badge level
// over its last reach px.
const LABEL = Object.freeze({ text: 220, wordCap: 340, badge: "md", textGap: 10, titleGap: 2, gap: 18, gutter: 56, stub: 10, reach: 12 });
// The hub's label under the cube: a leader drops from a marker on the cube's front edge, below both front pyramids, to
// its icon badge, then its title and description centered beneath.
const HUB = Object.freeze({ text: 260, wordCap: 340, badge: "lg", marker: "sm", gap: 26, badgeGap: 8, titleGap: 2 });
// The note under everything saying the pyramids carry no value.
const NOTE = Object.freeze({ text: "Pyramid sizes are schematic", gap: 14 });

const subtract = (a, b) => a.map((value, index) => value - b[index]);
const dot = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0);
const cross = ([au, av, az], [bu, bv, bz]) => [av * bz - az * bv, az * bu - au * bz, au * bv - av * bu];

// A square pyramid on one face of the cube: its apex and the facets a viewer sees, each with its outward unit normal.
function facePyramid(project, { axis, sign }) {
  const size = CUBE.size, half = PYRAMID.base * size;
  const center = [size / 2, size / 2, size / 2];
  center[axis] = sign > 0 ? size : 0;
  const apex = [...center];
  apex[axis] += sign * PYRAMID.height * size;
  const [first, second] = [0, 1, 2].filter((other) => other !== axis);
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([one, two]) => {
    const point = [...center];
    point[first] += one * half;
    point[second] += two * half;
    return point;
  });
  const facets = corners.flatMap((corner, index) => {
    const next = corners[(index + 1) % corners.length];
    const raw = cross(subtract(next, corner), subtract(apex, corner));
    const outward = dot(raw, subtract(center, corner)) > 0 ? raw.map((value) => -value) : raw;
    const length = Math.hypot(...outward), normal = outward.map((value) => value / length);
    return dot(normal, VIEW_DIRECTION) > 0 ? [{ normal, points: [corner, next, apex].map(project) }] : [];
  });
  return { apex: project(apex), facets };
}

const boundsOf = (points) => ({
  left: Math.min(...points.map(([x]) => x)), right: Math.max(...points.map(([x]) => x)),
  top: Math.min(...points.map(([, y]) => y)), bottom: Math.max(...points.map(([, y]) => y)),
});

export function layoutCubePyramids({ hub, components }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const project = isometricProjection({ x: 0, y: 0, ...VIEW });
  const size = CUBE.size;
  const cube = boxFaces(project, [0, 0, 0], [size, size, size]);
  const pyramids = ASSEMBLIES[components.length].map((face) => ({ face, ...FACES[face], ...facePyramid(project, FACES[face]) }));
  const structure = boundsOf([...Object.values(cube).flat(), ...pyramids.flatMap((pyramid) => pyramid.facets.flatMap((facet) => facet.points))]);
  const shadow = contactShadow(project, [[0, 0], [size, 0], [size, size], [0, size]], 0, CUBE.shadowSpread);
  const ground = boundsOf(shadow);
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;

  const sides = ["left", "right"].map((side) => pyramids.filter((pyramid) => pyramid.side === side).sort((one, other) => one.apex[1] - other.apex[1]));
  const labels = sides.flat().map((pyramid, index) => {
    const component = components[index];
    const title = wrapLines(component.title, { style: style.title, maxWidth: LABEL.text, wordCap: LABEL.wordCap, measureText });
    const description = wrapLines(component.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: LABEL.wordCap, measureText });
    const textHeight = title.height + LABEL.titleGap + description.height;
    return { pyramid, component, index, title, description, textHeight, height: Math.max(badgeSize, textHeight) };
  });
  const tops = sides.flatMap((column) => {
    const entries = labels.filter((label) => column.includes(label.pyramid));
    return spreadLabels(entries.map((label) => ({ center: label.pyramid.apex[1], height: label.height })), { top: -Infinity, gap: LABEL.gap });
  });

  const placed = labels.map((label, index) => {
    const { pyramid } = label, left = pyramid.side === "left", out = left ? -1 : 1;
    const top = tops[index], y = roundCoordinate(top + label.height / 2);
    const edge = left ? structure.left - LABEL.gutter : structure.right + LABEL.gutter;
    const badgeX = left ? edge - badgeSize : edge, textX = left ? badgeX - LABEL.textGap : badgeX + badgeSize + LABEL.textGap;
    const textWidth = Math.max(label.title.width, label.description.width);
    const [apexX, apexY] = pyramid.apex;
    const stubX = (left ? structure.left : structure.right) + out * LABEL.stub;
    const leader = [[apexX, apexY], [stubX, apexY], [edge - out * LABEL.reach, y], [edge, y]].map((point) => point.map(roundCoordinate));
    return {
      ...label, leader, anchor: left ? "end" : "start",
      badgeX: roundCoordinate(badgeX), badgeY: roundCoordinate(y - badgeSize / 2), textX: roundCoordinate(textX), textY: roundCoordinate(y - label.textHeight / 2),
      box: { left: left ? textX - textWidth : badgeX, right: left ? badgeX + badgeSize : textX + textWidth, top, bottom: top + label.height },
    };
  });

  const hubBadge = BADGE_SIZES[HUB.badge].badgeSize;
  const [markerX, markerY] = project([size, size, (size / 2 - PYRAMID.base * size) / 2]);
  const hubTitle = wrapLines(hub.title, { style: style.title, maxWidth: HUB.text, wordCap: HUB.wordCap, measureText });
  const hubDescription = wrapLines(hub.description, { style: TYPE_SCALE.small, maxWidth: HUB.text, wordCap: HUB.wordCap, measureText });
  const hubBadgeY = roundCoordinate(Math.max(structure.bottom, ground.bottom) + HUB.gap);
  const hubTitleY = hubBadgeY + hubBadge + HUB.badgeGap, hubDescriptionY = hubTitleY + hubTitle.height + HUB.titleGap;
  const hubWidth = Math.max(hubBadge, hubTitle.width, hubDescription.width);
  const note = wrapLines(localize(NOTE.text), { style: TYPE_SCALE.small, maxWidth: HUB.text, measureText });
  const noteY = roundCoordinate(hubDescriptionY + hubDescription.height + NOTE.gap);

  const extent = {
    left: Math.min(structure.left, ground.left, markerX - hubWidth / 2, markerX - note.width / 2, ...placed.map(({ box }) => box.left)),
    right: Math.max(structure.right, ground.right, markerX + hubWidth / 2, markerX + note.width / 2, ...placed.map(({ box }) => box.right)),
    top: Math.min(structure.top, ...placed.map(({ box }) => box.top)),
    bottom: Math.max(noteY + note.height, ...placed.map(({ box }) => box.bottom)),
  };
  return {
    width: evenCeil(extent.right - extent.left + padding * 2), height: evenCeil(extent.bottom - extent.top + padding * 2),
    shiftX: roundCoordinate(padding - extent.left), shiftY: roundCoordinate(padding - extent.top),
    cube, shadow, pyramids, labels: placed, note, noteY,
    hub: {
      icon: hub.icon, title: hubTitle, description: hubDescription, x: markerX, markerY,
      leaderTop: roundCoordinate(markerY + markerExtent(HUB.marker)), badgeX: roundCoordinate(markerX - hubBadge / 2), badgeY: hubBadgeY, titleY: hubTitleY, descriptionY: hubDescriptionY,
    },
  };
}

// A facet's fill under the shared light: between the top fill and the base color as it turns up toward the light,
// between the base color and the +u shade as it turns across, and deeper than the shade as it turns away.
function facetFill(color, normal, theme) {
  const fills = prismFaceFills(color, theme), deep = theme.mode === "dark" ? theme.colors.surface : theme.colors.strong;
  const light = dot(normal, LIGHT.direction);
  if (light >= LIGHT.side) return mixHex(fills.left, fills.top, Math.min(1, (light - LIGHT.side) / (LIGHT.top - LIGHT.side)));
  if (light >= 0) return mixHex(fills.right, fills.left, light / LIGHT.side);
  return mixHex(fills.right, deep, -light * LIGHT.away);
}

function Pyramid({ pyramid, color, treatment }) {
  const theme = useTheme();
  return <g>
    {pyramid.facets.map((facet, index) => (
      <StyleShape key={index} points={facet.points} color={facetFill(color, facet.normal, theme)} treatment={treatment} radius={SOLID_FACE_RADIUS} />
    ))}
  </g>;
}

export function CubePyramidsBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const fills = seriesColors(layout.labels.length, { palette: options.palette || colors.palette, theme });
  const colorOf = new Map(layout.labels.map((label) => [label.pyramid.face, fills[label.index]]));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const behind = layout.pyramids.filter((pyramid) => pyramid.sign < 0), front = layout.pyramids.filter((pyramid) => pyramid.sign > 0);
  const { hub } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      <SolidShadow kind="contact" points={layout.shadow} />
      {behind.map((pyramid) => <Pyramid key={pyramid.face} pyramid={pyramid} color={colorOf.get(pyramid.face)} treatment={paint} />)}
      <StyleSolid faces={layout.cube} color={colors.edge} treatment={paint} />
      {front.map((pyramid) => <Pyramid key={pyramid.face} pyramid={pyramid} color={colorOf.get(pyramid.face)} treatment={paint} />)}
      {layout.labels.map((label) => <g key={label.index}>
        {label.leader.slice(1).map((point, segment) => {
          const [x1, y1] = label.leader[segment], [x2, y2] = point;
          return x1 === x2 && y1 === y2 ? null : <Connector key={segment} x1={x1} y1={y1} x2={x2} y2={y2} route="straight" lineWidth={1} cap="round" color={colors.muted} />;
        })}
        <Badge icon={label.component.icon} size={LABEL.badge} x={label.badgeX} y={label.badgeY} radius="full" color={fills[label.index]} variant="solid" />
        <TextLines textLines={label.title} x={label.textX} y={label.textY} anchor={label.anchor} textColor={colors.strong} />
        <TextLines textLines={label.description} x={label.textX} y={label.textY + label.title.height + LABEL.titleGap} anchor={label.anchor} textColor={colors.muted} />
      </g>)}
      <Connector x1={hub.x} y1={hub.leaderTop} x2={hub.x} y2={hub.badgeY} route="straight" lineWidth={1} cap="round" color={colors.muted} />
      <Marker x={hub.x} y={hub.markerY} size={HUB.marker} color={colors.muted} />
      <Badge icon={hub.icon} size={HUB.badge} x={hub.badgeX} y={hub.badgeY} radius="full" color={colors.muted} variant="solid" />
      <TextLines textLines={hub.title} x={hub.x} y={hub.titleY} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={hub.description} x={hub.x} y={hub.descriptionY} anchor="middle" textColor={colors.muted} />
      <TextLines textLines={layout.note} x={hub.x} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}
