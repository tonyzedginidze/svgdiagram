import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, Marker, SolidShadow, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, markerExtent, mixHex, prismFaceFills, roundCoordinate, scopedId,
  seriesColors, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Tapered conical frustum: topRadius at the base of the rounded shoulder, widening to baseRadius + count * radiusPerBand
// over count equal bands of bandHeight px. Cross-sections are ellipses tilt times as deep as wide, so every horizontal
// band seam curves downward around the cone in 3D perspective. Above y = 0 a tangent-continuous rounded shoulder rises
// capHeight px to a beveled circular top collar (crownRadius outer, innerRadius recessed cavity).
const CONE = Object.freeze({
  topRadius: 38,
  baseRadius: 90,
  radiusPerBand: 4,
  bandHeight: 58,
  capHeight: 12,
  crownRadius: 30,
  innerRadius: 16,
  tilt: 0.24,
  arcSamples: 26,
  seamOverlap: 0.8,
  topBadgeInset: 10,
});

// Perspective beveled rounded-square plinth under the cone, projected in the same tilt camera as the frustum: margin px
// beyond bottomRadius along each square face, cornerRadius rounding in floor space, thickness px vertical skirt walls,
// and a soft contact shadow spread outward and shifted away from the upper-left light.
const PLINTH = Object.freeze({
  margin: 14,
  cornerRadius: 22,
  thickness: 20,
  cornerSamples: 10,
  shadowSpread: 6,
  shadowShiftX: 4,
  shadowShiftY: 3,
  collarSpread: 5,
  collarShiftX: 4,
  collarShiftY: 2,
});

// Cylindrical lighting across each band: softly shaded left rim, bright front-lit specular highlight near 34% across,
// rich mid-tone at center-right, deep cylindrical core shadow on the right flank, and a subtle far-right rim bounce.
// Reflective collar bands mix light with the layer hue and add fine inset micro-piping arcs.
const SHADE = Object.freeze({
  leftRim: 0.22,
  litAt: 0.34,
  litMix: 0.34,
  midAt: 0.58,
  coreAt: 0.86,
  coreMix: 0.34,
  bounceMix: 0.22,
  collarHue: 0.14,
  collarSilver: 0.08,
  collarDarkHue: 0.24,
  collarLitMix: 0.84,
  collarLeftRim: 0.24,
  collarCoreMix: 0.34,
  collarBounceMix: 0.2,
  sheenCenter: 0.34,
  sheenWidth: 0.12,
  sheenOpacity: 0.22,
  sheenSamples: 14,
  seamShadow: 0.24,
  seamLight: 0.5,
  pipingInset: 0.15,
  pipingOpacity: 0.52,
  edgeDark: 0.28,
});

// Alternating side callouts: markers sit on the cone flank silhouette at each band's visual midpoint, leaders run out
// past the plinth corner to vertically spread title/description columns, and badges center on each band's front face.
const CALLOUT = Object.freeze({
  gap: 44,
  elbow: 16,
  text: 210,
  wordCap: 250,
  lineGap: 3,
  spread: 14,
  marker: "md",
  textGap: 10,
});
const BADGE = "md";
const NOTE = Object.freeze({ text: "Band widths and heights are schematic", gap: 14 });

const pointText = (point) => point.map(roundCoordinate).join(" ");
const pointsPath = (points, close = true) => `M${points.map(pointText).join("L")}${close ? "Z" : ""}`;

function arcSample(centerU, centerV, radius, startDeg, endDeg, steps) {
  const start = (startDeg * Math.PI) / 180, end = (endDeg * Math.PI) / 180;
  return Array.from({ length: steps + 1 }, (_, index) => {
    const angle = start + ((end - start) * index) / steps;
    return [centerU + radius * Math.cos(angle), centerV + radius * Math.sin(angle)];
  });
}

