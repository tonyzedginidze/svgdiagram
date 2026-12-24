import React from "react";
import {
  englishLabels,
  AmountLabel,
  Badge,
  Connector,
  LINE_WIDTHS,
  Marker,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  amountFormatter,
  badgeDimensions,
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
  useTheme,
  wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// 3D perspective cone and elliptical disc proportions.
const CONE = Object.freeze({
  minRy: 22,
  maxRy: 124,
  discAspect: 0.34,
  minThickness: 4,
  maxThickness: 11,
  minPitch: 92,
  apexLead: 74,
  topPad: 8,
  bottomPad: 10,
  noteGap: 14,
});

// Stage callout cards and left/right anchor cards.
const CARD = Object.freeze({
  stageMinW: 176,
  stageMaxW: 212,
  anchorW: 168,
  padX: 12,
  padY: 10,
  headerGap: 8,
  titleGap: 4,
  radius: 10,
  minHorizGap: 14,
  stemGap: 30,
  anchorLeaderGap: 26,
  markerGap: 6,
});

// Swept 3D extruded left rim of an elliptical disc of thickness t centered at (cx, cy).
function discRimPath(cx, cy, rx, ry, t) {
  const xFront = roundCoordinate(cx);
  const xBack = roundCoordinate(cx - t);
  const yTop = roundCoordinate(cy - ry);
  const yBot = roundCoordinate(cy + ry);
  const rrx = roundCoordinate(rx);
  const rry = roundCoordinate(ry);
  return [
    `M${xFront} ${yTop}`,
    `L${xBack} ${yTop}`,
    `A${rrx} ${rry} 0 0 0 ${xBack} ${yBot}`,
    `L${xFront} ${yBot}`,
    `A${rrx} ${rry} 0 0 1 ${xFront} ${yTop}`,
    "Z",
  ].join("");
}

function frustumPath(x1, y1Top, y1Bot, x2, y2Top, y2Bot) {
  return [
    `M${roundCoordinate(x1)} ${roundCoordinate(y1Top)}`,
    `L${roundCoordinate(x2)} ${roundCoordinate(y2Top)}`,
    `L${roundCoordinate(x2)} ${roundCoordinate(y2Bot)}`,
    `L${roundCoordinate(x1)} ${roundCoordinate(y1Bot)}`,
    "Z",
  ].join("");
}

export function layoutHorizontalConeDiscs(parameters, measureText, options = {}, localize = englishLabels) {
  const { subject, outcome, stages, prefix, suffix } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const count = stages.length;
  const hasValues = stages.every((s) => typeof s.value === "number");

  const cardTitleStyle = { ...TYPE_SCALE.title, size: Math.min(13.5, typography.title.size), lineSpacing: Math.min(18, typography.title.lineSpacing) };
  const cardDescStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");
  const badgeBox = badgeDimensions("sm").badgeSize;

  const formatValue = hasValues ? amountFormatter(stages.map((s) => s.value), { prefix: prefix ?? "", suffix: suffix ?? "" }, localize.language) : null;

  // 1. Measure stage callout cards at a shared uniform width so alternating top/bottom rows never collide.
  const measuredStages = stages.map((stage, index) => {
    const valueText = hasValues ? formatValue(stage.value) : null;
    const pill = valueText ? measureAmountLabel(valueText, measureText) : null;
    const titleW = measureText(stage.title, cardTitleStyle);
    const headerNeedW = badgeBox + CARD.headerGap + titleW + (pill ? 6 + pill.width : 0);
    return { index, stage, pill, headerNeedW };
  });

  const stageCardW = evenCeil(Math.max(CARD.stageMinW, ...measuredStages.map(({ stage, pill, headerNeedW }) => {
    const titleWidth = wordFitWidth(stage.title, cardTitleStyle, { maxWidth: 64, wordCap: Infinity, measureText });
    const descriptionWidth = wordFitWidth(stage.description, cardDescStyle, { maxWidth: 0, wordCap: Infinity, measureText });
    const headerChrome = badgeBox + CARD.headerGap + (pill ? pill.width + 6 : 0);
    return CARD.padX * 2 + Math.max(Math.min(headerNeedW, CARD.stageMaxW - CARD.padX * 2), titleWidth + headerChrome, descriptionWidth);
  })));
  const stageTextW = stageCardW - CARD.padX * 2;

  const stageCards = measuredStages.map((item) => {
    const headerRightW = item.pill ? item.pill.width + 6 : 0;
    const titleMaxW = Math.max(64, stageTextW - badgeBox - CARD.headerGap - headerRightW);
    const titleBlock = wrapLines(item.stage.title, { style: cardTitleStyle, maxWidth: titleMaxW, measureText });
    const descBlock = wrapLines(item.stage.description, { style: cardDescStyle, maxWidth: stageTextW, measureText });
    const headerH = Math.max(badgeBox, titleBlock.height, item.pill ? item.pill.height : 0);
    const cardHeight = evenCeil(CARD.padY * 2 + headerH + CARD.titleGap + descBlock.height);
    return {
      ...item,
      titleBlock,
      descBlock,
      headerH,
      cardHeight,
      side: item.index % 2 === 1 ? "top" : "bottom",
    };
  });

  // 2. Measure left subject anchor card and right outcome anchor card.
  const anchorTextW = Math.max(CARD.anchorW - CARD.padX * 2, ...[subject, outcome].map(anchor => Math.max(
    wordFitWidth(anchor.title, cardTitleStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
    wordFitWidth(anchor.description, cardDescStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
  )));
  const anchorWidth = evenCeil(anchorTextW + CARD.padX * 2);
  const measureAnchor = (anchor) => {
    const titleBlock = wrapLines(anchor.title, { style: cardTitleStyle, maxWidth: anchorTextW, measureText });
    const descBlock = wrapLines(anchor.description, { style: cardDescStyle, maxWidth: anchorTextW, measureText });
    const height = evenCeil(CARD.padY * 2 + titleBlock.height + CARD.titleGap + descBlock.height);
    return { anchor, titleBlock, descBlock, width: anchorWidth, height };
  };
  const subjectCard = measureAnchor(subject);
  const outcomeCard = measureAnchor(outcome);

  // 3. Derive disc radii (exact area-proportional when values are supplied; linear perspective otherwise).
  const maxValue = hasValues ? stages.at(-1).value : 1;
  const discRadii = stages.map((stage, index) => {
    if (hasValues) {
      return roundCoordinate(CONE.maxRy * Math.sqrt(stage.value / maxValue));
    }
    const t = count === 1 ? 1 : index / (count - 1);
    return roundCoordinate(CONE.minRy + (CONE.maxRy - CONE.minRy) * t);
  });

  // 4. Horizontal spacing: 2 * discPitch >= stageCardW + minHorizGap guarantees same-side cards never collide.
  const discPitch = evenCeil(Math.max(CONE.minPitch + geom.spacing * 4, (stageCardW + CARD.minHorizGap + geom.spacing * 4) / 2));
  const leftCardX = 2;
  const apexX = evenCeil(leftCardX + subjectCard.width + CARD.anchorLeaderGap);
  const firstDiscX = evenCeil(apexX + CONE.apexLead);

  const discSpecs = stageCards.map((card, index) => {
    const x = firstDiscX + index * discPitch;
    const ry = discRadii[index];
    const rx = roundCoordinate(ry * CONE.discAspect);
    const thickness = roundCoordinate(Math.max(CONE.minThickness, Math.min(CONE.maxThickness, ry * 0.085)));
    return { ...card, x, rx, ry, thickness };
  });

  const lastDisc = discSpecs.at(-1);
  const coneRightX = lastDisc.x + lastDisc.rx;
  const outcomeX = evenCeil(coneRightX + CARD.anchorLeaderGap + 4);

  // Check if the rightmost top/bottom card extends slightly past outcomeX? Keep outcome card cleanly clear of all discs & cards!
  const maxStageCardRight = Math.max(...discSpecs.map((d) => roundCoordinate(d.x + stageCardW / 2)));
  const finalOutcomeX = evenCeil(Math.max(outcomeX, coneRightX + CARD.anchorLeaderGap));
  const width = evenCeil(Math.max(finalOutcomeX + outcomeCard.width, maxStageCardRight) + 2);

  // Helper: upper/lower cone envelope half-height at any horizontal coordinate x.
  const envelopeHalfHAt = (qx) => {
    if (qx <= apexX) return 0;
    if (qx <= discSpecs[0].x - discSpecs[0].thickness) {
      const frac = (qx - apexX) / Math.max(1, discSpecs[0].x - discSpecs[0].thickness - apexX);
      return discSpecs[0].ry * frac;
    }
    for (let i = 0; i < discSpecs.length; i += 1) {
      const d = discSpecs[i];
      if (qx >= d.x - d.thickness - d.rx && qx <= d.x + d.rx) {
        return d.ry;
      }
      if (i < discSpecs.length - 1) {
        const next = discSpecs[i + 1];
        if (qx > d.x && qx < next.x - next.thickness) {
          const frac = (qx - d.x) / Math.max(1, next.x - next.thickness - d.x);
          return d.ry + (next.ry - d.ry) * frac;
        }
      }
    }
    return lastDisc.ry;
  };

  // 5. Place alternating above/below stage cards clearing the sloping cone silhouette over each card's full width.
  const preliminaryCards = discSpecs.map((d) => {
    // Center card horizontally on its disc, clamped cleanly within [leftCardX, width - stageCardW - 2].
    const cardX = roundCoordinate(Math.max(leftCardX, Math.min(width - stageCardW - 2, d.x - stageCardW / 2)));
    const cardRight = cardX + stageCardW;
    // Check cone clearance at left, center, and right of the card so the rising cone never touches a card corner.
    const clearHalfH = Math.max(
      d.ry,
      envelopeHalfHAt(cardX),
      envelopeHalfHAt(d.x),
      envelopeHalfHAt(cardRight),
    );
    const offsetFromAxis = evenCeil(clearHalfH + CARD.stemGap + geom.spacing * 2);
    return { ...d, cardX, offsetFromAxis };
  });

  const maxTopReach = Math.max(
    CONE.maxRy,
    subjectCard.height / 2,
    outcomeCard.height / 2,
    ...preliminaryCards.filter((c) => c.side === "top").map((c) => c.offsetFromAxis + c.cardHeight),
  );
  const maxBotReach = Math.max(
    CONE.maxRy,
    subjectCard.height / 2,
    outcomeCard.height / 2,
    ...preliminaryCards.filter((c) => c.side === "bottom").map((c) => c.offsetFromAxis + c.cardHeight),
  );

  const cy = evenCeil(CONE.topPad + maxTopReach);
  const noteText = hasValues ? localize("Disc area proportional to value") : localize("Schematic shape");
  const noteBlock = measureLines([noteText], { style: TYPE_SCALE.small, measureText });
  const contentBottom = evenCeil(cy + maxBotReach);
  const noteTop = evenCeil(contentBottom + CONE.noteGap);
  const height = evenCeil(noteTop + noteBlock.height + CONE.bottomPad);

  // 6. Finalize disc paths, frustum segments, and vertical connectors.
  const discs = preliminaryCards.map((d) => {
    const isTop = d.side === "top";
    const cardY = isTop ? roundCoordinate(cy - d.offsetFromAxis - d.cardHeight) : roundCoordinate(cy + d.offsetFromAxis);
    const rimEdgeY = isTop ? roundCoordinate(cy - d.ry) : roundCoordinate(cy + d.ry);
    const markerY = isTop ? roundCoordinate(rimEdgeY - CARD.markerGap - markerR) : roundCoordinate(rimEdgeY + CARD.markerGap + markerR);
    const stemY1 = isTop ? roundCoordinate(cardY + d.cardHeight + 2) : roundCoordinate(markerY + markerR);
    const stemY2 = isTop ? roundCoordinate(markerY - markerR) : roundCoordinate(cardY - 2);
    return {
      ...d,
      cardY,
      markerY,
      stemY1,
      stemY2,
      rimD: discRimPath(d.x, cy, d.rx, d.ry, d.thickness),
    };
  });

  // Frustum segments: 0 = apex to disc 0; i = disc (i-1) to disc i.
  const frustums = discs.map((d, index) => {
    if (index === 0) {
      return {
        index,
        x1: apexX,
        y1Top: cy,
        y1Bot: cy,
        x2: roundCoordinate(d.x - d.thickness),
        y2Top: roundCoordinate(cy - d.ry),
        y2Bot: roundCoordinate(cy + d.ry),
        d: frustumPath(apexX, cy, cy, d.x - d.thickness, cy - d.ry, cy + d.ry),
      };
    }
    const prev = discs[index - 1];
    return {
      index,
      x1: prev.x,
      y1Top: roundCoordinate(cy - prev.ry),
      y1Bot: roundCoordinate(cy + prev.ry),
      x2: roundCoordinate(d.x - d.thickness),
      y2Top: roundCoordinate(cy - d.ry),
      y2Bot: roundCoordinate(cy + d.ry),
      d: frustumPath(prev.x, cy - prev.ry, cy + prev.ry, d.x - d.thickness, cy - d.ry, cy + d.ry),
    };
  });

  const subjectLayout = {
    ...subjectCard,
    x: leftCardX,
    y: roundCoordinate(cy - subjectCard.height / 2),
    leaderX1: roundCoordinate(leftCardX + subjectCard.width + 2),
    leaderX2: roundCoordinate(apexX - markerR),
  };

  const outcomeLayout = {
    ...outcomeCard,
    x: finalOutcomeX,
    y: roundCoordinate(cy - outcomeCard.height / 2),
    markerX: roundCoordinate(coneRightX + CARD.markerGap + markerR),
    leaderX1: roundCoordinate(coneRightX + CARD.markerGap + markerR * 2),
    leaderX2: roundCoordinate(finalOutcomeX - 2),
  };

  return {
    width,
    height,
    cy,
    apexX,
    coneRightX,
    stageCardW,
    badgeBox,
    discs,
    frustums,
    subject: subjectLayout,
    outcome: outcomeLayout,
    noteBlock,
    noteTop,
  };
}

export function HorizontalConeDiscsBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const stageColors = seriesColors(layout.discs.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const skinGradId = scopedId("hcd-skin", [layout.cy, CONE.maxRy, isDark ? 1 : 0]);
  const lastColor = stageColors.at(-1);

  return (
    <g className="funnel-horizontal-cone-discs">
      <defs>
        {/* Soft cylindrical vertical shading for the translucent perspective cone skin */}
        <linearGradient
          id={skinGradId}
          x1="0"
          y1={roundCoordinate(layout.cy - CONE.maxRy)}
          x2="0"
          y2={roundCoordinate(layout.cy + CONE.maxRy)}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={colors.line} stopOpacity={isDark ? 0.24 : 0.22} />
          <stop offset="35%" stopColor={colors.soft} stopOpacity={isDark ? 0.14 : 0.12} />
          <stop offset="100%" stopColor={colors.strong} stopOpacity={isDark ? 0.28 : 0.18} />
        </linearGradient>

        {layout.discs.map((disc) => {
          const color = stageColors[disc.index];
          const faceId = scopedId("hcd-face", [disc.index, color, disc.x, disc.ry, isDark ? 1 : 0]);
          const rimId = scopedId("hcd-rim", [disc.index, color, disc.x, disc.ry, isDark ? 1 : 0]);
          const topLight = mixHex(color, "#ffffff", isDark ? 0.14 : 0.22);
          const botDeep = mixHex(color, colors.strong, isDark ? 0.24 : 0.16);
          const rimTop = mixHex(color, colors.strong, isDark ? 0.28 : 0.2);
          const rimBot = mixHex(color, colors.strong, isDark ? 0.52 : 0.42);
          return (
            <React.Fragment key={`grads-${disc.index}`}>
              <linearGradient
                id={faceId}
                x1={roundCoordinate(disc.x - disc.rx)}
                y1={roundCoordinate(layout.cy - disc.ry)}
                x2={roundCoordinate(disc.x + disc.rx)}
                y2={roundCoordinate(layout.cy + disc.ry)}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={topLight} />
                <stop offset="55%" stopColor={color} />
                <stop offset="100%" stopColor={botDeep} />
              </linearGradient>
              <linearGradient
                id={rimId}
                x1="0"
                y1={roundCoordinate(layout.cy - disc.ry)}
                x2="0"
                y2={roundCoordinate(layout.cy + disc.ry)}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={rimTop} />
                <stop offset="100%" stopColor={rimBot} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Soft grounded floor shadow beneath the cone's widest opening (light mode only) */}
      {!isDark ? (
        <ellipse
          cx={roundCoordinate(layout.discs.at(-1).x - 16)}
          cy={roundCoordinate(layout.cy + layout.discs.at(-1).ry + 8)}
          rx={roundCoordinate(layout.discs.at(-1).rx * 1.45)}
          ry={6}
          fill={colors.strong}
          fillOpacity={0.07}
        />
      ) : null}

      {/* Layer 1: Left-to-right interleaved translucent cone frustums and extruded 3D elliptical discs */}
      {layout.discs.map((disc, index) => {
        const frustum = layout.frustums[index];
        const color = stageColors[index];
        const faceId = scopedId("hcd-face", [disc.index, color, disc.x, disc.ry, isDark ? 1 : 0]);
        const rimId = scopedId("hcd-rim", [disc.index, color, disc.x, disc.ry, isDark ? 1 : 0]);
        const specHighlight = mixHex(color, "#ffffff", 0.45);
        const innerRx = roundCoordinate(Math.max(2, disc.rx * 0.78));
        const innerRy = roundCoordinate(Math.max(4, disc.ry * 0.78));

        // Central optical axis segment running inside this frustum between the previous disc and this disc.
        const axisX1 = index === 0 ? layout.apexX : roundCoordinate(layout.discs[index - 1].x + layout.discs[index - 1].rx);
        const axisX2 = roundCoordinate(disc.x - disc.thickness - disc.rx);

        return (
          <g key={`slice-${index}`} className="cone-disc-slice">
            {/* Translucent perspective cone segment */}
            <path d={frustum.d} fill={`url(#${skinGradId})`} />
            <line
              x1={frustum.x1}
              y1={frustum.y1Top}
              x2={frustum.x2}
              y2={frustum.y2Top}
              stroke={colors.line}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeOpacity={0.75}
            />
            <line
              x1={frustum.x1}
              y1={frustum.y1Bot}
              x2={frustum.x2}
              y2={frustum.y2Bot}
              stroke={colors.line}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeOpacity={0.75}
            />

            {/* Dashed optical centerline inside the cone segment */}
            {axisX2 > axisX1 + 2 ? (
              <Connector
                x1={axisX1}
                y1={layout.cy}
                x2={axisX2}
                y2={layout.cy}
                color={colors.line}
                lineWidth={LINE_WIDTHS.hairline}
                dash="dashed"
              />
            ) : null}

            {/* 3D extruded cylindrical rim + lit elliptical front face */}
            <path d={disc.rimD} fill={`url(#${rimId})`} />
            <ellipse cx={disc.x} cy={layout.cy} rx={disc.rx} ry={disc.ry} fill={`url(#${faceId})`} />
            <ellipse
              cx={disc.x}
              cy={layout.cy}
              rx={roundCoordinate(Math.max(1, disc.rx - 0.75))}
              ry={roundCoordinate(Math.max(1, disc.ry - 0.75))}
              fill="none"
              stroke={specHighlight}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeOpacity={0.5}
            />
            {disc.ry >= 30 ? (
              <ellipse
                cx={disc.x}
                cy={layout.cy}
                rx={innerRx}
                ry={innerRy}
                fill="none"
                stroke={specHighlight}
                strokeWidth={LINE_WIDTHS.hairline}
                strokeOpacity={0.22}
              />
            ) : null}
            {/* Tiny optical axis hub dot on the disc center */}
            <circle cx={disc.x} cy={layout.cy} r={2.2} fill={specHighlight} fillOpacity={0.65} />
          </g>
        );
      })}

      {/* Layer 2: Alternating above/below vertical leaders, rim markers, and compact callout cards */}
      {layout.discs.map((disc, index) => {
        const color = stageColors[index];
        const titleInk = accentShade(color, theme);
        const headerY = roundCoordinate(disc.cardY + CARD.padY);
        const badgeX = roundCoordinate(disc.cardX + CARD.padX);
        const badgeY = roundCoordinate(headerY + (disc.headerH - layout.badgeBox) / 2);
        const titleX = roundCoordinate(badgeX + layout.badgeBox + CARD.headerGap);
        const titleY = roundCoordinate(headerY + (disc.headerH - disc.titleBlock.height) / 2);
        const descY = roundCoordinate(headerY + disc.headerH + CARD.titleGap);

        return (
          <g key={`stage-card-${index}`} className="cone-stage-callout">
            <Connector
              x1={disc.x}
              y1={disc.stemY1}
              x2={disc.x}
              y2={disc.stemY2}
              color={mixHex(color, colors.line, 0.45)}
              lineWidth={LINE_WIDTHS.hairline}
              dash="dotted"
            />
            <Marker x={disc.x} y={disc.markerY} size="sm" kind="ring" color={color} backdrop={colors.surface} />

            <Surface
              x={disc.cardX}
              y={disc.cardY}
              width={layout.stageCardW}
              height={disc.cardHeight}
              fill={colors.surface}
              border={colors.edge}
              borderWidth={LINE_WIDTHS.hairline}
              radius={CARD.radius}
              lift={false}
              finish="flat"
            />
            <Badge icon={disc.stage.icon} x={badgeX} y={badgeY} size="sm" color={color} variant="tint" shell={false} />
            <TextLines textLines={disc.titleBlock} x={titleX} y={titleY} textColor={titleInk} />
            {disc.pill ? (
              <AmountLabel
                label={disc.pill}
                x={roundCoordinate(disc.cardX + layout.stageCardW - CARD.padX - disc.pill.width)}
                y={roundCoordinate(headerY + (disc.headerH - disc.pill.height) / 2)}
                color={color}
                variant="tint"
              />
            ) : null}
            <TextLines textLines={disc.descBlock} x={badgeX} y={descY} textColor={colors.body} />
          </g>
        );
      })}

      {/* Layer 3: Left origin (subject) anchor card and right outcome anchor card */}
      <g className="cone-anchor-subject">
        <Connector
          x1={layout.subject.leaderX1}
          y1={layout.cy}
          x2={layout.subject.leaderX2}
          y2={layout.cy}
          color={colors.line}
          lineWidth={LINE_WIDTHS.hairline}
          dash="dashed"
        />
        <Marker x={layout.apexX} y={layout.cy} size="sm" kind="ring" color={stageColors[0]} backdrop={colors.surface} />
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
          textColor={colors.strong}
        />
        <TextLines
          textLines={layout.subject.descBlock}
          x={roundCoordinate(layout.subject.x + layout.subject.width - CARD.padX)}
          y={roundCoordinate(layout.subject.y + CARD.padY + layout.subject.titleBlock.height + CARD.titleGap)}
          anchor="end"
          textColor={colors.body}
        />
      </g>

      <g className="cone-anchor-outcome">
        <Marker x={layout.outcome.markerX} y={layout.cy} size="sm" kind="ring" color={lastColor} backdrop={colors.surface} />
        <Connector
          x1={layout.outcome.leaderX1}
          y1={layout.cy}
          x2={layout.outcome.leaderX2}
          y2={layout.cy}
          color={mixHex(lastColor, colors.line, 0.45)}
          lineWidth={LINE_WIDTHS.hairline}
          dash="dashed"
          head={{ length: 7, halfWidth: 3.5 }}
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

      {/* Encoding / schematic note centered quietly beneath the cone */}
      <TextLines
        textLines={layout.noteBlock}
        x={roundCoordinate((layout.apexX + layout.coneRightX) / 2)}
        y={layout.noteTop}
        anchor="middle"
        textColor={colors.muted}
      />
    </g>
  );
}
