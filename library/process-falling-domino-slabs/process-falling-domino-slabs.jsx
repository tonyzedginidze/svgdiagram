import React from "react";
import {
  BADGE_SIZES, Badge, Connector, Surface, TYPE_SCALE, TextLines, accentShade, contrastRatio, evenCeil, mixHex, roundCoordinate, scopedId,
  seriesColors, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Solid 3D domino slab dimensions, parallel extrusion depth vector (up-right so both the lit top bevel and shaded right
// flank stay cleanly visible from 0 to 35 deg), clockwise tilt ceiling, and interior badge/divider/number placement.
const SLAB = Object.freeze({
  width: 84,
  height: 152,
  radius: 13,
  extrudeX: 15,
  extrudeY: -8,
  maxAngle: 35,
  angleCurve: 1.08,
  badge: "md",
  badgeOffsetY: -36,
  dividerY: 4,
  dividerWidth: 44,
  dividerHeight: 3,
  numberOffsetY: 40,
  minGap: 18,
  clearanceSamples: 40,
  strokePad: 1,
});

// Shared horizontal ground rail under the domino pivots with subtle detached rounded end ticks framing the cascade.
const RAIL = Object.freeze({
  lineWidth: 3,
  sidePad: 8,
  tickGap: 10,
  tickLength: 18,
});

// Flat translucent contact shadow ellipses grounded on the rail where each slab meets the floor (omitted on dark).
const SHADOW = Object.freeze({
  flatSpread: 8,
  pivotCoreRx: 18,
  pivotOuterRx: 30,
  coreRy: 2.8,
  outerRy: 4.8,
  coreOpacity: 0.17,
  outerOpacity: 0.08,
  leanShift: 8,
  extrudeShift: 6,
});

// Aligned title and description columns centered directly under each domino's base.
const TEXT = Object.freeze({
  maxWidth: 140,
  titleGap: 4,
  railGap: 18,
  columnGap: 16,
});

// Surface material ratios across front face, sunlit top bevel, shaded right wall, specular front-edge catch line, and
// outer silhouette stroke. Front gradient stops clamp against textOn(tone) so numeral contrast stays >= 4.5:1.
const SHADE = Object.freeze({
  frontLight: 0.14,
  frontShade: 0.08,
  topStart: 0.44,
  topEnd: 0.24,
  topDark: 0.26,
  sideTop: 0.22,
  sideBottom: 0.4,
  sideDark: 0.42,
  catchOpacity: 0.62,
  creaseOpacity: 0.34,
  grooveMix: 0.45,
  grooveOpacity: 0.35,
  dividerOpacity: 0.86,
  edgeDark: 0.26,
});

const DEGREES_TO_RADIANS = Math.PI / 180;
const pointText = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const arcCommand = (radius, sweep, to) => `A${radius} ${radius} 0 0 ${sweep} ${pointText(to)}`;
const shiftPoint = ([x, y], dx, dy) => [x + dx, y + dy];
const offsetPoint = ([cx, cy], [nx, ny], radius) => [cx + nx * radius, cy + ny * radius];

function slabAngle(index, count) {
  if (index === 0 || count <= 1) return 0;
  return Math.round(SLAB.maxAngle * ((index / (count - 1)) ** SLAB.angleCurve));
}

// Exact geometric silhouette of a rounded slab rotated clockwise by angleDeg around its bottom-right fillet circle so
// that the corner rests tangibly on y = 0 while its bottom edge midpoint aligns over colX. Returns watertight SVG paths
// for the full extruded shell, lit top bevel, front face, outer silhouette, specular catch line, and sampled bounds.
function buildSlabGeometry(colX, angleDeg) {
  const { width, height, radius, extrudeX, extrudeY, strokePad } = SLAB;
  const theta = angleDeg * DEGREES_TO_RADIANS;
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);

  const innerW = width - radius * 2;
  const innerH = height - radius * 2;
  const contactX = colX + (innerW / 2) * cos;
  const pivotX = contactX;
  const pivotY = -radius;

  const toWorld = (lx, ly) => [pivotX + lx * cos - ly * sin, pivotY + lx * sin + ly * cos];
  const br = [pivotX, pivotY];
  const bl = toWorld(-innerW, 0);
  const tr = toWorld(0, -innerH);
  const tl = toWorld(-innerW, -innerH);
  const center = toWorld(-innerW / 2, -innerH / 2);

  const nTop = [sin, -cos];
  const nRight = [cos, sin];
  const nBot = [-sin, cos];
  const nLeft = [-cos, -sin];

  const extrudeLength = Math.hypot(extrudeX, extrudeY);
  const nT1 = [extrudeY / extrudeLength, -extrudeX / extrudeLength];
  const nT2 = [-extrudeY / extrudeLength, extrudeX / extrudeLength];
  const nTRMid = [(nTop[0] + nRight[0]) / Math.SQRT2, (nTop[1] + nRight[1]) / Math.SQRT2];

  const pT1 = offsetPoint(tl, nT1, radius);
  const pTLTop = offsetPoint(tl, nTop, radius);
  const pTRTop = offsetPoint(tr, nTop, radius);
  const pTRMid = offsetPoint(tr, nTRMid, radius);
  const pTRRight = offsetPoint(tr, nRight, radius);
  const pBRRight = offsetPoint(br, nRight, radius);
  const pT2 = offsetPoint(br, nT2, radius);
  const pBRBot = offsetPoint(br, nBot, radius);
  const pBLBot = offsetPoint(bl, nBot, radius);
  const pBLLeft = offsetPoint(bl, nLeft, radius);
  const pTLLeft = offsetPoint(tl, nLeft, radius);

  const back = (point) => shiftPoint(point, extrudeX, extrudeY);
  const bT1 = back(pT1);
  const bTLTop = back(pTLTop);
  const bTRTop = back(pTRTop);
  const bTRMid = back(pTRMid);
  const bTRRight = back(pTRRight);
  const bBRRight = back(pBRRight);
  const bT2 = back(pT2);

  const sideWallPath = `M${pointText(pT1)}`
    + `${arcCommand(radius, 1, pTLTop)}L${pointText(pTRTop)}`
    + `${arcCommand(radius, 1, pTRRight)}L${pointText(pBRRight)}`
    + `${arcCommand(radius, 1, pT2)}L${pointText(bT2)}`
    + `${arcCommand(radius, 0, bBRRight)}L${pointText(bTRRight)}`
    + `${arcCommand(radius, 0, bTRTop)}L${pointText(bTLTop)}`
    + `${arcCommand(radius, 0, bT1)}Z`;

  const topBevelPath = `M${pointText(pT1)}`
    + `${arcCommand(radius, 1, pTLTop)}L${pointText(pTRTop)}`
    + `${arcCommand(radius, 1, pTRMid)}L${pointText(bTRMid)}`
    + `${arcCommand(radius, 0, bTRTop)}L${pointText(bTLTop)}`
    + `${arcCommand(radius, 0, bT1)}Z`;

  const frontFacePath = `M${pointText(pTLTop)}L${pointText(pTRTop)}`
    + `${arcCommand(radius, 1, pTRRight)}L${pointText(pBRRight)}`
    + `${arcCommand(radius, 1, pBRBot)}L${pointText(pBLBot)}`
    + `${arcCommand(radius, 1, pBLLeft)}L${pointText(pTLLeft)}`
    + `${arcCommand(radius, 1, pTLTop)}Z`;

  const outerSilhouettePath = `M${pointText(pT2)}`
    + `${arcCommand(radius, 1, pBRBot)}L${pointText(pBLBot)}`
    + `${arcCommand(radius, 1, pBLLeft)}L${pointText(pTLLeft)}`
    + `${arcCommand(radius, 1, pT1)}L${pointText(bT1)}`
    + `${arcCommand(radius, 1, bTLTop)}L${pointText(bTRTop)}`
    + `${arcCommand(radius, 1, bTRRight)}L${pointText(bBRRight)}`
    + `${arcCommand(radius, 1, bT2)}Z`;

  const catchLinePath = `M${pointText(pT1)}`
    + `${arcCommand(radius, 1, pTLTop)}L${pointText(pTRTop)}`
    + `${arcCommand(radius, 1, pTRRight)}L${pointText(pBRRight)}`
    + `${arcCommand(radius, 1, pT2)}`;

  const shoulderCreasePath = `M${pointText(pTRMid)}L${pointText(bTRMid)}`;

  // Contact shadow grounded directly on the rail (y = 0): wide under the upright flat base, focused at the pivot with
  // a subtle lean-direction cast footprint under tilted slabs.
  const leanRatio = angleDeg / SLAB.maxAngle;
  const shadow = angleDeg === 0
    ? {
      outer: { cx: roundCoordinate(colX + SHADOW.extrudeShift), cy: 0, rx: roundCoordinate(width / 2 + SHADOW.flatSpread), ry: SHADOW.outerRy },
      core: { cx: roundCoordinate(colX + SHADOW.extrudeShift * 0.6), cy: 0, rx: roundCoordinate(width / 2 + 2), ry: SHADOW.coreRy },
    }
    : {
      outer: {
        cx: roundCoordinate(contactX + SHADOW.extrudeShift + SHADOW.leanShift * leanRatio),
        cy: 0,
        rx: roundCoordinate(SHADOW.pivotOuterRx + 6 * leanRatio),
        ry: SHADOW.outerRy,
      },
      core: {
        cx: roundCoordinate(contactX + SHADOW.extrudeShift * 0.55),
        cy: 0,
        rx: SHADOW.pivotCoreRx,
        ry: SHADOW.coreRy,
      },
    };

  const frontCircles = [tl, tr, br, bl];
  const backCircles = frontCircles.map(back);
  const allCircles = [...frontCircles, ...backCircles];
  const minX = Math.min(...allCircles.map(([x]) => x - radius - strokePad), shadow.outer.cx - shadow.outer.rx);
  const maxX = Math.max(...allCircles.map(([x]) => x + radius + strokePad), shadow.outer.cx + shadow.outer.rx);
  const minY = Math.min(...allCircles.map(([, y]) => y - radius - strokePad));
  const maxY = Math.max(...allCircles.map(([, y]) => y + radius + strokePad), shadow.outer.cy + shadow.outer.ry);

  return {
    angle: angleDeg,
    colX: roundCoordinate(colX),
    contactX: roundCoordinate(contactX),
    centerX: roundCoordinate(center[0]),
    centerY: roundCoordinate(center[1]),
    frontCircles,
    backCircles,
    sideWallPath,
    topBevelPath,
    frontFacePath,
    outerSilhouettePath,
    catchLinePath,
    shoulderCreasePath,
    shadow,
    minX,
    maxX,
    minY,
    maxY,
  };
}

// Horizontal extent [minX, maxX] of a slab's solid silhouette (front + extruded back) at a given horizontal slice y,
// derived directly from the convex hull of its 8 corner fillet circles.
function slabHorizontalRangeAtY(slab, y) {
  const circles = [...slab.frontCircles, ...slab.backCircles];
  const radius = SLAB.radius + SLAB.strokePad;
  let minX = Infinity;
  let maxX = -Infinity;

  const include = (x) => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
  };

  for (const [cx, cy] of circles) {
    const dy = y - cy;
    if (Math.abs(dy) <= radius) {
      const dx = Math.sqrt(Math.max(0, radius * radius - dy * dy));
      include(cx - dx);
      include(cx + dx);
    }
  }

  for (let i = 0; i < circles.length; i++) {
    for (let j = i + 1; j < circles.length; j++) {
      const [x1, y1] = circles[i];
      const [x2, y2] = circles[j];
      const spanY = y2 - y1;
      if (Math.abs(spanY) < 1e-6) continue;
      const t = (y - y1) / spanY;
      if (t >= 0 && t <= 1) {
        const edgeX = x1 + (x2 - x1) * t;
        const length = Math.hypot(x2 - x1, spanY);
        const reach = (radius * length) / Math.abs(spanY);
        const clamped = Math.min(reach, radius * 2);
        include(edgeX - clamped);
        include(edgeX + clamped);
      }
    }
  }

  return Number.isFinite(minX) ? [minX, maxX] : null;
}

