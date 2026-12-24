import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TYPE_SCALE, TextLines, accentShade, amountFormatter, cylinderFaces, evenCeil, floorCirclePoint, isometricProjection, itemColors, measureLines,
  ringSectorFaces, roundCoordinate, scopedId, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The arrow is drawn standing upright (its axis along z, tip at the bottom) and the whole group turns a quarter turn
// so the axis runs left to right; a ring's outer radius on the floor is its page radius, its face an ellipse squashed
// across the page to unitY / unitX.
const VIEW = Object.freeze({ unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * 0.4, unitZ: 1, turn: -90 });
// The largest scope's ring has outer radius radius; every ring has the same band (outer minus inner radius) and axial
// depth, its opening spans gap degrees either side of straight up, and neighbouring rings keep clear px apart.
const RING = Object.freeze({ radius: 100, band: 18, depth: 24, gap: 28, clear: 20, segments: 48 });
// Shaft and head radii, the head's length and blunt tip radius, the shaft's run before the first ring (lead) and from
// the last ring to the head (tail).
const ARROW = Object.freeze({ shaft: 10, head: 26, headLength: 58, tip: 1, lead: 64, tail: 36 });
// Rings stand at least pitch px apart; labels wrap at text px, keep spread px from same-row neighbours and sit rowGap
// px beyond the largest ring; leaders stop lead px short of the text and end at a dot of radius dot.
const LABEL = Object.freeze({ pitch: 120, text: 176, lineGap: 3, descriptionGap: 4, spread: 20, rowGap: 26, lead: 6, dot: 3 });
// The scale note sits gap px below the lower labels.
const NOTE = Object.freeze({ gap: 18 });

const turned = ([x, y]) => [y, -x];
const circle = (radius) => Array.from({ length: RING.segments }, (_, index) => floorCirclePoint([0, 0], radius, (index * 360) / RING.segments));
const facePolygons = (faces) => [faces.top, ...faces.sides.map((side) => side.points)];

function stageText(stage, formatValue, measureText, style) {
  const title = wrapLines(stage.title, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
  const value = measureLines([formatValue(stage.value)], { style: TYPE_SCALE.bodyStrong, measureText });
  const description = wrapLines(stage.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: Infinity, measureText });
  return {
    title, value, description,
    width: Math.ceil(Math.max(title.width, value.width, description.width)),
    height: title.height + LABEL.lineGap + value.height + LABEL.descriptionGap + description.height,
  };
}

export function layoutArrowShaftRings({ stages, valueLabel, unit }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const project = isometricProjection({ x: 0, y: 0, ...VIEW });
  const count = stages.length, largest = Math.max(...stages.map((stage) => stage.value));
  const formatValue = amountFormatter(stages.map((stage) => stage.value), { suffix: unit }, localize.language);
  const texts = stages.map((stage) => stageText(stage, formatValue, measureText, style));
  const outers = stages.map((stage) => (RING.radius * stage.value) / largest);
  const across = VIEW.unitY / VIEW.unitX;

  const pitch = Math.ceil(Math.max(
    LABEL.pitch,
    ...outers.slice(1).map((outer, index) => across * (outer + outers[index]) + RING.depth + RING.clear),
    ...texts.slice(2).map((text, index) => ((text.width + texts[index].width) / 2 + LABEL.spread) / 2),
  ));

  const rings = stages.map((stage, index) => {
    const outer = outers[index], inner = outer - RING.band;
    const base = ARROW.headLength + ARROW.tail + (count - 1 - index) * pitch, top = base + RING.depth;
    return {
      index, outer, inner, base, top,
      faces: ringSectorFaces(project, [0, 0, base], inner, outer, 90 + RING.gap, 450 - RING.gap, RING.depth),
    };
  });
  const tailZ = rings[0].top + ARROW.lead;
  const shaft = cylinderFaces(project, [0, 0, ARROW.headLength], ARROW.shaft, tailZ - ARROW.headLength);
  const head = cylinderFaces(project, [0, 0, 0], ARROW.tip, ARROW.headLength, ARROW.head);

  // Everything above a ring's top lies nearer the viewer than the ring, and nothing of the ring stands between the
  // viewer and the shaft inside its opening: so after each ring the arrow repaints over the shaft above the ring and
  // over the ring's opening. A clip's key names the geometry it cuts.
  const threaded = [...rings].reverse().map((ring) => ({
    ...ring,
    above: { polygons: facePolygons(cylinderFaces(project, [0, 0, ring.top], ARROW.shaft, tailZ - ring.top)), key: ["shaft", ring.top, tailZ, ARROW.shaft].map(roundCoordinate) },
    opening: { polygons: [circle(ring.inner).map(([u, v]) => project([u, v, ring.top]))], key: ["opening", ring.top, ring.inner].map(roundCoordinate) },
  }));

  const solidPoints = [facePolygons(shaft), facePolygons(head), ...rings.map((ring) => facePolygons(ring.faces))].flat(2).map(turned);
  const solid = {
    minX: Math.min(...solidPoints.map(([x]) => x)), maxX: Math.max(...solidPoints.map(([x]) => x)),
    minY: Math.min(...solidPoints.map(([, y]) => y)), maxY: Math.max(...solidPoints.map(([, y]) => y)),
  };

  const upperRow = -RING.radius - LABEL.rowGap, lowerRow = RING.radius + LABEL.rowGap;
  const rawLabels = rings.map((ring, index) => {
    const text = texts[index], centerX = -ring.top * VIEW.unitZ, above = index % 2 === 0;
    return {
      index, text, centerX, above,
      top: above ? upperRow - text.height : lowerRow,
      leader: above ? { from: [centerX, upperRow + LABEL.lead], to: [centerX, -ARROW.shaft] } : { from: [centerX, ring.outer], to: [centerX, lowerRow - LABEL.lead] },
      dot: above ? [centerX, -ARROW.shaft] : [centerX, ring.outer],
    };
  });

  const left = Math.min(solid.minX, ...rawLabels.map((label) => label.centerX - label.text.width / 2));
  const right = Math.max(solid.maxX, ...rawLabels.map((label) => label.centerX + label.text.width / 2));
  const noteLines = wrapLines(localize("Ring diameter to scale: {0} · equal spacing shows order only", [valueLabel]), { style: TYPE_SCALE.small, maxWidth: right - left, measureText });
  const contentTop = Math.min(solid.minY, ...rawLabels.map((label) => label.top));
  const contentBottom = Math.max(solid.maxY, ...rawLabels.map((label) => label.top + label.text.height));
  const shiftX = padding - left, shiftY = padding - contentTop;
  const at = ([x, y]) => [roundCoordinate(x + shiftX), roundCoordinate(y + shiftY)];

  const labels = rawLabels.map((label) => ({
    index: label.index, text: label.text, x: roundCoordinate(label.centerX + shiftX), y: roundCoordinate(label.top + shiftY),
    leader: { from: at(label.leader.from), to: at(label.leader.to) }, dot: at(label.dot),
  }));
  const noteY = roundCoordinate(contentBottom + shiftY + NOTE.gap);
  return {
    width: evenCeil(right - left + 2 * padding), height: evenCeil(noteY + noteLines.height + padding),
    transform: `translate(${roundCoordinate(shiftX)} ${roundCoordinate(shiftY)}) rotate(${VIEW.turn})`,
    head, shaft, arrowKey: [tailZ, ARROW.shaft, ARROW.head, ARROW.headLength].map(roundCoordinate), threaded, labels,
    note: { lines: noteLines, x: padding, y: noteY },
  };
}

