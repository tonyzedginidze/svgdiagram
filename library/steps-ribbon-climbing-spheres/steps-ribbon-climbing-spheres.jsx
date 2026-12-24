import React from "react";
import {
  englishLabels,
  Connector, LINE_WIDTHS, Marker, SolidShadow, StableIcon, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, evenCeil, intersectParts,
  markerExtent, measureLines, mixHex, offsetBand, pathLength, pointAlongPath, readableInk, roundCoordinate, scopedId, seriesColors, smoothPath, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Every sphere is radius px; its outline is sampled at samples points for clearance checks. The icon (icon px square)
// sits lift px above the sphere's center, clear of the ribbon wrapped round its lower front.
const SPHERE = Object.freeze({ radius: 44, samples: 64, icon: 26, lift: 5 });
// The ribbon wraps each sphere along a circle of latitude drop radii below its equator, seen from tilt radians above and
// leaning lean radians so it climbs to the right. It runs round the front from the left limb to the right limb in arc
// samples, then on round the back through the tail angles, where the sphere hides it.
const BELT = Object.freeze({ drop: 0.15, tilt: 0.64, lean: -0.2, arc: 14, tail: [-0.45, -0.9, -1.3] });
// The ribbon is halfWidth px either side of its centerline, sampled every spacing px. A step's segment starts hidden
// behind the previous sphere (at hidden, in radii from its center, then inner radii along the emerge angle), comes out
// at the emerge angle (radians clockwise from pointing right), reaches reach radii out, arches arch radii above the
// higher of its ends and drops onto its own sphere's left limb from approach radii above it. The first segment starts
// at lead (radii from the first left limb) with a swallowtail notch notch px deep.
const RIBBON = Object.freeze({ halfWidth: 10, spacing: 3, hidden: [0.2, -0.25], inner: 0.6, emerge: -0.62, reach: 1.55, arch: 0.2, approach: 0.6, lead: [-0.85, -1.25], notch: 9 });
// Where the ribbon lies across a sphere it casts a contact shadow offset px onto it, and catches the light along its
// upper edge.
const WRAP = Object.freeze({ offset: [1.5, 3.5], shadowOpacity: 0.16, edgeOpacity: 0.6, edgeWidth: 1 });
// The bottom of the sphere with the largest value (or the last sphere, without values) stands max px above the floor.
export const RISE = Object.freeze({ max: 236 });
// A floor shadow is an ellipse flatten times as tall as wide, one sphere radius wide on the floor and shrink less at the
// greatest height, moved offset px right per px of height, away from the light. It is stacked from translucent
// ellipses at the layers fractions of its size, the inner ones shrinking by fade more at the greatest height, so a high
// shadow is smaller, fainter and softer. A sphere lower than contact of the greatest height gets a darker core.
const SHADOW = Object.freeze({ flatten: 0.2, shrink: 0.4, offset: 0.1, layers: [1, 0.74, 0.5], fade: [0, 0.2, 0.32], contact: 0.15, samples: 40 });
// A sphere at least min px above the floor drops a dashed line to a marker of this size at its floor point.
const DROP = Object.freeze({ marker: "sm", min: 16 });
// Each step's caption is a centered column at most width px wide (wider only for one long word), columns gap px apart.
// It sits sphere px above its sphere (raised or shifted when the ribbon is in the way) or row px below the floor
// shadows, clearance px from every other mark.
const TEXT = Object.freeze({ width: 150, gap: 22, codeGap: 2, descriptionGap: 4, sphere: 10, row: 18, raises: [0, 14, 28, 42], shifts: [0, -26, 26], clearance: 6 });
const NOTE = Object.freeze({ width: 210, gap: 18, scaled: "Height above the floor is to scale", schematic: "Schematic: equal rises show order only" });
const PADDING = 16;
// Neighbouring sphere centers stay at least this far apart, leaving room for the ribbon's arch between them.
const MIN_PITCH = 150;

const roundPoint = (point) => point.map(roundCoordinate);
const toPoints = (points) => points.map((point) => point.join(",")).join(" ");
const polar = (center, radius, angle) => [center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle)];
const boxPolygon = ({ left, top, right, bottom }) => [[left, top], [right, top], [right, bottom], [left, bottom]];

