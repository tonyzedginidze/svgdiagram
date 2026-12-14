import React from "react";
import {
  Connector,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Marker,
  Pill,
  StableIcon,
  TYPE_SCALE,
  TextLines,
  accentPaint,
  centeredBaseline,
  evenCeil,
  measurePill,
  mixHex,
  roundCoordinate,
  roundedPolygonPath,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// Camera-shutter aperture wheel: outer circle, inner regular N-gon, parallel gutters, and blade marks.
const APERTURE = Object.freeze({
  outerR: 162,
  innerR: 72,
  halfGutter: 5.5,
  cornerR: 12,
  hubInset: 10,
  hubCornerR: 12,
  hubIconSize: 28,
  hubGap: 6,
  bladeIconSize: 28,
  bladeNumSize: 15,
});

// Flanking callout columns and horizontal leaders.
const CALLOUT = Object.freeze({
  baseWidth: 214,
  rowGap: 20,
  titleGap: 4,
  pillGap: 8,
  wheelGap: 36,
  leaderGap: 8,
  padX: 16,
  padY: 16,
});

// Intersect two lines: P1 + t*U1 and P2 + s*U2.
function intersectLines(p1, u1, p2, u2) {
  const det = u1[0] * u2[1] - u1[1] * u2[0];
  const dx = p2[0] - p1[0];
  const dy = p2[1] - p1[1];
  const t = (dx * u2[1] - dy * u2[0]) / det;
  return [p1[0] + t * u1[0], p1[1] + t * u1[1]];
}

// Forward intersection of ray P + t*U (unit vector U) with circle centered at C of radius R.
function intersectRayCircle(p, u, c, r) {
  const dx = p[0] - c[0];
  const dy = p[1] - c[1];
  const b = dx * u[0] + dy * u[1];
  const cc = dx * dx + dy * dy - r * r;
  const disc = Math.max(0, b * b - cc);
  const t = -b + Math.sqrt(disc);
  return [p[0] + t * u[0], p[1] + t * u[1]];
}

// Build one camera-shutter aperture blade path and optical mark anchors.
function buildApertureBlade(k, n, cx, cy) {
  const step = (2 * Math.PI) / n;
  // Regular N-gon vertices clockwise from 12 o'clock (-pi/2).
  const vertex = (idx) => {
    const a = -Math.PI / 2 + ((idx % n) + n) % n * step;
    return [cx + APERTURE.innerR * Math.cos(a), cy + APERTURE.innerR * Math.sin(a)];
  };

  // Edge e(i): from V[i] to V[i+1], unit direction u, outward normal nOut (away from center).
  const edge = (idx) => {
    const a = vertex(idx);
    const b = vertex(idx + 1);
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    const u = [dx / len, dy / len];
    const nOut = [u[1], -u[0]];
    return { a, b, u, nOut };
  };

  const eTrail = edge(k - 1);
  const eLead = edge(k - 2);
  const g = APERTURE.halfGutter;

  // Trailing edge line (closer to center): eTrail shifted outward by +g.
  const tPt = [eTrail.a[0] + g * eTrail.nOut[0], eTrail.a[1] + g * eTrail.nOut[1]];
  // Leading edge line (separating from blade k-1): eLead shifted inward by -g.
  const lPt = [eLead.a[0] - g * eLead.nOut[0], eLead.a[1] - g * eLead.nOut[1]];

  const pIn = intersectLines(tPt, eTrail.u, lPt, eLead.u);
  const pLeft = intersectRayCircle(pIn, eLead.u, [cx, cy], APERTURE.outerR);
  const pRight = intersectRayCircle(pIn, eTrail.u, [cx, cy], APERTURE.outerR);

  // Corner rounding along straight edges and outer circle arc.
  const cr = APERTURE.cornerR;
  const pInFromTrail = [pIn[0] + eTrail.u[0] * cr, pIn[1] + eTrail.u[1] * cr];
  const pInToLead = [pIn[0] + eLead.u[0] * cr, pIn[1] + eLead.u[1] * cr];

  const pLeftBefore = [pLeft[0] - eLead.u[0] * cr, pLeft[1] - eLead.u[1] * cr];
  const pRightBefore = [pRight[0] - eTrail.u[0] * cr, pRight[1] - eTrail.u[1] * cr];

  // Angular offset along outer circle corresponding to arc length cr.
  const dAng = cr / APERTURE.outerR;
  const angLeft = Math.atan2(pLeft[1] - cy, pLeft[0] - cx);
  const angRight = Math.atan2(pRight[1] - cy, pRight[0] - cx);
  const arcStartAng = angLeft + dAng;
  const arcEndAng = angRight - dAng;

  const pLeftArc = [cx + APERTURE.outerR * Math.cos(arcStartAng), cy + APERTURE.outerR * Math.sin(arcStartAng)];
  const pRightArc = [cx + APERTURE.outerR * Math.cos(arcEndAng), cy + APERTURE.outerR * Math.sin(arcEndAng)];

  const R = APERTURE.outerR;
  const d = [
    `M ${roundCoordinate(pInToLead[0])} ${roundCoordinate(pInToLead[1])}`,
    `L ${roundCoordinate(pLeftBefore[0])} ${roundCoordinate(pLeftBefore[1])}`,
    `Q ${roundCoordinate(pLeft[0])} ${roundCoordinate(pLeft[1])} ${roundCoordinate(pLeftArc[0])} ${roundCoordinate(pLeftArc[1])}`,
    `A ${R} ${R} 0 0 1 ${roundCoordinate(pRightArc[0])} ${roundCoordinate(pRightArc[1])}`,
    `Q ${roundCoordinate(pRight[0])} ${roundCoordinate(pRight[1])} ${roundCoordinate(pRightBefore[0])} ${roundCoordinate(pRightBefore[1])}`,
    `L ${roundCoordinate(pInFromTrail[0])} ${roundCoordinate(pInFromTrail[1])}`,
    `Q ${roundCoordinate(pIn[0])} ${roundCoordinate(pIn[1])} ${roundCoordinate(pInToLead[0])} ${roundCoordinate(pInToLead[1])}`,
    "Z",
  ].join(" ");

  // Subtle specular rim along the outer arc.
  const rimR = R - 1.5;
  const rimStart = [cx + rimR * Math.cos(arcStartAng + 0.04), cy + rimR * Math.sin(arcStartAng + 0.04)];
  const rimEnd = [cx + rimR * Math.cos(arcEndAng - 0.04), cy + rimR * Math.sin(arcEndAng - 0.04)];
  const rimD = `M ${roundCoordinate(rimStart[0])} ${roundCoordinate(rimStart[1])} A ${rimR} ${rimR} 0 0 1 ${roundCoordinate(rimEnd[0])} ${roundCoordinate(rimEnd[1])}`;

  // Normalize clockwise angular span from angLeft to angRight.
  let span = angRight - angLeft;
  while (span <= 0) span += 2 * Math.PI;
  const midArcAng = angLeft + span * 0.44;
  const pArcMid = [cx + R * Math.cos(midArcAng), cy + R * Math.sin(midArcAng)];

  // Optical icon center: roomiest area inside the blade, shifted away from the pointed right tip.
  const iconX = roundCoordinate(pIn[0] * 0.34 + pLeft[0] * 0.34 + pArcMid[0] * 0.24 + pRight[0] * 0.08);
  const iconY = roundCoordinate(pIn[1] * 0.34 + pLeft[1] * 0.34 + pArcMid[1] * 0.24 + pRight[1] * 0.08);

  // Corner stage numeral seated cleanly inside the pointed outer-right tip,
  // stepped inward along the trailing edge (-eTrail.u) and into the blade interior (+eTrail.nOut).
  const numX = roundCoordinate(pRight[0] - eTrail.u[0] * 38 + eTrail.nOut[0] * 18);
  const numY = roundCoordinate(pRight[1] - eTrail.u[1] * 38 + eTrail.nOut[1] * 18);

  // Outer perimeter anchor angle for callout leader.
  const anchorAng = angLeft + span * 0.5;

  return {
    d,
    rimD,
    pIn,
    pLeft,
    pRight,
    pArcMid,
    iconX,
    iconY,
    numX,
    numY,
    angLeft,
    angRight,
    span,
    anchorAng,
  };
}

export function layoutPentagonAperture(parameters, measureText, options = {}) {
  const { hub, stages } = parameters;
  const count = stages.length;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14.5, typography.title.size),
    lineSpacing: Math.min(19, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const hubLabelStyle = { ...TYPE_SCALE.smallStrong, size: 12, lineSpacing: 15 };

  // 1. Measure hub label inside the central polygon inradius.
  const hubInradius = (APERTURE.innerR - APERTURE.hubInset) * Math.cos(Math.PI / count);
  const hubMaxW = evenCeil(hubInradius * 1.65);
  const hubLabelBlock = wrapLines(hub.label, {
    style: hubLabelStyle,
    maxWidth: hubMaxW,
    wordCap: hubMaxW,
    measureText,
  });

  // 2. Measure uniform callout column width.
  let colWidth = CALLOUT.baseWidth;
  for (const stage of stages) {
    colWidth = Math.max(
      colWidth,
      wordFitWidth(stage.label, titleStyle, { maxWidth: CALLOUT.baseWidth, wordCap: Infinity, measureText }),
      wordFitWidth(stage.description, descStyle, { maxWidth: CALLOUT.baseWidth, wordCap: Infinity, measureText }),
    );
  }
  colWidth = evenCeil(colWidth);

  // 3. Split stages into right column (first ceil(n/2) clockwise from top) and left column (remaining, top-to-bottom).
  const rightCount = Math.ceil(count / 2);
  const measured = stages.map((stage, index) => {
    const numberText = String(index + 1).padStart(2, "0");
    const side = index < rightCount ? "right" : "left";
    const numPill = measurePill(numberText, { size: "sm", measureText });
    const titleMaxW = Math.max(80, colWidth - numPill.width - CALLOUT.pillGap);
    const titleBlock = wrapLines(stage.label, { style: titleStyle, maxWidth: titleMaxW, wordCap: colWidth, measureText });
    const descBlock = wrapLines(stage.description, { style: descStyle, maxWidth: colWidth, wordCap: colWidth, measureText });
    const headerH = Math.max(numPill.height, titleBlock.height);
    const blockH = evenCeil(headerH + CALLOUT.titleGap + descBlock.height);
    return { index, stage, numberText, side, numPill, titleBlock, descBlock, headerH, blockH };
  });

  const rightItems = measured.filter((m) => m.side === "right");
  // Left column reads top-to-bottom (e.g. for 5 stages: 05 above 04, matching blade vertical positions).
  const leftItems = measured.filter((m) => m.side === "left").reverse();

  const rowGap = evenCeil(CALLOUT.rowGap + geom.spacing * 2);
  const rightColH = rightItems.reduce((sum, item) => sum + item.blockH, 0) + Math.max(0, rightItems.length - 1) * rowGap;
  const leftColH = leftItems.reduce((sum, item) => sum + item.blockH, 0) + Math.max(0, leftItems.length - 1) * rowGap;

  const wheelDiameter = APERTURE.outerR * 2;
  const contentH = Math.max(wheelDiameter, rightColH, leftColH);
  const height = evenCeil(contentH + CALLOUT.padY * 2);
  const cy = roundCoordinate(height / 2);

  const cx = evenCeil(CALLOUT.padX + colWidth + CALLOUT.wheelGap + APERTURE.outerR);
  const width = evenCeil(cx + APERTURE.outerR + CALLOUT.wheelGap + colWidth + CALLOUT.padX);

  const leftColEdgeX = roundCoordinate(cx - APERTURE.outerR - CALLOUT.wheelGap);
  const rightColEdgeX = roundCoordinate(cx + APERTURE.outerR + CALLOUT.wheelGap);

  // 4. Build central rounded polygon medallion path.
  const hubPolyR = APERTURE.innerR - APERTURE.hubInset;
  const hubPts = Array.from({ length: count }, (_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / count;
    return [roundCoordinate(cx + hubPolyR * Math.cos(a)), roundCoordinate(cy + hubPolyR * Math.sin(a))];
  });
  const hubPathD = roundedPolygonPath(hubPts, APERTURE.hubCornerR);
  const hubContentH = APERTURE.hubIconSize + APERTURE.hubGap + hubLabelBlock.height;
  const hubIconY = roundCoordinate(cy - hubContentH / 2);
  const hubLabelY = roundCoordinate(hubIconY + APERTURE.hubIconSize + APERTURE.hubGap);

  // 5. Place right and left callouts vertically centered beside the aperture wheel.
  const layoutColumn = (colItems, startY) => {
    let cursor = startY;
    return colItems.map((item) => {
      const topY = roundCoordinate(cursor);
      const midY = roundCoordinate(topY + item.headerH / 2);
      cursor += item.blockH + rowGap;
      return { index: item.index, topY, midY };
    });
  };

  const placements = new Map();
  for (const pos of layoutColumn(rightItems, cy - rightColH / 2)) placements.set(pos.index, pos);
  for (const pos of layoutColumn(leftItems, cy - leftColH / 2)) placements.set(pos.index, pos);

  // 6. Build blades and clean non-crossing leaders from each blade's outer perimeter to its callout.
  const items = measured.map((item) => {
    const blade = buildApertureBlade(item.index, count, cx, cy);
    const pos = placements.get(item.index);
    const isRight = item.side === "right";

    // Pick a perimeter attach point on this blade's outer arc whose Y is closest to the callout header Y.
    const desiredDy = Math.max(-APERTURE.outerR * 0.86, Math.min(APERTURE.outerR * 0.86, pos.midY - cy));
    let targetAng = isRight ? Math.asin(desiredDy / APERTURE.outerR) : Math.PI - Math.asin(desiredDy / APERTURE.outerR);

    // Clamp targetAng cleanly inside the blade's own outer arc [angLeft + pad, angRight - pad].
    const arcPad = 0.14;
    const normDiff = (a, base) => {
      let d = a - base;
      while (d < 0) d += 2 * Math.PI;
      while (d >= 2 * Math.PI) d -= 2 * Math.PI;
      return d;
    };
    const rel = normDiff(targetAng, blade.angLeft);
    const clampedRel = Math.max(arcPad, Math.min(blade.span - arcPad, rel <= blade.span ? rel : (rel < Math.PI ? blade.span - arcPad : arcPad)));
    const attachAng = blade.angLeft + clampedRel;

    const attachR = APERTURE.outerR + 6;
    const attachX = roundCoordinate(cx + attachR * Math.cos(attachAng));
    const attachY = roundCoordinate(cy + attachR * Math.sin(attachAng));

    const colEdgeX = isRight ? rightColEdgeX : leftColEdgeX;
    const leaderEndX = roundCoordinate(colEdgeX + (isRight ? -CALLOUT.leaderGap : CALLOUT.leaderGap));

    // Orthogonal 2-segment or straight leader when attachY != pos.midY.
    const kneeX = roundCoordinate((attachX + leaderEndX) / 2);
    const leaderPoints = Math.abs(attachY - pos.midY) <= 4
      ? [[attachX, pos.midY], [leaderEndX, pos.midY]]
      : [[attachX, attachY], [kneeX, attachY], [kneeX, pos.midY], [leaderEndX, pos.midY]];

    const pillX = isRight ? rightColEdgeX : roundCoordinate(leftColEdgeX - item.numPill.width);
    const titleX = isRight
      ? roundCoordinate(rightColEdgeX + item.numPill.width + CALLOUT.pillGap)
      : roundCoordinate(leftColEdgeX - item.numPill.width - CALLOUT.pillGap);
    const textAnchor = isRight ? "start" : "end";
    const descX = isRight ? rightColEdgeX : leftColEdgeX;

    return {
      ...item,
      blade,
      topY: pos.topY,
      midY: pos.midY,
      attachX,
      attachY: Math.abs(attachY - pos.midY) <= 4 ? pos.midY : attachY,
      leaderPoints,
      pillX,
      titleX,
      descX,
      textAnchor,
    };
  });

  return {
    width,
    height,
    cx,
    cy,
    hub,
    hubPathD,
    hubIconX: roundCoordinate(cx - APERTURE.hubIconSize / 2),
    hubIconY,
    hubLabelBlock,
    hubLabelY,
    items,
  };
}

export function PentagonApertureBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const bladeColors = seriesColors(layout.items.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  return (
    <g className="cycle-pentagon-aperture-wedges">
      <defs>
        {layout.items.map((item, index) => {
          const color = bladeColors[index];
          const lit = mixHex(color, "#ffffff", isDark ? 0.08 : 0.2);
          const deep = mixHex(color, colors.strong, isDark ? 0.34 : 0.24);
          const gradId = scopedId("aperture-grad", [index, color, layout.cx, isDark ? 1 : 0]);
          return (
            <linearGradient
              key={`grad-${item.index}`}
              id={gradId}
              x1={roundCoordinate(item.blade.pArcMid[0])}
              y1={roundCoordinate(item.blade.pArcMid[1])}
              x2={roundCoordinate(item.blade.pIn[0])}
              y2={roundCoordinate(item.blade.pIn[1])}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={lit} />
              <stop offset="52%" stopColor={color} />
              <stop offset="100%" stopColor={deep} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Layer 1: Quiet outer precision ring framing the shutter mechanism */}
      <circle
        cx={layout.cx}
        cy={layout.cy}
        r={APERTURE.outerR + 6}
        fill="none"
        stroke={colors.edge}
        strokeWidth={LINE_WIDTHS.hairline}
        strokeDasharray="3 5"
      />

      {/* Layer 2: Central recessed polygonal hub medallion */}
      <g className="aperture-hub">
        <path
          d={layout.hubPathD}
          fill={colors.soft}
          stroke={colors.edge}
          strokeWidth={LINE_WIDTHS.hairline}
        />
        <StableIcon
          icon={layout.hub.icon}
          x={layout.hubIconX}
          y={layout.hubIconY}
          size={APERTURE.hubIconSize}
          color={colors.strong}
        />
        <TextLines
          textLines={layout.hubLabelBlock}
          x={layout.cx}
          y={layout.hubLabelY}
          anchor="middle"
          textColor={colors.strong}
        />
      </g>

      {/* Layer 3: Rotating camera-shutter aperture blades */}
      <g className="aperture-blades">
        {layout.items.map((item, index) => {
          const color = bladeColors[index];
          const gradId = scopedId("aperture-grad", [index, color, layout.cx, isDark ? 1 : 0]);
          const ink = textOn(color);

          return (
            <g key={`blade-${item.index}`} className="aperture-blade">
              <path d={item.blade.d} fill={`url(#${gradId})`} />
              {!isDark ? (
                <path
                  d={item.blade.rimD}
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity={0.32}
                  strokeWidth={1.3}
                  strokeLinecap="round"
                />
              ) : null}
              <StableIcon
                icon={item.stage.icon}
                x={roundCoordinate(item.blade.iconX - APERTURE.bladeIconSize / 2)}
                y={roundCoordinate(item.blade.iconY - APERTURE.bladeIconSize / 2)}
                size={APERTURE.bladeIconSize}
                color={ink}
              />
              <text
                x={item.blade.numX}
                y={centeredBaseline(item.blade.numY - APERTURE.bladeNumSize * 0.6, {
                  size: APERTURE.bladeNumSize,
                  lineSpacing: APERTURE.bladeNumSize * 1.2,
                })}
                textAnchor="middle"
                fontSize={APERTURE.bladeNumSize}
                fontWeight={FONT_WEIGHTS.bold}
                fill={ink}
                fillOpacity={0.92}
              >
                {item.numberText}
              </text>
            </g>
          );
        })}
      </g>

      {/* Layer 4: Flanking numbered callouts and perimeter ring leaders */}
      <g className="aperture-callouts">
        {layout.items.map((item, index) => {
          const color = bladeColors[index];
          const titleInk = accentPaint(color, "outline", theme).text;
          const titleY = roundCoordinate(item.topY + (item.headerH - item.titleBlock.height) / 2);
          const pillY = roundCoordinate(item.topY + (item.headerH - item.numPill.height) / 2);
          const descY = roundCoordinate(item.topY + item.headerH + CALLOUT.titleGap);
          const isStraight = item.leaderPoints.length === 2;

          return (
            <g key={`callout-${item.index}`} className="aperture-callout">
              {isStraight ? (
                <Connector
                  x1={item.leaderPoints[0][0]}
                  y1={item.leaderPoints[0][1]}
                  x2={item.leaderPoints[1][0]}
                  y2={item.leaderPoints[1][1]}
                  color={mixHex(color, colors.line, 0.45)}
                  lineWidth={LINE_WIDTHS.hairline}
                  dash="dotted"
                />
              ) : (
                <Connector
                  points={item.leaderPoints}
                  route="orthogonal"
                  color={mixHex(color, colors.line, 0.45)}
                  lineWidth={LINE_WIDTHS.hairline}
                  dash="dotted"
                />
              )}
              <Marker
                x={item.attachX}
                y={item.attachY}
                size="sm"
                kind="ring"
                color={color}
                backdrop={colors.surface}
              />
              <Pill
                pill={item.numPill}
                x={item.pillX}
                y={pillY}
                color={color}
                variant="tint"
              />
              <TextLines
                textLines={item.titleBlock}
                x={item.titleX}
                y={titleY}
                anchor={item.textAnchor}
                textColor={titleInk}
              />
              <TextLines
                textLines={item.descBlock}
                x={item.descX}
                y={descY}
                anchor={item.textAnchor}
                textColor={colors.body}
              />
            </g>
          );
        })}
      </g>
    </g>
  );
}