// Half-loops of a rounded square of half-side S and corner radius cr in floor (u, v) space, split at the exact left
// (135 deg) and right (-45 deg) screen silhouette points under x = (u - v) / sqrt(2), y = yBase + (u + v) * tilt / sqrt(2).
function roundedSquareLoops(halfSide, cornerRadius) {
  const c = halfSide - cornerRadius;
  const half = Math.max(2, Math.round(PLINTH.cornerSamples / 2));
  const full = PLINTH.cornerSamples;
  const leftFront = arcSample(-c, c, cornerRadius, 135, 90, half);
  const frontLeftArc = arcSample(c, c, cornerRadius, 90, 45, half);
  const frontRightArc = arcSample(c, c, cornerRadius, 45, 0, half);
  const rightFront = arcSample(c, -c, cornerRadius, 0, -45, half);
  const rightBack = arcSample(c, -c, cornerRadius, -45, -90, half);
  const backArc = arcSample(-c, -c, cornerRadius, -90, -180, full);
  const leftBack = arcSample(-c, c, cornerRadius, 180, 135, half);
  return {
    frontLeft: [...leftFront, ...frontLeftArc],
    frontRight: [...frontRightArc, ...rightFront],
    front: [...leftFront, ...frontLeftArc, ...frontRightArc.slice(1), ...rightFront],
    back: [...rightBack, ...backArc, ...leftBack],
  };
}

function buildPlinth(bottomRadius, baseY) {
  const halfSide = bottomRadius + PLINTH.margin;
  const project = ([u, v], z = 0, dx = 0, dy = 0) => [
    roundCoordinate((u - v) * Math.SQRT1_2 + dx),
    roundCoordinate(baseY + (u + v) * Math.SQRT1_2 * CONE.tilt - z + dy),
  ];
  const loops = roundedSquareLoops(halfSide, PLINTH.cornerRadius);
  const frontTop = loops.front.map((pt) => project(pt, 0));
  const frontBottom = loops.front.map((pt) => project(pt, -PLINTH.thickness));
  const backTop = loops.back.map((pt) => project(pt, 0));
  const frontLeftTop = loops.frontLeft.map((pt) => project(pt, 0));
  const frontLeftBottom = loops.frontLeft.map((pt) => project(pt, -PLINTH.thickness));
  const frontRightTop = loops.frontRight.map((pt) => project(pt, 0));
  const frontRightBottom = loops.frontRight.map((pt) => project(pt, -PLINTH.thickness));

  const shadowLoops = roundedSquareLoops(halfSide + PLINTH.shadowSpread, PLINTH.cornerRadius + PLINTH.shadowSpread);
  const shadowPoints = [...shadowLoops.front, ...shadowLoops.back.slice(1, -1)]
    .map((pt) => project(pt, -PLINTH.thickness, PLINTH.shadowShiftX, PLINTH.shadowShiftY));

  const halfWidth = (halfSide - PLINTH.cornerRadius) * Math.SQRT2 + PLINTH.cornerRadius;
  const shadowLeft = Math.abs(Math.min(...shadowPoints.map(([x]) => x)));
  const shadowRight = Math.max(...shadowPoints.map(([x]) => x));
  const shadowBottom = Math.max(...shadowPoints.map(([, y]) => y));

  return {
    halfWidth,
    shadowLeft,
    shadowRight,
    shadowBottom,
    shadowPoints,
    topFace: pointsPath([...frontTop, ...backTop.slice(1, -1)]),
    skirtFull: pointsPath([...frontTop, ...[...frontBottom].reverse()]),
    skirtLeft: pointsPath([...frontLeftTop, ...[...frontLeftBottom].reverse()]),
    skirtRight: pointsPath([...frontRightTop, ...[...frontRightBottom].reverse()]),
    bevelRim: pointsPath(frontTop, false),
    outline: pointsPath([...frontBottom, ...backTop]),
    collarShadow: {
      cx: roundCoordinate(PLINTH.collarShiftX),
      cy: roundCoordinate(baseY + PLINTH.collarShiftY),
      rx: roundCoordinate(bottomRadius + PLINTH.collarSpread),
      ry: roundCoordinate((bottomRadius + PLINTH.collarSpread) * CONE.tilt),
    },
    collarContact: {
      cx: 0,
      cy: roundCoordinate(baseY),
      rx: roundCoordinate(bottomRadius + 1.5),
      ry: roundCoordinate((bottomRadius + 1.5) * CONE.tilt),
    },
  };
}

