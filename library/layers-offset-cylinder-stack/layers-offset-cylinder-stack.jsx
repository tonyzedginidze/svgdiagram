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
  useTheme,
  wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Geometry of each stacked 3D cylindrical disc, its double-rimmed metallic top lid, bottom flange, and alternating offset.
export const CAN = Object.freeze({
  rx: 102,
  ry: 32,
  rimOuterRx: 105,
  rimOuterRy: 33.5,
  lidInnerRx: 94,
  lidInnerRy: 28,
  bottomLipRx: 104,
  bottomLipRy: 33,
  bottomLipH: 6,
  offsetX: 32,
  defaultWallH: 66,
  minWallH: 40,
  maxWallH: 92,
  topPad: 12,
  lidNumeralOffsetX: 67,
  iconOffsetX: 54,
  badgeSize: "sm",
  castShadowDx: 5,
  castShadowDy: 6,
  floorShadowDx: 3,
  floorShadowDy: 9,
  floorShadowRx: 108,
  floorShadowRy: 34,
});

// Geometry of the alternating left/right callout cards and their horizontal leader connectors.
const CARD = Object.freeze({
  minWidth: 236,
  maxWidth: 274,
  wordCap: 274,
  padX: 16,
  padY: 12,
  codeGap: 8,
  valueGap: 8,
  descGap: 5,
  rowGap: 14,
  connectorGap: 38,
  elbowBend: 18,
  markerSize: "sm",
});

const CODE_STYLE = Object.freeze({
  ...TYPE_SCALE.smallStrong,
  weight: FONT_WEIGHTS.bold,
});

const LID_NUMERAL_STYLE = Object.freeze({
  size: 14,
  weight: FONT_WEIGHTS.bold,
  lineSpacing: 18,
});

// Exact elliptical wall contour for a cylinder of half-axes (rx, ry) from topY down to botY.
function cylinderWallPath(cx, topY, botY, rx, ry) {
  const [l, r, ty, by] = [cx - rx, cx + rx, topY, botY].map(roundCoordinate);
  return `M${l} ${ty}V${by}A${rx} ${ry} 0 0 0 ${r} ${by}V${ty}A${rx} ${ry} 0 0 1 ${l} ${ty}Z`;
}

// Thin curved shadow band tucked immediately beneath the upper rolled lid overhang.
function underRimBandPath(cx, topY, rx, ry, bandH) {
  const [l, r, ty, by] = [cx - rx, cx + rx, topY, topY + bandH].map(roundCoordinate);
  return `M${l} ${ty}V${by}A${rx} ${ry} 0 0 0 ${r} ${by}V${ty}A${rx} ${ry} 0 0 1 ${l} ${ty}Z`;
}

// Lower front rim arc used for subtle specular metallic highlights along the front curve.
function frontArcPath(cx, y, rx, ry) {
  const [l, r, cy] = [cx - rx, cx + rx, y].map(roundCoordinate);
  return `M${l} ${cy}A${rx} ${ry} 0 0 0 ${r} ${cy}`;
}