function ellipsePoints([cx, cy], rx, ry, samples) {
  return Array.from({ length: samples }, (_, index) => {
    const angle = (index * 2 * Math.PI) / samples;
    return roundPoint([cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)]);
  });
}

function boundsOf(points) {
  const [left, top] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis])));
  const [right, bottom] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
  return { left, top, right, bottom };
}

const obstacle = (polygon) => ({ polygon, box: boundsOf(polygon) });

function blocked(box, obstacles) {
  const grown = { left: box.left - TEXT.clearance, top: box.top - TEXT.clearance, right: box.right + TEXT.clearance, bottom: box.bottom + TEXT.clearance };
  const polygon = boxPolygon(grown);
  return obstacles.some(({ polygon: other, box: near }) => near.left <= grown.right && near.right >= grown.left && near.top <= grown.bottom && near.bottom >= grown.top
    && intersectParts(polygon, other).length > 0);
}

// A point on the circle of latitude the ribbon wraps round a sphere: theta π is the left limb, π/2 the lowest point at
// the front, 0 the right limb, and negative angles run round the hidden back.
function beltPoint(center, theta) {
  const radius = SPHERE.radius, rho = radius * Math.sqrt(1 - BELT.drop ** 2);
  const x = rho * Math.cos(theta), y = BELT.drop * radius * Math.cos(BELT.tilt) + rho * Math.sin(BELT.tilt) * Math.sin(theta);
  const [cos, sin] = [Math.cos(BELT.lean), Math.sin(BELT.lean)];
  return [center[0] + x * cos - y * sin, center[1] + x * sin + y * cos];
}

// One step's ribbon: a constant-width band along a smooth centerline through controls, cut where it crosses the two
// limbs into the parts behind the spheres and the part wrapped across the front of its own sphere.
function ribbonSegment(controls, limbs, notched) {
  const path = smoothPath(controls.map(roundPoint), { curve: "catmullRom" });
  const count = Math.max(2, Math.ceil(pathLength(path) / RIBBON.spacing));
  const centerline = Array.from({ length: count + 1 }, (_, index) => {
    const { x, y } = pointAlongPath(path, index / count);
    return [x, y];
  }).filter((point, index, all) => !index || point[0] !== all[index - 1][0] || point[1] !== all[index - 1][1]);
  const nearest = ([x, y]) => centerline.reduce((best, point, index) => (Math.hypot(point[0] - x, point[1] - y) < Math.hypot(centerline[best][0] - x, centerline[best][1] - y) ? index : best), 0);
  const [enter, leave] = limbs.map(nearest);
  const band = offsetBand(centerline, RIBBON.halfWidth);
  const piece = (from, to) => [...band.left.slice(from, to + 1), ...[...band.right.slice(from, to + 1)].reverse()];
  const lead = piece(0, enter);
  if (notched) {
    const [[x0, y0], [x1, y1]] = centerline, length = Math.hypot(x1 - x0, y1 - y0);
    lead.push(roundPoint([x0 + ((x1 - x0) / length) * RIBBON.notch, y0 + ((y1 - y0) / length) * RIBBON.notch]));
  }
  return { behind: [lead, piece(leave, centerline.length - 1)], front: piece(enter, leave), edge: band.left.slice(enter, leave + 1) };
}

function measureCaption(step, index, format, measureText) {
  const code = measureLines([String(index + 1).padStart(2, "0")], { style: TYPE_SCALE.smallStrong, measureText });
  const label = wrapLines(step.label, { style: TYPE_SCALE.title, maxWidth: TEXT.width, wordCap: Infinity, measureText });
  const value = format ? measureLines([format(step.value)], { style: TYPE_SCALE.bodyStrong, measureText }) : undefined;
  const description = wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: TEXT.width, wordCap: Infinity, measureText });
  const parts = [{ role: "code", block: code, gap: 0 }, { role: "label", block: label, gap: TEXT.codeGap }, ...(value ? [{ role: "value", block: value, gap: 0 }] : []), { role: "description", block: description, gap: TEXT.descriptionGap }];
  let top = 0;
  const placed = parts.map((part) => {
    top += part.gap;
    const at = top;
    top += part.block.height;
    return { ...part, top: at };
  });
  return { parts: placed, width: Math.max(...parts.map((part) => part.block.width)), height: top };
}

