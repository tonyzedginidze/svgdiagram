import React from "react";
import {
  englishLabels,
  Callout,
  SolidShadow,
  StyleSolid,
  Surface,
  TITLE_BLOCK_STYLE,
  TextFitError,
  TextLines,
  TitleBlock,
  amountFormatter,
  castShadow,
  contactShadow,
  cylinderFaces,
  evenCeil,
  floorCirclePoint,
  isometricProjection,
  measureCallout,
  mixHex,
  ringSectorFaces,
  ringSectorPaintOrder,
  roundCoordinate,
  scopedId,
  seriesColors,
  shadowFootprint,
  shareTexts,
  sharesOf,
  spreadLabels,
  styleGeometry,
  styleText,
  sumAmounts,
  useTheme,
  wrapEyebrow,
  wrapTitleBlock,
  wordFitWidth,
} from "svgdiagram-ai/kit";

// True isometric floor, one page pixel across per grid unit, so ring sizes read as page sizes.
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
// The ring: its band width and shallow height (both carry no data; only each slice's angle does), the hole around an
// empty center, the widest hole a total may open before it is too wide to draw, the even angular seam between slices,
// and how far each slice's color moves toward the theme's surface for the shared pastel material.
const RING = Object.freeze({ thickness: 40, height: 22, emptyInner: 54, maxInner: 120, innerStep: 2, seam: 2.4, pastel: 0.4 });
// How many points trace a circle on the floor (every 7.5°, as the kit samples round solids).
const CIRCLE_POINTS = 48;
// The round plinth under the ring: its height, and the floor kept clear beyond the ring's cast shadow.
const PLINTH = Object.freeze({ height: 14, margin: 6 });
// How far the contact shadow spreads past the ring's foot, in grid units.
const CONTACT_SPREAD = 2;
// The derived total in the hole: its wrap width, how far one long word may widen it, and the clear room around it inside
// the visible floor of the hole.
const CENTER = Object.freeze({ maxWidth: 110, clearance: 6 });
// Slice labels: their wrap width, how far one long word may widen it, the gap between stacked labels on one side, how
// far a label's leader starts outside the ring and plinth, and the shortest run its leader keeps to the marker.
const LABEL = Object.freeze({ maxWidth: 150, captionWidth: 320, rowGap: 10, clearance: 10, leaderRun: 14 });

const floorCircle = (center, radius) => Array.from({ length: CIRCLE_POINTS }, (_, index) => floorCirclePoint(center, radius, (index * 360) / CIRCLE_POINTS));

// How far any of the page polygons reaches left or right of x within the band from top to bottom: where a label in
// that band keeps clear of the solids.
function reachInBand(polygons, x, top, bottom) {
  let reach = 0;
  for (const points of polygons) {
    points.forEach((first, index) => {
      const last = points[(index + 1) % points.length];
      const low = Math.max(top, Math.min(first[1], last[1])), high = Math.min(bottom, Math.max(first[1], last[1]));
      if (low > high) return;
      const along = (y) => (first[1] === last[1] ? [first[0], last[0]] : [first[0] + ((last[0] - first[0]) * (y - first[1])) / (last[1] - first[1])]);
      for (const pointX of [...along(low), ...along(high)]) reach = Math.max(reach, Math.abs(pointX - x));
    });
  }
  return reach;
}

// The widest hole whose visible floor holds the center block, between the hole's rim at the ring's top and its foot:
// both are ellipses of the same size, the rim the ring's height above the foot.
function innerRadiusFor(center) {
  if (!center) return RING.emptyInner;
  const halfWidth = center.width / 2 + CENTER.clearance, halfHeight = center.height / 2 + CENTER.clearance + RING.height / 2;
  for (let inner = RING.emptyInner; inner <= RING.maxInner; inner += RING.innerStep) {
    const across = inner * Math.SQRT2 * UNIT.unitX, down = inner * Math.SQRT2 * UNIT.unitY;
    if ((halfWidth / across) ** 2 + (halfHeight / down) ** 2 <= 1) return inner;
  }
  throw new TextFitError(`The total and its label must fit inside the ring's hole; shorten totalLabel or give the amounts in a larger unit`);
}

