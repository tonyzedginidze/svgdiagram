import React from "react";
import {
  Badge,
  Connector,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Marker,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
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
  wrapLines,
} from "svgdiagram-ai/kit";

// Geometry of each peeled-corner quadrant tile in local [0, size] x [0, size] space (top-left peeled, mirrored 4 ways).
const TILE = Object.freeze({
  size: 152,
  radius: 26,
  gap: 14,
  peel: 96,
  anchorV: 112,
  iconU: 99,
  iconV: 99,
  badgeSize: "lg",
  pocketNumU: 28,
  pocketNumV: 30,
  shadowDy: 4,
  padY: 12,
});

// Geometry of the four outer callout cards and their leader connectors.
const CARD = Object.freeze({
  minWidth: 232,
  maxWidth: 266,
  padX: 16,
  padY: 12,
  codeGap: 8,
  descGap: 5,
  rowGap: 16,
  connectorGap: 36,
  elbowBend: 16,
  markerSize: "sm",
});

const CODE_STYLE = Object.freeze({
  ...TYPE_SCALE.smallStrong,
  weight: FONT_WEIGHTS.bold,
});

const POCKET_NUM_STYLE = Object.freeze({
  size: 36,
  weight: FONT_WEIGHTS.bold,
  lineSpacing: 40,
});

// Maps local top-left-peeled coordinates (u, v) into world SVG coordinates for any of the four mirrored quadrants.
function mapPoint(u, v, { x, y, flipX, flipY }) {
  return [
    roundCoordinate(x + (flipX ? TILE.size - u : u)),
    roundCoordinate(y + (flipY ? TILE.size - v : v)),
  ];
}

function fmtPt([x, y]) {
  return `${x} ${y}`;
}

// White front sheet outline: full rounded square with the outer corner peeled back along the straight diagonal crease.
function frontSheetPath(frame) {
  const S = TILE.size;
  const R = TILE.radius;
  const P = TILE.peel;
  const p = (u, v) => fmtPt(mapPoint(u, v, frame));
  const sweep = frame.flipX !== frame.flipY ? 0 : 1;

  return [
    `M${p(P, 0)}`,
    `L${p(S - R, 0)}`,
    `A${R} ${R} 0 0 ${sweep} ${p(S, R)}`,
    `L${p(S, S - R)}`,
    `A${R} ${R} 0 0 ${sweep} ${p(S - R, S)}`,
    `L${p(R, S)}`,
    `A${R} ${R} 0 0 ${sweep} ${p(0, S - R)}`,
    `L${p(0, P)}`,
    `L${p(P, 0)}`,
    "Z",
  ].join(" ");
}

// S-curved colored flap folded inward over the white front sheet from (0, P) and (P, 0) to a rounded curled corner tip.
function curledFlapPath(frame) {
  const P = TILE.peel;
  const p = (u, v) => fmtPt(mapPoint(u, v, frame));

  return [
    `M${p(0, P)}`,
    `L${p(P, 0)}`,
    `C${p(P * 0.78, P * 0.16)} ${p(P * 0.72, P * 0.44)} ${p(P * 0.67, P * 0.60)}`,
    `Q${p(P * 0.64, P * 0.65)} ${p(P * 0.60, P * 0.67)}`,
    `C${p(P * 0.44, P * 0.72)} ${p(P * 0.16, P * 0.78)} ${p(0, P)}`,
    "Z",
  ].join(" ");
}

// Soft cast shadow falling onto the white sheet just past the curled flap's inner edge.
function flapShadowPath(frame) {
  const P = TILE.peel;
  const p = (u, v) => fmtPt(mapPoint(u, v, frame));

  return [
    `M${p(0, P)}`,
    `L${p(P, 0)}`,
    `C${p(P * 0.82, P * 0.19)} ${p(P * 0.77, P * 0.48)} ${p(P * 0.72, P * 0.65)}`,
    `Q${p(P * 0.69, P * 0.70)} ${p(P * 0.65, P * 0.72)}`,
    `C${p(P * 0.48, P * 0.77)} ${p(P * 0.19, P * 0.82)} ${p(0, P)}`,
    "Z",
  ].join(" ");
}

// Soft diagonal shadow cast by the lifted front sheet onto the recessed slate pocket underneath.
function pocketShadowPath(frame) {
  const P = TILE.peel;
  const p = (u, v) => fmtPt(mapPoint(u, v, frame));

  return [
    `M${p(0, P - 7)}`,
    `L${p(P - 7, 0)}`,
    `L${p(P + 2, 0)}`,
    `L${p(0, P + 2)}`,
    "Z",
  ].join(" ");
}

