import React from "react";
import {
  Badge,
  Connector,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Marker,
  TYPE_SCALE,
  TextLines,
  accentShade,
  badgeDimensions,
  centeredBaseline,
  evenCeil,
  markerExtent,
  mixHex,
  roundCoordinate,
  roundedRectPath,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wrapLines,
  spaceSeparatedWords,
} from "svgdiagram-ai/kit";

// Serpentine ribbon dimensions, corner rounding, cradle padding, and numbered clasp geometry.
const RIBBON = Object.freeze({
  strokeWidth: 9,
  highlightWidth: 2,
  cornerRadius: 22,
  jointGap: 18,
  chevronHalfWidth: 9,
  chevronHeight: 8,
  chevronStroke: 4.5,
  chevronHalo: 9,
  claspWidth: 56,
  claspHeight: 26,
  claspHaloPadX: 5,
  claspHaloPadY: 3,
  stemLength: 12,
  badgeSize: "md",
  outerPadX: 16,
  outerPadY: 6,
  textSideInset: 20,
  textCapClearance: 18,
  cradleEdgeGap: 3,
  cradleOpenPad: 10,
  cradleOpenRadius: 8,
  endArrowLength: 10,
  endArrowHalfWidth: 6,
});

// Column pitch bounds keep a 6-step serpentine flow compact (under ~960px) while giving descriptions room to wrap cleanly.
const COLUMN = Object.freeze({
  minPitch: 146,
  titleGap: 8,
});

function formatStepNumber(index) {
  return String(index + 1).padStart(2, "0");
}

// Builds the centerline path of one U-shaped cradle (bottom cap when isBottom, top arch otherwise).
function uRibbonPath({ xL, xR, yStart, yEnd, capY, radius, isBottom }) {
  const r = Math.min(radius, (xR - xL) / 2 - 2, Math.abs(capY - yStart) - 2, Math.abs(capY - yEnd) - 2);
  const dir = isBottom ? 1 : -1;
  const cornerY = capY - dir * r;
  const sweep = isBottom ? 0 : 1;
  return `M${roundCoordinate(xL)} ${roundCoordinate(yStart)}`
    + `V${roundCoordinate(cornerY)}`
    + `A${r} ${r} 0 0 ${sweep} ${roundCoordinate(xL + r)} ${roundCoordinate(capY)}`
    + `H${roundCoordinate(xR - r)}`
    + `A${r} ${r} 0 0 ${sweep} ${roundCoordinate(xR)} ${roundCoordinate(cornerY)}`
    + `V${roundCoordinate(yEnd)}`;
}

// Builds a directional chevron (^ when pointingUp, v otherwise) centered at (x, y).
function chevronPath(x, y, pointingUp) {
  const hw = RIBBON.chevronHalfWidth;
  const hh = RIBBON.chevronHeight / 2;
  const dir = pointingUp ? -1 : 1;
  return `M${roundCoordinate(x - hw)} ${roundCoordinate(y - dir * hh)}`
    + `L${roundCoordinate(x)} ${roundCoordinate(y + dir * hh)}`
    + `L${roundCoordinate(x + hw)} ${roundCoordinate(y - dir * hh)}`;
}

// Builds a filled terminal arrowhead at (x, tipY) pointing up or down.
function endArrowPath(x, tipY, pointingDown) {
  const dir = pointingDown ? 1 : -1;
  const baseY = tipY - dir * RIBBON.endArrowLength;
  const hw = RIBBON.endArrowHalfWidth;
  return `M${roundCoordinate(x)} ${roundCoordinate(tipY)}`
    + `L${roundCoordinate(x - hw)} ${roundCoordinate(baseY)}`
    + `L${roundCoordinate(x + hw)} ${roundCoordinate(baseY)}Z`;
}

