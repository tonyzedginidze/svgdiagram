import React from "react";
import {
  BADGE_SIZES,
  Badge,
  Callout,
  SolidShadow,
  StyleSolid,
  TITLE_BLOCK_STYLE,
  TYPE_SCALE,
  boxFaces,
  contactShadow,
  evenCeil,
  isometricProjection,
  measureCallout,
  prismFaceFills,
  prismFaces,
  rampColors,
  roundCoordinate,
  spreadLabels,
  styleGeometry,
  styleText,
  useTheme,
} from "svgdiagram-ai/kit";

// The icon badge on each stage's exposed tread, and the clearance kept between it and the tread's edges.
const BADGE = Object.freeze({ size: "md", pad: 11 });
// How far an upright square reaches along each floor axis per pixel of its side once laid on a top face: isometric
// edges run at 30°, so one page pixel spans (1 + √3) / 2 grid units along u and along v.
const TREAD_REACH = (1 + Math.sqrt(3)) / 2;
// Each slab's depth along the arrow's axis and its width across it, per unit of step (the exposed tread depth), and its
// thickness; inset is how far from a face's end its callout anchor sits.
const BLOCK = Object.freeze({ depthShare: 1.6, widthShare: 1.5, height: 36, inset: 14 });
// The arrowhead's flanges past the slab width on each side, and its length along the axis, per unit of half its base:
// longer than half the base, so the head's right flank turns toward the viewer and can carry the goal's callout.
const HEAD = Object.freeze({ flangeShare: 0.3, lengthShare: 1.25 });
// Callout text width and long-word cap, the minimum leader between a callout and the silhouette, the vertical clearance
// kept around a callout against the solids, and the gap between callouts on one side.
const LABEL = Object.freeze({ width: 188, wordCap: 260, leader: 22, clearance: 8, gap: 16 });
// How far the contact band under the first slab reaches past its footprint, and the room kept around the body.
const CONTACT_SPREAD = 3;
const MARGIN = styleGeometry({ spacing: "compact" }).padding;
// How far the first and the goal stage's colors mix toward the card surface: the arrow deepens toward its goal.
const RAMP = Object.freeze({ faintest: 0.72, deepest: 0.28 });

// The leftmost or rightmost x any polygon reaches between two page heights.
function bandReach(polygons, top, bottom, side) {
  const xs = polygons.flatMap((polygon) => polygon.flatMap((start, index) => {
    const end = polygon[(index + 1) % polygon.length];
    const low = Math.min(start[1], end[1]), high = Math.max(start[1], end[1]);
    if (high < top || low > bottom) return [];
    const crossing = (y) => start[0] + ((end[0] - start[0]) * (y - start[1])) / (end[1] - start[1]);
    return [
      ...[start, end].filter(([, y]) => y >= top && y <= bottom).map(([x]) => x),
      ...[top, bottom].filter((y) => y > low && y < high).map(crossing),
    ];
  }));
  return side === "left" ? Math.min(...xs) : Math.max(...xs);
}

function arrange(project, stages, callouts, size) {
  const { step, depth, width, rise, flange, head, badge } = size;
  const last = stages.length - 1;
  const sideOf = (index) => ((last - index) % 2 === 0 ? "right" : "left");
  const blocks = stages.slice(0, last).map((stage, index) => {
    const front = depth - index * step, top = (index + 1) * rise, side = sideOf(index);
    const faces = boxFaces(project, [0, -index * step, index * rise], [width, depth, rise]);
    return {
      index, side, faces, facing: side,
      polygons: [faces.top, faces.left, faces.right],
      tread: project([width / 2, front - step / 2, top]),
      anchor: side === "left" ? project([BLOCK.inset, front, top - rise / 2]) : project([width, front - depth + BLOCK.inset, top - rise / 2]),
    };
  });
  const front = depth - last * step, base = last * rise, neck = front - step;
  const footprint = [[0, front], [width, front], [width, neck], [width + flange, neck], [width / 2, neck - head], [-flange, neck], [0, neck]];
  const arrowFaces = prismFaces(project, footprint, base, rise);
  const flankStart = project([width + flange, neck, base]);
  if (!arrowFaces.sides.some((side) => side.facing === "right" && side.points[0][0] === flankStart[0] && side.points[0][1] === flankStart[1])) {
    throw new Error("The arrowhead's right flank must face the viewer to carry the goal's callout");
  }
  const arrow = {
    index: last, side: "right", faces: arrowFaces, facing: "right",
    polygons: [arrowFaces.top, ...arrowFaces.sides.map((side) => side.points)],
    tread: project([width / 2, front - step / 2, base + rise]),
    anchor: project([(width + flange + width / 2) / 2, neck - head / 2, base + rise / 2]),
  };
  const solids = [...blocks, arrow];
  const contact = contactShadow(project, [[0, 0], [width, 0], [width, depth], [0, depth]], 0, CONTACT_SPREAD);
  const polygons = [contact, ...solids.flatMap((solid) => solid.polygons)];
  const labels = [];
  for (const side of ["left", "right"]) {
    const owned = solids.filter((solid) => solid.side === side);
    const tops = spreadLabels(owned.map((solid) => {
      const callout = callouts[solid.index];
      return { center: solid.anchor[1] - callout.lineY + callout.height / 2, height: callout.height };
    }), { top: -Infinity, gap: LABEL.gap });
    owned.forEach((solid, order) => {
      const callout = callouts[solid.index], top = tops[order];
      const reach = bandReach(polygons, top - LABEL.clearance, top + callout.height + LABEL.clearance, side);
      const x = roundCoordinate(side === "left" ? Math.min(reach, solid.anchor[0]) - LABEL.leader : Math.max(reach, solid.anchor[0]) + LABEL.leader);
      labels.push({ index: solid.index, side, callout, x, y: top, box: side === "left" ? [x - callout.width, top, x, top + callout.height] : [x, top, x + callout.width, top + callout.height] });
    });
  }
  return {
    solids: solids.map((solid) => ({
      ...solid,
      badge: [roundCoordinate(solid.tread[0] - badge / 2), roundCoordinate(solid.tread[1] - badge / 2)],
    })),
    contact,
    labels: labels.sort((a, b) => a.index - b.index),
    polygons,
  };
}