export function layoutTrafficCone({ layers }, measureText, options = {}, localize = englishLabels) {
  const { padding, spacing, textScale } = styleGeometry(options);
  const style = styleText(options);
  const count = layers.length;
  const badgeSize = BADGE_SIZES[BADGE].badgeSize;

  const topRadius = CONE.topRadius;
  const bottomRadius = CONE.baseRadius + count * CONE.radiusPerBand;
  const coneHeight = count * CONE.bandHeight;
  const slope = (bottomRadius - topRadius) / coneHeight;
  const radiusAt = (y) => topRadius + slope * y;
  const frontCenter = (y) => y + CONE.tilt * radiusAt(y);

  const seamPoints = (y, fromAngle, toAngle, radius = radiusAt(y)) => Array.from({ length: CONE.arcSamples + 1 }, (_, index) => {
    const angle = fromAngle + ((toAngle - fromAngle) * index) / CONE.arcSamples;
    return [radius * Math.cos(angle), y + CONE.tilt * radius * Math.sin(angle)];
  });

  // Smooth tangent-continuous quadratic Bezier shoulder from crown rim (±crownRadius, -capHeight) to frustum (±topRadius, 0).
  const shoulderControlY = -CONE.capHeight * 0.55;
  const shoulderControlX = topRadius + slope * shoulderControlY;
  const crownBack = seamPoints(-CONE.capHeight, Math.PI, Math.PI * 2, CONE.crownRadius);

  const bandPath = (index) => {
    const yTop = index * CONE.bandHeight;
    const yBottom = (index + 1) * CONE.bandHeight;
    const bottomArc = seamPoints(yBottom, 0, Math.PI);
    if (index === 0) {
      const rightShoulder = `Q${pointText([shoulderControlX, shoulderControlY])} ${pointText([topRadius, 0])}`;
      const leftShoulder = `Q${pointText([-shoulderControlX, shoulderControlY])} ${pointText([-CONE.crownRadius, -CONE.capHeight])}`;
      return `M${crownBack.map(pointText).join("L")}${rightShoulder}L${bottomArc.map(pointText).join("L")}L${pointText([-topRadius, 0])}${leftShoulder}Z`;
    }
    const tuckY = yTop - CONE.seamOverlap;
    const topArc = seamPoints(tuckY, Math.PI, 0);
    return pointsPath([...topArc, ...bottomArc]);
  };

  const bands = layers.map((_, index) => {
    const yTop = index * CONE.bandHeight;
    const yBottom = (index + 1) * CONE.bandHeight;
    const reflective = index % 2 === 1;
    const piping = reflective
      ? [yTop + CONE.bandHeight * SHADE.pipingInset, yBottom - CONE.bandHeight * SHADE.pipingInset]
        .map((y) => pointsPath(seamPoints(y, Math.PI * 0.94, Math.PI * 0.06), false))
      : [];
    return {
      index,
      reflective,
      path: bandPath(index),
      seam: index > 0 ? pointsPath(seamPoints(yTop, Math.PI, 0), false) : null,
      piping,
    };
  });

  const coneBottomArc = seamPoints(coneHeight, 0, Math.PI);
  const coneOutline = `M${crownBack.map(pointText).join("L")}Q${pointText([shoulderControlX, shoulderControlY])} ${pointText([topRadius, 0])}`
    + `L${coneBottomArc.map(pointText).join("L")}L${pointText([-topRadius, 0])}Q${pointText([-shoulderControlX, shoulderControlY])} ${pointText([-CONE.crownRadius, -CONE.capHeight])}Z`;

  // Continuous specular highlight ribbon along the front-left lit flank of the frustum.
  const sheenEdge = (side) => Array.from({ length: SHADE.sheenSamples + 1 }, (_, index) => {
    const along = index / SHADE.sheenSamples;
    const y = 3 + (coneHeight - 7) * along;
    const halfWidth = radiusAt(y);
    const taper = 0.72 + 0.28 * Math.sin(Math.PI * along);
    const u = -SHADE.sheenCenter + (side * SHADE.sheenWidth * taper) / 2;
    return [u * halfWidth, y + CONE.tilt * Math.sqrt(Math.max(0, 1 - u * u)) * halfWidth];
  });
  const sheen = pointsPath([...sheenEdge(-1), ...sheenEdge(1).reverse()]);

  const crown = {
    cy: roundCoordinate(-CONE.capHeight),
    rx: roundCoordinate(CONE.crownRadius),
    ry: roundCoordinate(CONE.crownRadius * CONE.tilt),
    innerRx: roundCoordinate(CONE.innerRadius),
    innerRy: roundCoordinate(CONE.innerRadius * CONE.tilt),
    rimGlint: pointsPath(seamPoints(-CONE.capHeight, Math.PI * 0.82, Math.PI * 0.22, CONE.crownRadius - 1), false),
  };

  const plinth = buildPlinth(bottomRadius, coneHeight);

  const badges = layers.map((_, index) => {
    const yTop = index * CONE.bandHeight;
    const yBottom = (index + 1) * CONE.bandHeight;
    const frontTop = index === 0 ? -CONE.capHeight + CONE.tilt * CONE.crownRadius + CONE.topBadgeInset : frontCenter(yTop);
    const frontBottom = frontCenter(yBottom);
    const centerY = (frontTop + frontBottom) / 2;
    return { x: roundCoordinate(-badgeSize / 2), y: roundCoordinate(centerY - badgeSize / 2) };
  });

  const scaledWordCap = Math.round(CALLOUT.wordCap * Math.max(1, textScale));
  const blocks = layers.map((layer) => {
    const title = wrapLines(layer.title, { style: style.title, maxWidth: CALLOUT.text, wordCap: scaledWordCap, measureText });
    const description = wrapLines(layer.description, { style: TYPE_SCALE.small, maxWidth: CALLOUT.text, wordCap: scaledWordCap, measureText });
    return { title, description, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + CALLOUT.lineGap + description.height };
  });

  const sideOf = (index) => (index % 2 === 0 ? -1 : 1);
  const markerReach = markerExtent(CALLOUT.marker);
  const rowGap = CALLOUT.spread + spacing * 4;
  const columnEdge = plinth.halfWidth + CALLOUT.gap;

  const labels = [-1, 1].flatMap((side) => {
    const members = layers.map((_, index) => index).filter((index) => sideOf(index) === side);
    const anchorYs = members.map((index) => (index + 0.5) * CONE.bandHeight);
    const tops = spreadLabels(
      members.map((index, order) => ({ center: anchorYs[order], height: blocks[index].height })),
      { top: -Infinity, gap: rowGap },
    );
    return members.map((index, order) => {
      const block = blocks[index];
      const markerY = roundCoordinate(anchorYs[order]);
      const markerX = roundCoordinate(side * radiusAt(anchorYs[order]));
      const textX = roundCoordinate(side * columnEdge);
      const top = tops[order];
      const labelCenterY = roundCoordinate(top + block.height / 2);
      const startX = roundCoordinate(markerX + side * markerReach);
      const endX = roundCoordinate(textX - side * CALLOUT.textGap);
      const elbowX = roundCoordinate(endX - side * CALLOUT.elbow);
      const bend = Math.abs(labelCenterY - markerY) >= 1;
      return {
        index,
        side,
        block,
        anchor: side > 0 ? "start" : "end",
        textX,
        titleY: roundCoordinate(top),
        descriptionY: roundCoordinate(top + block.title.height + CALLOUT.lineGap),
        top,
        bottom: top + block.height,
        marker: { x: markerX, y: markerY },
        leader: bend
          ? { points: [[startX, markerY], [elbowX, markerY], [elbowX, labelCenterY], [endX, labelCenterY]] }
          : { x1: startX, y1: markerY, x2: endX, y2: markerY },
      };
    });
  }).sort((first, second) => first.index - second.index);

  const note = wrapLines(localize(NOTE.text), { style: TYPE_SCALE.small, maxWidth: Math.max(plinth.halfWidth * 2, 280), measureText });
  const noteY = roundCoordinate(plinth.shadowBottom + NOTE.gap);

  const columnWidth = (side) => Math.max(0, ...labels.filter((label) => label.side === side).map((label) => label.block.width));
  const left = Math.max(columnEdge + columnWidth(-1), plinth.shadowLeft + 1, note.width / 2);
  const right = Math.max(columnEdge + columnWidth(1), plinth.shadowRight + 1, note.width / 2);
  const coneTop = -CONE.capHeight - CONE.crownRadius * CONE.tilt - 1;
  const top = Math.min(coneTop, ...labels.map((label) => label.top));
  const bottom = Math.max(noteY + note.height, ...labels.map((label) => label.bottom));

  return {
    width: evenCeil(left + right + padding * 2),
    height: evenCeil(bottom - top + padding * 2),
    shiftX: roundCoordinate(padding + left),
    shiftY: roundCoordinate(padding - top),
    bands,
    coneOutline,
    sheen,
    crown,
    plinth,
    badges,
    labels,
    note,
    noteY,
    icons: layers.map((layer) => layer.icon),
    count,
  };
}

