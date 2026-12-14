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
  evenCeil,
  itemColors,
  markerExtent,
  measureLines,
  mixHex,
  rampColors,
  roundCoordinate,
  roundedPolygonPath,
  scopedId,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

const SQRT3 = Math.sqrt(3);

// Exact 60-degree triangular lattice unit vectors for 120-degree rotational triad geometry.
const E0 = Object.freeze([1, 0]);
const E1 = Object.freeze([0.5, SQRT3 / 2]);
const E2 = Object.freeze([-0.5, SQRT3 / 2]);
const E4 = Object.freeze([-0.5, -SQRT3 / 2]);
const E5 = Object.freeze([0.5, -SQRT3 / 2]);

// Geometry of the 3-fold 120-degree folded-ribbon triad around a hollow hexagonal aperture.
const TRIAD = Object.freeze({
  hexSide: 52,
  bandW: 44,
  gutter: 6,
  barbSide: 28,
  noseRadius: 12,
  cornerRadius: 4,
  badgeSize: "sm",
  padY: 16,
  shadowDy: 5,
});

// Geometry of the three outer callout cards and their horizontal leader connectors.
const CARD = Object.freeze({
  minWidth: 236,
  maxWidth: 268,
  padX: 16,
  padY: 12,
  codeGap: 8,
  descGap: 5,
  rowGap: 20,
  connectorGap: 36,
  elbowBend: 16,
  markerSize: "sm",
});

const CODE_STYLE = Object.freeze({
  ...TYPE_SCALE.smallStrong,
  weight: FONT_WEIGHTS.bold,
});

// Clockwise stage rotation angles: 01 top-left (240°), 02 top-right (0°), 03 bottom (120°).
const STAGE_ANGLES = Object.freeze([240, 0, 120]);

function addPt([ax, ay], [bx, by], scale = 1) {
  return [ax + bx * scale, ay + by * scale];
}

