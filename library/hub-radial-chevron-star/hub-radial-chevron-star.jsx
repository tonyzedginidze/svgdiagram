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
  accentTint,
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

// Faceted radial star-chevron wheel, central hub medallion, and outer V-notch icon cradles.
const STAR = Object.freeze({
  hubOuterR: 32,
  hubInnerR: 25,
  hubIconSize: 22,
  innerTipR: 40,
  shoulderR: 92,
  outerNotchR: 98,
  outerTipR: 162,
  indexR: 72,
  iconCradleR: 136,
  cradleRadius: 16,
  cradleIconSize: 16,
  topPad: 12,
  bottomPad: 12,
});

// Balanced left and right detail cards with numbered pills and orthogonal leaders.
const CARD = Object.freeze({
  minWidth: 230,
  maxWidth: 256,
  padX: 13,
  padY: 9,
  titleGap: 3,
  radius: 10,
  rowGap: 12,
  sideGap: 40,
  markerGap: 6,
});

function polyPath(points) {
  return `M${points.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}Z`;
}

// Local radial-to-canvas point: lx along outward ray at angleDeg (CW from 12 o'clock), ly perpendicular CW.
function radialPt(cx, cy, angleDeg, lx, ly) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const ux = Math.cos(rad);
  const uy = Math.sin(rad);
  const vx = -uy;
  const vy = ux;
  return [roundCoordinate(cx + lx * ux + ly * vx), roundCoordinate(cy + lx * uy + ly * vy)];
}

// Evenly spaced clockwise angles offset by half a wedge so chevrons split cleanly into right and left columns.
function chevronAngles(count) {
  const step = 360 / count;
  const start = count % 2 === 0 ? step / 2 : step * 0.42;
  return Array.from({ length: count }, (_, i) => roundCoordinate((start + i * step) % 360));
}

