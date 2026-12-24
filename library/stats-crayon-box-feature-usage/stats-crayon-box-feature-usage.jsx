import React from "react";
import {
  englishLabels,
  SolidShadow, StyleShape, StyleSolid, TYPE_SCALE, TextLines, accentShade, amountFormatter, boxFaces, contactShadow, evenCeil, mixHex, roundCoordinate, seriesColors, styleGeometry,
  styleText, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// The view looks at the box from the front and above: each unit of depth toward the viewer lowers a point rise px and
// moves it lean px left, so the box shows its floor, its right walls and the round fronts of the crayons.
const VIEW = Object.freeze({ lean: 0.16, rise: 0.45 });
// Crayons stand pitch apart, radius thick; an unused crayon is full tall to the point of its tip, which is tip long
// and ends in a point this wide. A worn tip is at most wornTip long and blunted to wornPoint. Round sides are drawn
// with segments steps across the front, the tip's end face with ring steps.
const CRAYON = Object.freeze({ pitch: 92, radius: 22, full: 270, tip: 44, point: 4, wornTip: 18, wornPoint: 11, segments: 10, ring: 20 });
// The paper wrapper runs from bottom to top on an unused crayon, lip wider than the wax, with a dark band band tall
// set inset in from each end. Wear tears it to at least gap below the tip, its torn edge dipping up to tear; a
// wrapper shorter than minimum has worn away.
const WRAPPER = Object.freeze({ bottom: 12, top: 196, lip: 1.5, band: 6, inset: 8, gap: 10, tear: 6, minimum: 16 });
// The box's walls and floor are wall thick, its side walls side tall, its floor depth deep; the front flap lies
// folded flat on the table, flap thick. Its back panel stands as tall as an unused crayon.
const BOX = Object.freeze({ wall: 6, side: 34, depth: 64, flap: 3, shade: 0.22 });
// The flap prints each name and percentage in front of its crayon, labelGap px narrower than the pitch, with the key
// keyGap below them; padding is kept clear inside the flap's edges.
const FLAP = Object.freeze({ padding: 12, labelGap: 8, valueGap: 2, keyGap: 10 });
// The paper of the wrapper is the wax color mixed this far toward the theme's surface.
const PAPER = 0.3;
// A crayon's contact shadow reaches spread past its foot.
const SHADOW = Object.freeze({ spread: 3 });
const KEY_TEXT = "Each crayon is worn down by the share using it: full length is unused, an empty ring is fully used";

// The page silhouette of a round solid under this view: the floor angle where its outline turns, and the front half
// from there through the side facing the viewer.
const SILHOUETTE = Math.atan(-VIEW.lean);
const frontAngles = () => Array.from({ length: CRAYON.segments + 1 }, (_, step) => SILHOUETTE + (Math.PI * step) / CRAYON.segments);
const floorPoint = ([u, v], radius, angle) => [u + radius * Math.cos(angle), v + radius * Math.sin(angle)];

// The round front of a frustum from radius bottom at z0 to radius top at z1; the top edge may drop by dip(step) to tear.
function roundSide(project, center, [bottom, z0], [top, z1], dip = () => 0) {
  const angles = frontAngles();
  return [
    ...angles.map((angle) => project([...floorPoint(center, bottom, angle), z0])),
    ...angles.map((angle, step) => project([...floorPoint(center, top, angle), z1 - dip(step)])).reverse(),
  ];
}

const ring = (project, center, radius, z) =>
  Array.from({ length: CRAYON.ring }, (_, step) => project([...floorPoint(center, radius, (2 * Math.PI * step) / CRAYON.ring), z]));

// A torn edge dips by a repeating ragged pattern, never more than tear.
const tornDip = (step) => [0, 0.8, 0.3, 1, 0.5, 0.15, 0.9, 0.4][step % 8] * WRAPPER.tear;

// The crayon left after its share is worn away: its length is exactly the unused share of full.
function layoutCrayon(project, center, adoptionPercent) {
  const length = (CRAYON.full * (100 - adoptionPercent)) / 100;
  const footprint = Array.from({ length: CRAYON.ring }, (_, step) => floorPoint(center, CRAYON.radius, (2 * Math.PI * step) / CRAYON.ring));
  if (length === 0) return { gone: ring(project, center, CRAYON.radius, 0) };
  const worn = adoptionPercent > 0;
  const tip = worn ? Math.min(CRAYON.wornTip, length / 2) : CRAYON.tip;
  const point = worn ? CRAYON.wornPoint : CRAYON.point;
  const shoulder = length - tip;
  const wrapperTop = Math.min(WRAPPER.top, shoulder - WRAPPER.gap);
  const torn = wrapperTop < WRAPPER.top;
  const paper = wrapperTop - (torn ? WRAPPER.tear : 0) - WRAPPER.bottom >= WRAPPER.minimum;
  const wrap = CRAYON.radius + WRAPPER.lip;
  const bands = paper ? [WRAPPER.bottom + WRAPPER.inset, ...(torn ? [] : [WRAPPER.top - WRAPPER.inset - WRAPPER.band])] : [];
  return {
    shadow: contactShadow(project, footprint, 0, SHADOW.spread),
    body: roundSide(project, center, [CRAYON.radius, 0], [CRAYON.radius, shoulder]),
    wrapper: paper && roundSide(project, center, [wrap, WRAPPER.bottom], [wrap, wrapperTop], torn ? tornDip : undefined),
    bands: bands.map((z) => roundSide(project, center, [wrap, z], [wrap, z + WRAPPER.band])),
    tip: roundSide(project, center, [CRAYON.radius, shoulder], [point, length]),
    end: ring(project, center, point, length),
  };
}

export function layoutCrayonBox({ features }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), labelStyle = styleText(options).title;
  const format = amountFormatter(features.map((feature) => feature.adoptionPercent), { suffix: "%" }, localize.language);
  const pitch = Math.ceil(Math.max(CRAYON.pitch, ...features.map(({ label }) => wordFitWidth(label, labelStyle, { maxWidth: CRAYON.pitch - FLAP.labelGap, wordCap: Infinity, measureText }) + FLAP.labelGap)));
  const width = features.length * pitch;
  const texts = features.map((feature) => {
    const label = wrapLines(feature.label, { style: labelStyle, maxWidth: pitch - FLAP.labelGap, measureText });
    const value = wrapLines(format(feature.adoptionPercent), { style: TYPE_SCALE.smallStrong, maxWidth: pitch - FLAP.labelGap, measureText });
    return { label, value, height: label.height + FLAP.valueGap + value.height };
  });
  const key = wrapLines(localize(KEY_TEXT), { style: TYPE_SCALE.small, maxWidth: width - 2 * FLAP.padding, measureText });
  const labelsHeight = Math.max(...texts.map((text) => text.height));
  const flapDepth = (2 * FLAP.padding + labelsHeight + FLAP.keyGap + key.height) / VIEW.rise;
  const front = BOX.depth + flapDepth;
  const originX = padding + BOX.wall + VIEW.lean * front, originY = padding + VIEW.rise * BOX.wall + CRAYON.full;
  const project = ([u, v, z]) => [roundCoordinate(originX + u - VIEW.lean * v), roundCoordinate(originY + VIEW.rise * v - z)];

  const flapZ = -BOX.wall + BOX.flap;
  const parts = {
    floor: boxFaces(project, [-BOX.wall, -BOX.wall, -BOX.wall], [width + 2 * BOX.wall, BOX.depth + BOX.wall, BOX.wall]),
    back: boxFaces(project, [-BOX.wall, -BOX.wall, 0], [width + 2 * BOX.wall, BOX.wall, CRAYON.full]),
    left: boxFaces(project, [-BOX.wall, 0, 0], [BOX.wall, BOX.depth, BOX.side]),
    right: boxFaces(project, [width, 0, 0], [BOX.wall, BOX.depth, BOX.side]),
    flap: boxFaces(project, [-BOX.wall, BOX.depth, -BOX.wall], [width + 2 * BOX.wall, flapDepth, BOX.flap]),
  };
  const crayons = features.map((feature, index) => layoutCrayon(project, [pitch * (index + 0.5), BOX.depth / 2], feature.adoptionPercent));

  // Text lies on the flap's top face; a column's depth sets how far the view leans it left.
  const flapTop = project([0, BOX.depth, flapZ])[1];
  const depthAt = (y) => (y - originY + flapZ) / VIEW.rise;
  const labelTop = flapTop + FLAP.padding;
  const labelDepth = depthAt(labelTop + labelsHeight / 2);
  const labels = texts.map((text, index) => {
    const x = roundCoordinate(originX + pitch * (index + 0.5) - VIEW.lean * labelDepth);
    return { index, text, x, labelY: roundCoordinate(labelTop), valueY: roundCoordinate(labelTop + text.label.height + FLAP.valueGap) };
  });
  const keyY = labelTop + labelsHeight + FLAP.keyGap;
  const keyX = originX - BOX.wall + FLAP.padding - VIEW.lean * depthAt(keyY + key.height / 2);

  return {
    width: evenCeil(originX + width + BOX.wall + VIEW.lean * BOX.wall + padding),
    height: evenCeil(originY + VIEW.rise * front + BOX.wall + padding),
    parts, crayons, labels,
    key: { text: key, x: roundCoordinate(keyX), y: roundCoordinate(keyY) },
  };
}

