import React from "react";
import {
  StableIcon,
  LINE_WIDTHS,
  TYPE_SCALE,
  TextLines,
  evenCeil,
  mixHex,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleText,
  textOn,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// Concentric radii, wing angles, constant-width gutters, and outer-wing corner rounding.
const BOWTIE = Object.freeze({
  coreRadius: 90,
  coreInnerRing: 82,
  coreIconSize: 30,
  coreIconGap: 6,
  coreTitleGap: 4,
  coreTextMaxW: 126,
  innerR1: 99,
  innerR2: 214,
  outerR1: 224,
  outerR2: 344,
  wingHalfDeg: 28,
  radialGutter: 7,
  outerCornerCut: 22,
  branchIconSize: 20,
  branchIconGap: 6,
  padX: 14,
  padY: 14,
});

function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

function polar(cx, cy, r, rad) {
  return [roundCoordinate(cx + r * Math.cos(rad)), roundCoordinate(cy + r * Math.sin(rad))];
}

// Annular sector with constant-width parallel radial gutters along startDeg and endDeg.
function parallelAnnularSectorPath(cx, cy, rIn, rOut, startDeg, endDeg, halfGapStart, halfGapEnd, roundOuterStart = 0, roundOuterEnd = 0) {
  const a0 = degToRad(startDeg);
  const a1 = degToRad(endDeg);

  const inStart = a0 + Math.asin(Math.min(0.95, halfGapStart / rIn));
  const inEnd = a1 - Math.asin(Math.min(0.95, halfGapEnd / rIn));
  const outStart = a0 + Math.asin(Math.min(0.95, halfGapStart / rOut));
  const outEnd = a1 - Math.asin(Math.min(0.95, halfGapEnd / rOut));

  const pInStart = polar(cx, cy, rIn, inStart);
  const pInEnd = polar(cx, cy, rIn, inEnd);
  const pOutStart = polar(cx, cy, rOut, outStart);
  const pOutEnd = polar(cx, cy, rOut, outEnd);

  const largeArcOut = outEnd - outStart > Math.PI ? 1 : 0;
  const largeArcIn = inEnd - inStart > Math.PI ? 1 : 0;

  const rOutR = roundCoordinate(rOut);
  const rInR = roundCoordinate(rIn);

  // Optional smooth quadratic fillets at the outer corners of the outermost bowtie branches.
  if (roundOuterStart > 0 || roundOuterEnd > 0) {
    const startCutRad = roundOuterStart > 0 ? roundOuterStart / rOut : 0;
    const endCutRad = roundOuterEnd > 0 ? roundOuterEnd / rOut : 0;

    const pRadialStart = roundOuterStart > 0 ? polar(cx, cy, rOut - roundOuterStart, a0 + Math.asin(Math.min(0.95, halfGapStart / (rOut - roundOuterStart)))) : pOutStart;
    const pArcStart = roundOuterStart > 0 ? polar(cx, cy, rOut, outStart + startCutRad) : pOutStart;

    const pArcEnd = roundOuterEnd > 0 ? polar(cx, cy, rOut, outEnd - endCutRad) : pOutEnd;
    const pRadialEnd = roundOuterEnd > 0 ? polar(cx, cy, rOut - roundOuterEnd, a1 - Math.asin(Math.min(0.95, halfGapEnd / (rOut - roundOuterEnd)))) : pOutEnd;

    const segs = [`M${pInStart[0]} ${pInStart[1]}`, `L${pRadialStart[0]} ${pRadialStart[1]}`];
    if (roundOuterStart > 0) segs.push(`Q${pOutStart[0]} ${pOutStart[1]} ${pArcStart[0]} ${pArcStart[1]}`);
    segs.push(`A${rOutR} ${rOutR} 0 ${largeArcOut} 1 ${pArcEnd[0]} ${pArcEnd[1]}`);
    if (roundOuterEnd > 0) segs.push(`Q${pOutEnd[0]} ${pOutEnd[1]} ${pRadialEnd[0]} ${pRadialEnd[1]}`);
    segs.push(`L${pInEnd[0]} ${pInEnd[1]}`);
    segs.push(`A${rInR} ${rInR} 0 ${largeArcIn} 0 ${pInStart[0]} ${pInStart[1]}Z`);
    return segs.join(" ");
  }

  return [
    `M${pInStart[0]} ${pInStart[1]}`,
    `L${pOutStart[0]} ${pOutStart[1]}`,
    `A${rOutR} ${rOutR} 0 ${largeArcOut} 1 ${pOutEnd[0]} ${pOutEnd[1]}`,
    `L${pInEnd[0]} ${pInEnd[1]}`,
    `A${rInR} ${rInR} 0 ${largeArcIn} 0 ${pInStart[0]} ${pInStart[1]}Z`,
  ].join(" ");
}

export function layoutDualWingBowtie(parameters, measureText, options = {}) {
  const { hub, rings, left, right } = parameters;
  const typography = styleText(options);

  const coreTitleStyle = { ...TYPE_SCALE.title, size: Math.min(15, typography.title.size), lineSpacing: Math.min(20, typography.title.lineSpacing) };
  const coreDescStyle = TYPE_SCALE.small;
  const ringTitleStyle = { ...TYPE_SCALE.title, size: Math.min(15, typography.title.size), lineSpacing: Math.min(20, typography.title.lineSpacing) };
  const ringDescStyle = TYPE_SCALE.small;
  const wingTitleStyle = { ...TYPE_SCALE.bodyStrong, size: 13.5, lineSpacing: 18 };
  const wingDescStyle = { ...TYPE_SCALE.small, size: 11.5, lineSpacing: 15 };
  const branchLabelStyle = { ...TYPE_SCALE.bodyStrong, size: 13.5, lineSpacing: 18 };

  // 1. Central core medallion content.
  const hubTitle = wrapLines(hub.title, { style: coreTitleStyle, maxWidth: BOWTIE.coreTextMaxW, wordCap: Infinity, measureText });
  const hubDesc = wrapLines(hub.description, { style: coreDescStyle, maxWidth: BOWTIE.coreTextMaxW, wordCap: Infinity, measureText });
  const hubContentH = BOWTIE.coreIconSize + BOWTIE.coreIconGap + hubTitle.height + BOWTIE.coreTitleGap + hubDesc.height;
  const hubMaxHalfW = Math.max(BOWTIE.coreIconSize, hubTitle.width, hubDesc.width) / 2;
  const contextBlocks = rings.map(ring => {
    const titleBlock = wrapLines(ring.title, { style: ringTitleStyle, maxWidth: 204, wordCap: Infinity, measureText });
    const descBlock = wrapLines(ring.description, { style: ringDescStyle, maxWidth: 214, wordCap: Infinity, measureText });
    return { titleBlock, descBlock, width: Math.max(titleBlock.width, descBlock.width), height: titleBlock.height + 5 + descBlock.height };
  });
  const wings = [left, right].map(wing => {
    const titleBlock = wrapLines(wing.title, { style: wingTitleStyle, maxWidth: 86, wordCap: Infinity, measureText });
    const descBlock = wrapLines(wing.description, { style: wingDescStyle, maxWidth: 92, wordCap: Infinity, measureText });
    const branches = wing.branches.map(branch => {
      const labelBlock = wrapLines(branch.label, { style: branchLabelStyle, maxWidth: 88, wordCap: Infinity, measureText });
      return { labelBlock, height: BOWTIE.branchIconSize + BOWTIE.branchIconGap + labelBlock.height };
    });
    return { titleBlock, descBlock, branches, width: Math.max(titleBlock.width, descBlock.width), height: titleBlock.height + 4 + descBlock.height };
  });

  const textRadius = Math.ceil(Math.hypot(hubMaxHalfW, hubContentH / 2)) + 2;
  const coreInnerRing = Math.max(BOWTIE.coreInnerRing, textRadius);
  const coreRadius = coreInnerRing + BOWTIE.coreRadius - BOWTIE.coreInnerRing;
  const innerR1 = coreRadius + BOWTIE.innerR1 - BOWTIE.coreRadius;
  const widestWing = Math.max(...wings.map(wing => wing.width));
  const tallestContext = Math.max(...contextBlocks.map(block => block.height));
  const contextBand = Math.max(widestWing, tallestContext) + 32;
  const wingAngle = degToRad(BOWTIE.wingHalfDeg);
  const wingCenterRadius = Math.max(
    innerR1 + contextBand / 2,
    ...wings.map(wing => wing.width / 2 + (wing.height / 2 + BOWTIE.radialGutter) / Math.tan(wingAngle)),
  );
  const innerR2 = Math.ceil(Math.max(BOWTIE.innerR2, innerR1 + 2 * (wingCenterRadius - innerR1)));
  const outerR1 = innerR2 + BOWTIE.outerR1 - BOWTIE.innerR2;
  const branchCorners = wings.flatMap(wing => {
    const halfSector = wingAngle / wing.branches.length;
    return wing.branches.flatMap((branch, index) => {
      const angle = -wingAngle + (index * 2 + 1) * halfSector;
      const halfWidth = Math.max(branch.labelBlock.width, BOWTIE.branchIconSize) / 2;
      const halfHeight = branch.height / 2;
      const sin = Math.sin(angle), cos = Math.cos(angle);
      return [-halfWidth, halfWidth].flatMap(x => [-halfHeight, halfHeight].map(y => ({
        radial: x * cos + y * sin,
        tangent: y * cos - x * sin,
        halfSector,
      })));
    });
  });
  const branchCenterRadius = Math.ceil(Math.max(
    outerR1 + (BOWTIE.outerR2 - BOWTIE.outerR1) / 2,
    ...branchCorners.map(({ radial, tangent, halfSector }) => Math.max(
      outerR1 + 8 - radial,
      (Math.abs(tangent) + BOWTIE.radialGutter) / Math.tan(halfSector) - radial,
    )),
  ));
  const outerR2 = Math.ceil(Math.max(
    outerR1 + BOWTIE.outerR2 - BOWTIE.outerR1,
    ...branchCorners.map(({ radial, tangent }) => Math.hypot(branchCenterRadius + radial, tangent) + 10),
  ));
  const cx = evenCeil(outerR2 + BOWTIE.padX);
  const cy = evenCeil(Math.max(innerR2, outerR2 * Math.sin(wingAngle)) + BOWTIE.padY);
  const width = evenCeil(cx * 2);
  const height = evenCeil(cy * 2);

  // 2. Upper & lower framing context arcs.
  const halfGutter = BOWTIE.radialGutter / 2;
  const topArcD = parallelAnnularSectorPath(cx, cy, innerR1, innerR2, -180 + BOWTIE.wingHalfDeg, -BOWTIE.wingHalfDeg, halfGutter, halfGutter);
  const bottomArcD = parallelAnnularSectorPath(cx, cy, innerR1, innerR2, BOWTIE.wingHalfDeg, 180 - BOWTIE.wingHalfDeg, halfGutter, halfGutter);
  const ringMidR = (innerR1 + innerR2) / 2;

  const contextArcs = rings.map((ring, index) => {
    const { titleBlock, descBlock, height: blockH } = contextBlocks[index];
    const centerY = index === 0 ? roundCoordinate(cy - ringMidR) : roundCoordinate(cy + ringMidR);
    return {
      index,
      ring,
      d: index === 0 ? topArcD : bottomArcD,
      titleBlock,
      descBlock,
      titleY: roundCoordinate(centerY - blockH / 2),
      descY: roundCoordinate(centerY - blockH / 2 + titleBlock.height + 5),
    };
  });

  // 3. Mirrored Left & Right wings (inner wedge + 2–3 flared outer branches).
  const buildWing = (wing, side) => {
    const isRight = side === "right";
    const sign = isRight ? 1 : -1;
    const startDeg = isRight ? -BOWTIE.wingHalfDeg : 180 - BOWTIE.wingHalfDeg;
    const endDeg = isRight ? BOWTIE.wingHalfDeg : 180 + BOWTIE.wingHalfDeg;

    const innerD = parallelAnnularSectorPath(cx, cy, innerR1, innerR2, startDeg, endDeg, halfGutter, halfGutter);
    const wedgeCenterR = (innerR1 + innerR2) / 2;
    const wedgeCenterX = roundCoordinate(cx + sign * wedgeCenterR);

    const block = wings[isRight ? 1 : 0];
    const { titleBlock, descBlock, height: wedgeContentH } = block;

    const branchCount = wing.branches.length;
    const totalSpan = BOWTIE.wingHalfDeg * 2;
    const stepDeg = totalSpan / branchCount;

    // Order branches visually top-to-bottom on both wings.
    const branches = wing.branches.map((branch, idx) => {
      let bStartDeg;
      let bEndDeg;
      let roundStart = 0;
      let roundEnd = 0;

      if (isRight) {
        bStartDeg = -BOWTIE.wingHalfDeg + idx * stepDeg;
        bEndDeg = bStartDeg + stepDeg;
        if (idx === 0) roundStart = BOWTIE.outerCornerCut;
        if (idx === branchCount - 1) roundEnd = BOWTIE.outerCornerCut;
      } else {
        // Left side: top-to-bottom goes from 180 + wingHalfDeg down to 180 - wingHalfDeg; keep startDeg < endDeg for SVG sweep=1.
        bEndDeg = 180 + BOWTIE.wingHalfDeg - idx * stepDeg;
        bStartDeg = bEndDeg - stepDeg;
        if (idx === 0) roundEnd = BOWTIE.outerCornerCut;
        if (idx === branchCount - 1) roundStart = BOWTIE.outerCornerCut;
      }

      const d = parallelAnnularSectorPath(
        cx,
        cy,
        outerR1,
        outerR2,
        bStartDeg,
        bEndDeg,
        halfGutter,
        halfGutter,
        roundStart,
        roundEnd,
      );

      const midDeg = (bStartDeg + bEndDeg) / 2;
      const [labelCx, labelCy] = polar(cx, cy, branchCenterRadius, degToRad(midDeg));
      const { labelBlock, height: contentH } = block.branches[idx];

      return {
        index: idx,
        branch,
        d,
        labelCx,
        labelCy,
        labelBlock,
        iconY: roundCoordinate(labelCy - contentH / 2),
        labelY: roundCoordinate(labelCy - contentH / 2 + BOWTIE.branchIconSize + BOWTIE.branchIconGap),
      };
    });

    return {
      side,
      sign,
      innerD,
      wedgeCenterX,
      titleBlock,
      descBlock,
      titleY: roundCoordinate(cy - wedgeContentH / 2),
      descY: roundCoordinate(cy - wedgeContentH / 2 + titleBlock.height + 4),
      branches,
    };
  };

  return {
    width,
    height,
    cx,
    cy,
    hub,
    hubTitle,
    hubDesc,
    hubContentH,
    coreRadius,
    coreInnerRing,
    innerR1,
    innerR2,
    outerR1,
    outerR2,
    contextArcs,
    leftWing: buildWing(left, "left"),
    rightWing: buildWing(right, "right"),
  };
}

export function DualWingBowtieBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";

  const wingColors = seriesColors(2, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const coreFill = isDark ? colors.surface : colors.strong;
  const coreInk = textOn(coreFill);
  const coreGradId = scopedId("bowtie-core", [layout.cx, layout.cy, coreFill, isDark ? 1 : 0]);
  const contextFill = isDark ? colors.surface : colors.soft;

  const wings = [
    { wing: layout.leftWing, baseColor: wingColors[0] },
    { wing: layout.rightWing, baseColor: wingColors[1] },
  ];

  const hubTopY = roundCoordinate(layout.cy - layout.hubContentH / 2);
  const hubTitleY = roundCoordinate(hubTopY + BOWTIE.coreIconSize + BOWTIE.coreIconGap);
  const hubDescY = roundCoordinate(hubTitleY + layout.hubTitle.height + BOWTIE.coreTitleGap);

  return (
    <g className="framework-dual-wing-bowtie">
      <defs>
        <linearGradient
          id={coreGradId}
          x1={layout.cx}
          y1={roundCoordinate(layout.cy - layout.coreRadius)}
          x2={layout.cx}
          y2={roundCoordinate(layout.cy + layout.coreRadius)}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={mixHex(coreFill, "#ffffff", 0.08)} />
          <stop offset="100%" stopColor={coreFill} />
        </linearGradient>

        {wings.map(({ wing, baseColor }) => {
          const innerGradId = scopedId("bowtie-inner", [wing.side, baseColor, layout.cx, isDark ? 1 : 0]);
          const outerGradId = scopedId("bowtie-outer", [wing.side, baseColor, layout.cx, isDark ? 1 : 0]);
          const innerDeep = mixHex(baseColor, colors.strong, isDark ? 0.16 : 0.22);
          const innerMid = mixHex(baseColor, colors.strong, isDark ? 0.08 : 0.08);
          const outerLight = mixHex(baseColor, "#ffffff", isDark ? 0.06 : 0.12);
          const outerBase = baseColor;

          const xIn = roundCoordinate(layout.cx + wing.sign * layout.innerR1);
          const xMid = roundCoordinate(layout.cx + wing.sign * layout.innerR2);
          const xOut1 = roundCoordinate(layout.cx + wing.sign * layout.outerR1);
          const xOut2 = roundCoordinate(layout.cx + wing.sign * layout.outerR2);

          return (
            <React.Fragment key={wing.side}>
              <linearGradient id={innerGradId} x1={xIn} y1={layout.cy} x2={xMid} y2={layout.cy} gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor={innerDeep} />
                <stop offset="100%" stopColor={innerMid} />
              </linearGradient>
              <linearGradient id={outerGradId} x1={xOut1} y1={layout.cy} x2={xOut2} y2={layout.cy} gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor={outerBase} />
                <stop offset="100%" stopColor={outerLight} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Upper & lower neutral framing context arcs */}
      <g className="bowtie-context-arcs">
        {layout.contextArcs.map((arc) => (
          <g key={`context-${arc.index}`}>
            <path
              d={arc.d}
              fill={contextFill}
              stroke={colors.edge}
              strokeWidth={LINE_WIDTHS.hairline}
            />
            <TextLines textLines={arc.titleBlock} x={layout.cx} y={arc.titleY} anchor="middle" textColor={colors.strong} />
            <TextLines textLines={arc.descBlock} x={layout.cx} y={arc.descY} anchor="middle" textColor={colors.body} />
          </g>
        ))}
      </g>

      {/* Layer 2: Mirrored Left & Right wings (inner wedges + flared outer branches) */}
      <g className="bowtie-wings">
        {wings.map(({ wing, baseColor }) => {
          const innerGradId = scopedId("bowtie-inner", [wing.side, baseColor, layout.cx, isDark ? 1 : 0]);
          const outerGradId = scopedId("bowtie-outer", [wing.side, baseColor, layout.cx, isDark ? 1 : 0]);
          const innerInk = textOn(mixHex(baseColor, colors.strong, 0.14));
          const outerInk = textOn(baseColor);

          return (
            <g key={`wing-${wing.side}`} className={`bowtie-wing-${wing.side}`}>
              {/* Inner wedge */}
              <path d={wing.innerD} fill={isDark ? mixHex(baseColor, colors.strong, 0.14) : `url(#${innerGradId})`} />
              <TextLines textLines={wing.titleBlock} x={wing.wedgeCenterX} y={wing.titleY} anchor="middle" textColor={innerInk} />
              <TextLines textLines={wing.descBlock} x={wing.wedgeCenterX} y={wing.descY} anchor="middle" textColor={innerInk} opacity={0.9} />

              {/* Outer flared branches */}
              {wing.branches.map((branch) => (
                <g key={`branch-${wing.side}-${branch.index}`}>
                  <path d={branch.d} fill={isDark ? baseColor : `url(#${outerGradId})`} />
                  <StableIcon
                    icon={branch.branch.icon}
                    x={roundCoordinate(branch.labelCx - BOWTIE.branchIconSize / 2)}
                    y={branch.iconY}
                    size={BOWTIE.branchIconSize}
                    color={outerInk}
                  />
                  <TextLines
                    textLines={branch.labelBlock}
                    x={branch.labelCx}
                    y={branch.labelY}
                    anchor="middle"
                    textColor={outerInk}
                  />
                </g>
              ))}
            </g>
          );
        })}
      </g>

      {/* Layer 3: Central focal core medallion */}
      <g className="bowtie-core">
        {!isDark ? (
          <circle cx={layout.cx} cy={roundCoordinate(layout.cy + 4)} r={layout.coreRadius} fill={colors.strong} fillOpacity={0.12} />
        ) : null}
        <circle
          cx={layout.cx}
          cy={layout.cy}
          r={layout.coreRadius}
          fill={isDark ? coreFill : `url(#${coreGradId})`}
          stroke={isDark ? colors.accent : colors.surface}
          strokeWidth={isDark ? LINE_WIDTHS.regular : LINE_WIDTHS.hairline}
        />
        <circle
          cx={layout.cx}
          cy={layout.cy}
          r={layout.coreInnerRing}
          fill="none"
          stroke={coreInk}
          strokeWidth={LINE_WIDTHS.hairline}
          strokeOpacity={0.22}
        />
        <StableIcon
          icon={layout.hub.icon}
          x={roundCoordinate(layout.cx - BOWTIE.coreIconSize / 2)}
          y={hubTopY}
          size={BOWTIE.coreIconSize}
          color={coreInk}
        />
        <TextLines textLines={layout.hubTitle} x={layout.cx} y={hubTitleY} anchor="middle" textColor={coreInk} />
        <TextLines textLines={layout.hubDesc} x={layout.cx} y={hubDescY} anchor="middle" textColor={coreInk} opacity={0.82} />
      </g>
    </g>
  );
}
