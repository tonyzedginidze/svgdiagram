import React from "react";
import {
  Badge,
  Connector,
  FONT_WEIGHTS,
  StableIcon,
  LINE_WIDTHS,
  Marker,
  Surface,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  accentShade,
  badgeDimensions,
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

// Elliptical halo loop dimensions, offsets, and central medallion geometry.
const HALO = Object.freeze({
  rx: 112,
  ry: 76,
  bandWidth: 36,
  offsetX: 72,
  offsetY: 46,
  moatRadius: 72,
  hubRadius: 58,
  hubInnerRingRadius: 51,
  hubIconSize: 26,
  hubIconGap: 6,
  hubTextMaxWidth: 84,
  arcLabelSize: 13,
  arcLabelTopDy: 4.5,
  arcLabelBottomDy: 2.8,
  arcMargin: 28,
  padY: 12,
});

// Outer detail cards and horizontal leader connections.
const CARD = Object.freeze({
  minWidth: 224,
  maxWidth: 264,
  padX: 14,
  padY: 12,
  badgeSize: "sm",
  badgeGap: 10,
  titleGap: 6,
  verticalGap: 20,
  radius: 10,
  leaderGap: 42,
  markerGap: 6,
});

// Four loop placements in clockwise order starting top-left.
const LOOP_SLOTS = Object.freeze([
  { sx: -1, sy: -1, side: "left", row: "top", arcStartDeg: -176, arcEndDeg: -64, sweep: 1 },
  { sx: 1, sy: -1, side: "right", row: "top", arcStartDeg: -116, arcEndDeg: -4, sweep: 1 },
  { sx: 1, sy: 1, side: "right", row: "bottom", arcStartDeg: 116, arcEndDeg: 4, sweep: 0 },
  { sx: -1, sy: 1, side: "left", row: "bottom", arcStartDeg: 176, arcEndDeg: 64, sweep: 0 },
]);

function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

function ellipsePoint(ex, ey, rx, ry, rad) {
  return [roundCoordinate(ex + rx * Math.cos(rad)), roundCoordinate(ey + ry * Math.sin(rad))];
}

function ellipseArcLength(rx, ry, startDeg, endDeg, steps = 48) {
  const a0 = degToRad(startDeg);
  const a1 = degToRad(endDeg);
  let total = 0;
  let px = rx * Math.cos(a0);
  let py = ry * Math.sin(a0);
  for (let i = 1; i <= steps; i++) {
    const t = a0 + ((a1 - a0) * i) / steps;
    const x = rx * Math.cos(t);
    const y = ry * Math.sin(t);
    total += Math.hypot(x - px, y - py);
    px = x;
    py = y;
  }
  return total;
}

function ellipseRingPath(ex, ey, rxOut, ryOut, rxIn, ryIn) {
  const ox0 = roundCoordinate(ex - rxOut);
  const ox1 = roundCoordinate(ex + rxOut);
  const ix0 = roundCoordinate(ex - rxIn);
  const ix1 = roundCoordinate(ex + rxIn);
  const y = roundCoordinate(ey);
  const rxO = roundCoordinate(rxOut);
  const ryO = roundCoordinate(ryOut);
  const rxI = roundCoordinate(rxIn);
  const ryI = roundCoordinate(ryIn);
  return [
    `M${ox0} ${y}`,
    `A${rxO} ${ryO} 0 1 1 ${ox1} ${y}`,
    `A${rxO} ${ryO} 0 1 1 ${ox0} ${y}Z`,
    `M${ix0} ${y}`,
    `A${rxI} ${ryI} 0 1 0 ${ix1} ${y}`,
    `A${rxI} ${ryI} 0 1 0 ${ix0} ${y}Z`,
  ].join(" ");
}

function ellipseOutlinePath(ex, ey, rx, ry) {
  const x0 = roundCoordinate(ex - rx);
  const x1 = roundCoordinate(ex + rx);
  const y = roundCoordinate(ey);
  const rxR = roundCoordinate(rx);
  const ryR = roundCoordinate(ry);
  return `M${x0} ${y} A${rxR} ${ryR} 0 1 1 ${x1} ${y} A${rxR} ${ryR} 0 1 1 ${x0} ${y}Z`;
}

function ellipseArcPath(ex, ey, rx, ry, startDeg, endDeg, sweep) {
  const [x1, y1] = ellipsePoint(ex, ey, rx, ry, degToRad(startDeg));
  const [x2, y2] = ellipsePoint(ex, ey, rx, ry, degToRad(endDeg));
  return `M${x1} ${y1} A${roundCoordinate(rx)} ${roundCoordinate(ry)} 0 0 ${sweep} ${x2} ${y2}`;
}

export function layoutInterwovenHalo(parameters, measureText, options = {}) {
  const { hub, rings } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const rxOut = HALO.rx + HALO.bandWidth / 2;
  const ryOut = HALO.ry + HALO.bandWidth / 2;
  const rxIn = HALO.rx - HALO.bandWidth / 2;
  const ryIn = HALO.ry - HALO.bandWidth / 2;

  const badgeSize = badgeDimensions(CARD.badgeSize).badgeSize;
  const markerR = markerExtent("sm", "ring");
  const cardTitleStyle = { ...TYPE_SCALE.title, size: Math.min(14, typography.title.size), lineSpacing: Math.min(19, typography.title.lineSpacing) };
  const cardDescStyle = TYPE_SCALE.small;
  const hubLabelStyle = TYPE_SCALE.smallStrong;
  const arcLabelStyle = { ...TYPE_SCALE.bodyStrong, size: HALO.arcLabelSize, lineSpacing: 16 };

  // 1. Measure central hub caption and verify it clears the inner medallion circle.
  const hubLabelBlock = wrapLines(hub.label, { style: hubLabelStyle, maxWidth: HALO.hubTextMaxWidth, wordCap: Infinity, measureText });
  const hubContentH = HALO.hubIconSize + HALO.hubIconGap + hubLabelBlock.height;
  const hubContentHalfH = hubContentH / 2;
  const hubContentHalfW = Math.max(HALO.hubIconSize, hubLabelBlock.width) / 2;
  const hubInnerRadius = Math.max(HALO.hubInnerRingRadius, Math.ceil(Math.hypot(hubContentHalfW, hubContentHalfH)) + 3);
  const hubGrowth = hubInnerRadius - HALO.hubInnerRingRadius;
  const hubRadius = HALO.hubRadius + hubGrowth;

  // 2. Verify each curved arc label fits comfortably on its clear outer arc.
  const arcSpan = ellipseArcLength(HALO.rx, HALO.ry, LOOP_SLOTS[0].arcStartDeg, LOOP_SLOTS[0].arcEndDeg);
  const maxArcTextW = arcSpan - HALO.arcMargin * 2;
  for (let i = 0; i < rings.length; i++) {
    const labelW = measureText(rings[i].label, arcLabelStyle);
    if (labelW > maxArcTextW) {
      throw new TextFitError(`Ring label "${rings[i].label}" exceeds the curved halo arc (${Math.round(labelW)}px > ${Math.round(maxArcTextW)}px)`);
    }
  }

  // 3. Measure all four outer detail cards to share one uniform width and paired row heights.
  const headerChrome = badgeSize + CARD.badgeGap;
  const naturalCardW = Math.max(
    CARD.minWidth,
    ...rings.map((ring) => {
      const titleW = headerChrome + measureText(ring.title, cardTitleStyle);
      const descW = Math.min(measureText(ring.description, cardDescStyle), CARD.maxWidth - CARD.padX * 2);
      return Math.ceil(CARD.padX * 2 + Math.max(titleW, descW));
    }),
  );
  const cardWidth = evenCeil(Math.min(CARD.maxWidth, naturalCardW));
  const titleMaxW = cardWidth - CARD.padX * 2 - headerChrome;
  const descMaxW = cardWidth - CARD.padX * 2;

  const measuredCards = rings.map((ring, index) => {
    const titleBlock = wrapLines(ring.title, { style: cardTitleStyle, maxWidth: titleMaxW, measureText });
    const descBlock = wrapLines(ring.description, { style: cardDescStyle, maxWidth: descMaxW, measureText });
    const headerH = Math.max(badgeSize, titleBlock.height);
    const height = evenCeil(CARD.padY * 2 + headerH + CARD.titleGap + descBlock.height);
    return { index, ring, titleBlock, descBlock, headerH, cardHeight: height };
  });

  const topRowH = Math.max(measuredCards[0].cardHeight, measuredCards[1].cardHeight);
  const bottomRowH = Math.max(measuredCards[2].cardHeight, measuredCards[3].cardHeight);
  const cardGapY = CARD.verticalGap + geom.spacing * 4;
  const totalCardsH = topRowH + cardGapY + bottomRowH;

  // 4. Overall canvas coordinates: left cards | halo cluster | right cards.
  const haloHalfW = HALO.offsetX + rxOut;
  const haloHalfH = HALO.offsetY + ryOut;
  const totalHaloH = haloHalfH * 2;
  const height = evenCeil(Math.max(totalHaloH, totalCardsH) + HALO.padY * 2);
  const cy = roundCoordinate(height / 2);

  const leaderGap = CARD.leaderGap + geom.spacing * 6;
  const cx = evenCeil(cardWidth + leaderGap + haloHalfW);
  const rightCardsX = evenCeil(cx + haloHalfW + leaderGap);
  const width = evenCeil(rightCardsX + cardWidth + 2);

  const cardsTopY = roundCoordinate(cy - totalCardsH / 2);
  const topCardCenterY = roundCoordinate(cardsTopY + topRowH / 2);
  const bottomCardCenterY = roundCoordinate(cardsTopY + topRowH + cardGapY + bottomRowH / 2);

  // 5. Build exact loop geometry, text paths, and leader anchors.
  const loops = measuredCards.map((item, index) => {
    const slot = LOOP_SLOTS[index];
    const ex = roundCoordinate(cx + slot.sx * HALO.offsetX);
    const ey = roundCoordinate(cy + slot.sy * HALO.offsetY);
    const ringD = ellipseRingPath(ex, ey, rxOut, ryOut, rxIn, ryIn);
    const outerRimD = ellipseOutlinePath(ex, ey, rxOut - 0.5, ryOut - 0.5);
    const innerRimD = ellipseOutlinePath(ex, ey, rxIn + 0.5, ryIn + 0.5);
    const textPathD = ellipseArcPath(ex, ey, HALO.rx, HALO.ry, slot.arcStartDeg, slot.arcEndDeg, slot.sweep);

    const cardX = slot.side === "left" ? 1 : rightCardsX;
    const rowH = slot.row === "top" ? topRowH : bottomRowH;
    const cardMidY = slot.row === "top" ? topCardCenterY : bottomCardCenterY;
    const cardY = roundCoordinate(cardMidY - rowH / 2);

    // Anchor the leader horizontally to the loop's actual outer elliptical edge at anchorY.
    const dyFromLoop = Math.max(-ryOut * 0.72, Math.min(ryOut * 0.72, cardMidY - ey));
    const anchorY = roundCoordinate(ey + dyFromLoop);
    const ellipseDx = rxOut * Math.sqrt(Math.max(0, 1 - (dyFromLoop / ryOut) ** 2));
    const rimX = roundCoordinate(ex + slot.sx * ellipseDx);
    const markerX = roundCoordinate(rimX + slot.sx * (CARD.markerGap + markerR));
    const leaderX1 = slot.side === "left" ? roundCoordinate(cardX + cardWidth + 2) : roundCoordinate(markerX + markerR);
    const leaderX2 = slot.side === "left" ? roundCoordinate(markerX - markerR) : roundCoordinate(cardX - 2);

    return {
      ...item,
      slot,
      ex,
      ey,
      ringD,
      outerRimD,
      innerRimD,
      textPathD,
      cardX,
      cardY,
      cardHeight: rowH,
      anchorY,
      markerX,
      leaderX1,
      leaderX2,
    };
  });

  // 6. Four local crossing clip boxes (strictly isolated from the central hub and non-participating loops).
  const crossingBoxes = Object.freeze({
    top: { x: roundCoordinate(cx - 68), y: roundCoordinate(cy - haloHalfH - 8), width: 136, height: roundCoordinate(haloHalfH - HALO.moatRadius + 10) },
    right: { x: roundCoordinate(cx + HALO.moatRadius + 16), y: roundCoordinate(cy - 68), width: roundCoordinate(haloHalfW - HALO.moatRadius), height: 136 },
    bottom: { x: roundCoordinate(cx - 68), y: roundCoordinate(cy + HALO.moatRadius - 2), width: 136, height: roundCoordinate(haloHalfH - HALO.moatRadius + 10) },
    left: { x: roundCoordinate(cx - haloHalfW - 16), y: roundCoordinate(cy - 68), width: roundCoordinate(haloHalfW - HALO.moatRadius), height: 136 },
  });

  return {
    width,
    height,
    cx,
    cy,
    rxOut,
    ryOut,
    cardWidth,
    badgeSize,
    arcSpan,
    hub,
    hubLabelBlock,
    hubContentH,
    hubRadius,
    hubInnerRadius,
    loops,
    crossingBoxes,
  };
}

function renderBand(loop, color, gradId, theme) {
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const outerRimStroke = mixHex(color, "#ffffff", 0.36);
  const innerRimStroke = mixHex(color, colors.strong, 0.28);

  return (
    <g>
      <path d={loop.ringD} fill={isDark ? color : `url(#${gradId})`} fillRule="evenodd" />
      {!isDark ? (
        <>
          <path d={loop.outerRimD} fill="none" stroke={outerRimStroke} strokeWidth={LINE_WIDTHS.hairline} strokeOpacity={0.45} />
          <path d={loop.innerRimD} fill="none" stroke={innerRimStroke} strokeWidth={LINE_WIDTHS.hairline} strokeOpacity={0.3} />
        </>
      ) : null}
    </g>
  );
}

function renderCrossingShadow(overLoop, dx, dy, underBandClipId, boxClipId, theme) {
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const shadowFill = isDark ? colors.surface : colors.strong;
  const softOpacity = isDark ? 0.24 : 0.09;
  const tightOpacity = isDark ? 0.38 : 0.18;

  return (
    <g clipPath={`url(#${boxClipId})`}>
      <g clipPath={`url(#${underBandClipId})`}>
        <path
          d={overLoop.ringD}
          fill={shadowFill}
          fillRule="evenodd"
          fillOpacity={softOpacity}
          transform={`translate(${roundCoordinate(dx * 2.2)} ${roundCoordinate(dy * 2.2)})`}
        />
        <path
          d={overLoop.ringD}
          fill={shadowFill}
          fillRule="evenodd"
          fillOpacity={tightOpacity}
          transform={`translate(${roundCoordinate(dx)} ${roundCoordinate(dy)})`}
        />
      </g>
    </g>
  );
}

export function InterwovenHaloBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";

  const ringColors = seriesColors(layout.loops.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const loopMeta = layout.loops.map((loop, index) => {
    const color = ringColors[index];
    const gradId = scopedId("halo-band-grad", [index, color, loop.ex, loop.ey, isDark ? 1 : 0]);
    const bandClipId = scopedId("halo-band-clip", [index, loop.ex, loop.ey]);
    const textPathId = scopedId("halo-arc-text", [index, loop.ex, loop.ey]);
    return { loop, color, gradId, bandClipId, textPathId };
  });

  const boxClipIds = {
    top: scopedId("halo-cross-top", [layout.cx, layout.cy]),
    right: scopedId("halo-cross-right", [layout.cx, layout.cy]),
    bottom: scopedId("halo-cross-bottom", [layout.cx, layout.cy]),
    left: scopedId("halo-cross-left", [layout.cx, layout.cy]),
  };

  const hubGradId = scopedId("halo-hub-grad", [layout.cx, layout.cy, colors.surface, colors.soft, isDark ? 1 : 0]);
  const hubIconY = roundCoordinate(layout.cy - layout.hubContentH / 2);
  const hubLabelY = roundCoordinate(hubIconY + HALO.hubIconSize + HALO.hubIconGap);

  return (
    <g className="hub-interwoven-halo-loops">
      <defs>
        {loopMeta.map(({ loop, color, gradId, bandClipId, textPathId }) => {
          const lightStop = mixHex(color, "#ffffff", 0.11);
          const darkStop = mixHex(color, colors.strong, 0.11);
          return (
            <React.Fragment key={loop.index}>
              <linearGradient
                id={gradId}
                x1={roundCoordinate(loop.ex - layout.rxOut)}
                y1={roundCoordinate(loop.ey - layout.ryOut)}
                x2={roundCoordinate(loop.ex + layout.rxOut)}
                y2={roundCoordinate(loop.ey + layout.ryOut)}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={lightStop} />
                <stop offset="50%" stopColor={color} />
                <stop offset="100%" stopColor={darkStop} />
              </linearGradient>
              <clipPath id={bandClipId}>
                <path d={loop.ringD} clipRule="evenodd" />
              </clipPath>
              <path id={textPathId} d={loop.textPathD} />
            </React.Fragment>
          );
        })}

        {Object.entries(layout.crossingBoxes).map(([key, box]) => (
          <clipPath key={key} id={boxClipIds[key]}>
            <rect x={box.x} y={box.y} width={box.width} height={box.height} />
          </clipPath>
        ))}

        <linearGradient
          id={hubGradId}
          x1={layout.cx}
          y1={roundCoordinate(layout.cy - layout.hubRadius)}
          x2={layout.cx}
          y2={roundCoordinate(layout.cy + layout.hubRadius)}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={colors.surface} />
          <stop offset="100%" stopColor={colors.soft} />
        </linearGradient>
      </defs>

      {/* Layer 1: Cyclic 4-loop over/under weave (0 over 1, 1 over 2, 2 over 3, 3 over 0) */}
      <g className="halo-weave">
        {/* Base loop 3 (Bottom-Left) */}
        {renderBand(loopMeta[3].loop, loopMeta[3].color, loopMeta[3].gradId, theme)}

        {/* Bottom crossing: Loop 2 (BR) passes OVER Loop 3 (BL) */}
        {renderCrossingShadow(loopMeta[2].loop, -3, 2, loopMeta[3].bandClipId, boxClipIds.bottom, theme)}
        {renderBand(loopMeta[2].loop, loopMeta[2].color, loopMeta[2].gradId, theme)}

        {/* Right crossing: Loop 1 (TR) passes OVER Loop 2 (BR) */}
        {renderCrossingShadow(loopMeta[1].loop, 2, 3, loopMeta[2].bandClipId, boxClipIds.right, theme)}
        {renderBand(loopMeta[1].loop, loopMeta[1].color, loopMeta[1].gradId, theme)}

        {/* Top crossing: Loop 0 (TL) passes OVER Loop 1 (TR) */}
        {renderCrossingShadow(loopMeta[0].loop, 3, 2, loopMeta[1].bandClipId, boxClipIds.top, theme)}
        {renderBand(loopMeta[0].loop, loopMeta[0].color, loopMeta[0].gradId, theme)}

        {/* Left crossing: Loop 3 (BL) passes OVER Loop 0 (TL) via seamless local over-patch */}
        {renderCrossingShadow(loopMeta[3].loop, -2, -3, loopMeta[0].bandClipId, boxClipIds.left, theme)}
        <g clipPath={`url(#${boxClipIds.left})`}>
          {renderBand(loopMeta[3].loop, loopMeta[3].color, loopMeta[3].gradId, theme)}
        </g>
      </g>

      {/* Layer 2: Curved labels along each halo loop's clear outer arc */}
      <g className="halo-arc-labels">
        {loopMeta.map(({ loop, color, textPathId }) => (
          <text
            key={`arc-label-${loop.index}`}
            dy={loop.slot.row === "top" ? HALO.arcLabelTopDy : HALO.arcLabelBottomDy}
            fontSize={HALO.arcLabelSize}
            fontWeight={FONT_WEIGHTS.bold}
            fill={textOn(color)}
            textAnchor="middle"
          >
            <textPath href={`#${textPathId}`} startOffset={roundCoordinate(layout.arcSpan / 2)}>
              {loop.ring.label}
            </textPath>
          </text>
        ))}
      </g>

      {/* Layer 3: Central hub moat & raised circular medallion */}
      <g className="halo-central-hub">
        <circle
          cx={layout.cx}
          cy={layout.cy}
          r={Math.max(HALO.moatRadius, layout.hubRadius + 14)}
          fill={colors.soft}
          stroke={colors.edge}
          strokeWidth={LINE_WIDTHS.hairline}
        />
        {!isDark ? (
          <>
            <circle cx={layout.cx} cy={roundCoordinate(layout.cy + 6)} r={layout.hubRadius + 1} fill={colors.strong} fillOpacity={0.05} />
            <circle cx={layout.cx} cy={roundCoordinate(layout.cy + 3)} r={layout.hubRadius} fill={colors.strong} fillOpacity={0.09} />
          </>
        ) : null}
        <circle
          cx={layout.cx}
          cy={layout.cy}
          r={layout.hubRadius}
          fill={isDark ? colors.surface : `url(#${hubGradId})`}
          stroke={colors.edge}
          strokeWidth={LINE_WIDTHS.hairline}
        />
        <circle
          cx={layout.cx}
          cy={layout.cy}
          r={layout.hubInnerRadius}
          fill="none"
          stroke={colors.rule}
          strokeWidth={LINE_WIDTHS.hairline}
          strokeOpacity={0.55}
        />
        <StableIcon
          icon={layout.hub.icon}
          x={roundCoordinate(layout.cx - HALO.hubIconSize / 2)}
          y={hubIconY}
          size={HALO.hubIconSize}
          color={colors.accent}
        />
        <TextLines
          textLines={layout.hubLabelBlock}
          x={layout.cx}
          y={hubLabelY}
          anchor="middle"
          textColor={colors.strong}
        />
      </g>

      {/* Layer 4: Horizontal leaders and aligned outer detail cards */}
      <g className="halo-detail-cards">
        {loopMeta.map(({ loop, color }) => {
          const titleInk = accentShade(color, theme);
          const badgeX = roundCoordinate(loop.cardX + CARD.padX);
          const headerTopY = roundCoordinate(loop.cardY + CARD.padY);
          const badgeY = roundCoordinate(headerTopY + (loop.headerH - layout.badgeSize) / 2);
          const titleX = roundCoordinate(badgeX + layout.badgeSize + CARD.badgeGap);
          const titleY = roundCoordinate(headerTopY + (loop.headerH - loop.titleBlock.height) / 2);
          const descY = roundCoordinate(headerTopY + loop.headerH + CARD.titleGap);

          return (
            <g key={`card-${loop.index}`} className="halo-detail-card">
              <Connector
                x1={loop.leaderX1}
                y1={loop.anchorY}
                x2={loop.leaderX2}
                y2={loop.anchorY}
                color={mixHex(color, colors.line, 0.5)}
                lineWidth={LINE_WIDTHS.hairline}
                dash="dotted"
              />
              <Marker x={loop.markerX} y={loop.anchorY} size="sm" kind="ring" color={color} backdrop={colors.surface} />
              <Surface
                x={loop.cardX}
                y={loop.cardY}
                width={layout.cardWidth}
                height={loop.cardHeight}
                fill={colors.surface}
                border={colors.edge}
                borderWidth={LINE_WIDTHS.hairline}
                radius={CARD.radius}
                lift={false}
                finish="flat"
              />
              <Badge
                x={badgeX}
                y={badgeY}
                size={CARD.badgeSize}
                icon={loop.ring.icon}
                color={color}
                variant="tint"
              />
              <TextLines textLines={loop.titleBlock} x={titleX} y={titleY} textColor={titleInk} />
              <TextLines textLines={loop.descBlock} x={badgeX} y={descY} textColor={colors.body} />
            </g>
          );
        })}
      </g>
    </g>
  );
}