export function layoutRibbonClimbingSpheres({ steps, unit, valueLabel }, measureText, localize = englishLabels) {
  const count = steps.length, scaled = steps[0].value !== undefined, radius = SPHERE.radius;
  const values = scaled ? steps.map((step) => step.value) : undefined;
  const format = scaled ? amountFormatter(values, { suffix: unit }, localize.language) : undefined;
  const largest = scaled ? Math.max(...values) : undefined;
  const heights = steps.map((step, index) => (scaled ? (RISE.max * step.value) / largest : (RISE.max * index) / (count - 1)));
  const captions = steps.map((step, index) => measureCaption(step, index, format, measureText));
  const pitch = Math.max(MIN_PITCH, ...captions.map((caption) => caption.width + TEXT.gap));
  const floor = 0;
  const centers = heights.map((height, index) => roundPoint([index * pitch, floor - height - radius]));

  const segments = centers.map((center, index) => {
    const arc = Array.from({ length: BELT.arc + 1 }, (_, step) => beltPoint(center, Math.PI * (1 - step / BELT.arc)));
    const enter = arc[0];
    const approach = [enter[0] + Math.sin(BELT.lean) * RIBBON.approach * radius, enter[1] - Math.cos(BELT.lean) * RIBBON.approach * radius];
    let start;
    if (index === 0) start = [[enter[0] + RIBBON.lead[0] * radius, enter[1] + RIBBON.lead[1] * radius]];
    else {
      const previous = centers[index - 1];
      const out = polar(previous, RIBBON.reach * radius, RIBBON.emerge);
      start = [
        [previous[0] + RIBBON.hidden[0] * radius, previous[1] + RIBBON.hidden[1] * radius],
        polar(previous, RIBBON.inner * radius, RIBBON.emerge),
        out,
        [(out[0] + approach[0]) / 2, Math.min(out[1], approach[1]) - RIBBON.arch * radius],
      ];
    }
    const tail = BELT.tail.map((theta) => beltPoint(center, theta));
    return ribbonSegment([...start, approach, ...arc, ...tail], [enter, arc.at(-1)], index === 0);
  });

  const icons = centers.map(([x, y], index) => {
    const box = { left: x - SPHERE.icon / 2, top: y - SPHERE.lift - SPHERE.icon / 2, right: x + SPHERE.icon / 2, bottom: y - SPHERE.lift + SPHERE.icon / 2 };
    if (intersectParts(boxPolygon(box), segments[index].front).length) throw new Error(`Step ${index + 1}'s icon overlaps the ribbon on its sphere`);
    return { icon: steps[index].icon, x: roundCoordinate(box.left), y: roundCoordinate(box.top) };
  });

  const shadows = centers.map(([x], index) => {
    const rise = heights[index] / RISE.max, width = radius * (1 - SHADOW.shrink * rise);
    const center = [x + heights[index] * SHADOW.offset, floor];
    return SHADOW.layers.map((size, layer) => {
      const scale = size - SHADOW.fade[layer] * rise;
      const contact = layer === SHADOW.layers.length - 1 && rise < SHADOW.contact;
      return { kind: contact ? "contact" : "cast", points: ellipsePoints(center, width * scale, width * scale * SHADOW.flatten, SHADOW.samples) };
    });
  });

  const extent = markerExtent(DROP.marker, "ring");
  const drops = centers.map(([x, y], index) => (heights[index] >= DROP.min ? { x, top: y + radius, bottom: roundCoordinate(floor - extent), floor } : null));

  const obstacles = [
    ...centers.map((center) => obstacle(ellipsePoints(center, radius, radius, SPHERE.samples))),
    ...segments.flatMap((segment) => [...segment.behind, segment.front]).map(obstacle),
    ...drops.filter(Boolean).map((drop) => obstacle(boxPolygon({ left: drop.x - extent, right: drop.x + extent, top: drop.top, bottom: drop.floor + extent }))),
    ...shadows.map((layers) => obstacle(layers[0].points)),
  ];
  const rowTop = floor + radius * SHADOW.flatten + TEXT.row;
  const taken = [];
  const placedCaptions = captions.map((caption, index) => {
    const [x, y] = centers[index];
    const above = TEXT.raises.flatMap((raise) => TEXT.shifts.map((shift) => [x + shift, y - radius - TEXT.sphere - raise - caption.height]));
    const below = [[x, rowTop]];
    const candidates = index < count / 2 ? [...above, ...below] : [...below, ...above];
    for (const [middle, top] of candidates) {
      const box = { left: middle - caption.width / 2, top, right: middle + caption.width / 2, bottom: top + caption.height };
      if (!blocked(box, [...obstacles, ...taken.map((other) => obstacle(boxPolygon(other)))])) {
        taken.push(box);
        return { ...caption, box, middle: roundCoordinate(middle), top: roundCoordinate(top) };
      }
    }
    throw new Error(`Step ${index + 1}'s caption finds no clear place beside its sphere`);
  });

  const noteLines = scaled ? [[valueLabel, TYPE_SCALE.smallStrong], [localize(NOTE.scaled), TYPE_SCALE.small]] : [[localize(NOTE.schematic), TYPE_SCALE.small]];
  const noteBlocks = noteLines.map(([text, style]) => wrapLines(text, { style, maxWidth: NOTE.width, wordCap: Infinity, measureText }));
  const noteSize = { width: Math.max(...noteBlocks.map((block) => block.width)), height: noteBlocks.reduce((sum, block) => sum + block.height, 0) };
  const drawn = boundsOf([...obstacles.flatMap((item) => item.polygon), ...taken.flatMap(boxPolygon)]);
  const noteCandidates = [[drawn.left, rowTop], [drawn.left, drawn.top], [drawn.left, drawn.bottom + NOTE.gap]];
  const noteAt = noteCandidates.find(([left, top]) => !blocked({ left, top, right: left + noteSize.width, bottom: top + noteSize.height }, [...obstacles, ...taken.map((box) => obstacle(boxPolygon(box)))]));
  const noteBox = { left: noteAt[0], top: noteAt[1], right: noteAt[0] + noteSize.width, bottom: noteAt[1] + noteSize.height };

  const all = boundsOf([...boxPolygon(drawn), ...boxPolygon(noteBox)]);
  return {
    width: evenCeil(all.right - all.left + PADDING * 2),
    height: evenCeil(all.bottom - all.top + PADDING * 2),
    origin: roundPoint([PADDING - all.left, PADDING - all.top]),
    centers, segments, icons, shadows, drops, scaled,
    captions: placedCaptions,
    note: noteBlocks.map((block, index) => ({ block, left: roundCoordinate(noteBox.left), top: roundCoordinate(noteBox.top + noteBlocks.slice(0, index).reduce((sum, previous) => sum + previous.height, 0)) })),
  };
}

