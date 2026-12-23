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
  measureLines,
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

// 3D extruded perspective chevron geometry and progressive height scale.
const CHEVRON = Object.freeze({
  minHalfH: 102,
  maxHalfH: 128,
  armWidth: 42,
  noseProjection: 54,
  depthX: 20,
  backHeightRatio: 0.965,
  gap: 14,
  iconSize: 26,
  indexGap: 5,
  topPad: 16,
  bottomPad: 10,
  noteGap: 14,
});

// Flanking left and right detail cards with numbered pills and non-crossing leaders.
const CARD = Object.freeze({
  minWidth: 232,
  maxWidth: 260,
  padX: 14,
  padY: 11,
  titleGap: 4,
  radius: 10,
  rowGap: 18,
  sideGap: 48,
  markerGap: 6,
  laneOffset: 16,
  lanePitch: 12,
});

function polyPath(points) {
  return `M${points.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}Z`;
}

export function layoutExtrudedPerspectiveChevrons(parameters, measureText, options = {}, label) {
  const { steps } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const count = steps.length;

  const cardTitleStyle = { ...TYPE_SCALE.title, size: Math.min(14, typography.title.size), lineSpacing: Math.min(19, typography.title.lineSpacing) };
  const cardDescStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  // 1. Measure flanking detail cards with numbered pills at a shared uniform width and height.
  const pills = steps.map((_, idx) => measurePill(String(idx + 1).padStart(2, "0"), { size: "sm", measureText }));
  const naturalCardW = Math.max(
    CARD.minWidth,
    ...steps.map((step, idx) => {
      const titleW = measureText(step.title, cardTitleStyle) + pills[idx].width + 8;
      const descW = measureText(step.description, cardDescStyle);
      return Math.ceil(CARD.padX * 2 + Math.max(titleW, Math.min(descW, CARD.maxWidth - CARD.padX * 2)));
    }),
  );
  const cardWidth = evenCeil(Math.min(CARD.maxWidth, naturalCardW));
  const cardTextW = cardWidth - CARD.padX * 2;

  const leftCount = Math.ceil(count / 2);
  const measuredSteps = steps.map((step, index) => {
    const pill = pills[index];
    const isLeft = index < leftCount;
    const titleMaxW = Math.max(84, cardTextW - pill.width - 8);
    const titleBlock = wrapLines(step.title, { style: cardTitleStyle, maxWidth: titleMaxW, measureText });
    const descBlock = wrapLines(step.description, { style: cardDescStyle, maxWidth: cardTextW, measureText });
    const headerH = Math.max(titleBlock.height, pill.height);
    const cardHeight = evenCeil(CARD.padY * 2 + headerH + CARD.titleGap + descBlock.height);
    return { index, code: String(index + 1).padStart(2, "0"), step, pill, isLeft, titleBlock, descBlock, headerH, cardHeight };
  });

  const uniformCardH = Math.max(...measuredSteps.map((m) => m.cardHeight));
  const leftItems = measuredSteps.filter((m) => m.isLeft);
  const rightItems = measuredSteps.filter((m) => !m.isLeft);
  const maxRows = Math.max(leftItems.length, rightItems.length);
  const rowGap = CARD.rowGap + geom.spacing * 2;
  const cardsStackH = maxRows * uniformCardH + (maxRows - 1) * rowGap;

  // 2. Horizontal layout: left card column -> 3D chevron row -> right card column.
  const chevronPitch = CHEVRON.armWidth + CHEVRON.depthX + CHEVRON.gap;
  const rowSpanW = (count - 1) * chevronPitch + CHEVRON.armWidth + CHEVRON.noseProjection + CHEVRON.depthX;
  const sideGap = CARD.sideGap + geom.spacing * 6;
  const leftCardX = 2;
  const chevronsStartX = evenCeil(leftCardX + cardWidth + sideGap);
  const chevronsEndX = chevronsStartX + rowSpanW;
  const rightCardX = evenCeil(chevronsEndX + sideGap);
  const width = evenCeil(rightCardX + cardWidth + 2);

  // 3. Vertical layout reserving clean top/bottom routing lanes for interior chevrons.
  const topLaneCount = Math.max(0, rightItems.length - 1);
  const botLaneCount = Math.max(0, leftItems.length - 1);
  const topLaneReach = topLaneCount > 0 ? CARD.laneOffset + (topLaneCount - 1) * CARD.lanePitch + 8 : 0;
  const botLaneReach = botLaneCount > 0 ? CARD.laneOffset + (botLaneCount - 1) * CARD.lanePitch + 8 : 0;

  const halfChevTop = CHEVRON.maxHalfH + topLaneReach;
  const halfChevBot = CHEVRON.maxHalfH + botLaneReach;
  const topReach = Math.max(halfChevTop, cardsStackH / 2);
  const botReach = Math.max(halfChevBot, cardsStackH / 2);

  const cy = evenCeil(CHEVRON.topPad + topReach);
  const noteBlock = measureLines([label("Schematic shape")], { style: TYPE_SCALE.small, measureText });
  const contentBottom = evenCeil(cy + botReach);
  const noteTop = evenCeil(contentBottom + CHEVRON.noteGap);
  const height = evenCeil(noteTop + noteBlock.height + CHEVRON.bottomPad);

  // 4. Build exact 3D chevron geometry (lit front face, upper outer flank, lower outer flank, specular front edge).
  const chevrons = measuredSteps.map((item, index) => {
    const t = count === 1 ? 1 : index / (count - 1);
    const halfH = roundCoordinate(CHEVRON.minHalfH + (CHEVRON.maxHalfH - CHEVRON.minHalfH) * t);
    const backHalfH = roundCoordinate(halfH * CHEVRON.backHeightRatio);
    const x0 = roundCoordinate(chevronsStartX + index * chevronPitch);
    const xShoulder = roundCoordinate(x0 + CHEVRON.armWidth);
    const xNose = roundCoordinate(xShoulder + CHEVRON.noseProjection);
    const xNotch = roundCoordinate(x0 + CHEVRON.noseProjection);

    // Front 6-point chevron vertices
    const f0 = [x0, roundCoordinate(cy - halfH)];
    const f1 = [xShoulder, roundCoordinate(cy - halfH)];
    const f2 = [xNose, cy];
    const f3 = [xShoulder, roundCoordinate(cy + halfH)];
    const f4 = [x0, roundCoordinate(cy + halfH)];
    const f5 = [xNotch, cy];

    // Extruded back outer vertices (shifted +depthX, pinched slightly vertically for subtle perspective)
    const b1 = [roundCoordinate(xShoulder + CHEVRON.depthX), roundCoordinate(cy - backHalfH)];
    const b2 = [roundCoordinate(xNose + CHEVRON.depthX), cy];
    const b3 = [roundCoordinate(xShoulder + CHEVRON.depthX), roundCoordinate(cy + backHalfH)];

    const frontD = polyPath([f0, f1, f2, f3, f4, f5]);
    const upperFlankD = polyPath([f1, b1, b2, f2]);
    const lowerFlankD = polyPath([f2, b2, b3, f3]);
    const frontEdgeD = `M${f1[0]} ${f1[1]}L${f2[0]} ${f2[1]}L${f3[0]} ${f3[1]}`;

    // Optical center of the front chevron body for the step index + icon lockup
    const faceCenterX = roundCoordinate((xNotch + xNose) / 2);

    return {
      ...item,
      x0,
      xShoulder,
      xNose,
      halfH,
      f0,
      f1,
      f2,
      f3,
      f4,
      b2,
      frontD,
      upperFlankD,
      lowerFlankD,
      frontEdgeD,
      faceCenterX,
    };
  });

  // 5. Place left and right cards and route clean non-crossing orthogonal leaders to each chevron.
  const leftColH = leftItems.length * uniformCardH + (leftItems.length - 1) * rowGap;
  const leftStartY = roundCoordinate(cy - leftColH / 2);
  const rightColH = rightItems.length * uniformCardH + (rightItems.length - 1) * rowGap;
  const rightStartY = roundCoordinate(cy - rightColH / 2);

  const cards = chevrons.map((chev) => {
    const isLeft = chev.isLeft;
    const rowIdx = isLeft ? chev.index : chev.index - leftCount;
    const cardX = isLeft ? leftCardX : rightCardX;
    const cardY = roundCoordinate((isLeft ? leftStartY : rightStartY) + rowIdx * (uniformCardH + rowGap));
    const cardMidY = roundCoordinate(cardY + uniformCardH / 2);

    const cardEdgeX = isLeft ? roundCoordinate(cardX + cardWidth + 2) : roundCoordinate(cardX - 2);
    const markerX = isLeft ? roundCoordinate(cardEdgeX + CARD.markerGap + markerR) : roundCoordinate(cardEdgeX - CARD.markerGap - markerR);
    const startX = isLeft ? roundCoordinate(markerX + markerR) : roundCoordinate(markerX - markerR);

    let points;
    if (isLeft && chev.index === 0) {
      // Top-left card attaches directly to Chevron 0's upper-left slanted edge at cardMidY.
      const frac = Math.max(0.15, Math.min(0.85, (cy - cardMidY) / chev.halfH));
      const edgeX = roundCoordinate(chev.x0 + CHEVRON.noseProjection * (1 - frac));
      points = [
        [startX, cardMidY],
        [roundCoordinate(edgeX - 6), cardMidY],
      ];
    } else if (!isLeft && chev.index === count - 1) {
      // Bottom-right card attaches directly to the rightmost chevron's lower-right extruded flank at cardMidY.
      const frac = Math.max(0.15, Math.min(0.85, (cardMidY - cy) / chev.halfH));
      const flankRightX = roundCoordinate(chev.xNose + CHEVRON.depthX - CHEVRON.noseProjection * frac);
      points = [
        [startX, cardMidY],
        [roundCoordinate(flankRightX + 6), cardMidY],
      ];
    } else if (isLeft) {
      // Additional left cards route cleanly via a bottom horizontal lane up to their chevron's bottom shoulder.
      const laneIdx = chev.index - 1;
      const laneY = roundCoordinate(cy + CHEVRON.maxHalfH + CARD.laneOffset + laneIdx * CARD.lanePitch);
      const elbowX = roundCoordinate(Math.max(startX + 10, chevronsStartX - 14 - laneIdx * 6));
      const targetX = roundCoordinate(chev.x0 + CHEVRON.armWidth * 0.55);
      const targetY = roundCoordinate(cy + chev.halfH + 4);
      points = [
        [startX, cardMidY],
        [elbowX, cardMidY],
        [elbowX, laneY],
        [targetX, laneY],
        [targetX, targetY],
      ];
    } else {
      // Earlier right cards route cleanly via a top horizontal lane down to their chevron's top shoulder.
      const laneIdx = rowIdx;
      const laneY = roundCoordinate(cy - CHEVRON.maxHalfH - CARD.laneOffset - laneIdx * CARD.lanePitch);
      const elbowX = roundCoordinate(Math.min(startX - 10, chevronsEndX + 14 + laneIdx * 6));
      const targetX = roundCoordinate(chev.x0 + CHEVRON.armWidth * 0.55);
      const targetY = roundCoordinate(cy - chev.halfH - 4);
      points = [
        [startX, cardMidY],
        [elbowX, cardMidY],
        [elbowX, laneY],
        [targetX, laneY],
        [targetX, targetY],
      ];
    }

    return {
      ...chev,
      cardX,
      cardY,
      cardMidY,
      cardHeight: uniformCardH,
      markerX,
      points,
    };
  });

  return {
    width,
    height,
    cy,
    chevronsCenterX: roundCoordinate((chevronsStartX + chevronsEndX) / 2),
    rowSpanW,
    cardWidth,
    items: cards,
    noteBlock,
    noteTop,
  };
}

export function ExtrudedPerspectiveChevronsBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const stepColors = seriesColors(layout.items.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  return (
    <g className="process-extruded-perspective-chevrons">
      <defs>
        {layout.items.map((item) => {
          const color = stepColors[item.index];
          const frontId = scopedId("epc-fr", [item.index, color, item.x0, item.halfH, isDark ? 1 : 0]);
          const upId = scopedId("epc-up", [item.index, color, item.x0, item.halfH, isDark ? 1 : 0]);
          const loId = scopedId("epc-lo", [item.index, color, item.x0, item.halfH, isDark ? 1 : 0]);

          const frontTop = mixHex(color, "#ffffff", isDark ? 0.1 : 0.16);
          const frontBot = mixHex(color, colors.strong, isDark ? 0.18 : 0.1);
          const upTop = mixHex(color, colors.strong, isDark ? 0.28 : 0.2);
          const upBot = mixHex(color, colors.strong, isDark ? 0.42 : 0.32);
          const loTop = mixHex(color, colors.strong, isDark ? 0.48 : 0.36);
          const loBot = mixHex(color, colors.strong, isDark ? 0.6 : 0.46);

          return (
            <React.Fragment key={`grads-${item.index}`}>
              <linearGradient
                id={frontId}
                x1="0"
                y1={roundCoordinate(layout.cy - item.halfH)}
                x2="0"
                y2={roundCoordinate(layout.cy + item.halfH)}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={frontTop} />
                <stop offset="55%" stopColor={color} />
                <stop offset="100%" stopColor={frontBot} />
              </linearGradient>
              <linearGradient
                id={upId}
                x1="0"
                y1={roundCoordinate(layout.cy - item.halfH)}
                x2="0"
                y2={layout.cy}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={upTop} />
                <stop offset="100%" stopColor={upBot} />
              </linearGradient>
              <linearGradient
                id={loId}
                x1="0"
                y1={layout.cy}
                x2="0"
                y2={roundCoordinate(layout.cy + item.halfH)}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={loTop} />
                <stop offset="100%" stopColor={loBot} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Subtle grounded shadow beneath the advancing 3D chevron row (light mode only) */}
      {!isDark ? (
        <ellipse
          cx={layout.chevronsCenterX}
          cy={roundCoordinate(layout.cy + CHEVRON.maxHalfH + 7)}
          rx={roundCoordinate(layout.rowSpanW * 0.46)}
          ry={6}
          fill={colors.strong}
          fillOpacity={0.07}
        />
      ) : null}

      {/* Layer 1: Non-crossing orthogonal dotted leaders linking flanking cards to their chevrons */}
      {layout.items.map((item) => {
        const color = stepColors[item.index];
        return (
          <g key={`leader-${item.index}`} className="chevron-leader">
            <Connector
              points={item.points}
              route="orthogonal"
              color={mixHex(color, colors.line, 0.45)}
              lineWidth={LINE_WIDTHS.hairline}
              dash="dotted"
            />
            <Marker x={item.markerX} y={item.cardMidY} size="sm" kind="ring" color={color} backdrop={colors.surface} />
          </g>
        );
      })}

      {/* Layer 2: 3D Extruded Perspective Chevron Slabs */}
      {layout.items.map((item) => {
        const color = stepColors[item.index];
        const frontId = scopedId("epc-fr", [item.index, color, item.x0, item.halfH, isDark ? 1 : 0]);
        const upId = scopedId("epc-up", [item.index, color, item.x0, item.halfH, isDark ? 1 : 0]);
        const loId = scopedId("epc-lo", [item.index, color, item.x0, item.halfH, isDark ? 1 : 0]);
        const faceInk = textOn(color);
        const hiStroke = mixHex(color, "#ffffff", 0.48);

        const lockupH = 14 + CHEVRON.indexGap + CHEVRON.iconSize;
        const topY = roundCoordinate(layout.cy - lockupH / 2);
        const iconY = roundCoordinate(topY + 14 + CHEVRON.indexGap);

        return (
          <g key={`chev-${item.index}`} className="extruded-chevron-slab">
            <path d={item.upperFlankD} fill={`url(#${upId})`} />
            <path d={item.lowerFlankD} fill={`url(#${loId})`} />
            <path d={item.frontD} fill={`url(#${frontId})`} />
            <path
              d={item.frontEdgeD}
              fill="none"
              stroke={hiStroke}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeOpacity={0.55}
            />
            {/* Crisp step number + icon centered on the lit front face */}
            <text
              x={item.faceCenterX}
              y={centeredBaseline(topY, { size: 11, lineSpacing: 14 })}
              textAnchor="middle"
              fontSize={11}
              fontWeight={FONT_WEIGHTS.bold}
              fill={faceInk}
              fillOpacity={0.85}
            >
              {item.code}
            </text>
            <StableIcon
              icon={item.step.icon}
              x={roundCoordinate(item.faceCenterX - CHEVRON.iconSize / 2)}
              y={iconY}
              size={CHEVRON.iconSize}
              color={faceInk}
            />
          </g>
        );
      })}

      {/* Layer 3: Balanced flanking left and right detail cards */}
      {layout.items.map((item) => {
        const color = stepColors[item.index];
        const titleInk = accentShade(color, theme);
        const headerY = roundCoordinate(item.cardY + CARD.padY);
        const titleY = roundCoordinate(headerY + (item.headerH - item.titleBlock.height) / 2);
        const pillY = roundCoordinate(headerY + (item.headerH - item.pill.height) / 2);
        const descY = roundCoordinate(headerY + item.headerH + CARD.titleGap);

        const titleX = item.isLeft
          ? roundCoordinate(item.cardX + layout.cardWidth - CARD.padX)
          : roundCoordinate(item.cardX + CARD.padX);
        const pillX = item.isLeft
          ? roundCoordinate(item.cardX + CARD.padX)
          : roundCoordinate(item.cardX + layout.cardWidth - CARD.padX - item.pill.width);
        const textAnchor = item.isLeft ? "end" : "start";

        return (
          <g key={`card-${item.index}`} className="chevron-detail-card">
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
            <TextLines textLines={item.titleBlock} x={titleX} y={titleY} anchor={textAnchor} textColor={titleInk} />
            <Pill pill={item.pill} x={pillX} y={pillY} size="sm" color={color} variant="tint" />
            <TextLines textLines={item.descBlock} x={titleX} y={descY} anchor={textAnchor} textColor={colors.body} />
          </g>
        );
      })}

      {/* Schematic shape note */}
      <TextLines
        textLines={layout.noteBlock}
        x={layout.chevronsCenterX}
        y={layout.noteTop}
        anchor="middle"
        textColor={colors.muted}
      />
    </g>
  );
}
