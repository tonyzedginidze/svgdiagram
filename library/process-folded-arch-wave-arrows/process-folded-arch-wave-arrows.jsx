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

// 3D folded arched ribbon-arrow sine wave dimensions.
const WAVE = Object.freeze({
  ribbonWidth: 48,
  span: 88,
  archHeight: 118,
  arrowShaftInset: 10,
  arrowBarb: 15,
  arrowTipDrop: 18,
  iconSize: 22,
  labelGap: 14,
  padY: 16,
});

// Flanking start (left) and outcome (right) endpoint Surface cards.
const CARD = Object.freeze({
  width: 204,
  padX: 14,
  padY: 12,
  titleGap: 6,
  radius: 10,
  waveGap: 24,
  padXOuter: 8,
});

// Constant-width curved 3D ribbon arch (dir = -1 for UP arch, +1 for DOWN arch).
function buildArchPaths(xL, xR, cy, dir) {
  const hw = WAVE.ribbonWidth / 2;
  const xMid = (xL + xR) / 2;
  const H = WAVE.archHeight;
  const crestY = roundCoordinate(cy + dir * H);
  const startY = roundCoordinate(cy);
  const ctrlMidY = roundCoordinate(cy + dir * H * 0.62);
  const ctrlCrestXOff = (xMid - xL) * 0.44;

  // Front rising/dropping leg from [xL - hw, xL + hw] at startY to [xMid - hw, xMid + hw] at crestY.
  const fBL = [roundCoordinate(xL - hw), startY];
  const fBR = [roundCoordinate(xL + hw), startY];
  const fTL = [roundCoordinate(xMid - hw), crestY];
  const fTR = [roundCoordinate(xMid + hw), crestY];

  const frontLegD = [
    `M ${fBL[0]} ${fBL[1]}`,
    `C ${fBL[0]} ${ctrlMidY} ${roundCoordinate(fTL[0] - ctrlCrestXOff)} ${crestY} ${fTL[0]} ${fTL[1]}`,
    `L ${fTR[0]} ${fTR[1]}`,
    `C ${roundCoordinate(fTR[0] - ctrlCrestXOff)} ${crestY} ${fBR[0]} ${ctrlMidY} ${fBR[0]} ${fBR[1]}`,
    "Z",
  ].join(" ");

  // Back receding leg from [xMid - hw, xMid + hw] at crestY down into pointed arrowhead at xR.
  const shaftEndY = roundCoordinate(cy + dir * WAVE.arrowShaftInset);
  const tipY = roundCoordinate(cy - dir * WAVE.arrowTipDrop);
  const bSL = [roundCoordinate(xR - hw), shaftEndY];
  const bSR = [roundCoordinate(xR + hw), shaftEndY];
  const barbL = [roundCoordinate(xR - hw - WAVE.arrowBarb), shaftEndY];
  const barbR = [roundCoordinate(xR + hw + WAVE.arrowBarb), shaftEndY];
  const tip = [roundCoordinate(xR), tipY];

  const backLegD = [
    `M ${fTL[0]} ${fTL[1]}`,
    `L ${fTR[0]} ${fTR[1]}`,
    `C ${roundCoordinate(fTR[0] + ctrlCrestXOff)} ${crestY} ${bSR[0]} ${ctrlMidY} ${bSR[0]} ${bSR[1]}`,
    `L ${barbR[0]} ${barbR[1]}`,
    `L ${tip[0]} ${tip[1]}`,
    `L ${barbL[0]} ${barbL[1]}`,
    `L ${bSL[0]} ${bSL[1]}`,
    `C ${bSL[0]} ${ctrlMidY} ${roundCoordinate(fTL[0] + ctrlCrestXOff)} ${crestY} ${fTL[0]} ${fTL[1]}`,
    "Z",
  ].join(" ");

  // Subtle cast shadow curve falling onto the back leg right under the front leg's inner edge.
  const shadowOffset = 8;
  const shadowD = [
    `M ${fTR[0]} ${fTR[1]}`,
    `C ${roundCoordinate(fTR[0] - ctrlCrestXOff)} ${crestY} ${fBR[0]} ${ctrlMidY} ${fBR[0]} ${fBR[1]}`,
    `L ${roundCoordinate(fBR[0] + shadowOffset)} ${fBR[1]}`,
    `C ${roundCoordinate(fBR[0] + shadowOffset)} ${ctrlMidY} ${roundCoordinate(fTR[0] - ctrlCrestXOff + shadowOffset)} ${crestY} ${roundCoordinate(fTR[0] + shadowOffset)} ${fTR[1]}`,
    "Z",
  ].join(" ");

  // Specular outer crest highlight along the front leg's leading curve.
  const highlightD = `M ${fBL[0]} ${fBL[1]} C ${fBL[0]} ${ctrlMidY} ${roundCoordinate(fTL[0] - ctrlCrestXOff)} ${crestY} ${fTL[0]} ${fTL[1]}`;

  return { frontLegD, backLegD, shadowD, highlightD, crestY, xMid: roundCoordinate(xMid) };
}

