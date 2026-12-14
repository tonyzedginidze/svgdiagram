import React from "react";
import {
  Connector,
  LINE_WIDTHS,
  Marker,
  StableIcon,
  TYPE_SCALE,
  TextLines,
  accentShade,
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
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// Central pillar monolith and coiled ribbon geometry.
const COIL = Object.freeze({
  pillarWidth: 276,
  pillarRadius: 10,
  pillarPadX: 28,
  pillarTopCap: 22,
  pillarBottomPad: 24,
  strapHeight: 38,
  capOverhang: 34,
  loopInnerR: 15,
  iconSize: 20,
  bayPadTop: 18,
  bayPadBottom: 22,
  minBayHeight: 106,
});

// Flanking left and right step callout geometry.
const CALLOUT = Object.freeze({
  width: 224,
  leaderLength: 36,
  markerGap: 14,
  titleGap: 4,
  rowGap: 18,
  padX: 16,
  padY: 16,
});

function buildStageRibbonPaths(pillarLeft, pillarRight, strapTop, isFirst, isLast) {
  const h = COIL.strapHeight;
  const rCap = h / 2;
  const rIn = COIL.loopInnerR;
  const rOut = rIn + h;
  const strapBot = strapTop + h;

  const pL = roundCoordinate(pillarLeft);
  const pR = roundCoordinate(pillarRight);
  const yT = roundCoordinate(strapTop);
  const yB = roundCoordinate(strapBot);

  // Build one continuous ribbon path for this stage:
  // Left side: either rounded pill end-cap (first stage) or upward semicircular U-bend emerging from behind pillar.
  // Right side: either downward semicircular U-bend tucking behind pillar or rounded pill end-cap (last stage).
  const cmds = [];

  if (isFirst) {
    // Start at top-left of front strap (overhanging cap)
    const capX = roundCoordinate(pL - COIL.capOverhang + rCap);
    cmds.push(`M ${capX} ${yT}`);
  } else {
    // Start at rear top edge of upward left U-bend (tucked behind pillarLeft)
    const leftOuterTopY = roundCoordinate(yB - 2 * rOut);
    const leftInnerTopY = roundCoordinate(yT - 2 * rIn);
    cmds.push(`M ${pL} ${leftInnerTopY}`);
    // Inner semicircle down to top of front strap (counter-clockwise around (pL, yT - rIn))
    cmds.push(`A ${rIn} ${rIn} 0 0 0 ${pL} ${yT}`);
    // Save outer top for closing later (handled on return edge)
    void leftOuterTopY;
  }

  // Top edge across front of pillar
  if (isLast) {
    const capX = roundCoordinate(pR + COIL.capOverhang - rCap);
    cmds.push(`L ${capX} ${yT}`);
    cmds.push(`A ${rCap} ${rCap} 0 0 1 ${capX} ${yB}`);
  } else {
    cmds.push(`L ${pR} ${yT}`);
    // Outer semicircle down around (pR, yT + rOut) to rear bottom edge tucked behind pillarRight
    const rightOuterBotY = roundCoordinate(yT + 2 * rOut);
    const rightInnerBotY = roundCoordinate(yB + 2 * rIn);
    cmds.push(`A ${rOut} ${rOut} 0 0 1 ${pR} ${rightOuterBotY}`);
    cmds.push(`L ${pR} ${rightInnerBotY}`);
    // Inner semicircle back up to bottom of front strap
    cmds.push(`A ${rIn} ${rIn} 0 0 0 ${pR} ${yB}`);
  }

  // Bottom edge across front of pillar back to left
  if (isFirst) {
    const capX = roundCoordinate(pL - COIL.capOverhang + rCap);
    cmds.push(`L ${capX} ${yB}`);
    cmds.push(`A ${rCap} ${rCap} 0 0 1 ${capX} ${yT}`);
  } else {
    const leftOuterTopY = roundCoordinate(yB - 2 * rOut);
    const leftInnerTopY = roundCoordinate(yT - 2 * rIn);
    cmds.push(`L ${pL} ${yB}`);
    // Outer semicircle up around (pL, yB - rOut)
    cmds.push(`A ${rOut} ${rOut} 0 0 1 ${pL} ${leftOuterTopY}`);
    cmds.push(`L ${pL} ${leftInnerTopY}`);
  }
  cmds.push("Z");

  // Rear-lobe shadow masks (the half of each U-bend that recedes behind the pillar)
  let leftRearD = null;
  if (!isFirst) {
    const cy = roundCoordinate(yB - rOut);
    const outerTopY = roundCoordinate(yB - 2 * rOut);
    const innerTopY = roundCoordinate(yT - 2 * rIn);
    leftRearD = [
      `M ${roundCoordinate(pL - rOut)} ${cy}`,
      `A ${rOut} ${rOut} 0 0 1 ${pL} ${outerTopY}`,
      `L ${pL} ${innerTopY}`,
      `A ${rIn} ${rIn} 0 0 0 ${roundCoordinate(pL - rIn)} ${cy}`,
      "Z",
    ].join(" ");
  }

  let rightRearD = null;
  if (!isLast) {
    const cy = roundCoordinate(yT + rOut);
    const outerBotY = roundCoordinate(yT + 2 * rOut);
    const innerBotY = roundCoordinate(yB + 2 * rIn);
    rightRearD = [
      `M ${roundCoordinate(pR + rOut)} ${cy}`,
      `A ${rOut} ${rOut} 0 0 1 ${pR} ${outerBotY}`,
      `L ${pR} ${innerBotY}`,
      `A ${rIn} ${rIn} 0 0 0 ${roundCoordinate(pR + rIn)} ${cy}`,
      "Z",
    ].join(" ");
  }

  // Exact icon centers and outer anchor edges for leaders
  const leftIconCenter = isFirst
    ? [roundCoordinate(pL - COIL.capOverhang + rCap), roundCoordinate(yT + h / 2)]
    : [roundCoordinate(pL - (rIn + rOut) / 2), roundCoordinate(yB - rOut)];
  const leftOuterX = isFirst ? roundCoordinate(pL - COIL.capOverhang) : roundCoordinate(pL - rOut);

  const rightIconCenter = isLast
    ? [roundCoordinate(pR + COIL.capOverhang - rCap), roundCoordinate(yT + h / 2)]
    : [roundCoordinate(pR + (rIn + rOut) / 2), roundCoordinate(yT + rOut)];
  const rightOuterX = isLast ? roundCoordinate(pR + COIL.capOverhang) : roundCoordinate(pR + rOut);

  return {
    d: cmds.join(" "),
    leftRearD,
    rightRearD,
    leftIconCenter,
    rightIconCenter,
    leftOuterX,
    rightOuterX,
    rOut,
    rIn,
  };
}

export function layoutCoiledPillarRibbon(parameters, measureText, options = {}) {
  const { stages, steps } = parameters;
  const count = stages.length;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const strapTitleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(15.5, typography.title.size),
    lineSpacing: Math.min(20, typography.title.lineSpacing),
  };
  const bayDescStyle = TYPE_SCALE.small;
  const calloutTitleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14.5, typography.title.size),
    lineSpacing: Math.min(19, typography.title.lineSpacing),
  };
  const calloutDescStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  // Group steps by stage preserving source order (first step = left coil, second step = right coil).
  const stepsByStage = new Map(stages.map((s) => [s.name, []]));
  for (const step of steps) {
    stepsByStage.get(step.stage).push(step);
  }

  // 1. Measure pillar width and callout column width.
  const baseBayW = COIL.pillarWidth - COIL.pillarPadX * 2;
  let bayTextW = baseBayW;
  for (const stage of stages) {
    bayTextW = Math.max(
      bayTextW,
      wordFitWidth(stage.name, strapTitleStyle, { maxWidth: baseBayW, wordCap: Infinity, measureText }),
      wordFitWidth(stage.description, bayDescStyle, { maxWidth: baseBayW, wordCap: Infinity, measureText }),
    );
  }
  const pillarWidth = evenCeil(Math.max(COIL.pillarWidth, bayTextW + COIL.pillarPadX * 2));
  const effectiveBayW = pillarWidth - COIL.pillarPadX * 2;

  let calloutWidth = CALLOUT.width;
  for (const step of steps) {
    calloutWidth = Math.max(
      calloutWidth,
      wordFitWidth(step.label, calloutTitleStyle, { maxWidth: CALLOUT.width, wordCap: Infinity, measureText }),
      wordFitWidth(step.description, calloutDescStyle, { maxWidth: CALLOUT.width, wordCap: Infinity, measureText }),
    );
  }
  calloutWidth = evenCeil(calloutWidth);

  // 2. Measure every stage's strap title, pillar bay description, and its two flanking callouts.
  const measuredStages = stages.map((stage, index) => {
    const [leftStep, rightStep] = stepsByStage.get(stage.name);
    const titleBlock = wrapLines(stage.name, {
      style: strapTitleStyle,
      maxWidth: effectiveBayW,
      wordCap: effectiveBayW,
      measureText,
    });
    const descBlock = wrapLines(stage.description, {
      style: bayDescStyle,
      maxWidth: effectiveBayW,
      wordCap: effectiveBayW,
      measureText,
    });
    const measureStep = (step) => {
      const labelBlock = wrapLines(step.label, {
        style: calloutTitleStyle,
        maxWidth: calloutWidth,
        wordCap: calloutWidth,
        measureText,
      });
      const stepDescBlock = wrapLines(step.description, {
        style: calloutDescStyle,
        maxWidth: calloutWidth,
        wordCap: calloutWidth,
        measureText,
      });
      const height = evenCeil(labelBlock.height + CALLOUT.titleGap + stepDescBlock.height);
      return { step, labelBlock, descBlock: stepDescBlock, height };
    };
    const leftCallout = measureStep(leftStep);
    const rightCallout = measureStep(rightStep);
    const neededBayH = evenCeil(Math.max(COIL.minBayHeight, descBlock.height + COIL.bayPadTop + COIL.bayPadBottom));
    return {
      index,
      stage,
      titleBlock,
      descBlock,
      leftCallout,
      rightCallout,
      neededBayH,
    };
  });

  // 3. Compute uniform vertical pitch between straps so pillar bays AND flanking callouts clear cleanly.
  const rOut = COIL.loopInnerR + COIL.strapHeight;
  const maxBayH = Math.max(...measuredStages.map((s) => s.neededBayH));
  const maxCalloutH = Math.max(
    ...measuredStages.flatMap((s) => [s.leftCallout.height, s.rightCallout.height]),
  );
  // Between Stage 0 left cap (y + h/2) and Stage 1 left U-bend (y + pitch + h - rOut), deltaY = pitch + h/2 - rOut.
  // Between Stage N-2 right U-bend (y + rOut) and Stage N-1 right cap (y + pitch + h/2), deltaY = pitch + h/2 - rOut.
  const minPitchForCallouts = evenCeil(maxCalloutH + CALLOUT.rowGap + (rOut - COIL.strapHeight / 2));
  const pitchY = evenCeil(Math.max(COIL.strapHeight + maxBayH, minPitchForCallouts));
  const bayHeight = pitchY - COIL.strapHeight;

  // 4. Horizontal coordinates.
  const padX = evenCeil(CALLOUT.padX + geom.spacing);
  const padY = evenCeil(CALLOUT.padY + geom.spacing);
  const loopProtrusion = rOut;
  const leftCalloutRightX = padX + calloutWidth;
  const pillarLeft = evenCeil(leftCalloutRightX + CALLOUT.leaderLength + loopProtrusion);
  const pillarRight = pillarLeft + pillarWidth;
  const pillarCenterX = roundCoordinate(pillarLeft + pillarWidth / 2);
  const rightCalloutLeftX = evenCeil(pillarRight + loopProtrusion + CALLOUT.leaderLength);
  const width = evenCeil(rightCalloutLeftX + calloutWidth + padX);

  // 5. Vertical coordinates: ensure Stage 0's left callout clears top padding even if taller than pillarTopCap.
  const firstCalloutTopOffset = Math.max(0, measuredStages[0].leftCallout.height / 2 - (COIL.pillarTopCap + COIL.strapHeight / 2));
  const pillarTop = evenCeil(padY + firstCalloutTopOffset);
  const firstStrapTop = pillarTop + COIL.pillarTopCap;

  const stageItems = measuredStages.map((item, index) => {
    const isFirst = index === 0;
    const isLast = index === count - 1;
    const strapTop = firstStrapTop + index * pitchY;
    const strapCenterY = roundCoordinate(strapTop + COIL.strapHeight / 2);
    const ribbon = buildStageRibbonPaths(pillarLeft, pillarRight, strapTop, isFirst, isLast);

    // Center the pillar description cleanly in the bay below this strap.
    const bayTop = strapTop + COIL.strapHeight;
    const bayDescY = roundCoordinate(bayTop + Math.max(COIL.bayPadTop, (bayHeight - item.descBlock.height) / 2));

    // Align flanking callouts vertically to their respective coil icon centers.
    const leftAnchorY = ribbon.leftIconCenter[1];
    const leftTopY = roundCoordinate(leftAnchorY - item.leftCallout.height / 2);
    const rightAnchorY = ribbon.rightIconCenter[1];
    const rightTopY = roundCoordinate(rightAnchorY - item.rightCallout.height / 2);

    return {
      ...item,
      isFirst,
      isLast,
      strapTop,
      strapCenterY,
      ribbon,
      bayTop,
      bayDescY,
      leftAnchorY,
      leftTopY,
      rightAnchorY,
      rightTopY,
    };
  });

  const lastItem = stageItems[stageItems.length - 1];
  const lastBayBottom = lastItem.bayTop + Math.max(lastItem.neededBayH, lastItem.descBlock.height + COIL.bayPadTop + COIL.pillarBottomPad);
  const lastRightCalloutBottom = lastItem.rightTopY + lastItem.rightCallout.height;
  const pillarBottom = evenCeil(lastBayBottom);
  const height = evenCeil(Math.max(pillarBottom, lastRightCalloutBottom) + padY);

  return {
    width,
    height,
    pillarLeft,
    pillarRight,
    pillarCenterX,
    pillarWidth,
    pillarTop,
    pillarBottom,
    pillarHeight: pillarBottom - pillarTop,
    leftCalloutRightX,
    rightCalloutLeftX,
    markerR,
    stageItems,
  };
}

