import React from "react";
import {
  Connector,
  FONT_WEIGHTS,
  StableIcon,
  LINE_WIDTHS,
  Marker,
  Surface,
  TYPE_SCALE,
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
  wrapLines,
} from "svgdiagram-ai/kit";

// Continuous vertical accordion-folded origami ribbon proportions.
const RIBBON = Object.freeze({
  minBarWidth: 332,
  maxBarWidth: 392,
  barPadX: 18,
  barPadY: 8,
  titleGap: 2,
  iconSize: 22,
  sideSlotW: 40,
  foldGap: 11,
  tailExtend: 56,
  tailNotchDepth: 22,
  arrowExtend: 58,
  arrowTipLength: 24,
  topPad: 10,
  bottomPad: 14,
});

// Top-left entry card (subject) and bottom-right exit card (outcome).
const CARD = Object.freeze({
  width: 212,
  padX: 14,
  padY: 11,
  titleGap: 4,
  radius: 10,
  leaderGap: 24,
  markerGap: 6,
});

function polyPath(points) {
  return `M${points.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}Z`;
}

// Top ribbon bar with swallowtail notched tail extending leftward.
function topTailBarPath(xLeft, xRight, yTop, yBot, notchDepth) {
  const yMid = roundCoordinate((yTop + yBot) / 2);
  const notchX = roundCoordinate(xLeft + notchDepth);
  return [
    `M${roundCoordinate(xLeft)} ${roundCoordinate(yTop)}`,
    `L${roundCoordinate(xRight)} ${roundCoordinate(yTop)}`,
    `L${roundCoordinate(xRight)} ${roundCoordinate(yBot)}`,
    `L${roundCoordinate(xLeft)} ${roundCoordinate(yBot)}`,
    `L${notchX} ${yMid}`,
    "Z",
  ].join("");
}

// Bottom ribbon bar with pointed arrowhead extending rightward.
function bottomArrowBarPath(xLeft, xShoulder, xTip, yTop, yBot) {
  const yMid = roundCoordinate((yTop + yBot) / 2);
  return [
    `M${roundCoordinate(xLeft)} ${roundCoordinate(yTop)}`,
    `L${roundCoordinate(xShoulder)} ${roundCoordinate(yTop)}`,
    `L${roundCoordinate(xTip)} ${yMid}`,
    `L${roundCoordinate(xShoulder)} ${roundCoordinate(yBot)}`,
    `L${roundCoordinate(xLeft)} ${roundCoordinate(yBot)}`,
    "Z",
  ].join("");
}