// The tones of a sphere in its step's color under the shared light: a pale tinted body, a highlight toward the light at
// the upper left, and a terminator and rim turning away from it at the lower right.
function sphereTones(color, theme) {
  const { colors } = theme, dark = theme.mode === "dark";
  const [light, shade] = dark ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const base = mixHex(color, colors.surface, dark ? 0.35 : 0.7);
  return {
    base,
    highlight: mixHex(base, light, dark ? 0.3 : 0.82),
    terminator: mixHex(base, shade, dark ? 0.3 : 0.14),
    rim: mixHex(base, shade, dark ? 0.5 : 0.3),
  };
}

function Sphere({ center: [cx, cy], color }) {
  const theme = useTheme(), { colors } = theme, radius = SPHERE.radius;
  const tones = sphereTones(color, theme);
  const fillId = scopedId("climbing-sphere", [tones.highlight, tones.base, tones.terminator, tones.rim]);
  const glintId = scopedId("climbing-sphere-glint", [colors.surface]);
  const glint = roundPoint([cx - radius * 0.36, cy - radius * 0.42]);
  return <g className="climbing-sphere">
    <defs>
      <radialGradient id={fillId} cx={0.38} cy={0.34} r={0.66} fx={0.3} fy={0.26}>
        <stop offset={0} stopColor={tones.highlight} />
        <stop offset={0.42} stopColor={tones.base} />
        <stop offset={0.84} stopColor={tones.terminator} />
        <stop offset={1} stopColor={tones.rim} />
      </radialGradient>
      {theme.mode !== "dark" && <radialGradient id={glintId}>
        <stop offset={0} stopColor={colors.surface} stopOpacity={0.75} />
        <stop offset={1} stopColor={colors.surface} stopOpacity={0} />
      </radialGradient>}
    </defs>
    <circle cx={cx} cy={cy} r={radius} fill={`url(#${fillId})`} />
    <circle cx={cx} cy={cy} r={radius - 0.5} fill="none" stroke={tones.rim} strokeOpacity={0.45} strokeWidth={LINE_WIDTHS.hairline} />
    {theme.mode !== "dark" && <ellipse cx={glint[0]} cy={glint[1]} rx={roundCoordinate(radius * 0.26)} ry={roundCoordinate(radius * 0.15)} transform={`rotate(-35 ${glint[0]} ${glint[1]})`} fill={`url(#${glintId})`} />}
  </g>;
}

