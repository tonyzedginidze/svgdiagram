import React from "react";
import {
  Connector, Icon, LINE_WIDTHS, Marker, TYPE_SCALE, TextLines, TitleBlock, evenCeil, itemColors,
  markerExtent, mixHex, rampColors, roundCoordinate, scopedId, styleText, textOn,
  useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Chevron banner proportions, rolled left spine, origami under-fold pennant tail, and 3D right bevel.
const BANNER = Object.freeze({
  height: 112,
  minPitch: 188,
  pointDepth: 34,
  spineWidth: 11,
  spineRadius: 7,
  foldWidth: 28,
  foldDrop: 14,
  tailDrop: 28,
  bevelThickness: 5,
  shadowShift: 8,
  iconSize: 34,
  numPadX: 20,
  numPadY: 16,
});
// Vertical drop stem, hollow ring marker, and centered caption column below each chevron.
const CAPTION = Object.freeze({
  maxWidth: 164,
  colGap: 22,
  titleGap: 4,
  stemTopGap: 14,
  stemLength: 32,
  markerSize: "sm",
  markerGap: 12,
});

const pt = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const polyPath = (points) => `M${points.map(([x, y]) => pt(x, y)).join("L")}Z`;

// Builds all geometric facets of one origami-folded chevron banner:
// 1. Rolled left spine wrapping downward into the fold
// 2. Dark recessed triangular under-fold pocket
// 3. Angled lower paper pennant tail
// 4. Main flat chevron face
// 5. Lower-right 3D extruded bevel edge + diagonal cast shadow on the next chevron
function chevronGeometry(xFrontLeft, pitch, yTop) {
  const h = BANNER.height;
  const yBot = yTop + h;
  const yMid = roundCoordinate(yTop + h / 2);
  const xSpine = xFrontLeft - BANNER.spineWidth;
  const xShoulder = xFrontLeft + pitch;
  const xTip = xShoulder + BANNER.pointDepth;
  const xFoldEnd = xFrontLeft + BANNER.foldWidth;
  const yFoldKnee = yBot + BANNER.foldDrop;
  const yTailTip = yBot + BANNER.tailDrop;
  const sr = BANNER.spineRadius;

  // Rolled left spine: rounded top-left corner, curves gently inward at bottom-left knee.
  const spinePath = [
    `M${pt(xFrontLeft, yTop)}`,
    `H${roundCoordinate(xSpine + sr)}`,
    `Q${pt(xSpine, yTop)} ${pt(xSpine, yTop + sr)}`,
    `V${roundCoordinate(yFoldKnee - 4)}`,
    `Q${pt(xSpine, yFoldKnee)} ${pt(xSpine + 4, yFoldKnee)}`,
    `L${pt(xFrontLeft, yBot)}Z`,
  ].join("");

  // Dark recessed under-fold triangle tucked beneath the bottom-left edge of the banner.
  const recessPath = polyPath([
    [xSpine + 2, yFoldKnee],
    [xFrontLeft, yBot],
    [xFoldEnd, yBot],
  ]);

  // Origami pennant flap folding down-right from the bottom-left crease.
  const tailPath = polyPath([
    [xSpine + 2, yFoldKnee],
    [xFoldEnd, yBot],
    [xFoldEnd, yTailTip],
  ]);

  // Main front chevron face (slight soft corner at top-right and bottom-right shoulders).
  const facePath = [
    `M${pt(xFrontLeft, yTop)}`,
    `L${pt(xShoulder - 4, yTop)}`,
    `Q${pt(xShoulder, yTop)} ${pt(xShoulder + 3, yTop + 4)}`,
    `L${pt(xTip, yMid)}`,
    `L${pt(xShoulder + 3, yBot - 4)}`,
    `Q${pt(xShoulder, yBot)} ${pt(xShoulder - 4, yBot)}`,
    `L${pt(xFrontLeft, yBot)}Z`,
  ].join("");

  // Lower-right 3D edge thickness lip along the bottom chevron bevel.
  const bt = BANNER.bevelThickness;
  const bevelPath = polyPath([
    [xTip, yMid],
    [xTip + bt * 0.7, yMid + bt * 0.4],
    [xShoulder + 3 + bt * 0.6, yBot + bt * 0.4],
    [xShoulder - 4, yBot],
    [xShoulder + 2, yBot - 3],
  ]);

  // Subtle diagonal cast shadow falling onto the next chevron's left edge behind the pointed nose.
  const sh = BANNER.shadowShift;
  const castShadowPath = polyPath([
    [xShoulder, yTop + 4],
    [xTip, yMid],
    [xShoulder, yBot],
    [xShoulder + sh, yBot],
    [xTip + sh, yMid],
    [xShoulder + sh, yTop + 4],
  ]);

  return {
    xSpine,
    xFrontLeft,
    xShoulder,
    xTip,
    yTop,
    yMid,
    yBot,
    spinePath,
    recessPath,
    tailPath,
    facePath,
    bevelPath,
    castShadowPath,
  };
}

export function layoutOrigamiChevron(steps, measureText, options = {}) {
  const textStyle = styleText(options);
  const blockStyle = { title: textStyle.title, description: TYPE_SCALE.small, gap: CAPTION.titleGap };
  const numStyle = styleText({ typography: "poster" }).title;

  const measured = steps.map((step, index) => {
    const textBlock = wrapTitleBlock(
      { title: step.title, description: step.description },
      { maxWidth: CAPTION.maxWidth, wordCap: Infinity, measureText, style: blockStyle },
    );
    const number = wrapLines(String(index + 1).padStart(2, "0"), { style: numStyle, maxWidth: 48, measureText });
    return { ...step, textBlock, number };
  });

  const maxCaptionWidth = Math.max(...measured.map((item) => item.textBlock.width));
  const pitch = evenCeil(Math.max(BANNER.minPitch, maxCaptionWidth + CAPTION.colGap));
  const yTop = 6;
  const leftStart = evenCeil(Math.max(BANNER.spineWidth + 4, maxCaptionWidth / 2 - pitch / 2 + 4));
  const markerR = markerExtent(CAPTION.markerSize, "hollow");

  const banners = measured.map((item, index) => {
    const xFrontLeft = leftStart + index * pitch;
    const geom = chevronGeometry(xFrontLeft, pitch, yTop);
    // Clear of the previous chevron's overlapping nose on steps 2..N:
    // At yNum (top quarter), the previous chevron's top slope is only ~12px past xFrontLeft.
    const numX = roundCoordinate(xFrontLeft + (index === 0 ? BANNER.numPadX : BANNER.numPadX + 12));
    const numY = roundCoordinate(yTop + BANNER.numPadY);
    // Icon sits cleanly in the right-center of the front face, clear of both the number and previous nose.
    const iconCenterX = roundCoordinate(xFrontLeft + pitch * 0.64);
    const iconCenterY = roundCoordinate(geom.yMid + 8);
    // Caption center aligns beneath the visual center of each chevron's body.
    const centerX = roundCoordinate(xFrontLeft + pitch * 0.52);
    const stemY1 = geom.yBot + CAPTION.stemTopGap;
    const markerY = roundCoordinate(stemY1 + CAPTION.stemLength + markerR);
    const stemY2 = roundCoordinate(markerY - markerR);
    const captionY = roundCoordinate(markerY + markerR + CAPTION.markerGap);

    return {
      ...item,
      index,
      geom,
      numX,
      numY,
      iconX: roundCoordinate(iconCenterX - BANNER.iconSize / 2),
      iconY: roundCoordinate(iconCenterY - BANNER.iconSize / 2),
      centerX,
      stemY1,
      stemY2,
      markerY,
      captionY,
    };
  });

  const last = banners.at(-1);
  const maxCaptionBottom = Math.max(...banners.map((b) => b.captionY + b.textBlock.height));
  const width = evenCeil(Math.max(last.geom.xTip + BANNER.bevelThickness + 8, last.centerX + last.textBlock.width / 2 + 6));
  const height = evenCeil(maxCaptionBottom + 6);

  return { width, height, pitch, banners };
}

export function OrigamiChevronBody({ layout, options = {} }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const [light, shade] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const baseAccent = options.accent ?? theme.colors.accent;
  const colors = options.colors === "palette"
    ? itemColors(layout.banners.length, { ...options, accent: baseAccent, palette: options.palette || theme.colors.palette })
    : rampColors(baseAccent, layout.banners.length, { faintest: 0.58, deepest: 0.04, theme });

  // Paint right-to-left so each chevron's pointed nose overlaps the next chevron's rolled left spine cleanly.
  const ordered = [...layout.banners].reverse();

  return (
    <g>
      <defs>
        {layout.banners.map((banner, index) => {
          const color = colors[index];
          const id = scopedId("origami-chevron-grad", [index, color, light, shade]);
          return (
            <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={mixHex(color, light, dark ? 0.12 : 0.16)} />
              <stop offset="0.55" stopColor={color} />
              <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.14 : 0.08)} />
            </linearGradient>
          );
        })}
      </defs>

      {ordered.map((banner) => {
        const color = colors[banner.index];
        const gradId = scopedId("origami-chevron-grad", [banner.index, color, light, shade]);
        const spineFill = mixHex(color, shade, dark ? 0.34 : 0.24);
        const recessFill = mixHex(color, shade, dark ? 0.56 : 0.48);
        const tailFill = mixHex(color, shade, dark ? 0.20 : 0.14);
        const bevelFill = mixHex(color, shade, dark ? 0.44 : 0.34);
        const creaseHighlight = mixHex(color, light, 0.32);
        const ink = textOn(color);
        const stemColor = mixHex(color, theme.colors.line, 0.35);
        const isLast = banner.index === layout.banners.length - 1;

        return (
          <g key={banner.index}>
            {/* Drop stem, hollow ring marker, and centered caption */}
            <Connector
              x1={banner.centerX}
              y1={banner.stemY1}
              x2={banner.centerX}
              y2={banner.stemY2}
              color={stemColor}
              lineWidth={LINE_WIDTHS.light}
              cap="round"
            />
            <Marker x={banner.centerX} y={banner.markerY} size={CAPTION.markerSize} kind="hollow" color={color} />
            <TitleBlock titleBlock={banner.textBlock} x={banner.centerX} y={banner.captionY} anchor="middle" />

            {/* Cast shadow from this chevron onto the next chevron's left flank */}
            {!dark && !isLast && <path d={banner.geom.castShadowPath} fill={theme.colors.strong} opacity={0.12} />}

            {/* Origami tail + dark recessed under-fold + rolled left spine */}
            <path d={banner.geom.tailPath} fill={tailFill} />
            <path d={banner.geom.recessPath} fill={recessFill} />
            <path d={banner.geom.spinePath} fill={spineFill} />

            {/* 3D lower-right bevel edge + front chevron face */}
            {!dark && <path d={banner.geom.bevelPath} fill={bevelFill} />}
            <path d={banner.geom.facePath} fill={`url(#${gradId})`} />

            {/* Subtle vertical highlight along the folded left spine crease */}
            <line
              x1={roundCoordinate(banner.geom.xFrontLeft + 0.5)}
              y1={roundCoordinate(banner.geom.yTop + 2)}
              x2={roundCoordinate(banner.geom.xFrontLeft + 0.5)}
              y2={roundCoordinate(banner.geom.yBot - 2)}
              stroke={creaseHighlight}
              strokeWidth={LINE_WIDTHS.hairline}
              opacity={dark ? 0.25 : 0.45}
            />

            {/* Step number and icon on the chevron face */}
            <TextLines textLines={banner.number} x={banner.numX} y={banner.numY} anchor="start" textColor={ink} />
            <Icon icon={banner.icon} x={banner.iconX} y={banner.iconY} size={BANNER.iconSize} color={ink} />
          </g>
        );
      })}
    </g>
  );
}