export function layoutVerticalOrigamiRibbon(parameters, measureText, options = {}) {
  const { subject, outcome, steps } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const count = steps.length;

  const barTitleStyle = { ...TYPE_SCALE.title, size: Math.min(13.5, typography.title.size), lineSpacing: Math.min(18, typography.title.lineSpacing) };
  const barDescStyle = TYPE_SCALE.small;
  const cardTitleStyle = { ...TYPE_SCALE.title, size: Math.min(14, typography.title.size), lineSpacing: Math.min(19, typography.title.lineSpacing) };
  const cardDescStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  // 1. Measure ribbon bar content at a shared uniform width and height.
  const barChrome = (RIBBON.barPadX + RIBBON.sideSlotW) * 2;
  const naturalBarW = Math.max(
    RIBBON.minBarWidth,
    ...steps.map((step) => {
      const titleW = measureText(step.title, barTitleStyle);
      const descW = measureText(step.description, barDescStyle);
      return Math.ceil(barChrome + Math.max(titleW, descW) + 12);
    }),
  );
  const barWidth = evenCeil(Math.min(RIBBON.maxBarWidth, naturalBarW));
  const barTextW = barWidth - barChrome;

  const measuredSteps = steps.map((step, index) => {
    const titleBlock = wrapLines(step.title, { style: barTitleStyle, maxWidth: barTextW, measureText });
    const descBlock = wrapLines(step.description, { style: barDescStyle, maxWidth: barTextW, measureText });
    const contentH = titleBlock.height + RIBBON.titleGap + descBlock.height;
    const height = evenCeil(Math.max(RIBBON.iconSize + RIBBON.barPadY * 2, contentH + RIBBON.barPadY * 2));
    return { index, code: String(index + 1).padStart(2, "0"), step, titleBlock, descBlock, contentH, height };
  });

  const barHeight = Math.max(...measuredSteps.map((m) => m.height));
  const foldGap = RIBBON.foldGap + geom.spacing;

  // 2. Measure top-left subject card and bottom-right outcome card.
  const cardTextW = CARD.width - CARD.padX * 2;
  const measureAnchor = (anchor) => {
    const titleBlock = wrapLines(anchor.title, { style: cardTitleStyle, maxWidth: cardTextW, measureText });
    const descBlock = wrapLines(anchor.description, { style: cardDescStyle, maxWidth: cardTextW, measureText });
    const height = evenCeil(CARD.padY * 2 + titleBlock.height + CARD.titleGap + descBlock.height);
    return { anchor, titleBlock, descBlock, width: CARD.width, height };
  };
  const subjectCard = measureAnchor(subject);
  const outcomeCard = measureAnchor(outcome);

  // 3. Horizontal layout: left card -> swallowtail tail -> central accordion stack -> exit arrow -> right card.
  const leftCardX = 2;
  const leaderSpan = CARD.leaderGap + geom.spacing * 4;
  const tailLeftX = evenCeil(leftCardX + CARD.width + leaderSpan);
  const barX = tailLeftX + RIBBON.tailExtend;
  const barRightX = barX + barWidth;
  const arrowShoulderX = barRightX + RIBBON.arrowExtend - RIBBON.arrowTipLength;
  const arrowTipX = barRightX + RIBBON.arrowExtend;
  const rightCardX = evenCeil(arrowTipX + leaderSpan);
  const width = evenCeil(rightCardX + CARD.width + 2);

  // 4. Vertical layout: stack the N accordion bars cleanly from top to bottom.
  const stackTop = RIBBON.topPad;
  const bars = measuredSteps.map((m, index) => {
    const yTop = roundCoordinate(stackTop + index * (barHeight + foldGap));
    const yBot = roundCoordinate(yTop + barHeight);
    const yMid = roundCoordinate((yTop + yBot) / 2);
    const isFirst = index === 0;
    const isLast = index === count - 1;
    // Icon alternates right (even) / left (odd), matching the accordion's zigzag fold turns.
    const iconOnRight = index % 2 === 0;

    let d;
    if (isFirst) {
      d = topTailBarPath(tailLeftX, barRightX, yTop, yBot, RIBBON.tailNotchDepth);
    } else if (isLast) {
      d = bottomArrowBarPath(barX, arrowShoulderX, arrowTipX, yTop, yBot);
    } else {
      d = polyPath([
        [barX, yTop],
        [barRightX, yTop],
        [barRightX, yBot],
        [barX, yBot],
      ]);
    }

    return {
      ...m,
      yTop,
      yBot,
      yMid,
      isFirst,
      isLast,
      iconOnRight,
      d,
    };
  });

  // 5. Build alternating diagonal accordion back-fold strips connecting bar[i] behind to bar[i+1].
  const backFolds = [];
  for (let i = 0; i < count - 1; i += 1) {
    const upper = bars[i];
    const lower = bars[i + 1];
    // Even index folds down-left from right edge; odd index folds down-right from left edge.
    const foldRightToLeft = i % 2 === 0;
    const inset = 22;
    const pts = foldRightToLeft
      ? [
          [barX + inset, upper.yBot],
          [barRightX, upper.yBot],
          [barRightX - inset, lower.yTop],
          [barX, lower.yTop],
        ]
      : [
          [barX, upper.yBot],
          [barRightX - inset, upper.yBot],
          [barRightX, lower.yTop],
          [barX + inset, lower.yTop],
        ];
    backFolds.push({
      index: i,
      foldRightToLeft,
      d: polyPath(pts),
      yTop: upper.yBot,
      yBot: lower.yTop,
    });
  }

  const stackBottom = bars.at(-1).yBot;

  // 6. Position top-left subject card aligned with Step 1 and bottom-right outcome card aligned with Step N.
  const subjectY = roundCoordinate(Math.max(RIBBON.topPad, bars[0].yTop));
  const subjectAnchorY = bars[0].yMid;
  const subjectMarkerX = roundCoordinate(leftCardX + CARD.width + 2 + CARD.markerGap + markerR);
  const subjectLayout = {
    ...subjectCard,
    x: leftCardX,
    y: subjectY,
    anchorY: subjectAnchorY,
    markerX: subjectMarkerX,
    leaderX1: roundCoordinate(subjectMarkerX + markerR),
    leaderX2: roundCoordinate(tailLeftX + RIBBON.tailNotchDepth - 8),
  };

  const outcomeY = roundCoordinate(Math.max(RIBBON.topPad, stackBottom - outcomeCard.height));
  const outcomeAnchorY = bars.at(-1).yMid;
  const outcomeMarkerX = roundCoordinate(rightCardX - 2 - CARD.markerGap - markerR);
  const outcomeLayout = {
    ...outcomeCard,
    x: rightCardX,
    y: outcomeY,
    anchorY: outcomeAnchorY,
    markerX: outcomeMarkerX,
    leaderX1: roundCoordinate(arrowTipX + 6),
    leaderX2: roundCoordinate(outcomeMarkerX - markerR),
  };

  const maxBottom = Math.max(stackBottom + 10, subjectY + subjectCard.height, outcomeY + outcomeCard.height);
  const height = evenCeil(maxBottom + RIBBON.bottomPad);

  return {
    width,
    height,
    barX,
    barRightX,
    barWidth,
    barHeight,
    barCenterX: roundCoordinate(barX + barWidth / 2),
    stackBottom,
    bars,
    backFolds,
    subject: subjectLayout,
    outcome: outcomeLayout,
  };
}

export function VerticalOrigamiRibbonBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const stepColors = seriesColors(layout.bars.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const firstColor = stepColors[0];
  const lastColor = stepColors.at(-1);

  return (
    <g className="steps-vertical-origami-ribbon">
      <defs>
        {layout.bars.map((bar) => {
          const color = stepColors[bar.index];
          const gradId = scopedId("vor-bar", [bar.index, color, layout.barX, layout.barRightX, isDark ? 1 : 0]);
          const lit = mixHex(color, "#ffffff", isDark ? 0.08 : 0.14);
          const deep = mixHex(color, colors.strong, isDark ? 0.16 : 0.08);
          return (
            <linearGradient
              key={`bg-${bar.index}`}
              id={gradId}
              x1={bar.iconOnRight ? layout.barX : layout.barRightX}
              y1="0"
              x2={bar.iconOnRight ? layout.barRightX : layout.barX}
              y2="0"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={lit} />
              <stop offset="55%" stopColor={color} />
              <stop offset="100%" stopColor={deep} />
            </linearGradient>
          );
        })}

        {layout.backFolds.map((fold) => {
          const upperColor = stepColors[fold.index];
          const gradId = scopedId("vor-fld", [fold.index, upperColor, fold.yTop, fold.yBot, isDark ? 1 : 0]);
          const topDark = mixHex(upperColor, colors.strong, isDark ? 0.72 : 0.62);
          const botDark = mixHex(upperColor, colors.strong, isDark ? 0.56 : 0.45);
          return (
            <linearGradient
              key={`fg-${fold.index}`}
              id={gradId}
              x1="0"
              y1={fold.yTop}
              x2="0"
              y2={fold.yBot}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={topDark} />
              <stop offset="100%" stopColor={botDark} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Subtle grounded shadow beneath the bottom accordion fold (light mode only) */}
      {!isDark ? (
        <ellipse
          cx={roundCoordinate(layout.barCenterX + 16)}
          cy={roundCoordinate(layout.stackBottom + 7)}
          rx={roundCoordinate(layout.barWidth * 0.52)}
          ry={5}
          fill={colors.strong}
          fillOpacity={0.07}
        />
      ) : null}

      {/* Layer 1: Darkened diagonal accordion back-fold strips connecting consecutive bars */}
      {layout.backFolds.map((fold) => {
        const upperColor = stepColors[fold.index];
        const gradId = scopedId("vor-fld", [fold.index, upperColor, fold.yTop, fold.yBot, isDark ? 1 : 0]);
        return <path key={`fold-${fold.index}`} d={fold.d} fill={`url(#${gradId})`} className="origami-back-fold" />;
      })}

      {/* Layer 2: Horizontal folded front ribbon bars with alternating icons, step codes, and centered copy */}
      {layout.bars.map((bar) => {
        const color = stepColors[bar.index];
        const gradId = scopedId("vor-bar", [bar.index, color, layout.barX, layout.barRightX, isDark ? 1 : 0]);
        const ink = textOn(color);
        const hiStroke = mixHex(color, "#ffffff", 0.45);

        const titleY = roundCoordinate(bar.yTop + (layout.barHeight - bar.contentH) / 2);
        const descY = roundCoordinate(titleY + bar.titleBlock.height + RIBBON.titleGap);
        const iconX = bar.iconOnRight
          ? roundCoordinate(layout.barRightX - RIBBON.barPadX - RIBBON.iconSize)
          : roundCoordinate(layout.barX + RIBBON.barPadX);
        const iconY = roundCoordinate(bar.yMid - RIBBON.iconSize / 2);
        const codeX = bar.iconOnRight
          ? roundCoordinate(layout.barX + RIBBON.barPadX + 12)
          : roundCoordinate(layout.barRightX - RIBBON.barPadX - 12);

        return (
          <g key={`bar-${bar.index}`} className="origami-front-bar">
            <path d={bar.d} fill={`url(#${gradId})`} />
            {/* Crisp specular top-crease highlight across the front ribbon bar */}
            <line
              x1={bar.isFirst ? roundCoordinate(layout.barX - RIBBON.tailExtend + 1) : layout.barX}
              y1={roundCoordinate(bar.yTop + 0.5)}
              x2={bar.isLast ? roundCoordinate(layout.barRightX + RIBBON.arrowExtend - RIBBON.arrowTipLength) : layout.barRightX}
              y2={roundCoordinate(bar.yTop + 0.5)}
              stroke={hiStroke}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeOpacity={0.5}
            />
            <text
              x={codeX}
              y={centeredBaseline(bar.yMid - 7, { size: 11.5, lineSpacing: 14 })}
              textAnchor="middle"
              fontSize={11.5}
              fontWeight={FONT_WEIGHTS.bold}
              fill={ink}
              fillOpacity={0.8}
            >
              {bar.code}
            </text>
            <TextLines textLines={bar.titleBlock} x={layout.barCenterX} y={titleY} anchor="middle" textColor={ink} />
            <TextLines textLines={bar.descBlock} x={layout.barCenterX} y={descY} anchor="middle" textColor={ink} opacity={0.88} />
            <StableIcon icon={bar.step.icon} x={iconX} y={iconY} size={RIBBON.iconSize} color={ink} />
          </g>
        );
      })}

      {/* Layer 3: Top-left entry trigger card (subject) */}
      <g className="origami-entry-card">
        <Connector
          x1={layout.subject.leaderX1}
          y1={layout.subject.anchorY}
          x2={layout.subject.leaderX2}
          y2={layout.subject.anchorY}
          color={mixHex(firstColor, colors.line, 0.45)}
          lineWidth={LINE_WIDTHS.hairline}
          dash="dotted"
        />
        <Marker x={layout.subject.markerX} y={layout.subject.anchorY} size="sm" kind="ring" color={firstColor} backdrop={colors.surface} />
        <Surface
          x={layout.subject.x}
          y={layout.subject.y}
          width={layout.subject.width}
          height={layout.subject.height}
          fill={colors.surface}
          border={colors.edge}
          borderWidth={LINE_WIDTHS.hairline}
          radius={CARD.radius}
          lift={false}
          finish="flat"
        />
        <TextLines
          textLines={layout.subject.titleBlock}
          x={roundCoordinate(layout.subject.x + layout.subject.width - CARD.padX)}
          y={roundCoordinate(layout.subject.y + CARD.padY)}
          anchor="end"
          textColor={accentShade(firstColor, theme)}
        />
        <TextLines
          textLines={layout.subject.descBlock}
          x={roundCoordinate(layout.subject.x + layout.subject.width - CARD.padX)}
          y={roundCoordinate(layout.subject.y + CARD.padY + layout.subject.titleBlock.height + CARD.titleGap)}
          anchor="end"
          textColor={colors.body}
        />
      </g>

      {/* Layer 4: Bottom-right final outcome card (outcome) */}
      <g className="origami-outcome-card">
        <Connector
          x1={layout.outcome.leaderX1}
          y1={layout.outcome.anchorY}
          x2={layout.outcome.leaderX2}
          y2={layout.outcome.anchorY}
          color={mixHex(lastColor, colors.line, 0.45)}
          lineWidth={LINE_WIDTHS.hairline}
          dash="dotted"
        />
        <Marker x={layout.outcome.markerX} y={layout.outcome.anchorY} size="sm" kind="ring" color={lastColor} backdrop={colors.surface} />
        <Surface
          x={layout.outcome.x}
          y={layout.outcome.y}
          width={layout.outcome.width}
          height={layout.outcome.height}
          fill={colors.surface}
          border={colors.edge}
          borderWidth={LINE_WIDTHS.hairline}
          radius={CARD.radius}
          lift={false}
          finish="flat"
        />
        <TextLines
          textLines={layout.outcome.titleBlock}
          x={roundCoordinate(layout.outcome.x + CARD.padX)}
          y={roundCoordinate(layout.outcome.y + CARD.padY)}
          textColor={accentShade(lastColor, theme)}
        />
        <TextLines
          textLines={layout.outcome.descBlock}
          x={roundCoordinate(layout.outcome.x + CARD.padX)}
          y={roundCoordinate(layout.outcome.y + CARD.padY + layout.outcome.titleBlock.height + CARD.titleGap)}
          textColor={colors.body}
        />
      </g>
    </g>
  );
}