function FrontWrap({ segment, center: [cx, cy], color }) {
  const theme = useTheme(), { colors } = theme, lit = theme.mode !== "dark";
  const clipId = scopedId("climbing-sphere-clip", [cx, cy, SPHERE.radius]);
  return <g className="climbing-ribbon-front">
    {lit && <>
      <defs><clipPath id={clipId}><circle cx={cx} cy={cy} r={SPHERE.radius} /></clipPath></defs>
      <g clipPath={`url(#${clipId})`}>
        <polygon points={toPoints(segment.front)} transform={`translate(${WRAP.offset[0]} ${WRAP.offset[1]})`} fill={colors.strong} fillOpacity={WRAP.shadowOpacity} />
      </g>
    </>}
    <polygon points={toPoints(segment.front)} fill={color} />
    {lit && <polyline points={toPoints(segment.edge)} fill="none" stroke={colors.surface} strokeOpacity={WRAP.edgeOpacity} strokeWidth={WRAP.edgeWidth} strokeLinecap="round" strokeLinejoin="round" />}
  </g>;
}

function Caption({ caption, color }) {
  const theme = useTheme(), { colors } = theme;
  const ink = { code: readableInk(accentShade(color, theme), colors.strong, colors.soft), label: colors.strong, value: colors.strong, description: colors.muted };
  return <g className="climbing-caption">
    {caption.parts.map((part) => (
      <TextLines key={part.role} textLines={part.block} x={caption.middle} y={roundCoordinate(caption.top + part.top)} anchor="middle" textColor={ink[part.role]} />
    ))}
  </g>;
}

export function RibbonClimbingSpheresBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const stepColors = seriesColors(layout.centers.length, { palette: options.palette || colors.palette, theme });
  const iconInks = stepColors.map((color) => {
    const tones = sphereTones(color, theme);
    return readableInk(accentShade(color, theme), colors.strong, mixHex(tones.highlight, tones.base, 0.5), 3);
  });
  return <g className="steps-ribbon-climbing-spheres">
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.origin[0]} ${layout.origin[1]})`}>
      {layout.shadows.flatMap((layers, index) => layers.map((layer, part) => <SolidShadow key={`shadow-${index}-${part}`} points={layer.points} kind={layer.kind} />))}
      {layout.drops.map((drop, index) => drop && <g key={`drop-${index}`}>
        <Connector x1={drop.x} y1={drop.top} x2={drop.x} y2={drop.bottom} dash="dashed" lineWidth={LINE_WIDTHS.light} />
        <Marker x={drop.x} y={drop.floor} size={DROP.marker} kind="ring" color={stepColors[index]} backdrop={colors.soft} />
      </g>)}
      {layout.segments.flatMap((segment, index) => segment.behind.map((points, part) => (
        <polygon key={`behind-${index}-${part}`} points={toPoints(points)} fill={stepColors[index]} />
      )))}
      {layout.centers.map((center, index) => <Sphere key={`sphere-${index}`} center={center} color={stepColors[index]} />)}
      {layout.segments.map((segment, index) => <FrontWrap key={`front-${index}`} segment={segment} center={layout.centers[index]} color={stepColors[index]} />)}
      {layout.icons.map((icon, index) => <StableIcon key={`icon-${index}`} icon={icon.icon} x={icon.x} y={icon.y} size={SPHERE.icon} color={iconInks[index]} />)}
      {layout.captions.map((caption, index) => <Caption key={`caption-${index}`} caption={caption} color={stepColors[index]} />)}
      {layout.note.map((line, index) => (
        <TextLines key={`note-${index}`} textLines={line.block} x={line.left} y={line.top} textColor={index === 0 && layout.scaled ? colors.body : colors.muted} />
      ))}
    </g>
  </g>;
}