export function layoutFoldedArchWaveArrows(parameters, measureText, options = {}) {
  const { left, right, steps } = parameters;
  const count = steps.length;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const crestLabelStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14, typography.title.size),
    lineSpacing: Math.min(18, typography.title.lineSpacing),
  };
  const cardTitleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14.5, typography.title.size),
    lineSpacing: Math.min(19, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  // 1. Measure endpoint cards and crest/trough labels.
  const cardTextW = CARD.width - CARD.padX * 2;
  const leftTitle = wrapLines(left.title, { style: cardTitleStyle, maxWidth: cardTextW, measureText });
  const leftDesc = wrapLines(left.description, { style: descStyle, maxWidth: cardTextW, measureText });
  const rightTitle = wrapLines(right.title, { style: cardTitleStyle, maxWidth: cardTextW, measureText });
  const rightDesc = wrapLines(right.description, { style: descStyle, maxWidth: cardTextW, measureText });

  const leftCardH = evenCeil(CARD.padY * 2 + leftTitle.height + CARD.titleGap + leftDesc.height);
  const rightCardH = evenCeil(CARD.padY * 2 + rightTitle.height + CARD.titleGap + rightDesc.height);
  const uniformCardH = Math.max(leftCardH, rightCardH);

  const maxCrestLabelW = WAVE.span * 1.75;
  const measuredSteps = steps.map((step, index) => {
    const isUp = index % 2 === 0;
    const numberText = String(index + 1).padStart(2, "0");
    const labelBlock = wrapLines(step.label, { style: crestLabelStyle, maxWidth: maxCrestLabelW, measureText });
    return { index, isUp, dir: isUp ? -1 : 1, numberText, step, labelBlock };
  });

  const maxTopLabelH = Math.max(...measuredSteps.filter((s) => s.isUp).map((s) => s.labelBlock.height));
  const maxBotLabelH = Math.max(...measuredSteps.filter((s) => !s.isUp).map((s) => s.labelBlock.height));

  // 2. Horizontal layout: left card | wave | right card.
  const hw = WAVE.ribbonWidth / 2;
  const span = WAVE.span + geom.spacing * 2;
  const waveGap = CARD.waveGap + geom.spacing * 4;

  const leftCardX = CARD.padXOuter;
  const firstLegX = evenCeil(leftCardX + CARD.width + waveGap + hw);
  const lastLegX = roundCoordinate(firstLegX + count * span);
  const rightCardX = evenCeil(lastLegX + hw + WAVE.arrowBarb + waveGap);
  const width = evenCeil(rightCardX + CARD.width + CARD.padXOuter);

  // 3. Vertical layout: crest labels above, wave centered at cy, trough labels below.
  const topReach = WAVE.archHeight + WAVE.labelGap + maxTopLabelH;
  const botReach = Math.max(WAVE.archHeight + WAVE.labelGap + maxBotLabelH, uniformCardH / 2 + 12);
  const cy = evenCeil(WAVE.padY + topReach);
  const height = evenCeil(cy + botReach + WAVE.padY);

  // Align left & right endpoint cards neatly in the open flanking wings.
  const leftCardY = roundCoordinate(cy + 14);
  const rightCardY = roundCoordinate(cy + 14);

  // 4. Build exact 3D arch paths and typography coordinates for each step.
  const items = measuredSteps.map((item, index) => {
    const xL = roundCoordinate(firstLegX + index * span);
    const xR = roundCoordinate(xL + span);
    const paths = buildArchPaths(xL, xR, cy, item.dir);

    const numY = roundCoordinate(cy + item.dir * 24);
    const iconY = roundCoordinate(cy + item.dir * 16);
    const labelY = item.isUp
      ? roundCoordinate(paths.crestY - WAVE.labelGap - item.labelBlock.height)
      : roundCoordinate(paths.crestY + WAVE.labelGap);

    return {
      ...item,
      xL,
      xR,
      ...paths,
      numX: xL,
      numY,
      iconX: roundCoordinate(xR - WAVE.iconSize / 2),
      iconY: roundCoordinate(iconY - WAVE.iconSize / 2),
      labelY,
    };
  });

  // Clean elbow leaders connecting left card to start of Step 01 and right card to final arrowhead of Step N.
  const firstArch = items[0];
  const lastArch = items[count - 1];

  const leftMarkerX = roundCoordinate(firstArch.xL - hw - 10 - markerR);
  const leftMarkerY = roundCoordinate(cy - 2);
  const leftCardMidY = roundCoordinate(leftCardY + uniformCardH / 2);
  const leftChannelX = roundCoordinate(leftCardX + CARD.width + 12);
  const leftLeaderPoints = [
    [roundCoordinate(leftCardX + CARD.width + 2), leftCardMidY],
    [leftChannelX, leftCardMidY],
    [leftChannelX, leftMarkerY],
    [roundCoordinate(leftMarkerX - markerR), leftMarkerY],
  ];

  const rightMarkerX = roundCoordinate(lastArch.xR + hw + WAVE.arrowBarb + 8 + markerR);
  const rightMarkerY = roundCoordinate(cy + (lastArch.isUp ? 4 : -4));
  const rightCardMidY = roundCoordinate(rightCardY + uniformCardH / 2);
  const rightChannelX = roundCoordinate(rightCardX - 12);
  const rightLeaderPoints = [
    [roundCoordinate(rightCardX - 2), rightCardMidY],
    [rightChannelX, rightCardMidY],
    [rightChannelX, rightMarkerY],
    [roundCoordinate(rightMarkerX + markerR), rightMarkerY],
  ];

  return {
    width,
    height,
    cy,
    leftCard: {
      x: leftCardX,
      y: leftCardY,
      width: CARD.width,
      height: uniformCardH,
      titleBlock: leftTitle,
      descBlock: leftDesc,
      markerX: leftMarkerX,
      markerY: leftMarkerY,
      leaderPoints: leftLeaderPoints,
    },
    rightCard: {
      x: rightCardX,
      y: rightCardY,
      width: CARD.width,
      height: uniformCardH,
      titleBlock: rightTitle,
      descBlock: rightDesc,
      markerX: rightMarkerX,
      markerY: rightMarkerY,
      leaderPoints: rightLeaderPoints,
    },
    items,
  };
}

export function FoldedArchWaveArrowsBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const stepColors = seriesColors(layout.items.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  // Paint right-to-left (N-1 down to 0), back leg before front leg, so every arrowhead overlaps the next arch's start
  // and every arch's own front leg overlaps its back leg at the crest.
  const paintOrder = [...layout.items].reverse();
  const firstColor = stepColors[0];
  const lastColor = stepColors[stepColors.length - 1];

  return (
    <g className="process-folded-arch-wave-arrows">
      <defs>
        {layout.items.map((item, index) => {
          const color = stepColors[index];
          const frontLit = mixHex(color, "#ffffff", isDark ? 0.1 : 0.18);
          const frontMid = color;
          const backDeep = mixHex(color, colors.strong, isDark ? 0.42 : 0.3);
          const backMid = mixHex(color, colors.strong, isDark ? 0.28 : 0.18);

          const frontGradId = scopedId("wave-front", [index, color, item.crestY, isDark ? 1 : 0]);
          const backGradId = scopedId("wave-back", [index, color, item.crestY, isDark ? 1 : 0]);
          const backClipId = scopedId("wave-back-clip", [index, item.xL, item.crestY]);

          return (
            <React.Fragment key={`defs-${item.index}`}>
              <linearGradient
                id={frontGradId}
                x1="0"
                y1={item.crestY}
                x2="0"
                y2={layout.cy}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={frontLit} />
                <stop offset="100%" stopColor={frontMid} />
              </linearGradient>
              <linearGradient
                id={backGradId}
                x1="0"
                y1={item.crestY}
                x2="0"
                y2={layout.cy}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={backDeep} />
                <stop offset="100%" stopColor={backMid} />
              </linearGradient>
              <clipPath id={backClipId}>
                <path d={item.backLegD} />
              </clipPath>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Endpoint leaders and ring markers */}
      <g className="wave-endpoint-leaders">
        <Connector
          route="orthogonal"
          points={layout.leftCard.leaderPoints}
          color={mixHex(firstColor, colors.line, 0.5)}
          lineWidth={LINE_WIDTHS.hairline}
          dash="dotted"
        />
        <Marker
          x={layout.leftCard.markerX}
          y={layout.leftCard.markerY}
          size="sm"
          kind="ring"
          color={firstColor}
          backdrop={colors.surface}
        />
        <Connector
          route="orthogonal"
          points={layout.rightCard.leaderPoints}
          color={mixHex(lastColor, colors.line, 0.5)}
          lineWidth={LINE_WIDTHS.hairline}
          dash="dotted"
        />
        <Marker
          x={layout.rightCard.markerX}
          y={layout.rightCard.markerY}
          size="sm"
          kind="ring"
          color={lastColor}
          backdrop={colors.surface}
        />
      </g>

      {/* Layer 2: 3D folded arched ribbon arrows painted right-to-left */}
      {paintOrder.map((item) => {
        const color = stepColors[item.index];
        const frontGradId = scopedId("wave-front", [item.index, color, item.crestY, isDark ? 1 : 0]);
        const backGradId = scopedId("wave-back", [item.index, color, item.crestY, isDark ? 1 : 0]);
        const backClipId = scopedId("wave-back-clip", [item.index, item.xL, item.crestY]);
        const frontInk = textOn(color);
        const backBase = mixHex(color, colors.strong, isDark ? 0.28 : 0.18);
        const backInk = textOn(backBase);
        const hiStroke = mixHex(color, "#ffffff", 0.55);

        return (
          <g key={`arch-${item.index}`} className="folded-wave-arch">
            <path d={item.backLegD} fill={`url(#${backGradId})`} />
            {!isDark ? (
              <g clipPath={`url(#${backClipId})`}>
                <path d={item.shadowD} fill={colors.strong} fillOpacity={0.2} />
              </g>
            ) : null}
            <StableIcon icon={item.step.icon} x={item.iconX} y={item.iconY} size={WAVE.iconSize} color={backInk} />

            <path d={item.frontLegD} fill={`url(#${frontGradId})`} />
            {!isDark ? (
              <path
                d={item.highlightD}
                fill="none"
                stroke={hiStroke}
                strokeWidth={LINE_WIDTHS.hairline}
                strokeLinecap="round"
                strokeOpacity={0.5}
              />
            ) : null}
            <text
              x={item.numX}
              y={centeredBaseline(item.numY - 10, { size: 16, lineSpacing: 20 })}
              textAnchor="middle"
              fontSize={16}
              fontWeight={FONT_WEIGHTS.bold}
              fill={frontInk}
            >
              {item.numberText}
            </text>
          </g>
        );
      })}

      {/* Layer 3: Crest and trough step titles */}
      {layout.items.map((item, index) => {
        const color = stepColors[index];
        return (
          <TextLines
            key={`label-${item.index}`}
            textLines={item.labelBlock}
            x={item.xMid}
            y={item.labelY}
            anchor="middle"
            textColor={accentShade(color, theme)}
          />
        );
      })}

      {/* Layer 4: Left (start) and right (outcome) Surface cards */}
      {[
        { card: layout.leftCard, color: firstColor, key: "left" },
        { card: layout.rightCard, color: lastColor, key: "right" },
      ].map(({ card, color, key }) => (
        <g key={`endpoint-${key}`} className="wave-endpoint-card">
          <Surface
            x={card.x}
            y={card.y}
            width={card.width}
            height={card.height}
            fill={colors.surface}
            border={colors.edge}
            borderWidth={LINE_WIDTHS.hairline}
            radius={CARD.radius}
            lift={false}
            finish="flat"
          />
          <TextLines
            textLines={card.titleBlock}
            x={roundCoordinate(card.x + CARD.padX)}
            y={roundCoordinate(card.y + CARD.padY)}
            textColor={accentShade(color, theme)}
          />
          <TextLines
            textLines={card.descBlock}
            x={roundCoordinate(card.x + CARD.padX)}
            y={roundCoordinate(card.y + CARD.padY + card.titleBlock.height + CARD.titleGap)}
            textColor={colors.body}
          />
        </g>
      ))}
    </g>
  );
}
