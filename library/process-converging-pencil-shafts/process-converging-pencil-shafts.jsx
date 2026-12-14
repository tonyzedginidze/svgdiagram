import React from "react";
import {
  BADGE_SIZES, Badge, Connector, Marker, Pill, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, markerExtent, measurePill, mixHex, paletteColor, roundCoordinate,
  scopedId, seriesColors, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Converging faceted pencil geometry centered at x = 0 with y = 0 at the top of the fanning upper shafts.
// Upper shafts span shaftWidth each separated by upperGap, then fold inward over foldHeight into count contiguous
// barrel facets of facetWidth each. Each barrel facet ends in a convex fluted scallop arch (scallopDrop) over the
// tapered cedar-wood cone (coneHeight) and curved-collar graphite tip (graphiteHeight).
const PENCIL = Object.freeze({
  shaftWidth: Object.freeze({ 3: 48, 4: 46, 5: 44 }),
  upperGap: Object.freeze({ 3: 14, 4: 12, 5: 10 }),
  facetWidth: Object.freeze({ 3: 34, 4: 28, 5: 24 }),
  capRadius: 10,
  badgeTop: 22,
  upperHeight: 152,
  foldHeight: 62,
  foldTuck: 0.8,
  barrelHeight: 86,
  scallopDrop: 8,
  coneHeight: 112,
  coneTuck: 2,
  graphiteHeight: 33,
  collarCurve: 3.5,
  tipRadius: 0.9,
});

// Directional lighting and material parameters: light falls from upper-left across each upper shaft slat, recesses
// deeply on the inward-tilted 3D fold segments, wraps cylindrically across the fused faceted barrel and cedar-wood
// cone, and adds a crisp metallic sheen along the lit flank of the graphite point.
const SHADE = Object.freeze({
  shaftLeftRim: 0.14,
  shaftLitAt: 0.24,
  shaftLitMix: 0.28,
  shaftMidAt: 0.56,
  shaftRightShade: 0.14,
  foldLeftTop: 0.48,
  foldLeftBottom: 0.30,
  foldRightTop: 0.38,
  foldRightBottom: 0.20,
  foldCenterTop: 0.43,
  foldCenterBottom: 0.24,
  barrelLitMax: 0.24,
  barrelShadeMax: 0.28,
  ridgeDarkOpacity: 0.22,
  ridgeLightOpacity: 0.34,
  creaseOpacity: 0.26,
  rimGlintOpacity: 0.44,
  scallopShadowDrop: 2.8,
  scallopShadowOpacity: 0.18,
  cedarAmberMix: 0.28,
  cedarSlateMix: 0.14,
  cedarLeftRim: 0.14,
  cedarLitAt: 0.28,
  cedarLitMix: 0.56,
  cedarMidAt: 0.56,
  cedarCoreAt: 0.86,
  cedarCoreMix: 0.28,
  cedarBounceMix: 0.18,
  cedarDarkAmber: 0.34,
  cedarDarkSurface: 0.42,
  cedarSheenOpacity: 0.20,
  grainOpacity: 0.20,
  graphiteSlateMix: 0.22,
  graphiteLitAt: 0.30,
  graphiteLitMix: 0.36,
  graphiteCoreAt: 0.80,
  graphiteCoreMix: 0.28,
  graphiteSheenOpacity: 0.30,
  edgeDark: 0.28,
});

// Quiet flat contact shadow beneath the graphite point (light appearance only).
const SHADOW = Object.freeze({
  offsetY: 6,
  outerRx: 28,
  outerRy: 5,
  outerOpacity: 0.13,
  innerRx: 12,
  innerRy: 2.3,
  innerOpacity: 0.22,
});

// Non-crossing callout routing: outer shafts link horizontally from their outer flanks; inner shafts rise cleanly
// from their rounded top caps into stepped orthogonal overhead lanes that clear neighboring shafts without crossings.
const CALLOUT = Object.freeze({
  gap: 54,
  laneStep: 14,
  elbow: 14,
  riserBase: 22,
  riserStep: 16,
  text: 210,
  wordCap: 250,
  lineGap: 3,
  spread: 16,
  marker: "sm",
  badge: "md",
  textGap: 10,
  markerClearBelowBadge: 22,
  markerInsetFromFold: 18,
});

// Optional unified outcome pill centered beneath the pencil tip and contact shadow.
const GOAL = Object.freeze({
  size: "md",
  icon: "tabler:target-arrow",
  gap: 12,
});

const pointText = (point) => point.map(roundCoordinate).join(" ");
const pointsPath = (points, close = true) => `M${points.map(pointText).join("L")}${close ? "Z" : ""}`;

function roundedTopShaftPath(left, right, top, bottom, radius) {
  const r = Math.min(radius, (right - left) / 2, (bottom - top) / 2);
  return `M${roundCoordinate(left)} ${roundCoordinate(bottom)}`
    + `L${roundCoordinate(left)} ${roundCoordinate(top + r)}`
    + `Q${roundCoordinate(left)} ${roundCoordinate(top)} ${roundCoordinate(left + r)} ${roundCoordinate(top)}`
    + `L${roundCoordinate(right - r)} ${roundCoordinate(top)}`
    + `Q${roundCoordinate(right)} ${roundCoordinate(top)} ${roundCoordinate(right)} ${roundCoordinate(top + r)}`
    + `L${roundCoordinate(right)} ${roundCoordinate(bottom)}Z`;
}

function topCapGlintPath(left, right, top, radius) {
  const inset = 1.6;
  const r = Math.max(2, radius - inset);
  return `M${roundCoordinate(left + inset)} ${roundCoordinate(top + r + inset)}`
    + `Q${roundCoordinate(left + inset)} ${roundCoordinate(top + inset)} ${roundCoordinate(left + inset + r)} ${roundCoordinate(top + inset)}`
    + `L${roundCoordinate(right - inset - r)} ${roundCoordinate(top + inset)}`
    + `Q${roundCoordinate(right - inset)} ${roundCoordinate(top + inset)} ${roundCoordinate(right - inset)} ${roundCoordinate(top + r + inset)}`;
}

function barrelFacetPath(left, right, top, bottom, scallopDrop, seamOverlap = 0) {
  const l = roundCoordinate(left - seamOverlap);
  const r = roundCoordinate(right + seamOverlap);
  const mid = roundCoordinate((left + right) / 2);
  const dropY = roundCoordinate(bottom + scallopDrop);
  return `M${l} ${roundCoordinate(top)}L${r} ${roundCoordinate(top)}L${r} ${roundCoordinate(bottom)}`
    + `Q${mid} ${dropY} ${l} ${roundCoordinate(bottom)}Z`;
}

function scallopedCollarPath(facets, bottom, scallopDrop, shiftY = 0) {
  const y0 = roundCoordinate(bottom + shiftY);
  const dropY = roundCoordinate(bottom + scallopDrop + shiftY);
  const start = `M${roundCoordinate(facets[0].botLeft)} ${y0}`;
  const arcs = facets.map((facet) => {
    const mid = roundCoordinate((facet.botLeft + facet.botRight) / 2);
    return `Q${mid} ${dropY} ${roundCoordinate(facet.botRight)} ${y0}`;
  }).join("");
  return start + arcs;
}

export function layoutConvergingPencil({ parts, goal }, measureText, options = {}) {
  const { padding, spacing, textScale } = styleGeometry(options);
  const style = styleText(options);
  const count = parts.length;
  const badgeSize = BADGE_SIZES[CALLOUT.badge].badgeSize;
  const markerReach = markerExtent(CALLOUT.marker);

  const shaftWidth = PENCIL.shaftWidth[count];
  const upperGap = PENCIL.upperGap[count];
  const facetWidth = PENCIL.facetWidth[count];
  const upperSpan = count * shaftWidth + (count - 1) * upperGap;
  const halfUpper = upperSpan / 2;
  const barrelWidth = count * facetWidth;
  const halfBarrel = barrelWidth / 2;

  const scaledWordCap = Math.round(CALLOUT.wordCap * Math.max(1, textScale));
  const blocks = parts.map((part) => {
    const title = wrapLines(part.title, { style: style.title, maxWidth: CALLOUT.text, wordCap: scaledWordCap, measureText });
    const description = wrapLines(part.description, { style: TYPE_SCALE.small, maxWidth: CALLOUT.text, wordCap: scaledWordCap, measureText });
    return {
      title,
      description,
      width: Math.ceil(Math.max(title.width, description.width)),
      height: title.height + CALLOUT.lineGap + description.height,
    };
  });

  // Partition shafts into left and right callout columns ordered innermost-to-outermost from top to bottom so inner
  // shafts route cleanly overhead into stepped lanes while outer shafts link directly from their outer flanks.
  const leftCount = Math.ceil(count / 2);
  const leftOrder = Array.from({ length: leftCount }, (_, order) => leftCount - 1 - order);
  const rightOrder = Array.from({ length: count - leftCount }, (_, order) => leftCount + order);
  const maxInnerCount = Math.max(leftOrder.length - 1, rightOrder.length - 1, 1);
  const rowGap = CALLOUT.spread + spacing * 4;

  const targetCentersFor = (orderCount) => {
    if (orderCount === 1) return [88];
    if (orderCount === 2) return [38, 134];
    return [24, 100, 176];
  };

  const sideGroups = [
    { side: -1, order: leftOrder },
    { side: 1, order: rightOrder },
  ].map(({ side, order }) => {
    const targets = targetCentersFor(order.length);
    const tops = spreadLabels(
      order.map((index, pos) => ({ center: targets[pos], height: blocks[index].height })),
      { top: 0, gap: rowGap },
    );
    return {
      side,
      order,
      entries: order.map((index, pos) => {
        const block = blocks[index];
        const top = tops[pos];
        return {
          index,
          pos,
          side,
          isOuter: pos === order.length - 1,
          innerCount: order.length - 1,
          block,
          top,
          bottom: top + block.height,
          centerY: roundCoordinate(top + block.height / 2),
        };
      }),
    };
  });

  // Ensure the upper shaft extends below the previous inner callout's center so the outer shaft's horizontal leader
  // never touches an overhead inner lane, even under large typography or spacious spacing.
  const minOuterMarkerY = PENCIL.badgeTop + badgeSize + CALLOUT.markerClearBelowBadge;
  const requiredMarkerFloor = sideGroups.reduce((floor, group) => {
    if (group.entries.length < 2) return floor;
    const prevInner = group.entries[group.entries.length - 2];
    return Math.max(floor, prevInner.centerY + 24);
  }, minOuterMarkerY);
  const upperHeight = Math.max(PENCIL.upperHeight, Math.ceil(requiredMarkerFloor + CALLOUT.markerInsetFromFold));

  const foldBottom = upperHeight + PENCIL.foldHeight;
  const barrelBottom = foldBottom + PENCIL.barrelHeight;
  const tipY = barrelBottom + PENCIL.coneHeight;
  const collarY = tipY - PENCIL.graphiteHeight;
  const collarRatio = (collarY - barrelBottom) / PENCIL.coneHeight;
  const collarHalfWidth = halfBarrel * (1 - collarRatio);

  const shafts = parts.map((part, index) => {
    const topLeft = -halfUpper + index * (shaftWidth + upperGap);
    const topRight = topLeft + shaftWidth;
    const topCenter = (topLeft + topRight) / 2;
    const botLeft = -halfBarrel + index * facetWidth;
    const botRight = botLeft + facetWidth;
    const botCenter = (botLeft + botRight) / 2;
    const foldDir = Math.sign(botCenter - topCenter);
    const u = (index + 0.5) / count;
    const seamOverlap = index < count - 1 ? 0.45 : 0;
    return {
      index,
      icon: part.icon,
      topLeft: roundCoordinate(topLeft),
      topRight: roundCoordinate(topRight),
      topCenter: roundCoordinate(topCenter),
      botLeft: roundCoordinate(botLeft),
      botRight: roundCoordinate(botRight),
      botCenter: roundCoordinate(botCenter),
      foldDir,
      u,
      upperPath: roundedTopShaftPath(topLeft, topRight, 0, upperHeight, PENCIL.capRadius),
      capGlint: topCapGlintPath(topLeft, topRight, 0, PENCIL.capRadius),
      foldPath: pointsPath([
        [topLeft, upperHeight - PENCIL.foldTuck],
        [topRight, upperHeight - PENCIL.foldTuck],
        [botRight, foldBottom + PENCIL.foldTuck],
        [botLeft, foldBottom + PENCIL.foldTuck],
      ]),
      foldLeftEdge: pointsPath([[topLeft, upperHeight], [botLeft, foldBottom]], false),
      foldRightEdge: pointsPath([[topRight, upperHeight], [botRight, foldBottom]], false),
      barrelPath: barrelFacetPath(botLeft, botRight, foldBottom, barrelBottom, PENCIL.scallopDrop, seamOverlap),
      badge: {
        x: roundCoordinate(topCenter - badgeSize / 2),
        y: PENCIL.badgeTop,
      },
    };
  });

  // Outer barrel silhouette and interior facet ridges.
  const barrelOutline = `M${roundCoordinate(-halfBarrel)} ${roundCoordinate(foldBottom)}`
    + `L${roundCoordinate(halfBarrel)} ${roundCoordinate(foldBottom)}`
    + `L${roundCoordinate(halfBarrel)} ${roundCoordinate(barrelBottom)}`
    + [...shafts].reverse().map((shaft) => (
      `Q${roundCoordinate((shaft.botLeft + shaft.botRight) / 2)} ${roundCoordinate(barrelBottom + PENCIL.scallopDrop)} ${roundCoordinate(shaft.botLeft)} ${roundCoordinate(barrelBottom)}`
    )).join("")
    + "Z";
  const barrelTopRim = pointsPath([[-halfBarrel + 1, foldBottom + 0.8], [halfBarrel - 1, foldBottom + 0.8]], false);
  const barrelRidges = shafts.slice(1).map((shaft) => ({
    x: shaft.botLeft,
    y1: foldBottom,
    y2: barrelBottom,
  }));

  // Tapered cedar cone, scallop cast shadow band, wood-flute grain lines, specular wood sheen, and curved graphite tip.
  const coneTopY = barrelBottom - PENCIL.coneTuck;
  const tipLeft = [-PENCIL.tipRadius, tipY - PENCIL.tipRadius * (PENCIL.coneHeight / halfBarrel)];
  const tipRight = [PENCIL.tipRadius, tipY - PENCIL.tipRadius * (PENCIL.coneHeight / halfBarrel)];
  const conePath = `M${roundCoordinate(-halfBarrel)} ${roundCoordinate(coneTopY)}`
    + `L${roundCoordinate(halfBarrel)} ${roundCoordinate(coneTopY)}`
    + `L${roundCoordinate(halfBarrel)} ${roundCoordinate(barrelBottom)}`
    + `L${pointText(tipRight)}Q0 ${roundCoordinate(tipY + 0.6)} ${pointText(tipLeft)}`
    + `L${roundCoordinate(-halfBarrel)} ${roundCoordinate(barrelBottom)}Z`;

  const coneOutline = `M${roundCoordinate(-halfBarrel)} ${roundCoordinate(barrelBottom)}`
    + `L${pointText(tipLeft)}Q0 ${roundCoordinate(tipY + 0.6)} ${pointText(tipRight)}`
    + `L${roundCoordinate(halfBarrel)} ${roundCoordinate(barrelBottom)}`;

  // Dark-mode stepped flat cedar facets (left lit, center mid, right shaded).
  const coneFacetX = (u) => -halfBarrel + barrelWidth * u;
  const coneTipX = (u) => (-PENCIL.tipRadius) + PENCIL.tipRadius * 2 * u;
  const cedarDarkFacets = [
    [0, 0.34],
    [0.34, 0.68],
    [0.68, 1],
  ].map(([u0, u1]) => pointsPath([
    [coneFacetX(u0), coneTopY],
    [coneFacetX(u1), coneTopY],
    [coneFacetX(u1), barrelBottom],
    [coneTipX(u1), tipY],
    [coneTipX(u0), tipY],
    [coneFacetX(u0), barrelBottom],
  ]));

  const cedarSheen = pointsPath([
    [coneFacetX(0.18), barrelBottom],
    [coneFacetX(0.36), barrelBottom],
    [coneTipX(0.36), collarY + 2],
    [coneTipX(0.18), collarY + 2],
  ]);

  const woodGrains = shafts.slice(1).map((shaft) => {
    const t = (shaft.botLeft + halfBarrel) / barrelWidth;
    const gx = -collarHalfWidth + collarHalfWidth * 2 * t;
    const gy = collarY + PENCIL.collarCurve * 4 * t * (1 - t);
    return pointsPath([[shaft.botLeft, barrelBottom + 1], [gx, gy]], false);
  });

  const scallopShadowPath = `${scallopedCollarPath(shafts, barrelBottom, PENCIL.scallopDrop, SHADE.scallopShadowDrop)}`
    + `L${roundCoordinate(halfBarrel)} ${roundCoordinate(coneTopY)}`
    + `L${roundCoordinate(-halfBarrel)} ${roundCoordinate(coneTopY)}Z`;

  const graphiteCollarY = roundCoordinate(collarY);
  const graphiteCurveY = roundCoordinate(collarY + PENCIL.collarCurve * 2);
  const graphitePath = `M${roundCoordinate(-collarHalfWidth)} ${graphiteCollarY}`
    + `Q0 ${graphiteCurveY} ${roundCoordinate(collarHalfWidth)} ${graphiteCollarY}`
    + `L${pointText(tipRight)}Q0 ${roundCoordinate(tipY + 0.6)} ${pointText(tipLeft)}Z`;

  const graphiteSheen = pointsPath([
    [-collarHalfWidth * 0.64, collarY + PENCIL.collarCurve * 0.72],
    [-collarHalfWidth * 0.24, collarY + PENCIL.collarCurve * 0.94],
    [-PENCIL.tipRadius * 0.22, tipY - 2.5],
    [-PENCIL.tipRadius * 0.65, tipY - 2.5],
  ]);

  const graphiteDarkLeft = `M${roundCoordinate(-collarHalfWidth)} ${graphiteCollarY}`
    + `Q${roundCoordinate(-collarHalfWidth * 0.5)} ${roundCoordinate(collarY + PENCIL.collarCurve)} 0 ${roundCoordinate(collarY + PENCIL.collarCurve)}`
    + `L0 ${roundCoordinate(tipY + 0.3)}L${pointText(tipLeft)}Z`;

  // Compute callout markers and crossing-free orthogonal/straight connectors.
  const columnEdge = halfUpper + CALLOUT.gap + Math.max(0, maxInnerCount - 1) * CALLOUT.laneStep;
  const maxOuterMarkerY = upperHeight - CALLOUT.markerInsetFromFold;

  const labels = sideGroups.flatMap(({ side, entries }) => entries.map((entry) => {
    const shaft = shafts[entry.index];
    const textX = roundCoordinate(side * columnEdge);
    const endX = roundCoordinate(textX - side * CALLOUT.textGap);

    if (entry.isOuter) {
      const markerX = side < 0 ? shaft.topLeft : shaft.topRight;
      const clampedY = Math.min(maxOuterMarkerY, Math.max(requiredMarkerFloor, entry.centerY));
      const markerY = roundCoordinate(clampedY);
      const startX = roundCoordinate(markerX + side * markerReach);
      const elbowX = roundCoordinate(endX - side * (CALLOUT.elbow + Math.max(0, entry.innerCount - 1) * CALLOUT.laneStep));
      const bend = Math.abs(entry.centerY - markerY) >= 2;
      return {
        index: entry.index,
        side,
        block: entry.block,
        anchor: side > 0 ? "start" : "end",
        textX,
        titleY: roundCoordinate(entry.top),
        descriptionY: roundCoordinate(entry.top + entry.block.title.height + CALLOUT.lineGap),
        top: entry.top,
        bottom: entry.bottom,
        riserY: 0,
        marker: { x: markerX, y: markerY },
        leader: bend
          ? { points: [[startX, markerY], [elbowX, markerY], [elbowX, entry.centerY], [endX, entry.centerY]] }
          : { x1: startX, y1: markerY, x2: endX, y2: markerY },
      };
    }

    // Inner shaft: marker centered on rounded top cap, rising into a dedicated overhead lane and dropping cleanly to
    // the callout without crossing any outer shaft or adjacent lane.
    const level = entry.innerCount - 1 - entry.pos;
    const riserY = roundCoordinate(-(CALLOUT.riserBase + level * CALLOUT.riserStep));
    const elbowOffset = CALLOUT.elbow + (entry.innerCount - 1 - level) * CALLOUT.laneStep;
    const elbowX = roundCoordinate(endX - side * elbowOffset);
    const markerX = shaft.topCenter;
    const markerY = 0;
    const startY = roundCoordinate(-markerReach);
    return {
      index: entry.index,
      side,
      block: entry.block,
      anchor: side > 0 ? "start" : "end",
      textX,
      titleY: roundCoordinate(entry.top),
      descriptionY: roundCoordinate(entry.top + entry.block.title.height + CALLOUT.lineGap),
      top: entry.top,
      bottom: entry.bottom,
      riserY,
      marker: { x: markerX, y: markerY },
      leader: {
        points: [
          [markerX, startY],
          [markerX, riserY],
          [elbowX, riserY],
          [elbowX, entry.centerY],
          [endX, entry.centerY],
        ],
      },
    };
  })).sort((first, second) => first.index - second.index);

  const shadowCenterY = roundCoordinate(tipY + SHADOW.offsetY);
  const shadowBottom = shadowCenterY + SHADOW.outerRy;
  const goalPill = goal && measurePill(goal, { size: GOAL.size, icon: GOAL.icon, measureText });
  const goalBox = goalPill && {
    pill: goalPill,
    x: roundCoordinate(-goalPill.width / 2),
    y: roundCoordinate(shadowBottom + GOAL.gap),
  };

  const columnWidth = (side) => Math.max(0, ...labels.filter((label) => label.side === side).map((label) => label.block.width));
  const left = Math.max(columnEdge + columnWidth(-1), halfUpper + markerReach + 1, goalBox ? goalBox.pill.width / 2 : 0, SHADOW.outerRx + 1);
  const right = Math.max(columnEdge + columnWidth(1), halfUpper + markerReach + 1, goalBox ? goalBox.pill.width / 2 : 0, SHADOW.outerRx + 1);
  const minRiser = Math.min(0, ...labels.map((label) => label.riserY));
  const top = Math.min(minRiser - 2, -markerReach - 1, ...labels.map((label) => label.top));
  const bottom = Math.max(goalBox ? goalBox.y + goalBox.pill.height : shadowBottom + 1, ...labels.map((label) => label.bottom));

  return {
    width: evenCeil(left + right + padding * 2),
    height: evenCeil(bottom - top + padding * 2),
    shiftX: roundCoordinate(padding + left),
    shiftY: roundCoordinate(padding - top),
    count,
    upperHeight,
    foldBottom,
    barrelBottom,
    halfBarrel,
    tipY,
    shafts,
    barrelOutline,
    barrelTopRim,
    barrelRidges,
    cone: {
      path: conePath,
      outline: coneOutline,
      darkFacets: cedarDarkFacets,
      sheen: cedarSheen,
      grains: woodGrains,
      scallopShadow: scallopShadowPath,
    },
    graphite: {
      path: graphitePath,
      sheen: graphiteSheen,
      darkLeft: graphiteDarkLeft,
    },
    shadow: {
      cy: shadowCenterY,
    },
    goal: goalBox,
    labels,
    icons: parts.map((part) => part.icon),
  };
}

function LinearGradientDef({ id, stops, x1 = "0", y1 = "0", x2 = "1", y2 = "0" }) {
  return <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
    {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
  </linearGradient>;
}

export function ConvergingPencilBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong;
  const light = dark ? colors.strong : colors.surface;
  const tones = seriesColors(layout.count, { palette: options.palette || colors.palette, theme });
  const edge = mixHex(colors.edge, ink, SHADE.edgeDark);
  const amber = paletteColor("amber");
  const slate = paletteColor("slate");

  const makeGrad = (prefix, stops, coords) => ({
    id: scopedId(prefix, [coords?.x1 ?? 0, coords?.y1 ?? 0, coords?.x2 ?? 1, coords?.y2 ?? 0, ...stops.map(([, color]) => color)]),
    stops,
    coords,
  });

  // Per-shaft upper slat gradient, shaded 3D angled fold gradient, and position-aware fused barrel facet gradient.
  const shaftPaints = layout.shafts.map((shaft) => {
    const tone = tones[shaft.index];
    const upperStops = [
      [0, mixHex(tone, light, SHADE.shaftLeftRim)],
      [SHADE.shaftLitAt, mixHex(tone, light, SHADE.shaftLitMix)],
      [SHADE.shaftMidAt, tone],
      [1, mixHex(tone, ink, SHADE.shaftRightShade)],
    ];

    const [foldTopMix, foldBotMix] = shaft.foldDir > 0
      ? [SHADE.foldLeftTop, SHADE.foldLeftBottom]
      : shaft.foldDir < 0
        ? [SHADE.foldRightTop, SHADE.foldRightBottom]
        : [SHADE.foldCenterTop, SHADE.foldCenterBottom];
    const foldStops = [
      [0, mixHex(tone, ink, foldTopMix)],
      [1, mixHex(tone, ink, foldBotMix)],
    ];

    // Global upper-left cylindrical light across the fused barrel facets.
    const lightBias = 1 - shaft.u * 2;
    const facetLeft = lightBias >= 0
      ? mixHex(tone, light, SHADE.barrelLitMax * lightBias)
      : mixHex(tone, ink, SHADE.barrelShadeMax * -lightBias * 0.65);
    const facetRight = lightBias >= 0.25
      ? mixHex(tone, light, SHADE.barrelLitMax * lightBias * 0.25)
      : mixHex(tone, ink, SHADE.barrelShadeMax * Math.min(1, (1 - lightBias) * 0.55));
    const barrelStops = [
      [0, facetLeft],
      [0.35, lightBias >= 0 ? mixHex(tone, light, SHADE.barrelLitMax * lightBias * 0.72) : mixHex(tone, ink, SHADE.barrelShadeMax * -lightBias * 0.78)],
      [1, facetRight],
    ];

    return {
      upperGrad: makeGrad("pencil-shaft", upperStops),
      foldGrad: makeGrad("pencil-fold", foldStops, { x1: "0", y1: "0", x2: "0", y2: "1" }),
      barrelGrad: makeGrad("pencil-barrel", barrelStops),
      darkUpper: tone,
      darkFold: mixHex(tone, ink, (foldTopMix + foldBotMix) / 2),
      darkBarrel: lightBias > 0.15 ? mixHex(tone, light, 0.12 * lightBias) : mixHex(tone, ink, 0.18 * Math.max(0, -lightBias)),
    };
  });

  // Warm natural cedar-wood cone and dark metallic-sheen graphite point derived from theme + kit palette roles.
  const cedarBase = mixHex(mixHex(light, amber, SHADE.cedarAmberMix), slate, SHADE.cedarSlateMix);
  const cedarGrad = makeGrad("pencil-cedar", [
    [0, mixHex(cedarBase, ink, SHADE.cedarLeftRim)],
    [SHADE.cedarLitAt, mixHex(cedarBase, light, SHADE.cedarLitMix)],
    [SHADE.cedarMidAt, cedarBase],
    [SHADE.cedarCoreAt, mixHex(cedarBase, ink, SHADE.cedarCoreMix)],
    [1, mixHex(cedarBase, ink, SHADE.cedarBounceMix)],
  ]);
  const cedarDarkBase = mixHex(mixHex(colors.strong, amber, SHADE.cedarDarkAmber), colors.surface, SHADE.cedarDarkSurface);
  const cedarDarkTones = [
    mixHex(cedarDarkBase, colors.strong, 0.22),
    cedarDarkBase,
    mixHex(cedarDarkBase, colors.surface, 0.26),
  ];

  const graphiteBase = dark ? mixHex(colors.muted, colors.surface, 0.30) : mixHex(ink, slate, SHADE.graphiteSlateMix);
  const graphiteGrad = makeGrad("pencil-graphite", [
    [0, mixHex(graphiteBase, ink, 0.18)],
    [SHADE.graphiteLitAt, mixHex(graphiteBase, light, SHADE.graphiteLitMix)],
    [0.54, graphiteBase],
    [SHADE.graphiteCoreAt, mixHex(graphiteBase, ink, SHADE.graphiteCoreMix)],
    [1, mixHex(graphiteBase, ink, 0.12)],
  ]);
  const graphiteDarkLit = mixHex(graphiteBase, light, 0.24);
  const grainStroke = mixHex(cedarBase, ink, 0.28);

  const coneClipId = scopedId("pencil-cone-clip", [layout.halfBarrel, layout.barrelBottom, layout.tipY]);
  const allGrads = [
    ...shaftPaints.flatMap((paint) => [paint.upperGrad, paint.foldGrad, paint.barrelGrad]),
    cedarGrad,
    graphiteGrad,
  ];
  const uniqueGrads = [...new Map(allGrads.map((grad) => [grad.id, grad])).values()];

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} radius={0} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      <defs>
        <clipPath id={coneClipId}><path d={layout.cone.path} /></clipPath>
        {!dark && uniqueGrads.map((grad) => <LinearGradientDef key={grad.id} id={grad.id} stops={grad.stops} {...grad.coords} />)}
      </defs>

      {!dark && <g>
        <ellipse cx={0} cy={layout.shadow.cy} rx={SHADOW.outerRx} ry={SHADOW.outerRy} fill={ink} fillOpacity={SHADOW.outerOpacity} />
        <ellipse cx={0} cy={layout.shadow.cy} rx={SHADOW.innerRx} ry={SHADOW.innerRy} fill={ink} fillOpacity={SHADOW.innerOpacity} />
      </g>}

      <g>
        {dark ? <g clipPath={`url(#${coneClipId})`}>
          {layout.cone.darkFacets.map((path, index) => <path key={index} d={path} fill={cedarDarkTones[index]} />)}
        </g> : <g clipPath={`url(#${coneClipId})`}>
          <path d={layout.cone.path} fill={`url(#${cedarGrad.id})`} />
          <path d={layout.cone.sheen} fill={light} fillOpacity={SHADE.cedarSheenOpacity} />
          {layout.cone.grains.map((grain, index) => (
            <path key={index} d={grain} fill="none" stroke={grainStroke} strokeOpacity={SHADE.grainOpacity} strokeWidth={0.9} strokeLinecap="round" />
          ))}
          <path d={layout.cone.scallopShadow} fill={ink} fillOpacity={SHADE.scallopShadowOpacity} />
        </g>}

        <g clipPath={`url(#${coneClipId})`}>
          <path d={layout.graphite.path} fill={dark ? graphiteBase : `url(#${graphiteGrad.id})`} />
          {dark
            ? <path d={layout.graphite.darkLeft} fill={graphiteDarkLit} />
            : <path d={layout.graphite.sheen} fill={light} fillOpacity={SHADE.graphiteSheenOpacity} />}
        </g>

        <path d={layout.cone.outline} fill="none" stroke={edge} strokeWidth={1} strokeLinejoin="round" />
      </g>

      <g>
        {layout.shafts.map((shaft, index) => {
          const paint = shaftPaints[index];
          return <g key={shaft.index}>
            <path d={shaft.foldPath} fill={dark ? paint.darkFold : `url(#${paint.foldGrad.id})`} />
            <path d={shaft.foldLeftEdge} fill="none" stroke={edge} strokeWidth={0.85} />
            <path d={shaft.foldRightEdge} fill="none" stroke={edge} strokeWidth={0.85} />
          </g>;
        })}
      </g>

      <g>
        {layout.shafts.map((shaft, index) => {
          const paint = shaftPaints[index];
          return <path key={shaft.index} d={shaft.barrelPath} fill={dark ? paint.darkBarrel : `url(#${paint.barrelGrad.id})`} />;
        })}
        {layout.barrelRidges.map((ridge, index) => <g key={index}>
          <line x1={ridge.x} y1={ridge.y1} x2={ridge.x} y2={ridge.y2} stroke={ink} strokeOpacity={dark ? 0.35 : SHADE.ridgeDarkOpacity} strokeWidth={1} />
          {!dark && <line x1={roundCoordinate(ridge.x + 1)} y1={ridge.y1} x2={roundCoordinate(ridge.x + 1)} y2={ridge.y2} stroke={light} strokeOpacity={SHADE.ridgeLightOpacity} strokeWidth={0.85} />}
        </g>)}
        {!dark && <path d={layout.barrelTopRim} fill="none" stroke={light} strokeOpacity={SHADE.rimGlintOpacity} strokeWidth={1.1} strokeLinecap="round" />}
        <path d={layout.barrelOutline} fill="none" stroke={edge} strokeWidth={1} strokeLinejoin="round" />
      </g>

      <g>
        {layout.shafts.map((shaft, index) => {
          const paint = shaftPaints[index];
          return <g key={shaft.index}>
            <path d={shaft.upperPath} fill={dark ? paint.darkUpper : `url(#${paint.upperGrad.id})`} stroke={edge} strokeWidth={1} strokeLinejoin="round" />
            {!dark && <path d={shaft.capGlint} fill="none" stroke={light} strokeOpacity={SHADE.rimGlintOpacity} strokeWidth={1.15} strokeLinecap="round" />}
            {!dark && <line x1={roundCoordinate(shaft.topLeft + 0.8)} y1={roundCoordinate(layout.upperHeight - 0.5)} x2={roundCoordinate(shaft.topRight - 0.8)} y2={roundCoordinate(layout.upperHeight - 0.5)} stroke={ink} strokeOpacity={SHADE.creaseOpacity} strokeWidth={1.1} />}
            <Badge icon={layout.icons[index]} size={CALLOUT.badge} x={shaft.badge.x} y={shaft.badge.y} radius="full" color={tones[index]} />
          </g>;
        })}
      </g>

      {layout.labels.map((label) => (
        label.leader.points
          ? <Connector key={label.index} route="orthogonal" points={label.leader.points} cap="round" />
          : <Connector key={label.index} {...label.leader} cap="round" />
      ))}

      {layout.labels.map((label) => <g key={label.index}>
        <Marker x={label.marker.x} y={label.marker.y} size={CALLOUT.marker} color={tones[label.index]} backdrop={tones[label.index]} />
        <TextLines textLines={label.block.title} x={label.textX} y={label.titleY} anchor={label.anchor} textColor={accentShade(tones[label.index], theme)} />
        <TextLines textLines={label.block.description} x={label.textX} y={label.descriptionY} anchor={label.anchor} textColor={colors.muted} />
      </g>)}

      {layout.goal && <Pill pill={layout.goal.pill} x={layout.goal.x} y={layout.goal.y} variant="tint" />}
    </g>
  </g>;
}
