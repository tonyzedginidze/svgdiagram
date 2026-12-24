import React from "react";
import {
  englishLabels,
  AmountLabel,
  Connector,
  FONT_WEIGHTS,
  StableIcon,
  LINE_WIDTHS,
  Marker,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  accentShade,
  amountFormatter,
  centeredBaseline,
  evenCeil,
  markerExtent,
  measureAmountLabel,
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

// Inverted 3D cone geometry, elliptical lid, and zigzag baseline sockets.
const CONE = Object.freeze({
  rx: 46,
  ry: 19,
  defaultHeight: 130,
  maxValueHeight: 148,
  minValueHeight: 68,
  tipRadius: 4.5,
  zigzagRise: 86,
  socketRx: 13,
  socketRy: 5,
  iconSize: 26,
  numberSize: 20,
});

// Alternating pocket-nested captions and outer canvas padding.
const CAPTION = Object.freeze({
  minWidth: 140,
  colGap: 16,
  padX: 14,
  padY: 12,
  titleGap: 4,
  pillGap: 6,
  upperStemGap: 14,
  zigzagClearance: 10,
});

function buildConePath(cx, lidCy, apexY, rx, ry) {
  const H = apexY - lidCy;
  const yt = (ry * ry) / H;
  const xt = rx * Math.sqrt(Math.max(0.01, 1 - (ry / H) ** 2));

  const lx = roundCoordinate(cx - xt);
  const rxPt = roundCoordinate(cx + xt);
  const ty = roundCoordinate(lidCy + yt);

  const slopeDx = xt;
  const slopeDy = H - yt;
  const slopeLen = Math.hypot(slopeDx, slopeDy);
  const tipOffset = CONE.tipRadius;
  const tipLeftX = roundCoordinate(cx - (slopeDx / slopeLen) * tipOffset);
  const tipRightX = roundCoordinate(cx + (slopeDx / slopeLen) * tipOffset);
  const tipSideY = roundCoordinate(apexY - (slopeDy / slopeLen) * tipOffset);

  return [
    `M ${lx} ${ty}`,
    `L ${tipLeftX} ${tipSideY}`,
    `Q ${roundCoordinate(cx)} ${roundCoordinate(apexY + 1.5)} ${tipRightX} ${tipSideY}`,
    `L ${rxPt} ${ty}`,
    `A ${rx} ${ry} 0 0 1 ${lx} ${ty}`,
    "Z",
  ].join(" ");
}

export function layoutZigzagMilestoneCones(parameters, measureText, options = {}, localize = englishLabels) {
  const { milestones, unit } = parameters;
  const count = milestones.length;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14.5, typography.title.size),
    lineSpacing: Math.min(19, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  const hasValues = milestones[0].value !== undefined;
  const maxVal = hasValues ? Math.max(...milestones.map((m) => m.value)) : 1;
  const fmt = hasValues ? amountFormatter(milestones.map((m) => m.value), undefined, localize.language) : null;
  const amountLabels = milestones.map(milestone => {
    if (!hasValues) return null;
    return measureAmountLabel(unit ? `${fmt(milestone.value)} ${unit}` : fmt(milestone.value), measureText);
  });

  // 1. Measure uniform caption column width and zigzag pitch.
  const baseColW = count >= 6 ? 140 : 150;
  let colWidth = baseColW;
  for (const m of milestones) {
    colWidth = Math.max(
      colWidth,
      wordFitWidth(m.label, titleStyle, { maxWidth: baseColW, wordCap: Infinity, measureText }),
      wordFitWidth(m.description, descStyle, { maxWidth: baseColW, wordCap: Infinity, measureText }),
    );
  }
  colWidth = evenCeil(Math.max(CAPTION.minWidth, colWidth, ...amountLabels.map(label => label?.width ?? 0)));
  const pitch = evenCeil(colWidth + CAPTION.colGap + geom.spacing * 2);

  // 2. Measure every milestone's caption and optional value pill, and compute exact cone heights.
  const measured = milestones.map((m, index) => {
    const numberText = String(index + 1).padStart(2, "0");
    const isHigh = index % 2 === 1;
    const coneHeight = hasValues
      ? roundCoordinate(CONE.maxValueHeight * (m.value / maxVal))
      : CONE.defaultHeight;
    if (hasValues && coneHeight < CONE.minValueHeight) {
      throw new TextFitError(`milestones[${index}].value is too small relative to the largest value to draw a legible cone`);
    }
    const valuePill = amountLabels[index];
    const titleBlock = wrapLines(m.label, { style: titleStyle, maxWidth: colWidth, wordCap: colWidth, measureText });
    const descBlock = wrapLines(m.description, { style: descStyle, maxWidth: colWidth, wordCap: colWidth, measureText });
    const captionHeight = evenCeil(
      (valuePill ? valuePill.height + CAPTION.pillGap : 0) + titleBlock.height + CAPTION.titleGap + descBlock.height,
    );
    return { index, milestone: m, numberText, isHigh, coneHeight, valuePill, titleBlock, descBlock, captionHeight };
  });

  // 3. Vertical geometry: ensure both upper captions (above low cones) and raised cones clear top padding,
  //    and lower captions (below high sockets) clear the diagonal zigzag segments cleanly.
  const maxLowCaptionH = Math.max(...measured.filter((m) => !m.isHigh).map((m) => m.captionHeight));
  const maxHighCaptionH = Math.max(...measured.filter((m) => m.isHigh).map((m) => m.captionHeight));
  const maxLowConeH = Math.max(...measured.filter((m) => !m.isHigh).map((m) => m.coneHeight));
  const maxHighConeH = Math.max(...measured.filter((m) => m.isHigh).map((m) => m.coneHeight));

  const lowTopReach = maxLowConeH + CONE.ry + CAPTION.upperStemGap + maxLowCaptionH;
  const highTopReach = CONE.zigzagRise + maxHighConeH + CONE.ry;
  const yLow = evenCeil(CAPTION.padY + Math.max(lowTopReach, highTopReach));
  const yHigh = roundCoordinate(yLow - CONE.zigzagRise);

  // Diagonal zigzag drops from (cx_odd, yHigh) to (cx_even, yLow) over horizontal span `pitch`.
  // Lower caption top must sit far enough below yHigh that its corners clear the diagonal zigzag line.
  const halfCaptionClear = colWidth / 2 + CAPTION.zigzagClearance;
  const minLowerOffset = Math.ceil(CONE.zigzagRise * Math.min(0.92, halfCaptionClear / pitch));
  const lowerCaptionY = evenCeil(yHigh + Math.max(44, minLowerOffset));

  const height = evenCeil(Math.max(yLow + CONE.socketRy + CAPTION.padY, lowerCaptionY + maxHighCaptionH + CAPTION.padY));

  // 4. Horizontal placement and per-cone paths.
  const firstCx = evenCeil(CAPTION.padX + Math.max(colWidth / 2, CONE.rx));
  const lastCx = firstCx + (count - 1) * pitch;
  const width = evenCeil(lastCx + Math.max(colWidth / 2, CONE.rx) + CAPTION.padX);

  const items = measured.map((item, index) => {
    const cx = roundCoordinate(firstCx + index * pitch);
    const apexY = item.isHigh ? yHigh : yLow;
    const lidCy = roundCoordinate(apexY - item.coneHeight);
    const lidTop = roundCoordinate(lidCy - CONE.ry);
    const coneD = buildConePath(cx, lidCy, apexY, CONE.rx, CONE.ry);

    const iconCy = roundCoordinate(lidCy + CONE.ry + (item.coneHeight - CONE.ry) * 0.3);
    const captionTopY = item.isHigh
      ? lowerCaptionY
      : roundCoordinate(lidTop - CAPTION.upperStemGap - item.captionHeight);

    const stemY1 = item.isHigh ? roundCoordinate(apexY + CONE.socketRy + 4) : roundCoordinate(captionTopY + item.captionHeight + 4);
    const stemY2 = item.isHigh ? roundCoordinate(lowerCaptionY - 4) : roundCoordinate(lidTop - 4);
    const hasStem = stemY2 - stemY1 >= 8;

    return {
      ...item,
      cx,
      apexY,
      lidCy,
      lidTop,
      coneD,
      iconX: roundCoordinate(cx - CONE.iconSize / 2),
      iconY: roundCoordinate(iconCy - CONE.iconSize / 2),
      captionTopY,
      stemY1,
      stemY2,
      hasStem,
    };
  });

  const zigzagPath = items
    .map((item, idx) => `${idx === 0 ? "M" : "L"} ${item.cx} ${item.apexY}`)
    .join(" ");

  return {
    width,
    height,
    yLow,
    yHigh,
    markerR,
    zigzagPath,
    items,
  };
}

export function ZigzagMilestoneConesBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const coneColors = seriesColors(layout.items.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const railColor = isDark ? colors.line : colors.strong;
  const lidBottomColor = isDark ? mixHex(colors.surface, colors.strong, 0.08) : colors.soft;

  return (
    <g className="timeline-zigzag-milestone-cones">
      <defs>
        {layout.items.map((item, index) => {
          const color = coneColors[index];
          const litLeft = mixHex(color, "#ffffff", isDark ? 0.1 : 0.2);
          const shadedRight = mixHex(color, colors.strong, isDark ? 0.34 : 0.24);
          const coneGradId = scopedId("cone-grad", [index, color, item.cx, isDark ? 1 : 0]);
          const coneClipId = scopedId("cone-clip", [index, item.cx, item.lidCy, item.apexY]);
          const lidGradId = scopedId("cone-lid", [index, item.lidCy, isDark ? 1 : 0]);
          return (
            <React.Fragment key={`defs-${item.index}`}>
              <linearGradient
                id={coneGradId}
                x1={roundCoordinate(item.cx - CONE.rx)}
                y1="0"
                x2={roundCoordinate(item.cx + CONE.rx)}
                y2="0"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={litLeft} />
                <stop offset="44%" stopColor={color} />
                <stop offset="100%" stopColor={shadedRight} />
              </linearGradient>
              <clipPath id={coneClipId}>
                <path d={item.coneD} />
              </clipPath>
              <linearGradient
                id={lidGradId}
                x1="0"
                y1={roundCoordinate(item.lidCy - CONE.ry)}
                x2="0"
                y2={roundCoordinate(item.lidCy + CONE.ry)}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={colors.surface} />
                <stop offset="100%" stopColor={lidBottomColor} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Bold zigzag baseline path and recessed elliptical anchor sockets */}
      <g className="zigzag-baseline">
        <path
          d={layout.zigzagPath}
          fill="none"
          stroke={railColor}
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {layout.items.map((item) => (
          <g key={`socket-${item.index}`}>
            {!isDark ? (
              <ellipse
                cx={item.cx}
                cy={roundCoordinate(item.apexY + 2)}
                rx={CONE.socketRx + 2}
                ry={CONE.socketRy + 1.5}
                fill={colors.strong}
                fillOpacity={0.1}
              />
            ) : null}
            <ellipse
              cx={item.cx}
              cy={item.apexY}
              rx={CONE.socketRx}
              ry={CONE.socketRy}
              fill={railColor}
            />
            <ellipse
              cx={item.cx}
              cy={item.apexY}
              rx={CONE.socketRx - 4}
              ry={CONE.socketRy - 1.8}
              fill={colors.surface}
              fillOpacity={0.18}
            />
          </g>
        ))}
      </g>

      {/* Layer 2: Inverted 3D conical pins (paint high/back cones before low/front cones) */}
      {[...layout.items]
        .sort((a, b) => (a.isHigh === b.isHigh ? a.index - b.index : a.isHigh ? -1 : 1))
        .map((item) => {
          const color = coneColors[item.index];
          const coneGradId = scopedId("cone-grad", [item.index, color, item.cx, isDark ? 1 : 0]);
          const coneClipId = scopedId("cone-clip", [item.index, item.cx, item.lidCy, item.apexY]);
          const lidGradId = scopedId("cone-lid", [item.index, item.lidCy, isDark ? 1 : 0]);
          const iconInk = textOn(color);
          const numInk = accentShade(color, theme);

          return (
            <g key={`cone-${item.index}`} className="milestone-cone">
              <path d={item.coneD} fill={`url(#${coneGradId})`} />
              {!isDark ? (
                <g clipPath={`url(#${coneClipId})`}>
                  <ellipse
                    cx={item.cx}
                    cy={roundCoordinate(item.lidCy + 4)}
                    rx={CONE.rx + 1}
                    ry={CONE.ry + 1}
                    fill={colors.strong}
                    fillOpacity={0.14}
                  />
                </g>
              ) : null}
              <StableIcon icon={item.milestone.icon} x={item.iconX} y={item.iconY} size={CONE.iconSize} color={iconInk} />

              {/* Machined elliptical top lid with subtle inner accent ring and step numeral */}
              <ellipse
                cx={item.cx}
                cy={item.lidCy}
                rx={CONE.rx}
                ry={CONE.ry}
                fill={`url(#${lidGradId})`}
                stroke={colors.edge}
                strokeWidth={LINE_WIDTHS.hairline}
              />
              <ellipse
                cx={item.cx}
                cy={item.lidCy}
                rx={CONE.rx - 5}
                ry={CONE.ry - 2.4}
                fill="none"
                stroke={color}
                strokeOpacity={0.22}
                strokeWidth={LINE_WIDTHS.hairline}
              />
              <text
                x={item.cx}
                y={centeredBaseline(item.lidCy - 12, { size: CONE.numberSize, lineSpacing: 24 })}
                textAnchor="middle"
                fontSize={CONE.numberSize}
                fontWeight={FONT_WEIGHTS.bold}
                fill={numInk}
              >
                {item.numberText}
              </text>
            </g>
          );
        })}

      {/* Layer 3: Alternating pocket-nested captions and quiet stems */}
      {layout.items.map((item, index) => {
        const color = coneColors[index];
        const titleInk = accentShade(color, theme);
        let cursorY = item.captionTopY;
        const pillY = item.valuePill ? cursorY : null;
        if (item.valuePill) cursorY = roundCoordinate(cursorY + item.valuePill.height + CAPTION.pillGap);
        const titleY = cursorY;
        const descY = roundCoordinate(titleY + item.titleBlock.height + CAPTION.titleGap);

        return (
          <g key={`caption-${item.index}`} className="milestone-caption">
            {item.hasStem ? (
              <g>
                <Connector
                  x1={item.cx}
                  y1={item.stemY1}
                  x2={item.cx}
                  y2={item.stemY2}
                  color={mixHex(color, colors.line, 0.5)}
                  lineWidth={LINE_WIDTHS.hairline}
                  dash="dotted"
                />
                {item.isHigh ? (
                  <Marker
                    x={item.cx}
                    y={item.stemY2}
                    size="sm"
                    kind="ring"
                    color={color}
                    backdrop={colors.surface}
                  />
                ) : null}
              </g>
            ) : null}
            {item.valuePill ? (
              <AmountLabel
                label={item.valuePill}
                x={roundCoordinate(item.cx - item.valuePill.width / 2)}
                y={pillY}
                color={color}
                variant="tint"
              />
            ) : null}
            <TextLines
              textLines={item.titleBlock}
              x={item.cx}
              y={titleY}
              anchor="middle"
              textColor={titleInk}
            />
            <TextLines
              textLines={item.descBlock}
              x={item.cx}
              y={descY}
              anchor="middle"
              textColor={colors.body}
            />
          </g>
        );
      })}
    </g>
  );
}