// Minimum uniform column pitch so every pair of consecutive 3D slabs clears horizontally by at least minGap across all heights.
function minimumSlabPitch(angles, minGap) {
  let pitch = SLAB.width + SLAB.extrudeX + minGap;
  for (let index = 0; index < angles.length - 1; index++) {
    const leftSlab = buildSlabGeometry(0, angles[index]);
    const rightSlab = buildSlabGeometry(0, angles[index + 1]);
    const topY = Math.max(leftSlab.minY, rightSlab.minY);
    const bottomY = Math.min(leftSlab.maxY, rightSlab.maxY);
    for (let sample = 0; sample <= SLAB.clearanceSamples; sample++) {
      const y = topY + ((bottomY - topY) * sample) / SLAB.clearanceSamples;
      const leftRange = slabHorizontalRangeAtY(leftSlab, y);
      const rightRange = slabHorizontalRangeAtY(rightSlab, y);
      if (leftRange && rightRange) {
        pitch = Math.max(pitch, leftRange[1] - rightRange[0] + minGap);
      }
    }
  }
  return Math.ceil(pitch);
}

export function layoutDominoProcess({ steps }, measureText, options = {}) {
  const { padding, spacing, textScale } = styleGeometry(options);
  const style = styleText(options);
  const count = steps.length;
  const badgeSize = BADGE_SIZES[SLAB.badge].badgeSize;

  const textMaxWidth = Math.round(TEXT.maxWidth * Math.max(1, textScale));

  const blocks = steps.map((step, index) => {
    const title = wrapLines(step.title, { style: style.title, maxWidth: textMaxWidth, wordCap: Infinity, measureText });
    const description = wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: textMaxWidth, wordCap: Infinity, measureText });
    const number = wrapLines(String(index + 1).padStart(2, "0"), { style: TYPE_SCALE.display, maxWidth: SLAB.width - 12, measureText });
    return {
      title,
      description,
      number,
      width: Math.ceil(Math.max(title.width, description.width)),
      height: title.height + TEXT.titleGap + description.height,
    };
  });

  const angles = steps.map((_, index) => slabAngle(index, count));
  const minSlabGap = SLAB.minGap + spacing * 6;
  const columnGap = TEXT.columnGap + spacing * 6;
  const widestColumn = Math.max(...blocks.map((block) => block.width));
  const pitch = Math.ceil(Math.max(widestColumn + columnGap, minimumSlabPitch(angles, minSlabGap)));

  const railY = roundCoordinate(RAIL.lineWidth / 2);
  const titleY = roundCoordinate(RAIL.lineWidth + TEXT.railGap + spacing * 4);

  const items = steps.map((step, index) => {
    const colX = index * pitch;
    const geometry = buildSlabGeometry(colX, angles[index]);
    const block = blocks[index];
    const descriptionY = roundCoordinate(titleY + block.title.height + TEXT.titleGap);
    return {
      index,
      icon: step.icon,
      ...geometry,
      badgeX: roundCoordinate(geometry.centerX - badgeSize / 2),
      badgeY: roundCoordinate(geometry.centerY + SLAB.badgeOffsetY - badgeSize / 2),
      dividerX: roundCoordinate(geometry.centerX - SLAB.dividerWidth / 2),
      dividerY: roundCoordinate(geometry.centerY + SLAB.dividerY - SLAB.dividerHeight / 2),
      numberY: roundCoordinate(geometry.centerY + SLAB.numberOffsetY - block.number.height / 2),
      number: block.number,
      title: block.title,
      description: block.description,
      titleY,
      descriptionY,
      textLeft: colX - block.width / 2,
      textRight: colX + block.width / 2,
      textBottom: titleY + block.height,
    };
  });

  const tickSpan = RAIL.tickLength + RAIL.tickGap;
  const firstItem = items[0];
  const lastItem = items[count - 1];
  const railStart = roundCoordinate(Math.min(firstItem.minX - RAIL.sidePad, firstItem.textLeft + tickSpan));
  const railEnd = roundCoordinate(Math.max(
    lastItem.contactX + SLAB.radius + SLAB.extrudeX + RAIL.sidePad,
    lastItem.maxX - tickSpan,
    lastItem.textRight - tickSpan,
  ));
  const leftTick = { x1: roundCoordinate(railStart - tickSpan), x2: roundCoordinate(railStart - RAIL.tickGap) };
  const rightTick = { x1: roundCoordinate(railEnd + RAIL.tickGap), x2: roundCoordinate(railEnd + tickSpan) };

  const capReach = RAIL.lineWidth / 2;
  const minX = Math.min(leftTick.x1 - capReach, ...items.map((item) => Math.min(item.minX, item.textLeft)));
  const maxX = Math.max(rightTick.x2 + capReach, ...items.map((item) => Math.max(item.maxX, item.textRight)));
  const minY = Math.min(...items.map((item) => item.minY));
  const maxY = Math.max(railY + capReach, ...items.map((item) => Math.max(item.maxY, item.textBottom)));

  return {
    width: evenCeil(maxX - minX + padding * 2),
    height: evenCeil(maxY - minY + padding * 2),
    shiftX: roundCoordinate(padding - minX),
    shiftY: roundCoordinate(padding - minY),
    rail: { y: railY, start: railStart, end: railEnd, leftTick, rightTick },
    items,
    count,
  };
}

