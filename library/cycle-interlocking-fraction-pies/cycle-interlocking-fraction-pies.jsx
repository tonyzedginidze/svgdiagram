import React from "react";
import {
  Connector,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Marker,
  StableIcon,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  accentShade,
  centeredBaseline,
  evenCeil,
  markerExtent,
  mixHex,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// Interlocking 3/4-circle pie geometry and internal icon/label clearances.
const PIE = Object.freeze({
  minRadius: 96,
  maxRadius: 184,
  iconSize: 26,
  iconLabelGap: 6,
  diameterPad: 11,
  arcPad: 11,
  innerArcInset: 7,
  numberSize: 24,
  creaseRatio: 0.24,
  seamStripRatio: 0.07,
  anchorDegFromSeam: 55,
  faceTitleMaxWidth: 80,
});

// Flanking corner callouts, vertical accent bars, and canvas margins.
const CALLOUT = Object.freeze({
  baseWidth: 212,
  minWidth: 184,
  maxWidth: 248,
  gutter: 32,
  barWidth: 3.5,
  barGap: 11,
  titleGap: 4,
  minVerticalGap: 22,
  padX: 16,
  padY: 16,
});

// Rotate a point (dx, dy) around (0, 0) clockwise by index * 90 degrees.
function rotateQuarter(dx, dy, index) {
  if (index === 0) return [dx, dy];
  if (index === 1) return [-dy, dx];
  if (index === 2) return [-dx, -dy];
  return [dy, -dx];
}

function buildUnitGeometry(cx, cy, R, index) {
  const pt = (dx, dy) => {
    const [rx, ry] = rotateQuarter(dx, dy, index);
    return [roundCoordinate(cx + rx), roundCoordinate(cy + ry)];
  };

  const center = pt(0, -R);
  const origin = pt(0, 0);
  const seamEnd = pt(0, -2 * R);
  const wedgeEnd = pt(R, -R);
  const creaseOuter = pt(R * PIE.creaseRatio, -2 * R);
  const seamStripOuter = pt(R * PIE.seamStripRatio, -2 * R);

  // Semicircle (180 deg clockwise from origin to seamEnd around center).
  const semiPath = `M ${origin[0]} ${origin[1]} A ${R} ${R} 0 0 1 ${seamEnd[0]} ${seamEnd[1]} Z`;

  // Inner concentric arc inside the semicircle for crisp machined finish.
  const innerR = roundCoordinate(R - PIE.innerArcInset);
  const innerStart = pt(-PIE.innerArcInset * 0.5, -PIE.innerArcInset);
  const innerEnd = pt(-PIE.innerArcInset * 0.5, -2 * R + PIE.innerArcInset);
  const innerArcPath = `M ${innerStart[0]} ${innerStart[1]} A ${innerR} ${innerR} 0 0 1 ${innerEnd[0]} ${innerEnd[1]}`;

  // Folded-under quarter-wedge (90 deg clockwise from seamEnd to wedgeEnd around center).
  const wedgePath = `M ${center[0]} ${center[1]} L ${seamEnd[0]} ${seamEnd[1]} A ${R} ${R} 0 0 1 ${wedgeEnd[0]} ${wedgeEnd[1]} Z`;

  // Tapered triangular fold shadow hugging the seam inside the quarter-wedge.
  const creasePath = `M ${center[0]} ${center[1]} L ${seamEnd[0]} ${seamEnd[1]} L ${creaseOuter[0]} ${creaseOuter[1]} Z`;
  const seamStripPath = `M ${center[0]} ${center[1]} L ${seamEnd[0]} ${seamEnd[1]} L ${seamStripOuter[0]} ${seamStripOuter[1]} Z`;

  // Gradient vectors in world coordinates so shading rotates cleanly with each unit.
  const semiGradFrom = pt(-R * 0.85, -R * 1.45);
  const semiGradTo = pt(0, -R * 0.35);
  const creaseGradFrom = pt(0, -1.5 * R);
  const creaseGradTo = pt(R * PIE.creaseRatio, -1.5 * R);
  const wedgeGradFrom = pt(0, -1.5 * R);
  const wedgeGradTo = pt(R * 0.85, -1.15 * R);

  // Numeral center inside the quarter-wedge.
  const numCenter = pt(R * 0.39, -R * 1.35);

  // Outer rim anchor on the quarter-wedge arc for the corner callout leader.
  const rad = (PIE.anchorDegFromSeam * Math.PI) / 180;
  const anchor = pt(R * Math.sin(rad), -R - R * Math.cos(rad));

  return {
    center,
    origin,
    seamEnd,
    wedgeEnd,
    semiPath,
    innerArcPath,
    wedgePath,
    creasePath,
    seamStripPath,
    semiGradFrom,
    semiGradTo,
    creaseGradFrom,
    creaseGradTo,
    wedgeGradFrom,
    wedgeGradTo,
    numCenter,
    anchor,
  };
}

function resolveSidePair(topItem, bottomItem, minGap) {
  let topY = roundCoordinate(topItem.anchor[1] - topItem.calloutTitle.height / 2);
  let bottomY = roundCoordinate(bottomItem.anchor[1] - bottomItem.calloutTitle.height / 2);

  const overlap = topY + topItem.calloutHeight + minGap - bottomY;
  if (overlap > 0) {
    topY = roundCoordinate(topY - overlap / 2);
    bottomY = roundCoordinate(bottomY + overlap / 2);
  }
  return [topY, bottomY];
}

export function layoutInterlockingFractionPies(parameters, measureText, options = {}) {
  const { stages } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const faceTitleStyle = TYPE_SCALE.smallStrong;
  const calloutTitleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(15.5, typography.title.size),
    lineSpacing: Math.min(20, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  // 1. Measure upright semicircle labels and derive a shared radius R that holds every label cleanly.
  const faceTitles = stages.map((stage, index) => {
    const wrapped = wrapLines(stage.title, {
      style: faceTitleStyle,
      maxWidth: PIE.faceTitleMaxWidth,
      wordCap: PIE.maxRadius - PIE.diameterPad - PIE.arcPad,
      measureText,
    });
    if (wrapped.lines.length > 2) {
      throw new TextFitError(`stages[${index}].title is too long to fit cleanly inside its semicircle face`);
    }
    return wrapped;
  });

  let R = PIE.minRadius;
  for (let i = 0; i < stages.length; i += 1) {
    const face = faceTitles[i];
    const blockH = PIE.iconSize + PIE.iconLabelGap + face.height;
    const isVerticalSemi = i === 0 || i === 2;
    if (isVerticalSemi) {
      const reqX = Math.max(PIE.iconSize, face.width) + PIE.diameterPad + PIE.arcPad;
      const reqR = Math.hypot(reqX, blockH / 2);
      R = Math.max(R, reqR);
    } else {
      // Horizontal semicircle (top or bottom): icon + label stacked vertically inside radius R.
      const halfW = Math.max(PIE.iconSize, face.width) / 2;
      const reqR = Math.hypot(halfW + PIE.arcPad, blockH + PIE.diameterPad);
      R = Math.max(R, reqR);
    }
  }
  R = evenCeil(R);
  if (R > PIE.maxRadius) {
    throw new TextFitError("Stage titles are too wide to fit cleanly inside the interlocking pie faces");
  }

  // 2. Measure flanking corner callout column width and text blocks.
  let calloutW = CALLOUT.baseWidth;
  for (const stage of stages) {
    calloutW = Math.max(
      calloutW,
      wordFitWidth(stage.title, calloutTitleStyle, { maxWidth: CALLOUT.baseWidth, wordCap: CALLOUT.maxWidth, measureText }),
      wordFitWidth(stage.description, descStyle, { maxWidth: CALLOUT.baseWidth, wordCap: CALLOUT.maxWidth, measureText }),
    );
  }
  calloutW = evenCeil(Math.min(CALLOUT.maxWidth, Math.max(CALLOUT.minWidth, calloutW)));

  const gutter = evenCeil(CALLOUT.gutter + geom.spacing * 2);
  const calloutTotalW = roundCoordinate(calloutW + CALLOUT.barGap + CALLOUT.barWidth);
  const cloverSpan = 4 * R;

  // Preliminary center (cx, cy); cy will shift after computing exact vertical callout bounds.
  const cx = evenCeil(CALLOUT.padX + calloutTotalW + gutter + 2 * R);
  const width = evenCeil(cx + 2 * R + gutter + calloutTotalW + CALLOUT.padX);
  const leftBarX = roundCoordinate(cx - 2 * R - gutter - CALLOUT.barWidth);
  const rightBarX = roundCoordinate(cx + 2 * R + gutter);

  const prelimItems = stages.map((stage, index) => {
    const calloutTitle = wrapLines(stage.title, {
      style: calloutTitleStyle,
      maxWidth: calloutW,
      wordCap: calloutW,
      measureText,
    });
    const calloutDesc = wrapLines(stage.description, {
      style: descStyle,
      maxWidth: calloutW,
      wordCap: calloutW,
      measureText,
    });
    const calloutHeight = evenCeil(calloutTitle.height + CALLOUT.titleGap + calloutDesc.height);
    const geom0 = buildUnitGeometry(cx, 0, R, index);
    return {
      index,
      stage,
      numberText: String(index + 1).padStart(2, "0"),
      side: index === 0 || index === 1 ? "right" : "left",
      faceTitle: faceTitles[index],
      calloutTitle,
      calloutDesc,
      calloutHeight,
      anchor: geom0.anchor,
    };
  });

  // 3. Resolve vertical positions of the two right callouts (01, 02) and two left callouts (04, 03).
  const [y0, y1] = resolveSidePair(prelimItems[0], prelimItems[1], CALLOUT.minVerticalGap);
  const [y3, y2] = resolveSidePair(prelimItems[3], prelimItems[2], CALLOUT.minVerticalGap);
  const relCalloutTops = [y0, y1, y2, y3];

  const minRelY = Math.min(-2 * R, ...relCalloutTops);
  const maxRelY = Math.max(
    2 * R,
    ...relCalloutTops.map((top, i) => top + prelimItems[i].calloutHeight),
  );
  const cy = evenCeil(CALLOUT.padY - minRelY);
  const height = evenCeil(maxRelY - minRelY + CALLOUT.padY * 2);

  // 4. Finalize world coordinates for each unit, its upright icon + label, and its callout leader.
  const items = prelimItems.map((item, index) => {
    const unit = buildUnitGeometry(cx, cy, R, index);
    const calloutTopY = roundCoordinate(cy + relCalloutTops[index]);
    const calloutBottomY = roundCoordinate(calloutTopY + item.calloutHeight);

    // Upright icon + title centered inside each semicircle's interior clear zone.
    const blockH = PIE.iconSize + PIE.iconLabelGap + item.faceTitle.height;
    let faceCenterX;
    let faceTopY;
    if (index === 0) {
      // Top unit: left semicircle, x in [cx - R, cx], y in [cy - 2R, cy]
      faceCenterX = roundCoordinate(cx - R * 0.48);
      faceTopY = roundCoordinate(cy - R - blockH / 2);
    } else if (index === 1) {
      // Right unit: top semicircle, x in [cx, cx + 2R], y in [cy - R, cy]
      faceCenterX = roundCoordinate(cx + R);
      faceTopY = roundCoordinate(cy - R * 0.44 - blockH / 2);
    } else if (index === 2) {
      // Bottom unit: right semicircle, x in [cx, cx + R], y in [cy, cy + 2R]
      faceCenterX = roundCoordinate(cx + R * 0.48);
      faceTopY = roundCoordinate(cy + R - blockH / 2);
    } else {
      // Left unit: bottom semicircle, x in [cx - 2R, cx], y in [cy, cy + R]
      faceCenterX = roundCoordinate(cx - R);
      faceTopY = roundCoordinate(cy + R * 0.44 - blockH / 2);
    }

    const iconX = roundCoordinate(faceCenterX - PIE.iconSize / 2);
    const iconY = faceTopY;
    const faceTitleY = roundCoordinate(iconY + PIE.iconSize + PIE.iconLabelGap);

    // Leader line from quarter-wedge outer rim marker to the callout's vertical accent bar.
    const isRight = item.side === "right";
    const barX = isRight ? rightBarX : leftBarX;
    const textX = isRight
      ? roundCoordinate(rightBarX + CALLOUT.barWidth + CALLOUT.barGap)
      : roundCoordinate(leftBarX - CALLOUT.barGap);
    const leaderStartX = roundCoordinate(unit.anchor[0] + (isRight ? markerR : -markerR));
    const leaderEndX = isRight ? roundCoordinate(barX - 4) : roundCoordinate(barX + CALLOUT.barWidth + 4);
    const targetY = roundCoordinate(
      Math.max(calloutTopY + 8, Math.min(calloutBottomY - 8, unit.anchor[1])),
    );
    const needsElbow = Math.abs(targetY - unit.anchor[1]) > 1;
    const midX = roundCoordinate((leaderStartX + leaderEndX) / 2);
    const leaderPoints = needsElbow
      ? [
          [leaderStartX, unit.anchor[1]],
          [midX, unit.anchor[1]],
          [midX, targetY],
          [leaderEndX, targetY],
        ]
      : null;

    return {
      ...item,
      unit,
      faceCenterX,
      iconX,
      iconY,
      faceTitleY,
      barX,
      textX,
      calloutTopY,
      calloutBottomY,
      leaderStartX,
      leaderEndX,
      targetY,
      leaderPoints,
    };
  });

  return {
    width,
    height,
    cx,
    cy,
    radius: R,
    cloverSpan,
    items,
  };
}

export function InterlockingFractionPiesBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const stageColors = seriesColors(layout.items.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  return (
    <g className="cycle-interlocking-fraction-pies">
      <defs>
        {layout.items.map((item, index) => {
          const color = stageColors[index];
          const semiLit = isDark ? color : mixHex(color, "#ffffff", 0.14);
          const semiDeep = isDark ? mixHex(color, colors.strong, 0.1) : mixHex(color, colors.strong, 0.08);
          const wedgeBase = mixHex(color, colors.strong, isDark ? 0.28 : 0.22);
          const wedgeDeep = mixHex(color, colors.strong, isDark ? 0.38 : 0.32);

          const semiGradId = scopedId("pie-semi", [index, color, layout.cx, layout.cy, isDark ? 1 : 0]);
          const wedgeGradId = scopedId("pie-wedge", [index, color, layout.cx, layout.cy, isDark ? 1 : 0]);
          const creaseGradId = scopedId("pie-crease", [index, layout.cx, layout.cy, isDark ? 1 : 0]);
          const wedgeClipId = scopedId("pie-wedge-clip", [index, layout.cx, layout.cy, layout.radius]);

          const { semiGradFrom, semiGradTo, wedgeGradFrom, wedgeGradTo, creaseGradFrom, creaseGradTo, wedgePath } =
            item.unit;

          return (
            <React.Fragment key={`defs-${index}`}>
              <linearGradient
                id={semiGradId}
                x1={semiGradFrom[0]}
                y1={semiGradFrom[1]}
                x2={semiGradTo[0]}
                y2={semiGradTo[1]}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={semiLit} />
                <stop offset="55%" stopColor={color} />
                <stop offset="100%" stopColor={semiDeep} />
              </linearGradient>

              <linearGradient
                id={wedgeGradId}
                x1={wedgeGradFrom[0]}
                y1={wedgeGradFrom[1]}
                x2={wedgeGradTo[0]}
                y2={wedgeGradTo[1]}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={wedgeDeep} />
                <stop offset="100%" stopColor={wedgeBase} />
              </linearGradient>

              <linearGradient
                id={creaseGradId}
                x1={creaseGradFrom[0]}
                y1={creaseGradFrom[1]}
                x2={creaseGradTo[0]}
                y2={creaseGradTo[1]}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={colors.strong} stopOpacity={isDark ? 0.34 : 0.3} />
                <stop offset="45%" stopColor={colors.strong} stopOpacity={isDark ? 0.14 : 0.12} />
                <stop offset="100%" stopColor={colors.strong} stopOpacity={0} />
              </linearGradient>

              <clipPath id={wedgeClipId}>
                <path d={wedgePath} />
              </clipPath>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Quiet ambient ground offset shadow under the clover (light mode only) */}
      {!isDark ? (
        <g className="clover-ground-shadow" transform="translate(0, 4)" opacity={0.07}>
          {layout.items.map((item) => (
            <React.Fragment key={`shadow-${item.index}`}>
              <path d={item.unit.wedgePath} fill={colors.strong} />
              <path d={item.unit.semiPath} fill={colors.strong} />
            </React.Fragment>
          ))}
        </g>
      ) : null}

      {/* Layer 2: Folded-under quarter-wedges with tapered crease shadows and bold 01–04 numerals */}
      <g className="clover-quarter-wedges">
        {layout.items.map((item, index) => {
          const color = stageColors[index];
          const wedgeBase = mixHex(color, colors.strong, isDark ? 0.28 : 0.22);
          const numInk = textOn(wedgeBase);
          const wedgeGradId = scopedId("pie-wedge", [index, color, layout.cx, layout.cy, isDark ? 1 : 0]);
          const creaseGradId = scopedId("pie-crease", [index, layout.cx, layout.cy, isDark ? 1 : 0]);
          const wedgeClipId = scopedId("pie-wedge-clip", [index, layout.cx, layout.cy, layout.radius]);

          return (
            <g key={`wedge-${index}`} className="pie-quarter-wedge">
              <path d={item.unit.wedgePath} fill={`url(#${wedgeGradId})`} />
              <g clipPath={`url(#${wedgeClipId})`}>
                <path d={item.unit.creasePath} fill={`url(#${creaseGradId})`} />
                {!isDark ? (
                  <path
                    d={item.unit.seamStripPath}
                    fill={colors.strong}
                    fillOpacity={0.14}
                  />
                ) : null}
              </g>
              <text
                x={item.unit.numCenter[0]}
                y={centeredBaseline(item.unit.numCenter[1] - 14, { size: PIE.numberSize, lineSpacing: 28 })}
                textAnchor="middle"
                fontSize={PIE.numberSize}
                fontWeight={FONT_WEIGHTS.bold}
                fill={numInk}
              >
                {item.numberText}
              </text>
            </g>
          );
        })}
      </g>

      {/* Layer 3: Bright semicircles overlapping the fold seams with upright icons and titles */}
      <g className="clover-semicircles">
        {layout.items.map((item, index) => {
          const color = stageColors[index];
          const faceInk = textOn(color);
          const semiGradId = scopedId("pie-semi", [index, color, layout.cx, layout.cy, isDark ? 1 : 0]);

          return (
            <g key={`semi-${index}`} className="pie-semicircle">
              <path d={item.unit.semiPath} fill={`url(#${semiGradId})`} />
              <path
                d={item.unit.innerArcPath}
                fill="none"
                stroke={faceInk}
                strokeOpacity={0.14}
                strokeWidth={LINE_WIDTHS.hairline}
                strokeLinecap="round"
              />
              {!isDark ? (
                <line
                  x1={item.unit.origin[0]}
                  y1={item.unit.origin[1]}
                  x2={item.unit.seamEnd[0]}
                  y2={item.unit.seamEnd[1]}
                  stroke="#ffffff"
                  strokeOpacity={0.28}
                  strokeWidth={LINE_WIDTHS.hairline}
                />
              ) : null}
              <StableIcon
                icon={item.stage.icon}
                x={item.iconX}
                y={item.iconY}
                size={PIE.iconSize}
                color={faceInk}
              />
              <TextLines
                textLines={item.faceTitle}
                x={item.faceCenterX}
                y={item.faceTitleY}
                anchor="middle"
                textColor={faceInk}
              />
            </g>
          );
        })}
      </g>

      {/* Layer 4: Flanking corner callouts anchored to each quarter-wedge's outer rim */}
      <g className="clover-callouts">
        {layout.items.map((item, index) => {
          const color = stageColors[index];
          const titleInk = accentShade(color, theme);
          const isRight = item.side === "right";
          const descY = roundCoordinate(item.calloutTopY + item.calloutTitle.height + CALLOUT.titleGap);

          return (
            <g key={`callout-${index}`} className="pie-callout">
              {item.leaderPoints ? (
                <Connector
                  points={item.leaderPoints}
                  color={mixHex(color, colors.line, 0.55)}
                  lineWidth={LINE_WIDTHS.light}
                />
              ) : (
                <Connector
                  x1={item.leaderStartX}
                  y1={item.unit.anchor[1]}
                  x2={item.leaderEndX}
                  y2={item.targetY}
                  color={mixHex(color, colors.line, 0.55)}
                  lineWidth={LINE_WIDTHS.light}
                />
              )}
              <Marker
                x={item.unit.anchor[0]}
                y={item.unit.anchor[1]}
                size="sm"
                kind="ring"
                color={color}
                backdrop={colors.surface}
              />
              <rect
                x={item.barX}
                y={item.calloutTopY}
                width={CALLOUT.barWidth}
                height={item.calloutHeight}
                rx={roundCoordinate(CALLOUT.barWidth / 2)}
                fill={color}
              />
              <TextLines
                textLines={item.calloutTitle}
                x={item.textX}
                y={item.calloutTopY}
                anchor={isRight ? "start" : "end"}
                textColor={titleInk}
              />
              <TextLines
                textLines={item.calloutDesc}
                x={item.textX}
                y={descY}
                anchor={isRight ? "start" : "end"}
                textColor={colors.body}
              />
            </g>
          );
        })}
      </g>
    </g>
  );
}
