import React from "react";
import {
  englishLabels,
  Connector,
  StableIcon,
  LINE_WIDTHS,
  Marker,
  AmountLabel,
  Surface,
  TYPE_SCALE,
  TextLines,
  amountFormatter,
  evenCeil,
  markerExtent,
  measureLines,
  measureAmountLabel,
  mixHex,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  sumAmounts,
  textOn,
  useTheme,
  wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Left input panels, perspective fold zone, and unified multi-stripe arrow shaft.
const LANE = Object.freeze({
  panelMinW: 256,
  panelMaxW: 296,
  panelPadX: 14,
  panelPadY: 11,
  panelGap: 3,
  panelRadius: 10,
  iconSize: 26,
  iconGap: 14,
  titleGap: 3,
  foldWidth: 104,
  shaftHeight: 68,
  stripeGap: 2.5,
  arrowBevel: 28,
  topPad: 10,
  bottomPad: 10,
  noteGap: 14,
});

// Synthesis/context cards above and below the shaft and the right outcome card.
const CARD = Object.freeze({
  contextW: 264,
  outcomeW: 212,
  padX: 14,
  padY: 11,
  titleGap: 4,
  radius: 10,
  shaftMarginX: 16,
  shaftGapY: 28,
  outcomeGapX: 32,
  markerGap: 6,
});

function polyPath(points) {
  return `M${points.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}Z`;
}

// Left input panel path with optional top-left or bottom-left rounded outer corner and flush right fold edge.
function inputPanelPath(x, y, w, h, roundTopLeft, roundBottomLeft, r) {
  const x0 = roundCoordinate(x);
  const x1 = roundCoordinate(x + w);
  const y0 = roundCoordinate(y);
  const y1 = roundCoordinate(y + h);
  const cr = Math.min(r, h / 2);

  const parts = [];
  if (roundTopLeft) {
    parts.push(`M${roundCoordinate(x0 + cr)} ${y0}`);
  } else {
    parts.push(`M${x0} ${y0}`);
  }
  parts.push(`L${x1} ${y0}`);
  parts.push(`L${x1} ${y1}`);
  if (roundBottomLeft) {
    parts.push(`L${roundCoordinate(x0 + cr)} ${y1}`);
    parts.push(`Q${x0} ${y1} ${x0} ${roundCoordinate(y1 - cr)}`);
  } else {
    parts.push(`L${x0} ${y1}`);
  }
  if (roundTopLeft) {
    parts.push(`L${x0} ${roundCoordinate(y0 + cr)}`);
    parts.push(`Q${x0} ${y0} ${roundCoordinate(x0 + cr)} ${y0}`);
  } else {
    parts.push(`L${x0} ${y0}`);
  }
  parts.push("Z");
  return parts.join("");
}

export function layoutPerspectiveConvergingLanes(parameters, measureText, options = {}, localize = englishLabels) {
  const { inputs, process, note, outcome, prefix, suffix } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const count = inputs.length;
  const hasValues = inputs.every((item) => typeof item.value === "number");

  const panelTitleStyle = { ...TYPE_SCALE.title, size: Math.min(14, typography.title.size), lineSpacing: Math.min(19, typography.title.lineSpacing) };
  const panelDescStyle = TYPE_SCALE.small;
  const cardTitleStyle = { ...TYPE_SCALE.title, size: Math.min(13.5, typography.title.size), lineSpacing: Math.min(18, typography.title.lineSpacing) };
  const cardDescStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  const totalValue = hasValues ? sumAmounts(inputs.map((i) => i.value)) : count;
  const formatValue = hasValues
    ? amountFormatter([...inputs.map((i) => i.value), totalValue], { prefix: prefix ?? "", suffix: suffix ?? "" }, localize.language)
    : null;

  // 1. Measure left input panels at a shared uniform width and height.
  const valuePills = inputs.map((item) => (hasValues ? measureAmountLabel(formatValue(item.value), measureText) : null));
  const panelRightChrome = LANE.iconGap + LANE.iconSize + LANE.panelPadX;
  const naturalPanelW = Math.max(
    LANE.panelMinW,
    ...inputs.map((item, idx) => {
      const pillW = valuePills[idx] ? valuePills[idx].width + 8 : 0;
      const titleW = measureText(item.title, panelTitleStyle) + pillW;
      const descW = measureText(item.description, panelDescStyle);
      return Math.ceil(LANE.panelPadX + Math.max(titleW, Math.min(descW, LANE.panelMaxW - LANE.panelPadX - panelRightChrome)) + panelRightChrome);
    }),
  );
  const requiredPanelW = Math.max(...inputs.map((input, index) => {
    const pillWidth = valuePills[index] ? valuePills[index].width + 8 : 0;
    const titleWidth = wordFitWidth(input.title, panelTitleStyle, { maxWidth: 84, wordCap: Infinity, measureText });
    const descriptionWidth = wordFitWidth(input.description, panelDescStyle, { maxWidth: 0, wordCap: Infinity, measureText });
    return LANE.panelPadX + panelRightChrome + Math.max(titleWidth + pillWidth, descriptionWidth);
  }));
  const panelW = evenCeil(Math.max(Math.min(LANE.panelMaxW, naturalPanelW), requiredPanelW));
  const panelTextW = panelW - LANE.panelPadX - panelRightChrome;

  const measuredInputs = inputs.map((item, index) => {
    const pill = valuePills[index];
    const titleMaxW = pill ? Math.max(84, panelTextW - pill.width - 8) : panelTextW;
    const titleBlock = wrapLines(item.title, { style: panelTitleStyle, maxWidth: titleMaxW, measureText });
    const descBlock = wrapLines(item.description, { style: panelDescStyle, maxWidth: panelTextW, measureText });
    const headerH = Math.max(titleBlock.height, pill ? pill.height : 0);
    const height = evenCeil(Math.max(LANE.iconSize + LANE.panelPadY * 2, LANE.panelPadY * 2 + headerH + LANE.titleGap + descBlock.height));
    return { index, item, pill, titleBlock, descBlock, headerH, height };
  });

  const panelH = Math.max(...measuredInputs.map((m) => m.height));
  const stackH = count * panelH + (count - 1) * LANE.panelGap;

  // 2. Measure process (above shaft), optional note (below shaft), and right outcome card.
  const measureContextCard = (card, minCardWidth, totalPill = null) => {
    const titleWidth = wordFitWidth(card.title, cardTitleStyle, { maxWidth: 0, wordCap: Infinity, measureText });
    const descriptionWidth = wordFitWidth(card.description, cardDescStyle, { maxWidth: 0, wordCap: Infinity, measureText });
    const pillWidth = totalPill ? totalPill.width + 8 : 0;
    const cardW = evenCeil(Math.max(minCardWidth, CARD.padX * 2 + Math.max(titleWidth + pillWidth, descriptionWidth)));
    const textW = cardW - CARD.padX * 2;
    const titleMaxW = totalPill ? Math.max(84, textW - totalPill.width - 8) : textW;
    const titleBlock = wrapLines(card.title, { style: cardTitleStyle, maxWidth: titleMaxW, measureText });
    const descBlock = wrapLines(card.description, { style: cardDescStyle, maxWidth: textW, measureText });
    const headerH = Math.max(titleBlock.height, totalPill ? totalPill.height : 0);
    const height = evenCeil(CARD.padY * 2 + headerH + CARD.titleGap + descBlock.height);
    return { card, titleBlock, descBlock, pill: totalPill, headerH, width: cardW, height };
  };

  const processCard = measureContextCard(process, CARD.contextW);
  const noteCard = note ? measureContextCard(note, CARD.contextW) : null;
  const outcomeTotalPill = hasValues ? measureAmountLabel(formatValue(totalValue), measureText) : null;
  const outcomeCard = measureContextCard(outcome, CARD.outcomeW, outcomeTotalPill);

  // 3. Horizontal layout: left panels -> perspective fold -> multi-stripe shaft + beveled tip -> outcome card.
  const leftX = 2;
  const foldX = leftX + panelW;
  const foldW = LANE.foldWidth + geom.spacing * 4;
  const shaftX = foldX + foldW;
  const shaftRunW = Math.max(processCard.width, noteCard?.width ?? 0) + CARD.shaftMarginX * 2;
  const bevelStartX = shaftX + shaftRunW;
  const tipX = bevelStartX + LANE.arrowBevel;
  const outcomeX = evenCeil(tipX + CARD.outcomeGapX + geom.spacing * 4);
  const width = evenCeil(outcomeX + outcomeCard.width + 2);

  // 4. Vertical layout centered on cy so stack, shaft, and upper/lower context cards never clip or overlap.
  const halfStack = stackH / 2;
  const halfShaft = LANE.shaftHeight / 2;
  const topReach = Math.max(halfStack, halfShaft + CARD.shaftGapY + processCard.height, outcomeCard.height / 2);
  const botReach = Math.max(halfStack, noteCard ? halfShaft + CARD.shaftGapY + noteCard.height : halfShaft, outcomeCard.height / 2);

  const cy = evenCeil(LANE.topPad + topReach);
  const stackTop = roundCoordinate(cy - halfStack);
  const shaftTop = roundCoordinate(cy - halfShaft);
  const shaftBot = roundCoordinate(cy + halfShaft);

  const noteText = hasValues ? localize("Arrow stripe widths proportional to value") : localize("Schematic shape");
  const footerNote = measureLines([noteText], { style: TYPE_SCALE.small, measureText });
  const contentBottom = evenCeil(cy + botReach);
  const footerTop = evenCeil(contentBottom + LANE.noteGap);
  const height = evenCeil(footerTop + footerNote.height + LANE.bottomPad);

  // 5. Compute exact stripe y-spans inside the unified shaft and build fold trapezoids + beveled arrow stripes.
  const totalGapH = (count - 1) * LANE.stripeGap;
  const usableShaftH = LANE.shaftHeight - totalGapH;
  const shares = inputs.map((item) => (hasValues ? item.value / totalValue : 1 / count));

  const bevelXAt = (y) => tipX - LANE.arrowBevel * Math.min(1, Math.abs(y - cy) / halfShaft);

  let cursorY = shaftTop;
  const lanes = measuredInputs.map((m, index) => {
    const yLTop = roundCoordinate(stackTop + index * (panelH + LANE.panelGap));
    const yLBot = roundCoordinate(yLTop + panelH);
    const yLMid = (yLTop + yLBot) / 2;

    const stripeH = index === count - 1 ? shaftBot - cursorY : roundCoordinate(usableShaftH * shares[index]);
    const yRTop = roundCoordinate(cursorY);
    const yRBot = roundCoordinate(cursorY + stripeH);
    const yRMid = (yRTop + yRBot) / 2;
    cursorY = yRBot + LANE.stripeGap;

    const slope = Math.abs(yRMid - yLMid) / foldW;

    const panelD = inputPanelPath(leftX, yLTop, panelW, panelH, index === 0, index === count - 1, LANE.panelRadius);
    const foldD = polyPath([
      [foldX, yLTop],
      [shaftX, yRTop],
      [shaftX, yRBot],
      [foldX, yLBot],
    ]);

    // Build beveled arrow stripe: include exact apex vertex (tipX, cy) whenever this stripe straddles cy.
    const arrowPts = [
      [shaftX, yRTop],
      [bevelXAt(yRTop), yRTop],
    ];
    if (yRTop < cy && yRBot > cy) {
      arrowPts.push([tipX, cy]);
    }
    arrowPts.push([bevelXAt(yRBot), yRBot]);
    arrowPts.push([shaftX, yRBot]);
    const arrowD = polyPath(arrowPts);

    return {
      ...m,
      yLTop,
      yLBot,
      yRTop,
      yRBot,
      slope,
      panelD,
      foldD,
      arrowD,
    };
  });

  // 6. Position upper process card, optional lower note card, and right outcome card with connectors.
  const contextCenterX = roundCoordinate(shaftX + shaftRunW / 2);

  const processLayout = {
    ...processCard,
    x: roundCoordinate(contextCenterX - processCard.width / 2),
    y: roundCoordinate(shaftTop - CARD.shaftGapY - processCard.height),
    stemX: contextCenterX,
    markerY: roundCoordinate(shaftTop - CARD.markerGap - markerR),
    stemY1: roundCoordinate(shaftTop - CARD.shaftGapY + 2),
    stemY2: roundCoordinate(shaftTop - CARD.markerGap - markerR * 2),
  };

  const noteLayout = noteCard
    ? {
        ...noteCard,
        x: roundCoordinate(contextCenterX - noteCard.width / 2),
        y: roundCoordinate(shaftBot + CARD.shaftGapY),
        stemX: contextCenterX,
        markerY: roundCoordinate(shaftBot + CARD.markerGap + markerR),
        stemY1: roundCoordinate(shaftBot + CARD.markerGap + markerR * 2),
        stemY2: roundCoordinate(shaftBot + CARD.shaftGapY - 2),
      }
    : null;

  const outcomeLayout = {
    ...outcomeCard,
    x: outcomeX,
    y: roundCoordinate(cy - outcomeCard.height / 2),
    markerX: roundCoordinate(tipX + CARD.markerGap + markerR),
    leaderX1: roundCoordinate(tipX + CARD.markerGap + markerR * 2),
    leaderX2: roundCoordinate(outcomeX - 2),
  };

  return {
    width,
    height,
    leftX,
    foldX,
    shaftX,
    tipX,
    cy,
    panelW,
    panelH,
    lanes,
    process: processLayout,
    note: noteLayout,
    outcome: outcomeLayout,
    footerNote,
    footerTop,
  };
}

export function PerspectiveConvergingLanesBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const laneColors = seriesColors(layout.lanes.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });
  const primaryColor = laneColors[0];

  return (
    <g className="process-perspective-converging-lanes">
      <defs>
        {layout.lanes.map((lane) => {
          const color = laneColors[lane.index];
          const panelGradId = scopedId("pcl-pan", [lane.index, color, layout.leftX, layout.foldX, isDark ? 1 : 0]);
          const foldGradId = scopedId("pcl-fld", [lane.index, color, layout.foldX, layout.shaftX, isDark ? 1 : 0]);
          const shaftGradId = scopedId("pcl-shf", [lane.index, color, layout.shaftX, layout.tipX, isDark ? 1 : 0]);

          const panelLeft = mixHex(color, "#ffffff", isDark ? 0.06 : 0.1);
          const panelRight = mixHex(color, colors.strong, isDark ? 0.12 : 0.06);

          // Steeper outer folds receive deeper perspective shading, just like angled origami facets.
          const depthBoost = Math.min(0.16, lane.slope * 0.12);
          const foldNear = mixHex(color, colors.strong, (isDark ? 0.36 : 0.28) + depthBoost);
          const foldFar = mixHex(color, colors.strong, (isDark ? 0.22 : 0.16) + depthBoost * 0.5);

          const shaftTip = mixHex(color, "#ffffff", isDark ? 0.08 : 0.12);

          return (
            <React.Fragment key={`grads-${lane.index}`}>
              <linearGradient
                id={panelGradId}
                x1={layout.leftX}
                y1="0"
                x2={layout.foldX}
                y2="0"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={panelLeft} />
                <stop offset="100%" stopColor={panelRight} />
              </linearGradient>
              <linearGradient
                id={foldGradId}
                x1={layout.foldX}
                y1="0"
                x2={layout.shaftX}
                y2="0"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={foldNear} />
                <stop offset="100%" stopColor={foldFar} />
              </linearGradient>
              <linearGradient
                id={shaftGradId}
                x1={layout.shaftX}
                y1="0"
                x2={layout.tipX}
                y2="0"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={color} />
                <stop offset="100%" stopColor={shaftTip} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Stacked left input panels, angle-shaded perspective folds, and unified multi-stripe arrow */}
      {layout.lanes.map((lane) => {
        const color = laneColors[lane.index];
        const ink = textOn(color);
        const panelGradId = scopedId("pcl-pan", [lane.index, color, layout.leftX, layout.foldX, isDark ? 1 : 0]);
        const foldGradId = scopedId("pcl-fld", [lane.index, color, layout.foldX, layout.shaftX, isDark ? 1 : 0]);
        const shaftGradId = scopedId("pcl-shf", [lane.index, color, layout.shaftX, layout.tipX, isDark ? 1 : 0]);
        const creaseHighlight = mixHex(color, "#ffffff", 0.45);

        const contentH = lane.headerH + LANE.titleGap + lane.descBlock.height;
        const headerY = roundCoordinate(lane.yLTop + (layout.panelH - contentH) / 2);
        const textX = roundCoordinate(layout.leftX + LANE.panelPadX);
        const titleY = roundCoordinate(headerY + (lane.headerH - lane.titleBlock.height) / 2);
        const descY = roundCoordinate(headerY + lane.headerH + LANE.titleGap);
        const iconX = roundCoordinate(layout.foldX - LANE.panelPadX - LANE.iconSize);
        const iconY = roundCoordinate(lane.yLTop + (layout.panelH - LANE.iconSize) / 2);

        return (
          <g key={`lane-${lane.index}`} className="converging-lane">
            <path d={lane.panelD} fill={`url(#${panelGradId})`} />
            <path d={lane.foldD} fill={`url(#${foldGradId})`} />
            <path d={lane.arrowD} fill={`url(#${shaftGradId})`} />

            {/* Crisp vertical fold crease highlights */}
            <line
              x1={layout.foldX}
              y1={lane.yLTop}
              x2={layout.foldX}
              y2={lane.yLBot}
              stroke={creaseHighlight}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeOpacity={0.5}
            />
            <line
              x1={layout.shaftX}
              y1={lane.yRTop}
              x2={layout.shaftX}
              y2={lane.yRBot}
              stroke={creaseHighlight}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeOpacity={0.38}
            />

            {/* Input panel content: title, optional value pill, description, and right-anchored icon */}
            <TextLines textLines={lane.titleBlock} x={textX} y={titleY} textColor={ink} />
            {lane.pill ? (
              <AmountLabel
                label={lane.pill}
                x={roundCoordinate(iconX - LANE.iconGap - lane.pill.width)}
                y={roundCoordinate(headerY + (lane.headerH - lane.pill.height) / 2)}
                color={color}
                variant="outline"
                backdrop={color}
              />
            ) : null}
            <TextLines textLines={lane.descBlock} x={textX} y={descY} textColor={ink} opacity={0.9} />
            <StableIcon icon={lane.item.icon} x={iconX} y={iconY} size={LANE.iconSize} color={ink} />
          </g>
        );
      })}

      {/* Layer 2: Upper synthesis/process card linked to the narrow shaft */}
      <g className="converging-process-card">
        <Connector
          x1={layout.process.stemX}
          y1={layout.process.stemY1}
          x2={layout.process.stemX}
          y2={layout.process.stemY2}
          color={colors.line}
          lineWidth={LINE_WIDTHS.hairline}
          dash="dotted"
        />
        <Marker x={layout.process.stemX} y={layout.process.markerY} size="sm" kind="ring" color={primaryColor} backdrop={colors.surface} />
        <Surface
          x={layout.process.x}
          y={layout.process.y}
          width={layout.process.width}
          height={layout.process.height}
          fill={colors.surface}
          border={colors.edge}
          borderWidth={LINE_WIDTHS.hairline}
          radius={CARD.radius}
          lift={false}
          finish="flat"
        />
        <TextLines
          textLines={layout.process.titleBlock}
          x={roundCoordinate(layout.process.x + CARD.padX)}
          y={roundCoordinate(layout.process.y + CARD.padY)}
          textColor={colors.strong}
        />
        <TextLines
          textLines={layout.process.descBlock}
          x={roundCoordinate(layout.process.x + CARD.padX)}
          y={roundCoordinate(layout.process.y + CARD.padY + layout.process.titleBlock.height + CARD.titleGap)}
          textColor={colors.body}
        />
      </g>

      {/* Layer 3: Optional lower context note card linked to the narrow shaft */}
      {layout.note ? (
        <g className="converging-note-card">
          <Connector
            x1={layout.note.stemX}
            y1={layout.note.stemY1}
            x2={layout.note.stemX}
            y2={layout.note.stemY2}
            color={colors.line}
            lineWidth={LINE_WIDTHS.hairline}
            dash="dotted"
          />
          <Marker x={layout.note.stemX} y={layout.note.markerY} size="sm" kind="ring" color={laneColors.at(-1)} backdrop={colors.surface} />
          <Surface
            x={layout.note.x}
            y={layout.note.y}
            width={layout.note.width}
            height={layout.note.height}
            fill={colors.surface}
            border={colors.edge}
            borderWidth={LINE_WIDTHS.hairline}
            radius={CARD.radius}
            lift={false}
            finish="flat"
          />
          <TextLines
            textLines={layout.note.titleBlock}
            x={roundCoordinate(layout.note.x + CARD.padX)}
            y={roundCoordinate(layout.note.y + CARD.padY)}
            textColor={colors.strong}
          />
          <TextLines
            textLines={layout.note.descBlock}
            x={roundCoordinate(layout.note.x + CARD.padX)}
            y={roundCoordinate(layout.note.y + CARD.padY + layout.note.titleBlock.height + CARD.titleGap)}
            textColor={colors.body}
          />
        </g>
      ) : null}

      {/* Layer 4: Right outcome card anchored directly at the multi-stripe arrow tip */}
      <g className="converging-outcome-card">
        <Marker x={layout.outcome.markerX} y={layout.cy} size="sm" kind="ring" color={primaryColor} backdrop={colors.surface} />
        <Connector
          x1={layout.outcome.leaderX1}
          y1={layout.cy}
          x2={layout.outcome.leaderX2}
          y2={layout.cy}
          color={colors.line}
          lineWidth={LINE_WIDTHS.hairline}
          dash="dotted"
        />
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
          y={roundCoordinate(layout.outcome.y + CARD.padY + (layout.outcome.headerH - layout.outcome.titleBlock.height) / 2)}
          textColor={colors.strong}
        />
        {layout.outcome.pill ? (
          <AmountLabel
            label={layout.outcome.pill}
            x={roundCoordinate(layout.outcome.x + layout.outcome.width - CARD.padX - layout.outcome.pill.width)}
            y={roundCoordinate(layout.outcome.y + CARD.padY + (layout.outcome.headerH - layout.outcome.pill.height) / 2)}
            color={primaryColor}
            variant="tint"
          />
        ) : null}
        <TextLines
          textLines={layout.outcome.descBlock}
          x={roundCoordinate(layout.outcome.x + CARD.padX)}
          y={roundCoordinate(layout.outcome.y + CARD.padY + layout.outcome.headerH + CARD.titleGap)}
          textColor={colors.body}
        />
      </g>

      {/* Proportional / schematic encoding note */}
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