// Subtle curved specular ridge running along the convex bend of the colored paper curl.
function curlRidgePath(frame) {
  const P = TILE.peel;
  const p = (u, v) => fmtPt(mapPoint(u, v, frame));
  return `M${p(P * 0.14, P * 0.82)}Q${p(P * 0.54, P * 0.54)} ${p(P * 0.82, P * 0.14)}`;
}

export function layoutPeeledCornerMatrix({ quadrants }, measureText) {
  const badgeSizePx = badgeDimensions(TILE.badgeSize).badgeSize;
  const markerR = markerExtent(CARD.markerSize, "ring");

  // 1. Measure callout typography to compute one uniform card width for all four quadrants.
  const preMeasured = quadrants.map((quadrant, index) => {
    const num = String(index + 1);
    const code = num.padStart(2, "0");
    const col = index % 2;
    const row = Math.floor(index / 2);
    const side = col === 0 ? "left" : "right";
    const codeBlock = measureLines([code], { style: CODE_STYLE, measureText });
    const pocketNumBlock = measureLines([num], { style: POCKET_NUM_STYLE, measureText });
    const labelNaturalW = measureText(quadrant.label, TYPE_SCALE.title);
    const headerNaturalW = codeBlock.width + CARD.codeGap + labelNaturalW;
    const descNaturalW = measureText(quadrant.description, TYPE_SCALE.small);
    const idealCardW = Math.ceil(CARD.padX * 2 + Math.max(headerNaturalW, Math.min(descNaturalW, CARD.maxWidth - CARD.padX * 2)));
    return { index, num, code, col, row, side, quadrant, codeBlock, pocketNumBlock, idealCardW };
  });

  const cardWidth = evenCeil(Math.min(CARD.maxWidth, Math.max(CARD.minWidth, ...preMeasured.map((item) => item.idealCardW))));
  const cardInnerW = cardWidth - CARD.padX * 2;

  const measured = preMeasured.map((item) => {
    const labelMaxW = Math.max(80, cardInnerW - item.codeBlock.width - CARD.codeGap);
    const labelBlock = wrapLines(item.quadrant.label, { style: TYPE_SCALE.title, maxWidth: labelMaxW, wordCap: labelMaxW, measureText });
    const descBlock = wrapLines(item.quadrant.description, { style: TYPE_SCALE.small, maxWidth: cardInnerW, wordCap: cardInnerW, measureText });
    const cardHeight = evenCeil(CARD.padY * 2 + labelBlock.height + CARD.descGap + descBlock.height);
    return { ...item, labelBlock, descBlock, cardHeight };
  });

  // 2. Horizontal layout: left cards | leader gap | 2x2 matrix | leader gap | right cards.
  const matrixSize = TILE.size * 2 + TILE.gap;
  const leftCardX = 0;
  const matrixX = roundCoordinate(cardWidth + CARD.connectorGap);
  const rightCardX = roundCoordinate(matrixX + matrixSize + CARD.connectorGap);
  const totalWidth = Math.ceil(rightCardX + cardWidth);

  const matrixY = TILE.padY;
  const matrixCenterY = roundCoordinate(matrixY + matrixSize / 2);

  // 3. Place each of the 4 mirrored tiles and compute its anchor, icon, and pocket numeral positions.
  const items = measured.map((item) => {
    const flipX = item.col === 1;
    const flipY = item.row === 1;
    const tileX = roundCoordinate(matrixX + item.col * (TILE.size + TILE.gap));
    const tileY = roundCoordinate(matrixY + item.row * (TILE.size + TILE.gap));
    const frame = { x: tileX, y: tileY, flipX, flipY };

    const [iconCenterX, iconCenterY] = mapPoint(TILE.iconU, TILE.iconV, frame);
    const [pocketNumX, pocketNumY] = mapPoint(TILE.pocketNumU, TILE.pocketNumV, frame);
    const [anchorX, anchorY] = mapPoint(0, TILE.anchorV, frame);
    const connectorTargetX = roundCoordinate(item.side === "left" ? anchorX - markerR : anchorX + markerR);

    return {
      ...item,
      frame,
      tileX,
      tileY,
      badgeX: roundCoordinate(iconCenterX - badgeSizePx / 2),
      badgeY: roundCoordinate(iconCenterY - badgeSizePx / 2),
      pocketNumX,
      pocketNumY,
      anchorX,
      anchorY,
      connectorTargetX,
      cardX: item.side === "left" ? leftCardX : rightCardX,
      cardWidth,
    };
  });

  // 4. Position left and right card pairs centered on their anchors, keeping clear of the horizontal midline gap.
  for (const side of ["left", "right"]) {
    const topItem = items.find((item) => item.side === side && item.row === 0);
    const botItem = items.find((item) => item.side === side && item.row === 1);
    const maxTopBottom = roundCoordinate(matrixCenterY - CARD.rowGap / 2);
    const minBotTop = roundCoordinate(matrixCenterY + CARD.rowGap / 2);

    const idealTopY = roundCoordinate(topItem.anchorY - topItem.cardHeight / 2);
    topItem.cardY = roundCoordinate(Math.max(TILE.padY, Math.min(idealTopY, maxTopBottom - topItem.cardHeight)));
    topItem.cardMidY = roundCoordinate(topItem.cardY + topItem.cardHeight / 2);
    topItem.anchorY = roundCoordinate(Math.max(topItem.tileY + TILE.peel + 8, Math.min(topItem.tileY + TILE.size - TILE.radius - 2, topItem.cardMidY)));

    const idealBotY = roundCoordinate(botItem.anchorY - botItem.cardHeight / 2);
    botItem.cardY = roundCoordinate(Math.max(minBotTop, idealBotY));
    botItem.cardMidY = roundCoordinate(botItem.cardY + botItem.cardHeight / 2);
    botItem.anchorY = roundCoordinate(Math.max(botItem.tileY + TILE.radius + 2, Math.min(botItem.tileY + TILE.size - TILE.peel - 8, botItem.cardMidY)));
  }

  const maxCardBottom = Math.max(...items.map((item) => item.cardY + item.cardHeight));
  const matrixBottom = matrixY + matrixSize + TILE.shadowDy;
  const totalHeight = Math.ceil(Math.max(matrixBottom, maxCardBottom) + TILE.padY);

  return {
    items,
    width: totalWidth,
    height: totalHeight,
  };
}

