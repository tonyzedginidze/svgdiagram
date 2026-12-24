import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TYPE_SCALE, TextLines, accentShade, amountFormatter, countShareText, cylinderFaces, evenCeil, extrusionFaces, intersectParts, isometricProjection,
  measureLines, rampColors, roundCoordinate, scopedId, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The solid is drawn standing upright (axis along z, mouth on top) and the whole group turns by turn degrees so the
// axis rises to the upper left; rings seen at this view show their faces at ellipse ratio unitY / unitX.
const VIEW = Object.freeze({ unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * 0.5, unitZ: 0.87, turn: -50 });
// The first stage's ring has outer radius radius; every ring's band (outer minus inner radius) and axial depth are
// these fractions of its own outer radius, so rings are scaled copies; circles are sampled at segments points.
const RING = Object.freeze({ radius: 118, band: 0.18, depth: 0.28, segments: 48 });
// Ring centers stand pitch apart along the axis; the cone runs lead past the first ring to its mouth and tail past the
// last ring to a tip of radius tip, and its radius stays within fit of every ring's inner radius.
const AXIS = Object.freeze({ pitch: 84, lead: 30, tail: 48, tip: 2, fit: 0.7 });
// Labels stand gap px right of the solid, text wraps at text px, blocks spread at least spread apart, the conversion
// sits rateGap px after the count; leaders end lead px before the text and start at a dot of radius dot on the ring.
const LABEL = Object.freeze({ gap: 26, lead: 8, text: 190, lineGap: 2, rateGap: 8, spread: 12, dot: 3 });
// The scale note sits gap px below the drawing.
const NOTE = Object.freeze({ gap: 18 });

const turnRadians = (VIEW.turn * Math.PI) / 180;
const turned = ([x, y]) => [x * Math.cos(turnRadians) - y * Math.sin(turnRadians), x * Math.sin(turnRadians) + y * Math.cos(turnRadians)];
const circle = (radius) => Array.from({ length: RING.segments }, (_, index) => {
  const angle = (index * 2 * Math.PI) / RING.segments;
  return [radius * Math.cos(angle), radius * Math.sin(angle)];
});
const facePolygons = (faces) => [faces.top, ...faces.sides.map((side) => side.points)];

export function layoutThreadedRingFunnel({ stages }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const project = isometricProjection({ x: 0, y: 0, ...VIEW });
  const count = stages.length, first = stages[0].count;

  const rings = stages.map((stage, index) => {
    const outer = (RING.radius * stage.count) / first, inner = outer * (1 - RING.band), depth = outer * RING.depth;
    const base = (count - 1 - index) * AXIS.pitch - depth / 2;
    return { index, outer, inner, depth, base, faces: extrusionFaces(project, [circle(outer), circle(inner)], base, depth) };
  });
  const tipZ = rings.at(-1).base - AXIS.tail, mouthZ = rings[0].base + rings[0].depth + AXIS.lead;
  const slope = Math.min(...rings.map((ring) => (AXIS.fit * ring.inner - AXIS.tip) / (ring.base + ring.depth - tipZ)));
  const radiusAt = (z) => AXIS.tip + slope * (z - tipZ);
  const coneFrom = (z) => cylinderFaces(project, [0, 0, z], radiusAt(z), mouthZ - z, radiusAt(mouthZ));
  const cone = coneFrom(tipZ);

  // Everything above a ring's top lies nearer the viewer than the ring, and the cone inside the ring's column shows
  // only through its opening: so each ring repaints the cone above it, and inside its opening the cone above its base.
  // A clip's key names the geometry it cuts: the cone from a height to the mouth, or a ring's opening.
  const coneClip = (z) => ({ polygons: facePolygons(coneFrom(z)), key: ["cone", z, radiusAt(z), mouthZ, radiusAt(mouthZ)].map(roundCoordinate) });
  const threaded = [...rings].reverse().map((ring) => ({
    ...ring, above: coneClip(ring.base + ring.depth), within: coneClip(ring.base),
    opening: { polygons: [ring.faces.holes[0]], key: ["opening", ring.base + ring.depth, ring.inner].map(roundCoordinate) },
  }));

  const pagePoints = (polygons) => polygons.flat().map(turned);
  const solidPolygons = [facePolygons(cone), ...rings.map((ring) => facePolygons(ring.faces))].flat().map((polygon) => polygon.map(turned));
  const solidPoints = solidPolygons.flat();
  const solid = {
    minX: Math.min(...solidPoints.map(([x]) => x)), maxX: Math.max(...solidPoints.map(([x]) => x)),
    minY: Math.min(...solidPoints.map(([, y]) => y)), maxY: Math.max(...solidPoints.map(([, y]) => y)),
  };

  const formatCount = amountFormatter(stages.map((stage) => stage.count), undefined, localize.language);
  const texts = stages.map((stage, index) => {
    const title = wrapLines(stage.title, { style: style.title, maxWidth: LABEL.text, wordCap: Infinity, measureText });
    const amount = measureLines([formatCount(stage.count)], { style: TYPE_SCALE.bodyStrong, measureText });
    const rate = index ? measureLines([localize("{0} of previous", [countShareText(stage.count, stages[index - 1].count, localize.language)])], { style: TYPE_SCALE.small, measureText }) : null;
    const figuresWidth = amount.width + (rate ? LABEL.rateGap + rate.width : 0);
    return {
      title, amount, rate,
      width: Math.ceil(Math.max(title.width, figuresWidth)),
      height: title.height + LABEL.lineGap + Math.max(amount.height, rate?.height ?? 0),
    };
  });

  const anchors = rings.map((ring) => pagePoints(facePolygons(ring.faces)).reduce((best, point) => (point[0] > best[0] ? point : best)));
  const tops = spreadLabels(anchors.map((anchor, index) => ({ center: anchor[1], height: texts[index].height })), { top: solid.minY, gap: LABEL.spread });
  const reachInBand = (top, bottom) => {
    const band = [[solid.minX - 1, top], [solid.maxX + 1, top], [solid.maxX + 1, bottom], [solid.minX - 1, bottom]];
    const inside = solidPolygons.flatMap((polygon) => intersectParts(polygon, band)).flat(2);
    return inside.length ? Math.max(...inside.map(([x]) => x)) : -Infinity;
  };
  const rawLabels = rings.map((ring, index) => {
    const text = texts[index], top = tops[index], bottom = top + text.height;
    const textX = Math.max(anchors[index][0], reachInBand(top - LABEL.spread / 2, bottom + LABEL.spread / 2)) + LABEL.gap;
    return { index, text, top, textX, anchor: anchors[index] };
  });

  const noteLines = wrapLines(localize("Ring diameter proportional to count · cone taper and equal spacing are schematic"), {
    style: TYPE_SCALE.small, maxWidth: Math.max(LABEL.text, solid.maxX - solid.minX), measureText,
  });
  const contentTop = Math.min(solid.minY, ...rawLabels.map((label) => label.top));
  const contentBottom = Math.max(solid.maxY, ...rawLabels.map((label) => label.top + label.text.height));
  const shiftX = padding - solid.minX, shiftY = padding - contentTop;
  const at = ([x, y]) => [roundCoordinate(x + shiftX), roundCoordinate(y + shiftY)];

  const labels = rawLabels.map((label) => {
    const center = label.top + label.text.height / 2;
    return {
      index: label.index, text: label.text, x: roundCoordinate(label.textX + shiftX), y: roundCoordinate(label.top + shiftY),
      leader: { from: at(label.anchor), to: at([label.textX - LABEL.lead, center]) },
    };
  });
  const noteY = roundCoordinate(contentBottom + shiftY + NOTE.gap);
  const right = Math.max(solid.maxX + shiftX, ...labels.map((label) => label.x + label.text.width));
  return {
    width: evenCeil(Math.max(right, padding + noteLines.width) + padding), height: evenCeil(noteY + noteLines.height + padding),
    transform: `translate(${roundCoordinate(shiftX)} ${roundCoordinate(shiftY)}) rotate(${VIEW.turn})`,
    cone, coneKey: [tipZ, mouthZ, radiusAt(mouthZ)].map(roundCoordinate), threaded, labels, note: { lines: noteLines, x: padding, y: noteY },
  };
}