export function layoutAlternatingUProcess(parameters, measureText, options = {}) {
  const { steps } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const titleStyle = { ...TYPE_SCALE.title, size: Math.min(15, typography.title.size), lineSpacing: Math.min(20, typography.title.lineSpacing) };
  const descStyle = TYPE_SCALE.small;
  const badgeDims = badgeDimensions(RIBBON.badgeSize);
  const startMarkerR = markerExtent("sm", "ring");

  // 1. Choose uniform column pitch from spacing option and widest single-word title.
  const basePitch = COLUMN.minPitch + geom.spacing * 10;
  const maxTitleWord = Math.max(...steps.flatMap((step) => spaceSeparatedWords(step.title).map((word) => measureText(word, titleStyle))));
  const maxDescWord = Math.max(...steps.flatMap((step) => spaceSeparatedWords(step.description).map((word) => measureText(word, descStyle))));
  const requiredPitch = Math.ceil(Math.max(maxTitleWord, maxDescWord) + RIBBON.textSideInset * 2 + 8);
  const pitch = evenCeil(Math.max(basePitch, requiredPitch));
  const textWidth = pitch - RIBBON.textSideInset * 2;

  // 2. Measure every step's centered title and description inside its shared text band.
  const measuredSteps = steps.map((step, index) => {
    const titleBlock = wrapLines(step.title, { style: titleStyle, maxWidth: textWidth, measureText });
    const descBlock = wrapLines(step.description, { style: descStyle, maxWidth: textWidth, measureText });
    const contentHeight = titleBlock.height + COLUMN.titleGap + descBlock.height;
    return {
      index,
      number: formatStepNumber(index),
      isBottom: index % 2 === 0,
      step,
      titleBlock,
      descBlock,
      contentHeight,
    };
  });

  const maxTitleHeight = Math.max(...measuredSteps.map((item) => item.titleBlock.height));
  const maxDescHeight = Math.max(...measuredSteps.map((item) => item.descBlock.height));
  const textBandHeight = maxTitleHeight + COLUMN.titleGap + maxDescHeight;

  // 3. Derive symmetric vertical arch reach from the measured text band so cradles never crowd prose.
  const claspHalfH = RIBBON.claspHeight / 2 + RIBBON.claspHaloPadY;
  const archReach = evenCeil(textBandHeight / 2 + RIBBON.textCapClearance + claspHalfH);
  const outerExtent = archReach + RIBBON.claspHeight / 2 + RIBBON.stemLength + badgeDims.badgeSize;
  const midY = evenCeil(RIBBON.outerPadY + outerExtent);
  const textBandTop = roundCoordinate(midY - textBandHeight / 2);
  const textBandBottom = roundCoordinate(midY + textBandHeight / 2);
  const titleTop = textBandTop;
  const descTop = roundCoordinate(titleTop + maxTitleHeight + COLUMN.titleGap);
  const outerLegHalfSpan = Math.min(Math.round(textBandHeight * 0.42), archReach - RIBBON.cornerRadius - 12);

  // 4. Horizontal placement: adjacent U-cradles share exact vertical leg X coordinates.
  const leftMargin = evenCeil(Math.max(RIBBON.outerPadX, startMarkerR + 4));
  const rightMargin = evenCeil(Math.max(RIBBON.outerPadX, RIBBON.endArrowHalfWidth + 4));

  const positioned = measuredSteps.map((item) => {
    const xL = leftMargin + item.index * pitch;
    const xR = xL + pitch;
    const cx = roundCoordinate((xL + xR) / 2);
    const capY = item.isBottom ? midY + archReach : midY - archReach;

    const isFirst = item.index === 0;
    const isLast = item.index === steps.length - 1;
    const yStart = isFirst
      ? (item.isBottom ? midY - outerLegHalfSpan : midY + outerLegHalfSpan)
      : (item.isBottom ? midY + RIBBON.jointGap : midY - RIBBON.jointGap);
    const yEnd = isLast
      ? (item.isBottom ? midY - outerLegHalfSpan : midY + outerLegHalfSpan)
      : (item.isBottom ? midY + RIBBON.jointGap : midY - RIBBON.jointGap);

    const ribbonEndTipY = isLast ? yEnd : null;
    const ribbonPathYEnd = isLast
      ? (item.isBottom ? yEnd + RIBBON.endArrowLength - 1 : yEnd - RIBBON.endArrowLength + 1)
      : yEnd;

    const pathD = uRibbonPath({
      xL,
      xR,
      yStart,
      yEnd: ribbonPathYEnd,
      capY,
      radius: RIBBON.cornerRadius,
      isBottom: item.isBottom,
    });

    // Inner tinted cradle panel nested cleanly inside the U's inner contour.
    const innerInset = RIBBON.strokeWidth / 2 + RIBBON.cradleEdgeGap;
    const innerR = Math.max(4, RIBBON.cornerRadius - innerInset);
    const cradleX = roundCoordinate(xL + innerInset);
    const cradleW = roundCoordinate(pitch - innerInset * 2);
    const cradleTop = item.isBottom
      ? roundCoordinate(textBandTop - RIBBON.cradleOpenPad)
      : roundCoordinate(capY + innerInset);
    const cradleBottom = item.isBottom
      ? roundCoordinate(capY - innerInset)
      : roundCoordinate(textBandBottom + RIBBON.cradleOpenPad);
    const cradleRadii = item.isBottom
      ? [RIBBON.cradleOpenRadius, RIBBON.cradleOpenRadius, innerR, innerR]
      : [innerR, innerR, RIBBON.cradleOpenRadius, RIBBON.cradleOpenRadius];
    const cradleD = roundedRectPath({
      x: cradleX,
      y: cradleTop,
      width: cradleW,
      height: cradleBottom - cradleTop,
      radius: cradleRadii,
    });

    const claspX = roundCoordinate(cx - RIBBON.claspWidth / 2);
    const claspY = roundCoordinate(capY - RIBBON.claspHeight / 2);
    const stemStartY = item.isBottom ? claspY + RIBBON.claspHeight : claspY;
    const stemEndY = item.isBottom ? stemStartY + RIBBON.stemLength : stemStartY - RIBBON.stemLength;
    const badgeX = roundCoordinate(cx - badgeDims.badgeSize / 2);
    const badgeY = item.isBottom ? roundCoordinate(stemEndY) : roundCoordinate(stemEndY - badgeDims.badgeSize);

    return {
      ...item,
      xL,
      xR,
      cx,
      capY,
      yStart,
      yEnd,
      ribbonEndTipY,
      pathD,
      cradleTop,
      cradleBottom,
      cradleD,
      claspX,
      claspY,
      stemStartY,
      stemEndY,
      badgeX,
      badgeY,
    };
  });

  // 5. Transition chevrons sit on every shared interior leg between step i and step i + 1.
  const joints = positioned.slice(0, -1).map((item) => ({
    index: item.index,
    x: item.xR,
    y: midY,
    pointingUp: item.isBottom,
  }));

  const width = evenCeil(leftMargin + steps.length * pitch + rightMargin);
  const height = evenCeil(midY + outerExtent + RIBBON.outerPadY);

  return {
    width,
    height,
    midY,
    titleTop,
    descTop,
    steps: positioned,
    joints,
  };
}