function bounds({ polygons, labels }) {
  const points = [...polygons.flat(), ...labels.flatMap(({ box: [left, top, right, bottom] }) => [[left, top], [right, bottom]])];
  const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

export function layoutBlockArrow(parameters, measureText, options) {
  const textStyle = styleText(options);
  const wordScale = Math.max(1, textStyle.title.size / TYPE_SCALE.title.size);
  const style = { ...TITLE_BLOCK_STYLE, title: textStyle.title };
  const callouts = parameters.stages.map(({ title, description }) =>
    measureCallout({ title, description }, { maxWidth: LABEL.width, wordCap: LABEL.wordCap * wordScale, measureText, style }));
  const badge = BADGE_SIZES[BADGE.size].badgeSize;
  const step = evenCeil(badge * TREAD_REACH + BADGE.pad * 2);
  const width = evenCeil(step * BLOCK.widthShare), flange = evenCeil(width * HEAD.flangeShare);
  const size = {
    step, width, flange, badge,
    depth: evenCeil(step * BLOCK.depthShare),
    rise: BLOCK.height,
    head: evenCeil((width / 2 + flange) * HEAD.lengthShare),
  };
  const draft = bounds(arrange(isometricProjection({ x: 0, y: 0, unitX: 1, unitZ: 1 }), parameters.stages, callouts, size));
  const project = isometricProjection({ x: Math.ceil(MARGIN - draft.minX), y: Math.ceil(MARGIN - draft.minY), unitX: 1, unitZ: 1 });
  return {
    ...arrange(project, parameters.stages, callouts, size),
    icons: parameters.stages.map((stage) => stage.icon),
    badgeSize: BADGE.size,
    count: parameters.stages.length,
    width: evenCeil(draft.maxX - draft.minX + MARGIN * 2),
    height: evenCeil(draft.maxY - draft.minY + MARGIN * 2),
  };
}

export function BlockArrowBody({ layout, accent }) {
  const theme = useTheme();
  const treatment = styleGeometry({ cardFill: "solid", borderWeight: "none", shadow: "none" });
  const colors = rampColors(accent, layout.count, { ...RAMP, theme });
  return (
    <g>
      <SolidShadow kind="contact" points={layout.contact} />
      {layout.solids.map((solid) => (
        <StyleSolid
          key={solid.index}
          faces={solid.faces}
          color={colors[solid.index]}
          treatment={treatment}
          labels={{ top: <Badge icon={layout.icons[solid.index]} size={layout.badgeSize} x={solid.badge[0]} y={solid.badge[1]} color={accent} /> }}
        />
      ))}
      {layout.labels.map((label) => {
        const solid = layout.solids[label.index];
        return (
          <Callout
            key={label.index}
            callout={label.callout}
            x={label.x}
            y={label.y}
            side={label.side}
            anchorX={solid.anchor[0]}
            anchorY={solid.anchor[1]}
            marker={{ size: "sm", backdrop: prismFaceFills(colors[label.index], theme)[solid.facing] }}
            color={accent}
          />
        );
      })}
    </g>
  );
}
