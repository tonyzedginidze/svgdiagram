import React from "react";
import {
  BADGE_SIZES, Badge, Connector, Marker, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, markerExtent, mixHex, offsetBand, paletteColor, roundCoordinate,
  scopedId, seriesColors, smoothPath, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Four heart-shaped leaflets radiate diagonally from the central calyx, clockwise from top-left (degrees clockwise from
// 12 o'clock). Each leaflet starts at length px and grows by grow px if a wide optional center capsule needs more room.
const LEAF = Object.freeze({
  length: 152, maxLength: 224, grow: 8, angles: Object.freeze([-45, 45, 135, -135]),
  badgeAlong: 0.55, cleftClear: 18, markerT: 0.5, outline: 1, samples: 24,
});
// Normalized cubic Bezier control points for the +n half of one heart-shaped leaflet, in local (along, across) units:
// root -> widest shoulder (p1) -> lush lobe crest (p2) -> apical heart cleft (p3). The -n half mirrors across n = 0.
const HEART = Object.freeze({
  root: Object.freeze([0.04, 0]),
  c1a: Object.freeze([0.24, 0.14]),
  c1b: Object.freeze([0.54, 0.5]),
  p1: Object.freeze([0.78, 0.5]),
  c2a: Object.freeze([0.98, 0.5]),
  c2b: Object.freeze([1.1, 0.38]),
  p2: Object.freeze([1.06, 0.24]),
  c3a: Object.freeze([1.02, 0.1]),
  c3b: Object.freeze([0.94, 0.03]),
  p3: Object.freeze([0.85, 0]),
  rimScale: 0.945,
  rimPivot: 0.54,
});
// Central tapered midrib, subtle crease beside it, three pairs of curving lateral veins, and a sunlit inner edge rim.
const VEIN = Object.freeze({
  midribStart: 0.07, midribEnd: 0.8, baseHalf: 2.1, tipHalf: 0.55, midribOpacity: 0.42, darkMidribOpacity: 0.26,
  creaseWidth: 0.9, creaseOpacity: 0.11,
  laterals: Object.freeze([
    Object.freeze({ root: 0.24, ctrl: [0.37, 0.14], tip: [0.47, 0.28] }),
    Object.freeze({ root: 0.42, ctrl: [0.57, 0.19], tip: [0.69, 0.36] }),
    Object.freeze({ root: 0.6, ctrl: [0.74, 0.17], tip: [0.87, 0.31] }),
  ]),
  lateralWidth: 1, lateralOpacity: 0.28, darkLateralOpacity: 0.18,
  rimWidth: 1.2, rimOpacity: 0.28,
});
// Shared upper-left light: base-to-tip gradient, two-half fold shading across the midrib, and a quiet flat drop shadow.
const LIGHT = Object.freeze({
  direction: Object.freeze([-0.6, -0.8]),
  base: 0.18, tip: 0.24, lit: 0.11, shade: 0.11, darkLit: 0.07, darkShade: 0.14,
  shadowX: 3, shadowY: 4, shadow: 0.075,
});
// Curved tapering stem emerging straight down between the bottom leaves before sweeping left to a cut botanical base,
// grounded by a quiet contact shadow ellipse beneath the clover and stem foot.
const STEM = Object.freeze({
  c1: Object.freeze([0.01, 0.62]), c2: Object.freeze([-0.04, 1.18]), end: Object.freeze([-0.56, 1.42]),
  samples: 32, topHalf: 4.5, waistHalf: 3.6, endHalf: 5.4, ridgeShare: 0.45, ridgeWidth: 1.4,
  shadowCx: -0.18, shadowCy: 1.44, shadowRx: 0.58, shadowRy: 0.075, shadowOpacity: 0.065,
});
// Small circular calyx uniting the four petioles behind or in place of the optional center goal capsule.
const CALYX = Object.freeze({ radius: 10.5, innerRadius: 5.5, highlightOffset: -2.2 });
// Optional centered hub capsule sized from measured wrapped text, guaranteed to clear all four leaf badges.
const CENTER = Object.freeze({ maxWidth: 112, wordCap: 216, paddingX: 14, paddingY: 7, badgeClear: 14, borderWidth: 1.5 });
// Circular icon badge centered inside the widest body of each heart leaflet.
const BADGE = Object.freeze({ size: "md" });
// Callout columns left and right of the clover, connected from outer flank markers with clean leaders.
const LINK = Object.freeze({ text: 204, wordCap: 320, gap: 42, textGap: 10, rowGap: 20, titleGap: 3, line: 1.5, elbowRadius: 6, marker: "sm" });

const radians = (degrees) => (degrees * Math.PI) / 180;
const formatPoint = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const pathOf = (points, closed = true) => `M${points.map(formatPoint).join("L")}${closed ? "Z" : ""}`;

function cubicPoint(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return [
    u ** 3 * p0[0] + 3 * u ** 2 * t * p1[0] + 3 * u * t ** 2 * p2[0] + t ** 3 * p3[0],
    u ** 3 * p0[1] + 3 * u ** 2 * t * p1[1] + 3 * u * t ** 2 * p2[1] + t ** 3 * p3[1],
  ];
}

function cubicPath(start, segments, closed = false) {
  const body = segments.map(([c1, c2, end]) => `C${formatPoint(c1)} ${formatPoint(c2)} ${formatPoint(end)}`).join("");
  return `M${formatPoint(start)}${body}${closed ? "Z" : ""}`;
}

function boxCircleClearance([cx, cy], radius, halfW, halfH) {
  const nx = Math.max(-halfW, Math.min(halfW, cx));
  const ny = Math.max(-halfH, Math.min(halfH, cy));
  return Math.hypot(cx - nx, cy - ny) - radius;
}

function solveLeafLength(badgeRadius, centerBox) {
  for (let length = LEAF.length; length <= LEAF.maxLength; length += LEAF.grow) {
    const cleftRoom = (HEART.p3[0] - LEAF.badgeAlong) * length - badgeRadius;
    if (cleftRoom < LEAF.cleftClear) continue;
    if (!centerBox) return length;
    const halfW = centerBox.width / 2, halfH = centerBox.height / 2;
    const clearsAll = LEAF.angles.every((degrees) => {
      const angle = radians(degrees), reach = LEAF.badgeAlong * length;
      const point = [Math.sin(angle) * reach, -Math.cos(angle) * reach];
      return boxCircleClearance(point, badgeRadius, halfW, halfH) >= CENTER.badgeClear;
    });
    if (clearsAll) return length;
  }
  throw new Error("Four-leaf clover cannot clear the center label from all four leaf badges");
}

function buildLeaf(degrees, length, index) {
  const angle = radians(degrees);
  const dir = [Math.sin(angle), -Math.cos(angle)];
  const perp = [Math.cos(angle), Math.sin(angle)];
  const toPage = ([s, n]) => [
    (s * dir[0] + n * perp[0]) * length,
    (s * dir[1] + n * perp[1]) * length,
  ];
  const halfPoints = (sign) => ({
    root: toPage([HEART.root[0], 0]),
    c1a: toPage([HEART.c1a[0], sign * HEART.c1a[1]]),
    c1b: toPage([HEART.c1b[0], sign * HEART.c1b[1]]),
    p1: toPage([HEART.p1[0], sign * HEART.p1[1]]),
    c2a: toPage([HEART.c2a[0], sign * HEART.c2a[1]]),
    c2b: toPage([HEART.c2b[0], sign * HEART.c2b[1]]),
    p2: toPage([HEART.p2[0], sign * HEART.p2[1]]),
    c3a: toPage([HEART.c3a[0], sign * HEART.c3a[1]]),
    c3b: toPage([HEART.c3b[0], sign * HEART.c3b[1]]),
    p3: toPage([HEART.p3[0], 0]),
  });
  const plus = halfPoints(1), minus = halfPoints(-1);
  const plusLit = perp[0] * LIGHT.direction[0] + perp[1] * LIGHT.direction[1] > 0;
  const litSign = plusLit ? 1 : -1;
  const rimPoint = ([s, n]) => toPage([
    HEART.rimPivot + (s - HEART.rimPivot) * HEART.rimScale,
    litSign * n * HEART.rimScale,
  ]);

  // Outward-facing lobe holds the callout marker at the widest outer shoulder curve facing its side column.
  const side = dir[0] < 0 ? -1 : 1;
  const outerSign = perp[0] * side > 0 ? 1 : -1;
  const outer = outerSign > 0 ? plus : minus;
  const marker = cubicPoint(outer.p1, outer.c2a, outer.c2b, outer.p2, LEAF.markerT);

  // Sample every Bezier curve segment for exact bounds without approximation gaps.
  const sampled = [plus, minus].flatMap((half) => [
    [half.root, half.c1a, half.c1b, half.p1],
    [half.p1, half.c2a, half.c2b, half.p2],
    [half.p2, half.c3a, half.c3b, half.p3],
  ].flatMap(([a, b, c, d]) => Array.from({ length: LEAF.samples + 1 }, (_, step) => cubicPoint(a, b, c, d, step / LEAF.samples))));

  const midribStart = toPage([VEIN.midribStart, 0]), midribEnd = toPage([VEIN.midribEnd, 0]);
  const midribBand = offsetBand([midribStart, midribEnd], [VEIN.baseHalf, VEIN.tipHalf]).points;
  const creaseShift = -litSign * (VEIN.baseHalf * 0.45);
  const crease = [
    [midribStart[0] + perp[0] * creaseShift, midribStart[1] + perp[1] * creaseShift],
    [midribEnd[0] + perp[0] * creaseShift * 0.5, midribEnd[1] + perp[1] * creaseShift * 0.5],
  ];
  const laterals = VEIN.laterals.flatMap(({ root, ctrl, tip }) => [-1, 1].map((sign) => [
    toPage([root, 0]),
    toPage([ctrl[0], sign * ctrl[1]]),
    toPage([tip[0], sign * tip[1]]),
  ]));

  return {
    index, side, plus, minus, plusLit, marker, sampled,
    root: plus.root, tip: toPage([1.06, 0]), badge: toPage([LEAF.badgeAlong, 0]),
    rim: {
      start: rimPoint(cubicPoint(HEART.root, HEART.c1a, HEART.c1b, HEART.p1, 0.35)),
      c1a: rimPoint([0.46, 0.39]),
      c1b: rimPoint(HEART.c1b),
      p1: rimPoint(HEART.p1),
      c2a: rimPoint(HEART.c2a),
      c2b: rimPoint(HEART.c2b),
      p2: rimPoint(HEART.p2),
    },
    midribBand, crease, laterals,
  };
}

function buildStem(length) {
  const p0 = [0, 0];
  const c1 = [STEM.c1[0] * length, STEM.c1[1] * length];
  const c2 = [STEM.c2[0] * length, STEM.c2[1] * length];
  const end = [STEM.end[0] * length, STEM.end[1] * length];
  const centerline = Array.from({ length: STEM.samples + 1 }, (_, index) => cubicPoint(p0, c1, c2, end, index / STEM.samples));
  const halfWidths = centerline.map((_, index) => {
    const t = index / STEM.samples;
    if (t < 0.45) return STEM.topHalf + ((STEM.waistHalf - STEM.topHalf) * t) / 0.45;
    return STEM.waistHalf + ((STEM.endHalf - STEM.waistHalf) * (t - 0.45)) / 0.55;
  });
  const band = offsetBand(centerline, halfWidths);
  // As the stem travels down and left, the right side of the traveller faces upper-left (sunlit).
  const ridge = offsetBand(centerline.slice(2, -1), halfWidths.slice(2, -1).map((h) => h * STEM.ridgeShare)).right;
  const tail = centerline.at(-1), prev = centerline.at(-2);
  const angle = Math.atan2(tail[1] - prev[1], tail[0] - prev[0]) * (180 / Math.PI);
  const shadow = {
    cx: STEM.shadowCx * length, cy: STEM.shadowCy * length,
    rx: STEM.shadowRx * length, ry: STEM.shadowRy * length,
  };
  return { start: p0, end: tail, angle, outline: band.points, ridge, shadow };
}

export function layoutClover({ pillars, center }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[BADGE.size].badgeSize, badgeRadius = badgeSize / 2;
  const markerReach = markerExtent(LINK.marker);

  const centerLines = center ? wrapLines(center, { style: TYPE_SCALE.smallStrong, maxWidth: CENTER.maxWidth, wordCap: CENTER.wordCap, measureText }) : null;
  const centerBox = centerLines ? {
    lines: centerLines,
    width: Math.ceil(centerLines.width + CENTER.paddingX * 2),
    height: Math.ceil(centerLines.height + CENTER.paddingY * 2),
  } : null;

  const length = solveLeafLength(badgeRadius, centerBox);
  const leaves = LEAF.angles.map((degrees, index) => buildLeaf(degrees, length, index));
  const stem = buildStem(length);

  const cloverXs = leaves.flatMap((leaf) => leaf.sampled.map(([x]) => x));
  const cloverLeft = Math.min(...cloverXs), cloverRight = Math.max(...cloverXs);

  const blocks = pillars.map((pillar) => {
    const title = wrapLines(pillar.title, { style: style.title, maxWidth: LINK.text, wordCap: LINK.wordCap, measureText });
    const description = wrapLines(pillar.description, { style: TYPE_SCALE.small, maxWidth: LINK.text, wordCap: LINK.wordCap, measureText });
    return {
      title, description,
      width: Math.ceil(Math.max(title.width, description.width)),
      height: title.height + LINK.titleGap + description.height,
      lead: title.style.lineSpacing / 2,
    };
  });

  const links = [-1, 1].flatMap((side) => {
    const members = leaves.filter((leaf) => leaf.side === side).sort((a, b) => a.marker[1] - b.marker[1]);
    const tops = spreadLabels(
      members.map((leaf) => ({ center: leaf.marker[1] - blocks[leaf.index].lead + blocks[leaf.index].height / 2, height: blocks[leaf.index].height })),
      { top: -Infinity, gap: LINK.rowGap },
    );
    const edge = side < 0 ? cloverLeft : cloverRight;
    const textX = edge + side * LINK.gap;
    return members.map((leaf, position) => {
      const block = blocks[leaf.index], titleY = tops[position], lineY = titleY + block.lead;
      const startX = leaf.marker[0] + side * markerReach;
      const endX = textX - side * LINK.textGap;
      return {
        index: leaf.index, side, block, titleY, textX, lineY,
        anchor: side < 0 ? "end" : "start",
        start: [startX, leaf.marker[1]],
        end: [endX, lineY],
        bent: Math.abs(lineY - leaf.marker[1]) >= 1,
        extent: textX + side * block.width,
      };
    });
  });

  const allXs = [
    ...cloverXs,
    ...cloverXs.map((x) => x + LIGHT.shadowX),
    ...stem.outline.map(([x]) => x),
    stem.end[0] - STEM.endHalf, stem.end[0] + STEM.endHalf,
    stem.shadow.cx - stem.shadow.rx, stem.shadow.cx + stem.shadow.rx,
    ...leaves.flatMap((leaf) => [leaf.marker[0] - markerReach, leaf.marker[0] + markerReach]),
    ...links.map((link) => link.extent),
    ...(centerBox ? [-centerBox.width / 2, centerBox.width / 2] : [-CALYX.radius, CALYX.radius]),
  ];
  const allYs = [
    ...leaves.flatMap((leaf) => leaf.sampled.flatMap(([, y]) => [y, y + LIGHT.shadowY])),
    ...stem.outline.map(([, y]) => y),
    stem.end[1] + STEM.endHalf + LIGHT.shadowY,
    stem.shadow.cy + stem.shadow.ry,
    ...leaves.flatMap((leaf) => [leaf.marker[1] - markerReach, leaf.marker[1] + markerReach]),
    ...links.flatMap((link) => [link.titleY, link.titleY + link.block.height]),
    ...(centerBox ? [-centerBox.height / 2, centerBox.height / 2] : [-CALYX.radius, CALYX.radius]),
  ];

  const minX = Math.min(...allXs), maxX = Math.max(...allXs);
  const minY = Math.min(...allYs), maxY = Math.max(...allYs);
  const dx = roundCoordinate(padding - minX), dy = roundCoordinate(padding - minY);
  const move = ([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)];

  const serializeLeaf = (leaf) => {
    const shiftHalf = (half) => Object.fromEntries(Object.entries(half).map(([key, point]) => [key, move(point)]));
    const plus = shiftHalf(leaf.plus), minus = shiftHalf(leaf.minus);
    const outline = cubicPath(plus.root, [
      [plus.c1a, plus.c1b, plus.p1],
      [plus.c2a, plus.c2b, plus.p2],
      [plus.c3a, plus.c3b, plus.p3],
      [minus.c3b, minus.c3a, minus.p2],
      [minus.c2b, minus.c2a, minus.p1],
      [minus.c1b, minus.c1a, minus.root],
    ], true);
    const halfPath = (half) => `${cubicPath(half.root, [[half.c1a, half.c1b, half.p1], [half.c2a, half.c2b, half.p2], [half.c3a, half.c3b, half.p3]])}L${formatPoint(half.root)}Z`;
    const litHalf = halfPath(leaf.plusLit ? plus : minus);
    const shadedHalf = halfPath(leaf.plusLit ? minus : plus);
    const rim = shiftHalf(leaf.rim);
    const rimPath = cubicPath(rim.start, [[rim.c1a, rim.c1b, rim.p1], [rim.c2a, rim.c2b, rim.p2]]);
    const badgeCenter = move(leaf.badge);
    return {
      index: leaf.index, outline, litHalf, shadedHalf, rimPath,
      root: move(leaf.root), tip: move(leaf.tip), marker: move(leaf.marker),
      badgeX: roundCoordinate(badgeCenter[0] - badgeRadius),
      badgeY: roundCoordinate(badgeCenter[1] - badgeRadius),
      midrib: pathOf(leaf.midribBand.map(move)),
      crease: `M${formatPoint(move(leaf.crease[0]))}L${formatPoint(move(leaf.crease[1]))}`,
      laterals: leaf.laterals.map(([a, b, c]) => `M${formatPoint(move(a))}Q${formatPoint(move(b))} ${formatPoint(move(c))}`),
      icon: pillars[leaf.index].icon,
    };
  };

  const shiftedCenter = centerBox ? {
    lines: centerBox.lines,
    width: centerBox.width,
    height: centerBox.height,
    x: roundCoordinate(dx - centerBox.width / 2),
    y: roundCoordinate(dy - centerBox.height / 2),
    textX: dx,
    textY: roundCoordinate(dy - centerBox.lines.height / 2),
  } : null;

  return {
    width: evenCeil(maxX + dx + padding),
    height: evenCeil(maxY + dy + padding),
    origin: [dx, dy],
    leaves: leaves.map(serializeLeaf),
    stem: {
      start: move(stem.start),
      end: move(stem.end),
      angle: roundCoordinate(stem.angle),
      outline: pathOf(stem.outline.map(move)),
      ridge: smoothPath(stem.ridge.map(move)),
      shadow: {
        cx: roundCoordinate(stem.shadow.cx + dx),
        cy: roundCoordinate(stem.shadow.cy + dy),
        rx: roundCoordinate(stem.shadow.rx),
        ry: roundCoordinate(stem.shadow.ry),
      },
    },
    center: shiftedCenter,
    links: links.map((link) => ({
      ...link,
      start: move(link.start),
      end: move(link.end),
      titleY: roundCoordinate(link.titleY + dy),
      textX: roundCoordinate(link.textX + dx),
    })),
  };
}

function CloverLeaf({ leaf, tone, dark, ink, light }) {
  const gradient = scopedId("clover-leaf", [tone, ...leaf.root, ...leaf.tip]);
  return (
    <g>
      {!dark && (
        <defs>
          <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1={leaf.root[0]} y1={leaf.root[1]} x2={leaf.tip[0]} y2={leaf.tip[1]}>
            <stop offset="0" stopColor={mixHex(tone, ink, LIGHT.base)} />
            <stop offset="0.45" stopColor={tone} />
            <stop offset="1" stopColor={mixHex(tone, light, LIGHT.tip)} />
          </linearGradient>
        </defs>
      )}
      {!dark && <path d={leaf.outline} transform={`translate(${LIGHT.shadowX} ${LIGHT.shadowY})`} fill={ink} fillOpacity={LIGHT.shadow} />}
      <path d={leaf.outline} fill={dark ? tone : `url(#${gradient})`} />
      <path d={leaf.litHalf} fill={light} fillOpacity={dark ? LIGHT.darkLit : LIGHT.lit} />
      <path d={leaf.shadedHalf} fill={ink} fillOpacity={dark ? LIGHT.darkShade : LIGHT.shade} />
      {!dark && <path d={leaf.rimPath} fill="none" stroke={light} strokeOpacity={VEIN.rimOpacity} strokeWidth={VEIN.rimWidth} strokeLinecap="round" />}
      {leaf.laterals.map((vein, index) => (
        <path key={index} d={vein} fill="none" stroke={light} strokeOpacity={dark ? VEIN.darkLateralOpacity : VEIN.lateralOpacity} strokeWidth={VEIN.lateralWidth} strokeLinecap="round" />
      ))}
      <path d={leaf.midrib} fill={light} fillOpacity={dark ? VEIN.darkMidribOpacity : VEIN.midribOpacity} />
      <path d={leaf.crease} fill="none" stroke={ink} strokeOpacity={VEIN.creaseOpacity} strokeWidth={VEIN.creaseWidth} strokeLinecap="round" />
      <path d={leaf.outline} fill="none" stroke={mixHex(tone, ink, 0.28)} strokeWidth={LEAF.outline} strokeLinejoin="round" />
    </g>
  );
}

function CloverStem({ stem, tone, dark, ink, light }) {
  const gradient = scopedId("clover-stem", [tone, ...stem.start, ...stem.end]);
  const outlineColor = mixHex(tone, ink, 0.34);
  return (
    <g>
      {!dark && (
        <defs>
          <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1={stem.start[0]} y1={stem.start[1]} x2={stem.end[0]} y2={stem.end[1]}>
            <stop offset="0" stopColor={mixHex(tone, ink, 0.26)} />
            <stop offset="0.55" stopColor={tone} />
            <stop offset="1" stopColor={mixHex(tone, light, 0.14)} />
          </linearGradient>
        </defs>
      )}
      {!dark && <ellipse cx={stem.shadow.cx} cy={stem.shadow.cy} rx={stem.shadow.rx} ry={stem.shadow.ry} fill={ink} fillOpacity={STEM.shadowOpacity} />}
      {!dark && (
        <g transform={`translate(${LIGHT.shadowX} ${LIGHT.shadowY})`}>
          <path d={stem.outline} fill={ink} fillOpacity={LIGHT.shadow} />
          <circle cx={stem.end[0]} cy={stem.end[1]} r={STEM.endHalf} fill={ink} fillOpacity={LIGHT.shadow} />
        </g>
      )}
      <path d={stem.outline} fill={dark ? tone : `url(#${gradient})`} stroke={outlineColor} strokeWidth={LEAF.outline} strokeLinejoin="round" />
      <circle cx={stem.end[0]} cy={stem.end[1]} r={STEM.endHalf} fill={dark ? tone : mixHex(tone, light, 0.12)} stroke={outlineColor} strokeWidth={LEAF.outline} />
      {!dark && <path d={stem.ridge} fill="none" stroke={mixHex(tone, light, 0.45)} strokeOpacity={0.55} strokeWidth={STEM.ridgeWidth} strokeLinecap="round" />}
      <ellipse
        cx={stem.end[0]} cy={stem.end[1]} rx={roundCoordinate(STEM.endHalf * 0.42)} ry={roundCoordinate(STEM.endHalf * 0.72)}
        transform={`rotate(${stem.angle} ${stem.end[0]} ${stem.end[1]})`}
        fill={mixHex(tone, light, dark ? 0.22 : 0.38)}
      />
    </g>
  );
}

export function CloverBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong, light = dark ? colors.strong : colors.surface;
  const tones = seriesColors(layout.leaves.length, { palette: options.palette || colors.palette, theme });
  const stemTone = mixHex(paletteColor("emerald"), colors.muted, 0.28);
  const [ox, oy] = layout.origin;

  return (
    <g>
      <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} radius={0} />
      <CloverStem stem={layout.stem} tone={stemTone} dark={dark} ink={ink} light={light} />
      {layout.leaves.map((leaf) => (
        <CloverLeaf key={leaf.index} leaf={leaf} tone={tones[leaf.index]} dark={dark} ink={ink} light={light} />
      ))}
      {layout.links.map((link) => {
        const tone = tones[link.index];
        return link.bent ? (
          <Connector
            key={link.index} route="elbow" orientation="horizontal" radius={LINK.elbowRadius}
            x1={link.start[0]} y1={link.start[1]} x2={link.end[0]} y2={link.end[1]}
            color={tone} lineWidth={LINK.line} cap="round"
          />
        ) : (
          <Connector
            key={link.index}
            x1={link.start[0]} y1={link.start[1]} x2={link.end[0]} y2={link.end[1]}
            color={tone} lineWidth={LINK.line} cap="round"
          />
        );
      })}
      {layout.leaves.map((leaf) => {
        const tone = tones[leaf.index];
        return (
          <g key={leaf.index}>
            <Marker x={leaf.marker[0]} y={leaf.marker[1]} size={LINK.marker} color={tone} />
            <Badge icon={leaf.icon} size={BADGE.size} x={leaf.badgeX} y={leaf.badgeY} radius="full" color={tone} />
          </g>
        );
      })}
      <g>
        <circle cx={ox} cy={oy} r={CALYX.radius} fill={mixHex(stemTone, ink, dark ? 0.12 : 0.16)} stroke={mixHex(stemTone, ink, 0.34)} strokeWidth={LEAF.outline} />
        <circle cx={ox} cy={oy} r={CALYX.innerRadius} fill={mixHex(stemTone, light, 0.24)} />
        {!dark && <circle cx={roundCoordinate(ox + CALYX.highlightOffset)} cy={roundCoordinate(oy + CALYX.highlightOffset)} r={2.2} fill={light} fillOpacity={0.55} />}
      </g>
      {layout.center && (
        <g>
          <Surface
            x={layout.center.x} y={layout.center.y} width={layout.center.width} height={layout.center.height}
            radius="full" fill={colors.surface} border={colors.edge} borderWidth={CENTER.borderWidth}
            finish="flat" lift={dark ? false : "sm"}
          />
          <TextLines textLines={layout.center.lines} x={layout.center.textX} y={layout.center.textY} anchor="middle" textColor={colors.strong} />
        </g>
      )}
      {layout.links.map((link) => {
        const tone = tones[link.index];
        return (
          <g key={link.index}>
            <TextLines textLines={link.block.title} x={link.textX} y={link.titleY} anchor={link.anchor} textColor={accentShade(tone, theme)} />
            <TextLines
              textLines={link.block.description}
              x={link.textX} y={roundCoordinate(link.titleY + link.block.title.height + LINK.titleGap)}
              anchor={link.anchor} textColor={colors.muted}
            />
          </g>
        );
      })}
    </g>
  );
}
