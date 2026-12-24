import React from "react";
import {
  englishLabels,
  AmountLabel,
  Connector,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Marker,
  Pill,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  amountFormatter,
  centeredBaseline,
  evenCeil,
  markerExtent,
  measureLines,
  measurePill,
  measureAmountLabel,
  mixHex,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// 3D nested chevron-arch shell projection vectors and dimensions.
const SHELL = Object.freeze({
  uL: Object.freeze([-0.6, 0.8]),
  uR: Object.freeze([0.78, 0.62]),
  roofScale: 0.68,
  wallThickPeak: Object.freeze([12, 30]),
  wallThickFoot: Object.freeze([28, 10]),
  wallThickRoof: Object.freeze([-4, 24]),
  badgeRadius: 11,
  padY: 16,
  noteGap: 14,
});

// Flanking Surface detail cards and horizontal leaders.
const CARD = Object.freeze({
  minWidth: 214,
  maxWidth: 242,
  padX: 14,
  padY: 11,
  pillGap: 8,
  titleGap: 6,
  radius: 10,
  rowGap: 18,
  sideGap: 32,
  markerGap: 8,
  padXOuter: 8,
});

const SCHEMATIC_NOTE = "Schematic shape";
const SLOPE_ANGLE_DEG = roundCoordinate((Math.atan2(-SHELL.uL[1], -SHELL.uL[0]) * 180) / Math.PI);

function add(a, b) {
  return [a[0] + b[0], a[1] + b[1]];
}

function scale(v, s) {
  return [v[0] * s, v[1] * s];
}

function polyPath(points, ox, oy) {
  return `M${points.map(([x, y]) => `${roundCoordinate(ox + x)} ${roundCoordinate(oy + y)}`).join("L")}Z`;
}

export function layoutNested3DShells(parameters, measureText, options = {}, localize = englishLabels) {
  const { levels, unit } = parameters;
  const count = levels.length;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14.5, typography.title.size),
    lineSpacing: Math.min(19, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  const hasValues = levels[0].value !== undefined;
  const fmt = hasValues ? amountFormatter(levels.map((lvl) => lvl.value), undefined, localize.language) : null;

  // 1. Measure flanking Surface cards uniformly.
  const pills = levels.map((_, index) => measurePill(String(index + 1).padStart(2, "0"), { measureText, size: "sm" }));
  const amountLabels = levels.map(level => {
    if (!hasValues) return null;
    return measureAmountLabel(unit ? `${fmt(level.value)} ${unit}` : fmt(level.value), measureText);
  });
  const maxPillW = Math.max(...pills.map((p) => p.width));

  const naturalCardW = Math.max(
    CARD.minWidth,
    ...levels.map((lvl) =>
      Math.ceil(Math.min(CARD.maxWidth, CARD.padX * 2 + maxPillW + CARD.pillGap + measureText(lvl.title, titleStyle))),
    ),
  );
  const requiredTextWidth = Math.max(...levels.map((level, index) => Math.max(
    wordFitWidth(level.title, titleStyle, { maxWidth: 0, wordCap: Infinity, measureText }) + maxPillW + CARD.pillGap,
    wordFitWidth(level.description, descStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
    amountLabels[index]?.width ?? 0,
  )));
  const cardWidth = evenCeil(Math.max(Math.min(CARD.maxWidth, Math.max(CARD.minWidth, naturalCardW)), requiredTextWidth + CARD.padX * 2));
  const titleMaxW = cardWidth - CARD.padX * 2 - maxPillW - CARD.pillGap;
  const descMaxW = cardWidth - CARD.padX * 2;

  const measured = levels.map((lvl, index) => {
    const pill = pills[index];
    const valuePill = amountLabels[index];
    const titleBlock = wrapLines(lvl.title, { style: titleStyle, maxWidth: titleMaxW, measureText });
    const descBlock = wrapLines(lvl.description, { style: descStyle, maxWidth: descMaxW, measureText });
    const headerH = Math.max(pill.height, titleBlock.height);
    const cardHeight = evenCeil(
      CARD.padY * 2 +
        headerH +
        CARD.titleGap +
        descBlock.height +
        (valuePill ? CARD.titleGap + valuePill.height : 0),
    );
    return { index, number: String(index + 1), level: lvl, pill, valuePill, titleBlock, descBlock, headerH, cardHeight };
  });

  const uniformCardH = Math.max(...measured.map((m) => m.cardHeight));
  const rowGap = CARD.rowGap + geom.spacing * 2;

  // 2. Build local 3D shell geometry (peak 0 at [0, 0]) for N = 3..5 shells.
  const maxArm = count === 5 ? 230 : count === 3 ? 204 : 216;
  const minArm = 82;
  const nominalArm = index => maxArm - (index / (count - 1)) * (maxArm - minArm);
  const localScale = Math.max(1, ...measured.map(({ level, index }) => {
    const isApex = index === count - 1;
    const labelWidth = measureText(level.label, { size: isApex ? 11 : 12, weight: FONT_WEIGHTS.bold });
    return isApex
      ? Math.max(1.25, (labelWidth + 32) / nominalArm(index))
      : (labelWidth / 2 + SHELL.badgeRadius + 10) / (nominalArm(index) * 0.4);
  }));
  const stepX = (count === 5 ? 18 : count === 3 ? 28 : 22) * localScale;
  const stepY = (count === 5 ? 44 : count === 3 ? 62 : 52) * localScale;

  const rawShells = measured.map((item, index) => {
    const isApex = index === count - 1;
    const arm = nominalArm(index) * localScale;
    const roofArm = arm * SHELL.roofScale;

    const P = [index * stepX, index * stepY];
    const FL = add(P, scale(SHELL.uL, arm));
    const BR = add(P, scale(SHELL.uR, roofArm));

    if (isApex) {
      const Bot = [P[0] + 18 * localScale, FL[1] + 22 * localScale];
      const badgeCenter = [
        roundCoordinate((P[0] + FL[0] + Bot[0]) / 3 + 4 * localScale),
        roundCoordinate((P[1] + FL[1] + Bot[1]) / 3 + 6 * localScale),
      ];
      const labelCenter = [
        roundCoordinate((P[0] + FL[0]) / 2 + 10 * localScale),
        roundCoordinate((P[1] + FL[1]) / 2 + 5 * localScale),
      ];
      return {
        ...item,
        isApex: true,
        P,
        FL,
        BR,
        Bot,
        leftFacePts: [P, FL, Bot],
        roofFacePts: [P, BR, Bot],
        cavityPts: null,
        badgeCenter,
        labelCenter,
        allPts: [P, FL, BR, Bot],
      };
    }

    const PI = add(P, scale(SHELL.wallThickPeak, localScale));
    const FLI = add(FL, scale(SHELL.wallThickFoot, localScale));
    const BRI = add(BR, scale(SHELL.wallThickRoof, localScale));

    // Badge sits cleanly near the bottom-left foot of the front-left flank.
    const badgeFrac = 0.82;
    const badgeOuter = add(P, scale(SHELL.uL, arm * badgeFrac));
    const badgeInner = add(PI, scale([FLI[0] - PI[0], FLI[1] - PI[1]], badgeFrac));
    const badgeCenter = [
      roundCoordinate((badgeOuter[0] + badgeInner[0]) / 2),
      roundCoordinate((badgeOuter[1] + badgeInner[1]) / 2),
    ];

    // Slope-aligned label sits in the upper-middle of the front-left flank.
    const labelFrac = 0.42;
    const labelOuter = add(P, scale(SHELL.uL, arm * labelFrac));
    const labelInner = add(PI, scale([FLI[0] - PI[0], FLI[1] - PI[1]], labelFrac));
    const labelCenter = [
      roundCoordinate((labelOuter[0] + labelInner[0]) / 2),
      roundCoordinate((labelOuter[1] + labelInner[1]) / 2),
    ];

    return {
      ...item,
      isApex: false,
      P,
      PI,
      FL,
      FLI,
      BR,
      BRI,
      leftFacePts: [P, FL, FLI, PI],
      roofFacePts: [P, BR, BRI, PI],
      cavityPts: [PI, FLI, BRI],
      badgeCenter,
      labelCenter,
      allPts: [P, FL, FLI, PI, BR, BRI],
    };
  });

  // Compute tight bounding box of the local 3D shell assembly.
  const allX = rawShells.flatMap((s) => s.allPts.map((p) => p[0]));
  const allY = rawShells.flatMap((s) => s.allPts.map((p) => p[1]));
  const minLocalX = Math.min(...allX);
  const maxLocalX = Math.max(...allX);
  const minLocalY = Math.min(...allY);
  const maxLocalY = Math.max(...allY);
  const assemblyW = maxLocalX - minLocalX;
  const assemblyH = maxLocalY - minLocalY;

  // 3. Partition cards into left column (even indices 0, 2, 4) and right column (odd indices 1, 3).
  const leftItems = rawShells.filter((_, i) => i % 2 === 0);
  const rightItems = rawShells.filter((_, i) => i % 2 === 1);
  const leftColH = leftItems.length * uniformCardH + (leftItems.length - 1) * rowGap;
  const rightColH = rightItems.length * uniformCardH + (rightItems.length - 1) * rowGap;

  const noteBlock = measureLines([localize(SCHEMATIC_NOTE)], { style: TYPE_SCALE.small, measureText });
  const contentH = Math.max(assemblyH, leftColH, rightColH);

  const sideGap = CARD.sideGap + geom.spacing * 4;
  const leftCardX = CARD.padXOuter;
  const assemblyLeft = evenCeil(leftCardX + cardWidth + sideGap);
  const originX = roundCoordinate(assemblyLeft - minLocalX);
  const rightCardX = evenCeil(assemblyLeft + assemblyW + sideGap);
  const width = evenCeil(rightCardX + cardWidth + CARD.padXOuter);

  const assemblyTop = evenCeil(SHELL.padY + (contentH - assemblyH) / 2);
  const originY = roundCoordinate(assemblyTop - minLocalY);
  const leftStartY = roundCoordinate(SHELL.padY + (contentH - leftColH) / 2);
  const rightStartY = roundCoordinate(SHELL.padY + (contentH - rightColH) / 2);

  const noteTop = evenCeil(Math.max(assemblyTop + assemblyH + SHELL.noteGap, SHELL.padY + contentH + 10));
  const height = evenCeil(noteTop + noteBlock.height + 6);
  const assemblyCenterX = roundCoordinate(assemblyLeft + assemblyW / 2);

  // 4. Finalize world-space paths, markers, and non-crossing orthogonal leaders.
  const shells = rawShells.map((s, index) => {
    const isLeft = index % 2 === 0;
    const colSlot = Math.floor(index / 2);
    const cardX = isLeft ? leftCardX : rightCardX;
    const cardY = roundCoordinate((isLeft ? leftStartY : rightStartY) + colSlot * (uniformCardH + rowGap));
    const cardMidY = roundCoordinate(cardY + uniformCardH / 2);

    // Anchor each leader cleanly on the shell's exposed outer edge:
    // - Left column (even shells): left flank near its exposed outer foot/mid-slope
    // - Right column (odd shells): right roof near its exposed outer roof tip
    let anchorX;
    let anchorY;
    if (isLeft) {
      if (index === 0) {
        const pt = add(s.P, scale(SHELL.uL, 0.45 * maxArm));
        anchorX = roundCoordinate(originX + pt[0] - CARD.markerGap - markerR);
        anchorY = roundCoordinate(originY + pt[1]);
      } else {
        anchorX = roundCoordinate(originX + s.FL[0] - CARD.markerGap - markerR);
        anchorY = roundCoordinate(originY + s.FL[1]);
      }
    } else {
      anchorX = roundCoordinate(originX + s.BR[0] + CARD.markerGap + markerR);
      anchorY = roundCoordinate(originY + s.BR[1] + (s.isApex ? 12 : 8));
    }

    const cardEdgeX = roundCoordinate(isLeft ? cardX + cardWidth + 2 : cardX - 2);
    const markerStopX = roundCoordinate(isLeft ? anchorX - markerR : anchorX + markerR);
    const channelX = roundCoordinate(isLeft ? cardEdgeX + 12 : cardEdgeX - 12);

    const leaderPoints =
      Math.abs(cardMidY - anchorY) < 2
        ? [
            [cardEdgeX, anchorY],
            [markerStopX, anchorY],
          ]
        : [
            [cardEdgeX, cardMidY],
            [channelX, cardMidY],
            [channelX, anchorY],
            [markerStopX, anchorY],
          ];

    return {
      ...s,
      isLeft,
      cardX,
      cardY,
      cardHeight: uniformCardH,
      leftFaceD: polyPath(s.leftFacePts, originX, originY),
      roofFaceD: polyPath(s.roofFacePts, originX, originY),
      cavityD: s.cavityPts ? polyPath(s.cavityPts, originX, originY) : null,
      ridgeLine: {
        x1: roundCoordinate(originX + s.P[0]),
        y1: roundCoordinate(originY + s.P[1]),
        x2: roundCoordinate(originX + (s.isApex ? s.Bot[0] : s.PI[0])),
        y2: roundCoordinate(originY + (s.isApex ? s.Bot[1] : s.PI[1])),
      },
      badgeX: roundCoordinate(originX + s.badgeCenter[0]),
      badgeY: roundCoordinate(originY + s.badgeCenter[1]),
      labelX: roundCoordinate(originX + s.labelCenter[0]),
      labelY: roundCoordinate(originY + s.labelCenter[1]),
      markerX: anchorX,
      markerY: anchorY,
      leaderPoints,
    };
  });

  return {
    width,
    height,
    cardWidth,
    assemblyCenterX,
    assemblyBottom: assemblyTop + assemblyH,
    assemblyW,
    noteBlock,
    noteTop,
    shells,
  };
}

export function Nested3DShellsBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const shellColors = seriesColors(layout.shells.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  return (
    <g className="pyramid-nested-3d-shells">
      <defs>
        {layout.shells.map((shell, index) => {
          const color = shellColors[index];
          const roofLit = mixHex(color, "#ffffff", isDark ? 0.14 : 0.22);
          const flankMid = color;
          const flankDeep = mixHex(color, colors.strong, isDark ? 0.22 : 0.16);
          const cavityDeep = mixHex(color, colors.strong, isDark ? 0.56 : 0.44);
          const cavityMid = mixHex(color, colors.strong, isDark ? 0.42 : 0.32);

          const flankGradId = scopedId("shell-flank", [index, color, shell.ridgeLine.y1, isDark ? 1 : 0]);
          const roofGradId = scopedId("shell-roof", [index, color, shell.ridgeLine.y1, isDark ? 1 : 0]);
          const cavityGradId = scopedId("shell-cavity", [index, color, shell.ridgeLine.y1, isDark ? 1 : 0]);

          return (
            <React.Fragment key={`defs-${shell.index}`}>
              <linearGradient
                id={flankGradId}
                x1={shell.ridgeLine.x1}
                y1={shell.ridgeLine.y1}
                x2={shell.badgeX}
                y2={shell.badgeY}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={flankMid} />
                <stop offset="100%" stopColor={flankDeep} />
              </linearGradient>
              <linearGradient
                id={roofGradId}
                x1={shell.ridgeLine.x1}
                y1={shell.ridgeLine.y1}
                x2={shell.ridgeLine.x1 + 90}
                y2={shell.ridgeLine.y1 + 70}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={roofLit} />
                <stop offset="100%" stopColor={color} />
              </linearGradient>
              <linearGradient
                id={cavityGradId}
                x1={shell.ridgeLine.x1}
                y1={shell.ridgeLine.y1}
                x2={shell.ridgeLine.x1}
                y2={shell.badgeY + 20}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={cavityDeep} />
                <stop offset="100%" stopColor={cavityMid} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Subtle grounded shadow beneath the nested 3D pyramid */}
      {!isDark ? (
        <ellipse
          cx={layout.assemblyCenterX}
          cy={roundCoordinate(layout.assemblyBottom + 6)}
          rx={roundCoordinate(layout.assemblyW * 0.42)}
          ry={6}
          fill={colors.strong}
          fillOpacity={0.07}
        />
      ) : null}

      {/* Layer 2: Non-crossing orthogonal leaders and ring markers */}
      {layout.shells.map((shell, index) => {
        const color = shellColors[index];
        return (
          <g key={`leader-${shell.index}`} className="shell-leader">
            <Connector
              route="orthogonal"
              points={shell.leaderPoints}
              color={mixHex(color, colors.line, 0.5)}
              lineWidth={LINE_WIDTHS.hairline}
              dash="dotted"
            />
            <Marker
              x={shell.markerX}
              y={shell.markerY}
              size="sm"
              kind="ring"
              color={color}
              backdrop={colors.surface}
            />
          </g>
        );
      })}

      {/* Layer 3: Nested 3D chevron shells painted outer-to-inner so each inner shell sits inside the outer cavity */}
      {layout.shells.map((shell, index) => {
        const color = shellColors[index];
        const flankGradId = scopedId("shell-flank", [index, color, shell.ridgeLine.y1, isDark ? 1 : 0]);
        const roofGradId = scopedId("shell-roof", [index, color, shell.ridgeLine.y1, isDark ? 1 : 0]);
        const cavityGradId = scopedId("shell-cavity", [index, color, shell.ridgeLine.y1, isDark ? 1 : 0]);
        const faceInk = textOn(color);
        const ridgeStroke = mixHex(color, "#ffffff", 0.55);
        const badgeInk = accentShade(color, theme);

        return (
          <g key={`shell-${shell.index}`} className="nested-3d-shell">
            {shell.cavityD ? <path d={shell.cavityD} fill={`url(#${cavityGradId})`} /> : null}
            <path d={shell.roofFaceD} fill={`url(#${roofGradId})`} />
            <path d={shell.leftFaceD} fill={`url(#${flankGradId})`} />
            {!isDark ? (
              <line
                x1={shell.ridgeLine.x1}
                y1={shell.ridgeLine.y1}
                x2={shell.ridgeLine.x2}
                y2={shell.ridgeLine.y2}
                stroke={ridgeStroke}
                strokeWidth={LINE_WIDTHS.hairline}
                strokeOpacity={0.6}
              />
            ) : null}

            {/* Circular step badge on the front-left flank */}
            <circle
              cx={shell.badgeX}
              cy={shell.badgeY}
              r={SHELL.badgeRadius}
              fill={colors.surface}
              fillOpacity={0.86}
            />
            <text
              x={shell.badgeX}
              y={centeredBaseline(shell.badgeY - SHELL.badgeRadius, { size: 12, lineSpacing: SHELL.badgeRadius * 2 })}
              textAnchor="middle"
              fontSize={12}
              fontWeight={FONT_WEIGHTS.bold}
              fill={badgeInk}
            >
              {shell.number}
            </text>

            {/* Slope-aligned stage label on the front-left flank */}
            <text
              x={shell.labelX}
              y={shell.labelY}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={shell.isApex ? 11 : 12}
              fontWeight={FONT_WEIGHTS.bold}
              fill={faceInk}
              transform={`rotate(${SLOPE_ANGLE_DEG} ${shell.labelX} ${shell.labelY})`}
            >
              {shell.level.label}
            </text>
          </g>
        );
      })}

      {/* Layer 4: Flanking Surface detail cards (clean border, no emphasis stripes) */}
      {layout.shells.map((shell, index) => {
        const color = shellColors[index];
        const titleInk = accentShade(color, theme);
        const pillX = roundCoordinate(shell.cardX + CARD.padX);
        const pillY = roundCoordinate(shell.cardY + CARD.padY + (shell.headerH - shell.pill.height) / 2);
        const titleX = roundCoordinate(pillX + shell.pill.width + CARD.pillGap);
        const titleY = roundCoordinate(shell.cardY + CARD.padY + (shell.headerH - shell.titleBlock.height) / 2);
        const descX = pillX;
        const descY = roundCoordinate(shell.cardY + CARD.padY + shell.headerH + CARD.titleGap);
        const valuePillY = shell.valuePill ? roundCoordinate(descY + shell.descBlock.height + CARD.titleGap) : null;

        return (
          <g key={`card-${shell.index}`} className="shell-detail-card">
            <Surface
              x={shell.cardX}
              y={shell.cardY}
              width={layout.cardWidth}
              height={shell.cardHeight}
              fill={colors.surface}
              border={colors.edge}
              borderWidth={LINE_WIDTHS.hairline}
              radius={CARD.radius}
              lift={false}
              finish="flat"
            />
            <Pill pill={shell.pill} x={pillX} y={pillY} color={color} variant="tint" />
            <TextLines textLines={shell.titleBlock} x={titleX} y={titleY} textColor={titleInk} />
            <TextLines textLines={shell.descBlock} x={descX} y={descY} textColor={colors.body} />
            {shell.valuePill ? (
              <AmountLabel label={shell.valuePill} x={descX} y={valuePillY} color={color} variant="tint" />
            ) : null}
          </g>
        );
      })}

      {/* Schematic shape note */}
      <TextLines
        textLines={layout.noteBlock}
        x={layout.assemblyCenterX}
        y={layout.noteTop}
        anchor="middle"
        textColor={colors.muted}
      />
    </g>
  );
}
