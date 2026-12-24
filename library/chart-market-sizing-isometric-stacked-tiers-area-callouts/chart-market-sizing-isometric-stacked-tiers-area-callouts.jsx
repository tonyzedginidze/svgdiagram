import React from "react";
import {
  englishLabels,
  Connector,
  Marker,
  Pill,
  SolidShadow,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextLines,
  amountFormatter,
  castShadow,
  contactShadow,
  cylinderFaces,
  evenCeil,
  isometricProjection,
  markerExtent,
  measureLines,
  measurePill,
  mixHex,
  prismFaceFills,
  rampColors,
  roundCoordinate,
  seriesColors,
  shadowFootprint,
  spreadLabels,
  styleGeometry,
  styleText,
  useTheme,
  visibleParts,
  wrapEyebrow,
  wrapLines,
} from "svgdiagram-ai/kit";

// True isometric floor: u runs right and down, v left and down, z straight up, one page pixel per unit.
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
// The bottom tier's radius in floor units at balanced typography; every other radius is it times the square root of the
// tier's amount over the bottom one's, so top-face areas are exactly proportional. Every tier has the same low height,
// which carries no data; a lower tier's contact band under the tier it holds spreads this far past that tier's foot.
const TIER = Object.freeze({ radius: 100, height: 26, contactSpread: 2 });
// Footprint circles are sampled this finely for shadows, matching the cylinders' own silhouettes.
const ROUND_SEGMENTS = 48;
// A tier narrower than this on the page is imperceptible and drawn as nothing; its label still holds its exact amount.
const VISIBLE_HALF_WIDTH = 0.5;
// Per-level colors: with one accent, a ramp from the faint bottom tier to the deepest top tier; with the palette, each
// level's palette color moved this far toward the surface so every tier shares the pastel material.
const RAMP = Object.freeze({ faintest: 0.68, deepest: 0.22 });
const PASTEL = 0.4;
// The caption under the stack: its gap below the stack's front and the gap between the measured quantity's name and the
// scale note.
const CAPTION = Object.freeze({ gap: 16, lineGap: 2 });
// A leader's marker, and the clear room it keeps inside the ring or band it marks.
const ANCHOR = Object.freeze({ size: "sm", inset: 3 });
// The label column: its gap from the stack, its least text width, how far one long word may widen a description, and
// the gap between a label's lines.
const LABEL = Object.freeze({ offset: 48, width: 200, lineGap: 4 });
// The amount's size against the label heading's, so the poster typography reaches TYPE_SCALE.display.
const AMOUNT = Object.freeze({ scale: TYPE_SCALE.display.size / 20 });
// A leader runs level from its marker to this far past the stack, straight to its label's row, then level for the tail.
const LEADER = Object.freeze({ clear: 10, tail: 12 });
const NOTE = "Top-face areas to scale; tiers share one height";

const circle = (radius) => Array.from({ length: ROUND_SEGMENTS }, (_, index) => {
  const angle = (index * 2 * Math.PI) / ROUND_SEGMENTS;
  return [radius * Math.cos(angle), radius * Math.sin(angle)];
});
const onCircle = (radius, angle, z) => [radius * Math.cos(angle), radius * Math.sin(angle), z];
// The angle on the floor whose point lies furthest right on the page.
const RIGHT = -Math.PI / 4;

// Where a tier's leader lands, and the tier face under its marker: midway across its exposed ring, at the ring's right
// flank, when the ring is wide enough for the marker; the top tier's disc center when it is not; otherwise (a level equal
// or nearly equal to the one above) the middle of the tier's own side band on its right edge, half a tier above the
// lower tier's ring marker. An imperceptible tier is marked where it would stand, on the center of the highest visible
// tier, which then marks its side band so the two leaders part. Markers therefore rise strictly with the stack.
function anchorPoint(tiers, index, extent) {
  const tier = tiers[index], above = tiers[index + 1], next = above?.radius ?? 0;
  const top = tier.z + tier.height;
  if (!tier.visible) {
    const below = tiers.findLastIndex((other) => other.visible);
    return { point: [0, 0, tiers[below].z + tiers[below].height], face: { tier: below, part: "top" } };
  }
  if ((!above || above.visible) && (tier.radius - next) * Math.SQRT2 >= (extent + ANCHOR.inset) * 2) return { point: onCircle((tier.radius + next) / 2, RIGHT, top), face: { tier: index, part: "top" } };
  if (!above) return { point: [0, 0, top], face: { tier: index, part: "top" } };
  return { point: onCircle(tier.radius, RIGHT, tier.z + tier.height / 2), face: { tier: index, part: "left" } };
}