export function layoutRadialChevronStar(parameters, measureText, options = {}) {
  const { hub, satellites } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const count = satellites.length;

  const cardTitleStyle = { ...TYPE_SCALE.title, size: Math.min(13.5, typography.title.size), lineSpacing: Math.min(18, typography.title.lineSpacing) };
  const cardDescStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  // 1. Measure compact side detail cards with numbered pills at a shared uniform width and height.
  const pills = satellites.map((_, idx) => measurePill(String(idx + 1).padStart(2, "0"), { size: "sm", measureText }));
  const naturalCardW = Math.max(
    CARD.minWidth,
    ...satellites.map((sat, idx) => {
      const titleW = measureText(sat.title, cardTitleStyle) + pills[idx].width + 8;
      const descW = measureText(sat.description, cardDescStyle);
      return Math.ceil(CARD.padX * 2 + Math.max(titleW, Math.min(descW, CARD.maxWidth - CARD.padX * 2)));
    }),
  );
  const cardWidth = evenCeil(Math.min(CARD.maxWidth, naturalCardW));
  const cardTextW = cardWidth - CARD.padX * 2;

  const angles = chevronAngles(count);
  const measuredSats = satellites.map((sat, index) => {
    const pill = pills[index];
    const angle = angles[index];
    const side = angle > 0 && angle < 180 ? "right" : "left";
    const titleMaxW = Math.max(84, cardTextW - pill.width - 8);
    const titleBlock = wrapLines(sat.title, { style: cardTitleStyle, maxWidth: titleMaxW, measureText });
    const descBlock = wrapLines(sat.description, { style: cardDescStyle, maxWidth: cardTextW, measureText });
    const headerH = Math.max(titleBlock.height, pill.height);
    const cardHeight = evenCeil(CARD.padY * 2 + headerH + CARD.titleGap + descBlock.height);
    return { index, code: String(index + 1).padStart(2, "0"), sat, pill, angle, side, titleBlock, descBlock, headerH, cardHeight };
  });

  const uniformCardH = Math.max(...measuredSats.map((m) => m.cardHeight));

  // Sort each column strictly top-to-bottom by vertical position (-cos(angle)) so elbow leaders never cross.
  const sortTopToBottom = (a, b) => -Math.cos((a.angle * Math.PI) / 180) - -Math.cos((b.angle * Math.PI) / 180);
  const leftItems = measuredSats.filter((m) => m.side === "left").sort(sortTopToBottom);
  const rightItems = measuredSats.filter((m) => m.side === "right").sort(sortTopToBottom);

  const maxRows = Math.max(leftItems.length, rightItems.length);
  const rowGap = CARD.rowGap + geom.spacing * 2;
  const cardsStackH = maxRows * uniformCardH + (maxRows - 1) * rowGap;

  // 2. Compute exact star outer reach and center between the balanced left/right card columns.
  const halfWedgeRad = ((360 / count) * 0.36 * Math.PI) / 180;
  const wingHalfW = roundCoordinate(Math.min(30, STAR.shoulderR * Math.sin(halfWedgeRad) * 0.92));
  const starReach = Math.hypot(STAR.outerTipR, wingHalfW);

  const sideGap = CARD.sideGap + geom.spacing * 6;
  const leftCardX = 2;
  const cx = evenCeil(leftCardX + cardWidth + sideGap + starReach);
  const rightCardX = evenCeil(cx + starReach + sideGap);
  const width = evenCeil(rightCardX + cardWidth + 2);

  const bodyH = Math.max(starReach * 2, cardsStackH);
  const cy = evenCeil(STAR.topPad + bodyH / 2);
  const height = evenCeil(cy + bodyH / 2 + STAR.bottomPad);

  // 3. Build faceted 3D chevron wings (left lit facet + right shaded facet + central ridge) and icon cradle centers.
  const chevronGeom = measuredSats.map((m) => {
    const a = m.angle;
    const innerTip = radialPt(cx, cy, a, STAR.innerTipR, 0);
    const outerNotch = radialPt(cx, cy, a, STAR.outerNotchR, 0);
    const shoulderL = radialPt(cx, cy, a, STAR.shoulderR, -wingHalfW);
    const shoulderR = radialPt(cx, cy, a, STAR.shoulderR, wingHalfW);
    const outerTipL = radialPt(cx, cy, a, STAR.outerTipR, -wingHalfW);
    const outerTipR = radialPt(cx, cy, a, STAR.outerTipR, wingHalfW);

    const facetLeftD = polyPath([innerTip, shoulderL, outerTipL, outerNotch]);
    const facetRightD = polyPath([innerTip, outerNotch, outerTipR, shoulderR]);
    const indexPt = radialPt(cx, cy, a, STAR.indexR, 0);
    const cradlePt = radialPt(cx, cy, a, STAR.iconCradleR, 0);

    return {
      innerTip,
      outerNotch,
      facetLeftD,
      facetRightD,
      indexPt,
      cradlePt,
    };
  });

  // 4. Place balanced side cards and route staggered non-crossing orthogonal elbow leaders to each V-notch cradle.
  const placeColumn = (colItems, isLeft) => {
    const colH = colItems.length * uniformCardH + (colItems.length - 1) * rowGap;
    const startY = roundCoordinate(cy - colH / 2);
    const cardX = isLeft ? leftCardX : rightCardX;

    return colItems.map((item, rowIdx) => {
      const cardY = roundCoordinate(startY + rowIdx * (uniformCardH + rowGap));
      const cardMidY = roundCoordinate(cardY + uniformCardH / 2);
      const geomItem = chevronGeom[item.index];
      const [crx, cry] = geomItem.cradlePt;

      const cardEdgeX = isLeft ? roundCoordinate(cardX + cardWidth + 2) : roundCoordinate(cardX - 2);
      const markerX = isLeft ? roundCoordinate(cardEdgeX + CARD.markerGap + markerR) : roundCoordinate(cardEdgeX - CARD.markerGap - markerR);
      const leaderStartX = isLeft ? roundCoordinate(markerX + markerR) : roundCoordinate(markerX - markerR);

      // Attach cleanly to the outer side of the chevron's outer silhouette/cradle.
      const attachX = isLeft
        ? roundCoordinate(Math.min(crx - STAR.cradleRadius - 6, cx - STAR.outerTipR * Math.abs(Math.sin((item.angle * Math.PI) / 180)) - 10))
        : roundCoordinate(Math.max(crx + STAR.cradleRadius + 6, cx + STAR.outerTipR * Math.abs(Math.sin((item.angle * Math.PI) / 180)) + 10));

      // Stagger elbowX slightly per row from outer to inner so vertical segments never overlap.
      const distFromMid = Math.abs(rowIdx - (colItems.length - 1) / 2);
      const stagger = roundCoordinate(distFromMid * 6);
      const elbowX = isLeft
        ? roundCoordinate(Math.max(leaderStartX + 8, cx - starReach - 18 + stagger))
        : roundCoordinate(Math.min(leaderStartX - 8, cx + starReach + 18 - stagger));

      const points = Math.abs(cardMidY - cry) <= 2
        ? [
            [leaderStartX, cardMidY],
            [attachX, cardMidY],
          ]
        : [
            [leaderStartX, cardMidY],
            [elbowX, cardMidY],
            [elbowX, cry],
            [attachX, cry],
          ];

      return {
        ...item,
        ...geomItem,
        isLeft,
        cardX,
        cardY,
        cardMidY,
        cardHeight: uniformCardH,
        markerX,
        points,
      };
    });
  };

  const placedSatellites = [...placeColumn(leftItems, true), ...placeColumn(rightItems, false)].sort((a, b) => a.index - b.index);

  return {
    width,
    height,
    cx,
    cy,
    cardWidth,
    hub,
    satellites: placedSatellites,
  };
}