function PeeledQuadrantTile({ item, color, theme }) {
  const { frame, tileX, tileY, badgeX, badgeY, pocketNumX, pocketNumY, pocketNumBlock, quadrant, num, code } = item;
  const dark = theme.mode === "dark";
  const [lightMix, shadeMix] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];

  // Recessed slate pocket gradient and contrast-safe bold numeral ink.
  const pocketDeep = mixHex(theme.colors.edge, theme.colors.strong, dark ? 0.30 : 0.28);
  const pocketMid = mixHex(theme.colors.edge, theme.colors.strong, dark ? 0.16 : 0.14);
  const pocketNumInk = dark ? theme.colors.strong : theme.colors.surface;

  // Curled paper flap gradient: crease shadow -> bright curved bend highlight -> deep rolled inner lip.
  const flapCrease = mixHex(color, shadeMix, dark ? 0.16 : 0.14);
  const flapHighlight = mixHex(color, lightMix, dark ? 0.18 : 0.26);
  const flapLip = mixHex(color, shadeMix, dark ? 0.28 : 0.24);

  const [gx1, gy1] = mapPoint(0, 0, frame);
  const [gx2, gy2] = mapPoint(TILE.peel, TILE.peel, frame);

  const pocketGradId = scopedId("peel-pocket", [code, pocketDeep, pocketMid]);
  const flapGradId = scopedId("peel-flap", [code, flapCrease, flapHighlight, flapLip]);
  const tileClipId = scopedId("peel-tile-clip", [code, tileX, tileY]);
  const sheetClipId = scopedId("peel-sheet-clip", [code, tileX, tileY]);

  const sheetD = frontSheetPath(frame);
  const flapD = curledFlapPath(frame);
  const flapShadowD = flapShadowPath(frame);
  const pocketShadowD = pocketShadowPath(frame);
  const ridgeD = curlRidgePath(frame);

  return (
    <g className={`peeled-quadrant-tile peeled-quadrant-tile-${code}`}>
      <defs>
        <linearGradient id={pocketGradId} gradientUnits="userSpaceOnUse" x1={gx1} y1={gy1} x2={gx2} y2={gy2}>
          <stop offset="0%" stopColor={pocketDeep} />
          <stop offset="100%" stopColor={pocketMid} />
        </linearGradient>
        <linearGradient id={flapGradId} gradientUnits="userSpaceOnUse" x1={gx1} y1={gy1} x2={gx2} y2={gy2}>
          <stop offset="0%" stopColor={flapCrease} />
          <stop offset="46%" stopColor={flapHighlight} />
          <stop offset="82%" stopColor={color} />
          <stop offset="100%" stopColor={flapLip} />
        </linearGradient>
        <clipPath id={tileClipId}>
          <rect x={tileX} y={tileY} width={TILE.size} height={TILE.size} rx={TILE.radius} ry={TILE.radius} />
        </clipPath>
        <clipPath id={sheetClipId}>
          <path d={sheetD} />
        </clipPath>
      </defs>

      {/* Subtle grounded shadow under the rounded tile */}
      {!dark ? (
        <rect
          x={tileX}
          y={roundCoordinate(tileY + TILE.shadowDy)}
          width={TILE.size}
          height={TILE.size}
          rx={TILE.radius}
          ry={TILE.radius}
          fill={theme.colors.strong}
          fillOpacity={0.07}
        />
      ) : null}

      {/* Recessed slate corner pocket base */}
      <rect
        x={tileX}
        y={tileY}
        width={TILE.size}
        height={TILE.size}
        rx={TILE.radius}
        ry={TILE.radius}
        fill={`url(#${pocketGradId})`}
        stroke={theme.colors.edge}
        strokeWidth={LINE_WIDTHS.hairline}
      />

      {/* Bold quadrant numeral nestled inside the recessed pocket */}
      <g clipPath={`url(#${tileClipId})`}>
        {!dark ? (
          <text
            x={roundCoordinate(pocketNumX + 1)}
            y={roundCoordinate(centeredBaseline(pocketNumY - pocketNumBlock.style.lineSpacing / 2, pocketNumBlock.style) + 1.5)}
            textAnchor="middle"
            fontSize={pocketNumBlock.style.size}
            fontWeight={pocketNumBlock.style.weight}
            fill={theme.colors.strong}
            fillOpacity={0.14}
          >
            {num}
          </text>
        ) : null}
        <text
          className="peeled-quadrant-pocket-index"
          x={pocketNumX}
          y={centeredBaseline(pocketNumY - pocketNumBlock.style.lineSpacing / 2, pocketNumBlock.style)}
          textAnchor="middle"
          fontSize={pocketNumBlock.style.size}
          fontWeight={pocketNumBlock.style.weight}
          fill={pocketNumInk}
        >
          {num}
        </text>
        {!dark ? (
          <path d={pocketShadowD} fill={theme.colors.strong} fillOpacity={0.11} />
        ) : null}
      </g>

      {/* Front white sheet with outer corner peeled back */}
      <path d={sheetD} fill={theme.colors.surface} stroke={theme.colors.edge} strokeWidth={LINE_WIDTHS.hairline} />

      {/* Cast shadow of the curled colored flap onto the front white sheet */}
      {!dark ? (
        <g clipPath={`url(#${sheetClipId})`}>
          <path d={flapShadowD} fill={theme.colors.strong} fillOpacity={0.11} />
        </g>
      ) : null}

      {/* S-curved colored paper curl flap */}
      <path d={flapD} fill={`url(#${flapGradId})`} />
      <path d={ridgeD} fill="none" stroke={lightMix} strokeOpacity={dark ? 0.14 : 0.35} strokeWidth={LINE_WIDTHS.hairline} strokeLinecap="round" />

      {/* Crisp icon badge anchored in the open front tile area */}
      <Badge
        icon={quadrant.icon}
        x={badgeX}
        y={badgeY}
        size={TILE.badgeSize}
        radius="full"
        color={color}
        variant="tint"
        shell={false}
        borderStyle="none"
      />
    </g>
  );
}