export function layoutStackedTiers({ layers, valueLabel, prefix, suffix }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options), scale = geometry.textScale;
  const format = amountFormatter(layers.map((layer) => layer.value), { prefix, suffix }, localize.language);
  const amountStyle = { ...TYPE_SCALE.display, size: style.title.size * AMOUNT.scale, lineSpacing: style.title.lineSpacing * AMOUNT.scale };
  const outer = layers[0].value, height = evenCeil(TIER.height * scale);
  const tiers = layers.map((layer, index) => ({ radius: TIER.radius * scale * Math.sqrt(layer.value / outer), z: index * height, height }));
  tiers.forEach((tier) => { tier.visible = tier.radius * Math.SQRT2 >= VISIBLE_HALF_WIDTH; });

  const origin = isometricProjection({ x: 0, y: 0, ...UNIT });
  const halfWidth = tiers[0].radius * Math.SQRT2;
  const eyebrow = wrapEyebrow(valueLabel, { maxWidth: halfWidth * 2, measureText });
  const note = wrapLines(localize(NOTE), { maxWidth: halfWidth * 2, measureText, style: TYPE_SCALE.small });

  const textWidth = Math.max(LABEL.width * scale, ...layers.map((layer) => Math.max(measurePill(layer.label, { measureText }).width, measureLines([format(layer.value)], { style: amountStyle, measureText }).width)));
  const labels = layers.map((layer) => {
    const pill = measurePill(layer.label, { measureText });
    const amount = measureLines([format(layer.value)], { style: amountStyle, measureText });
    const description = layer.description === undefined ? null : wrapLines(layer.description, { maxWidth: textWidth, wordCap: Infinity, measureText, style: style.description });
    return { pill, amount, description, leader: pill.height / 2, height: pill.height + LABEL.lineGap + amount.height + (description ? LABEL.lineGap + description.height : 0) };
  });
  const columnWidth = Math.max(textWidth, ...labels.map((label) => label.description?.width ?? 0));
  const extent = markerExtent(ANCHOR.size);

  const place = (project) => {
    const [cx] = project([0, 0, 0]);
    const casts = tiers.map((tier) => castShadow(project, circle(tier.radius), 0, tier.z + tier.height));
    const contact = contactShadow(project, circle(tiers[0].radius), 0, TIER.contactSpread);
    const anchors = tiers.map((_, index) => {
      const { point, face } = anchorPoint(tiers, index, extent);
      const [x, y] = project(point);
      return { x, y, face };
    });
    const front = Math.max(...contact.map(([, y]) => y));
    const right = Math.max(...[...casts, contact].flat().map(([x]) => x));
    const labelX = roundCoordinate(right + LABEL.offset);
    // Listed from the top tier down, so labels whose markers coincide still stack in the tiers' order.
    const tops = spreadLabels(labels.map((label, index) => ({ center: anchors[index].y - label.leader + label.height / 2, height: label.height })).reverse(), { top: -Infinity, gap: geometry.gap }).reverse();
    const captionY = roundCoordinate(front + CAPTION.gap);
    return {
      cx,
      shadows: [
        ...casts.flatMap((cast, index) => (index === 0 ? [cast] : visibleParts(cast, casts.slice(0, index)).map(exposedOutline))).map((points) => ({ kind: "cast", points })),
        { kind: "contact", points: contact },
      ],
      tiers: tiers.map((tier, index) => {
        const next = tiers[index + 1];
        return {
          visible: tier.visible,
          faces: tier.visible ? cylinderFaces(project, [0, 0, tier.z], tier.radius, tier.height) : null,
          contact: next?.visible && tier.radius - next.radius >= TIER.contactSpread * 2 ? contactShadow(project, circle(next.radius), next.z, TIER.contactSpread) : null,
        };
      }),
      anchors,
      bendX: roundCoordinate(right + LEADER.clear),
      labelX,
      labels: labels.map((label, index) => ({ ...label, y: tops[index] })),
      eyebrow: { textLines: eyebrow, x: roundCoordinate(cx), y: captionY },
      note: { textLines: note, x: roundCoordinate(cx), y: roundCoordinate(captionY + eyebrow.height + CAPTION.lineGap) },
    };
  };

  const draft = place(origin);
  const points = [
    ...draft.shadows.flatMap((shadow) => shadow.points),
    ...draft.tiers.filter((tier) => tier.visible).flatMap((tier) => [tier.faces.top, ...tier.faces.sides.map((side) => side.points)].flat()),
    ...draft.labels.flatMap((label) => [[draft.labelX, label.y], [draft.labelX + columnWidth, label.y + label.height]]),
    ...[draft.eyebrow, draft.note].flatMap(({ textLines, x, y }) => [[x - textLines.width / 2, y], [x + textLines.width / 2, y + textLines.height]]),
  ];
  const [minX, minY] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis])));
  const [maxX, maxY] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
  const pad = geometry.padding;
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    extent,
    ...place(isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), ...UNIT })),
  };
}

