import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, SOLID_FACE_RADIUS, SolidShadow, StyleShape, StyleSolid, Surface, TYPE_SCALE, TextLines, contactShadow, cylinderFaces, evenAngles, evenCeil, floorCirclePoint, isometricProjection, mixHex,
  prismFaceFills, roundCoordinate, scopedId, seriesColors, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The view: a floor circle of radius r spans r px on each side of its center and 0.28 r px deep, so round tops read as
// flat ellipses seen from a little above.
const VIEW = Object.freeze({ unitX: Math.SQRT1_2, unitY: Math.SQRT1_2 * 0.28, unitZ: 1 });
// Tiers are height tall; their radii taper evenly from widest at the foundation to narrowest under the cherry, painted in
// their palette color mixed pastel toward the surface. A tier above darkens the icing it stands on by contactSpread.
const TIER = Object.freeze({ height: 46, widest: 196, narrowest: 78, pastel: 0.08, contactSpread: 3 });
// Icing in each tier's lit top color hangs over its front in drips: a hem drip deep, with lobes up to lobeDepth more,
// about lobeWidth px apart across the tier, sampled at segments around the full circle.
const ICING = Object.freeze({ drip: 5, lobeDepth: 13, lobeWidth: 30, segments: 96 });
// The pedestal stand: a flared foot, a slender stem and a plate plateMargin wider than the foundation tier, in a quiet
// neutral that never competes with the tiers; floorSpread grows the shadow it casts on the floor.
const STAND = Object.freeze({ plateMargin: 28, plateThickness: 8, stemRadius: 14, stemTopRadius: 24, stemHeight: 86, footRadius: 72, footTopRadius: 20, footHeight: 12, tone: 0.45, floorSpread: 6, plateSpread: 4 });
// The cherry rests on a cream rosette (radius, top radius, height), sinking into it a little; its stem rises and leans
// right. The rosette is the surface tinted by cream of the cherry's color.
const TOPPING = Object.freeze({ rosette: [19, 7, 12], cream: 0.14, rosetteSpread: 2, cherryRadius: 19, sink: 6, stemRise: 26, stemLean: 15, stemWidth: 2.5, dimple: 3 });
// Labels sit in a column gap px outside the plate on each side, an icon badge first; a leader runs from anchorGap px
// beside the tier, bending elbow px before the badge when labels on one side need spreading apart by rowGap.
const LABEL = Object.freeze({ gap: 38, elbow: 18, badge: "sm", textGap: 10, text: 230, wordCap: 300, titleGap: 2, rowGap: 14, anchorGap: 8 });
// The note naming the taper as schematic sits gap px under the stand's floor shadow.
const NOTE = Object.freeze({ gap: 16, text: "Tier widths are schematic" });

const circle = (radius, count = 24) => evenAngles(count).map((angle) => floorCirclePoint([0, 0], radius, angle));

// How far the icing hangs below a tier's top at fraction t across its front: a hem, then rounded drips of varied depth that
// shorten toward the silhouette, where the side turns away.
function dripDepth(t, lobes) {
  const phase = t * lobes, lobe = Math.floor(phase), within = phase - lobe;
  const variety = 0.55 + 0.45 * (((lobe * 5 + 3) % 4) / 3);
  return ICING.drip + ICING.lobeDepth * variety * Math.sin(Math.PI * within) ** 3 * Math.sqrt(Math.sin(Math.PI * t));
}

// The outline of the icing hanging over a tier's front from its top at level: the front rim along its upper edge and the
// drip hem along its lower edge, from the left silhouette to the right.
function dripOutline(project, radius, level) {
  const { segments } = ICING, span = segments / 2, lobes = Math.max(4, Math.round((2 * radius) / ICING.lobeWidth));
  const at = (step, z) => {
    const angle = (((3 * segments) / 8 - step) * 2 * Math.PI) / segments;
    return project([radius * Math.cos(angle), radius * Math.sin(angle), z]);
  };
  const steps = Array.from({ length: span + 1 }, (_, step) => step);
  return [...steps.map((step) => at(step, level)), ...steps.reverse().map((step) => at(step, level - dripDepth(step / span, lobes)))];
}