export function CrayonBoxBody({ layout, options }) {
  const theme = useTheme();
  const tones = seriesColors(layout.crayons.length, { palette: options.palette || theme.colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const board = mixHex(theme.colors.surface, theme.colors.muted, BOX.shade);
  const box = (faces) => <StyleSolid faces={faces} color={board} treatment={paint} />;
  const { parts } = layout;
  return <g>
    {box(parts.floor)}
    {box(parts.back)}
    {box(parts.left)}
    {layout.crayons.map((crayon, index) => {
      const wax = tones[index], paper = mixHex(wax, theme.colors.surface, PAPER), ink = accentShade(wax, theme);
      if (crayon.gone) return <polygon key={index} points={crayon.gone.join(" ")} fill="none" stroke={ink} strokeWidth={1.5} strokeDasharray="4 3" />;
      return <g key={index}>
        <SolidShadow points={crayon.shadow} kind="contact" />
        <StyleShape points={crayon.body} color={wax} treatment={paint} radius={0} light="round" />
        {crayon.wrapper && <StyleShape points={crayon.wrapper} color={paper} treatment={paint} radius={0} light="round" />}
        {crayon.bands.map((band, at) => <StyleShape key={at} points={band} color={ink} treatment={paint} radius={0} light="round" />)}
        <StyleShape points={crayon.tip} color={wax} treatment={paint} radius={0} light="round" />
        <StyleShape points={crayon.end} color={mixHex(wax, theme.colors.surface, PAPER / 2)} treatment={paint} radius={0} />
      </g>;
    })}
    {box(parts.right)}
    {box(parts.flap)}
    {layout.labels.map((label) => <g key={label.index}>
      <TextLines textLines={label.text.label} x={label.x} y={label.labelY} anchor="middle" textColor={theme.colors.strong} />
      <TextLines textLines={label.text.value} x={label.x} y={label.valueY} anchor="middle" textColor={accentShade(tones[label.index], theme)} />
    </g>)}
    <TextLines textLines={layout.key.text} x={layout.key.x} y={layout.key.y} textColor={theme.colors.muted} />
  </g>;
}