export function RadialChevronStarBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const satColors = seriesColors(layout.satellites.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const hubGradId = scopedId("rcs-hub", [layout.cx, layout.cy, isDark ? 1 : 0]);
  const hubTop = isDark ? mixHex(colors.surface, "#ffffff", 0.08) : mixHex(colors.strong, "#ffffff", 0.14);
  const hubBot = isDark ? colors.soft : colors.strong;
  const hubInk = textOn(hubBot);

  return (
    <g className="hub-radial-chevron-star">
      <defs>
        <linearGradient
          id={hubGradId}
          x1="0"
          y1={roundCoordinate(layout.cy - STAR.hubInnerR)}
          x2="0"
          y2={roundCoordinate(layout.cy + STAR.hubInnerR)}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={hubTop} />
          <stop offset="100%" stopColor={hubBot} />
        </linearGradient>

        {layout.satellites.map((item) => {
          const color = satColors[item.index];
          const litId = scopedId("rcs-fl", [item.index, color, item.innerTip[0], item.outerNotch[0], isDark ? 1 : 0]);
          const shdId = scopedId("rcs-fr", [item.index, color, item.innerTip[0], item.outerNotch[0], isDark ? 1 : 0]);
          const litOuter = mixHex(color, "#ffffff", isDark ? 0.14 : 0.2);
          const shdInner = mixHex(color, colors.strong, isDark ? 0.3 : 0.2);
          const shdOuter = mixHex(color, colors.strong, isDark ? 0.18 : 0.1);
          return (
            <React.Fragment key={`grads-${item.index}`}>
              <linearGradient
                id={litId}
                x1={item.innerTip[0]}
                y1={item.innerTip[1]}
                x2={item.outerNotch[0]}
                y2={item.outerNotch[1]}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={color} />
                <stop offset="100%" stopColor={litOuter} />
              </linearGradient>
              <linearGradient
                id={shdId}
                x1={item.innerTip[0]}
                y1={item.innerTip[1]}
                x2={item.outerNotch[0]}
                y2={item.outerNotch[1]}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={shdInner} />
                <stop offset="100%" stopColor={shdOuter} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Orthogonal dotted leaders linking side cards to their radial chevrons */}
      {layout.satellites.map((item) => {
        const color = satColors[item.index];
        return (
          <g key={`leader-${item.index}`} className="star-chevron-leader">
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

      {/* Layer 2: Faceted 3D inward-pointing radial star-chevrons + outer V-notch icon cradles */}
      {layout.satellites.map((item) => {
        const color = satColors[item.index];
        const litId = scopedId("rcs-fl", [item.index, color, item.innerTip[0], item.outerNotch[0], isDark ? 1 : 0]);
        const shdId = scopedId("rcs-fr", [item.index, color, item.innerTip[0], item.outerNotch[0], isDark ? 1 : 0]);
        const hiStroke = mixHex(color, "#ffffff", 0.5);
        const numInk = textOn(color);
        const iconInk = accentShade(color, theme);
        const wash = accentTint(color, theme);
        const [ix, iy] = item.indexPt;
        const [crx, cry] = item.cradlePt;

        return (
          <g key={`chev-${item.index}`} className="star-chevron-wedge">
            <path d={item.facetLeftD} fill={`url(#${litId})`} stroke={`url(#${litId})`} strokeWidth={0.5} />
            <path d={item.facetRightD} fill={`url(#${shdId})`} />
            <line
              x1={item.innerTip[0]}
              y1={item.innerTip[1]}
              x2={item.outerNotch[0]}
              y2={item.outerNotch[1]}
              stroke={hiStroke}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeOpacity={0.55}
            />
            {/* Bold step index near inner point */}
            <text
              x={ix}
              y={centeredBaseline(iy - 7, { size: 11.5, lineSpacing: 14 })}
              textAnchor="middle"
              fontSize={11.5}
              fontWeight={FONT_WEIGHTS.bold}
              fill={numInk}
            >
              {item.code}
            </text>
            {/* Outer V-notch circular icon cradle */}
            <circle cx={crx} cy={cry} r={STAR.cradleRadius} fill={colors.surface} stroke={colors.edge} strokeWidth={LINE_WIDTHS.hairline} />
            <circle cx={crx} cy={cry} r={roundCoordinate(STAR.cradleRadius - 2.5)} fill={wash} />
            <StableIcon
              icon={item.sat.icon}
              x={roundCoordinate(crx - STAR.cradleIconSize / 2)}
              y={roundCoordinate(cry - STAR.cradleIconSize / 2)}
              size={STAR.cradleIconSize}
              color={iconInk}
            />
          </g>
        );
      })}

      {/* Layer 3: Layered dark central hub medallion */}
      <g className="star-chevron-hub">
        <circle cx={layout.cx} cy={layout.cy} r={STAR.hubOuterR} fill={colors.soft} stroke={colors.edge} strokeWidth={LINE_WIDTHS.hairline} />
        <circle cx={layout.cx} cy={layout.cy} r={STAR.hubInnerR} fill={`url(#${hubGradId})`} />
        <circle
          cx={layout.cx}
          cy={layout.cy}
          r={roundCoordinate(STAR.hubInnerR - 1)}
          fill="none"
          stroke="#ffffff"
          strokeWidth={LINE_WIDTHS.hairline}
          strokeOpacity={isDark ? 0.16 : 0.25}
        />
        <StableIcon
          icon={layout.hub.icon}
          x={roundCoordinate(layout.cx - STAR.hubIconSize / 2)}
          y={roundCoordinate(layout.cy - STAR.hubIconSize / 2)}
          size={STAR.hubIconSize}
          color={hubInk}
        />
      </g>

      {/* Layer 4: Balanced left and right numbered detail cards */}
      {layout.satellites.map((item) => {
        const color = satColors[item.index];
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
          <g key={`card-${item.index}`} className="star-chevron-card">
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
    </g>
  );
}
