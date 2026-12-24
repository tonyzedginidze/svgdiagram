import React from "react";
import {
  englishLabels,
  LINE_WIDTHS, SOLID_FACE_RADIUS, SolidShadow, StyleShape, TYPE_SCALE, TextFitError, TextLines, TitleBlock, accentShade, amountFormatter, contactShadow,
  evenCeil, measureLines, prismFaceFills, rampColors, readableInk, roundCoordinate, scopedId, shareTexts, spreadLabels, styleGeometry, styleText,
  sumAmounts, useTheme, visibleParts, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The thinnest layer, as a percentage of the whole: its band on the cut stays tall enough to point a leader into.
export const LAYER_PERCENT = Object.freeze({ min: 6 });
// The dome: its radius in page pixels, how far the view tilts down onto it (degrees), the wedge cut out of it between two
// azimuths (degrees clockwise from facing the viewer), how finely its round edges are sampled (points per 90°), and how
// far past the base the removed skin is traced (a fraction of the radius).
const DOME = Object.freeze({ radius: 190, tilt: 23, cutFrom: -22, cutTo: 86, quarterSteps: 24, notchOverreach: 1.06 });
// The skin's light from the upper left: a soft highlight at focus (fractions of the radius from the center) fading to
// a shaded far side, and a lit rim where the cut meets the skin.
const SKIN = Object.freeze({ focus: [-0.38, -0.55], reach: 1.7, highlight: 0.26, shade: 0.2, rim: 0.75 });
// The floor's contact shadow grows the dome's footprint by spread pixels.
const SHADOW = Object.freeze({ spread: 7 });
// The whole's total, upright on the skin's left flank, centered at this azimuth and elevation, kept inset px inside it.
const TOTAL = Object.freeze({ azimuth: -44, elevation: 20, maxWidth: 96, inset: 8 });
// Each layer's leader starts on its band of the broad cut face, anchor of the way across the band, runs level out of
// the dome, then bends to its entry; entries stand gap px right of the dome, between px apart.
const CALLOUT = Object.freeze({ anchor: 0.62, gap: 44, clear: 8, between: 10, maxWidth: 176, cap: 340, dot: 2.6, inkGutter: 8 });
const NOTE = Object.freeze({ gap: 14 });

const radians = (degrees) => (degrees * Math.PI) / 180;

// Dome-frame [x, y, z] (y up, z toward the viewer) to the page around the dome's center at 0, 0.
function domeProjection() {
  const tiltCos = Math.cos(radians(DOME.tilt)), tiltSin = Math.sin(radians(DOME.tilt));
  return ([x, y, z]) => [roundCoordinate(x), roundCoordinate(-y * tiltCos + z * tiltSin)];
}

const skinPoint = (radius, azimuth, elevation) => {
  const across = radius * Math.cos(radians(elevation));
  return [across * Math.sin(radians(azimuth)), radius * Math.sin(radians(elevation)), across * Math.cos(radians(azimuth))];
};
const steps = (from, to) => {
  const count = Math.max(1, Math.ceil((Math.abs(to - from) / 90) * DOME.quarterSteps));
  return Array.from({ length: count + 1 }, (_, step) => from + ((to - from) * step) / count);
};
const distinct = (points) => points.filter((point, index) => {
  const previous = points[(index + points.length - 1) % points.length];
  return point[0] !== previous[0] || point[1] !== previous[1];
});

// The cross-section of one layer on the cut at an azimuth: from the dome's axis out to its skin, between two heights.
function bandFace(project, radius, azimuth, low, high) {
  const elevations = steps(Math.asin(low / radius) * (180 / Math.PI), Math.asin(Math.min(1, high / radius)) * (180 / Math.PI));
  return distinct([[0, low, 0], ...elevations.map((elevation) => skinPoint(radius, azimuth, elevation)), [0, high, 0]].map(project));
}

function domeSkin(project, radius) {
  // The outline of the whole dome: the upper half of its silhouette circle over the front half of its base.
  const outline = distinct([
    ...steps(0, 180).map((angle) => [roundCoordinate(radius * Math.cos(radians(angle))), roundCoordinate(-radius * Math.sin(radians(angle)))]),
    ...steps(-90, 90).map((azimuth) => project(skinPoint(radius, azimuth, 0))),
  ]);
  // The skin the wedge took away, opening the dome from its base to its apex. Its base edge runs a little outside the
  // dome's base, so the cut leaves no sliver where two samplings of the same base curve differ.
  const beyondBase = (azimuth) => project(skinPoint(radius, azimuth, 0).map((coordinate) => coordinate * DOME.notchOverreach));
  const notch = distinct([
    ...steps(0, 90).map((elevation) => project(skinPoint(radius, DOME.cutFrom, elevation))),
    ...steps(90, 0).map((elevation) => project(skinPoint(radius, DOME.cutTo, elevation))),
    ...steps(DOME.cutTo, DOME.cutFrom).map(beyondBase),
  ]);
  const skinParts = visibleParts(outline, [notch]);
  if (skinParts.length !== 1 || skinParts[0].length !== 1) throw new Error("The cut must leave the dome's skin in one piece");
  return { skin: skinParts[0][0], outline };
}

function fitDomeTotal(project, block) {
  const initial = domeSkin(project, DOME.radius);
  const [x, y] = project(skinPoint(DOME.radius, TOTAL.azimuth, TOTAL.elevation));
  const halfWidth = block.width / 2 + TOTAL.inset;
  const halfHeight = block.height / 2 + TOTAL.inset;
  function fits(radius) {
    const scale = DOME.radius / radius;
    const dx = halfWidth * scale;
    const dy = halfHeight * scale;
    return visibleParts([[x - dx, y - dy], [x + dx, y - dy], [x + dx, y + dy], [x - dx, y + dy]], [initial.skin]).length === 0;
  }
  let radius = DOME.radius;
  while (radius < DOME.radius * 4 && !fits(radius)) radius += 12;
  if (!fits(radius)) throw new TextFitError("The total and its label do not fit on the dome's skin");
  return { radius, ...(radius === DOME.radius ? initial : domeSkin(project, radius)) };
}

export function layoutSlicedDome({ segments, totalLabel, prefix = "", suffix = "" }, measureText, options = {}, localize = englishLabels) {
  const project = domeProjection(), tiltSin = Math.sin(radians(DOME.tilt));
  const values = segments.map(({ value }) => value), total = sumAmounts(values);
  const format = amountFormatter([...values, total], { prefix, suffix }, localize.language), shares = shareTexts(values, localize.language);
  const style = styleText(options);
  const totalBlock = wrapTitleBlock({ title: format(total), description: totalLabel }, { measureText, style, maxWidth: TOTAL.maxWidth, wordCap: Infinity });
  const { radius, skin, outline } = fitDomeTotal(project, totalBlock);
  const [totalX, totalCenter] = project(skinPoint(radius, TOTAL.azimuth, TOTAL.elevation));
  const totalY = roundCoordinate(totalCenter - totalBlock.height / 2);

  // Layers stack from the floor up, each as tall as its share of the whole.
  let floor = 0;
  const layers = segments.map((segment, index) => {
    const low = floor, high = index === segments.length - 1 ? radius : floor + (segment.value / total) * radius;
    floor = high;
    return {
      index, low, high,
      narrow: bandFace(project, radius, DOME.cutFrom, low, high), broad: bandFace(project, radius, DOME.cutTo, low, high),
    };
  });
  const seams = layers.slice(1).map(({ low }) => {
    const across = Math.sqrt(radius ** 2 - low ** 2);
    return [[across * Math.sin(radians(DOME.cutFrom)), low, across * Math.cos(radians(DOME.cutFrom))], [0, low, 0], [across * Math.sin(radians(DOME.cutTo)), low, across * Math.cos(radians(DOME.cutTo))]].map(project);
  });
  const rims = [DOME.cutFrom, DOME.cutTo].map((azimuth) => steps(0, 90).map((elevation) => project(skinPoint(radius, azimuth, elevation))));
  const footprint = steps(0, 360).slice(0, -1).map((azimuth) => [radius * Math.sin(radians(azimuth)), radius * Math.cos(radians(azimuth))]);
  const shadow = contactShadow(([u, v, height]) => project([u, height, v]), footprint, 0, SHADOW.spread);

  // The right edge of the dome at a page height: its silhouette circle above the base's middle, the base ellipse below.
  const rightEdge = (y) => (y <= 0 ? Math.sqrt(Math.max(0, radius ** 2 - y ** 2)) : radius * Math.sqrt(Math.max(0, 1 - (y / (radius * tiltSin)) ** 2)));
  const columnX = roundCoordinate(radius + CALLOUT.gap);
  const entries = [...layers].reverse().map((layer) => {
    const middle = (layer.low + layer.high) / 2, across = Math.sqrt(radius ** 2 - middle ** 2) * CALLOUT.anchor;
    const anchor = project([across * Math.sin(radians(DOME.cutTo)), middle, across * Math.cos(radians(DOME.cutTo))]);
    const block = wrapTitleBlock({ title: segments[layer.index].label, description: `${format(values[layer.index])} · ${shares[layer.index]}` }, { measureText, style, maxWidth: CALLOUT.maxWidth, wordCap: CALLOUT.cap });
    return { index: layer.index, anchor, exit: roundCoordinate(rightEdge(anchor[1]) + CALLOUT.clear), block };
  });
  const tops = spreadLabels(entries.map(({ anchor, block }) => ({ center: anchor[1], height: block.height })), { top: -radius, gap: CALLOUT.between });
  const callouts = entries.map((entry, position) => ({ ...entry, y: tops[position], center: roundCoordinate(tops[position] + entry.block.height / 2), x: columnX }));

  const note = measureLines([localize("Layer heights on the cut show each part's share of the whole")], { measureText, style: TYPE_SCALE.small });
  const left = Math.min(...outline.map(([x]) => x), ...shadow.map(([x]) => x)) - CALLOUT.inkGutter;
  const top = Math.min(-radius, ...callouts.map(({ y }) => y)) - 2;
  const solidBottom = Math.max(...shadow.map(([, y]) => y), ...callouts.map(({ y, block }) => y + block.height));
  const noteY = solidBottom + NOTE.gap;
  const right = Math.max(columnX + Math.max(...callouts.map(({ block }) => block.width)), left + note.width) + CALLOUT.inkGutter;
  const shift = ([x, y]) => [roundCoordinate(x - left), roundCoordinate(y - top)];
  const ring = (points) => points.map(shift);
  return {
    skin: ring(skin), shadow: ring(shadow), seams: seams.map(ring), rims: rims.map(ring),
    layers: layers.map((layer) => ({ index: layer.index, narrow: ring(layer.narrow), broad: ring(layer.broad) })),
    center: shift([0, 0]), radius,
    total: { block: totalBlock, x: roundCoordinate(totalX - left), y: roundCoordinate(totalY - top) },
    callouts: callouts.map((callout) => ({
      ...callout, anchor: shift(callout.anchor), exit: roundCoordinate(callout.exit - left), x: roundCoordinate(callout.x - left),
      y: roundCoordinate(callout.y - top), center: roundCoordinate(callout.center - top),
    })),
    note, noteY: roundCoordinate(noteY - top),
    width: evenCeil(right - left), height: evenCeil(noteY - top + note.height + 2),
  };
}

function SkinLight({ center, radius, points }) {
  const { colors } = useTheme();
  const [x, y] = [center[0] + SKIN.focus[0] * radius, center[1] + SKIN.focus[1] * radius].map(roundCoordinate);
  const id = scopedId("dome-light", [x, y, radius, colors.surface, colors.strong]);
  return <g>
    <defs>
      <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={x} cy={y} r={roundCoordinate(radius * SKIN.reach)}>
        <stop offset="0" stopColor={colors.surface} stopOpacity={SKIN.highlight} />
        <stop offset="0.42" stopColor={colors.surface} stopOpacity="0" />
        <stop offset="1" stopColor={colors.strong} stopOpacity={SKIN.shade} />
      </radialGradient>
    </defs>
    <polygon points={points.map((point) => point.join(",")).join(" ")} fill={`url(#${id})`} />
  </g>;
}

const polyline = (points) => points.map((point) => point.join(",")).join(" ");

export function SlicedDomeBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme, lit = theme.mode !== "dark", ground = theme.grounds[0].background;
  const accent = options.accent ?? colors.accent;
  // The base layer is the deepest shade, each layer above it paler.
  const strata = rampColors(accent, layout.layers.length, { faintest: 0.74, deepest: 0, theme }).reverse();
  const skinColor = accentShade(accent, theme);
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const leader = readableInk(colors.muted, colors.contrast, ground, 3);
  return <g>
    <SolidShadow kind="contact" points={layout.shadow} />
    <StyleShape points={layout.skin} color={skinColor} treatment={paint} radius={0}>
      {lit && <SkinLight center={layout.center} radius={layout.radius} points={layout.skin} />}
      <TitleBlock titleBlock={layout.total.block} x={layout.total.x} y={layout.total.y} anchor="middle" />
    </StyleShape>
    {layout.layers.map(({ index, narrow, broad }) => {
      const fills = prismFaceFills(strata[index], theme);
      return <g key={index}>
        <StyleShape points={narrow} color={fills.right} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />
        <StyleShape points={broad} color={fills.left} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />
      </g>;
    })}
    {layout.seams.map((seam, index) => (
      <polyline key={index} points={polyline(seam)} fill="none" stroke={colors.surface} strokeOpacity={0.7} strokeWidth={LINE_WIDTHS.hairline} strokeLinejoin="round" />
    ))}
    {lit && layout.rims.map((rim, index) => (
      <polyline key={index} points={polyline(rim)} fill="none" stroke={colors.surface} strokeOpacity={SKIN.rim} strokeWidth={LINE_WIDTHS.hairline} strokeLinecap="round" />
    ))}
    {layout.callouts.map(({ index, anchor, exit, x, center, y, block }) => <g key={index}>
      <path d={`M${anchor[0]} ${anchor[1]}H${exit}L${x - 8} ${center}H${x - 4}`} fill="none" stroke={leader} strokeWidth={1} strokeLinejoin="round" />
      <circle cx={anchor[0]} cy={anchor[1]} r={CALLOUT.dot} fill={colors.surface} stroke={leader} strokeWidth={1.2} />
      <TitleBlock titleBlock={block} x={x} y={y} />
    </g>)}
    <TextLines textLines={layout.note} x={0} y={layout.noteY} textColor={colors.muted} />
  </g>;
}
