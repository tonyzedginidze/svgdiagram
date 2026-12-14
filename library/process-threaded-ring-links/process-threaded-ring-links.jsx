import React from "react";
import {
  Badge,
  Connector,
  LINE_WIDTHS,
  Marker,
  Pill,
  TYPE_SCALE,
  TextLines,
  accentShade,
  badgeDimensions,
  evenCeil,
  markerExtent,
  measurePill,
  mixHex,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  useTheme,
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// Horizontal ring chain proportions and tangent fillet geometry.
const RING = Object.freeze({
  minOuterRadius: 52,
  maxOuterRadius: 62,
  innerRatio: 0.5,
  barHalfRatio: 0.48,
  filletRatio: 0.36,
  seamOverlap: 1,
  tuckDepth: 14,
  shadowOffsetY: 11,
  shadowRxRatio: 0.68,
  shadowRy: 4.5,
});

// Vertical rhythm for top icon badges, stems, and bottom stage captions.
const STACK = Object.freeze({
  padX: 12,
  topPad: 6,
  bottomPad: 6,
  badgeSize: "lg",
  stemGapTop: 4,
  stemLength: 18,
  stemGapBottom: 4,
  ringToPillGap: 24,
  pillToTitleGap: 8,
  titleToDescGap: 4,
});

// Per-stage caption column widths.
const COLUMN = Object.freeze({
  minWidth: 136,
  baseGap: 14,
});

function buildLeftHalfPath(cx, cy, R, r) {
  const xSeam = roundCoordinate(cx + RING.seamOverlap);
  const rx = roundCoordinate(cx);
  const topY = roundCoordinate(cy - R);
  const botY = roundCoordinate(cy + R);
  const inBotY = roundCoordinate(cy + r);
  const inTopY = roundCoordinate(cy - r);
  const rr = roundCoordinate(R);
  const ir = roundCoordinate(r);
  return [
    `M ${xSeam} ${topY}`,
    `L ${rx} ${topY}`,
    `A ${rr} ${rr} 0 0 0 ${rx} ${botY}`,
    `L ${xSeam} ${botY}`,
    `L ${xSeam} ${inBotY}`,
    `L ${rx} ${inBotY}`,
    `A ${ir} ${ir} 0 0 1 ${rx} ${inTopY}`,
    `L ${xSeam} ${inTopY}`,
    "Z",
  ].join(" ");
}

function buildClosedRightHalfPath(cx, cy, R, r) {
  const rx = roundCoordinate(cx);
  const topY = roundCoordinate(cy - R);
  const botY = roundCoordinate(cy + R);
  const inBotY = roundCoordinate(cy + r);
  const inTopY = roundCoordinate(cy - r);
  const rr = roundCoordinate(R);
  const ir = roundCoordinate(r);
  return [
    `M ${rx} ${topY}`,
    `A ${rr} ${rr} 0 0 1 ${rx} ${botY}`,
    `L ${rx} ${inBotY}`,
    `A ${ir} ${ir} 0 0 0 ${rx} ${inTopY}`,
    "Z",
  ].join(" ");
}

function buildThreadedRightHalfPath(cx, cy, R, r, h, rf, dxF, barEndX) {
  const sinT = (h + rf) / (R + rf);
  const cosT = dxF / (R + rf);
  const tx = roundCoordinate(cx + R * cosT);
  const tyTop = roundCoordinate(cy - R * sinT);
  const tyBot = roundCoordinate(cy + R * sinT);
  const nx = roundCoordinate(cx + dxF);
  const nyTop = roundCoordinate(cy - h);
  const nyBot = roundCoordinate(cy + h);
  const rx = roundCoordinate(cx);
  const endX = roundCoordinate(barEndX);
  const rr = roundCoordinate(R);
  const ir = roundCoordinate(r);
  const fr = roundCoordinate(rf);
  return [
    `M ${rx} ${roundCoordinate(cy - R)}`,
    `A ${rr} ${rr} 0 0 1 ${tx} ${tyTop}`,
    `A ${fr} ${fr} 0 0 0 ${nx} ${nyTop}`,
    `L ${endX} ${nyTop}`,
    `L ${endX} ${nyBot}`,
    `L ${nx} ${nyBot}`,
    `A ${fr} ${fr} 0 0 0 ${tx} ${tyBot}`,
    `A ${rr} ${rr} 0 0 1 ${rx} ${roundCoordinate(cy + R)}`,
    `L ${rx} ${roundCoordinate(cy + r)}`,
    `A ${ir} ${ir} 0 0 0 ${rx} ${roundCoordinate(cy - r)}`,
    "Z",
  ].join(" ");
}

function buildHighlightArc(cx, cy, radius, startDeg, endDeg) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const x1 = roundCoordinate(cx + radius * Math.sin(toRad(startDeg)));
  const y1 = roundCoordinate(cy - radius * Math.cos(toRad(startDeg)));
  const x2 = roundCoordinate(cx + radius * Math.sin(toRad(endDeg)));
  const y2 = roundCoordinate(cy - radius * Math.cos(toRad(endDeg)));
  const rr = roundCoordinate(radius);
  return `M ${x1} ${y1} A ${rr} ${rr} 0 0 1 ${x2} ${y2}`;
}

