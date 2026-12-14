import React from "react";
import {
  Icon,
  TitleBlock,
  TYPE_SCALE,
  accentPaint,
  evenCeil,
  mixHex,
  rampColors,
  roundCoordinate,
  roundedPolygonPath,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Geometric constants for the four-way mirrored converging arrows and central hexagon.
const CONVERGE = Object.freeze({
  slopeDeg: 56,
  seamGap: 14,
  midRowGap: 14,
  hexCornerRadius: 14,
  hexInnerInset: 7,
  hexPadX: 20,
  hexPadY: 18,
  hexMinHalfHeight: 62,
  hexMinFlatHalf: 52,
  wingPadY: 16,
  wingPadRight: 16,
  wingPadLeft: 10,
  wingTextWidth: 178,
  hubTextWidth: 142,
  earRadius: 31,
  earCenterLiftRatio: 0.62,
  earBezel: 6,
  earIconSize: 24,
  dartSize: 5,
});

const SLOPE_RAD = (CONVERGE.slopeDeg * Math.PI) / 180;
const COS_A = Math.cos(SLOPE_RAD);
const SIN_A = Math.sin(SLOPE_RAD);
const TAN_A = Math.tan(SLOPE_RAD);

// Mirrors a top-left canonical point (dx, dy) around (cx, cy) into any of the four quadrants.
function mirrorPoint(cx, cy, dx, dy, sx, sy) {
  return [roundCoordinate(cx + sx * dx), roundCoordinate(cy + sy * dy)];
}

// Builds the closed SVG path for one pill-backed mitered wing banner in quadrant (sx, sy).
function wingBannerPath({ cx, cy, xCap, xInnerBot, xInnerTop, yTop, yBot, rCap, sx, sy }) {
  const pt = (x, y) => mirrorPoint(cx, cy, x, y, sx, sy);
  const [itx, ity] = pt(xInnerTop, yTop);
  const [ibx, iby] = pt(xInnerBot, yBot);
  const [cbx, cby] = pt(xCap, yBot);
  const [ctx, cty] = pt(xCap, yTop);
  // Reflection across an odd number of axes flips arc sweep orientation.
  const sweep = sx * sy > 0 ? 1 : 0;
  return [
    `M${itx} ${ity}`,
    `L${ibx} ${iby}`,
    `L${cbx} ${cby}`,
    `A${rCap} ${rCap} 0 0 ${sweep} ${ctx} ${cty}`,
    `Z`,
  ].join("");
}

// Builds both the outer folded teardrop bezel and its uniformly inset inner pocket in quadrant (sx, sy).
function foldedEarGeometry({ cx, cy, xInnerTop, yTop, sx, sy }) {
  const r = CONVERGE.earRadius;
  const hE = r * CONVERGE.earCenterLiftRatio;
  const b = CONVERGE.earBezel;

  // Canonical top-left coordinates relative to (cx, cy), where yTop < 0 and xInnerTop < 0.
  const vx = xInnerTop;
  const vy = yTop;
  const t = (hE + r * COS_A) / SIN_A;
  const tx = vx - t * COS_A;
  const ty = vy - t * SIN_A;
  const ex = tx - r * SIN_A;
  const ey = ty + r * COS_A;
  const lx = ex - Math.sqrt(r * r - hE * hE);
  const ly = vy;

  // Uniform inward parallel offset by earBezel from the circular lobe, diagonal leg, and horizontal crease.
  const rIn = r - b;
  const yIn = vy - b;
  const hIn = yIn - ey;
  const lInX = ex - Math.sqrt(Math.max(0, rIn * rIn - hIn * hIn));
  const tInX = ex + rIn * SIN_A;
  const tInY = ey - rIn * COS_A;
  const vInX = vx - (b * (1 + COS_A)) / SIN_A;

  const pt = (x, y) => mirrorPoint(cx, cy, x, y, sx, sy);
  const [oLx, oLy] = pt(lx, ly);
  const [oTx, oTy] = pt(tx, ty);
  const [oVx, oVy] = pt(vx, vy);

  const [iLx, iLy] = pt(lInX, yIn);
  const [iTx, iTy] = pt(tInX, tInY);
  const [iVx, iVy] = pt(vInX, yIn);

  const sweep = sx * sy > 0 ? 1 : 0;
  const outerPath = `M${oLx} ${oLy}A${r} ${r} 0 1 ${sweep} ${oTx} ${oTy}L${oVx} ${oVy}Z`;
  const innerPath = `M${iLx} ${iLy}A${rIn} ${rIn} 0 1 ${sweep} ${iTx} ${iTy}L${iVx} ${iVy}Z`;

  // Optical center inside the teardrop pocket for the icon.
  const [iconCx, iconCy] = pt(ex + 3, ey - 2);
  return {
    outerPath,
    innerPath,
    iconX: roundCoordinate(iconCx - CONVERGE.earIconSize / 2),
    iconY: roundCoordinate(iconCy - CONVERGE.earIconSize / 2),
    topReach: Math.abs(vy - (hE + r)),
  };
}

// Small directional chevron dart centered in the diagonal seam channel pointing inward into the hexagon.
function seamDartPath({ cx, cy, hexFlatHalf, hexHalfHeight, seamGap, sx, sy }) {
  const midDiagX = -(hexFlatHalf + hexHalfHeight / (2 * TAN_A));
  const midDiagY = -hexHalfHeight / 2;
  const centerX = midDiagX - (seamGap / 2) * SIN_A;
  const centerY = midDiagY - (seamGap / 2) * COS_A;
  const s = CONVERGE.dartSize;

  // Inward normal into the hexagon is (+SIN_A, +COS_A); tangent along the face is (+COS_A, -SIN_A).
  const tip = mirrorPoint(cx, cy, centerX + s * 0.7 * SIN_A, centerY + s * 0.7 * COS_A, sx, sy);
  const wingA = mirrorPoint(
    cx,
    cy,
    centerX - s * 0.55 * SIN_A + s * 0.75 * COS_A,
    centerY - s * 0.55 * COS_A - s * 0.75 * SIN_A,
    sx,
    sy,
  );
  const wingB = mirrorPoint(
    cx,
    cy,
    centerX - s * 0.55 * SIN_A - s * 0.75 * COS_A,
    centerY - s * 0.55 * COS_A + s * 0.75 * SIN_A,
    sx,
    sy,
  );
  return `M${wingA[0]} ${wingA[1]}L${tip[0]} ${tip[1]}L${wingB[0]} ${wingB[1]}`;
}

export function layout(parameters, measureText, options = {}) {
  const geometry = styleGeometry(options);
  const textStyle = styleText(options);
  const spacing = geometry.spacing ?? 1;
  const scale = Math.min(1.18, geometry.textScale);

  const hubText = wrapTitleBlock(
    { title: parameters.hub.title, description: parameters.hub.description },
    {
      maxWidth: Math.round(CONVERGE.hubTextWidth * scale),
      wordCap: Infinity,
      measureText,
      style: {
        title: { ...textStyle.title, size: Math.round(16 * scale), lineSpacing: Math.round(21 * scale) },
        description: TYPE_SCALE.small,
        gap: 5,
      },
    },
  );

  const hexHalfHeight = evenCeil(Math.max(CONVERGE.hexMinHalfHeight, hubText.height / 2 + CONVERGE.hexPadY));
  const hexFlatHalf = evenCeil(Math.max(CONVERGE.hexMinFlatHalf, hubText.width / 2 + CONVERGE.hexPadX));
  const hexDiagRun = roundCoordinate(hexHalfHeight / TAN_A);
  const hexHalfWidth = roundCoordinate(hexFlatHalf + hexDiagRun);

  const measuredInputs = parameters.inputs.map((item) => {
    const text = wrapTitleBlock(
      { title: item.title, description: item.description },
      {
        maxWidth: Math.round(CONVERGE.wingTextWidth * scale),
        wordCap: Infinity,
        measureText,
        style: {
          title: textStyle.title,
          description: TYPE_SCALE.small,
          gap: 4,
        },
      },
    );
    return { ...item, text };
  });

  const maxTextHeight = Math.max(...measuredInputs.map((item) => item.text.height));
  const maxTextWidth = Math.max(...measuredInputs.map((item) => item.text.width));
  const wingHeight = evenCeil(Math.max(88, maxTextHeight + CONVERGE.wingPadY * 2));
  const rCap = wingHeight / 2;

  const seamGap = CONVERGE.seamGap + spacing * 2;
  const midRowGap = CONVERGE.midRowGap + spacing * 2;
  const yBot = -midRowGap / 2;
  const yTop = yBot - wingHeight;

  const dxSeam = seamGap / SIN_A;
  const xInnerBot = -(hexHalfWidth + dxSeam) + Math.abs(yBot) / TAN_A;
  const xInnerTop = xInnerBot + wingHeight / TAN_A;
  const xCap = xInnerBot - maxTextWidth - CONVERGE.wingPadRight - CONVERGE.wingPadLeft;
  const xLeftOuter = xCap - rCap;

  const earTopReach = Math.abs(yTop) + CONVERGE.earRadius * (1 + CONVERGE.earCenterLiftRatio);
  const halfWidth = evenCeil(Math.abs(xLeftOuter) + 4);
  const halfHeight = evenCeil(Math.max(earTopReach, hexHalfHeight) + 4);

  const cx = halfWidth;
  const cy = halfHeight;
  const width = halfWidth * 2;
  const height = halfHeight * 2;

  const hexPoints = [
    [cx - hexFlatHalf, cy - hexHalfHeight],
    [cx + hexFlatHalf, cy - hexHalfHeight],
    [cx + hexHalfWidth, cy],
    [cx + hexFlatHalf, cy + hexHalfHeight],
    [cx - hexFlatHalf, cy + hexHalfHeight],
    [cx - hexHalfWidth, cy],
  ];
  const innerInset = CONVERGE.hexInnerInset;
  const innerDiagShift = innerInset / SIN_A;
  const innerHalfHeight = hexHalfHeight - innerInset;
  const innerHalfWidth = hexHalfWidth - innerDiagShift;
  const innerFlatHalf = innerHalfWidth - innerHalfHeight / TAN_A;
  const hexInnerPoints = [
    [cx - innerFlatHalf, cy - innerHalfHeight],
    [cx + innerFlatHalf, cy - innerHalfHeight],
    [cx + innerHalfWidth, cy],
    [cx + innerFlatHalf, cy + innerHalfHeight],
    [cx - innerFlatHalf, cy + innerHalfHeight],
    [cx - innerHalfWidth, cy],
  ];

  // Fixed four-way reading order: top-left, top-right, bottom-left, bottom-right.
  const quadrants = [
    { sx: 1, sy: 1 },
    { sx: -1, sy: 1 },
    { sx: 1, sy: -1 },
    { sx: -1, sy: -1 },
  ];

  const wings = measuredInputs.map((item, index) => {
    const { sx, sy } = quadrants[index];
    const bannerPath = wingBannerPath({ cx, cy, xCap, xInnerBot, xInnerTop, yTop, yBot, rCap, sx, sy });
    const ear = foldedEarGeometry({ cx, cy, xInnerTop, yTop, sx, sy });
    const dartPath = seamDartPath({ cx, cy, hexFlatHalf, hexHalfHeight, seamGap, sx, sy });

    const textBandTop = sy > 0 ? cy + yTop : cy - yBot;
    const textY = roundCoordinate(textBandTop + (wingHeight - item.text.height) / 2);
    // Align text cleanly inside the straight rectangular interior of each wing.
    const textX =
      sx > 0
        ? roundCoordinate(cx + xCap + CONVERGE.wingPadLeft)
        : roundCoordinate(cx - xInnerBot + CONVERGE.wingPadRight);

    return {
      ...item,
      sx,
      sy,
      bannerPath,
      ear,
      dartPath,
      textX,
      textY,
    };
  });

  return {
    cx,
    cy,
    width,
    height,
    hubText,
    hexPath: roundedPolygonPath(hexPoints, CONVERGE.hexCornerRadius),
    hexInnerPath: roundedPolygonPath(hexInnerPoints, Math.max(4, CONVERGE.hexCornerRadius - 4)),
    wings,
  };
}

export function Body({ layout: measured, options = {} }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const usePalette = (options.colors ?? "palette") === "palette";
  const wingColors = usePalette
    ? seriesColors(4, { palette: options.palette || theme.colors.palette, theme })
    : rampColors(accent, 4, { faintest: 0.36, deepest: 0, theme });

  const hubFill =
    theme.mode === "dark"
      ? mixHex(theme.colors.surface, accent, 0.22)
      : mixHex(theme.colors.strong, accent, 0.2);
  const hubInk = textOn(hubFill);
  const hubMuted = mixHex(hubInk, hubFill, 0.22);
  const hubInnerStroke = mixHex(hubInk, hubFill, 0.72);

  return (
    <g>
      <g className="diagram-converge-wings">
        {measured.wings.map((wing, index) => {
          const fill = wingColors[index];
          const ink = textOn(fill);
          const mutedInk = mixHex(ink, fill, 0.16);
          const earBezelFill = mixHex(fill, theme.colors.strong, 0.32);
          const iconColor = accentPaint(fill, "tint", theme).icon;

          return (
            <g key={index}>
              <path d={wing.ear.outerPath} fill={earBezelFill} />
              <path d={wing.ear.innerPath} fill={theme.colors.surface} />
              <Icon
                icon={wing.icon}
                x={wing.ear.iconX}
                y={wing.ear.iconY}
                size={CONVERGE.earIconSize}
                color={iconColor}
              />
              <path d={wing.bannerPath} fill={fill} />
              <TitleBlock
                titleBlock={wing.text}
                x={wing.textX}
                y={wing.textY}
                anchor="start"
                textColor={ink}
                mutedColor={mutedInk}
              />
              <path
                d={wing.dartPath}
                fill="none"
                stroke={theme.colors.line}
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          );
        })}
      </g>

      <g className="diagram-converge-hub">
        <path d={measured.hexPath} fill={hubFill} stroke={theme.colors.edge} strokeWidth={1.5} />
        <path d={measured.hexInnerPath} fill="none" stroke={hubInnerStroke} strokeWidth={1} />
        <TitleBlock
          titleBlock={measured.hubText}
          x={measured.cx}
          y={roundCoordinate(measured.cy - measured.hubText.height / 2)}
          anchor="middle"
          textColor={hubInk}
          mutedColor={hubMuted}
        />
      </g>
    </g>
  );
}
