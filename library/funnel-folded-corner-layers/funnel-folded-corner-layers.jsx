import React from "react";
import {
  Connector, Icon, LINE_WIDTHS, Pill, StyleShape, TYPE_SCALE, TextFitError, TextLines, TitleBlock,
  evenCeil, interiorLabelPoint, itemColors, measurePill, mixHex, rampColors, roundCoordinate,
  roundedPolygonPath, scopedId, styleGeometry, styleText, textOn, trapezoidPoints, useTheme,
  wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Vertical rhythm, taper geometry, and corner rounding for each funnel layer.
const LAYER = Object.freeze({ minHeight: 78, padY: 12, gap: 12, radius: 16, slope: 0.40, shadowDrop: 3, shadowInset: 10 });
// Dimensions of the turned-under right band and folded-over numbered corner flap.
const FOLD = Object.freeze({ bandWidth: 62, heelOut: 14, heelHeight: 16, midFraction: 0.62, edgeFraction: 0.34, shadowWidth: 7, flapShadowDrop: 5 });
// Centered icon and optional value lockup inside each layer's unfolded main face.
const CONTENT = Object.freeze({ iconSize: 26, iconOnlySize: 30, valueGap: 10, padX: 24, minBottomHalf: 106 });
// Stepped right-aligned stage descriptions and horizontal leader connectors on the left.
const SIDE = Object.freeze({
  inkClearance: 12, maxWidth: 218, wordCap: 256, titleGap: 4, leaderLength: 26, textGap: 10, edgeGap: 6 });
// Spacing for the schematic shape note below the funnel.
const NOTE = Object.freeze({ gap: 16 });

const pt = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

// Sampled polygon of the folded-over corner flap inside the rounded top-right corner, so interiorLabelPoint finds the
// roomiest center clear of the curved outer edge as well as both fold creases.
function sampledFlapPolygon({ xTR, xBR, yTop, height, radius }) {
  const dx = xBR - xTR;
  const fTop = [xTR - FOLD.bandWidth, yTop];
  const pMid = [xTR - FOLD.bandWidth + dx * FOLD.midFraction, yTop + height * FOLD.midFraction];
  const pEdge = [xTR + dx * FOLD.edgeFraction, yTop + height * FOLD.edgeFraction];
  const rightLen = Math.hypot(dx, height);
  const dist = Math.min(radius, FOLD.bandWidth * 0.45, rightLen * FOLD.edgeFraction * 0.85);
  const enter = [xTR - dist, yTop];
  const leave = [xTR + (dx * dist) / rightLen, yTop + (height * dist) / rightLen];
  const arc = [];
  for (let step = 0; step <= 6; step += 1) {
    const t = step / 6;
    const u = 1 - t;
    arc.push([
      u * u * enter[0] + 2 * u * t * xTR + t * t * leave[0],
      u * u * enter[1] + 2 * u * t * yTop + t * t * leave[1],
    ]);
  }
  return [[fTop, ...arc, pEdge, pMid]];
}

// Geometry for the turned-under right band, cast crease shadow, and folded-over corner flap, all clipped to the outer
// rounded trapezoid so seams hug the rounded silhouette cleanly.
function foldGeometry({ xTR, xBR, yTop, yBottom, height }) {
  const dx = xBR - xTR;
  const bandW = FOLD.bandWidth;
  const topInner = [xTR - bandW, yTop];
  const botInner = [xBR - bandW, yBottom];
  const heelFoot = [xBR - bandW - FOLD.heelOut, yBottom];
  const heelFrac = FOLD.heelHeight / height;
  const heelJoin = [xBR - bandW - dx * heelFrac, yBottom - FOLD.heelHeight];
  const pMid = [xTR - bandW + dx * FOLD.midFraction, yTop + height * FOLD.midFraction];
  const pEdge = [xTR + dx * FOLD.edgeFraction, yTop + height * FOLD.edgeFraction];

  const underPath = [
    `M${pt(topInner[0], yTop - 2)}`,
    `L${pt(xTR + 4, yTop - 2)}`,
    `L${pt(xBR + 4, yBottom + 2)}`,
    `L${pt(heelFoot[0], yBottom + 2)}`,
    `L${pt(heelFoot[0], yBottom)}`,
    `Q${pt(botInner[0], botInner[1])} ${pt(heelJoin[0], heelJoin[1])}`,
    `L${pt(topInner[0], yTop - 2)}Z`,
  ].join("");

  const shadowOff = FOLD.shadowWidth;
  const creaseShadowPath = [
    `M${pt(topInner[0] - shadowOff, yTop - 2)}`,
    `L${pt(topInner[0] + 2, yTop - 2)}`,
    `L${pt(heelJoin[0] + 2, heelJoin[1])}`,
    `Q${pt(botInner[0], botInner[1])} ${pt(heelFoot[0], yBottom + 2)}`,
    `L${pt(heelFoot[0] - shadowOff, yBottom + 2)}`,
    `Q${pt(botInner[0] - shadowOff, botInner[1])} ${pt(heelJoin[0] - shadowOff, heelJoin[1])}`,
    `Z`,
  ].join("");

  const flapPath = [
    `M${pt(topInner[0], yTop - 2)}`,
    `L${pt(xTR + 4, yTop - 2)}`,
    `L${pt(xTR + 4, pEdge[1])}`,
    `L${pt(pEdge[0], pEdge[1])}`,
    `L${pt(pMid[0], pMid[1])}`,
    `Z`,
  ].join("");

  const flapShadowPath = [
    `M${pt(pMid[0], pMid[1])}`,
    `L${pt(pEdge[0], pEdge[1])}`,
    `L${pt(pEdge[0] - 2, pEdge[1] + FOLD.flapShadowDrop)}`,
    `L${pt(pMid[0] - 2, pMid[1] + FOLD.flapShadowDrop)}`,
    `Z`,
  ].join("");

  return { underPath, creaseShadowPath, flapPath, flapShadowPath, pMid, pEdge };
}

export function layoutFoldedCornerFunnel(stages, measureText, options = {}, label) {
  const treatment = styleGeometry({
    cardFill: "solid",
    borderWeight: "none",
    shadow: "none",
    spacing: "balanced",
    typography: options.typography || "balanced",
  });
  const textStyle = styleText(options);
  const blockStyle = { title: textStyle.title, description: TYPE_SCALE.small, gap: SIDE.titleGap };
  const hasValues = stages.some((stage) => stage.value !== undefined);
  const iconSize = hasValues ? CONTENT.iconSize : CONTENT.iconOnlySize;

  const measured = stages.map((stage, index) => {
    const textBlock = wrapTitleBlock(
      { title: stage.title, description: stage.description },
      { maxWidth: SIDE.maxWidth, wordCap: Math.ceil(SIDE.wordCap * treatment.textScale), measureText, style: blockStyle },
    );
    const value = stage.value !== undefined
      ? wrapLines(stage.value, { style: textStyle.title, maxWidth: 160, wordCap: 200, measureText })
      : null;
    const number = wrapLines(String(index + 1), { style: TYPE_SCALE.smallStrong, maxWidth: 24, measureText });
    const contentWidth = value ? iconSize + CONTENT.valueGap + value.width : iconSize;
    return { ...stage, textBlock, value, number, contentWidth };
  });

  const layerHeight = evenCeil(Math.max(
    LAYER.minHeight,
    ...measured.map((item) => item.textBlock.height + LAYER.padY * 2),
  ));
  const pitch = layerHeight + LAYER.gap;
  const insetPerLayer = roundCoordinate(layerHeight * LAYER.slope);
  const insetPerGap = roundCoordinate(LAYER.gap * LAYER.slope);
  const insetPerPitch = insetPerLayer + insetPerGap;
  const cornerRadius = Math.min(LAYER.radius, Math.floor(layerHeight * 0.24));

  const maxContentWidth = Math.max(...measured.map((item) => item.contentWidth));
  const minBottomHalf = Math.ceil((maxContentWidth + CONTENT.padX * 2 + FOLD.bandWidth) / 2 - insetPerLayer / 2);
  const bottomHalf = evenCeil(Math.max(CONTENT.minBottomHalf, minBottomHalf));
  const count = measured.length;
  const topHalf0 = bottomHalf + insetPerLayer + (count - 1) * insetPerPitch;
  const leaderSpan = SIDE.textGap + SIDE.leaderLength + SIDE.edgeGap;

  // Compute the funnel axis so every stepped left text block clears x = 0 cleanly.
  const minAxis = Math.max(
    topHalf0,
    ...measured.map((item, index) => {
      const topHalf = topHalf0 - index * insetPerPitch;
      const midHalf = topHalf - insetPerLayer / 2;
      return item.textBlock.width + leaderSpan + midHalf;
    }),
  );
  const axis = evenCeil(minAxis + SIDE.inkClearance);
  const contentAxis = roundCoordinate(axis - FOLD.bandWidth / 2);

  const layers = measured.map((item, index) => {
    const yTop = index * pitch;
    const yBottom = yTop + layerHeight;
    const yMid = roundCoordinate(yTop + layerHeight / 2);
    const topHalf = roundCoordinate(topHalf0 - index * insetPerPitch);
    const bottomHalfLayer = roundCoordinate(topHalf - insetPerLayer);
    const midHalf = roundCoordinate((topHalf + bottomHalfLayer) / 2);
    const points = trapezoidPoints({ axis, top: yTop, bottom: yBottom, topHalfWidth: topHalf, bottomHalfWidth: bottomHalfLayer });
    const xTR = points[1][0];
    const xBR = points[2][0];
    const leftEdgeMid = roundCoordinate(axis - midHalf);
    const textRight = roundCoordinate(leftEdgeMid - leaderSpan);
    const textY = roundCoordinate(yMid - item.textBlock.height / 2);
    const leaderX1 = roundCoordinate(textRight + SIDE.textGap);
    const leaderX2 = roundCoordinate(leftEdgeMid - SIDE.edgeGap);

    const usableWidth = midHalf * 2 - FOLD.bandWidth - CONTENT.padX * 2;
    if (item.contentWidth > usableWidth + 0.5) {
      throw new TextFitError(`Stage ${index + 1} content does not fit inside its unfolded funnel face`);
    }

    const flapPoly = sampledFlapPolygon({ xTR, xBR, yTop, height: layerHeight, radius: cornerRadius });
    const numberAt = interiorLabelPoint([flapPoly]);
    const numberRadius = Math.hypot(item.number.width / 2, item.number.height / 2);
    if (numberAt.clearance < numberRadius + 2) {
      throw new TextFitError(`Stage ${index + 1} number does not fit inside its folded corner`);
    }

    const fold = foldGeometry({ xTR, xBR, yTop, yBottom, height: layerHeight });
    return {
      ...item,
      yTop,
      yBottom,
      yMid,
      topHalf,
      bottomHalf: bottomHalfLayer,
      points,
      outerPath: roundedPolygonPath(points, cornerRadius),
      textRight,
      textY,
      leaderX1,
      leaderX2,
      numberAt,
      fold,
    };
  });

  const note = measurePill(label("Schematic shape"), { measureText });
  const funnelBottom = layers.at(-1).yBottom + LAYER.shadowDrop;
  const noteTop = evenCeil(funnelBottom + NOTE.gap);
  const noteX = roundCoordinate(Math.max(0, axis - note.width / 2));
  const width = evenCeil(Math.max(axis + topHalf0 + 4, noteX + note.width));
  const height = evenCeil(noteTop + note.height);

  return {
    width,
    height,
    axis,
    contentAxis,
    layerHeight,
    cornerRadius,
    iconSize,
    treatment,
    layers,
    note,
    noteTop,
    noteX,
  };
}

function FunnelLayer({ layer, color, layout, theme }) {
  const dark = theme.mode === "dark";
  const [light, shade] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const underFill = mixHex(color, shade, dark ? 0.28 : 0.22);
  const flapFill = mixHex(color, shade, dark ? 0.46 : 0.40);
  const creaseShadowFill = mixHex(color, shade, 0.24);
  const flapShadowFill = mixHex(color, shade, 0.52);
  const creaseHighlight = mixHex(color, light, 0.34);
  const mainInk = textOn(color);
  const flapInk = textOn(flapFill);
  const clipId = scopedId("folded-funnel-layer", [layer.outerPath]);

  const contentLeft = roundCoordinate(layout.contentAxis - layer.contentWidth / 2);
  const iconY = roundCoordinate(layer.yMid - layout.iconSize / 2);

  // Crisp subtle cast shadow lip under each layer on light ground.
  const shadowPoints = [
    [layer.points[3][0] + LAYER.shadowInset, layer.yBottom - 6],
    [layer.points[2][0] - LAYER.shadowInset, layer.yBottom - 6],
    [layer.points[2][0] - LAYER.shadowInset - 2, layer.yBottom + LAYER.shadowDrop],
    [layer.points[3][0] + LAYER.shadowInset + 2, layer.yBottom + LAYER.shadowDrop],
  ];

  return (
    <g>
      <TitleBlock titleBlock={layer.textBlock} x={layer.textRight} y={layer.textY} anchor="end" />
      <Connector
        x1={layer.leaderX1}
        y1={layer.yMid}
        x2={layer.leaderX2}
        y2={layer.yMid}
        lineWidth={LINE_WIDTHS.light}
        head={{ length: 6, halfWidth: 6 }}
        headStyle="dot"
      />
      {!dark && <path d={roundedPolygonPath(shadowPoints, 4)} fill={theme.colors.strong} opacity={0.07} />}
      <StyleShape
        points={layer.points}
        color={color}
        radius={layout.cornerRadius}
        treatment={layout.treatment}
        light="upright"
      />
      <defs>
        <clipPath id={clipId}><path d={layer.outerPath} /></clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        {!dark && <path d={layer.fold.creaseShadowPath} fill={creaseShadowFill} opacity={0.34} />}
        <path d={layer.fold.underPath} fill={underFill} />
        {!dark && <path d={layer.fold.flapShadowPath} fill={flapShadowFill} opacity={0.26} />}
        <path d={layer.fold.flapPath} fill={flapFill} />
        <line
          x1={roundCoordinate(layer.fold.pMid[0])}
          y1={roundCoordinate(layer.fold.pMid[1])}
          x2={roundCoordinate(layer.fold.pEdge[0])}
          y2={roundCoordinate(layer.fold.pEdge[1])}
          stroke={creaseHighlight}
          strokeWidth={LINE_WIDTHS.hairline}
          opacity={dark ? 0.25 : 0.45}
        />
        <TextLines
          textLines={layer.number}
          x={layer.numberAt.x}
          y={roundCoordinate(layer.numberAt.y - layer.number.height / 2)}
          anchor="middle"
          textColor={flapInk}
        />
      </g>
      <Icon icon={layer.icon} x={contentLeft} y={iconY} size={layout.iconSize} color={mainInk} />
      {layer.value && (
        <TextLines
          textLines={layer.value}
          x={roundCoordinate(contentLeft + layout.iconSize + CONTENT.valueGap)}
          y={roundCoordinate(layer.yMid - layer.value.height / 2)}
          anchor="start"
          textColor={mainInk}
        />
      )}
    </g>
  );
}

export function FoldedCornerFunnelBody({ layout, options = {} }) {
  const theme = useTheme();
  const baseAccent = options.accent ?? theme.colors.accent;
  const colors = options.colors === "palette"
    ? itemColors(layout.layers.length, { ...options, accent: baseAccent, palette: options.palette || theme.colors.palette })
    : rampColors(baseAccent, layout.layers.length, { faintest: 0.64, deepest: 0.04, theme });

  return (
    <g>
      {layout.layers.map((layer, index) => (
        <FunnelLayer key={index} layer={layer} color={colors[index]} layout={layout} theme={theme} />
      ))}
      <Pill variant="tint" pill={layout.note} x={layout.noteX} y={layout.noteTop} color={theme.colors.muted} />
    </g>
  );
}