// Each slice's angles, clockwise from the back of the floor: every slice sweeps its exact share of the turn left after
// the equal seams, so slice angles stay exactly proportional to the parts.
function sliceAngles(shares) {
  const sweep = 360 - shares.length * RING.seam;
  let passed = 0;
  return shares.map((share, index) => {
    const startAngle = RING.seam / 2 + index * RING.seam + passed * sweep;
    passed += share;
    return { startAngle, endAngle: RING.seam / 2 + index * RING.seam + passed * sweep };
  });
}

export function layoutExtrudedDonut({ segments, prefix, suffix, totalLabel }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options), scale = geometry.textScale;
  const titleStyle = { ...TITLE_BLOCK_STYLE, title: style.title, description: style.description };
  const values = segments.map((segment) => segment.value);
  const total = sumAmounts(values), shares = sharesOf(values);
  const format = amountFormatter([...values, total], { prefix, suffix }, localize.language);
  const roundedShares = suffix === "%" ? null : shareTexts(values, localize.language);
  const callouts = segments.map((segment, index) => {
    const content = { title: segment.label, description: roundedShares ? `${format(segment.value)} · ${roundedShares[index]}` : format(segment.value) };
    const maxWidth = LABEL.maxWidth * scale;
    const wordCap = Math.max(...Object.entries(content).map(([part, value]) => wordFitWidth(value, titleStyle[part], { maxWidth, wordCap: Infinity, measureText })));
    return measureCallout(content, { maxWidth, wordCap, measureText, style: titleStyle });
  });
  const center = totalLabel === undefined ? null : wrapTitleBlock(
    { title: format(total), description: totalLabel },
    { maxWidth: CENTER.maxWidth * scale, wordCap: Infinity, measureText, style: titleStyle },
  );
  const caption = roundedShares ? wrapEyebrow(localize("Rounded share of the total"), { maxWidth: LABEL.captionWidth * scale, measureText }) : null;
  const inner = innerRadiusFor(center), outer = inner + RING.thickness;
  const angles = sliceAngles(shares);
  const draft = isometricProjection({ x: 0, y: 0, ...UNIT });
  const rim = floorCircle([0, 0], outer);
  const shadow = shadowFootprint(draft, rim, RING.height);
  const reach = -Math.min(...shadow.map(([, v]) => v)) - outer;
  const plinth = evenCeil(Math.max(...shadow.map(([u, v]) => Math.hypot(u, v))) + PLINTH.margin);
  // The floor inside the hole that the ring leaves lit: its foot circle moved half the shadow's reach away from the light,
  // shrunk by that half and the contact band, so a shadow outline drawn over the hole leaves it clear.
  const litHole = floorCircle([0, -reach / 2], inner - reach / 2 - CONTACT_SPREAD);

  const place = (project) => {
    const [centerX] = project([0, 0, 0]);
    const slices = angles.map((sweep, index) => {
      const middle = (sweep.startAngle + sweep.endAngle) / 2;
      const [anchorX, anchorY] = project([...floorCirclePoint([0, 0], (inner + outer) / 2, middle), RING.height]);
      return { ...sweep, index, faces: ringSectorFaces(project, [0, 0, 0], inner, outer, sweep.startAngle, sweep.endAngle, RING.height), anchorX, anchorY, side: anchorX >= centerX ? "right" : "left" };
    });
    const base = cylinderFaces(project, [0, 0, -PLINTH.height], plinth, PLINTH.height);
    const solids = [base.top, ...base.sides.map((side) => side.points), ...slices.filter((slice) => slice.faces).flatMap((slice) => [slice.faces.top, ...slice.faces.sides.map((side) => side.points)])];
    const labels = [];
    for (const side of ["left", "right"]) {
      const members = slices.filter((slice) => slice.side === side);
      const tops = spreadLabels(members.map((slice) => ({
        center: slice.anchorY - callouts[slice.index].lineY + callouts[slice.index].height / 2,
        height: callouts[slice.index].height,
      })), { top: -Infinity, gap: LABEL.rowGap });
      members.forEach((slice, order) => {
        const callout = callouts[slice.index], top = tops[order];
        const clear = reachInBand(solids, centerX, top - LABEL.rowGap / 2, top + callout.height + LABEL.rowGap / 2) + LABEL.clearance;
        const x = side === "right"
          ? roundCoordinate(Math.max(centerX + clear, slice.anchorX + LABEL.leaderRun))
          : roundCoordinate(Math.min(centerX - clear, slice.anchorX - LABEL.leaderRun));
        labels.push({ index: slice.index, callout, side, x, y: top, anchorX: slice.anchorX, anchorY: slice.anchorY });
      });
    }
    const [, centerY] = project([0, 0, RING.height / 2]);
    const bottom = Math.max(...base.sides.flatMap((side) => side.points.map(([, y]) => y)), ...labels.map((label) => label.y + label.callout.height));
    return {
      plinth: base,
      shadows: [
        { kind: "cast", points: castShadow(project, rim, 0, RING.height) },
        { kind: "contact", points: contactShadow(project, rim, 0, CONTACT_SPREAD) },
      ],
      litHole: litHole.map(([u, v]) => project([u, v, 0])),
      slices: ringSectorPaintOrder(slices).filter((slice) => slice.faces),
      labels,
      center: center && { block: center, x: centerX, y: roundCoordinate(centerY - center.height / 2) },
      caption: caption && { lines: caption, x: centerX, y: roundCoordinate(bottom + geometry.gap) },
      solids,
    };
  };

  const sketch = place(draft);
  const boxes = sketch.labels.map((label) => (label.side === "right"
    ? [[label.x, label.y], [label.x + label.callout.width, label.y + label.callout.height]]
    : [[label.x - label.callout.width, label.y], [label.x, label.y + label.callout.height]]));
  const points = [
    ...sketch.solids.flat(),
    ...boxes.flat(),
    ...(sketch.caption ? [[sketch.caption.x - caption.width / 2, sketch.caption.y], [sketch.caption.x + caption.width / 2, sketch.caption.y + caption.height]] : []),
  ];
  const [minX, minY] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis])));
  const [maxX, maxY] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis])));
  const pad = geometry.padding;
  const width = evenCeil(maxX - minX + pad * 2), height = evenCeil(maxY - minY + pad * 2);
  const { solids, ...placed } = place(isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), ...UNIT }));
  return { width, height, count: segments.length, geometry, ...placed };
}