export function layoutOffsetCylinderStack({ layers, unit }, measureText, localize = englishLabels) {
  const hasValues = layers[0].value !== undefined;
  const formatValue = hasValues ? amountFormatter(layers.map((layer) => layer.value), { suffix: unit ?? "" }, localize.language) : null;
  const maxVal = hasValues ? Math.max(...layers.map((layer) => layer.value)) : 1;

  const badgeSizePx = badgeDimensions(CAN.badgeSize).badgeSize;
  const markerR = markerExtent(CARD.markerSize, "ring");

  // 1. Measure callout card typography and optional value pills to determine one uniform card width.
  const preMeasured = layers.map((layer, index) => {
    const code = String(index + 1).padStart(2, "0");
    const side = index % 2 === 0 ? "left" : "right";
    const codeBlock = measureLines([code], { style: CODE_STYLE, measureText });
    const lidNumeral = measureLines([code], { style: LID_NUMERAL_STYLE, measureText });
    const valueLabel = hasValues ? measureLines([formatValue(layer.value)], { style: TYPE_SCALE.smallStrong, measureText }) : null;
    const labelNaturalW = measureText(layer.label, TYPE_SCALE.title);
    const headerNaturalW = codeBlock.width + CARD.codeGap + labelNaturalW + (valueLabel ? CARD.valueGap + valueLabel.width : 0);
    const descNaturalW = measureText(layer.description, TYPE_SCALE.small);
    const idealCardW = Math.ceil(CARD.padX * 2 + Math.max(headerNaturalW, Math.min(descNaturalW, CARD.maxWidth - CARD.padX * 2)));
    const wallH = hasValues
      ? roundCoordinate((layer.value / maxVal) * CAN.maxWallH)
      : CAN.defaultWallH;

    return { index, code, side, layer, codeBlock, lidNumeral, valueLabel, idealCardW, wallH };
  });

  const requiredTextWidth = Math.max(...preMeasured.map(({ layer, codeBlock, valueLabel }) => {
    const labelWidth = wordFitWidth(layer.label, TYPE_SCALE.title, { maxWidth: 0, wordCap: Infinity, measureText });
    const descriptionWidth = wordFitWidth(layer.description, TYPE_SCALE.small, { maxWidth: 0, wordCap: Infinity, measureText });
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
    const labelMaxW = Math.max(80, cardInnerW - item.codeBlock.width - CARD.codeGap - valueReserve);
    const labelBlock = wrapLines(item.layer.label, { style: TYPE_SCALE.title, maxWidth: labelMaxW, wordCap: labelMaxW, measureText });
    const descBlock = wrapLines(item.layer.description, { style: TYPE_SCALE.small, maxWidth: cardInnerW, wordCap: cardInnerW, measureText });
    const headerH = Math.max(labelBlock.height, item.valueLabel ? item.valueLabel.height : 0);
    const cardHeight = evenCeil(CARD.padY * 2 + headerH + CARD.descGap + descBlock.height);
    return { ...item, labelBlock, descBlock, headerH, cardHeight };
  });

  // 2. Horizontal layout: left cards | leader gap | alternating cylinder column | leader gap | right cards.
  const stackHalfSpan = CAN.offsetX + CAN.rimOuterRx;
  const stackCx = roundCoordinate(cardWidth + CARD.connectorGap + stackHalfSpan);
  const leftCardX = 0;
  const rightCardX = roundCoordinate(stackCx + stackHalfSpan + CARD.connectorGap);
  const totalWidth = Math.ceil(rightCardX + cardWidth);

  // 3. Vertical stacking of cylinders (top-to-bottom coordinates; painted bottom-to-top).
  let cursorY = roundCoordinate(CAN.topPad + CAN.rimOuterRy);
  const cans = measured.map((item) => {
    const left = item.side === "left";
    const cx = roundCoordinate(left ? stackCx - CAN.offsetX : stackCx + CAN.offsetX);
    const topY = cursorY;
    const botY = roundCoordinate(topY + item.wallH);
    const midY = roundCoordinate((topY + botY) / 2);

    // Lid numeral sits centered on the top-most can, and centered on the exposed crescent of every lower can.
    const lidNumeralX = item.index === 0
      ? cx
      : roundCoordinate(left ? cx - CAN.lidNumeralOffsetX : cx + CAN.lidNumeralOffsetX);
    const lidNumeralY = roundCoordinate(topY + 1);

    // Wall icon badge follows the cylinder's exact front elliptical curvature at horizontal offset ±CAN.iconOffsetX.
    const iconDx = left ? -CAN.iconOffsetX : CAN.iconOffsetX;
    const wallCurveDrop = CAN.ry * Math.sqrt(1 - (CAN.iconOffsetX / CAN.rx) ** 2);
    const badgeCenterX = roundCoordinate(cx + iconDx);
    const badgeCenterY = roundCoordinate(midY + wallCurveDrop);
    const badgeX = roundCoordinate(badgeCenterX - badgeSizePx / 2);
    const badgeY = roundCoordinate(badgeCenterY - badgeSizePx / 2);

    // Leader marker attaches right at the outer vertical silhouette edge of the cylinder wall.
    const anchorX = roundCoordinate(left ? cx - CAN.rx : cx + CAN.rx);
    const anchorY = midY;
    const connectorTargetX = roundCoordinate(left ? anchorX - markerR : anchorX + markerR);

    // Next lower can's top lid center sits right at this can's bottom ellipse center.
    cursorY = botY;

    return {
      ...item,
      cx,
      topY,
      botY,
      midY,
      lidNumeralX,
      lidNumeralY,
      badgeX,
      badgeY,
      anchorX,
      anchorY,
      connectorTargetX,
    };
  });

  // 4. Position left and right callout card columns centered on their cylinder midpoints, enforcing clean non-overlap.
  const placeColumn = (side) => {
    const items = cans.filter((item) => item.side === side);
    let minNextY = CAN.topPad;
    for (const item of items) {
      const idealY = roundCoordinate(item.anchorY - item.cardHeight / 2);
      const cardY = Math.max(minNextY, idealY);
      item.cardX = side === "left" ? leftCardX : rightCardX;
      item.cardY = roundCoordinate(cardY);
      item.cardWidth = cardWidth;
      item.cardMidY = roundCoordinate(item.cardY + item.cardHeight / 2);
      minNextY = roundCoordinate(item.cardY + item.cardHeight + CARD.rowGap);
    }
  };
  placeColumn("left");
  placeColumn("right");

  // 5. Compute exact vertical bounds covering the bottom can's floor shadow and every callout card.
  const lastCan = cans.at(-1);
  const stackBottom = lastCan.botY + CAN.bottomLipH + CAN.floorShadowDy + CAN.floorShadowRy;
  const cardsBottom = Math.max(...cans.map((item) => item.cardY + item.cardHeight));
  const totalHeight = Math.ceil(Math.max(stackBottom, cardsBottom) + CAN.topPad);

  return {
    cans,
    width: totalWidth,
    height: totalHeight,
    stackCx,
    hasValues,
  };
}

function CylinderDisc({ item, upperCan, isBottom, color, theme }) {
  const { cx, topY, botY, wallH, lidNumeralX, lidNumeralY, lidNumeral, badgeX, badgeY, layer, code } = item;
  const dark = theme.mode === "dark";
  const [lightMix, shadeMix] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];

  // Cylindrical horizontal shading stops: subtle dark edge, lit specular flank, base tone, deep shaded flank, reflected rim.
  const wallLeft = mixHex(color, shadeMix, dark ? 0.16 : 0.12);
  const wallLit = mixHex(color, lightMix, dark ? 0.16 : 0.30);
  const wallMid = color;
  const wallDeep = mixHex(color, shadeMix, dark ? 0.28 : 0.24);
  const wallBounce = mixHex(color, shadeMix, dark ? 0.14 : 0.12);

  // Neutral metallic top rim and recessed lid deck tones derived solely from theme roles.
  const rimLight = mixHex(theme.colors.surface, theme.colors.soft, dark ? 0.25 : 0.15);
  const rimMid = mixHex(theme.colors.edge, theme.colors.surface, dark ? 0.32 : 0.38);
  const rimDark = mixHex(theme.colors.edge, theme.colors.strong, dark ? 0.12 : 0.18);

  const lidTop = mixHex(theme.colors.edge, theme.colors.strong, dark ? 0.10 : 0.14);
  const lidBottom = mixHex(theme.colors.soft, theme.colors.edge, dark ? 0.35 : 0.42);
  const lidInk = theme.colors.strong;

  const wallGradId = scopedId("can-wall", [code, wallLeft, wallLit, wallDeep]);
  const rimGradId = scopedId("can-rim", [code, rimLight, rimDark]);
  const lidGradId = scopedId("can-lid", [code, lidTop, lidBottom]);
  const lidClipId = scopedId("can-lid-clip", [code, cx, topY]);

  const wallPath = cylinderWallPath(cx, topY, botY, CAN.rx, CAN.ry);
  const bottomLipPath = cylinderWallPath(cx, botY - 1, botY + CAN.bottomLipH, CAN.bottomLipRx, CAN.bottomLipRy);
  const underRimPath = underRimBandPath(cx, topY, CAN.rx, CAN.ry, 5);
  const bottomRimArc = frontArcPath(cx, botY + CAN.bottomLipH - 0.5, CAN.bottomLipRx - 0.5, CAN.bottomLipRy - 0.5);
  const topOuterRimArc = frontArcPath(cx, topY + 0.5, CAN.rimOuterRx - 0.5, CAN.rimOuterRy - 0.5);
  const innerLipHighlightArc = frontArcPath(cx, topY + 1, CAN.lidInnerRx - 0.5, CAN.lidInnerRy - 0.5);

  return (
    <g className={`offset-cylinder-can offset-cylinder-can-${code}`}>
      <defs>
        <linearGradient id={wallGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={wallLeft} />
          <stop offset="22%" stopColor={wallLit} />
          <stop offset="52%" stopColor={wallMid} />
          <stop offset="84%" stopColor={wallDeep} />
          <stop offset="100%" stopColor={wallBounce} />
        </linearGradient>
        <linearGradient id={rimGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={rimMid} />
          <stop offset="25%" stopColor={rimLight} />
          <stop offset="65%" stopColor={rimMid} />
          <stop offset="100%" stopColor={rimDark} />
        </linearGradient>
        <linearGradient id={lidGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={lidTop} />
          <stop offset="55%" stopColor={lidBottom} />
          <stop offset="100%" stopColor={rimLight} />
        </linearGradient>
        <clipPath id={lidClipId}>
          <ellipse cx={cx} cy={topY} rx={CAN.lidInnerRx} ry={CAN.lidInnerRy} />
        </clipPath>
      </defs>

      {isBottom && !dark ? (
        <g className="offset-cylinder-floor-shadow">
          <ellipse
            cx={roundCoordinate(cx + CAN.floorShadowDx)}
            cy={roundCoordinate(botY + CAN.bottomLipH + CAN.floorShadowDy)}
            rx={CAN.floorShadowRx}
            ry={CAN.floorShadowRy}
            fill={theme.colors.strong}
            fillOpacity={0.07}
          />
          <ellipse
            cx={roundCoordinate(cx + 1)}
            cy={roundCoordinate(botY + CAN.bottomLipH + 3)}
            rx={CAN.bottomLipRx}
            ry={CAN.bottomLipRy}
            fill={theme.colors.strong}
            fillOpacity={0.10}
          />
        </g>
      ) : null}

      {/* Bottom rolled metallic flange */}
      <path d={bottomLipPath} fill={`url(#${rimGradId})`} stroke={theme.colors.edge} strokeWidth={LINE_WIDTHS.hairline} />
      <path d={bottomRimArc} fill="none" stroke={lightMix} strokeOpacity={dark ? 0.14 : 0.45} strokeWidth={LINE_WIDTHS.hairline} />

      {/* Shaded cylindrical vertical wall */}
      <path d={wallPath} fill={`url(#${wallGradId})`} />
      <path d={underRimPath} fill={theme.colors.strong} fillOpacity={dark ? 0.22 : 0.14} />

      {/* Outer rolled metallic top rim */}
      <ellipse
        cx={cx}
        cy={topY}
        rx={CAN.rimOuterRx}
        ry={CAN.rimOuterRy}
        fill={`url(#${rimGradId})`}
        stroke={theme.colors.edge}
        strokeWidth={LINE_WIDTHS.hairline}
      />
      <path d={topOuterRimArc} fill="none" stroke={lightMix} strokeOpacity={dark ? 0.18 : 0.65} strokeWidth={LINE_WIDTHS.hairline} />

      {/* Recessed inner lid deck */}
      <ellipse
        cx={cx}
        cy={topY}
        rx={CAN.lidInnerRx}
        ry={CAN.lidInnerRy}
        fill={`url(#${lidGradId})`}
        stroke={theme.colors.rule}
        strokeWidth={LINE_WIDTHS.hairline}
      />
      <path d={innerLipHighlightArc} fill="none" stroke={lightMix} strokeOpacity={dark ? 0.16 : 0.55} strokeWidth={LINE_WIDTHS.hairline} />

      {/* Cast and contact shadow from the upper cylinder onto this lid deck */}
      {upperCan && !dark ? (
        <g clipPath={`url(#${lidClipId})`} className="offset-cylinder-cast-shadow">
          <ellipse
            cx={roundCoordinate(upperCan.cx + CAN.castShadowDx)}
            cy={roundCoordinate(upperCan.botY + CAN.castShadowDy)}
            rx={CAN.bottomLipRx + 4}
            ry={CAN.bottomLipRy + 3}
            fill={theme.colors.strong}
            fillOpacity={0.13}
          />
          <ellipse
            cx={upperCan.cx}
            cy={roundCoordinate(upperCan.botY + 2)}
            rx={CAN.bottomLipRx}
            ry={CAN.bottomLipRy}
            fill={theme.colors.strong}
            fillOpacity={0.16}
          />
        </g>
      ) : null}

      {/* Step index numeral positioned cleanly on the exposed top lid deck */}
      <text
        className="offset-cylinder-lid-index"
        x={lidNumeralX}
        y={centeredBaseline(lidNumeralY - lidNumeral.style.lineSpacing / 2, lidNumeral.style)}
        textAnchor="middle"
        fontSize={lidNumeral.style.size}
        fontWeight={lidNumeral.style.weight}
        fill={lidInk}
      >
        {code}
      </text>

      {/* Curved wall icon badge */}
      {wallH >= CAN.minWallH ? (
        <Badge
          icon={layer.icon}
          x={badgeX}
          y={badgeY}
          size={CAN.badgeSize}
          radius="full"
          color={color}
          variant="tint"
          shell
          borderStyle="none"
        />
      ) : null}
    </g>
  );
}

function CalloutCard({ item, color, theme }) {
  const { side, cardX, cardY, cardWidth, cardHeight, cardMidY, anchorX, anchorY, connectorTargetX, code, codeBlock, labelBlock, descBlock, valueLabel, headerH } = item;
  const left = side === "left";
  const cardEdgeX = left ? roundCoordinate(cardX + cardWidth) : cardX;

  const contentX = roundCoordinate(cardX + CARD.padX);
  const headerTopY = roundCoordinate(cardY + CARD.padY);
  const labelX = roundCoordinate(contentX + codeBlock.width + CARD.codeGap);
  const descY = roundCoordinate(headerTopY + headerH + CARD.descGap);
  const valueX = valueLabel ? roundCoordinate(cardX + cardWidth - CARD.padX - valueLabel.width) : 0;
  const valueY = valueLabel ? roundCoordinate(headerTopY + (headerH - valueLabel.height) / 2) : 0;

  const straight = Math.abs(cardMidY - anchorY) < 1;
  const elbowX = left
    ? roundCoordinate(cardEdgeX + CARD.elbowBend)
    : roundCoordinate(cardEdgeX - CARD.elbowBend);

  return (
    <g className={`offset-cylinder-callout offset-cylinder-callout-${side}`}>
      {straight ? (
        <Connector
          x1={cardEdgeX}
          y1={anchorY}
          x2={connectorTargetX}
          y2={anchorY}
          lineWidth={LINE_WIDTHS.light}
        />
      ) : (
        <Connector
          points={[
            [cardEdgeX, cardMidY],
            [elbowX, cardMidY],
            [elbowX, anchorY],
            [connectorTargetX, anchorY],
          ]}
          route="elbow"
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

export function OffsetCylinderStackBody({ layout, options = {} }) {
  const theme = useTheme();
  const baseAccent = options.accent ?? theme.colors.accent;
  const palette = options.palette || theme.colors.palette;
  const layerColors = options.colors === "palette"
    ? itemColors(layout.cans.length, { accent: baseAccent, colors: "palette", palette })
    : rampColors(baseAccent, layout.cans.length, { faintest: 0.34, deepest: 0, theme });

  // Paint cylinders bottom-to-top so every upper cylinder physically rests on the lid of the cylinder beneath it.
  const bottomToTop = [...layout.cans].reverse();

  return (
    <g className="layers-offset-cylinder-stack">
      <g className="offset-cylinder-stack-column">
        {bottomToTop.map((item) => {
          const upperCan = item.index > 0 ? layout.cans[item.index - 1] : null;
          const isBottom = item.index === layout.cans.length - 1;
          return (
            <CylinderDisc
              key={item.code}
              item={item}
              upperCan={upperCan}
              isBottom={isBottom}
              color={layerColors[item.index]}
              theme={theme}
            />
          );
        })}
      </g>
      <g className="offset-cylinder-callouts">
        {layout.cans.map((item) => (
          <CalloutCard
            key={item.code}
            item={item}
            color={layerColors[item.index]}
            theme={theme}
          />
        ))}
      </g>
    </g>
  );
}
