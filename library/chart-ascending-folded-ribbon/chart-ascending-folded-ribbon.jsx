import React from "react";
import {
  englishLabels,
  Badge,
  LINE_WIDTHS,
  AmountLabel,
  Surface,
  TYPE_SCALE,
  TextLines,
  amountFormatter,
  badgeDimensions,
  evenCeil,
  measureLines,
  measureAmountLabel,
  mixHex,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  useTheme,
  wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Continuous folded-paper growth ribbon proportions.
const CHART = Object.freeze({
  ribbonWidth: 44,
  peakSpan: 158,
  maxPeakHeight: 210,
  crestGap: 10,
  pillGap: 6,
  labelGap: 14,
  noteGap: 14,
  topPad: 14,
  bottomPad: 10,
  sidePad: 14,
});

// Upper-left executive summary card.
const SUMMARY = Object.freeze({
  width: 278,
  padX: 16,
  padY: 13,
  titleGap: 5,
  radius: 10,
  clearanceY: 18,
});

function polyPath(points) {
  return `M${points.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}Z`;
}

export function layoutAscendingFoldedRibbon(parameters, measureText, options = {}, localize = englishLabels) {
  const { note, stages, prefix, suffix } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const count = stages.length;

  const labelStyle = { ...TYPE_SCALE.bodyStrong, size: 13, lineSpacing: 17 };
  const cardTitleStyle = { ...TYPE_SCALE.title, size: Math.min(14.5, typography.title.size), lineSpacing: Math.min(19, typography.title.lineSpacing) };
  const cardDescStyle = TYPE_SCALE.small;
  const badgeBox = badgeDimensions("sm").badgeSize;

  const maxValue = Math.max(...stages.map((s) => s.value));
  const formatValue = amountFormatter(stages.map((s) => s.value), { prefix: prefix ?? "", suffix: suffix ?? "" }, localize.language);

  // 1. Measure executive summary card, stage value pills, and baseline labels.
  const summaryTextW = SUMMARY.width - SUMMARY.padX * 2;
  const summaryTitle = wrapLines(note.title, { style: cardTitleStyle, maxWidth: summaryTextW, measureText });
  const summaryDesc = wrapLines(note.description, { style: cardDescStyle, maxWidth: summaryTextW, measureText });
  const summaryHeight = evenCeil(SUMMARY.padY * 2 + summaryTitle.height + SUMMARY.titleGap + summaryDesc.height);

  const stagePills = stages.map(stage => measureAmountLabel(formatValue(stage.value), measureText));
  const pitch = evenCeil(Math.max(
    CHART.peakSpan - CHART.ribbonWidth + geom.spacing * 4,
    ...stagePills.map(pill => pill.width + 10),
    ...stages.map(stage => wordFitWidth(stage.label, labelStyle, { maxWidth: 0, wordCap: Infinity, measureText }) + 10),
  ));
  const maxLabelW = pitch - 10;
  const measuredStages = stages.map((stage, index) => {
    const pill = stagePills[index];
    const labelBlock = wrapLines(stage.label, { style: labelStyle, maxWidth: maxLabelW, measureText });
    const peakHeight = roundCoordinate(CHART.maxPeakHeight * (stage.value / maxValue));
    const crestChromeH = CHART.crestGap + badgeBox + CHART.pillGap + pill.height;
    return { index, stage, pill, labelBlock, peakHeight, crestChromeH };
  });

  const startX = CHART.sidePad;
  const W = CHART.ribbonWidth;
  const span = pitch + W;
  const endX = roundCoordinate(startX + (count - 1) * pitch + span);
  const width = evenCeil(endX + CHART.sidePad + 14);
  const maxCrestReach = Math.max(...measuredStages.map(stage => stage.peakHeight + stage.crestChromeH));

  // Check highest crest under the summary card's horizontal footprint [startX, startX + SUMMARY.width].
  const summaryRight = startX + SUMMARY.width;
  let underSummaryReach = 0;
  for (const s of measuredStages) {
    const pCenterX = startX + s.index * pitch + span / 2;
    const pHalfW = Math.max(s.pill.width, badgeBox) / 2;
    if (pCenterX - pHalfW < summaryRight + 10) {
      underSummaryReach = Math.max(underSummaryReach, s.peakHeight + s.crestChromeH);
    }
  }
  const neededAboveBase = Math.max(maxCrestReach, underSummaryReach + SUMMARY.clearanceY + summaryHeight);
  const baseY = evenCeil(CHART.topPad + neededAboveBase);

  const maxLabelH = Math.max(...measuredStages.map((s) => s.labelBlock.height));
  const labelTop = evenCeil(baseY + CHART.labelGap);
  const footerNote = measureLines([localize("Peak height proportional to value")], { style: TYPE_SCALE.small, measureText });
  const footerTop = evenCeil(labelTop + maxLabelH + CHART.noteGap);
  const height = evenCeil(footerTop + footerNote.height + CHART.bottomPad);

  // 4. Build exact folded-paper peak geometry (back-falling leg, clipped apex shadow, front-rising leg).
  const peaks = measuredStages.map((s) => {
    const x0 = roundCoordinate(startX + s.index * pitch);
    const xEnd = roundCoordinate(x0 + span);
    const topL = roundCoordinate(x0 + (span - W) / 2);
    const topR = roundCoordinate(topL + W);
    const topCenterX = roundCoordinate((topL + topR) / 2);
    const peakY = roundCoordinate(baseY - s.peakHeight);

    const frontPts = [
      [x0, baseY],
      [roundCoordinate(x0 + W), baseY],
      [topR, peakY],
      [topL, peakY],
    ];
    const backPts = [
      [topL, peakY],
      [topR, peakY],
      [xEnd, baseY],
      [roundCoordinate(xEnd - W), baseY],
    ];

    // Cast shadow thrown by the front-rising leg's right edge onto the receding back-falling leg.
    const shadowShift = 11;
    const shadowPts = [
      [topR, peakY],
      [roundCoordinate(topR + shadowShift), peakY],
      [roundCoordinate(x0 + W + shadowShift), baseY],
      [roundCoordinate(x0 + W), baseY],
    ];

    const badgeY = roundCoordinate(peakY - CHART.crestGap - badgeBox);
    const pillY = roundCoordinate(badgeY - CHART.pillGap - s.pill.height);

    return {
      ...s,
      x0,
      xEnd,
      topL,
      topR,
      topCenterX,
      peakY,
      frontD: polyPath(frontPts),
      backD: polyPath(backPts),
      shadowD: polyPath(shadowPts),
      badgeX: roundCoordinate(topCenterX - badgeBox / 2),
      badgeY,
      pillX: roundCoordinate(topCenterX - s.pill.width / 2),
      pillY,
    };
  });

  const summaryY = roundCoordinate(CHART.topPad);

  return {
    width,
    height,
    startX,
    endX,
    baseY,
    labelTop,
    badgeBox,
    peaks,
    summary: {
      x: startX,
      y: summaryY,
      width: SUMMARY.width,
      height: summaryHeight,
      title: summaryTitle,
      desc: summaryDesc,
    },
    footerNote,
    footerTop,
  };
}

export function AscendingFoldedRibbonBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const stageColors = seriesColors(layout.peaks.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });
  const reversePeaks = [...layout.peaks].reverse();

  return (
    <g className="chart-ascending-folded-ribbon">
      <defs>
        {layout.peaks.map((p) => {
          const color = stageColors[p.index];
          const frontId = scopedId("afr-fr", [p.index, color, p.peakY, layout.baseY, isDark ? 1 : 0]);
          const backId = scopedId("afr-bk", [p.index, color, p.peakY, layout.baseY, isDark ? 1 : 0]);
          const clipId = scopedId("afr-cl", [p.index, p.x0, p.peakY]);
          const fTop = mixHex(color, "#ffffff", isDark ? 0.1 : 0.16);
          const fBot = mixHex(color, colors.strong, isDark ? 0.18 : 0.1);
          const bTop = mixHex(color, colors.strong, isDark ? 0.56 : 0.44);
          const bBot = mixHex(color, colors.strong, isDark ? 0.38 : 0.28);
          return (
            <React.Fragment key={`defs-${p.index}`}>
              <linearGradient
                id={frontId}
                x1="0"
                y1={p.peakY}
                x2="0"
                y2={layout.baseY}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={fTop} />
                <stop offset="100%" stopColor={fBot} />
              </linearGradient>
              <linearGradient
                id={backId}
                x1="0"
                y1={p.peakY}
                x2="0"
                y2={layout.baseY}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={bTop} />
                <stop offset="100%" stopColor={bBot} />
              </linearGradient>
              <clipPath id={clipId}>
                <path d={p.backD} />
              </clipPath>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Subtle baseline datum rule */}
      <line
        x1={layout.startX}
        y1={roundCoordinate(layout.baseY + 0.5)}
        x2={roundCoordinate(layout.endX + 14)}
        y2={roundCoordinate(layout.baseY + 0.5)}
        stroke={colors.edge}
        strokeWidth={LINE_WIDTHS.hairline}
      />

      {reversePeaks.map((p) => {
        const color = stageColors[p.index];
        const frontId = scopedId("afr-fr", [p.index, color, p.peakY, layout.baseY, isDark ? 1 : 0]);
        const backId = scopedId("afr-bk", [p.index, color, p.peakY, layout.baseY, isDark ? 1 : 0]);
        const clipId = scopedId("afr-cl", [p.index, p.x0, p.peakY]);
        const hiStroke = mixHex(color, "#ffffff", 0.5);

        return (
          <g key={`peak-${p.index}`} className="folded-ribbon-peak">
            <path d={p.backD} fill={`url(#${backId})`} />
            <path d={p.shadowD} fill={colors.strong} fillOpacity={isDark ? 0.34 : 0.2} clipPath={`url(#${clipId})`} />
            <path d={p.frontD} fill={`url(#${frontId})`} />
            {/* Specular top flat crease highlight */}
            <line
              x1={p.topL}
              y1={roundCoordinate(p.peakY + 0.5)}
              x2={p.topR}
              y2={roundCoordinate(p.peakY + 0.5)}
              stroke={hiStroke}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeOpacity={0.6}
            />
          </g>
        );
      })}

      {/* Layer 3: Crest icon badges, value pills, and baseline milestone labels */}
      {layout.peaks.map((p) => {
        const color = stageColors[p.index];
        return (
          <g key={`meta-${p.index}`} className="folded-peak-meta">
            <Badge icon={p.stage.icon} x={p.badgeX} y={p.badgeY} size="sm" color={color} variant="tint" shell={false} />
            <AmountLabel label={p.pill} x={p.pillX} y={p.pillY} color={color} variant="tint" />
            <TextLines
              textLines={p.labelBlock}
              x={p.topCenterX}
              y={layout.labelTop}
              anchor="middle"
              textColor={colors.strong}
            />
          </g>
        );
      })}

      {/* Layer 4: Upper-left executive summary card */}
      <g className="folded-summary-card">
        <Surface
          x={layout.summary.x}
          y={layout.summary.y}
          width={layout.summary.width}
          height={layout.summary.height}
          fill={colors.surface}
          border={colors.edge}
          borderWidth={LINE_WIDTHS.hairline}
          radius={SUMMARY.radius}
          lift={false}
          finish="flat"
        />
        <TextLines
          textLines={layout.summary.title}
          x={roundCoordinate(layout.summary.x + SUMMARY.padX)}
          y={roundCoordinate(layout.summary.y + SUMMARY.padY)}
          textColor={colors.strong}
        />
        <TextLines
          textLines={layout.summary.desc}
          x={roundCoordinate(layout.summary.x + SUMMARY.padX)}
          y={roundCoordinate(layout.summary.y + SUMMARY.padY + layout.summary.title.height + SUMMARY.titleGap)}
          textColor={colors.body}
        />
      </g>

      {/* Proportional height encoding note */}
      <TextLines
        textLines={layout.footerNote}
        x={roundCoordinate(layout.width / 2)}
        y={layout.footerTop}
        anchor="middle"
        textColor={colors.muted}
      />
    </g>
  );
}
