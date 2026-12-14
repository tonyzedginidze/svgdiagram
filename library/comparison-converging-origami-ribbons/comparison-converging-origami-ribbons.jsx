import React from "react";
import {
  Icon, StyleShape, Surface, TYPE_SCALE, TextFitError, TextLines, accentShade, contrastRatio, evenCeil, mixHex, roundCoordinate, roundedPolygonPath, scopedId,
  styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Shared diagonal slant (dx / dy) uniting the central parallelogram and every front origami ribbon panel.
const SLANT = Object.freeze({ slope: 0.34 });
// Central slanted decision/subject parallelogram centered at (0, 0).
const CENTER = Object.freeze({ minWidth: 128, maxTextWidth: 148, wordCap: 196, minHeight: 90, padX: 18, padY: 16, radius: 10 });
// Origami zigzag ribbon geometry for the left side; the right ribbon is its exact 180-degree rotation around (0, 0).
const RIBBON = Object.freeze({
  foldCount: 3,
  stripWidth: 38,
  pitch: 62,
  gapX: 16,
  topOffset: 8,
  bottomOverhang: 16,
  arrowGapY: 12,
  arrowHeight: 54,
  arrowTipLength: 26,
  minHeadFlat: 64,
  innerRadius: 14,
  outerRadius: 42,
  tipRadius: 4,
  panelRadius: 1.5,
  tailFraction: 0.68,
  tailWidth: 24,
  tailRadius: 5,
  iconSize: 24,
  logoDiscPad: 5,
});
// Recessed back-fold shading mixes the ribbon fill toward the dark anchor on light themes and stays flat on dark themes.
const FOLD_SHADE = Object.freeze({ lightTop: 0.56, lightMid: 0.42, lightBottom: 0.54, darkShade: 0.58 });
// Structured callout blocks above and below each ribbon, aligned along shared inner vertical edges.
const CALLOUT = Object.freeze({ width: 248, wordCap: 290, gapY: 20, spacingGapStep: 4, headGapX: 22, titleGap: 6 });

function rotatePoint([x, y], sign) {
  return [roundCoordinate(x * sign), roundCoordinate(y * sign)];
}

function rotatePoints(points, sign) {
  return points.map((point) => rotatePoint(point, sign));
}

function buildArrowRibbonPath({ xTopLeft, xTopRight, yTop, yArrowTop, yArrowBot, yArrowMid, xInnerBend, xOuterSharp, xHeadShoulder, xTip }, sign) {
  const slope = SLANT.slope;
  const hypot = Math.hypot(slope, 1);
  const ux = slope / hypot;
  const uy = 1 / hypot;
  const rIn = RIBBON.innerRadius;
  const rOut = RIBBON.outerRadius;
  const rTip = RIBBON.tipRadius;

  const pt = (x, y) => `${roundCoordinate(x * sign)} ${roundCoordinate(y * sign)}`;

  const pTopLeft = [xTopLeft, yTop];
  const pTopRight = [xTopRight, yTop];

  const pInEnter = [xInnerBend - rIn * ux, yArrowTop - rIn * uy];
  const pInLeave = [xInnerBend + rIn, yArrowTop];

  const tipDx = xTip - xHeadShoulder;
  const tipDy = yArrowMid - yArrowTop;
  const tipLen = Math.hypot(tipDx, tipDy);
  const tx = tipDx / tipLen;
  const ty = tipDy / tipLen;

  const pTopShoulderEnter = [xHeadShoulder - rTip, yArrowTop];
  const pTopShoulderLeave = [xHeadShoulder + rTip * tx, yArrowTop + rTip * ty];

  const pTipEnter = [xTip - rTip * tx, yArrowMid - rTip * ty];
  const pTipLeave = [xTip - rTip * tx, yArrowMid + rTip * ty];

  const pBotShoulderEnter = [xHeadShoulder + rTip * tx, yArrowBot - rTip * ty];
  const pBotShoulderLeave = [xHeadShoulder - rTip, yArrowBot];

  const pOutEnter = [xOuterSharp + rOut, yArrowBot];
  const pOutLeave = [xOuterSharp - rOut * ux, yArrowBot - rOut * uy];

  return [
    `M${pt(...pTopLeft)}`,
    `L${pt(...pTopRight)}`,
    `L${pt(...pInEnter)}`,
    `Q${pt(xInnerBend, yArrowTop)} ${pt(...pInLeave)}`,
    `L${pt(...pTopShoulderEnter)}`,
    `Q${pt(xHeadShoulder, yArrowTop)} ${pt(...pTopShoulderLeave)}`,
    `L${pt(...pTipEnter)}`,
    `Q${pt(xTip, yArrowMid)} ${pt(...pTipLeave)}`,
    `L${pt(...pBotShoulderEnter)}`,
    `Q${pt(xHeadShoulder, yArrowBot)} ${pt(...pBotShoulderLeave)}`,
    `L${pt(...pOutEnter)}`,
    `Q${pt(xOuterSharp, yArrowBot)} ${pt(...pOutLeave)}`,
    "Z",
  ].join("");
}

function buildTailPath({ x0, yTop, yStub, backSlope }, sign) {
  const xStubLeft = x0 + backSlope * (yStub - yTop);
  const w = RIBBON.tailWidth;
  const r = RIBBON.tailRadius;
  const hypot = Math.hypot(backSlope, 1);
  const ux = backSlope / hypot;
  const uy = 1 / hypot;
  const pt = (x, y) => `${roundCoordinate(x * sign)} ${roundCoordinate(y * sign)}`;

  const pTopLeft = [x0, yTop];
  const pTopRight = [x0 + w, yTop];
  const pBotRightCorner = [xStubLeft + w, yStub];
  const pBotLeftCorner = [xStubLeft, yStub];

  const pBR_enter = [pBotRightCorner[0] - r * ux, pBotRightCorner[1] - r * uy];
  const pBR_leave = [pBotRightCorner[0] - r, yStub];
  const pBL_enter = [pBotLeftCorner[0] + r, yStub];
  const pBL_leave = [pBotLeftCorner[0] - r * ux, pBotLeftCorner[1] - r * uy];

  return [
    `M${pt(...pTopLeft)}`,
    `L${pt(...pTopRight)}`,
    `L${pt(...pBR_enter)}`,
    `Q${pt(...pBotRightCorner)} ${pt(...pBR_leave)}`,
    `L${pt(...pBL_enter)}`,
    `Q${pt(...pBotLeftCorner)} ${pt(...pBL_leave)}`,
    "Z",
  ].join("");
}

function buildRibbonSide(geom, sign) {
  const { foldCount, stripWidth, pitch } = RIBBON;
  const { yTop, yBot, dx, xTermTopLeft, yStub, backSlope } = geom;

  const frontPanels = Array.from({ length: foldCount }, (_, index) => {
    const x = xTermTopLeft - (foldCount - index) * pitch;
    return rotatePoints([
      [x, yTop],
      [x + stripWidth, yTop],
      [x + stripWidth + dx, yBot],
      [x + dx, yBot],
    ], sign);
  });

  const backFolds = Array.from({ length: foldCount }, (_, index) => {
    const xLeft = xTermTopLeft - (foldCount - index) * pitch;
    const xNext = xLeft + pitch;
    return rotatePoints([
      [xNext, yTop],
      [xNext + stripWidth, yTop],
      [xLeft + dx + stripWidth, yBot],
      [xLeft + dx, yBot],
    ], sign);
  });

  const x0 = xTermTopLeft - foldCount * pitch;
  const tailPath = buildTailPath({ x0, yTop, yStub, backSlope }, sign);
  const arrowPath = buildArrowRibbonPath(geom, sign);
  const iconCenter = rotatePoint([geom.xIcon, geom.yArrowMid], sign);

  return { frontPanels, backFolds, tailPath, arrowPath, iconCenter };
}

function measureCalloutBlock(callout, { width, wordCap, style, measureText }) {
  const titleBlock = wrapLines(callout.title, { maxWidth: width, wordCap, style: style.title, measureText });
  const descBlock = wrapLines(callout.description, { maxWidth: width, wordCap, style: TYPE_SCALE.small, measureText });
  return {
    titleBlock,
    descBlock,
    width: Math.max(titleBlock.width, descBlock.width),
    height: titleBlock.height + CALLOUT.titleGap + descBlock.height,
  };
}

export function layoutConvergingOrigamiRibbons({ center, left, right }, measureText, options = {}) {
  const { padding, spacing, textScale } = styleGeometry(options);
  const style = styleText(options);
  const calloutGapY = CALLOUT.gapY + spacing * CALLOUT.spacingGapStep;

  const centerWordCap = Math.round(CENTER.wordCap * Math.max(1, textScale));
  const calloutWordCap = Math.round(CALLOUT.wordCap * Math.max(1, textScale));

  const centerBlock = wrapLines(center, { maxWidth: CENTER.maxTextWidth, wordCap: centerWordCap, style: style.title, measureText });
  const centerH = evenCeil(Math.max(CENTER.minHeight, centerBlock.height + CENTER.padY * 2));
  const centerW = evenCeil(Math.max(CENTER.minWidth, centerBlock.width + centerBlock.height * SLANT.slope + CENTER.padX * 2));

  const halfW = centerW / 2;
  const halfH = centerH / 2;
  const halfShift = roundCoordinate(halfH * SLANT.slope);

  if (centerBlock.width + centerBlock.height * SLANT.slope + CENTER.padX * 2 > centerW + 0.5) {
    throw new TextFitError("Center label does not fit inside the slanted center block");
  }

  const centerPoints = [
    [roundCoordinate(-halfW - halfShift), -halfH],
    [roundCoordinate(halfW - halfShift), -halfH],
    [roundCoordinate(halfW + halfShift), halfH],
    [roundCoordinate(-halfW + halfShift), halfH],
  ];

  const yTop = roundCoordinate(-halfH - RIBBON.topOffset);
  const yArrowTop = roundCoordinate(halfH + RIBBON.arrowGapY);
  const yArrowBot = roundCoordinate(yArrowTop + RIBBON.arrowHeight);
  const yArrowMid = roundCoordinate((yArrowTop + yArrowBot) / 2);
  const yBot = roundCoordinate(yArrowTop + RIBBON.bottomOverhang);
  const foldH = yBot - yTop;
  const dx = foldH * SLANT.slope;

  const xTermRightAt = (y) => -halfW - RIBBON.gapX + y * SLANT.slope;
  const xTermTopRight = xTermRightAt(yTop);
  const xTermTopLeft = xTermTopRight - RIBBON.stripWidth;
  const xInnerBend = xTermRightAt(yArrowTop);
  const headFlatLen = Math.max(RIBBON.minHeadFlat, halfW * 0.92);
  const xHeadShoulder = xInnerBend + RIBBON.innerRadius + headFlatLen;
  const xTip = xHeadShoulder + RIBBON.arrowTipLength;
  const xOuterSharp = xTermTopLeft + (yArrowBot - yTop) * SLANT.slope;
  const xIcon = (xInnerBend + RIBBON.innerRadius + xHeadShoulder) / 2;

  const backSlope = (dx - RIBBON.pitch) / foldH;
  const yStub = roundCoordinate(yTop + foldH * RIBBON.tailFraction);

  const ribbonGeom = {
    yTop,
    yBot,
    dx,
    xTopLeft: xTermTopLeft,
    xTopRight: xTermTopRight,
    xTermTopLeft,
    yArrowTop,
    yArrowBot,
    yArrowMid,
    xInnerBend,
    xOuterSharp,
    xHeadShoulder,
    xTip,
    xIcon,
    yStub,
    backSlope,
  };

  const leftRibbon = buildRibbonSide(ribbonGeom, 1);
  const rightRibbon = buildRibbonSide(ribbonGeom, -1);

  const leftMeasured = left.callouts.map((callout) => measureCalloutBlock(callout, { width: CALLOUT.width, wordCap: calloutWordCap, style, measureText }));
  const rightMeasured = right.callouts.map((callout) => measureCalloutBlock(callout, { width: CALLOUT.width, wordCap: calloutWordCap, style, measureText }));

  // Inner callout alignment clears both the opposing arrowhead tip and the curved outer bend of its own terminal ribbon.
  const outerEdgeAtBotCallout = xTermTopLeft + (yBot + calloutGapY - yTop) * SLANT.slope;
  const leftCalloutRightX = roundCoordinate(Math.min(xTermTopRight, -xTip - CALLOUT.headGapX, outerEdgeAtBotCallout - CALLOUT.headGapX));
  const rightCalloutLeftX = roundCoordinate(-leftCalloutRightX);

  const placeCallouts = (measured, anchor, anchorX, topClearY, botClearY) => measured.map((block, index) => {
    const isTop = index === 0;
    const y = isTop ? roundCoordinate(topClearY - calloutGapY - block.height) : roundCoordinate(botClearY + calloutGapY);
    return {
      ...block,
      anchor,
      x: anchorX,
      titleY: y,
      descY: roundCoordinate(y + block.titleBlock.height + CALLOUT.titleGap),
      top: y,
      bottom: roundCoordinate(y + block.height),
      left: anchor === "end" ? roundCoordinate(anchorX - block.width) : anchorX,
      right: anchor === "end" ? anchorX : roundCoordinate(anchorX + block.width),
    };
  });

  const leftCallouts = placeCallouts(leftMeasured, "end", leftCalloutRightX, yTop, yBot);
  const rightCallouts = placeCallouts(rightMeasured, "start", rightCalloutLeftX, -yBot, -yTop);

  const x0 = xTermTopLeft - RIBBON.foldCount * RIBBON.pitch;
  const farLeftTailX = roundCoordinate(x0 + backSlope * (yStub - yTop));
  const ribbonExtX = Math.max(Math.abs(farLeftTailX), Math.abs(xTip));
  const ribbonExtY = yArrowBot;

  const minX = Math.min(-ribbonExtX, ...leftCallouts.map((item) => item.left), ...rightCallouts.map((item) => item.left));
  const maxX = Math.max(ribbonExtX, ...leftCallouts.map((item) => item.right), ...rightCallouts.map((item) => item.right));
  const minY = Math.min(-ribbonExtY, ...leftCallouts.map((item) => item.top), ...rightCallouts.map((item) => item.top));
  const maxY = Math.max(ribbonExtY, ...leftCallouts.map((item) => item.bottom), ...rightCallouts.map((item) => item.bottom));

  return {
    width: evenCeil(maxX - minX + padding * 2),
    height: evenCeil(maxY - minY + padding * 2),
    shiftX: roundCoordinate(padding - minX),
    shiftY: roundCoordinate(padding - minY),
    center: {
      points: centerPoints,
      textBlock: centerBlock,
      textY: roundCoordinate(-centerBlock.height / 2),
    },
    left: {
      icon: left.icon,
      ribbon: leftRibbon,
      callouts: leftCallouts,
    },
    right: {
      icon: right.icon,
      ribbon: rightRibbon,
      callouts: rightCallouts,
    },
  };
}

function BackFoldPath({ d, fill, theme, keyTag }) {
  if (theme.mode === "dark") {
    return <path d={d} fill={mixHex(fill, theme.colors.soft, FOLD_SHADE.darkShade)} />;
  }
  const darkAnchor = theme.colors.strong;
  const gradientId = scopedId("origami-fold", [keyTag, fill, darkAnchor]);
  return <g>
    <defs>
      <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={mixHex(fill, darkAnchor, FOLD_SHADE.lightTop)} />
        <stop offset="0.5" stopColor={mixHex(fill, darkAnchor, FOLD_SHADE.lightMid)} />
        <stop offset="1" stopColor={mixHex(fill, darkAnchor, FOLD_SHADE.lightBottom)} />
      </linearGradient>
    </defs>
    <path d={d} fill={`url(#${gradientId})`} />
  </g>;
}

function ArrowHeadIcon({ icon, center, sideFill, theme }) {
  const isLogo = icon.startsWith("thesvg-color:");
  const size = RIBBON.iconSize;
  const x = roundCoordinate(center[0] - size / 2);
  const y = roundCoordinate(center[1] - size / 2);
  if (isLogo) {
    return <g>
      <circle cx={center[0]} cy={center[1]} r={roundCoordinate(size / 2 + RIBBON.logoDiscPad)} fill={theme.colors.logoSurface} />
      <Icon icon={icon} x={x} y={y} size={size} />
    </g>;
  }
  return <Icon icon={icon} x={x} y={y} size={size} color={textOn(sideFill)} />;
}

function RibbonSide({ side, sideName, fill, theme, panelTreatment }) {
  const shadedTitle = accentShade(fill, theme);
  const titleColor = contrastRatio(shadedTitle, theme.colors.soft) >= 4.5 ? shadedTitle : theme.colors.strong;
  const lightGradId = scopedId("origami-front", [sideName, fill, theme.colors.surface, theme.colors.strong]);

  return <g>
    <BackFoldPath d={side.ribbon.tailPath} fill={fill} theme={theme} keyTag={`${sideName}-tail`} />
    {side.ribbon.backFolds.map((points, index) => (
      <BackFoldPath key={`${sideName}-back-${index}`} d={roundedPolygonPath(points, RIBBON.panelRadius)} fill={fill} theme={theme} keyTag={`${sideName}-fold`} />
    ))}
    {side.ribbon.frontPanels.map((points, index) => (
      <StyleShape key={`${sideName}-front-${index}`} points={points} color={fill} treatment={panelTreatment} radius={RIBBON.panelRadius} light="upright" />
    ))}
    <g>
      <path d={side.ribbon.arrowPath} fill={fill} />
      {theme.mode !== "dark" && <g>
        <defs>
          <linearGradient id={lightGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={theme.colors.surface} stopOpacity="0.16" />
            <stop offset="0.55" stopColor={theme.colors.surface} stopOpacity="0" />
            <stop offset="1" stopColor={theme.colors.strong} stopOpacity="0.06" />
          </linearGradient>
        </defs>
        <path d={side.ribbon.arrowPath} fill={`url(#${lightGradId})`} />
      </g>}
      <ArrowHeadIcon icon={side.icon} center={side.ribbon.iconCenter} sideFill={fill} theme={theme} />
    </g>
    {side.callouts.map((callout, index) => (
      <g key={`${sideName}-callout-${index}`}>
        <TextLines textLines={callout.titleBlock} x={callout.x} y={callout.titleY} anchor={callout.anchor} color={titleColor} />
        <TextLines textLines={callout.descBlock} x={callout.x} y={callout.descY} anchor={callout.anchor} color={theme.colors.body} />
      </g>
    ))}
  </g>;
}

export function ConvergingOrigamiRibbonsBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const [leftFill, rightFill] = options.accents;
  const centerFill = theme.mode === "dark" ? colors.surface : colors.strong;

  const geometry = styleGeometry(options);
  const panelTreatment = { ...geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const centerTreatment = {
    ...geometry,
    options: { ...options, cardFill: "solid", borderWeight: theme.mode === "dark" ? "fine" : "none", shadow: "none" },
  };

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      <RibbonSide side={layout.left} sideName="left" fill={leftFill} theme={theme} panelTreatment={panelTreatment} />
      <RibbonSide side={layout.right} sideName="right" fill={rightFill} theme={theme} panelTreatment={panelTreatment} />
      <StyleShape points={layout.center.points} color={centerFill} treatment={centerTreatment} radius={CENTER.radius} light="upright">
        <TextLines textLines={layout.center.textBlock} x={0} y={layout.center.textY} anchor="middle" />
      </StyleShape>
    </g>
  </g>;
}