// A cast shadow left in view beyond the lower tiers' shadows is a convex shape minus convex shapes that share its
// center, so it never encloses a hole.
function exposedOutline([outline, ...holes]) {
  if (holes.length) throw new Error("A tier's exposed cast shadow unexpectedly encloses a hole");
  return outline;
}

function tierColors(count, options, theme) {
  if (options.colors === "palette") return seriesColors(count, { palette: options.palette || theme.colors.palette, theme }).map((color) => mixHex(color, theme.colors.surface, PASTEL));
  return rampColors(options.accent ?? theme.colors.accent, count, { faintest: RAMP.faintest, deepest: RAMP.deepest, theme });
}

export function StackedTiersBody({ layout, options }) {
  const theme = useTheme();
  const colors = tierColors(layout.tiers.length, options, theme);
  const faceFills = colors.map((color) => prismFaceFills(color, theme));
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return (
    <g>
      <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
      {layout.shadows.map((shadow, index) => <SolidShadow key={index} kind={shadow.kind} points={shadow.points} />)}
      {layout.tiers.map((tier, index) => tier.visible && (
        <g key={index}>
          <StyleSolid faces={tier.faces} color={colors[index]} treatment={paint} />
          {tier.contact && <SolidShadow kind="contact" points={tier.contact} />}
        </g>
      ))}
      {layout.labels.map((label, index) => (
        <Leader key={index} anchor={layout.anchors[index]} start={layout.extent} bendX={layout.bendX} endX={layout.labelX} endY={label.y + label.leader} />
      ))}
      {layout.anchors.map((anchor, index) => (
        <Marker key={index} x={roundCoordinate(anchor.x)} y={roundCoordinate(anchor.y)} size={ANCHOR.size} kind="solid" color={options.accent ?? theme.colors.accent} backdrop={faceFills[anchor.face.tier][anchor.face.part]} />
      ))}
      {layout.labels.map((label, index) => <LevelLabel key={index} label={label} x={layout.labelX} color={colors[index]} />)}
      <TextLines {...layout.eyebrow} anchor="middle" textColor={theme.colors.muted} />
      <TextLines {...layout.note} anchor="middle" textColor={theme.colors.muted} />
    </g>
  );
}

// A level run from the marker's edge to just past the stack and its shadow, a straight run to the label's leader row, and a level run
// into the label; collinear runs draw as one line.
function Leader({ anchor, start, bendX, endX, endY }) {
  const { colors } = useTheme();
  const y = roundCoordinate(anchor.y), x1 = roundCoordinate(anchor.x + start), rowY = roundCoordinate(endY), tailX = roundCoordinate(endX - LEADER.tail);
  const line = { lineWidth: 1, cap: "round", color: colors.muted };
  if (y === rowY) return <Connector x1={x1} y1={y} x2={endX} y2={y} {...line} />;
  return (
    <g>
      <Connector x1={x1} y1={y} x2={bendX} y2={y} {...line} />
      <Connector x1={bendX} y1={y} x2={tailX} y2={rowY} {...line} />
      <Connector x1={tailX} y1={rowY} x2={endX} y2={rowY} {...line} />
    </g>
  );
}

function LevelLabel({ label, x, color }) {
  const { colors } = useTheme();
  const amountTop = label.y + label.pill.height + LABEL.lineGap;
  return (
    <g>
      <Pill pill={label.pill} x={x} y={roundCoordinate(label.y)} variant="solid" color={color} backdrop={colors.soft} />
      <TextLines textLines={label.amount} x={x} y={roundCoordinate(amountTop)} textColor={colors.strong} />
      {label.description && <TextLines textLines={label.description} x={x} y={roundCoordinate(amountTop + label.amount.height + LABEL.lineGap)} textColor={colors.muted} />}
    </g>
  );
}