export function CoiledPillarRibbonBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const stageColors = seriesColors(layout.stageItems.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  // Architectural dark monolith pillar
  const pillarFill = isDark ? mixHex(colors.surface, colors.strong, 0.14) : mixHex(colors.strong, colors.body, 0.25);
  const pillarEdge = isDark ? colors.edge : mixHex(pillarFill, "#000000", 0.25);
  const pillarLit = mixHex(pillarFill, "#ffffff", isDark ? 0.06 : 0.08);
  const pillarInk = textOn(pillarFill);
  const pillarGradId = scopedId("pillar-grad", [pillarFill, layout.pillarLeft, layout.pillarRight]);
  const pillarClipId = scopedId("pillar-clip", [layout.pillarLeft, layout.pillarTop, layout.pillarWidth, layout.pillarHeight]);

  return (
    <g className="process-coiled-pillar-ribbon">
      <defs>
        <linearGradient
          id={pillarGradId}
          x1={layout.pillarLeft}
          y1="0"
          x2={layout.pillarRight}
          y2="0"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={pillarEdge} />
          <stop offset="12%" stopColor={pillarFill} />
          <stop offset="50%" stopColor={pillarLit} />
          <stop offset="88%" stopColor={pillarFill} />
          <stop offset="100%" stopColor={pillarEdge} />
        </linearGradient>

        <clipPath id={pillarClipId}>
          <rect
            x={layout.pillarLeft}
            y={layout.pillarTop}
            width={layout.pillarWidth}
            height={layout.pillarHeight}
            rx={COIL.pillarRadius}
          />
        </clipPath>

        {layout.stageItems.map((item, index) => {
          const base = stageColors[index];
          const topLit = mixHex(base, "#ffffff", isDark ? 0.14 : 0.18);
          const botShade = mixHex(base, colors.strong, isDark ? 0.24 : 0.16);
          const strapGradId = scopedId("strap-grad", [index, base, item.strapTop, isDark ? 1 : 0]);
          const shadowGradId = scopedId("strap-shadow", [index, item.strapTop]);
          const leftFoldGradId = scopedId("left-fold", [index, layout.pillarLeft]);
          const rightFoldGradId = scopedId("right-fold", [index, layout.pillarRight]);
          return (
            <React.Fragment key={`defs-${index}`}>
              <linearGradient
                id={strapGradId}
                x1="0"
                y1={item.strapTop}
                x2="0"
                y2={item.strapTop + COIL.strapHeight}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={topLit} />
                <stop offset="48%" stopColor={base} />
                <stop offset="100%" stopColor={botShade} />
              </linearGradient>
              <linearGradient
                id={shadowGradId}
                x1="0"
                y1={item.strapTop + COIL.strapHeight}
                x2="0"
                y2={item.strapTop + COIL.strapHeight + 16}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#000000" stopOpacity={isDark ? 0.36 : 0.3} />
                <stop offset="100%" stopColor="#000000" stopOpacity="0" />
              </linearGradient>
              <linearGradient
                id={leftFoldGradId}
                x1={layout.pillarLeft}
                y1="0"
                x2={layout.pillarLeft - item.ribbon.rOut}
                y2="0"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#000000" stopOpacity={isDark ? 0.38 : 0.28} />
                <stop offset="42%" stopColor="#000000" stopOpacity={isDark ? 0.14 : 0.1} />
                <stop offset="100%" stopColor="#000000" stopOpacity="0" />
              </linearGradient>
              <linearGradient
                id={rightFoldGradId}
                x1={layout.pillarRight}
                y1="0"
                x2={layout.pillarRight + item.ribbon.rOut}
                y2="0"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#000000" stopOpacity={isDark ? 0.38 : 0.28} />
                <stop offset="42%" stopColor="#000000" stopOpacity={isDark ? 0.14 : 0.1} />
                <stop offset="100%" stopColor="#000000" stopOpacity="0" />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Central architectural monolith pillar */}
      <g className="coiled-pillar">
        <rect
          x={layout.pillarLeft}
          y={layout.pillarTop}
          width={layout.pillarWidth}
          height={layout.pillarHeight}
          rx={COIL.pillarRadius}
          fill={`url(#${pillarGradId})`}
          stroke={isDark ? colors.edge : "none"}
          strokeWidth={isDark ? LINE_WIDTHS.hairline : 0}
        />

        {/* Layer 2: Crisp drop shadows cast by front straps onto the pillar face */}
        <g clipPath={`url(#${pillarClipId})`}>
          {layout.stageItems.map((item, index) => {
            const shadowGradId = scopedId("strap-shadow", [index, item.strapTop]);
            return (
              <rect
                key={`shadow-${index}`}
                x={layout.pillarLeft}
                y={item.strapTop + COIL.strapHeight}
                width={layout.pillarWidth}
                height={16}
                fill={`url(#${shadowGradId})`}
              />
            );
          })}
        </g>
      </g>

      {/* Layer 3: Stage summary descriptions seated on the dark pillar bays */}
      <g className="coiled-pillar-bays">
        {layout.stageItems.map((item, index) => (
          <g key={`bay-${index}`} opacity={0.88}>
            <TextLines
              textLines={item.descBlock}
              x={layout.pillarCenterX}
              y={item.bayDescY}
              anchor="middle"
              textColor={pillarInk}
            />
          </g>
        ))}
      </g>

      {/* Layer 4: Continuous coiled ribbon straps, U-bends, rear-tuck fold shadows, icons & titles */}
      <g className="coiled-ribbons">
        {layout.stageItems.map((item, index) => {
          const base = stageColors[index];
          const strapGradId = scopedId("strap-grad", [index, base, item.strapTop, isDark ? 1 : 0]);
          const leftFoldGradId = scopedId("left-fold", [index, layout.pillarLeft]);
          const rightFoldGradId = scopedId("right-fold", [index, layout.pillarRight]);
          const ink = textOn(base);

          return (
            <g key={`ribbon-${index}`} className="coiled-ribbon-stage">
              <path d={item.ribbon.d} fill={`url(#${strapGradId})`} />

              {/* Subtle top specular rim across the front strap */}
              <line
                x1={layout.pillarLeft}
                y1={roundCoordinate(item.strapTop + 1)}
                x2={layout.pillarRight}
                y2={roundCoordinate(item.strapTop + 1)}
                stroke="#ffffff"
                strokeOpacity={isDark ? 0.16 : 0.24}
                strokeWidth={1.25}
              />

              {/* Rear U-bend fold shadows where the coil tucks behind the pillar */}
              {item.ribbon.leftRearD ? (
                <path d={item.ribbon.leftRearD} fill={`url(#${leftFoldGradId})`} />
              ) : null}
              {item.ribbon.rightRearD ? (
                <path d={item.ribbon.rightRearD} fill={`url(#${rightFoldGradId})`} />
              ) : null}

              {/* Stage title centered on the front strap */}
              <TextLines
                textLines={item.titleBlock}
                x={layout.pillarCenterX}
                y={roundCoordinate(item.strapCenterY - item.titleBlock.height / 2)}
                anchor="middle"
                textColor={ink}
              />

              {/* Left and right coil icons */}
              <StableIcon
                icon={item.leftCallout.step.icon}
                x={roundCoordinate(item.ribbon.leftIconCenter[0] - COIL.iconSize / 2)}
                y={roundCoordinate(item.ribbon.leftIconCenter[1] - COIL.iconSize / 2)}
                size={COIL.iconSize}
                color={ink}
              />
              <StableIcon
                icon={item.rightCallout.step.icon}
                x={roundCoordinate(item.ribbon.rightIconCenter[0] - COIL.iconSize / 2)}
                y={roundCoordinate(item.ribbon.rightIconCenter[1] - COIL.iconSize / 2)}
                size={COIL.iconSize}
                color={ink}
              />
            </g>
          );
        })}
      </g>

      {/* Layer 5: Flanking left and right callouts tied to each coil turn via quiet leaders */}
      <g className="coiled-callouts">
        {layout.stageItems.map((item, index) => {
          const base = stageColors[index];
          const titleInk = accentShade(base, theme);
          const leaderColor = mixHex(base, colors.line, 0.45);

          const leftLineX1 = roundCoordinate(layout.leftCalloutRightX + CALLOUT.markerGap + layout.markerR);
          const leftLineX2 = roundCoordinate(item.ribbon.leftOuterX - 4);
          const rightLineX1 = roundCoordinate(item.ribbon.rightOuterX + 4);
          const rightLineX2 = roundCoordinate(layout.rightCalloutLeftX - CALLOUT.markerGap - layout.markerR);

          return (
            <g key={`callouts-${index}`}>
              {/* Left callout + leader */}
              <Connector
                x1={leftLineX1}
                y1={item.leftAnchorY}
                x2={leftLineX2}
                y2={item.leftAnchorY}
                color={leaderColor}
                lineWidth={LINE_WIDTHS.hairline}
                dash="dotted"
              />
              <Marker
                x={roundCoordinate(layout.leftCalloutRightX + CALLOUT.markerGap)}
                y={item.leftAnchorY}
                size="sm"
                kind="ring"
                color={base}
                backdrop={colors.surface}
              />
              <TextLines
                textLines={item.leftCallout.labelBlock}
                x={layout.leftCalloutRightX}
                y={item.leftTopY}
                anchor="end"
                textColor={titleInk}
              />
              <TextLines
                textLines={item.leftCallout.descBlock}
                x={layout.leftCalloutRightX}
                y={roundCoordinate(item.leftTopY + item.leftCallout.labelBlock.height + CALLOUT.titleGap)}
                anchor="end"
                textColor={colors.body}
              />

              {/* Right callout + leader */}
              <Connector
                x1={rightLineX1}
                y1={item.rightAnchorY}
                x2={rightLineX2}
                y2={item.rightAnchorY}
                color={leaderColor}
                lineWidth={LINE_WIDTHS.hairline}
                dash="dotted"
              />
              <Marker
                x={roundCoordinate(layout.rightCalloutLeftX - CALLOUT.markerGap)}
                y={item.rightAnchorY}
                size="sm"
                kind="ring"
                color={base}
                backdrop={colors.surface}
              />
              <TextLines
                textLines={item.rightCallout.labelBlock}
                x={layout.rightCalloutLeftX}
                y={item.rightTopY}
                anchor="start"
                textColor={titleInk}
              />
              <TextLines
                textLines={item.rightCallout.descBlock}
                x={layout.rightCalloutLeftX}
                y={roundCoordinate(item.rightTopY + item.rightCallout.labelBlock.height + CALLOUT.titleGap)}
                anchor="start"
                textColor={colors.body}
              />
            </g>
          );
        })}
      </g>
    </g>
  );
}