export function AlternatingUProcessBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const stepColors = seriesColors(layout.steps.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });
  const cradleTintMix = isDark ? 0.86 : 0.91;

  return (
    <g className="process-alternating-u-serpentine">
      <defs>
        {layout.steps.map((item, index) => {
          const color = stepColors[index];
          const tint = mixHex(color, colors.surface, cradleTintMix);
          const gradId = scopedId("u-cradle-grad", [index, color, item.cradleTop, item.cradleBottom, isDark ? 1 : 0]);
          return (
            <linearGradient
              key={item.index}
              id={gradId}
              x1="0"
              y1={item.isBottom ? item.cradleTop : item.cradleBottom}
              x2="0"
              y2={item.isBottom ? item.cradleBottom : item.cradleTop}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={colors.surface} />
              <stop offset="100%" stopColor={tint} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Layer 1: Nested tinted cradle surfaces behind every step's text */}
      {layout.steps.map((item, index) => {
        const color = stepColors[index];
        const gradId = scopedId("u-cradle-grad", [index, color, item.cradleTop, item.cradleBottom, isDark ? 1 : 0]);
        const border = mixHex(color, colors.edge, 0.7);
        return (
          <path
            key={`cradle-${item.index}`}
            d={item.cradleD}
            fill={`url(#${gradId})`}
            stroke={border}
            strokeWidth={LINE_WIDTHS.hairline}
          />
        );
      })}

      {/* Layer 2: Sculpted U-shaped ribbon tracks with subtle depth shadow and top bevel sheen */}
      {layout.steps.map((item, index) => {
        const color = stepColors[index];
        const sheen = mixHex(color, "#ffffff", isDark ? 0.24 : 0.42);
        const isLast = index === layout.steps.length - 1;
        return (
          <g key={`ribbon-${item.index}`} className="u-ribbon-track">
            {!isDark ? (
              <path
                d={item.pathD}
                fill="none"
                stroke={colors.strong}
                strokeWidth={RIBBON.strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity={0.1}
                transform="translate(0, 2)"
              />
            ) : null}
            <path
              d={item.pathD}
              fill="none"
              stroke={color}
              strokeWidth={RIBBON.strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={item.pathD}
              fill="none"
              stroke={sheen}
              strokeWidth={RIBBON.highlightWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeOpacity={0.55}
              transform="translate(0, -1.5)"
            />
            {isLast && item.ribbonEndTipY !== null ? (
              <path d={endArrowPath(item.xR, item.ribbonEndTipY, !item.isBottom)} fill={color} />
            ) : null}
          </g>
        );
      })}

      {/* Opening start-cap marker on the first leg */}
      <Marker
        x={roundCoordinate(layout.steps[0].xL)}
        y={roundCoordinate(layout.steps[0].yStart)}
        size="sm"
        kind="ring"
        color={stepColors[0]}
        backdrop={colors.surface}
      />

      {/* Layer 3: Shared-leg directional chevron joints at the midline */}
      {layout.joints.map((joint) => {
        const color = stepColors[joint.index];
        const d = chevronPath(joint.x, joint.y, joint.pointingUp);
        return (
          <g key={`joint-${joint.index}`} className="u-ribbon-joint">
            <path
              d={d}
              fill="none"
              stroke={colors.surface}
              strokeWidth={RIBBON.chevronHalo}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={d}
              fill="none"
              stroke={color}
              strokeWidth={RIBBON.chevronStroke}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        );
      })}

      {/* Layer 4: Numbered clasps, stems, outer icon badges, and centered step text */}
      {layout.steps.map((item, index) => {
        const color = stepColors[index];
        const titleInk = accentShade(color, theme);
        const claspInk = textOn(color);
        const claspHighlight = mixHex(color, "#ffffff", 0.35);
        const stemColor = mixHex(color, colors.line, 0.45);
        const haloX = item.claspX - RIBBON.claspHaloPadX;
        const haloY = item.claspY - RIBBON.claspHaloPadY;
        const haloW = RIBBON.claspWidth + RIBBON.claspHaloPadX * 2;
        const haloH = RIBBON.claspHeight + RIBBON.claspHaloPadY * 2;

        return (
          <g key={`step-${item.index}`} className="u-ribbon-step">
            {/* Stem connecting clasp to outer icon badge */}
            <Connector
              x1={item.cx}
              y1={roundCoordinate(item.stemStartY)}
              x2={item.cx}
              y2={roundCoordinate(item.stemEndY)}
              color={stemColor}
              lineWidth={LINE_WIDTHS.regular}
            />

            {/* Outer circular icon badge */}
            <Badge
              icon={item.step.icon}
              x={item.badgeX}
              y={item.badgeY}
              size={RIBBON.badgeSize}
              color={color}
              variant="tint"
              radius="full"
              shell={true}
              borderStyle="subtle"
            />

            {/* Surface halo + sculpted numbered clasp pill */}
            <rect x={haloX} y={haloY} width={haloW} height={haloH} rx={haloH / 2} fill={colors.surface} />
            <rect x={item.claspX} y={item.claspY} width={RIBBON.claspWidth} height={RIBBON.claspHeight} rx={RIBBON.claspHeight / 2} fill={color} />
            <rect
              x={item.claspX + 1}
              y={item.claspY + 1}
              width={RIBBON.claspWidth - 2}
              height={RIBBON.claspHeight - 2}
              rx={(RIBBON.claspHeight - 2) / 2}
              fill="none"
              stroke={claspHighlight}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeOpacity={0.55}
            />
            <text
              x={item.cx}
              y={centeredBaseline(item.claspY, { size: 13, lineSpacing: RIBBON.claspHeight })}
              textAnchor="middle"
              fontSize={13}
              fontWeight={FONT_WEIGHTS.bold}
              fill={claspInk}
            >
              {item.number}
            </text>

            {/* Centered step title and description along the horizontal reading band */}
            <TextLines textLines={item.titleBlock} x={item.cx} y={layout.titleTop} anchor="middle" textColor={titleInk} />
            <TextLines textLines={item.descBlock} x={item.cx} y={layout.descTop} anchor="middle" textColor={colors.body} />
          </g>
        );
      })}
    </g>
  );
}
