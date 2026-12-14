import React from "react";
import {
  Connector,
  FONT_WEIGHTS,
  StableIcon,
  LINE_WIDTHS,
  Marker,
  Pill,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  centeredBaseline,
  evenCeil,
  markerExtent,
  measurePill,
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

// Sculpted propeller rotor and central hub medallion dimensions.
const ROTOR = Object.freeze({
  hubRadius: 50,
  collarRadius: 58,
  rootRadius: 54,
  seamRadius: 76,
  waistRadius: 92,
  shoulderRadius: 146,
  outerRadius: 164,
  numberRadius: 74,
  iconRadius: 130,
  iconSize: 26,
  hubIconSize: 26,
  hubIconGap: 4,
  markerGap: 12,
  padY: 16,
});

// Balanced left/right detail cards and orthogonal channel leaders.
const CARD = Object.freeze({
  minWidth: 212,
  maxWidth: 238,
  padX: 12,
  padY: 9,
  pillGap: 7,
  titleGap: 4,
  radius: 10,
  rowGap: 12,
  rotorGap: 36,
  channelInset: 14,
  padXOuter: 8,
});

function polar(cx, cy, radius, angleRad) {
  return [
    roundCoordinate(cx + radius * Math.sin(angleRad)),
    roundCoordinate(cy - radius * Math.cos(angleRad)),
  ];
}

function buildBladePath(cx, cy, centerAngle, halfSector, hubGrowth) {
  const r0 = ROTOR.rootRadius + hubGrowth;
  const rSeam = ROTOR.seamRadius + hubGrowth;
  const rWaist = ROTOR.waistRadius + hubGrowth;
  const rShoulder = ROTOR.shoulderRadius + hubGrowth;
  const rOuter = ROTOR.outerRadius + hubGrowth;

  const neckA = halfSector * 0.44;
  const paddleA = halfSector * 0.76;
  const crownA = halfSector * 0.46;

  const p = (r, da) => polar(cx, cy, r, centerAngle + da);

  const rootL = p(r0, -halfSector);
  const seamL = p(rSeam, -halfSector);
  const nL1 = p(rSeam + 7, -halfSector * 0.66);
  const nL2 = p(rWaist - 10, -neckA);
  const waistL = p(rWaist, -neckA);

  const fL1 = p(rWaist + 16, -neckA);
  const fL2 = p(rShoulder - 18, -paddleA * 1.05);
  const shL = p(rShoulder, -paddleA);

  const cL1 = p(rOuter + 2, -paddleA * 0.96);
  const cL2 = p(rOuter + 3, -crownA * 1.36);
  const crL = p(rOuter, -crownA);
  const crR = p(rOuter, crownA);

  const cR1 = p(rOuter + 3, crownA * 1.36);
  const cR2 = p(rOuter + 2, paddleA * 0.96);
  const shR = p(rShoulder, paddleA);

  const fR1 = p(rShoulder - 18, paddleA * 1.05);
  const fR2 = p(rWaist + 16, neckA);
  const waistR = p(rWaist, neckA);

  const nR1 = p(rWaist - 10, neckA);
  const nR2 = p(rSeam + 7, halfSector * 0.66);
  const seamR = p(rSeam, halfSector);
  const rootR = p(r0, halfSector);

  return [
    `M ${rootL[0]} ${rootL[1]}`,
    `L ${seamL[0]} ${seamL[1]}`,
    `C ${nL1[0]} ${nL1[1]} ${nL2[0]} ${nL2[1]} ${waistL[0]} ${waistL[1]}`,
    `C ${fL1[0]} ${fL1[1]} ${fL2[0]} ${fL2[1]} ${shL[0]} ${shL[1]}`,
    `C ${cL1[0]} ${cL1[1]} ${cL2[0]} ${cL2[1]} ${crL[0]} ${crL[1]}`,
    `A ${rOuter} ${rOuter} 0 0 1 ${crR[0]} ${crR[1]}`,
    `C ${cR1[0]} ${cR1[1]} ${cR2[0]} ${cR2[1]} ${shR[0]} ${shR[1]}`,
    `C ${fR1[0]} ${fR1[1]} ${fR2[0]} ${fR2[1]} ${waistR[0]} ${waistR[1]}`,
    `C ${nR1[0]} ${nR1[1]} ${nR2[0]} ${nR2[1]} ${seamR[0]} ${seamR[1]}`,
    `L ${rootR[0]} ${rootR[1]}`,
    `A ${r0} ${r0} 0 0 0 ${rootL[0]} ${rootL[1]}`,
    "Z",
  ].join(" ");
}

export function layoutSculptedPropellerHub(parameters, measureText, options = {}) {
  const { hub, stages } = parameters;
  const count = stages.length;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14, typography.title.size),
    lineSpacing: Math.min(18, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const hubLabelStyle = { ...TYPE_SCALE.smallStrong, size: 11.5, lineSpacing: 14 };
  const markerR = markerExtent("sm", "ring");

  // 1. Measure hub label and uniform card dimensions.
  const hubLabel = wrapLines(hub.label, {
    style: hubLabelStyle,
    maxWidth: ROTOR.hubRadius * 1.56,
    wordCap: Infinity,
    measureText,
  });

  const hubContentHeight = ROTOR.hubIconSize + ROTOR.hubIconGap + hubLabel.height;
  const hubRadius = Math.max(ROTOR.hubRadius, Math.ceil(Math.hypot(
    Math.max(ROTOR.hubIconSize, hubLabel.width) / 2,
    hubContentHeight / 2,
  )) + 5);
  const hubGrowth = hubRadius - ROTOR.hubRadius;
  const rotorRadius = ROTOR.outerRadius + hubGrowth;

  const pills = stages.map((_, index) => measurePill(String(index + 1).padStart(2, "0"), { measureText, size: "sm" }));
  const maxPillW = Math.max(...pills.map((p) => p.width));

  const naturalCardW = Math.max(
    CARD.minWidth,
    ...stages.map((stage) =>
      Math.ceil(Math.min(CARD.maxWidth, CARD.padX * 2 + maxPillW + CARD.pillGap + measureText(stage.label, titleStyle))),
    ),
  );
  const cardWidth = evenCeil(Math.min(CARD.maxWidth, Math.max(CARD.minWidth, naturalCardW)));
  const titleMaxW = cardWidth - CARD.padX * 2 - maxPillW - CARD.pillGap;
  const descMaxW = cardWidth - CARD.padX * 2;

  const measured = stages.map((stage, index) => {
    const numberText = String(index + 1).padStart(2, "0");
    const pill = pills[index];
    const titleBlock = wrapLines(stage.label, { style: titleStyle, maxWidth: titleMaxW, measureText });
    const descBlock = wrapLines(stage.description, { style: descStyle, maxWidth: descMaxW, measureText });
    const headerH = Math.max(pill.height, titleBlock.height);
    const cardHeight = evenCeil(CARD.padY * 2 + headerH + CARD.titleGap + descBlock.height);
    return { index, stage, numberText, pill, titleBlock, descBlock, headerH, cardHeight };
  });

  const uniformCardH = Math.max(...measured.map((item) => item.cardHeight));
  const rowGap = CARD.rowGap + geom.spacing * 2;

  // 2. Partition stages into right column (clockwise 0..rightCount-1, top-to-bottom)
  //    and left column (remaining stages in reverse order so top-to-bottom matches clockwise wrap).
  const rightCount = Math.ceil(count / 2);
  const leftCount = count - rightCount;
  const rightColumnH = rightCount * uniformCardH + (rightCount - 1) * rowGap;
  const leftColumnH = leftCount * uniformCardH + (leftCount - 1) * rowGap;

  const markerOrbit = rotorRadius + ROTOR.markerGap;
  const rotorSpanH = (markerOrbit + markerR + 6) * 2;
  const contentH = Math.max(rightColumnH, leftColumnH, rotorSpanH);

  const cy = evenCeil(ROTOR.padY + contentH / 2);
  const height = evenCeil(cy + contentH / 2 + ROTOR.padY);

  const sideGap = CARD.rotorGap + geom.spacing * 4;
  const leftCardX = CARD.padXOuter;
  const cx = evenCeil(leftCardX + cardWidth + sideGap + rotorRadius);
  const rightCardX = evenCeil(cx + rotorRadius + sideGap);
  const width = evenCeil(rightCardX + cardWidth + CARD.padXOuter);

  const rightStartY = roundCoordinate(cy - rightColumnH / 2);
  const leftStartY = roundCoordinate(cy - leftColumnH / 2);

  // 3. Build rotational blade geometry, root numbers, paddle icons, and non-crossing orthogonal leaders.
  const sector = (Math.PI * 2) / count;
  const halfSector = sector / 2;

  const items = measured.map((item, index) => {
    const angle = index * sector;
    const isRight = index < rightCount;
    const colSlot = isRight ? index : count - 1 - index;
    const cardX = isRight ? rightCardX : leftCardX;
    const cardY = roundCoordinate((isRight ? rightStartY : leftStartY) + colSlot * (uniformCardH + rowGap));
    const cardMidY = roundCoordinate(cardY + uniformCardH / 2);

    const bladeD = buildBladePath(cx, cy, angle, halfSector, hubGrowth);
    const [numX, numY] = polar(cx, cy, ROTOR.numberRadius + hubGrowth, angle);
    const [iconCx, iconCy] = polar(cx, cy, ROTOR.iconRadius + hubGrowth, angle);
    const [gradX1, gradY1] = polar(cx, cy, rotorRadius, angle);
    const [gradX2, gradY2] = polar(cx, cy, ROTOR.rootRadius + hubGrowth, angle);

    // For stage 0 at 12 o'clock, bias the marker slightly rightward on its outer crown so the leader stays above blade 1.
    const markerAngle = index === 0 ? Math.min(halfSector * 0.42, 0.24) : angle;
    const [markerX, markerY] = polar(cx, cy, markerOrbit, markerAngle);

    const cardEdgeX = roundCoordinate(isRight ? cardX - 2 : cardX + cardWidth + 2);
    const channelX = roundCoordinate(isRight ? cardX - CARD.channelInset : cardX + cardWidth + CARD.channelInset);
    const markerStopX = roundCoordinate(isRight ? markerX + markerR : markerX - markerR);

    const leaderPoints =
      Math.abs(cardMidY - markerY) < 2
        ? [
            [cardEdgeX, markerY],
            [markerStopX, markerY],
          ]
        : [
            [cardEdgeX, cardMidY],
            [channelX, cardMidY],
            [channelX, markerY],
            [markerStopX, markerY],
          ];

    return {
      ...item,
      isRight,
      cardX,
      cardY,
      cardHeight: uniformCardH,
      bladeD,
      numX,
      numY,
      iconX: roundCoordinate(iconCx - ROTOR.iconSize / 2),
      iconY: roundCoordinate(iconCy - ROTOR.iconSize / 2),
      grad: { x1: gradX1, y1: gradY1, x2: gradX2, y2: gradY2 },
      markerX,
      markerY,
      leaderPoints,
    };
  });

  return {
    width,
    height,
    cx,
    cy,
    hub,
    hubLabel,
    hubRadius,
    collarRadius: ROTOR.collarRadius + hubGrowth,
    cardWidth,
    items,
  };
}

export function SculptedPropellerHubBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const stageColors = seriesColors(layout.items.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const { cx, cy, hub, hubLabel } = layout;
  const hubContentH = ROTOR.hubIconSize + ROTOR.hubIconGap + hubLabel.height;
  const hubIconY = roundCoordinate(cy - hubContentH / 2);
  const hubLabelY = roundCoordinate(hubIconY + ROTOR.hubIconSize + ROTOR.hubIconGap);
  const hubDiscFill = isDark ? mixHex(colors.surface, colors.strong, 0.25) : colors.strong;
  const hubDiscTop = mixHex(hubDiscFill, "#ffffff", isDark ? 0.08 : 0.14);
  const hubInk = textOn(hubDiscFill);
  const hubGradId = scopedId("propeller-hub-grad", [cx, cy, hubDiscFill, isDark ? 1 : 0]);

  return (
    <g className="cycle-sculpted-propeller-hub">
      <defs>
        <linearGradient
          id={hubGradId}
          x1="0"
          y1={cy - layout.hubRadius}
          x2="0"
          y2={cy + layout.hubRadius}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={hubDiscTop} />
          <stop offset="100%" stopColor={hubDiscFill} />
        </linearGradient>
        {layout.items.map((item, index) => {
          const color = stageColors[index];
          const outerStop = mixHex(color, "#ffffff", isDark ? 0.08 : 0.14);
          const rootStop = mixHex(color, colors.strong, isDark ? 0.24 : 0.16);
          const gradId = scopedId("blade-grad", [index, color, item.grad.x1, item.grad.y1, isDark ? 1 : 0]);
          return (
            <linearGradient
              key={`blade-grad-${item.index}`}
              id={gradId}
              x1={item.grad.x1}
              y1={item.grad.y1}
              x2={item.grad.x2}
              y2={item.grad.y2}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={outerStop} />
              <stop offset="100%" stopColor={rootStop} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Layer 1: Orthogonal channel leaders from cards to blade markers */}
      {layout.items.map((item, index) => {
        const color = stageColors[index];
        return (
          <g key={`leader-${item.index}`} className="propeller-leader">
            <Connector
              route="orthogonal"
              points={item.leaderPoints}
              color={mixHex(color, colors.line, 0.5)}
              lineWidth={LINE_WIDTHS.hairline}
              dash="dotted"
            />
            <Marker
              x={item.markerX}
              y={item.markerY}
              size="sm"
              kind="ring"
              color={color}
              backdrop={colors.surface}
            />
          </g>
        );
      })}

      {/* Layer 2: Sculpted rotational propeller blades with root indices and paddle icons */}
      {layout.items.map((item, index) => {
        const color = stageColors[index];
        const gradId = scopedId("blade-grad", [index, color, item.grad.x1, item.grad.y1, isDark ? 1 : 0]);
        const ink = textOn(color);

        return (
          <g key={`blade-${item.index}`} className="propeller-blade">
            <path d={item.bladeD} fill={`url(#${gradId})`} />
            <text
              x={item.numX}
              y={centeredBaseline(item.numY - 8, { size: 13, lineSpacing: 16 })}
              textAnchor="middle"
              fontSize={13}
              fontWeight={FONT_WEIGHTS.bold}
              fill={ink}
            >
              {item.numberText}
            </text>
            <StableIcon icon={item.stage.icon} x={item.iconX} y={item.iconY} size={ROTOR.iconSize} color={ink} />
          </g>
        );
      })}

      {/* Layer 3: Layered central hub collar and medallion */}
      <g className="propeller-center-hub">
        {!isDark ? (
          <circle cx={cx} cy={cy + 3} r={layout.collarRadius + 2} fill={colors.strong} fillOpacity={0.1} />
        ) : null}
        <circle
          cx={cx}
          cy={cy}
          r={layout.collarRadius}
          fill={colors.surface}
          stroke={colors.edge}
          strokeWidth={LINE_WIDTHS.hairline}
        />
        <circle cx={cx} cy={cy} r={layout.hubRadius} fill={`url(#${hubGradId})`} />
        <circle
          cx={cx}
          cy={cy}
          r={layout.hubRadius - 3}
          fill="none"
          stroke={hubInk}
          strokeOpacity={0.18}
          strokeWidth={LINE_WIDTHS.hairline}
        />
        <StableIcon
          icon={hub.icon}
          x={roundCoordinate(cx - ROTOR.hubIconSize / 2)}
          y={hubIconY}
          size={ROTOR.hubIconSize}
          color={hubInk}
        />
        <TextLines textLines={hubLabel} x={cx} y={hubLabelY} anchor="middle" textColor={hubInk} />
      </g>

      {/* Layer 4: Balanced left/right Surface detail cards */}
      {layout.items.map((item, index) => {
        const color = stageColors[index];
        const titleInk = accentShade(color, theme);
        const pillX = roundCoordinate(item.cardX + CARD.padX);
        const pillY = roundCoordinate(item.cardY + CARD.padY + (item.headerH - item.pill.height) / 2);
        const titleX = roundCoordinate(pillX + item.pill.width + CARD.pillGap);
        const titleY = roundCoordinate(item.cardY + CARD.padY + (item.headerH - item.titleBlock.height) / 2);
        const descX = pillX;
        const descY = roundCoordinate(item.cardY + CARD.padY + item.headerH + CARD.titleGap);

        return (
          <g key={`card-${item.index}`} className="propeller-stage-card">
            <Surface
              x={item.cardX}
              y={item.cardY}
              width={layout.cardWidth}
              height={item.cardHeight}
              fill={colors.surface}
              border={colors.edge}
              borderWidth={LINE_WIDTHS.hairline}
              radius={CARD.radius}
              lift={false}
              finish="flat"
            />
            <Pill pill={item.pill} x={pillX} y={pillY} color={color} variant="tint" />
            <TextLines textLines={item.titleBlock} x={titleX} y={titleY} textColor={titleInk} />
            <TextLines textLines={item.descBlock} x={descX} y={descY} textColor={colors.body} />
          </g>
        );
      })}
    </g>
  );
}