export function layoutThreadedRingLinks(parameters, measureText, options = {}) {
  const { steps } = parameters;
  const count = steps.length;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(15, typography.title.size),
    lineSpacing: Math.min(20, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const { badgeSize } = badgeDimensions(STACK.badgeSize);
  const markerR = markerExtent("sm", "ring");

  // 1. Measure column width from widest unbreakable word and target compact footprint.
  const baseColW = count >= 6 ? 140 : 150;
  let colWidth = baseColW;
  for (const step of steps) {
    colWidth = Math.max(
      colWidth,
      wordFitWidth(step.label, titleStyle, { maxWidth: baseColW, wordCap: Infinity, measureText }),
      wordFitWidth(step.description, descStyle, { maxWidth: baseColW, wordCap: Infinity, measureText }),
    );
  }
  colWidth = evenCeil(Math.max(COLUMN.minWidth, colWidth));
  const colGap = COLUMN.baseGap + geom.spacing * 2;
  const pitch = evenCeil(colWidth + colGap);

  // 2. Derive ring radii and exact tangent fillet so the neck completes cleanly before the next ring.
  const R = roundCoordinate(Math.min(RING.maxOuterRadius, Math.max(RING.minOuterRadius, pitch * 0.4)));
  const r = roundCoordinate(R * RING.innerRatio);
  const h = roundCoordinate(r * RING.barHalfRatio);
  const maxDxF = pitch - R - 4;
  let rf = roundCoordinate(R * RING.filletRatio);
  let dxF = Math.sqrt((R + rf) ** 2 - (h + rf) ** 2);
  while (dxF > maxDxF && rf > 6) {
    rf = roundCoordinate(rf - 2);
    dxF = Math.sqrt((R + rf) ** 2 - (h + rf) ** 2);
  }

  // 3. Measure step pills, titles, and descriptions uniformly across all columns.
  const measured = steps.map((step, index) => {
    const numberText = String(index + 1).padStart(2, "0");
    const pill = measurePill(numberText, { measureText, size: "sm" });
    const titleBlock = wrapLines(step.label, {
      style: titleStyle,
      maxWidth: colWidth,
      wordCap: colWidth,
      measureText,
    });
    const descBlock = wrapLines(step.description, {
      style: descStyle,
      maxWidth: colWidth,
      wordCap: colWidth,
      measureText,
    });
    return { index, step, numberText, pill, titleBlock, descBlock };
  });

  const maxPillH = Math.max(...measured.map((item) => item.pill.height));
  const maxTitleH = Math.max(...measured.map((item) => item.titleBlock.height));
  const maxDescH = Math.max(...measured.map((item) => item.descBlock.height));

  // 4. Vertical coordinates.
  const badgeY = STACK.topPad;
  const stemY1 = roundCoordinate(badgeY + badgeSize + STACK.stemGapTop);
  const ringTop = evenCeil(stemY1 + STACK.stemLength + STACK.stemGapBottom);
  const stemY2 = roundCoordinate(ringTop - STACK.stemGapBottom - markerR);
  const ringCy = roundCoordinate(ringTop + R);
  const ringBottom = roundCoordinate(ringCy + R);

  const pillY = evenCeil(ringBottom + STACK.ringToPillGap);
  const titleY = evenCeil(pillY + maxPillH + STACK.pillToTitleGap);
  const descY = evenCeil(titleY + maxTitleH + STACK.titleToDescGap);
  const height = evenCeil(descY + maxDescH + STACK.bottomPad);

  // 5. Horizontal coordinates and exact SVG paths per stage.
  const firstCx = evenCeil(STACK.padX + Math.max(colWidth / 2, R));
  const lastCx = firstCx + (count - 1) * pitch;
  const width = evenCeil(lastCx + Math.max(colWidth / 2, R) + STACK.padX);

  const items = measured.map((item, index) => {
    const cx = roundCoordinate(firstCx + index * pitch);
    const hasNext = index < count - 1;
    const nextCx = hasNext ? roundCoordinate(firstCx + (index + 1) * pitch) : null;
    const barEndX = hasNext ? roundCoordinate(nextCx + r + RING.tuckDepth) : null;

    const leftHalfD = buildLeftHalfPath(cx, ringCy, R, r);
    const rightHalfD = hasNext
      ? buildThreadedRightHalfPath(cx, ringCy, R, r, h, rf, dxF, barEndX)
      : buildClosedRightHalfPath(cx, ringCy, R, r);

    const topRimD = buildHighlightArc(cx, ringCy, R - 1.5, -52, 46);
    const innerBottomRimD = buildHighlightArc(cx, ringCy, r + 1.5, 138, 222);

    return {
      ...item,
      cx,
      nextCx,
      hasNext,
      badgeX: roundCoordinate(cx - badgeSize / 2),
      badgeY,
      pillX: roundCoordinate(cx - item.pill.width / 2),
      leftHalfD,
      rightHalfD,
      topRimD,
      innerBottomRimD,
    };
  });

  return {
    width,
    height,
    R,
    r,
    h,
    ringCy,
    ringTop,
    ringBottom,
    stemY1,
    stemY2,
    pillY,
    titleY,
    descY,
    colWidth,
    items,
  };
}

export function ThreadedRingLinksBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const ringColors = seriesColors(layout.items.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const { R, r, h, ringCy } = layout;

  return (
    <g className="process-threaded-ring-links">
      <defs>
        {layout.items.map((item, index) => {
          const color = ringColors[index];
          const topStop = mixHex(color, "#ffffff", isDark ? 0.08 : 0.14);
          const botStop = mixHex(color, colors.strong, isDark ? 0.24 : 0.16);
          const gradId = scopedId("ring-grad", [index, color, ringCy, R, isDark ? 1 : 0]);
          const leftClipId = scopedId("ring-left-clip", [index, item.cx, ringCy, R, r]);
          const rightClipId = scopedId("ring-right-clip", [index, item.cx, ringCy, R, r, item.hasNext ? 1 : 0]);
          const tuckGradId = scopedId("ring-tuck-shadow", [index, item.nextCx ?? 0, r]);
          return (
            <React.Fragment key={`defs-${item.index}`}>
              <linearGradient id={gradId} x1="0" y1={ringCy - R} x2="0" y2={ringCy + R} gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor={topStop} />
                <stop offset="48%" stopColor={color} />
                <stop offset="100%" stopColor={botStop} />
              </linearGradient>
              <clipPath id={leftClipId}>
                <path d={item.leftHalfD} />
              </clipPath>
              <clipPath id={rightClipId}>
                <path d={item.rightHalfD} />
              </clipPath>
              {item.hasNext ? (
                <linearGradient
                  id={tuckGradId}
                  x1={roundCoordinate(item.nextCx + r - 14)}
                  y1="0"
                  x2={roundCoordinate(item.nextCx + r + 2)}
                  y2="0"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0%" stopColor={colors.strong} stopOpacity={0} />
                  <stop offset="100%" stopColor={colors.strong} stopOpacity={isDark ? 0.42 : 0.28} />
                </linearGradient>
              ) : null}
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Quiet floor contact shadows beneath each ring (light mode only) */}
      {!isDark
        ? layout.items.map((item) => (
            <ellipse
              key={`floor-${item.index}`}
              cx={item.cx}
              cy={roundCoordinate(layout.ringBottom + RING.shadowOffsetY)}
              rx={roundCoordinate(R * RING.shadowRxRatio)}
              ry={RING.shadowRy}
              fill={colors.strong}
              fillOpacity={0.08}
            />
          ))
        : null}

      {/* Layer 2: Top icon badges and stems connecting down to each ring's crown */}
      {layout.items.map((item, index) => {
        const color = ringColors[index];
        return (
          <g key={`top-${item.index}`} className="ring-step-badge">
            <Connector
              x1={item.cx}
              y1={layout.stemY1}
              x2={item.cx}
              y2={layout.stemY2}
              color={colors.line}
              lineWidth={LINE_WIDTHS.hairline}
            />
            <Marker x={item.cx} y={layout.stemY2} size="sm" kind="ring" color={color} backdrop={colors.surface} />
            <Badge
              x={item.badgeX}
              y={item.badgeY}
              size={STACK.badgeSize}
              radius="full"
              icon={item.step.icon}
              color={color}
            />
          </g>
        );
      })}

      {/* Layer 3 (Pass 1): Receiving left half of every ring + cast shadow from incoming bar */}
      {layout.items.map((item, index) => {
        const color = ringColors[index];
        const gradId = scopedId("ring-grad", [index, color, ringCy, R, isDark ? 1 : 0]);
        const leftClipId = scopedId("ring-left-clip", [index, item.cx, ringCy, R, r]);
        return (
          <g key={`left-${item.index}`} className="ring-left-half">
            <path d={item.leftHalfD} fill={`url(#${gradId})`} />
            {index > 0 && !isDark ? (
              <g clipPath={`url(#${leftClipId})`}>
                <rect
                  x={roundCoordinate(item.cx - R - 2)}
                  y={roundCoordinate(ringCy - h - 2)}
                  width={roundCoordinate(R + 4)}
                  height={roundCoordinate(h * 2 + 10)}
                  rx={4}
                  fill={colors.strong}
                  fillOpacity={0.12}
                />
                <rect
                  x={roundCoordinate(item.cx - R - 2)}
                  y={roundCoordinate(ringCy + h - 1)}
                  width={roundCoordinate(R + 4)}
                  height={5}
                  fill={colors.strong}
                  fillOpacity={0.14}
                />
              </g>
            ) : null}
          </g>
        );
      })}

      {/* Layer 4 (Pass 2): Sending right half + threaded neck in left-to-right z-order */}
      {layout.items.map((item, index) => {
        const color = ringColors[index];
        const gradId = scopedId("ring-grad", [index, color, ringCy, R, isDark ? 1 : 0]);
        const rightClipId = scopedId("ring-right-clip", [index, item.cx, ringCy, R, r, item.hasNext ? 1 : 0]);
        const tuckGradId = scopedId("ring-tuck-shadow", [index, item.nextCx ?? 0, r]);
        const highlightStroke = mixHex(color, "#ffffff", 0.55);

        return (
          <g key={`right-${item.index}`} className="ring-right-half">
            <path d={item.rightHalfD} fill={`url(#${gradId})`} />
            {item.hasNext ? (
              <g clipPath={`url(#${rightClipId})`}>
                <rect
                  x={roundCoordinate(item.nextCx + r - 14)}
                  y={roundCoordinate(ringCy - h - 1)}
                  width={18}
                  height={roundCoordinate(h * 2 + 2)}
                  fill={`url(#${tuckGradId})`}
                />
              </g>
            ) : null}
            {!isDark ? (
              <g>
                <path
                  d={item.topRimD}
                  fill="none"
                  stroke={highlightStroke}
                  strokeWidth={LINE_WIDTHS.hairline}
                  strokeLinecap="round"
                  strokeOpacity={0.55}
                />
                <path
                  d={item.innerBottomRimD}
                  fill="none"
                  stroke={highlightStroke}
                  strokeWidth={LINE_WIDTHS.hairline}
                  strokeLinecap="round"
                  strokeOpacity={0.38}
                />
              </g>
            ) : null}
          </g>
        );
      })}

      {/* Layer 5: Numbered step pills and aligned stage titles + descriptions */}
      {layout.items.map((item, index) => {
        const color = ringColors[index];
        const titleInk = accentShade(color, theme);
        return (
          <g key={`caption-${item.index}`} className="ring-step-caption">
            <Pill pill={item.pill} x={item.pillX} y={layout.pillY} color={color} variant="tint" />
            <TextLines
              textLines={item.titleBlock}
              x={item.cx}
              y={layout.titleY}
              anchor="middle"
              textColor={titleInk}
            />
            <TextLines
              textLines={item.descBlock}
              x={item.cx}
              y={layout.descY}
              anchor="middle"
              textColor={colors.body}
            />
          </g>
        );
      })}
    </g>
  );
}
