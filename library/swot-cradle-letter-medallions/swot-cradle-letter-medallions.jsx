import React from "react";
import {
  englishLabels,
  BULLET_GEOMETRY,
  Badge,
  Bullet,
  Divider,
  LINE_WIDTHS,
  STATUS_TONES,
  SWOT_PARTS,
  TYPE_SCALE,
  TextLines,
  accentTint,
  arcPath,
  badgeDimensions,
  centeredBaseline,
  measureLines,
  mixHex,
  pointOnCircle,
  roundCoordinate,
  scopedId,
  uppercaseText,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// Geometry of the central SWOT hub, concave quadrant cradles, and outer corner letter medallions.
const SWOT = Object.freeze({
  hubRadius: 44,
  hubRingWidth: 5,
  cradleGap: 14,
  cradleRimInset: 5,
  cradleRimWidth: 2.5,
  gutter: 24,
  cornerRadius: 14,
  outerMedallionRadius: 24,
  outerHaloOffset: 5,
  outerMedallionInset: 10,
  outerPad: 48,
  innerClearance: 10,
  padY: 20,
  headerBadgeSize: "sm",
  headerGap: 8,
  dividerGapTop: 10,
  dividerGapBottom: 12,
  dividerWidth: 52,
  bulletGap: 8,
  pointGap: 7,
  textWidth: 268,
  textWordCap: 300,
  shadowDx: 0,
  shadowDy: 4,
  shadowOpacity: 0.055,
  dotCount: 4,
  dotRadius: 2,
  dotStep: 8,
});

// Quadrant placement and arc geometry for each of the four fixed SWOT roles.
const QUADRANTS = Object.freeze([
  Object.freeze({ key: "strengths", col: 0, row: 0, haloStart: 240, haloEnd: 400, hubStart: 270, hubEnd: 360 }),
  Object.freeze({ key: "weaknesses", col: 1, row: 0, haloStart: 320, haloEnd: 480, hubStart: 0, hubEnd: 90 }),
  Object.freeze({ key: "opportunities", col: 0, row: 1, haloStart: 140, haloEnd: 300, hubStart: 180, hubEnd: 270 }),
  Object.freeze({ key: "threats", col: 1, row: 1, haloStart: 60, haloEnd: 220, hubStart: 90, hubEnd: 180 }),
]);

const HEADER_STYLE = Object.freeze({ ...TYPE_SCALE.title, size: 15, lineSpacing: 20 });
const POINT_STYLE = TYPE_SCALE.small;
const LETTER_STYLE = Object.freeze({ size: 22, weight: 700, lineSpacing: 26 });
const HUB_TEXT_STYLE = Object.freeze({ size: 16, weight: 700, lineSpacing: 20, letterSpacing: 1 });

// Builds one clockwise quadrant silhouette with a smooth concave circular cradle cutout on its inner hub corner.
function quadrantPath({ x, y, width, height, col, row, cx, cy, cradleRadius, radius }) {
  const r = Math.min(radius, width / 2, height / 2);
  const right = roundCoordinate(x + width);
  const bottom = roundCoordinate(y + height);
  const left = roundCoordinate(x);
  const top = roundCoordinate(y);
  const halfGutter = SWOT.gutter / 2;
  const reach = Math.sqrt(cradleRadius ** 2 - halfGutter ** 2);
  const R = roundCoordinate(cradleRadius);

  if (col === 0 && row === 0) {
    // Top-left: concave cutout on bottom-right corner.
    const cutY = roundCoordinate(cy - reach);
    const cutX = roundCoordinate(cx - reach);
    return `M${roundCoordinate(left + r)} ${top}H${roundCoordinate(right - r)}A${r} ${r} 0 0 1 ${right} ${roundCoordinate(top + r)}`
      + `V${cutY}A${R} ${R} 0 0 0 ${cutX} ${bottom}`
      + `H${roundCoordinate(left + r)}A${r} ${r} 0 0 1 ${left} ${roundCoordinate(bottom - r)}`
      + `V${roundCoordinate(top + r)}A${r} ${r} 0 0 1 ${roundCoordinate(left + r)} ${top}Z`;
  }
  if (col === 1 && row === 0) {
    // Top-right: concave cutout on bottom-left corner.
    const cutX = roundCoordinate(cx + reach);
    const cutY = roundCoordinate(cy - reach);
    return `M${roundCoordinate(left + r)} ${top}H${roundCoordinate(right - r)}A${r} ${r} 0 0 1 ${right} ${roundCoordinate(top + r)}`
      + `V${roundCoordinate(bottom - r)}A${r} ${r} 0 0 1 ${roundCoordinate(right - r)} ${bottom}`
      + `H${cutX}A${R} ${R} 0 0 0 ${left} ${cutY}`
      + `V${roundCoordinate(top + r)}A${r} ${r} 0 0 1 ${roundCoordinate(left + r)} ${top}Z`;
  }
  if (col === 0 && row === 1) {
    // Bottom-left: concave cutout on top-right corner.
    const cutX = roundCoordinate(cx - reach);
    const cutY = roundCoordinate(cy + reach);
    return `M${roundCoordinate(left + r)} ${top}H${cutX}A${R} ${R} 0 0 0 ${right} ${cutY}`
      + `V${roundCoordinate(bottom - r)}A${r} ${r} 0 0 1 ${roundCoordinate(right - r)} ${bottom}`
      + `H${roundCoordinate(left + r)}A${r} ${r} 0 0 1 ${left} ${roundCoordinate(bottom - r)}`
      + `V${roundCoordinate(top + r)}A${r} ${r} 0 0 1 ${roundCoordinate(left + r)} ${top}Z`;
  }
  // Bottom-right: concave cutout on top-left corner.
  const cutY = roundCoordinate(cy + reach);
  const cutX = roundCoordinate(cx + reach);
  return `M${cutX} ${top}H${roundCoordinate(right - r)}A${r} ${r} 0 0 1 ${right} ${roundCoordinate(top + r)}`
    + `V${roundCoordinate(bottom - r)}A${r} ${r} 0 0 1 ${roundCoordinate(right - r)} ${bottom}`
    + `H${roundCoordinate(left + r)}A${r} ${r} 0 0 1 ${left} ${roundCoordinate(bottom - r)}`
    + `V${cutY}A${R} ${R} 0 0 0 ${cutX} ${top}Z`;
}

// Inner accent rim arc running concentrically just inside each quadrant's concave hub cradle.
function cradleAccentArc({ col, row, cx, cy, cradleRadius }) {
  const rimR = cradleRadius + SWOT.cradleRimInset;
  const halfGutter = SWOT.gutter / 2;
  const edgeAngle = (Math.asin(Math.min(0.95, (halfGutter + 3) / rimR)) * 180) / Math.PI;
  const spans = {
    "0,0": [270 + edgeAngle, 360 - edgeAngle],
    "1,0": [edgeAngle, 90 - edgeAngle],
    "0,1": [180 + edgeAngle, 270 - edgeAngle],
    "1,1": [90 + edgeAngle, 180 - edgeAngle],
  };
  const [start, end] = spans[`${col},${row}`];
  return {
    d: arcPath({ cx, cy, radius: rimR, start, end }),
    startPoint: pointOnCircle({ cx, cy, radius: rimR, angle: start }),
    endPoint: pointOnCircle({ cx, cy, radius: rimR, angle: end }),
  };
}

export function layoutSwotCradle(parts, measureText, localize = englishLabels) {
  const cradleRadius = SWOT.hubRadius + SWOT.cradleGap;
  const headerBadgeDim = badgeDimensions(SWOT.headerBadgeSize).badgeSize;
  const bulletW = BULLET_GEOMETRY.dot.width;
  const pointTextMax = SWOT.textWidth - bulletW - SWOT.bulletGap;
  const pointWordCap = SWOT.textWordCap - bulletW - SWOT.bulletGap;

  const measured = QUADRANTS.map((quad) => {
    const spec = SWOT_PARTS.find((part) => part.key === quad.key);
    const data = parts[quad.key];
    const headingText = data.label ?? localize(spec.label);
    const letter = uppercaseText([...headingText.trim().normalize("NFC")][0], measureText.language);
    const heading = wrapLines(headingText, {
      style: HEADER_STYLE,
      maxWidth: SWOT.textWidth - headerBadgeDim - SWOT.headerGap,
      wordCap: SWOT.textWordCap - headerBadgeDim - SWOT.headerGap,
      measureText,
    });
    const points = data.points.map((point) => wrapLines(point, {
      style: POINT_STYLE,
      maxWidth: pointTextMax,
      wordCap: pointWordCap,
      measureText,
    }));
    const headerRowHeight = Math.max(headerBadgeDim, heading.height);
    const pointsHeight = points.reduce((sum, block) => sum + block.height, 0)
      + Math.max(0, points.length - 1) * SWOT.pointGap;
    const contentWidth = Math.max(
      headerBadgeDim + SWOT.headerGap + heading.width,
      ...points.map((block) => bulletW + SWOT.bulletGap + block.width),
    );
    const contentHeight = headerRowHeight + SWOT.dividerGapTop + 2 + SWOT.dividerGapBottom + pointsHeight;
    return {
      ...quad,
      icon: spec.icon,
      letter,
      heading,
      points,
      headerRowHeight,
      contentWidth,
      contentHeight,
    };
  });

  const textColWidth = Math.ceil(Math.max(SWOT.textWidth, ...measured.map((item) => item.contentWidth)));
  const innerMargin = Math.ceil(cradleRadius - SWOT.gutter / 2 + SWOT.innerClearance);
  const quadWidth = Math.ceil(SWOT.outerPad + textColWidth + innerMargin);
  const minQuadHeight = Math.ceil(cradleRadius - SWOT.gutter / 2 + 72);
  const quadHeight = Math.ceil(Math.max(minQuadHeight, ...measured.map((item) => item.contentHeight + SWOT.padY * 2)));

  // Outer medallion extends beyond the quadrant outer corner by overhang.
  const overhang = Math.ceil(SWOT.outerMedallionRadius + SWOT.outerHaloOffset + 2 - SWOT.outerMedallionInset);
  const leftQuadX = overhang;
  const topQuadY = overhang;
  const cx = roundCoordinate(leftQuadX + quadWidth + SWOT.gutter / 2);
  const cy = roundCoordinate(topQuadY + quadHeight + SWOT.gutter / 2);
  const rightQuadX = roundCoordinate(cx + SWOT.gutter / 2);
  const bottomQuadY = roundCoordinate(cy + SWOT.gutter / 2);

  const quadrants = measured.map((item) => {
    const x = item.col === 0 ? leftQuadX : rightQuadX;
    const y = item.row === 0 ? topQuadY : bottomQuadY;
    const contentX = item.col === 0
      ? roundCoordinate(x + SWOT.outerPad)
      : roundCoordinate(x + innerMargin);
    const contentY = roundCoordinate(y + (quadHeight - item.contentHeight) / 2);

    const badgeX = contentX;
    const badgeY = roundCoordinate(contentY + (item.headerRowHeight - headerBadgeDim) / 2);
    const headingX = roundCoordinate(contentX + headerBadgeDim + SWOT.headerGap);
    const headingY = roundCoordinate(contentY + (item.headerRowHeight - item.heading.height) / 2);
    const dividerY = roundCoordinate(contentY + item.headerRowHeight + SWOT.dividerGapTop);

    let cursorY = roundCoordinate(dividerY + 2 + SWOT.dividerGapBottom);
    const placedPoints = item.points.map((block) => {
      const pointY = cursorY;
      cursorY = roundCoordinate(cursorY + block.height + SWOT.pointGap);
      return {
        block,
        bulletX: contentX,
        bulletY: roundCoordinate(pointY + POINT_STYLE.lineSpacing / 2),
        textX: roundCoordinate(contentX + bulletW + SWOT.bulletGap),
        textY: pointY,
      };
    });

    const medallionCx = roundCoordinate(item.col === 0 ? x + SWOT.outerMedallionInset : x + quadWidth - SWOT.outerMedallionInset);
    const medallionCy = roundCoordinate(item.row === 0 ? y + SWOT.outerMedallionInset : y + quadHeight - SWOT.outerMedallionInset);

    return {
      ...item,
      x,
      y,
      width: quadWidth,
      height: quadHeight,
      contentX,
      badgeX,
      badgeY,
      headingX,
      headingY,
      dividerY,
      placedPoints,
      medallionCx,
      medallionCy,
      path: quadrantPath({ x, y, width: quadWidth, height: quadHeight, col: item.col, row: item.row, cx, cy, cradleRadius, radius: SWOT.cornerRadius }),
      shadowPath: quadrantPath({
        x: x + SWOT.shadowDx,
        y: y + SWOT.shadowDy,
        width: quadWidth,
        height: quadHeight,
        col: item.col,
        row: item.row,
        cx: cx + SWOT.shadowDx,
        cy: cy + SWOT.shadowDy,
        cradleRadius,
        radius: SWOT.cornerRadius,
      }),
      cradleRim: cradleAccentArc({ col: item.col, row: item.row, cx, cy, cradleRadius }),
    };
  });

  const hubLabel = measureLines([localize("SWOT")], { style: HUB_TEXT_STYLE, measureText });
  const width = Math.ceil(rightQuadX + quadWidth + overhang);
  const height = Math.ceil(bottomQuadY + quadHeight + Math.max(overhang, SWOT.shadowDy));

  return {
    width,
    height,
    cx,
    cy,
    hubLabel,
    quadrants,
  };
}

export function SwotCradleBody({ layout, options = {} }) {
  const theme = useTheme();
  const oppColor = options.accent ?? theme.colors.accent;
  const roleColors = {
    strengths: STATUS_TONES.positive,
    weaknesses: STATUS_TONES.warning,
    opportunities: oppColor,
    threats: STATUS_TONES.negative,
  };

  return (
    <g className="swot-cradle-letter-medallions">
      {layout.quadrants.map((quad) => {
        const color = roleColors[quad.key];
        const cardFill = mixHex(accentTint(color, theme), theme.colors.surface, theme.mode === "dark" ? 0.45 : 0.35);
        const cardBorder = mixHex(color, theme.colors.edge, 0.55);
        const haloR = SWOT.outerMedallionRadius + SWOT.outerHaloOffset;
        const haloD = arcPath({ cx: quad.medallionCx, cy: quad.medallionCy, radius: haloR, start: quad.haloStart, end: quad.haloEnd });
        const dotX = roundCoordinate(quad.col === 0 ? quad.x - 10 : quad.x + quad.width + 10);
        const dotBaseY = quad.row === 0
          ? roundCoordinate(quad.medallionCy + haloR + 10)
          : roundCoordinate(quad.medallionCy - haloR - 10 - (SWOT.dotCount - 1) * SWOT.dotStep);
        const clipId = scopedId("swot-quad", [quad.key, quad.x, quad.y, quad.width, quad.height]);

        return (
          <g key={quad.key} className={`swot-quadrant swot-quadrant-${quad.key}`}>
            {theme.mode !== "dark" ? (
              <path d={quad.shadowPath} fill={theme.colors.strong} fillOpacity={SWOT.shadowOpacity} />
            ) : null}

            <defs>
              <clipPath id={clipId}>
                <path d={quad.path} />
              </clipPath>
            </defs>

            <g clipPath={`url(#${clipId})`}>
              <path d={quad.path} fill={cardFill} />
              <path
                d={quad.cradleRim.d}
                fill="none"
                stroke={color}
                strokeWidth={SWOT.cradleRimWidth}
                strokeLinecap="round"
              />
              <circle cx={quad.cradleRim.startPoint[0]} cy={quad.cradleRim.startPoint[1]} r={2.5} fill={color} />
              <circle cx={quad.cradleRim.endPoint[0]} cy={quad.cradleRim.endPoint[1]} r={2.5} fill={color} />
            </g>

            <path d={quad.path} fill="none" stroke={cardBorder} strokeWidth={LINE_WIDTHS.hairline} />

            <path
              d={haloD}
              fill="none"
              stroke={color}
              strokeWidth={2.5}
              strokeLinecap="round"
            />
            {Array.from({ length: SWOT.dotCount }, (_, dotIndex) => (
              <circle
                key={dotIndex}
                cx={dotX}
                cy={roundCoordinate(dotBaseY + dotIndex * SWOT.dotStep)}
                r={SWOT.dotRadius}
                fill={color}
                fillOpacity={0.55 - dotIndex * 0.08}
              />
            ))}

            {theme.mode !== "dark" ? (
              <circle
                cx={quad.medallionCx}
                cy={roundCoordinate(quad.medallionCy + 2)}
                r={SWOT.outerMedallionRadius}
                fill={theme.colors.strong}
                fillOpacity={0.07}
              />
            ) : null}
            <circle
              cx={quad.medallionCx}
              cy={quad.medallionCy}
              r={SWOT.outerMedallionRadius}
              fill={theme.colors.surface}
              stroke={cardBorder}
              strokeWidth={LINE_WIDTHS.hairline}
            />
            <text
              className="swot-corner-letter"
              x={quad.medallionCx}
              y={centeredBaseline(quad.medallionCy - LETTER_STYLE.lineSpacing / 2, LETTER_STYLE)}
              textAnchor="middle"
              fontSize={LETTER_STYLE.size}
              fontWeight={LETTER_STYLE.weight}
              fill={color}
            >
              {quad.letter}
            </text>

            <Badge
              icon={quad.icon}
              size={SWOT.headerBadgeSize}
              shape="square"
              x={quad.badgeX}
              y={quad.badgeY}
              color={color}
              shell={true}
              borderStyle="subtle"
            />
            <TextLines textLines={quad.heading} x={quad.headingX} y={quad.headingY} textColor={theme.colors.strong} />
            <Divider
              x={quad.contentX}
              y={quad.dividerY}
              length={SWOT.dividerWidth}
              color={color}
              lineWidth={LINE_WIDTHS.regular}
            />

            {quad.placedPoints.map((point, index) => (
              <g key={index} className="swot-point">
                <Bullet x={point.bulletX} y={point.textY} lineSpacing={POINT_STYLE.lineSpacing} kind="dot" color={theme.colors.muted} />
                <TextLines textLines={point.block} x={point.textX} y={point.textY} textColor={theme.colors.body} />
              </g>
            ))}
          </g>
        );
      })}

      <g className="swot-center-hub">
        {theme.mode !== "dark" ? (
          <circle cx={layout.cx} cy={roundCoordinate(layout.cy + 3)} r={SWOT.hubRadius} fill={theme.colors.strong} fillOpacity={0.08} />
        ) : null}
        <circle cx={layout.cx} cy={layout.cy} r={SWOT.hubRadius} fill={theme.colors.surface} />
        {QUADRANTS.map((quad) => (
          <path
            key={`hub-arc-${quad.key}`}
            d={arcPath({
              cx: layout.cx,
              cy: layout.cy,
              radius: SWOT.hubRadius - SWOT.hubRingWidth / 2,
              start: quad.hubStart + 4,
              end: quad.hubEnd - 4,
            })}
            fill="none"
            stroke={roleColors[quad.key]}
            strokeWidth={SWOT.hubRingWidth}
            strokeLinecap="round"
          />
        ))}
        <circle
          cx={layout.cx}
          cy={layout.cy}
          r={SWOT.hubRadius - SWOT.hubRingWidth - 3}
          fill="none"
          stroke={theme.colors.edge}
          strokeWidth={LINE_WIDTHS.hairline}
        />
        <TextLines
          textLines={layout.hubLabel}
          x={layout.cx}
          y={roundCoordinate(layout.cy - layout.hubLabel.height / 2)}
          anchor="middle"
          textColor={theme.colors.strong}
        />
      </g>
    </g>
  );
}
