import React from "react";
import {
  Connector,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Marker,
  Pill,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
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

// Parametric N-fold twisted ribbon aperture ring geometry.
const RING = Object.freeze({
  innerRadius: 90,
  outerRadius: 158,
  numeralSize: 15,
  padY: 16,
});

// Balanced left/right Surface detail cards and non-crossing orthogonal leaders.
const CARD = Object.freeze({
  minWidth: 218,
  maxWidth: 254,
  padX: 14,
  padY: 10,
  pillGap: 8,
  titleGap: 5,
  verticalGap: 14,
  radius: 10,
  sideGap: 44,
  markerGap: 6,
});

function polar(cx, cy, r, rad) {
  return [roundCoordinate(cx + r * Math.cos(rad)), roundCoordinate(cy + r * Math.sin(rad))];
}

// Build one curved aperture strap centered at theta0 with angular step delta.
// Each strap's leading tail tucks cleanly behind the next strap's rising outer edge for a continuous Mobius silhouette.
function buildStrapPath(cx, cy, theta0, delta, rIn, rOut) {
  const pt = (r, frac) => polar(cx, cy, r, theta0 + frac * delta);
  const band = rOut - rIn;

  // Trailing inner root tucked behind previous strap -> smooth convex outer crest -> tucked leading tail -> inner aperture edge.
  const a = pt(rIn, -0.52);
  const b = pt(rOut, -0.04);
  const c = pt(rOut * 0.91, 0.72);
  const d = pt(rIn, 0.52);

  const ab1 = pt(rIn + band * 0.56, -0.5);
  const ab2 = pt(rOut * 0.99, -0.3);

  const bc1 = pt(rOut * 1.01, 0.26);
  const bc2 = pt(rOut * 0.97, 0.52);

  const cd1 = pt(rIn + band * 0.58, 0.68);
  const cd2 = pt(rIn + band * 0.16, 0.58);

  const da1 = pt(rIn * 0.96, 0.18);
  const da2 = pt(rIn * 0.96, -0.2);

  return [
    `M${a[0]} ${a[1]}`,
    `C${ab1[0]} ${ab1[1]} ${ab2[0]} ${ab2[1]} ${b[0]} ${b[1]}`,
    `C${bc1[0]} ${bc1[1]} ${bc2[0]} ${bc2[1]} ${c[0]} ${c[1]}`,
    `C${cd1[0]} ${cd1[1]} ${cd2[0]} ${cd2[1]} ${d[0]} ${d[1]}`,
    `C${da1[0]} ${da1[1]} ${da2[0]} ${da2[1]} ${a[0]} ${a[1]}Z`,
  ].join(" ");
}

// Build a clean wedge clip path covering strap 0's trailing half so strap 0 closes seamlessly OVER strap N-1.
function buildClosingWedgePath(cx, cy, theta0, delta, rOuterClip) {
  const aStart = theta0 - delta * 0.72;
  const aEnd = theta0 + delta * 0.12;
  const p1 = polar(cx, cy, rOuterClip, aStart);
  const p2 = polar(cx, cy, rOuterClip, aEnd);
  return `M${cx} ${cy} L${p1[0]} ${p1[1]} A${rOuterClip} ${rOuterClip} 0 0 1 ${p2[0]} ${p2[1]} Z`;
}

export function layoutTwistedApertureRing(parameters, measureText, options = {}) {
  const { stages } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const count = stages.length;

  const cardTitleStyle = { ...TYPE_SCALE.title, size: Math.min(13.5, typography.title.size), lineSpacing: Math.min(18, typography.title.lineSpacing) };
  const cardDescStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  // 1. Measure numbered pills and detail cards for uniform width and height.
  const measured = stages.map((stage, index) => {
    const number = String(index + 1).padStart(2, "0");
    const pill = measurePill(number, { size: "sm", measureText });
    return { index, number, stage, pill };
  });

  const maxPillW = Math.max(...measured.map((m) => m.pill.width));
  const naturalCardW = Math.max(
    CARD.minWidth,
    ...measured.map((m) => {
      const titleW = maxPillW + CARD.pillGap + measureText(m.stage.title, cardTitleStyle);
      const descW = Math.min(measureText(m.stage.description, cardDescStyle), CARD.maxWidth - CARD.padX * 2);
      return Math.ceil(CARD.padX * 2 + Math.max(titleW, descW));
    }),
  );
  const cardWidth = evenCeil(Math.min(CARD.maxWidth, naturalCardW));
  const titleMaxW = cardWidth - CARD.padX * 2 - maxPillW - CARD.pillGap;
  const descMaxW = cardWidth - CARD.padX * 2;

  const cards = measured.map((m) => {
    const titleBlock = wrapLines(m.stage.title, { style: cardTitleStyle, maxWidth: titleMaxW, measureText });
    const descBlock = wrapLines(m.stage.description, { style: cardDescStyle, maxWidth: descMaxW, measureText });
    const headerH = Math.max(m.pill.height, titleBlock.height);
    const cardHeight = evenCeil(CARD.padY * 2 + headerH + CARD.titleGap + descBlock.height);
    return { ...m, titleBlock, descBlock, headerH, cardHeight };
  });

  const uniformCardH = Math.max(...cards.map((c) => c.cardHeight));
  const cardGapY = CARD.verticalGap + geom.spacing * 3;

  // Split right (01..ceil(N/2)) and left (N..ceil(N/2)+1, ordered top-to-bottom).
  const rightCount = Math.ceil(count / 2);
  const rightItems = cards.slice(0, rightCount);
  const leftItems = [...cards.slice(rightCount)].reverse();
  const maxColCount = Math.max(rightItems.length, leftItems.length);
  const maxColH = maxColCount * uniformCardH + Math.max(0, maxColCount - 1) * cardGapY;

  // 2. Canvas coordinates centered on the aperture ring.
  const ringReach = RING.outerRadius + 10;
  const height = evenCeil(Math.max(ringReach * 2, maxColH) + RING.padY * 2);
  const cy = roundCoordinate(height / 2);

  const sideGap = CARD.sideGap + geom.spacing * 5;
  const cx = evenCeil(cardWidth + sideGap + ringReach);
  const rightCardsX = evenCeil(cx + ringReach + sideGap);
  const width = evenCeil(rightCardsX + cardWidth + 2);

  const delta = (Math.PI * 2) / count;
  const thetaStart = -Math.PI / 2;
  const rMid = RING.innerRadius + (RING.outerRadius - RING.innerRadius) * 0.56;

  // 3. Build parametric strap paths, label coordinates, and non-crossing leaders.
  const placeColumn = (items, side, cardX) => {
    const colH = items.length * uniformCardH + Math.max(0, items.length - 1) * cardGapY;
    const startY = roundCoordinate(cy - colH / 2);
    const sideSign = side === "right" ? 1 : -1;

    return items.map((item, row) => {
      const theta = thetaStart + item.index * delta;
      const d = buildStrapPath(cx, cy, theta, delta, RING.innerRadius, RING.outerRadius);
      const [numX, numY] = polar(cx, cy, rMid, theta - 0.04 * delta);

      // Anchor marker cleanly outside the outer shoulder of this strap.
      const anchorOffset = item.index === 0 ? 0.14 : item.index === rightCount - 1 && count % 2 === 1 ? -0.1 : 0;
      const anchorTheta = theta + anchorOffset * delta;
      const [rimX, rimY] = polar(cx, cy, RING.outerRadius + 5, anchorTheta);
      const markerX = roundCoordinate(rimX + sideSign * (CARD.markerGap + markerR));
      const markerY = roundCoordinate(rimY);

      const cardY = roundCoordinate(startY + row * (uniformCardH + cardGapY));
      const cardMidY = roundCoordinate(cardY + uniformCardH / 2);
      const cardEdgeX = side === "right" ? roundCoordinate(cardX - 2) : roundCoordinate(cardX + cardWidth + 2);
      const leaderStartX = roundCoordinate(markerX + sideSign * markerR);

      // Stagger vertical elbow X gently from outer rows inward so neighboring leaders never overlap.
      const distFromMid = Math.abs(row - (items.length - 1) / 2);
      const elbowInset = 14 + Math.round(distFromMid * 6);
      const elbowX = roundCoordinate(cardEdgeX - sideSign * elbowInset);

      const routePoints = Math.abs(markerY - cardMidY) <= 2
        ? [[leaderStartX, cardMidY], [cardEdgeX, cardMidY]]
        : [
            [leaderStartX, markerY],
            [elbowX, markerY],
            [elbowX, cardMidY],
            [cardEdgeX, cardMidY],
          ];

      // Gradient endpoints tangent to each strap's clockwise sweep.
      const [g1x, g1y] = polar(cx, cy, RING.outerRadius, theta - 0.35 * delta);
      const [g2x, g2y] = polar(cx, cy, RING.innerRadius, theta + 0.45 * delta);

      // Shadow offset vector pushing strap i's rising edge slightly clockwise onto strap i-1.
      const shadowAngle = theta + Math.PI / 2;
      const shadowDx = roundCoordinate(Math.cos(shadowAngle) * 5);
      const shadowDy = roundCoordinate(Math.sin(shadowAngle) * 5);

      return {
        ...item,
        side,
        theta,
        d,
        numX,
        numY,
        g1x,
        g1y,
        g2x,
        g2y,
        shadowDx,
        shadowDy,
        cardX,
        cardY,
        cardHeight: uniformCardH,
        cardMidY,
        markerX,
        markerY,
        routePoints,
      };
    });
  };

  const straps = [...placeColumn(rightItems, "right", rightCardsX), ...placeColumn(leftItems, "left", 1)].sort(
    (a, b) => a.index - b.index,
  );
  const closingWedgeD = buildClosingWedgePath(cx, cy, thetaStart, delta, RING.outerRadius + 24);

  return {
    width,
    height,
    cx,
    cy,
    cardWidth,
    closingWedgeD,
    straps,
  };
}

export function TwistedApertureRingBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";

  const strapColors = seriesColors(layout.straps.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const closingClipId = scopedId("aperture-close-clip", [layout.cx, layout.cy, layout.straps.length]);

  const strapMeta = layout.straps.map((strap, index) => {
    const color = strapColors[index];
    const gradId = scopedId("aperture-grad", [index, color, strap.g1x, strap.g1y, isDark ? 1 : 0]);
    const clipId = scopedId("aperture-strap-clip", [index, strap.numX, strap.numY]);
    return { strap, color, gradId, clipId };
  });

  const renderStrapShape = (meta) => {
    const { strap, color, gradId } = meta;
    return (
      <g>
        <path d={strap.d} fill={isDark ? color : `url(#${gradId})`} />
        {!isDark ? (
          <path
            d={strap.d}
            fill="none"
            stroke={mixHex(color, "#ffffff", 0.36)}
            strokeWidth={LINE_WIDTHS.hairline}
            strokeOpacity={0.38}
          />
        ) : null}
      </g>
    );
  };

  const renderFoldShadow = (overMeta, underMeta) => {
    const shadowFill = isDark ? colors.surface : colors.strong;
    const softOp = isDark ? 0.24 : 0.1;
    const tightOp = isDark ? 0.42 : 0.22;
    return (
      <g clipPath={`url(#${underMeta.clipId})`}>
        <path
          d={overMeta.strap.d}
          fill={shadowFill}
          fillOpacity={softOp}
          transform={`translate(${roundCoordinate(overMeta.strap.shadowDx * 1.9)} ${roundCoordinate(overMeta.strap.shadowDy * 1.9)})`}
        />
        <path
          d={overMeta.strap.d}
          fill={shadowFill}
          fillOpacity={tightOp}
          transform={`translate(${overMeta.strap.shadowDx} ${overMeta.strap.shadowDy})`}
        />
      </g>
    );
  };

  return (
    <g className="cycle-twisted-aperture-ring">
      <defs>
        {strapMeta.map(({ strap, color, gradId, clipId }) => {
          const litStop = mixHex(color, "#ffffff", 0.14);
          const deepStop = mixHex(color, colors.strong, 0.12);
          return (
            <React.Fragment key={strap.index}>
              <linearGradient id={gradId} x1={strap.g1x} y1={strap.g1y} x2={strap.g2x} y2={strap.g2y} gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor={litStop} />
                <stop offset="55%" stopColor={color} />
                <stop offset="100%" stopColor={deepStop} />
              </linearGradient>
              <clipPath id={clipId}>
                <path d={strap.d} />
              </clipPath>
            </React.Fragment>
          );
        })}

        <clipPath id={closingClipId}>
          <path d={layout.closingWedgeD} />
        </clipPath>
      </defs>

      {/* Layer 1: Subtle grounded floor shadow under the ring (Light mode only) */}
      {!isDark ? (
        <ellipse
          cx={layout.cx}
          cy={roundCoordinate(layout.cy + RING.outerRadius + 6)}
          rx={roundCoordinate(RING.outerRadius * 0.62)}
          ry={7}
          fill={colors.strong}
          fillOpacity={0.07}
        />
      ) : null}

      {/* Layer 2: Cyclic N-fold twisted aperture ring (Pass 1: 0..N-1 with fold shadows; Pass 2: strap 0 over strap N-1) */}
      <g className="aperture-straps">
        {strapMeta.map((meta, index) => (
          <React.Fragment key={`strap-${index}`}>
            {index > 0 ? renderFoldShadow(meta, strapMeta[index - 1]) : null}
            {renderStrapShape(meta)}
          </React.Fragment>
        ))}

        {/* Closing seamless over-patch: Strap 0 sweeps over Strap N-1 with its fold-crease shadow */}
        <g clipPath={`url(#${closingClipId})`}>
          {renderFoldShadow(strapMeta[0], strapMeta.at(-1))}
          {renderStrapShape(strapMeta[0])}
        </g>
      </g>

      {/* Layer 3: Upright step numerals centered on each strap shoulder */}
      <g className="aperture-numerals">
        {strapMeta.map(({ strap, color }) => (
          <text
            key={`num-${strap.index}`}
            x={strap.numX}
            y={strap.numY}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={RING.numeralSize}
            fontWeight={FONT_WEIGHTS.bold}
            fill={textOn(color)}
          >
            {strap.number}
          </text>
        ))}
      </g>

      {/* Layer 4: Balanced left/right Surface detail cards with numbered Pills and non-crossing leaders */}
      <g className="aperture-detail-cards">
        {strapMeta.map(({ strap, color }) => {
          const titleInk = accentShade(color, theme);
          const pillX = roundCoordinate(strap.cardX + CARD.padX);
          const headerTopY = roundCoordinate(strap.cardY + CARD.padY);
          const pillY = roundCoordinate(headerTopY + (strap.headerH - strap.pill.height) / 2);
          const titleX = roundCoordinate(pillX + strap.pill.width + CARD.pillGap);
          const titleY = roundCoordinate(headerTopY + (strap.headerH - strap.titleBlock.height) / 2);
          const descY = roundCoordinate(headerTopY + strap.headerH + CARD.titleGap);

          return (
            <g key={`card-${strap.index}`} className="aperture-detail-card">
              <Connector
                points={strap.routePoints}
                route="orthogonal"
                color={mixHex(color, colors.line, 0.5)}
                lineWidth={LINE_WIDTHS.hairline}
                dash="dotted"
              />
              <Marker x={strap.markerX} y={strap.markerY} size="sm" kind="ring" color={color} backdrop={colors.surface} />
              <Surface
                x={strap.cardX}
                y={strap.cardY}
                width={layout.cardWidth}
                height={strap.cardHeight}
                fill={colors.surface}
                border={colors.edge}
                borderWidth={LINE_WIDTHS.hairline}
                radius={CARD.radius}
                lift={false}
                finish="flat"
              />
              <Pill x={pillX} y={pillY} pill={strap.pill} color={color} variant="tint" />
              <TextLines textLines={strap.titleBlock} x={titleX} y={titleY} textColor={titleInk} />
              <TextLines textLines={strap.descBlock} x={pillX} y={descY} textColor={colors.body} />
            </g>
          );
        })}
      </g>
    </g>
  );
}
