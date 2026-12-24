import React from "react";
import {
  englishLabels,
  Badge,
  Connector,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Marker,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  amountFormatter,
  badgeDimensions,
  centeredBaseline,
  evenCeil,
  itemColors,
  markerExtent,
  measureLines,
  mixHex,
  rampColors,
  roundCoordinate,
  scopedId,
  textOn,
  useTheme,
  wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Geometry of each ascending 3D cylindrical tier: elliptical top deck, curved wall, diagonal step offset, and shadows.
export const TIER = Object.freeze({
  rx: 88,
  ry: 25,
  stepDx: 86,
  defaultWallH: 74,
  minWallH: 50,
  maxWallH: 104,
  topPad: 14,
  leftPad: 10,
  badgeSize: "sm",
  exposedIconOffsetX: -42,
  wallNumeralOffsetX: 54,
  castShadowDx: -4,
  castShadowDy: 4,
  floorShadowDx: 3,
  floorShadowDy: 8,
  floorShadowRx: 94,
  floorShadowRy: 27,
});

// Geometry of the stair-stepped right-hand callout cards and their leader connectors.
const CARD = Object.freeze({
  minWidth: 236,
  maxWidth: 268,
  padX: 14,
  padY: 9,
  codeGap: 7,
  valueGap: 8,
  descGap: 4,
  rowGap: 8,
  connectorGap: 32,
  elbowBend: 14,
  markerSize: "sm",
  upperClearGap: 6,
});

const CODE_STYLE = Object.freeze({
  ...TYPE_SCALE.smallStrong,
  weight: FONT_WEIGHTS.bold,
});

const WALL_NUMERAL_STYLE = Object.freeze({
  size: 15,
  weight: FONT_WEIGHTS.bold,
  lineSpacing: 18,
});

// Closed cylindrical wall path from topY down to botY with elliptical top and bottom rims.
function cylinderWallPath(cx, topY, botY, rx, ry) {
  const [l, r, ty, by] = [cx - rx, cx + rx, topY, botY].map(roundCoordinate);
  return `M${l} ${ty}V${by}A${rx} ${ry} 0 0 0 ${r} ${by}V${ty}A${rx} ${ry} 0 0 1 ${l} ${ty}Z`;
}

// Lower front rim arc used for crisp top-edge specular highlights.
function frontArcPath(cx, y, rx, ry) {
  const [l, r, cy] = [cx - rx, cx + rx, y].map(roundCoordinate);
  return `M${l} ${cy}A${rx} ${ry} 0 0 0 ${r} ${cy}`;
}

export function layoutAscendingCylinderTiers({ steps, unit }, measureText, localize = englishLabels) {
  const count = steps.length;
  const hasValues = steps[0].value !== undefined;
  const formatValue = hasValues ? amountFormatter(steps.map((step) => step.value), { suffix: unit ?? "" }, localize.language) : null;
  const maxVal = hasValues ? Math.max(...steps.map((step) => step.value)) : 1;

  const badgeSizePx = badgeDimensions(TIER.badgeSize).badgeSize;
  const markerR = markerExtent(CARD.markerSize, "ring");

  // 1. Measure callout cards to determine one uniform card width and natural card heights.
  const preMeasured = steps.map((step, index) => {
    const code = String(index + 1).padStart(2, "0");
    const codeBlock = measureLines([code], { style: CODE_STYLE, measureText });
    const wallNumeral = measureLines([code], { style: WALL_NUMERAL_STYLE, measureText });
    const valueLabel = hasValues ? measureLines([formatValue(step.value)], { style: TYPE_SCALE.smallStrong, measureText }) : null;
    const labelNaturalW = measureText(step.label, TYPE_SCALE.title);
    const headerNaturalW = codeBlock.width + CARD.codeGap + labelNaturalW + (valueLabel ? CARD.valueGap + valueLabel.width : 0);
    const descNaturalW = measureText(step.description, TYPE_SCALE.small);
    const idealCardW = Math.ceil(CARD.padX * 2 + Math.max(headerNaturalW, Math.min(descNaturalW, CARD.maxWidth - CARD.padX * 2)));
    const wallH = hasValues
      ? roundCoordinate((step.value / maxVal) * TIER.maxWallH)
      : TIER.defaultWallH;

    return { index, code, step, codeBlock, wallNumeral, valueLabel, idealCardW, wallH };
  });

  const requiredTextWidth = Math.max(...preMeasured.map(({ step, codeBlock, valueLabel }) => {
    const labelWidth = wordFitWidth(step.label, TYPE_SCALE.title, { maxWidth: 0, wordCap: Infinity, measureText });
    const descriptionWidth = wordFitWidth(step.description, TYPE_SCALE.small, { maxWidth: 0, wordCap: Infinity, measureText });
    const headerChrome = codeBlock.width + CARD.codeGap + (valueLabel ? CARD.valueGap + valueLabel.width : 0);
    return Math.max(labelWidth + headerChrome, descriptionWidth);
  }));
  const cardWidth = evenCeil(Math.max(
    Math.min(CARD.maxWidth, Math.max(CARD.minWidth, ...preMeasured.map(item => item.idealCardW))),
    requiredTextWidth + CARD.padX * 2,
  ));
  const cardInnerW = cardWidth - CARD.padX * 2;

  const measured = preMeasured.map((item) => {
    const valueReserve = item.valueLabel ? CARD.valueGap + item.valueLabel.width : 0;
    const labelMaxW = Math.max(76, cardInnerW - item.codeBlock.width - CARD.codeGap - valueReserve);
    const labelBlock = wrapLines(item.step.label, { style: TYPE_SCALE.title, maxWidth: labelMaxW, wordCap: labelMaxW, measureText });
    const descBlock = wrapLines(item.step.description, { style: TYPE_SCALE.small, maxWidth: cardInnerW, wordCap: cardInnerW, measureText });
    const headerH = Math.max(labelBlock.height, item.valueLabel ? item.valueLabel.height : 0);
    const cardHeight = evenCeil(CARD.padY * 2 + headerH + CARD.descGap + descBlock.height);
    return { ...item, labelBlock, descBlock, headerH, cardHeight };
  });

  // When heights are schematic (no values), ensure each tier wall comfortably matches card pitch so leaders stay straight.
  const maxCardH = Math.max(...measured.map((item) => item.cardHeight));
  const uniformWallH = evenCeil(Math.max(TIER.defaultWallH, maxCardH + CARD.rowGap));

  // 2. Compute ascending cylinder coordinates: index 0 is bottom-left, index count-1 is top-right apex.
  const tiers = measured.map((item) => ({
    ...item,
    wallH: hasValues ? item.wallH : uniformWallH,
  }));

  // Walk from top apex (index = count - 1) down to base (index = 0) so each upper cylinder rests cleanly on the one below.
  let topCursorY = roundCoordinate(TIER.topPad + TIER.ry);
  for (let i = count - 1; i >= 0; i--) {
    const item = tiers[i];
    const isApex = i === count - 1;
    const cx = roundCoordinate(TIER.leftPad + TIER.rx + i * TIER.stepDx);
    const topY = topCursorY;
    const botY = roundCoordinate(topY + item.wallH);

    // Top-face icon badge: centered on apex, or centered on the exposed left shoulder of every lower cylinder.
    const badgeCenterX = roundCoordinate(isApex ? cx : cx + TIER.exposedIconOffsetX);
    const badgeCenterY = topY;
    const badgeX = roundCoordinate(badgeCenterX - badgeSizePx / 2);
    const badgeY = roundCoordinate(badgeCenterY - badgeSizePx / 2);

    // Front-wall numeral sits on the exposed right-front curved flank below the upper cylinder's rim.
    const numeralX = roundCoordinate(cx + TIER.wallNumeralOffsetX);
    const frontCurveDrop = TIER.ry * Math.sqrt(1 - (TIER.wallNumeralOffsetX / TIER.rx) ** 2);
    const upperDropAtNumeral = isApex
      ? frontCurveDrop
      : TIER.ry * Math.sqrt(Math.max(0, 1 - ((TIER.wallNumeralOffsetX - TIER.stepDx) / TIER.rx) ** 2));
    const wallVisibleTopY = topY + upperDropAtNumeral;
    const wallVisibleBotY = botY + frontCurveDrop;
    const numeralCenterY = roundCoordinate((wallVisibleTopY + wallVisibleBotY) / 2);

    // Right-edge leader anchor sits vertically centered on the exposed right silhouette edge of this cylinder.
    const anchorX = roundCoordinate(cx + TIER.rx);
    const exposedRightTopY = isApex ? topY : topY + TIER.ry;
    const anchorY = roundCoordinate((exposedRightTopY + botY) / 2);
    const connectorStartX = roundCoordinate(anchorX + markerR);

    item.cx = cx;
    item.topY = topY;
    item.botY = botY;
    item.isApex = isApex;
    item.badgeX = badgeX;
    item.badgeY = badgeY;
    item.numeralX = numeralX;
    item.numeralCenterY = numeralCenterY;
    item.anchorX = anchorX;
    item.anchorY = anchorY;
    item.connectorStartX = connectorStartX;
    item.cardX = roundCoordinate(anchorX + CARD.connectorGap);
    item.cardWidth = cardWidth;

    topCursorY = botY;
  }

  // 3. Place stair-stepped right-hand callout cards top-to-bottom (apex down to base), clearing both the previous card
  //    and the curved underside of the cylinder directly above-right.
  let minNextCardY = TIER.topPad;
  for (let i = count - 1; i >= 0; i--) {
    const item = tiers[i];
    const upperCylClearY = item.isApex ? TIER.topPad : roundCoordinate(item.topY + TIER.ry + CARD.upperClearGap);
    const idealY = roundCoordinate(item.anchorY - item.cardHeight / 2);
    const cardY = roundCoordinate(Math.max(minNextCardY, upperCylClearY, idealY));
    item.cardY = cardY;
    item.cardMidY = roundCoordinate(cardY + item.cardHeight / 2);
    minNextCardY = roundCoordinate(cardY + item.cardHeight + CARD.rowGap);
  }

  // 4. Exact measured bounds covering the leftmost floor shadow, rightmost apex card, and lowest element.
  const baseTier = tiers[0];
  const apexTier = tiers[count - 1];
  const totalWidth = Math.ceil(apexTier.cardX + apexTier.cardWidth);
  const stackBottom = baseTier.botY + TIER.floorShadowDy + TIER.floorShadowRy;
  const cardsBottom = Math.max(...tiers.map((item) => item.cardY + item.cardHeight));
  const totalHeight = Math.ceil(Math.max(stackBottom, cardsBottom) + TIER.topPad);

  return {
    tiers,
    width: totalWidth,
    height: totalHeight,
    hasValues,
  };
}

function CylinderTier({ item, upperTier, isBase, color, theme }) {
  const { cx, topY, botY, badgeX, badgeY, numeralX, numeralCenterY, wallNumeral, step, code } = item;
  const dark = theme.mode === "dark";
  const [lightMix, shadeMix] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];

  // Cylindrical wall horizontal shading: lit specular flank on left-front, base hue, deep shaded right flank.
  const wallLeft = mixHex(color, shadeMix, dark ? 0.14 : 0.10);
  const wallLit = mixHex(color, lightMix, dark ? 0.14 : 0.24);
  const wallMid = color;
  const wallDeep = mixHex(color, shadeMix, dark ? 0.28 : 0.25);
  const wallBounce = mixHex(color, shadeMix, dark ? 0.16 : 0.15);

  // Top elliptical deck: noticeably brighter lit face than the cylindrical wall so the 3D volume reads instantly.
  const topLit = mixHex(color, lightMix, dark ? 0.26 : 0.44);
  const topMid = mixHex(color, lightMix, dark ? 0.16 : 0.28);
  const wallInk = textOn(mixHex(color, shadeMix, dark ? 0.22 : 0.18));

  const wallGradId = scopedId("tier-wall", [code, wallLeft, wallLit, wallDeep]);
  const topGradId = scopedId("tier-top", [code, topLit, topMid]);
  const topClipId = scopedId("tier-top-clip", [code, cx, topY]);

  const wallPath = cylinderWallPath(cx, topY, botY, TIER.rx, TIER.ry);
  const topRimArc = frontArcPath(cx, topY + 0.5, TIER.rx - 0.5, TIER.ry - 0.5);
  const bottomEdgeArc = frontArcPath(cx, botY - 0.5, TIER.rx - 0.5, TIER.ry - 0.5);

  return (
    <g className={`ascending-cylinder-tier ascending-cylinder-tier-${code}`}>
      <defs>
        <linearGradient id={wallGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={wallLeft} />
          <stop offset="22%" stopColor={wallLit} />
          <stop offset="54%" stopColor={wallMid} />
          <stop offset="84%" stopColor={wallDeep} />
          <stop offset="100%" stopColor={wallBounce} />
        </linearGradient>
        <linearGradient id={topGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={topLit} />
          <stop offset="100%" stopColor={topMid} />
        </linearGradient>
        <clipPath id={topClipId}>
          <ellipse cx={cx} cy={topY} rx={TIER.rx} ry={TIER.ry} />
        </clipPath>
      </defs>

      {/* Grounded cast and contact shadow under the lowest base cylinder */}
      {isBase && !dark ? (
        <g className="ascending-cylinder-floor-shadow">
          <ellipse
            cx={roundCoordinate(cx + TIER.floorShadowDx)}
            cy={roundCoordinate(botY + TIER.floorShadowDy)}
            rx={TIER.floorShadowRx}
            ry={TIER.floorShadowRy}
            fill={theme.colors.strong}
            fillOpacity={0.07}
          />
          <ellipse
            cx={roundCoordinate(cx + 1)}
            cy={roundCoordinate(botY + 3)}
            rx={TIER.rx}
            ry={TIER.ry}
            fill={theme.colors.strong}
            fillOpacity={0.10}
          />
        </g>
      ) : null}

      {/* Shaded cylindrical vertical wall */}
      <path d={wallPath} fill={`url(#${wallGradId})`} />
      <path d={bottomEdgeArc} fill="none" stroke={shadeMix} strokeOpacity={dark ? 0.22 : 0.16} strokeWidth={LINE_WIDTHS.hairline} />

      {/* Lit elliptical top platform */}
      <ellipse cx={cx} cy={topY} rx={TIER.rx} ry={TIER.ry} fill={`url(#${topGradId})`} />
      <path d={topRimArc} fill="none" stroke={lightMix} strokeOpacity={dark ? 0.22 : 0.65} strokeWidth={LINE_WIDTHS.hairline} />

      {/* Clipped cast and contact shadow from the upper cylinder resting on this tier's right shoulder */}
      {upperTier && !dark ? (
        <g clipPath={`url(#${topClipId})`} className="ascending-cylinder-cast-shadow">
          <ellipse
            cx={roundCoordinate(upperTier.cx + TIER.castShadowDx)}
            cy={roundCoordinate(upperTier.botY + TIER.castShadowDy)}
            rx={TIER.rx + 4}
            ry={TIER.ry + 3}
            fill={theme.colors.strong}
            fillOpacity={0.14}
          />
          <ellipse
            cx={upperTier.cx}
            cy={roundCoordinate(upperTier.botY + 1.5)}
            rx={TIER.rx}
            ry={TIER.ry}
            fill={theme.colors.strong}
            fillOpacity={0.18}
          />
        </g>
      ) : null}

      {/* Top-face circular icon medallion */}
      <Badge
        icon={step.icon}
        x={badgeX}
        y={badgeY}
        size={TIER.badgeSize}
        radius="full"
        color={color}
        variant="tint"
        shell
        borderStyle="none"
      />

      {/* Curved front-wall step numeral */}
      <text
        className="ascending-cylinder-wall-index"
        x={numeralX}
        y={centeredBaseline(numeralCenterY - wallNumeral.style.lineSpacing / 2, wallNumeral.style)}
        textAnchor="middle"
        fontSize={wallNumeral.style.size}
        fontWeight={wallNumeral.style.weight}
        fill={wallInk}
      >
        {code}
      </text>
    </g>
  );
}

function TierCallout({ item, color, theme }) {
  const { cardX, cardY, cardWidth, cardHeight, cardMidY, anchorX, anchorY, connectorStartX, codeBlock, labelBlock, descBlock, valueLabel, headerH } = item;
  const contentX = roundCoordinate(cardX + CARD.padX);
  const headerTopY = roundCoordinate(cardY + CARD.padY);
  const labelX = roundCoordinate(contentX + codeBlock.width + CARD.codeGap);
  const descY = roundCoordinate(headerTopY + headerH + CARD.descGap);
  const valueX = valueLabel ? roundCoordinate(cardX + cardWidth - CARD.padX - valueLabel.width) : 0;
  const valueY = valueLabel ? roundCoordinate(headerTopY + (headerH - valueLabel.height) / 2) : 0;

  const straight = Math.abs(cardMidY - anchorY) < 1;
  const elbowX = roundCoordinate(cardX - CARD.elbowBend);

  return (
    <g className={`ascending-cylinder-callout ascending-cylinder-callout-${item.code}`}>
      {straight ? (
        <Connector
          x1={connectorStartX}
          y1={anchorY}
          x2={cardX}
          y2={anchorY}
          lineWidth={LINE_WIDTHS.light}
        />
      ) : (
        <Connector
          points={[
            [connectorStartX, anchorY],
            [elbowX, anchorY],
            [elbowX, cardMidY],
            [cardX, cardMidY],
          ]}
          route="orthogonal"
          lineWidth={LINE_WIDTHS.light}
        />
      )}

      <Marker
        x={anchorX}
        y={anchorY}
        size={CARD.markerSize}
        kind="ring"
        color={color}
        backdrop={theme.colors.surface}
      />

      <Surface x={cardX} y={cardY} width={cardWidth} height={cardHeight} />

      <TextLines
        textLines={codeBlock}
        x={contentX}
        y={roundCoordinate(headerTopY + (labelBlock.style.lineSpacing - codeBlock.style.lineSpacing) / 2)}
        color={accentShade(color, theme)}
      />

      <TextLines
        textLines={labelBlock}
        x={labelX}
        y={headerTopY}
        color={theme.colors.strong}
      />

      {valueLabel ? (
        <TextLines
          textLines={valueLabel}
          x={valueX}
          y={valueY}
          textColor={accentShade(color, theme)}
        />
      ) : null}

      <TextLines
        textLines={descBlock}
        x={contentX}
        y={descY}
        color={theme.colors.muted}
      />
    </g>
  );
}

export function AscendingCylinderTiersBody({ layout, options = {} }) {
  const theme = useTheme();
  const baseAccent = options.accent ?? theme.colors.accent;
  const palette = options.palette || theme.colors.palette;
  const tierColors = options.colors === "palette"
    ? itemColors(layout.tiers.length, { accent: baseAccent, colors: "palette", palette })
    : rampColors(baseAccent, layout.tiers.length, { faintest: 0.38, deepest: 0, theme });

  return (
    <g className="steps-ascending-cylinder-tiers">
      {/* Paint cylinders from base (index 0) up to apex (index N-1) so each higher tier rests cleanly on the one below */}
      <g className="ascending-cylinder-stack">
        {layout.tiers.map((item, index) => (
          <CylinderTier
            key={item.code}
            item={item}
            upperTier={index < layout.tiers.length - 1 ? layout.tiers[index + 1] : null}
            isBase={index === 0}
            color={tierColors[index]}
            theme={theme}
          />
        ))}
      </g>
      <g className="ascending-cylinder-callouts">
        {layout.tiers.map((item, index) => (
          <TierCallout
            key={item.code}
            item={item}
            color={tierColors[index]}
            theme={theme}
          />
        ))}
      </g>
    </g>
  );
}
