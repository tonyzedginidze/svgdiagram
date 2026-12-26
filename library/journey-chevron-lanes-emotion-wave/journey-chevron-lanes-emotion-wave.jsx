import React from "react";
import {
  englishLabels,
  BULLET_GEOMETRY,
  Badge,
  Bullet,
  FEELINGS,
  FONT_WEIGHTS,
  Icon,
  LINE_WIDTHS,
  Surface,
  TYPE_SCALE,
  TextLines,
  badgeDimensions,
  centeredBaseline,
  evenCeil,
  measureLines,
  mixHex,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wordFitWidth, wrapLines, spaceSeparatedWords,
} from "svgdiagram-ai/kit";

// Header chevron banner, step number badge, and column geometry.
const HEADER = Object.freeze({
  numberRadius: 12,
  numberToChevronGap: 8,
  chevronHeight: 46,
  tipDepth: 14,
  chevronGap: 6,
  iconSize: 18,
  iconGap: 7,
  descGap: 10,
  tableGap: 14,
  cornerRadius: 6,
});

// Matrix frame, left lane-header gutter, and lane heights/paddings.
const MATRIX = Object.freeze({
  laneHeaderWidth: 118,
  minColWidth: 162,
  colPadX: 8,
  lanePadY: 14,
  radius: 12,
  emotionLaneHeight: 162,
  emotionPadTop: 28,
  emotionPadBottom: 30,
  medallionRadius: 18,
  medallionIconSize: 22,
  waveStrokeWidth: 3.5,
  waveMedallionGap: 6,
  touchpointBadgeSize: "sm",
  touchpointLabelGap: 6,
  bulletGap: 7,
  pointRowGap: 6,
});

// Builds an interlocking directional chevron polygon: flat rounded left on index 0, notched left tail on later stages.
function chevronPath({ x, y, width, height, tipDepth, isFirst }) {
  const halfH = height / 2;
  const r = HEADER.cornerRadius;
  const xL = roundCoordinate(x);
  const xR = roundCoordinate(x + width);
  const yT = roundCoordinate(y);
  const yM = roundCoordinate(y + halfH);
  const yB = roundCoordinate(y + height);
  const tipX = roundCoordinate(xR + tipDepth);
  if (isFirst) {
    return `M${roundCoordinate(xL + r)} ${yT}`
      + `H${xR}L${tipX} ${yM}L${xR} ${yB}`
      + `H${roundCoordinate(xL + r)}Q${xL} ${yB} ${xL} ${roundCoordinate(yB - r)}`
      + `V${roundCoordinate(yT + r)}Q${xL} ${yT} ${roundCoordinate(xL + r)} ${yT}Z`;
  }
  const notchX = roundCoordinate(xL + tipDepth);
  return `M${xL} ${yT}H${xR}L${tipX} ${yM}L${xR} ${yB}H${xL}L${notchX} ${yM}Z`;
}

// Smooth S-curve cubic Bezier connecting two adjacent emotion medallions cleanly between their outer rims.
function emotionWavePath(x1, y1, x2, y2) {
  const mx = roundCoordinate((x1 + x2) / 2);
  return `M${roundCoordinate(x1)} ${roundCoordinate(y1)}C${mx} ${roundCoordinate(y1)} ${mx} ${roundCoordinate(y2)} ${roundCoordinate(x2)} ${roundCoordinate(y2)}`;
}