export function layoutTieredCake({ layers }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[LABEL.badge].badgeSize;
  const project = isometricProjection({ x: 0, y: 0, unitX: VIEW.unitX, unitY: VIEW.unitY, unitZ: VIEW.unitZ });
  const floorY = (radius) => project([radius * Math.SQRT1_2, radius * Math.SQRT1_2, 0])[1];

  const stemBase = STAND.footHeight, plateBase = stemBase + STAND.stemHeight, cakeBase = plateBase + STAND.plateThickness;
  const plateRadius = TIER.widest + STAND.plateMargin;
  const stand = {
    floorShadow: contactShadow(project, circle(STAND.footRadius), 0, STAND.floorSpread),
    solids: [
      cylinderFaces(project, [0, 0, 0], STAND.footRadius, STAND.footHeight, STAND.footTopRadius),
      cylinderFaces(project, [0, 0, stemBase], STAND.stemRadius, STAND.stemHeight, STAND.stemTopRadius),
      cylinderFaces(project, [0, 0, plateBase], plateRadius, STAND.plateThickness),
    ],
  };

  const tierCount = layers.length - 1;
  const tiers = layers.slice(1).map((layer, order) => {
    const index = order + 1, fromBottom = tierCount - 1 - order;
    const radius = TIER.narrowest + ((TIER.widest - TIER.narrowest) * order) / (tierCount - 1);
    const z = cakeBase + fromBottom * TIER.height, top = z + TIER.height;
    return { index, radius, z, top, body: cylinderFaces(project, [0, 0, z], radius, TIER.height), icing: dripOutline(project, radius, top) };
  });
  const painted = [...tiers].reverse().map((tier, step, list) => {
    const above = list[step + 1];
    return { ...tier, shadow: above ? contactShadow(project, circle(above.radius), tier.top, TIER.contactSpread) : null };
  });
  const plateShadow = contactShadow(project, circle(painted[0].radius), cakeBase, STAND.plateSpread);

  const summit = tiers[0].top;
  const [rosetteRadius, rosetteTop, rosetteHeight] = TOPPING.rosette;
  const rosette = cylinderFaces(project, [0, 0, summit], rosetteRadius, rosetteHeight, rosetteTop);
  const rosetteShadow = contactShadow(project, circle(rosetteRadius), summit, TOPPING.rosetteSpread);
  const [cherryX, cherryY] = project([0, 0, summit + rosetteHeight + TOPPING.cherryRadius - TOPPING.sink]);
  const cherry = { x: cherryX, y: cherryY, radius: TOPPING.cherryRadius };
  const stemStart = [cherryX + 1, cherryY - TOPPING.cherryRadius + TOPPING.dimple];
  const stemEnd = [cherryX + TOPPING.stemLean, cherryY - TOPPING.cherryRadius - TOPPING.stemRise];
  cherry.stem = `M${roundCoordinate(stemStart[0])} ${roundCoordinate(stemStart[1])}Q${roundCoordinate(cherryX + 2)} ${roundCoordinate(stemEnd[1] + 6)} ${roundCoordinate(stemEnd[0])} ${roundCoordinate(stemEnd[1])}`;

  const anchors = [
    { side: 1, x: cherryX + TOPPING.cherryRadius + LABEL.anchorGap, y: cherryY },
    ...tiers.map((tier) => {
      const side = tier.index % 2 ? -1 : 1;
      return { side, x: side * (tier.radius + LABEL.anchorGap), y: project([0, 0, tier.z + TIER.height / 2])[1] };
    }),
  ];
  const entries = layers.map((layer) => {
    const title = wrapLines(layer.title, { style: style.title, maxWidth: LABEL.text, wordCap: LABEL.wordCap, measureText });
    const description = wrapLines(layer.description, { style: TYPE_SCALE.small, maxWidth: LABEL.text, wordCap: LABEL.wordCap, measureText });
    const textHeight = title.height + LABEL.titleGap + description.height;
    return { title, description, textHeight, width: Math.max(title.width, description.width), height: Math.max(badgeSize, textHeight) };
  });
  const tops = new Array(layers.length);
  [-1, 1].forEach((side) => {
    const members = anchors.map((anchor, index) => index).filter((index) => anchors[index].side === side);
    const placed = spreadLabels(members.map((index) => ({ center: anchors[index].y, height: entries[index].height })), { top: -Infinity, gap: LABEL.rowGap });
    members.forEach((index, at) => { tops[index] = placed[at]; });
  });
  const column = plateRadius + LABEL.gap;
  const labels = layers.map((layer, index) => {
    const anchor = anchors[index], entry = entries[index], center = tops[index] + entry.height / 2;
    const badgeEdge = anchor.side * column, badgeX = anchor.side > 0 ? badgeEdge : badgeEdge - badgeSize;
    const textX = anchor.side > 0 ? badgeX + badgeSize + LABEL.textGap : badgeX - LABEL.textGap;
    const bend = Math.abs(center - anchor.y) >= 1, elbowX = badgeEdge - anchor.side * LABEL.elbow;
    return {
      layer, side: anchor.side, entry, badgeX: roundCoordinate(badgeX), badgeY: roundCoordinate(center - badgeSize / 2),
      textX: roundCoordinate(textX), textY: roundCoordinate(center - entry.textHeight / 2),
      leader: bend
        ? { points: [[anchor.x, anchor.y], [elbowX, anchor.y], [elbowX, center], [badgeEdge, center]].map(([x, y]) => [roundCoordinate(x), roundCoordinate(y)]) }
        : { x1: roundCoordinate(anchor.x), y1: roundCoordinate(anchor.y), x2: roundCoordinate(badgeEdge), y2: roundCoordinate(anchor.y) },
    };
  });

  const note = wrapLines(localize(NOTE.text), { style: TYPE_SCALE.small, maxWidth: LABEL.text, measureText });
  const noteY = floorY(STAND.footRadius + STAND.floorSpread) + NOTE.gap;
  const sideWidth = (side) => Math.max(0, ...labels.filter((label) => label.side === side).map((label) => label.entry.width));
  const left = -column - badgeSize - LABEL.textGap - sideWidth(-1), right = column + badgeSize + LABEL.textGap + sideWidth(1);
  const top = Math.min(cherry.y - TOPPING.cherryRadius - TOPPING.stemRise, ...labels.map((label) => Math.min(label.badgeY, label.textY)));
  const bottom = Math.max(noteY + note.height, ...labels.map((label) => Math.max(label.badgeY + badgeSize, label.textY + label.entry.textHeight)));
  return {
    width: evenCeil(right - left + padding * 2), height: evenCeil(bottom - top + padding * 2),
    shiftX: roundCoordinate(padding - left), shiftY: roundCoordinate(padding - top),
    stand, plateShadow, tiers: painted, rosette, rosetteShadow, cherry, labels, note, noteY: roundCoordinate(noteY),
  };
}