function ClipTo({ clip: { polygons, key }, children }) {
  const id = scopedId("arrow-ring-clip", key);
  return <g>
    <defs><clipPath id={id}>{polygons.map((polygon, index) => <polygon key={index} points={polygon.map((point) => point.join(",")).join(" ")} />)}</clipPath></defs>
    <g clipPath={`url(#${id})`}>{children}</g>
  </g>;
}

export function ArrowShaftRingsBody({ layout, options }) {
  const theme = useTheme();
  const tones = itemColors(layout.labels.length, { ...options, accent: options.accent ?? theme.colors.accent, palette: options.palette || theme.colors.palette });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const arrowId = scopedId("arrow-shaft-solid", [...layout.arrowKey, theme.colors.rule]);
  const arrow = <use href={`#${arrowId}`} />;
  return <g>
    <g transform={layout.transform}>
      <defs><g id={arrowId}>
        <StyleSolid faces={layout.head} color={theme.colors.rule} treatment={paint} />
        <StyleSolid faces={layout.shaft} color={theme.colors.rule} treatment={paint} />
      </g></defs>
      {arrow}
      {layout.threaded.map((ring) => <g key={ring.index}>
        <StyleSolid faces={ring.faces} color={tones[ring.index]} treatment={paint} />
        <ClipTo clip={ring.above}>{arrow}</ClipTo>
        <ClipTo clip={ring.opening}>{arrow}</ClipTo>
      </g>)}
    </g>
    {layout.labels.map((label) => <Connector key={label.index} x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={theme.colors.muted} lineWidth={1} />)}
    {layout.labels.map((label) => <circle key={label.index} cx={label.dot[0]} cy={label.dot[1]} r={LABEL.dot} fill={accentShade(tones[label.index], theme)} />)}
    {layout.labels.map((label) => {
      const { title, value, description } = label.text;
      const valueY = label.y + title.height + LABEL.lineGap;
      return <g key={label.index}>
        <TextLines textLines={title} x={label.x} y={label.y} anchor="middle" textColor={theme.colors.strong} />
        <TextLines textLines={value} x={label.x} y={valueY} anchor="middle" textColor={accentShade(tones[label.index], theme)} />
        <TextLines textLines={description} x={label.x} y={valueY + value.height + LABEL.descriptionGap} anchor="middle" textColor={theme.colors.muted} />
      </g>;
    })}
    <TextLines textLines={layout.note.lines} x={layout.note.x} y={layout.note.y} textColor={theme.colors.muted} />
  </g>;
}