export function layoutJourneyChevronWave(parameters, measureText, options = {}, localize = englishLabels) {
  const { stages, touchpoints } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const titleStyle = { ...TYPE_SCALE.title, size: Math.min(13, typography.title.size), lineSpacing: 17 };
  const descStyle = TYPE_SCALE.small;
  const laneHeadingStyle = { ...TYPE_SCALE.smallStrong, size: 12, lineSpacing: 16 };
  const tpBadgeDims = badgeDimensions(MATRIX.touchpointBadgeSize);
  const bulletIndent = BULLET_GEOMETRY.dot.width + MATRIX.bulletGap;

  // Group touchpoints by exact stage title.
  const tpByStage = new Map(stages.map((stage) => [stage.title, []]));
  for (const tp of touchpoints) tpByStage.get(tp.stage).push(tp);

  // 1. Uniform stage column width sized to fit chevron headers, touchpoint label words, and bulleted opportunities.
  const tpLabelStyle = { ...TYPE_SCALE.small, size: 10.5, lineSpacing: 13.5 };
  const baseColW = MATRIX.minColWidth + geom.spacing * 8;
  const minHeaderColW = Math.max(
    ...stages.map((stage, idx) => {
      const titleW = measureText(stage.title, titleStyle);
      const notchReserve = idx === 0 ? 10 : HEADER.tipDepth + 8;
      return Math.ceil(notchReserve + HEADER.iconSize + HEADER.iconGap + titleW + 14);
    }),
  );
  const minTpColW = Math.max(
    ...stages.map((stage) => {
      const stageTps = tpByStage.get(stage.title);
      const maxWord = Math.max(
        ...stageTps.flatMap((tp) => spaceSeparatedWords(tp.label).map((word) => measureText(word, tpLabelStyle))),
      );
      return Math.ceil(stageTps.length * (maxWord + 6) + MATRIX.colPadX * 2);
    }),
  );
  const minNotesColW = Math.max(...stages.flatMap(({ description, points }) => [
    wordFitWidth(description, descStyle, { maxWidth: 0, wordCap: Infinity, measureText }) + MATRIX.colPadX * 2,
    ...points.map((point) => wordFitWidth(point, TYPE_SCALE.small, { maxWidth: 0, wordCap: Infinity, measureText }) + MATRIX.colPadX * 2 + bulletIndent),
  ]));
  const colWidth = evenCeil(Math.max(baseColW, minHeaderColW, minTpColW, minNotesColW));
  const stagesLeft = MATRIX.laneHeaderWidth;
  const width = evenCeil(stagesLeft + stages.length * colWidth);

  // 2. Measure stage descriptions, touchpoints, and opportunity bullets.
  const chevronTop = HEADER.numberRadius * 2 + HEADER.numberToChevronGap;
  const descTop = chevronTop + HEADER.chevronHeight + HEADER.descGap;
  const descMaxW = colWidth - MATRIX.colPadX * 2;

  const measuredStages = stages.map((stage, index) => {
    const x = stagesLeft + index * colWidth;
    const cx = roundCoordinate(x + colWidth / 2);
    const titleBlock = measureLines([stage.title], { style: titleStyle, measureText });
    const descBlock = wrapLines(stage.description, { style: descStyle, maxWidth: descMaxW, measureText });

    const stageTouchpoints = tpByStage.get(stage.title);
    const slotW = (colWidth - MATRIX.colPadX * 2) / stageTouchpoints.length;
    const tpItems = stageTouchpoints.map((tp, tpIdx) => {
      const labelBlock = wrapLines(tp.label, { style: tpLabelStyle, maxWidth: Math.max(40, slotW - 4), measureText });
      const slotCx = roundCoordinate(x + MATRIX.colPadX + slotW * (tpIdx + 0.5));
      return {
        ...tp,
        slotCx,
        labelBlock,
        height: tpBadgeDims.badgeSize + MATRIX.touchpointLabelGap + labelBlock.height,
      };
    });

    const pointMaxW = colWidth - MATRIX.colPadX * 2 - bulletIndent;
    const pointBlocks = stage.points.map((point) => wrapLines(point, { style: TYPE_SCALE.small, maxWidth: pointMaxW, measureText }));
    const pointsTotalH = pointBlocks.reduce((sum, block) => sum + block.height, 0) + Math.max(0, pointBlocks.length - 1) * MATRIX.pointRowGap;

    const feelingSpec = stage.feeling ? FEELINGS[stage.feeling] : null;
    const feelingCaption = feelingSpec
      ? measureLines([localize(feelingSpec.label)], { style: { ...TYPE_SCALE.small, size: 10.5, lineSpacing: 13 }, measureText })
      : measureLines([localize("Not recorded")], { style: { ...TYPE_SCALE.small, size: 10.5, lineSpacing: 13 }, measureText });

    return {
      index,
      number: String(index + 1),
      x,
      cx,
      stage,
      titleBlock,
      descBlock,
      touchpoints: tpItems,
      pointBlocks,
      pointsTotalH,
      feelingSpec,
      feelingCaption,
    };
  });

  const maxDescHeight = Math.max(...measuredStages.map((item) => item.descBlock.height));
  const tableTop = evenCeil(descTop + maxDescHeight + HEADER.tableGap);

  // 3. Vertical geometry of the 3 lanes inside the unified matrix frame.
  const hasAnyFeeling = measuredStages.some((item) => item.feelingSpec !== null);
  const emotionTop = tableTop;
  const emotionHeight = hasAnyFeeling ? MATRIX.emotionLaneHeight : 0;
  const emotionBottom = emotionTop + emotionHeight;

  const maxTpHeight = Math.max(...measuredStages.flatMap((item) => item.touchpoints.map((tp) => tp.height)));
  const touchpointTop = emotionBottom;
  const touchpointHeight = evenCeil(maxTpHeight + MATRIX.lanePadY * 2);
  const touchpointBottom = touchpointTop + touchpointHeight;

  const maxPointsHeight = Math.max(...measuredStages.map((item) => item.pointsTotalH));
  const oppTop = touchpointBottom;
  const oppHeight = evenCeil(maxPointsHeight + MATRIX.lanePadY * 2);
  const tableBottom = oppTop + oppHeight;

  // 4. Ordinal level Y coordinates (4 = Very positive at top, 0 = Very negative at bottom).
  const levelTop = emotionTop + MATRIX.emotionPadTop;
  const levelBottom = emotionBottom - MATRIX.emotionPadBottom;
  const levelY = (level) => roundCoordinate(levelBottom - (level / 4) * (levelBottom - levelTop));
  const ordinalGuides = [4, 3, 2, 1, 0].map((level) => ({ level, y: levelY(level), isNeutral: level === 2 }));

  const positionedStages = measuredStages.map((item) => {
    const isFirst = item.index === 0;
    const isLast = item.index === stages.length - 1;
    const chevX = isFirst ? item.x + 2 : item.x - HEADER.tipDepth / 2 + HEADER.chevronGap / 2;
    const chevW = isFirst
      ? colWidth - HEADER.tipDepth / 2 - HEADER.chevronGap / 2 - 2
      : isLast
        ? colWidth - HEADER.tipDepth / 2 - HEADER.chevronGap / 2 - 2
        : colWidth - HEADER.chevronGap;
    const chevD = chevronPath({
      x: chevX,
      y: chevronTop,
      width: chevW,
      height: HEADER.chevronHeight,
      tipDepth: HEADER.tipDepth,
      isFirst,
    });
    const chevVisualCenter = roundCoordinate(chevX + chevW / 2 + (isFirst ? 0 : HEADER.tipDepth / 2));
    const feelingY = item.feelingSpec ? levelY(item.feelingSpec.level) : roundCoordinate((levelTop + levelBottom) / 2);
    const captionAbove = item.feelingSpec && item.feelingSpec.level === 0;
    const captionY = captionAbove
      ? roundCoordinate(feelingY - MATRIX.medallionRadius - item.feelingCaption.height - 5)
      : roundCoordinate(feelingY + MATRIX.medallionRadius + 5);

    return {
      ...item,
      chevD,
      chevVisualCenter,
      feelingY,
      captionY,
    };
  });

  // 5. Connect only adjacent stages that BOTH carry an observed feeling.
  const waves = [];
  for (let i = 0; i < positionedStages.length - 1; i += 1) {
    const a = positionedStages[i];
    const b = positionedStages[i + 1];
    if (a.feelingSpec && b.feelingSpec) {
      const x1 = a.cx + MATRIX.medallionRadius + MATRIX.waveMedallionGap;
      const x2 = b.cx - MATRIX.medallionRadius - MATRIX.waveMedallionGap;
      waves.push({
        index: i,
        fromIndex: i,
        toIndex: i + 1,
        x1,
        y1: a.feelingY,
        x2,
        y2: b.feelingY,
        d: emotionWavePath(x1, a.feelingY, x2, b.feelingY),
      });
    }
  }

  // 6. Measure left lane header blocks.
  const laneTextMaxW = MATRIX.laneHeaderWidth - 20;
  const emotionHeading = wrapLines(localize("Emotional journey"), { style: laneHeadingStyle, maxWidth: laneTextMaxW, measureText });
  const emotionSub = wrapLines(localize("Ordinal levels"), { style: { ...TYPE_SCALE.small, size: 10.5, lineSpacing: 13 }, maxWidth: laneTextMaxW, measureText });
  const touchpointHeading = wrapLines(localize("Key touchpoints"), { style: laneHeadingStyle, maxWidth: laneTextMaxW, measureText });
  const oppHeading = wrapLines(localize("Opportunities"), { style: laneHeadingStyle, maxWidth: laneTextMaxW, measureText });

  return {
    width,
    height: evenCeil(tableBottom + 2),
    stagesLeft,
    colWidth,
    chevronTop,
    descTop,
    tableTop,
    tableBottom,
    hasAnyFeeling,
    emotionTop,
    emotionHeight,
    emotionBottom,
    touchpointTop,
    touchpointHeight,
    touchpointBottom,
    oppTop,
    oppHeight,
    ordinalGuides,
    stages: positionedStages,
    waves,
    bulletIndent,
    emotionHeading,
    emotionSub,
    touchpointHeading,
    oppHeading,
  };
}