function Cherry({ cherry, color }) {
  const { colors } = useTheme();
  const id = scopedId("cake-cherry", [cherry.x, cherry.y, cherry.radius, color]);
  return <g>
    <defs>
      <radialGradient id={id} cx="0.36" cy="0.32" r="0.72">
        <stop offset="0" stopColor={mixHex(color, colors.surface, 0.5)} />
        <stop offset="0.45" stopColor={color} />
        <stop offset="1" stopColor={mixHex(color, colors.strong, 0.32)} />
      </radialGradient>
    </defs>
    <circle cx={cherry.x} cy={cherry.y} r={cherry.radius} fill={`url(#${id})`} />
    <ellipse cx={cherry.x + 1} cy={cherry.y - cherry.radius + TOPPING.dimple} rx={TOPPING.dimple + 1} ry={TOPPING.dimple / 2} fill={mixHex(color, colors.strong, 0.4)} />
    <path d={cherry.stem} fill="none" stroke={mixHex(colors.strong, color, 0.2)} strokeWidth={TOPPING.stemWidth} strokeLinecap="round" />
  </g>;
}

export function TieredCakeBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const fills = seriesColors(layout.labels.length, { palette: options.palette || colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const standColor = mixHex(colors.muted, colors.surface, STAND.tone);
  const tierColor = (index) => mixHex(fills[index], colors.surface, TIER.pastel);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      <SolidShadow kind="contact" points={layout.stand.floorShadow} />
      {layout.stand.solids.map((faces, index) => <StyleSolid key={index} faces={faces} color={standColor} treatment={paint} />)}
      <SolidShadow kind="contact" points={layout.plateShadow} />
      {layout.tiers.map((tier) => <g key={tier.index}>
        <StyleSolid faces={tier.body} color={tierColor(tier.index)} treatment={paint} />
        <StyleShape points={tier.icing} color={prismFaceFills(tierColor(tier.index), theme).top} treatment={paint} radius={SOLID_FACE_RADIUS} light="round" />
        {tier.shadow && <SolidShadow kind="contact" points={tier.shadow} />}
      </g>)}
      <SolidShadow kind="contact" points={layout.rosetteShadow} />
      <StyleSolid faces={layout.rosette} color={mixHex(colors.surface, fills[0], TOPPING.cream)} treatment={paint} />
      <Cherry cherry={layout.cherry} color={fills[0]} />
      {layout.labels.map((label, index) => <g key={index}>
        {label.leader.points ? <Connector route="orthogonal" points={label.leader.points} cap="round" /> : <Connector {...label.leader} cap="round" />}
        <Badge icon={label.layer.icon} size={LABEL.badge} x={label.badgeX} y={label.badgeY} radius="full" color={fills[index]} variant="solid" />
        <TextLines textLines={label.entry.title} x={label.textX} y={label.textY} anchor={label.side > 0 ? "start" : "end"} textColor={colors.strong} />
        <TextLines textLines={label.entry.description} x={label.textX} y={label.textY + label.entry.title.height + LABEL.titleGap} anchor={label.side > 0 ? "start" : "end"} textColor={colors.muted} />
      </g>)}
      <TextLines textLines={layout.note} x={0} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}
