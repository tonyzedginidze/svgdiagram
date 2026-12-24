import React from "react";
import {
  englishLabels,
  AmountLabel,
  LINE_WIDTHS,
  StableIcon,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  amountFormatter,
  evenCeil,
  measureAmountLabel,
  mixHex,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  useTheme,
  valueScale,
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// Folded mountain ribbon geometry and shared zero-baseline plot proportions.
const MOUNTAIN = Object.freeze({
  bandWidth: 42,
  minPitch: 112,
  plotHeight: 280,
  iconSize: 22,
  iconGap: 6,
  pillGap: 8,
  labelGap: 12,
  arrowShaftReach: 72,
  arrowHeadHalfW: 36,
  arrowHeadLength: 42,
  axisLabelGap: 10,
  padX: 18,
  padY: 16,
});

// Upper-left insight note card geometry.
const NOTE = Object.freeze({
  width: 248,
  padX: 16,
  padY: 14,
  titleGap: 6,
  ruleHeight: 3,
  ruleWidth: 28,
  ruleGap: 8,
  clearance: 16,
});

function formatValue(val, fmt, unit, localize) {
  const s = fmt(val);
  if (!unit) return s;
  return unit.startsWith("$") || unit.startsWith("€") || unit.startsWith("£")
    ? `${unit.slice(0, 1)}${s}${unit.slice(1)}`
    : unit === "%"
      ? `${s}${localize.percent}`
      : `${s} ${unit}`;
}

export function layoutFoldedMountainGrowthArrow(parameters, measureText, options = {}, localize = englishLabels) {
  const { bars, unit, target, targetLabel, note } = parameters;
  const count = bars.length;
  const hasTarget = target !== undefined;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const labelStyle = TYPE_SCALE.bodyStrong;
  const tickStyle = TYPE_SCALE.small;
  const noteTitleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(15.5, typography.title.size),
    lineSpacing: Math.min(20, typography.title.lineSpacing),
  };
  const noteDescStyle = TYPE_SCALE.small;

  // 1. Shared zero-based value scale covering all bars and optional target.
  const allValues = [0, ...bars.map((b) => b.value), ...(hasTarget ? [target] : [])];
  const scale = valueScale(allValues, { ticks: 5 });
  const fmt = amountFormatter(allValues, undefined, localize.language);

  // Measure left Y-axis tick labels.
  const tickItems = scale.ticks.map((tick) => {
    const text = formatValue(tick, fmt, unit, localize);
    const block = wrapLines(text, { style: tickStyle, maxWidth: 120, wordCap: 120, measureText });
    return { value: tick, position: scale.position(tick), block };
  });
  const axisWidth = evenCeil(Math.max(...tickItems.map((t) => t.block.width)) + MOUNTAIN.axisLabelGap);

  // 2. Measure peak value pills and baseline category labels.
  const measuredBars = bars.map((bar, index) => {
    const valueText = formatValue(bar.value, fmt, unit, localize);
    const valuePill = measureAmountLabel(valueText, measureText);
    const minLabelW = Math.max(
      MOUNTAIN.minPitch - 12,
      wordFitWidth(bar.label, labelStyle, { maxWidth: MOUNTAIN.minPitch - 12, wordCap: Infinity, measureText }),
    );
    return { index, bar, valueText, valuePill, minLabelW };
  });

  const pitch = evenCeil(
    Math.max(
      MOUNTAIN.minPitch,
      ...measuredBars.map((b) => Math.max(b.minLabelW + 12, b.valuePill.width + 16)),
    ) + geom.spacing * 2,
  );

  const barsWithLabels = measuredBars.map((b) => {
    const labelBlock = wrapLines(b.bar.label, {
      style: labelStyle,
      maxWidth: pitch - 10,
      wordCap: pitch - 10,
      measureText,
    });
    return { ...b, labelBlock };
  });

  // Measure optional target labels.
  let targetMeta = null;
  if (hasTarget) {
    const tValText = formatValue(target, fmt, unit, localize);
    const tPill = measureAmountLabel(tValText, measureText);
    const tLabelBlock = wrapLines(targetLabel, {
      style: labelStyle,
      maxWidth: 132,
      wordCap: 132,
      measureText,
    });
    targetMeta = {
      value: target,
      label: targetLabel,
      valuePill: tPill,
      labelBlock: tLabelBlock,
      badgeBlockH: evenCeil(tLabelBlock.height + 4 + tPill.height),
      badgeBlockW: evenCeil(Math.max(tLabelBlock.width, tPill.width)),
    };
  }

  // Measure optional upper-left insight note card.
  let noteBox = null;
  if (note) {
    const innerW = NOTE.width - NOTE.padX * 2;
    const titleBlock = wrapLines(note.title, {
      style: noteTitleStyle,
      maxWidth: innerW,
      wordCap: innerW,
      measureText,
    });
    const descBlock = wrapLines(note.description, {
      style: noteDescStyle,
      maxWidth: innerW,
      wordCap: innerW,
      measureText,
    });
    const cardH = evenCeil(
      NOTE.padY * 2 + titleBlock.height + NOTE.titleGap + NOTE.ruleHeight + NOTE.ruleGap + descBlock.height,
    );
    noteBox = { titleBlock, descBlock, width: NOTE.width, height: cardH };
  }

  // 3. Horizontal layout: left padding + Y-axis + peaks + optional soaring target arrow + right padding.
  const padX = evenCeil(MOUNTAIN.padX + geom.spacing);
  const padY = evenCeil(MOUNTAIN.padY + geom.spacing);
  const plotLeft = padX + axisWidth;
  // Each peak spans `pitch`, with adjacent valleys overlapping by `bandWidth` so the ribbon folds continuously.
  const stepAdvance = pitch;
  const firstPeakLeft = plotLeft + 10;

  // 4. Vertical layout: reserve top clearance above tallest peak's icon+pill and optional target arrowhead.
  const peakTopOverhead = MOUNTAIN.pillGap + measuredBars[0].valuePill.height + MOUNTAIN.iconGap + MOUNTAIN.iconSize;
  const targetTopOverhead = targetMeta ? targetMeta.badgeBlockH + 10 : 0;
  const topOverhead = evenCeil(Math.max(peakTopOverhead, targetTopOverhead, 48));

  const plotTop = padY + topOverhead;
  const baselineY = plotTop + MOUNTAIN.plotHeight;
  const valueY = (v) => roundCoordinate(baselineY - scale.position(v) * MOUNTAIN.plotHeight);

  // Build every peak's exact 3D accordion polygons (Front Ascending Face + Back Descending Face + Under-Crease Shadow).
  const bw = MOUNTAIN.bandWidth;
  const peakItems = barsWithLabels.map((item, i) => {
    const xL = roundCoordinate(firstPeakLeft + i * stepAdvance);
    const xR = roundCoordinate(xL + stepAdvance + bw);
    const cx = roundCoordinate((xL + xR) / 2);
    const peakY = valueY(item.bar.value);
    const topL = roundCoordinate(cx - bw / 2);
    const topR = roundCoordinate(cx + bw / 2);

    // Front ascending face: [xL, base] -> [xL + bw, base] -> [topR, peakY] -> [topL, peakY]
    const frontPts = [
      [xL, baselineY],
      [roundCoordinate(xL + bw), baselineY],
      [topR, peakY],
      [topL, peakY],
    ];
    const frontD = `M ${frontPts.map((p) => `${p[0]} ${p[1]}`).join(" L ")} Z`;

    // Back descending face: [topL, peakY] -> [topR, peakY] -> [xR, base] -> [xR - bw, base]
    const backPts = [
      [topL, peakY],
      [topR, peakY],
      [xR, baselineY],
      [roundCoordinate(xR - bw), baselineY],
    ];
    const backD = `M ${backPts.map((p) => `${p[0]} ${p[1]}`).join(" L ")} Z`;

    // Triangular fold-crease cast shadow projected from the front ascending face's right edge onto the back descending face
    const shadowDepth = Math.min(44, Math.max(14, (baselineY - peakY) * 0.34));
    const backSlopeX = (xR - topR) / Math.max(1, baselineY - peakY);
    const shadowTipX = roundCoordinate(topR + backSlopeX * shadowDepth);
    const shadowTipY = roundCoordinate(peakY + shadowDepth);
    const shadowD = `M ${topL} ${peakY} L ${topR} ${peakY} L ${shadowTipX} ${shadowTipY} L ${roundCoordinate(
      topL + (xR - bw - topL) * (shadowDepth / Math.max(1, baselineY - peakY)),
    )} ${shadowTipY} Z`;

    const pillY = roundCoordinate(peakY - MOUNTAIN.pillGap - item.valuePill.height);
    const iconY = roundCoordinate(pillY - MOUNTAIN.iconGap - MOUNTAIN.iconSize);
    const labelY = roundCoordinate(baselineY + MOUNTAIN.labelGap);

    return {
      ...item,
      xL,
      xR,
      cx,
      peakY,
      topL,
      topR,
      frontD,
      backD,
      shadowD,
      pillY,
      iconY,
      labelY,
    };
  });

  // Build optional soaring target growth arrow emerging from the last peak's right valley foot.
  const lastPeak = peakItems[peakItems.length - 1];
  let arrow = null;
  let plotRight = lastPeak.xR + 12;

  if (hasTarget) {
    const footLeft = roundCoordinate(lastPeak.xR - bw);
    const footRight = lastPeak.xR;
    const tipY = valueY(target);
    const rise = Math.max(40, baselineY - tipY);
    const shaftRun = MOUNTAIN.arrowShaftReach;
    const tipX = roundCoordinate(footLeft + bw / 2 + shaftRun);

    // Direction unit vector from foot center to tip (up-right: ux > 0, uy < 0)
    // Left-hand normal is (uy, -ux) -> points up-left; right-hand normal is (-uy, ux) -> points down-right.
    const dx = tipX - (footLeft + bw / 2);
    const dy = tipY - baselineY;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const lx = uy;
    const ly = -ux;

    const headLen = Math.min(MOUNTAIN.arrowHeadLength, rise * 0.42);
    const neckX = tipX - ux * headLen;
    const neckY = tipY - uy * headLen;
    const neckLeft = [roundCoordinate(neckX + lx * (bw / 2)), roundCoordinate(neckY + ly * (bw / 2))];
    const neckRight = [roundCoordinate(neckX - lx * (bw / 2)), roundCoordinate(neckY - ly * (bw / 2))];
    const barbLeft = [
      roundCoordinate(neckX + lx * MOUNTAIN.arrowHeadHalfW),
      roundCoordinate(neckY + ly * MOUNTAIN.arrowHeadHalfW),
    ];
    const barbRight = [
      roundCoordinate(neckX - lx * MOUNTAIN.arrowHeadHalfW),
      roundCoordinate(neckY - ly * MOUNTAIN.arrowHeadHalfW),
    ];

    const arrowD = [
      `M ${footLeft} ${baselineY}`,
      `L ${footRight} ${baselineY}`,
      `L ${neckRight[0]} ${neckRight[1]}`,
      `L ${barbRight[0]} ${barbRight[1]}`,
      `L ${tipX} ${tipY}`,
      `L ${barbLeft[0]} ${barbLeft[1]}`,
      `L ${neckLeft[0]} ${neckLeft[1]}`,
      "Z",
    ].join(" ");

    const labelCenterX = roundCoordinate(tipX);
    const pillY = roundCoordinate(tipY - 10 - targetMeta.valuePill.height);
    const labelY = roundCoordinate(pillY - 4 - targetMeta.labelBlock.height);
    const arrowRightEdge = Math.max(
      tipX,
      barbRight[0],
      labelCenterX + targetMeta.badgeBlockW / 2,
    );
    plotRight = evenCeil(arrowRightEdge + 12);

    arrow = {
      d: arrowD,
      tipX,
      tipY,
      footLeft,
      footRight,
      labelCenterX,
      pillY,
      labelY,
      ...targetMeta,
    };
  }

  // Position optional upper-left insight note card cleanly in the open upper-left bay.
  let notePlacement = null;
  if (noteBox) {
    const nx = roundCoordinate(plotLeft + 12);
    // Keep card top aligned near plotTop, and ensure its bottom clears the first two peaks' icons cleanly.
    const firstPeakTop = peakItems[0].iconY;
    const preferredY = roundCoordinate(plotTop + 4);
    const fitsAboveFirst = preferredY + noteBox.height + NOTE.clearance <= firstPeakTop;
    const ny = fitsAboveFirst ? preferredY : roundCoordinate(Math.max(padY, firstPeakTop - NOTE.clearance - noteBox.height));
    notePlacement = {
      ...noteBox,
      x: nx,
      y: ny,
    };
  }

  const maxLabelH = Math.max(...peakItems.map((p) => p.labelBlock.height));
  const width = evenCeil(plotRight + padX);
  const height = evenCeil(baselineY + MOUNTAIN.labelGap + maxLabelH + padY);

  return {
    width,
    height,
    plotLeft,
    plotRight: arrow ? Math.max(lastPeak.xR, arrow.tipX) : lastPeak.xR,
    plotTop,
    baselineY,
    tickItems,
    peakItems,
    arrow,
    notePlacement,
  };
}

export function FoldedMountainGrowthArrowBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const colorCount = layout.peakItems.length + (layout.arrow ? 1 : 0);
  const palette = seriesColors(colorCount, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  return (
    <g className="chart-folded-mountain-growth-arrow">
      <defs>
        {layout.peakItems.map((peak, index) => {
          const base = palette[index];
          const lit = mixHex(base, "#ffffff", isDark ? 0.14 : 0.18);
          const backDark = mixHex(base, colors.strong, isDark ? 0.54 : 0.42);
          const backMid = mixHex(base, colors.strong, isDark ? 0.38 : 0.28);
          const frontGradId = scopedId("mtn-front", [index, base, peak.peakY, isDark ? 1 : 0]);
          const backGradId = scopedId("mtn-back", [index, base, peak.peakY, isDark ? 1 : 0]);
          const creaseGradId = scopedId("mtn-crease", [index, peak.peakY]);
          const backClipId = scopedId("mtn-back-clip", [index, peak.cx, peak.peakY]);
          const creaseDepth = Math.min(54, Math.max(18, (layout.baselineY - peak.peakY) * 0.42));
          return (
            <React.Fragment key={`defs-${index}`}>
              <linearGradient
                id={frontGradId}
                x1="0"
                y1={peak.peakY}
                x2="0"
                y2={layout.baselineY}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={lit} />
                <stop offset="55%" stopColor={base} />
                <stop offset="100%" stopColor={mixHex(base, colors.strong, isDark ? 0.14 : 0.08)} />
              </linearGradient>
              <linearGradient
                id={backGradId}
                x1="0"
                y1={peak.peakY}
                x2="0"
                y2={layout.baselineY}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={backDark} />
                <stop offset="100%" stopColor={backMid} />
              </linearGradient>
              <linearGradient
                id={creaseGradId}
                x1="0"
                y1={peak.peakY}
                x2="0"
                y2={roundCoordinate(peak.peakY + creaseDepth)}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#000000" stopOpacity={0.34} />
                <stop offset="55%" stopColor="#000000" stopOpacity={0.12} />
                <stop offset="100%" stopColor="#000000" stopOpacity={0} />
              </linearGradient>
              <clipPath id={backClipId}>
                <path d={peak.backD} />
              </clipPath>
            </React.Fragment>
          );
        })}

        {layout.arrow ? (() => {
          const base = palette[layout.peakItems.length];
          const gradId = scopedId("mtn-arrow", [base, layout.arrow.tipY, isDark ? 1 : 0]);
          return (
            <linearGradient
              id={gradId}
              x1="0"
              y1={layout.arrow.tipY}
              x2="0"
              y2={layout.baselineY}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={mixHex(base, "#ffffff", isDark ? 0.16 : 0.2)} />
              <stop offset="65%" stopColor={base} />
              <stop offset="100%" stopColor={mixHex(base, colors.strong, isDark ? 0.2 : 0.12)} />
            </linearGradient>
          );
        })() : null}
      </defs>

      {/* Layer 1: Quiet horizontal value-scale gridlines and zero baseline */}
      <g className="mountain-grid">
        {layout.tickItems.map((tick, idx) => {
          const y = roundCoordinate(layout.baselineY - tick.position * MOUNTAIN.plotHeight);
          const isZero = tick.value === 0;
          return (
            <g key={`tick-${idx}`}>
              <line
                x1={layout.plotLeft}
                y1={y}
                x2={layout.plotRight}
                y2={y}
                stroke={isZero ? colors.line : colors.edge}
                strokeWidth={isZero ? LINE_WIDTHS.light : LINE_WIDTHS.hairline}
                strokeDasharray={isZero ? undefined : "3 4"}
              />
              <TextLines
                textLines={tick.block}
                x={roundCoordinate(layout.plotLeft - MOUNTAIN.axisLabelGap)}
                y={roundCoordinate(y - tick.block.height / 2)}
                anchor="end"
                textColor={colors.muted}
              />
            </g>
          );
        })}

        {/* Subtle dashed horizontal reference line at the supplied target datum */}
        {layout.arrow ? (
          <line
            x1={layout.plotLeft}
            y1={layout.arrow.tipY}
            x2={layout.arrow.tipX}
            y2={layout.arrow.tipY}
            stroke={mixHex(palette[layout.peakItems.length], colors.line, 0.45)}
            strokeWidth={LINE_WIDTHS.hairline}
            strokeDasharray="4 4"
          />
        ) : null}
      </g>

      {/* Layer 2: Optional soaring target growth arrow (paints behind the last peak's back descending face) */}
      {layout.arrow ? (() => {
        const base = palette[layout.peakItems.length];
        const gradId = scopedId("mtn-arrow", [base, layout.arrow.tipY, isDark ? 1 : 0]);
        return (
          <g className="mountain-target-arrow">
            <path d={layout.arrow.d} fill={`url(#${gradId})`} />
            <TextLines
              textLines={layout.arrow.labelBlock}
              x={layout.arrow.labelCenterX}
              y={layout.arrow.labelY}
              anchor="middle"
              textColor={accentShade(base, theme)}
            />
            <AmountLabel
              label={layout.arrow.valuePill}
              x={roundCoordinate(layout.arrow.labelCenterX - layout.arrow.valuePill.width / 2)}
              y={layout.arrow.pillY}
              color={base}
              variant="tint"
            />
          </g>
        );
      })() : null}

      {/* Layer 3: Accordion-folded mountain peaks painted RIGHT-to-LEFT so each back descending face
          cleanly overlaps the next peak's emerging front ascending face at every valley trough */}
      <g className="mountain-peaks">
        {[...layout.peakItems].reverse().map((peak) => {
          const base = palette[peak.index];
          const frontGradId = scopedId("mtn-front", [peak.index, base, peak.peakY, isDark ? 1 : 0]);
          const backGradId = scopedId("mtn-back", [peak.index, base, peak.peakY, isDark ? 1 : 0]);
          const creaseGradId = scopedId("mtn-crease", [peak.index, peak.peakY]);
          const backClipId = scopedId("mtn-back-clip", [peak.index, peak.cx, peak.peakY]);
          return (
            <g key={`peak-${peak.index}`} className="mountain-peak">
              <path d={peak.backD} fill={`url(#${backGradId})`} />
              {!isDark ? (
                <g clipPath={`url(#${backClipId})`}>
                  <path d={peak.backD} fill={`url(#${creaseGradId})`} />
                </g>
              ) : null}
              <path d={peak.frontD} fill={`url(#${frontGradId})`} />
            </g>
          );
        })}
      </g>

      {/* Layer 4: Peak icons, exact value pills, and baseline category labels */}
      <g className="mountain-annotations">
        {layout.peakItems.map((peak) => {
          const base = palette[peak.index];
          const iconInk = accentShade(base, theme);
          return (
            <g key={`ann-${peak.index}`}>
              <StableIcon
                icon={peak.bar.icon}
                x={roundCoordinate(peak.cx - MOUNTAIN.iconSize / 2)}
                y={peak.iconY}
                size={MOUNTAIN.iconSize}
                color={iconInk}
              />
              <AmountLabel
                label={peak.valuePill}
                x={roundCoordinate(peak.cx - peak.valuePill.width / 2)}
                y={peak.pillY}
                color={base}
                variant="tint"
              />
              <TextLines
                textLines={peak.labelBlock}
                x={peak.cx}
                y={peak.labelY}
                anchor="middle"
                textColor={colors.strong}
              />
            </g>
          );
        })}
      </g>

      {/* Layer 5: Optional upper-left insight note card */}
      {layout.notePlacement ? (() => {
        const card = layout.notePlacement;
        const accent = palette[0];
        const titleY = roundCoordinate(card.y + NOTE.padY);
        const ruleY = roundCoordinate(titleY + card.titleBlock.height + NOTE.titleGap);
        const descY = roundCoordinate(ruleY + NOTE.ruleHeight + NOTE.ruleGap);
        return (
          <g className="mountain-note">
            <Surface
              x={card.x}
              y={card.y}
              width={card.width}
              height={card.height}
              fill={colors.surface}
              border={colors.edge}
            />
            <TextLines
              textLines={card.titleBlock}
              x={roundCoordinate(card.x + NOTE.padX)}
              y={titleY}
              anchor="start"
              textColor={colors.strong}
            />
            <rect
              x={roundCoordinate(card.x + NOTE.padX)}
              y={ruleY}
              width={NOTE.ruleWidth}
              height={NOTE.ruleHeight}
              rx={1.5}
              fill={accent}
            />
            <TextLines
              textLines={card.descBlock}
              x={roundCoordinate(card.x + NOTE.padX)}
              y={descY}
              anchor="start"
              textColor={colors.body}
            />
          </g>
        );
      })() : null}
    </g>
  );
}