export function JourneyChevronWaveBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const stageColors = seriesColors(layout.stages.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });
  const tpBadgeDims = badgeDimensions(MATRIX.touchpointBadgeSize);
  const tableHeight = layout.tableBottom - layout.tableTop;

  return (
    <g className="journey-chevron-lanes-emotion-wave">
      <defs>
        {layout.waves.map((wave) => {
          const c1 = stageColors[wave.fromIndex];
          const c2 = stageColors[wave.toIndex];
          const gradId = scopedId("journey-wave-grad", [wave.index, c1, c2, wave.x1, wave.x2]);
          return (
            <linearGradient key={wave.index} id={gradId} x1={wave.x1} y1="0" x2={wave.x2} y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={c1} />
              <stop offset="100%" stopColor={c2} />
            </linearGradient>
          );
        })}
        {layout.stages.map((item, index) => {
          const color = stageColors[index];
          const gradId = scopedId("journey-chev-grad", [index, color, layout.chevronTop]);
          return (
            <linearGradient key={item.index} id={gradId} x1="0" y1={layout.chevronTop} x2="0" y2={layout.chevronTop + HEADER.chevronHeight} gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={mixHex(color, "#ffffff", isDark ? 0.08 : 0.12)} />
              <stop offset="100%" stopColor={color} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Top numbered stage chevrons and descriptions */}
      {layout.stages.map((item, index) => {
        const color = stageColors[index];
        const chevInk = textOn(color);
        const gradId = scopedId("journey-chev-grad", [index, color, layout.chevronTop]);
        const lockupW = HEADER.iconSize + HEADER.iconGap + item.titleBlock.width;
        const lockupStartX = roundCoordinate(item.chevVisualCenter - lockupW / 2);
        const iconY = roundCoordinate(layout.chevronTop + (HEADER.chevronHeight - HEADER.iconSize) / 2);
        const titleY = roundCoordinate(layout.chevronTop + (HEADER.chevronHeight - item.titleBlock.height) / 2);

        return (
          <g key={`header-${item.index}`} className="journey-stage-header">
            {/* Step number badge + subtle stem */}
            <line
              x1={item.cx}
              y1={HEADER.numberRadius * 2}
              x2={item.cx}
              y2={layout.chevronTop}
              stroke={mixHex(color, colors.line, 0.5)}
              strokeWidth={LINE_WIDTHS.hairline}
            />
            <circle cx={item.cx} cy={HEADER.numberRadius} r={HEADER.numberRadius} fill={color} />
            <text
              x={item.cx}
              y={centeredBaseline(0, { size: 12, lineSpacing: HEADER.numberRadius * 2 })}
              textAnchor="middle"
              fontSize={12}
              fontWeight={FONT_WEIGHTS.bold}
              fill={chevInk}
            >
              {item.number}
            </text>

            {/* Interlocking directional chevron banner */}
            {!isDark ? (
              <path d={item.chevD} fill={colors.strong} fillOpacity={0.08} transform="translate(0, 2)" />
            ) : null}
            <path d={item.chevD} fill={`url(#${gradId})`} />
            <Icon icon={item.stage.icon} x={lockupStartX} y={iconY} size={HEADER.iconSize} color={chevInk} />
            <TextLines textLines={item.titleBlock} x={roundCoordinate(lockupStartX + HEADER.iconSize + HEADER.iconGap)} y={titleY} textColor={chevInk} />

            {/* Stage summary description */}
            <TextLines textLines={item.descBlock} x={item.cx} y={layout.descTop} anchor="middle" textColor={colors.body} />
          </g>
        );
      })}

      {/* Unified 3-lane matrix frame */}
      <Surface
        x={0}
        y={layout.tableTop}
        width={layout.width}
        height={tableHeight}
        fill={colors.surface}
        border={colors.edge}
        borderWidth={LINE_WIDTHS.hairline}
        radius={MATRIX.radius}
        lift={false}
        finish="flat"
      />

      {/* Left lane-header column tint */}
      <path
        d={`M${MATRIX.radius} ${layout.tableTop + 1}H${layout.stagesLeft}V${layout.tableBottom - 1}H${MATRIX.radius}A${MATRIX.radius - 1} ${MATRIX.radius - 1} 0 0 1 1 ${layout.tableBottom - MATRIX.radius}V${layout.tableTop + MATRIX.radius}A${MATRIX.radius - 1} ${MATRIX.radius - 1} 0 0 1 ${MATRIX.radius} ${layout.tableTop + 1}Z`}
        fill={colors.soft}
      />
      <line x1={layout.stagesLeft} y1={layout.tableTop} x2={layout.stagesLeft} y2={layout.tableBottom} stroke={colors.edge} strokeWidth={LINE_WIDTHS.hairline} />

      {/* Horizontal lane dividers */}
      {layout.hasAnyFeeling ? (
        <line x1={0} y1={layout.touchpointTop} x2={layout.width} y2={layout.touchpointTop} stroke={colors.edge} strokeWidth={LINE_WIDTHS.hairline} />
      ) : null}
      <line x1={0} y1={layout.oppTop} x2={layout.width} y2={layout.oppTop} stroke={colors.edge} strokeWidth={LINE_WIDTHS.hairline} />

      {/* Subtle dashed vertical stage-column dividers */}
      {layout.stages.slice(1).map((item) => (
        <line
          key={`col-div-${item.index}`}
          x1={item.x}
          y1={layout.tableTop + 1}
          x2={item.x}
          y2={layout.tableBottom - 1}
          stroke={colors.edge}
          strokeWidth={LINE_WIDTHS.hairline}
          strokeDasharray="3 4"
        />
      ))}

      {/* Left lane titles */}
      {layout.hasAnyFeeling ? (
        <g>
          <TextLines
            textLines={layout.emotionHeading}
            x={roundCoordinate(layout.stagesLeft / 2)}
            y={roundCoordinate(layout.emotionTop + (layout.emotionHeight - layout.emotionHeading.height - layout.emotionSub.height - 4) / 2)}
            anchor="middle"
            textColor={colors.strong}
          />
          <TextLines
            textLines={layout.emotionSub}
            x={roundCoordinate(layout.stagesLeft / 2)}
            y={roundCoordinate(layout.emotionTop + (layout.emotionHeight + layout.emotionHeading.height - layout.emotionSub.height + 4) / 2)}
            anchor="middle"
            textColor={colors.muted}
          />
        </g>
      ) : null}
      <TextLines
        textLines={layout.touchpointHeading}
        x={roundCoordinate(layout.stagesLeft / 2)}
        y={roundCoordinate(layout.touchpointTop + (layout.touchpointHeight - layout.touchpointHeading.height) / 2)}
        anchor="middle"
        textColor={colors.strong}
      />
      <TextLines
        textLines={layout.oppHeading}
        x={roundCoordinate(layout.stagesLeft / 2)}
        y={roundCoordinate(layout.oppTop + (layout.oppHeight - layout.oppHeading.height) / 2)}
        anchor="middle"
        textColor={colors.strong}
      />

      {/* Lane 1: Ordinal Emotional Journey guides, gradient waves, and feeling medallions */}
      {layout.hasAnyFeeling ? (
        <g className="journey-emotion-lane">
          {layout.ordinalGuides.map((guide) => (
            <line
              key={guide.level}
              x1={layout.stagesLeft + 1}
              y1={guide.y}
              x2={layout.width - 1}
              y2={guide.y}
              stroke={colors.edge}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeDasharray={guide.isNeutral ? "4 4" : undefined}
              strokeOpacity={guide.isNeutral ? 0.85 : 0.35}
            />
          ))}
          {layout.waves.map((wave) => {
            const gradId = scopedId("journey-wave-grad", [wave.index, stageColors[wave.fromIndex], stageColors[wave.toIndex], wave.x1, wave.x2]);
            return (
              <path
                key={`wave-${wave.index}`}
                d={wave.d}
                fill="none"
                stroke={`url(#${gradId})`}
                strokeWidth={MATRIX.waveStrokeWidth}
                strokeLinecap="round"
              />
            );
          })}
          {layout.stages.map((item, index) => {
            const color = stageColors[index];
            if (!item.feelingSpec) {
              return (
                <TextLines
                  key={`missing-feeling-${item.index}`}
                  textLines={item.feelingCaption}
                  x={item.cx}
                  y={roundCoordinate(item.feelingY - item.feelingCaption.height / 2)}
                  anchor="middle"
                  textColor={colors.muted}
                />
              );
            }
            const iconInk = textOn(color);
            const haloFill = mixHex(color, colors.surface, isDark ? 0.78 : 0.86);
            return (
              <g key={`feeling-${item.index}`}>
                <circle cx={item.cx} cy={item.feelingY} r={MATRIX.medallionRadius + 4} fill={haloFill} />
                <circle cx={item.cx} cy={item.feelingY} r={MATRIX.medallionRadius} fill={color} />
                <Icon
                  icon={item.feelingSpec.icon}
                  x={roundCoordinate(item.cx - MATRIX.medallionIconSize / 2)}
                  y={roundCoordinate(item.feelingY - MATRIX.medallionIconSize / 2)}
                  size={MATRIX.medallionIconSize}
                  color={iconInk}
                />
                <TextLines
                  textLines={item.feelingCaption}
                  x={item.cx}
                  y={item.captionY}
                  anchor="middle"
                  textColor={colors.muted}
                />
              </g>
            );
          })}
        </g>
      ) : null}

      {/* Lane 2: Key Touchpoints icon grid per stage */}
      {layout.stages.map((item, index) => {
        const color = stageColors[index];
        const tpTop = roundCoordinate(layout.touchpointTop + MATRIX.lanePadY);
        return (
          <g key={`tp-col-${item.index}`} className="journey-touchpoints-col">
            {item.touchpoints.map((tp, tpIdx) => (
              <g key={`${item.index}-${tpIdx}`}>
                <Badge
                  icon={tp.icon}
                  x={roundCoordinate(tp.slotCx - tpBadgeDims.badgeSize / 2)}
                  y={tpTop}
                  size={MATRIX.touchpointBadgeSize}
                  color={color}
                  variant="tint"
                  radius={8}
                  shell={false}
                  borderStyle="subtle"
                />
                <TextLines
                  textLines={tp.labelBlock}
                  x={tp.slotCx}
                  y={roundCoordinate(tpTop + tpBadgeDims.badgeSize + MATRIX.touchpointLabelGap)}
                  anchor="middle"
                  textColor={colors.body}
                />
              </g>
            ))}
          </g>
        );
      })}

      {/* Lane 3: Bulleted Opportunities per stage */}
      {layout.stages.map((item, index) => {
        const color = stageColors[index];
        let cursorY = roundCoordinate(layout.oppTop + MATRIX.lanePadY);
        return (
          <g key={`opp-col-${item.index}`} className="journey-opportunities-col">
            {item.pointBlocks.map((block, pIdx) => {
              const y = cursorY;
              cursorY += block.height + MATRIX.pointRowGap;
              return (
                <g key={pIdx}>
                  <Bullet
                    kind="dot"
                    x={roundCoordinate(item.x + MATRIX.colPadX)}
                    y={y}
                    lineSpacing={block.style.lineSpacing}
                    color={color}
                  />
                  <TextLines
                    textLines={block}
                    x={roundCoordinate(item.x + MATRIX.colPadX + layout.bulletIndent)}
                    y={y}
                    textColor={colors.body}
                  />
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}