function safeStop(base, toward, amount, ink) {
  let mix = amount;
  while (mix > 0 && contrastRatio(mixHex(base, toward, mix), ink) < 4.5) {
    mix = Math.max(0, roundCoordinate(mix - 0.03));
  }
  return mixHex(base, toward, mix);
}

function LinearGradientDef({ id, stops, x1, y1, x2, y2 }) {
  return <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
    {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
  </linearGradient>;
}

export function DominoProcessBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong;
  const light = dark ? colors.strong : colors.surface;
  const tones = seriesColors(layout.count, { palette: options.palette || colors.palette, theme });
  const edge = dark ? colors.edge : mixHex(colors.edge, ink, SHADE.edgeDark);

  const makeGrad = (prefix, stops, coords) => ({
    id: scopedId(prefix, [coords.x1, coords.y1, coords.x2, coords.y2, ...stops.map(([, color]) => color)]),
    stops,
    coords,
  });

  const paints = layout.items.map((item) => {
    const tone = tones[item.index];
    const faceInk = textOn(tone);
    const frontGrad = makeGrad("domino-front", [
      [0, safeStop(tone, light, SHADE.frontLight, faceInk)],
      [0.52, tone],
      [1, safeStop(tone, ink, SHADE.frontShade, faceInk)],
    ], { x1: "0.14", y1: "0.04", x2: "0.86", y2: "0.96" });
    const topGrad = makeGrad("domino-top", [
      [0, mixHex(tone, light, SHADE.topStart)],
      [1, mixHex(tone, light, SHADE.topEnd)],
    ], { x1: "0", y1: "0", x2: "1", y2: "0.35" });
    const sideGrad = makeGrad("domino-side", [
      [0, mixHex(tone, ink, SHADE.sideTop)],
      [1, mixHex(tone, ink, SHADE.sideBottom)],
    ], { x1: "0", y1: "0", x2: "0.2", y2: "1" });
    return {
      tone,
      faceInk,
      frontFill: dark ? tone : `url(#${frontGrad.id})`,
      topFill: dark ? mixHex(tone, light, SHADE.topDark) : `url(#${topGrad.id})`,
      sideFill: dark ? mixHex(tone, ink, SHADE.sideDark) : `url(#${sideGrad.id})`,
      grooveColor: mixHex(tone, ink, SHADE.grooveMix),
      grads: [frontGrad, topGrad, sideGrad],
    };
  });

  const uniqueGrads = [...new Map(paints.flatMap((paint) => paint.grads).map((grad) => [grad.id, grad])).values()];
  const { rail } = layout;

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} radius={0} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      {!dark && <defs>
        {uniqueGrads.map((grad) => <LinearGradientDef key={grad.id} id={grad.id} stops={grad.stops} {...grad.coords} />)}
      </defs>}

      <Connector x1={rail.leftTick.x1} y1={rail.y} x2={rail.leftTick.x2} y2={rail.y} lineWidth={RAIL.lineWidth} cap="round" />
      <Connector x1={rail.start} y1={rail.y} x2={rail.end} y2={rail.y} lineWidth={RAIL.lineWidth} cap="round" />
      <Connector x1={rail.rightTick.x1} y1={rail.y} x2={rail.rightTick.x2} y2={rail.y} lineWidth={RAIL.lineWidth} cap="round" />

      {!dark && layout.items.map((item) => <g key={`shadow-${item.index}`}>
        <ellipse {...item.shadow.outer} fill={ink} fillOpacity={SHADOW.outerOpacity} />
        <ellipse {...item.shadow.core} fill={ink} fillOpacity={SHADOW.coreOpacity} />
      </g>)}

      {layout.items.map((item) => {
        const paint = paints[item.index];
        const rotate = item.angle ? `rotate(${item.angle} ${item.centerX} ${item.centerY})` : undefined;
        return <g key={item.index}>
          <path d={item.sideWallPath} fill={paint.sideFill} />
          <path d={item.topBevelPath} fill={paint.topFill} />
          <path d={item.frontFacePath} fill={paint.frontFill} />
          {!dark && <g>
            <path d={item.catchLinePath} fill="none" stroke={light} strokeOpacity={SHADE.catchOpacity} strokeWidth={1.25} strokeLinecap="round" strokeLinejoin="round" />
            <path d={item.shoulderCreasePath} fill="none" stroke={light} strokeOpacity={SHADE.creaseOpacity} strokeWidth={1} strokeLinecap="round" />
          </g>}
          <path d={item.outerSilhouettePath} fill="none" stroke={edge} strokeWidth={1} strokeLinejoin="round" />

          <g transform={rotate}>
            <Badge icon={item.icon} size={SLAB.badge} x={item.badgeX} y={item.badgeY} radius="full" color={paint.tone} />
            {!dark && <line
              x1={item.dividerX + 1}
              y1={roundCoordinate(item.dividerY - 0.8)}
              x2={roundCoordinate(item.dividerX + SLAB.dividerWidth - 1)}
              y2={roundCoordinate(item.dividerY - 0.8)}
              stroke={paint.grooveColor}
              strokeOpacity={SHADE.grooveOpacity}
              strokeWidth={1}
              strokeLinecap="round"
            />}
            <rect
              x={item.dividerX}
              y={item.dividerY}
              width={SLAB.dividerWidth}
              height={SLAB.dividerHeight}
              rx={SLAB.dividerHeight / 2}
              ry={SLAB.dividerHeight / 2}
              fill={paint.faceInk}
              fillOpacity={SHADE.dividerOpacity}
            />
            <TextLines textLines={item.number} x={item.centerX} y={item.numberY} anchor="middle" textColor={paint.faceInk} />
          </g>
        </g>;
      })}

      {layout.items.map((item) => {
        const tone = paints[item.index].tone;
        return <g key={`label-${item.index}`}>
          <TextLines textLines={item.title} x={item.colX} y={item.titleY} anchor="middle" textColor={accentShade(tone, theme)} />
          <TextLines textLines={item.description} x={item.colX} y={item.descriptionY} anchor="middle" textColor={colors.muted} />
        </g>;
      })}
    </g>
  </g>;
}