function ClipTo({ clip: { polygons, key }, children }) {
  const id = scopedId("threaded-ring-clip", key);
  return <g>
    <defs><clipPath id={id}>{polygons.map((polygon, index) => <polygon key={index} points={polygon.map((point) => point.join(",")).join(" ")} />)}</clipPath></defs>
    <g clipPath={`url(#${id})`}>{children}</g>
  </g>;
}

export function ThreadedRingFunnelBody({ layout, options }) {
  const theme = useTheme();
  const tones = rampColors(options.accent ?? theme.colors.accent, layout.labels.length, { faintest: 0.45, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const coneId = scopedId("threaded-cone-solid", [...layout.coneKey, theme.colors.edge]);
  const cone = <use href={`#${coneId}`} />;
  return <g>
    <g transform={layout.transform}>
      <defs><g id={coneId}><StyleSolid faces={layout.cone} color={theme.colors.edge} treatment={paint} /></g></defs>
      {cone}
      {layout.threaded.map((ring) => <g key={ring.index}>
        <StyleSolid faces={ring.faces} color={tones[ring.index]} treatment={paint} />
        <ClipTo clip={ring.above}>{cone}</ClipTo>
        <ClipTo clip={ring.opening}><ClipTo clip={ring.within}>{cone}</ClipTo></ClipTo>
      </g>)}
    </g>
    {layout.labels.map((label) => <Connector key={label.index} x1={label.leader.from[0]} y1={label.leader.from[1]} x2={label.leader.to[0]} y2={label.leader.to[1]} color={theme.colors.muted} lineWidth={1} />)}
    {layout.labels.map((label) => <circle key={label.index} cx={label.leader.from[0]} cy={label.leader.from[1]} r={LABEL.dot} fill={accentShade(tones[label.index], theme)} />)}
    {layout.labels.map((label) => {
      const { title, amount, rate } = label.text;
      const amountY = label.y + title.height + LABEL.lineGap;
      return <g key={label.index}>
        <TextLines textLines={title} x={label.x} y={label.y} textColor={theme.colors.strong} />
        <TextLines textLines={amount} x={label.x} y={amountY} textColor={accentShade(tones[label.index], theme)} />
        {rate && <TextLines textLines={rate} x={label.x + amount.width + LABEL.rateGap} y={amountY + (amount.height - rate.height) / 2} textColor={theme.colors.muted} />}
      </g>;
    })}
    <TextLines textLines={layout.note.lines} x={layout.note.x} y={layout.note.y} textColor={theme.colors.muted} />
  </g>;
}
