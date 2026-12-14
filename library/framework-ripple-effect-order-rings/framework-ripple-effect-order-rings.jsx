import React from "react";
import {
  Marker, Pill, Surface, TYPE_SCALE, TextLines, evenCeil, markerExtent, measurePill, mixHex, placePointLabels,
  roundCoordinate, styleGeometry, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The water: how far the surface is tilted away (a ripple's depth as a share of its width), the first ripple's half
// width, the step to each next ripple, how far the water runs past the last one, and the tints of the water and of the
// ripples from the innermost outward.
const WATER = Object.freeze({ tilt: 0.5, first: 138, step: 102, shore: 44, tint: 0.9, ripple: Object.freeze([0.62, 0.72, 0.8]), crest: 10 });
// The drop and its splash at the centre, in pixels from the point it lands on.
const DROP = Object.freeze({ outline: "M0-30C7-19 11-13 11-7A11 11 0 1 1-11-7C-11-13-7-19 0-30Z", fall: 50, splashX: 30, splashY: 12, beads: Object.freeze([[-22, -24, 3], [19, -30, 2.5], [27, -14, 2]]) });
// Where effects float on a ripple: the arcs on its right and left, in degrees clockwise from the far point, kept clear
// of the far point (the drop) and the near point (the ripple's name).
const ARC = Object.freeze({ right: Object.freeze([34, 146]), left: Object.freeze([214, 326]) });
// An effect's label, a small tag floating beside its marker: how wide its text may run, how far one long word may widen
// it, the room between marker and tag, how much further a tag may sit on a leader, the room tags may take outside the
// water, and the tag's padding and corner radius.
const LABEL = Object.freeze({ maxWidth: 108, wordCap: Infinity, gap: 4, leader: 100, margin: 220, paddingX: 7, paddingY: 4, radius: 7 });

const radians = (degrees) => (degrees * Math.PI) / 180;

export function layoutRipple({ center, rings, nodes }, measureText, options) {
  const geometry = styleGeometry(options), pad = geometry.padding;
  const labelWidth = Math.max(...nodes.map(node => measureText(node.label, TYPE_SCALE.smallStrong)));
  const ringStep = Math.max(WATER.step, labelWidth + LABEL.gap * 2);
  const widths = rings.map((_, index) => Math.max(WATER.first, labelWidth) + index * ringStep), outer = widths.at(-1) + WATER.shore;
  const reach = markerExtent("md", "ring");

  // A ripple's effects are dealt alternately to its right and left arcs, the first to the right on odd ripples and to the
  // left on even ones, then spaced evenly along each arc from the far side to the near side.
  const floats = rings.flatMap((_, index) => {
    const held = nodes.filter((node) => node.ring === index + 1);
    const sides = held.map((_, at) => ((at + index) % 2 ? "left" : "right"));
    return held.map((node, at) => {
      const side = sides[at], [from, to] = ARC[side], peers = sides.filter((other) => other === side).length, rank = sides.slice(0, at).filter((other) => other === side).length;
      const share = (rank + 0.5) / peers, angle = radians(side === "right" ? from + (to - from) * share : to - (to - from) * share);
      return { key: node.label, x: roundCoordinate(widths[index] * Math.sin(angle)), y: roundCoordinate(-widths[index] * WATER.tilt * Math.cos(angle)), ring: index };
    });
  });
  const names = rings.map((ring, index) => {
    const pill = measurePill(ring.label, { size: "sm", measureText });
    return { pill, x: roundCoordinate(-pill.width / 2), y: roundCoordinate(widths[index] * WATER.tilt - pill.height / 2) };
  });
  const cause = measurePill(center, { measureText });
  const causeBox = { x: roundCoordinate(-cause.width / 2), y: 12, width: cause.width, height: cause.height };

  // The tag a label is placed as: its text with the tag's padding around it.
  const tagOf = (textLines) => ({ textLines, width: Math.ceil(textLines.width) + LABEL.paddingX * 2, height: textLines.height + LABEL.paddingY * 2 });
  const edges = (box) => [
    { first: [box.x, box.y], last: [box.x + box.width, box.y] }, { first: [box.x, box.y + box.height], last: [box.x + box.width, box.y + box.height] },
    { first: [box.x, box.y], last: [box.x, box.y + box.height] }, { first: [box.x + box.width, box.y], last: [box.x + box.width, box.y + box.height] },
  ];
  const bounds = { x: -outer - LABEL.margin, y: -outer * WATER.tilt - 70, width: (outer + LABEL.margin) * 2, height: outer * WATER.tilt * 2 + 110 };
  const labelled = placePointLabels(floats.map((float) => ({
    ...float, reach,
    text: tagOf(wrapLines(float.key, { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText })),
  })), { bounds, gap: LABEL.gap, round: true, leader: LABEL.leader, obstacles: [causeBox, ...names.map((name) => ({ x: name.x, y: name.y, width: name.pill.width, height: name.pill.height }))].flatMap(edges) });

  const annotations = labelled.map((point) => [[point.label.x, point.label.y], [point.label.x + point.text.width, point.label.y + point.text.height]]);
  const extents = [[-outer, -outer * WATER.tilt], [outer, outer * WATER.tilt], [0, -DROP.fall - 34], ...annotations.flat()];
  const left = Math.min(...extents.map(([x]) => x)), top = Math.min(...extents.map(([, y]) => y));
  const right = Math.max(...extents.map(([x]) => x)), bottom = Math.max(...extents.map(([, y]) => y));
  const dx = roundCoordinate(pad - left), dy = roundCoordinate(pad - top);
  return {
    width: evenCeil(right - left + pad * 2),
    height: evenCeil(bottom - top + pad * 2),
    origin: [dx, dy], outer,
    ripples: widths.map((width) => ({ rx: width, ry: roundCoordinate(width * WATER.tilt) })),
    names: names.map((name) => ({ pill: name.pill, x: roundCoordinate(name.x + dx), y: roundCoordinate(name.y + dy) })),
    cause: { pill: cause, x: roundCoordinate(causeBox.x + dx), y: roundCoordinate(causeBox.y + dy) },
    floats: floats.map((float) => ({ key: float.key, x: roundCoordinate(float.x + dx), y: roundCoordinate(float.y + dy), ring: float.ring })),
    labels: labelled.map((point) => ({
      text: point.text, x: roundCoordinate(point.label.x + dx), y: roundCoordinate(point.label.y + dy),
      leader: point.leader && { first: point.leader.first.map((value, axis) => roundCoordinate(value + (axis ? dy : dx))), last: point.leader.last.map((value, axis) => roundCoordinate(value + (axis ? dy : dx))) },
    })),
  };
}

// An elliptical band of the given half thickness around a ripple's crest, as one even-odd path.
const band = (rx, ry, half) => {
  const ellipse = (a, b) => `M${-a} 0A${a} ${b} 0 1 0 ${a} 0A${a} ${b} 0 1 0 ${-a} 0Z`;
  return `${ellipse(rx + half, roundCoordinate(ry + half * WATER.tilt))}${ellipse(rx - half, roundCoordinate(ry - half * WATER.tilt))}`;
};

export function RippleBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const water = mixHex(accent, theme.colors.surface, WATER.tint), ripple = (index) => mixHex(accent, theme.colors.surface, WATER.ripple[index]);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} lift={false} finish="flat" />
    <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
      <ellipse className="ripple-water" cx={0} cy={0} rx={layout.outer} ry={roundCoordinate(layout.outer * WATER.tilt)} fill={water} />
      {layout.ripples.map((ring, index) => <g key={index} className="ripple-crest">
        <path d={band(ring.rx, ring.ry, WATER.crest)} fillRule="evenodd" fill={ripple(index)} />
        <ellipse cx={0} cy={0} rx={ring.rx - 3} ry={roundCoordinate(ring.ry - 3 * WATER.tilt)} fill="none" stroke={theme.colors.surface} strokeOpacity={0.7} strokeWidth={1.5} />
      </g>)}
      <g className="ripple-drop">
        <ellipse cx={0} cy={0} rx={DROP.splashX} ry={DROP.splashY} fill={mixHex(accent, theme.colors.surface, 0.45)} />
        <ellipse cx={0} cy={0} rx={DROP.splashX - 9} ry={DROP.splashY - 4} fill="none" stroke={theme.colors.surface} strokeOpacity={0.75} strokeWidth={1.5} />
        {DROP.beads.map(([x, y, radius], index) => <circle key={index} cx={x} cy={y} r={radius} fill={accent} />)}
        <path d={DROP.outline} transform={`translate(0 ${-DROP.fall})`} fill={accent} />
        <ellipse cx={-4} cy={-DROP.fall - 9} rx={2.5} ry={4.5} fill={theme.colors.surface} fillOpacity={0.45} />
      </g>
    </g>
    {layout.names.map((name, index) => <Pill key={index} pill={name.pill} x={name.x} y={name.y} color={accent} variant="outline" backdrop={water} />)}
    <Pill pill={layout.cause.pill} x={layout.cause.x} y={layout.cause.y} color={accent} variant="solid" backdrop={water} />
    {layout.floats.map((float) => <Marker key={float.key} x={float.x} y={float.y} size="md" kind="ring" color={accent} backdrop={ripple(float.ring)} />)}
    {layout.labels.map((label, index) => <g key={index}>
      {label.leader && <line x1={label.leader.first[0]} y1={label.leader.first[1]} x2={label.leader.last[0]} y2={label.leader.last[1]} stroke={theme.colors.muted} strokeWidth={1} />}
      <Surface x={label.x} y={label.y} width={label.text.width} height={label.text.height} radius={LABEL.radius} fill={theme.colors.surface} border={ripple(1)} lift={false} finish="flat" />
      <TextLines textLines={label.text.textLines} x={label.x + LABEL.paddingX} y={label.y + LABEL.paddingY} textColor={theme.colors.strong} />
    </g>)}
  </g>;
}