function richStops(base, light, ink) {
  return [
    [0, mixHex(base, ink, SHADE.leftRim)],
    [SHADE.litAt, mixHex(base, light, SHADE.litMix)],
    [SHADE.midAt, base],
    [SHADE.coreAt, mixHex(base, ink, SHADE.coreMix)],
    [1, mixHex(base, ink, SHADE.bounceMix)],
  ];
}

function reflectiveStops(tone, light, ink) {
  const silver = mixHex(mixHex(light, tone, SHADE.collarHue), ink, SHADE.collarSilver);
  return [
    [0, mixHex(silver, ink, SHADE.collarLeftRim)],
    [SHADE.litAt, mixHex(silver, light, SHADE.collarLitMix)],
    [SHADE.midAt, silver],
    [SHADE.coreAt, mixHex(silver, ink, SHADE.collarCoreMix)],
    [1, mixHex(silver, ink, SHADE.collarBounceMix)],
  ];
}

function LinearGradientDef({ id, stops, x1 = "0", y1 = "0", x2 = "1", y2 = "0" }) {
  return <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
    {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
  </linearGradient>;
}

export function TrafficConeBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong;
  const light = dark ? colors.strong : colors.surface;
  const tones = seriesColors(layout.count, { palette: options.palette || colors.palette, theme });
  const edge = mixHex(colors.edge, ink, SHADE.edgeDark);

  const makeGrad = (prefix, stops, coords) => ({
    id: scopedId(prefix, [coords?.x1 ?? 0, coords?.y1 ?? 0, ...stops.map(([, color]) => color)]),
    stops,
    coords,
  });

  const bandFills = layout.bands.map((band) => {
    const tone = tones[band.index];
    if (band.reflective) {
      const stops = reflectiveStops(tone, light, ink);
      return { grad: makeGrad("cone-collar", stops), flat: mixHex(light, tone, SHADE.collarDarkHue) };
    }
    const stops = richStops(tone, light, ink);
    return { grad: makeGrad("cone-band", stops), flat: tone };
  });

  const baseTone = mixHex(tones[layout.count - 1], ink, dark ? 0.16 : 0.12);
  const baseSolid = prismFaceFills(baseTone, theme);
  const plinthTopGrad = makeGrad("cone-plinth-top", [
    [0, mixHex(baseTone, light, 0.36)],
    [0.52, mixHex(baseTone, light, 0.14)],
    [1, mixHex(baseTone, ink, 0.08)],
  ], { x1: "0.14", y1: "0.08", x2: "0.86", y2: "0.92" });
  const plinthSkirtGrad = makeGrad("cone-plinth-skirt", [
    [0, mixHex(baseTone, ink, 0.14)],
    [0.42, mixHex(baseTone, light, 0.06)],
    [0.5, mixHex(baseTone, ink, 0.12)],
    [0.6, mixHex(baseTone, ink, 0.34)],
    [1, mixHex(baseTone, ink, 0.42)],
  ]);

  const topTone = tones[0];
  const crownTopGrad = makeGrad("cone-crown-top", [
    [0, mixHex(topTone, light, 0.44)],
    [0.55, mixHex(topTone, light, 0.22)],
    [1, mixHex(topTone, ink, 0.08)],
  ]);
  const crownHoleGrad = makeGrad("cone-crown-hole", [
    [0, mixHex(topTone, ink, 0.62)],
    [0.65, mixHex(topTone, ink, 0.42)],
    [1, mixHex(topTone, ink, 0.26)],
  ]);

  const allGrads = [
    ...bandFills.map((fill) => fill.grad),
    plinthTopGrad,
    plinthSkirtGrad,
    crownTopGrad,
    crownHoleGrad,
  ];
  const uniqueGrads = [...new Map(allGrads.map((grad) => [grad.id, grad])).values()];
  const paintBand = (fill) => (dark ? fill.flat : `url(#${fill.grad.id})`);
  const { plinth, crown } = layout;

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} radius={0} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      {!dark && <defs>
        {uniqueGrads.map((grad) => <LinearGradientDef key={grad.id} id={grad.id} stops={grad.stops} {...grad.coords} />)}
      </defs>}

      <SolidShadow kind="contact" points={plinth.shadowPoints} />

      {dark ? <g>
        <path d={plinth.skirtLeft} fill={baseSolid.left} />
        <path d={plinth.skirtRight} fill={baseSolid.right} />
        <path d={plinth.topFace} fill={baseSolid.top} />
      </g> : <g>
        <path d={plinth.skirtFull} fill={`url(#${plinthSkirtGrad.id})`} />
        <path d={plinth.topFace} fill={`url(#${plinthTopGrad.id})`} />
        <path d={plinth.bevelRim} fill="none" stroke={light} strokeOpacity={0.55} strokeWidth={1.5} strokeLinecap="round" />
      </g>}
      <path d={plinth.outline} fill="none" stroke={edge} strokeWidth={1} strokeLinejoin="round" />

      {!dark && <g>
        <ellipse {...plinth.collarShadow} fill={ink} fillOpacity={0.18} />
        <ellipse {...plinth.collarContact} fill={ink} fillOpacity={0.22} />
      </g>}

      {[...layout.bands].reverse().map((band) => <g key={band.index}>
        <path d={band.path} fill={paintBand(bandFills[band.index])} />
        {!dark && band.piping.map((arc, at) => (
          <path key={at} d={arc} fill="none" stroke={light} strokeOpacity={SHADE.pipingOpacity} strokeWidth={0.9} strokeLinecap="round" />
        ))}
      </g>)}

      {layout.bands.map((band) => band.seam && (dark ? (
        <path key={band.index} d={band.seam} fill="none" stroke={colors.edge} strokeOpacity={0.75} strokeWidth={1.2} />
      ) : (
        <g key={band.index}>
          <path d={band.seam} fill="none" stroke={ink} strokeOpacity={SHADE.seamShadow} strokeWidth={1.4} />
          <path d={band.seam} transform="translate(0 1.4)" fill="none" stroke={light} strokeOpacity={SHADE.seamLight} strokeWidth={1} />
        </g>
      )))}

      {!dark && <path d={layout.sheen} fill={light} fillOpacity={SHADE.sheenOpacity} />}
      <path d={layout.coneOutline} fill="none" stroke={edge} strokeWidth={1} strokeLinejoin="round" />

      <ellipse cx={0} cy={crown.cy} rx={crown.rx} ry={crown.ry} fill={dark ? prismFaceFills(topTone, theme).top : `url(#${crownTopGrad.id})`} stroke={edge} strokeWidth={1} />
      {!dark && <path d={crown.rimGlint} fill="none" stroke={light} strokeOpacity={0.58} strokeWidth={1.2} strokeLinecap="round" />}
      <ellipse cx={0} cy={crown.cy} rx={crown.innerRx} ry={crown.innerRy} fill={dark ? mixHex(colors.soft, ink, 0.5) : `url(#${crownHoleGrad.id})`} stroke={ink} strokeOpacity={dark ? 0.45 : 0.35} strokeWidth={0.8} />

      {layout.badges.map((badge, index) => (
        <Badge key={index} icon={layout.icons[index]} size={BADGE} x={badge.x} y={badge.y} radius="full" color={tones[index]} />
      ))}

      {layout.labels.map((label) => (
        label.leader.points
          ? <Connector key={label.index} route="orthogonal" points={label.leader.points} cap="round" />
          : <Connector key={label.index} {...label.leader} cap="round" />
      ))}

      {layout.labels.map((label) => <g key={label.index}>
        <Marker x={label.marker.x} y={label.marker.y} size={CALLOUT.marker} color={tones[label.index]} backdrop={label.index % 2 === 0 ? tones[label.index] : undefined} />
        <TextLines textLines={label.block.title} x={label.textX} y={label.titleY} anchor={label.anchor} textColor={accentShade(tones[label.index], theme)} />
        <TextLines textLines={label.block.description} x={label.textX} y={label.descriptionY} anchor={label.anchor} textColor={colors.muted} />
      </g>)}

      <TextLines textLines={layout.note} x={0} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}
