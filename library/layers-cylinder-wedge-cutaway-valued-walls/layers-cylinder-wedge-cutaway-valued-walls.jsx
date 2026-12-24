import React from "react";
import {
  englishLabels,
  Bracket, Connector, Marker, SolidShadow, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, contactShadow, evenCeil, floorCirclePoint,
  isometricProjection, markerExtent, measureBracket, measureLines, rampColors, readableInk, ringSectorFaces, roundCoordinate, shareTexts, spreadLabels,
  styleGeometry, styleText, sumAmounts, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The thinnest wall the cylinder draws, as a share of the total: thinner and its section cannot hold its leader's marker.
export const MIN_LAYER_SHARE = 0.07;
// The cylinder: page pixels per grid unit of its radius (the whole), its height in pixels, and the floor angles of its
// two cut faces: the wedge from `end` round to `start` is removed, so the end cut faces the viewer straight on and the
// start cut turns toward the left.
const CYLINDER = Object.freeze({ unit: 156, height: 176, start: 210, end: 450, shadowSpread: 0.018 });
// Where the leader markers sit up the straight-on cut face: the core's highest, the outer wall's lowest, this share of the
// height clear of the top and the floor.
const ANCHOR = Object.freeze({ inset: 0.16, marker: "sm" });
// The leaders: how far right of the cylinder they turn, the run from there to the labels, the straight shoulder into each
// label, and the gap before its text.
const LEADER = Object.freeze({ exit: 14, run: 44, shoulder: 12, textGap: 8 });
// The layer labels right of the cylinder: their wrap width, widest single word, and the gap between labels.
const LABEL = Object.freeze({ maxWidth: 218, between: 12 });
// The radius bracket under the straight-on cut face: its gap below the floor edge and the gap before its caption.
const TOTAL = Object.freeze({ gap: 10, labelGap: 6 });
const NOTE = Object.freeze({ gap: 14, text: "Each wall's thickness is its layer's share of the radius" });
// The faintest wall's mix toward the surface: the core takes the full accent.
const RAMP = Object.freeze({ faintest: 0.64 });
const INK_GUTTER = 8;

// The outward floor direction a cut at this angle faces, shaded as the box face it turns toward.
function cutFacing(normalAngle) {
  const [nu, nv] = floorCirclePoint([0, 0], 1, normalAngle);
  return nv - nu >= -1e-9 ? "left" : "right";
}

// A layer's section on the cut at angle: the upright strip between its inner and outer radius.
function cutStrip(project, innerRadius, outerRadius, angle) {
  const at = (radius, z) => project([...floorCirclePoint([0, 0], radius, angle), z]);
  return [at(innerRadius, 0), at(outerRadius, 0), at(outerRadius, CYLINDER.height), at(innerRadius, CYLINDER.height)];
}

export function layoutCylinderCutaway({ layers, totalLabel, prefix = "", suffix = "" }, measureText, options = {}, localize = englishLabels) {
  const values = layers.map(({ value }) => value), total = sumAmounts(values);
  const format = amountFormatter([...values, total], { prefix, suffix }, localize.language), shares = shareTexts(values, localize.language);
  const textStyle = styleText(options);
  const radii = values.reduce((bounds, value) => [...bounds, bounds.at(-1) + value / total], [0]);
  radii[radii.length - 1] = 1;

  const build = (project) => {
    const center = [project([0, 0, 0]), project([0, 0, CYLINDER.height])].map(([x, y]) => `${x},${y}`);
    const pie = ringSectorFaces(project, [0, 0, 0], 0, 1, CYLINDER.start, CYLINDER.end, CYLINDER.height);
    const outerWall = pie.sides
      .filter((side) => !side.points.some(([x, y]) => center.includes(`${x},${y}`)))
      .map((side) => ({ facing: "round", points: side.points }));
    const solids = layers.map((layer, index) => {
      const [inner, outer] = [radii[index], radii[index + 1]];
      const ring = ringSectorFaces(project, [0, 0, 0], inner, outer, CYLINDER.start, CYLINDER.end, CYLINDER.height);
      if (!ring) throw new Error(`Layer ${index} is too thin to draw`);
      const cuts = [
        { facing: cutFacing(CYLINDER.start - 90), points: cutStrip(project, inner, outer, CYLINDER.start) },
        { facing: cutFacing(CYLINDER.end + 90), points: cutStrip(project, inner, outer, CYLINDER.end) },
      ];
      const rise = CYLINDER.height * (1 - ANCHOR.inset - ((1 - 2 * ANCHOR.inset) * index) / (layers.length - 1));
      return {
        index,
        faces: { top: ring.top, sides: index === layers.length - 1 ? [...cuts, ...outerWall] : cuts },
        anchor: project([...floorCirclePoint([0, 0], (inner + outer) / 2, CYLINDER.end), rise]),
      };
    });
    const arc = (from, to) => Array.from({ length: 9 }, (_, step) => floorCirclePoint([0, 0], 1, from + ((to - from) * step) / 8));
    const middle = (CYLINDER.start + CYLINDER.end) / 2;
    const shadows = [arc(CYLINDER.start, middle), arc(middle, CYLINDER.end)].map((rim) => contactShadow(project, [[0, 0], ...rim], 0, CYLINDER.shadowSpread));
    return { solids, shadows, axis: project([0, 0, 0]), rim: project([...floorCirclePoint([0, 0], 1, CYLINDER.end), 0]) };
  };

  const flat = build(isometricProjection({ x: 0, y: 0, unitX: CYLINDER.unit, unitZ: 1 }));
  const points = [...flat.solids.flatMap(({ faces }) => [faces.top, ...faces.sides.map((side) => side.points)].flat()), ...flat.shadows.flat()];
  const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  const solid = { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };

  const labels = layers.map(({ label, description }, index) => wrapTitleBlock(
    { title: `${label} · ${format(values[index])} (${shares[index]})`, description },
    { maxWidth: LABEL.maxWidth, wordCap: Infinity, measureText, style: textStyle },
  ));
  const stackHeight = labels.reduce((sum, { height }) => sum + height + LABEL.between, -LABEL.between);
  const solidHeight = solid.bottom - solid.top;
  const bodyHeight = Math.max(solidHeight, stackHeight);
  const bracketLength = flat.rim[0] - flat.axis[0];
  const totalBlock = wrapTitleBlock({ title: totalLabel, description: format(total) }, { measureText, style: textStyle, maxWidth: bracketLength, wordCap: Infinity });
  const totalCenter = flat.axis[0] + bracketLength / 2;
  const shiftX = roundCoordinate(INK_GUTTER - Math.min(solid.left, totalCenter - totalBlock.width / 2));
  const shiftY = roundCoordinate(-solid.top + (bodyHeight - solidHeight) / 2);
  const placed = build(isometricProjection({ x: shiftX, y: shiftY, unitX: CYLINDER.unit, unitZ: 1 }));

  const exitX = roundCoordinate(solid.right + shiftX + LEADER.exit);
  const labelX = roundCoordinate(exitX + LEADER.run);
  const lineY = (label) => label.title.style.lineSpacing / 2;
  const tops = spreadLabels(
    placed.solids.map(({ anchor }, index) => ({ center: anchor[1] - lineY(labels[index]) + labels[index].height / 2, height: labels[index].height })),
    { top: 0, bottom: bodyHeight, gap: LABEL.between },
  );
  const reach = markerExtent(ANCHOR.marker);
  const solids = placed.solids.map((entry, index) => {
    const y = roundCoordinate(tops[index]), textLine = roundCoordinate(y + lineY(labels[index]));
    const [anchorX, anchorY] = entry.anchor;
    return {
      ...entry, label: labels[index], y,
      leader: [[labelX - LEADER.textGap, textLine], [labelX - LEADER.textGap - LEADER.shoulder, textLine], [exitX, anchorY], [roundCoordinate(anchorX + reach), anchorY]],
    };
  });

  const bracket = measureBracket({}, { length: bracketLength, shape: "square", side: "bottom" });
  const bracketY = roundCoordinate(placed.axis[1] + TOTAL.gap);
  const totalY = roundCoordinate(bracketY + bracket.reach + TOTAL.labelGap);
  const note = measureLines([localize(NOTE.text)], { measureText, style: TYPE_SCALE.small });
  const contentBottom = Math.max(bodyHeight, totalY + totalBlock.height);
  const noteY = roundCoordinate(contentBottom + NOTE.gap);
  const width = Math.max(labelX + Math.max(...labels.map(({ width }) => width)), INK_GUTTER + note.width, totalCenter + shiftX + totalBlock.width / 2) + INK_GUTTER;

  return {
    solids, shadows: placed.shadows, labelX,
    bracket, bracketX: placed.axis[0], bracketY,
    totalBlock, totalX: roundCoordinate(placed.axis[0] + bracketLength / 2), totalY,
    note, noteY, width: evenCeil(width), height: evenCeil(noteY + note.height),
  };
}

export function CylinderCutawayBody({ layout, accent }) {
  const theme = useTheme(), { colors } = theme, ground = theme.grounds[0].background;
  const fills = rampColors(accent, layout.solids.length, { faintest: RAMP.faintest, theme }).reverse();
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const leader = readableInk(colors.muted, colors.contrast, ground, 3);
  return <g>
    {layout.shadows.map((points, index) => <SolidShadow key={index} kind="contact" points={points} />)}
    {layout.solids.map(({ index, faces }) => <StyleSolid key={index} faces={faces} color={fills[index]} treatment={paint} />)}
    <Bracket bracket={layout.bracket} x={layout.bracketX} y={layout.bracketY} lineColor={leader} />
    <TitleBlock titleBlock={layout.totalBlock} x={layout.totalX} y={layout.totalY} anchor="middle" />
    {layout.solids.map(({ index, leader: points, anchor }) => <g key={index}>
      {points.slice(1).map(([x2, y2], step) => <Connector key={step} x1={points[step][0]} y1={points[step][1]} x2={x2} y2={y2} color={leader} />)}
      <Marker x={anchor[0]} y={anchor[1]} size={ANCHOR.marker} color={accent} />
    </g>)}
    {layout.solids.map(({ index, label, y }) => <TitleBlock key={index} titleBlock={label} x={layout.labelX} y={y} />)}
    <TextLines textLines={layout.note} x={INK_GUTTER} y={layout.noteY} textColor={colors.muted} />
  </g>;
}