function QuadrantCallout({ item, color, theme }) {
  const { side, cardX, cardY, cardWidth, cardHeight, cardMidY, anchorX, anchorY, connectorTargetX, codeBlock, labelBlock, descBlock, code } = item;
  const left = side === "left";
  const cardEdgeX = left ? roundCoordinate(cardX + cardWidth) : cardX;

  const contentX = roundCoordinate(cardX + CARD.padX);
  const headerTopY = roundCoordinate(cardY + CARD.padY);
  const labelX = roundCoordinate(contentX + codeBlock.width + CARD.codeGap);
  const descY = roundCoordinate(headerTopY + labelBlock.height + CARD.descGap);

  const straight = Math.abs(cardMidY - anchorY) < 1;
  const elbowX = left
    ? roundCoordinate(cardEdgeX + CARD.elbowBend)
    : roundCoordinate(cardEdgeX - CARD.elbowBend);

  return (
    <g className={`peeled-quadrant-callout peeled-quadrant-callout-${code}`}>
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

      <TextLines
        textLines={descBlock}
        x={contentX}
        y={descY}
        color={theme.colors.muted}
      />
    </g>
  );
}

export function PeeledCornerMatrixBody({ layout, options = {} }) {
  const theme = useTheme();
  const baseAccent = options.accent ?? theme.colors.accent;
  const palette = options.palette || theme.colors.palette;
  const quadColors = options.colors === "palette"
    ? itemColors(layout.items.length, { accent: baseAccent, colors: "palette", palette })
    : rampColors(baseAccent, layout.items.length, { faintest: 0.34, deepest: 0, theme });

  return (
    <g className="matrix-peeled-corner-quadrants">
      <g className="peeled-matrix-tiles">
        {layout.items.map((item, index) => (
          <PeeledQuadrantTile key={item.code} item={item} color={quadColors[index]} theme={theme} />
        ))}
      </g>
      <g className="peeled-matrix-callouts">
        {layout.items.map((item, index) => (
          <QuadrantCallout key={item.code} item={item} color={quadColors[index]} theme={theme} />
        ))}
      </g>
    </g>
  );
}