export function ExtrudedDonutBody({ layout, options }) {
  const theme = useTheme();
  const colors = seriesColors(layout.count, { palette: options.palette || theme.colors.palette, theme });
  const paint = { ...layout.geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const outline = (points) => `M${points.map((point) => point.join(" ")).join("L")}Z`;
  const clip = `M0 0H${layout.width}V${layout.height}H0Z${outline(layout.litHole)}`;
  const clipId = scopedId("ring-shadow", [clip]);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={layout.plinth} color={theme.colors.edge} treatment={paint} labels={{ top: layout.center && <TitleBlock titleBlock={layout.center.block} x={layout.center.x} y={layout.center.y} anchor="middle" /> }} />
    <defs><clipPath id={clipId}><path d={clip} clipRule="evenodd" /></clipPath></defs>
    <g clipPath={`url(#${clipId})`}>
      {layout.shadows.map((shadow) => <SolidShadow key={shadow.kind} kind={shadow.kind} points={shadow.points} />)}
    </g>
    {layout.slices.map((slice) => <StyleSolid key={slice.index} faces={slice.faces} color={mixHex(colors[slice.index], theme.colors.surface, RING.pastel)} treatment={paint} />)}
    {layout.labels.map((label) => <Callout key={label.index} callout={label.callout} x={label.x} y={label.y} side={label.side} anchorX={label.anchorX} anchorY={label.anchorY} marker color={colors[label.index]} />)}
    {layout.caption && <TextLines textLines={layout.caption.lines} x={layout.caption.x} y={layout.caption.y} anchor="middle" textColor={theme.colors.muted} />}
  </g>;
}