function rotatePoint([x, y], deg, cx, cy) {
  const rad = (deg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [
    roundCoordinate(cx + x * c - y * s),
    roundCoordinate(cy + x * s + y * c),
  ];
}

// Builds the canonical 0-degree (top, East-pointing) folded-ribbon arrow in local center-relative coordinates.
function buildCanonicalArrow() {
  const H = TRIAD.hexSide;
  const W = TRIAD.bandW;
  const G = TRIAD.gutter;
  const B = TRIAD.barbSide;

  const v4 = addPt([0, 0], E4, H);
  const v5 = addPt([0, 0], E5, H);
  const tailLen = H - G * 1.4;

  // 1. Lighter folded tail parallelogram rising from the NW inner hexagon edge into the top horizontal shaft.
  const creaseBot = v4;
  const creaseTop = addPt(v4, E4, W);
  const tailOuterEnd = addPt(creaseTop, E2, tailLen);
  const tailInnerEnd = addPt(creaseBot, E2, tailLen);

  // 2. Lighter equilateral upper-barb fold triangle sitting on the top edge of the shaft.
  const shaftTopY = creaseTop[1];
  const barbRightX = v5[0] + 18;
  const barbRight = [barbRightX, shaftTopY];
  const barbLeft = [barbRightX - B, shaftTopY];
  const barbApex = [barbRightX - B / 2, shaftTopY - (B * SQRT3) / 2];

  // 3. Main arrow body: horizontal shaft + 90-degree nose arrowhead whose bottom cheek runs parallel to the next tail.
  const neckBot = addPt(v5, E0, W + G);
  const barbBot = addPt(neckBot, E1, tailLen);

  // Exact intersection of +30° nose ray from barbApex and -60° (E5) ray from barbBot -> exact 90° arrow nose.
  const dx = barbBot[0] - barbApex[0];
  const dy = barbBot[1] - barbApex[1];
  const t = (SQRT3 / 2) * dx + 0.5 * dy;
  const nose = [barbApex[0] + (SQRT3 / 2) * t, barbApex[1] + 0.5 * t];

  // Icon badge center sits cleanly inside the wide arrowhead body with generous margin from every edge.
  const iconCenter = [
    (neckBot[0] + barbRight[0] + nose[0]) / 3 - 5,
    (neckBot[1] + shaftTopY + nose[1]) / 3 + 1,
  ];

  // Outer anchor point for the leader marker (on the arrowhead's rounded nose flank).
  const anchorLocal = [nose[0] - 2, nose[1] + 2];

  return {
    tailPoly: [creaseBot, creaseTop, tailOuterEnd, tailInnerEnd],
    upperBarbPoly: [barbLeft, barbApex, barbRight],
    bodyPoly: [creaseBot, creaseTop, barbRight, barbApex, nose, barbBot, neckBot],
    creaseLine: [creaseBot, creaseTop],
    barbCreaseLine: [barbApex, barbRight],
    iconCenter,
    anchorLocal,
    nose,
  };
}

function polyPath(points) {
  return `M${points.map(([x, y]) => `${x} ${y}`).join("L")}Z`;
}

export function layoutFoldedTriadArrows({ stages }, measureText) {
  const badgeSizePx = badgeDimensions(TRIAD.badgeSize).badgeSize;
  const markerR = markerExtent(CARD.markerSize, "ring");
  const canonical = buildCanonicalArrow();

  // Compute exact bounding box of the 3 rotated arrows around (0, 0) to center the triad cleanly.
  const allLocalPts = STAGE_ANGLES.flatMap((angle) =>
    [...canonical.tailPoly, ...canonical.upperBarbPoly, ...canonical.bodyPoly].map((pt) =>
      rotatePoint(pt, angle, 0, 0),
    ),
  );
  const minLocalX = Math.min(...allLocalPts.map(([x]) => x));
  const maxLocalX = Math.max(...allLocalPts.map(([x]) => x));
  const minLocalY = Math.min(...allLocalPts.map(([, y]) => y));
  const maxLocalY = Math.max(...allLocalPts.map(([, y]) => y));
  const triadWidth = maxLocalX - minLocalX;
  const triadHeight = maxLocalY - minLocalY;

  // 1. Measure callout typography to compute one uniform card width across all three stages.
  const preMeasured = stages.map((stage, index) => {
    const code = String(index + 1).padStart(2, "0");
    const side = index === 1 ? "right" : "left";
    const codeBlock = measureLines([code], { style: CODE_STYLE, measureText });
    const labelNaturalW = measureText(stage.label, TYPE_SCALE.title);
    const headerNaturalW = codeBlock.width + CARD.codeGap + labelNaturalW;
    const descNaturalW = measureText(stage.description, TYPE_SCALE.small);
    const idealCardW = Math.ceil(CARD.padX * 2 + Math.max(headerNaturalW, Math.min(descNaturalW, CARD.maxWidth - CARD.padX * 2)));
    return { index, code, side, angle: STAGE_ANGLES[index], stage, codeBlock, idealCardW };
  });

  const cardWidth = evenCeil(Math.min(CARD.maxWidth, Math.max(CARD.minWidth, ...preMeasured.map((item) => item.idealCardW))));
  const cardInnerW = cardWidth - CARD.padX * 2;

  const measured = preMeasured.map((item) => {
    const labelMaxW = Math.max(80, cardInnerW - item.codeBlock.width - CARD.codeGap);
    const labelBlock = wrapLines(item.stage.label, { style: TYPE_SCALE.title, maxWidth: labelMaxW, wordCap: labelMaxW, measureText });
    const descBlock = wrapLines(item.stage.description, { style: TYPE_SCALE.small, maxWidth: cardInnerW, wordCap: cardInnerW, measureText });
    const cardHeight = evenCeil(CARD.padY * 2 + labelBlock.height + CARD.descGap + descBlock.height);
    return { ...item, labelBlock, descBlock, cardHeight };
  });

  // 2. Horizontal layout: left cards (01, 03) | leader gap | central triad | leader gap | right card (02).
  const leftCardX = 0;
  const triadLeft = roundCoordinate(cardWidth + CARD.connectorGap);
  const triadCx = roundCoordinate(triadLeft - minLocalX);
  const triadCy = roundCoordinate(TRIAD.padY - minLocalY);
  const rightCardX = roundCoordinate(triadLeft + triadWidth + CARD.connectorGap);
  const totalWidth = Math.ceil(rightCardX + cardWidth);

  // 3. Transform each arrow's geometry into world coordinates.
  const items = measured.map((item) => {
    const rot = (pt) => rotatePoint(pt, item.angle, triadCx, triadCy);
    const tailPoly = canonical.tailPoly.map(rot);
    const upperBarbPoly = canonical.upperBarbPoly.map(rot);
    const bodyPoly = canonical.bodyPoly.map(rot);
    const creaseLine = canonical.creaseLine.map(rot);
    const barbCreaseLine = canonical.barbCreaseLine.map(rot);
    const [iconCx, iconCy] = rot(canonical.iconCenter);

    // Choose a clean outer anchor point on each arrow facing its callout card.
    const [noseX, noseY] = rot(canonical.nose);
    let anchorX;
    let anchorY;
    if (item.index === 0) {
      // Top-left arrow (240°): left vertical edge near the nose.
      anchorX = Math.min(...bodyPoly.map(([x]) => x));
      anchorY = roundCoordinate(noseY + 34);
    } else if (item.index === 1) {
      // Top-right arrow (0°): rightmost nose.
      anchorX = noseX;
      anchorY = noseY;
    } else {
      // Bottom arrow (120°): seated directly on the lower-left diagonal edge of the arrowhead.
      const barbBotPt = bodyPoly[5];
      anchorX = roundCoordinate((noseX + barbBotPt[0]) / 2);
      anchorY = roundCoordinate((noseY + barbBotPt[1]) / 2);
    }
    const connectorTargetX = roundCoordinate(item.side === "left" ? anchorX - markerR : anchorX + markerR);

    return {
      ...item,
      tailPoly,
      upperBarbPoly,
      bodyPoly,
      creaseLine,
      barbCreaseLine,
      badgeX: roundCoordinate(iconCx - badgeSizePx / 2),
      badgeY: roundCoordinate(iconCy - badgeSizePx / 2),
      anchorX: roundCoordinate(anchorX),
      anchorY: roundCoordinate(anchorY),
      connectorTargetX,
      cardX: item.side === "left" ? leftCardX : rightCardX,
      cardWidth,
    };
  });

  // 4. Place left column cards (01 top, 03 bottom) and right card (02 centered on its anchor) cleanly without overlap.
  const topLeft = items[0];
  const topRight = items[1];
  const botLeft = items[2];

  topLeft.cardY = roundCoordinate(Math.max(TRIAD.padY, topLeft.anchorY - topLeft.cardHeight / 2));
  topLeft.cardMidY = roundCoordinate(topLeft.cardY + topLeft.cardHeight / 2);

  const minBotLeftY = roundCoordinate(topLeft.cardY + topLeft.cardHeight + CARD.rowGap);
  botLeft.cardY = roundCoordinate(Math.max(minBotLeftY, botLeft.anchorY - botLeft.cardHeight / 2));
  botLeft.cardMidY = roundCoordinate(botLeft.cardY + botLeft.cardHeight / 2);

  topRight.cardY = roundCoordinate(Math.max(TRIAD.padY, topRight.anchorY - topRight.cardHeight / 2));
  topRight.cardMidY = roundCoordinate(topRight.cardY + topRight.cardHeight / 2);

  const triadBottom = triadCy + maxLocalY + TRIAD.shadowDy;
  const maxCardBottom = Math.max(...items.map((item) => item.cardY + item.cardHeight));
  const totalHeight = Math.ceil(Math.max(triadBottom, maxCardBottom) + TRIAD.padY);

  return {
    items,
    triadCx,
    triadCy,
    width: totalWidth,
    height: totalHeight,
  };
}

function FoldedArrow({ item, color, theme }) {
  const { tailPoly, upperBarbPoly, bodyPoly, creaseLine, barbCreaseLine, badgeX, badgeY, stage, code } = item;
  const dark = theme.mode === "dark";
  const [lightMix, shadeMix] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];

  // Main ribbon body gradient + noticeably lighter inner fold facets for crisp 3D origami depth.
  const bodyLit = mixHex(color, lightMix, dark ? 0.14 : 0.12);
  const bodyDeep = mixHex(color, shadeMix, dark ? 0.22 : 0.18);
  const foldLight = mixHex(color, lightMix, dark ? 0.30 : 0.48);
  const foldMid = mixHex(color, lightMix, dark ? 0.18 : 0.32);

  const bodyGradId = scopedId("triad-body", [code, bodyLit, bodyDeep]);
  const foldGradId = scopedId("triad-fold", [code, foldLight, foldMid]);

  const tailD = polyPath(tailPoly);
  const upperBarbD = polyPath(upperBarbPoly);
  const bodyD = roundedPolygonPath(bodyPoly, TRIAD.cornerRadius);

  // Subtle shadow offset down by shadowDy for grounded elevation.
  const shadowPts = (pts) => pts.map(([x, y]) => [x, roundCoordinate(y + TRIAD.shadowDy)]);

  return (
    <g className={`folded-triad-arrow folded-triad-arrow-${code}`}>
      <defs>
        <linearGradient id={bodyGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={bodyLit} />
          <stop offset="100%" stopColor={bodyDeep} />
        </linearGradient>
        <linearGradient id={foldGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={foldLight} />
          <stop offset="100%" stopColor={foldMid} />
        </linearGradient>
      </defs>

      {/* Soft grounded shadow under the folded arrow */}
      {!dark ? (
        <g fill={theme.colors.strong} fillOpacity={0.07}>
          <path d={polyPath(shadowPts(tailPoly))} />
          <path d={polyPath(shadowPts(upperBarbPoly))} />
          <path d={roundedPolygonPath(shadowPts(bodyPoly), TRIAD.cornerRadius)} />
        </g>
      ) : null}

      {/* Lighter folded inner tail facet and upper barb facet */}
      <path d={tailD} fill={`url(#${foldGradId})`} />
      <path d={upperBarbD} fill={`url(#${foldGradId})`} />

      {/* Main shaded arrow shaft and bevelled 90-degree arrowhead */}
      <path d={bodyD} fill={`url(#${bodyGradId})`} />

      {/* Crisp fold crease highlights */}
      <line
        x1={creaseLine[0][0]}
        y1={creaseLine[0][1]}
        x2={creaseLine[1][0]}
        y2={creaseLine[1][1]}
        stroke={lightMix}
        strokeOpacity={dark ? 0.20 : 0.50}
        strokeWidth={LINE_WIDTHS.hairline}
      />
      <line
        x1={barbCreaseLine[0][0]}
        y1={barbCreaseLine[0][1]}
        x2={barbCreaseLine[1][0]}
        y2={barbCreaseLine[1][1]}
        stroke={lightMix}
        strokeOpacity={dark ? 0.20 : 0.45}
        strokeWidth={LINE_WIDTHS.hairline}
      />

      {/* Crisp circular icon badge centered in the wide arrowhead */}
      <Badge
        icon={stage.icon}
        x={badgeX}
        y={badgeY}
        size={TRIAD.badgeSize}
        radius="full"
        color={color}
        variant="tint"
        shell
        borderStyle="none"
      />
    </g>
  );
}

function TriadCallout({ item, color, theme }) {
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
    <g className={`folded-triad-callout folded-triad-callout-${code}`}>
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

export function FoldedTriadArrowsBody({ layout, options = {} }) {
  const theme = useTheme();
  const baseAccent = options.accent ?? theme.colors.accent;
  const palette = options.palette || theme.colors.palette;
  const stageColors = options.colors === "palette"
    ? itemColors(layout.items.length, { accent: baseAccent, colors: "palette", palette })
    : rampColors(baseAccent, layout.items.length, { faintest: 0.34, deepest: 0, theme });

  return (
    <g className="cycle-folded-triad-arrows">
      <g className="folded-triad-arrows">
        {layout.items.map((item, index) => (
          <FoldedArrow key={item.code} item={item} color={stageColors[index]} theme={theme} />
        ))}
      </g>
      <g className="folded-triad-callouts">
        {layout.items.map((item, index) => (
          <TriadCallout key={item.code} item={item} color={stageColors[index]} theme={theme} />
        ))}
      </g>
    </g>
  );
}
