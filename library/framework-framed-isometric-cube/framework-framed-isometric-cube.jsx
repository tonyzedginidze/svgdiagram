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
  accentTint,
  badgeDimensions,
  centeredBaseline,
  evenCeil,
  flatFaceTransform,
  isometricProjection,
  itemColors,
  markerExtent,
  measureLines,
  mixHex,
  rampColors,
  roundCoordinate,
  scopedId,
  uprightFaceTransform,
  useTheme,
  wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// True 30-degree isometric cube geometry: separated Y-miter panels, extruded frame thickness, and recessed coffer depth.
const CUBE = Object.freeze({
  unitX: 112,
  unitY: 64.66,
  unitZ: 129.32,
  gap: 0.055,
  frameInset: 0.17,
  slabDepth: 0.065,
  padY: 16,
  shadowDrop: 0.14,
});

// Geometry of the three linked outer pillar callout cards.
const CARD = Object.freeze({
  minWidth: 236,
  maxWidth: 268,
  padX: 15,
  padY: 12,
  badgeSize: "sm",
  badgeGap: 10,
  codeGap: 7,
  descGap: 5,
  rowGap: 18,
  connectorGap: 36,
  elbowBend: 16,
  markerSize: "sm",
});

const CODE_STYLE = Object.freeze({
  ...TYPE_SCALE.smallStrong,
  weight: FONT_WEIGHTS.bold,
});

const FACE_NUM_STYLE = Object.freeze({
  size: 40,
  weight: FONT_WEIGHTS.bold,
  lineSpacing: 44,
});

function polyPath(points) {
  return `M${points.map(([x, y]) => `${x} ${y}`).join("L")}Z`;
}

// Even-odd hollow frame polygon: outer quadrilateral minus inner recessed cutout quadrilateral.
function framePath(outerPts, innerPts) {
  return `${polyPath(outerPts)} ${polyPath(innerPts)}`;
}

// Builds exact 3D extruded + recessed coffer geometry for each of the three isometric faces.
function buildIsometricCubeFaces(project) {
  const g = CUBE.gap;
  const f = CUBE.frameInset;
  const d = CUBE.slabDepth;
  const p = (pt) => project(pt);

  // 1. TOP FACE (01): sits at z = 1 + g, extruded downward to z = 1 + g - d, recessed deck at z = 1 + g - d.
  const zTop = 1 + g;
  const zTopBack = zTop - d;
  const topOuter = [[0, 0, zTop], [1, 0, zTop], [1, 1, zTop], [0, 1, zTop]].map(p);
  const topInner = [[f, f, zTop], [1 - f, f, zTop], [1 - f, 1 - f, zTop], [f, 1 - f, zTop]].map(p);
  const topDeck = [[f, f, zTopBack], [1 - f, f, zTopBack], [1 - f, 1 - f, zTopBack], [f, 1 - f, zTopBack]].map(p);
  const topOuterRimLeft = [[0, 1, zTop], [1, 1, zTop], [1, 1, zTopBack], [0, 1, zTopBack]].map(p);
  const topOuterRimRight = [[1, 0, zTop], [1, 1, zTop], [1, 1, zTopBack], [1, 0, zTopBack]].map(p);
  const topInnerBevelU = [[f, f, zTop], [f, 1 - f, zTop], [f, 1 - f, zTopBack], [f, f, zTopBack]].map(p);
  const topInnerBevelV = [[f, f, zTop], [1 - f, f, zTop], [1 - f, f, zTopBack], [f, f, zTopBack]].map(p);
  const topTransform = flatFaceTransform(
    project,
    [0.5, 0.5, zTopBack],
    [1 / (2 * CUBE.unitX), -1 / (2 * CUBE.unitX)],
    [1 / (2 * CUBE.unitX), 1 / (2 * CUBE.unitX)],
  );

  // 2. LEFT WALL (02): sits at v = 1 + g, extruded inward to v = 1 + g - d, recessed deck at v = 1 + g - d.
  const vLeft = 1 + g;
  const vLeftBack = vLeft - d;
  const leftOuter = [[0, vLeft, 0], [1, vLeft, 0], [1, vLeft, 1], [0, vLeft, 1]].map(p);
  const leftInner = [[f, vLeft, f], [1 - f, vLeft, f], [1 - f, vLeft, 1 - f], [f, vLeft, 1 - f]].map(p);
  const leftDeck = [[f, vLeftBack, f], [1 - f, vLeftBack, f], [1 - f, vLeftBack, 1 - f], [f, vLeftBack, 1 - f]].map(p);
  const leftOuterRimTop = [[0, vLeft, 1], [1, vLeft, 1], [1, vLeftBack, 1], [0, vLeftBack, 1]].map(p);
  const leftOuterRimRight = [[1, vLeft, 0], [1, vLeft, 1], [1, vLeftBack, 1], [1, vLeftBack, 0]].map(p);
  const leftInnerBevelBot = [[f, vLeft, f], [1 - f, vLeft, f], [1 - f, vLeftBack, f], [f, vLeftBack, f]].map(p);
  const leftInnerBevelLeft = [[f, vLeft, f], [f, vLeft, 1 - f], [f, vLeftBack, 1 - f], [f, vLeftBack, f]].map(p);
  const leftTransform = uprightFaceTransform(project, [0.5, vLeftBack, 0.5], [1, 0]);

  // 3. RIGHT WALL (03): sits at u = 1 + g, extruded inward to u = 1 + g - d, recessed deck at u = 1 + g - d.
  const uRight = 1 + g;
  const uRightBack = uRight - d;
  const rightOuter = [[uRight, 0, 0], [uRight, 1, 0], [uRight, 1, 1], [uRight, 0, 1]].map(p);
  const rightInner = [[uRight, f, f], [uRight, 1 - f, f], [uRight, 1 - f, 1 - f], [uRight, f, 1 - f]].map(p);
  const rightDeck = [[uRightBack, f, f], [uRightBack, 1 - f, f], [uRightBack, 1 - f, 1 - f], [uRightBack, f, 1 - f]].map(p);
  const rightOuterRimTop = [[uRight, 0, 1], [uRight, 1, 1], [uRightBack, 1, 1], [uRightBack, 0, 1]].map(p);
  const rightOuterRimLeft = [[uRight, 1, 0], [uRight, 1, 1], [uRightBack, 1, 1], [uRightBack, 1, 0]].map(p);
  const rightInnerBevelBot = [[uRight, f, f], [uRight, 1 - f, f], [uRightBack, 1 - f, f], [uRightBack, f, f]].map(p);
  const rightInnerBevelRight = [[uRight, f, f], [uRight, f, 1 - f], [uRightBack, f, 1 - f], [uRightBack, f, f]].map(p);
  const rightTransform = uprightFaceTransform(project, [uRightBack, 0.5, 0.5], [0, -1]);

  // Grounded floor shadow diamond under the cube.
  const zShadow = -CUBE.shadowDrop;
  const floorShadow = [[0, 0, zShadow], [1 + g, 0, zShadow], [1 + g, 1 + g, zShadow], [0, 1 + g, zShadow]].map(p);

  return {
    faces: [
      {
        kind: "top",
        outer: topOuter,
        inner: topInner,
        deck: topDeck,
        outerRims: [
          { pts: topOuterRimLeft, shade: 0.24 },
          { pts: topOuterRimRight, shade: 0.34 },
        ],
        innerBevels: [
          { pts: topInnerBevelU, shade: 0.28 },
          { pts: topInnerBevelV, shade: 0.16 },
        ],
        textTransform: topTransform,
        anchor: p([0, 1, zTop]),
      },
      {
        kind: "left",
        outer: leftOuter,
        inner: leftInner,
        deck: leftDeck,
        outerRims: [
          { pts: leftOuterRimTop, shade: -0.14 },
          { pts: leftOuterRimRight, shade: 0.32 },
        ],
        innerBevels: [
          { pts: leftInnerBevelBot, shade: -0.10 },
          { pts: leftInnerBevelLeft, shade: 0.26 },
        ],
        textTransform: leftTransform,
        anchor: p([0, vLeft, 0.48]),
      },
      {
        kind: "right",
        outer: rightOuter,
        inner: rightInner,
        deck: rightDeck,
        outerRims: [
          { pts: rightOuterRimTop, shade: -0.16 },
          { pts: rightOuterRimLeft, shade: 0.30 },
        ],
        innerBevels: [
          { pts: rightInnerBevelBot, shade: -0.10 },
          { pts: rightInnerBevelRight, shade: 0.24 },
        ],
        textTransform: rightTransform,
        anchor: p([uRight, 0, 0.52]),
      },
    ],
    floorShadow,
  };
}

export function layoutFramedIsometricCube({ pillars }, measureText) {
  const badgeDim = badgeDimensions(CARD.badgeSize).badgeSize;
  const markerR = markerExtent(CARD.markerSize, "ring");

  // 1. Measure cube bounds at origin (0, 0) to position it centered between left and right callout columns.
  const localProject = isometricProjection({ x: 0, y: 0, unitX: CUBE.unitX, unitY: CUBE.unitY, unitZ: CUBE.unitZ });
  const localCube = buildIsometricCubeFaces(localProject);
  const allLocalPts = [
    ...localCube.floorShadow,
    ...localCube.faces.flatMap((f) => [...f.outer, ...f.outerRims.flatMap((r) => r.pts)]),
  ];
  const minLocalX = Math.min(...allLocalPts.map(([x]) => x));
  const maxLocalX = Math.max(...allLocalPts.map(([x]) => x));
  const minLocalY = Math.min(...allLocalPts.map(([, y]) => y));
  const maxLocalY = Math.max(...allLocalPts.map(([, y]) => y));
  const cubeWidth = maxLocalX - minLocalX;
  const cubeHeight = maxLocalY - minLocalY;

  // 2. Measure the three pillar callout cards.
  const preMeasured = pillars.map((pillar, index) => {
    const code = String(index + 1).padStart(2, "0");
    const side = index < 2 ? "left" : "right";
    const codeBlock = measureLines([code], { style: CODE_STYLE, measureText });
    const faceNumBlock = measureLines([code], { style: FACE_NUM_STYLE, measureText });
    const labelW = measureText(pillar.label, TYPE_SCALE.title);
    const headerW = badgeDim + CARD.badgeGap + codeBlock.width + CARD.codeGap + labelW;
    const descW = measureText(pillar.description, TYPE_SCALE.small);
    const idealW = Math.ceil(CARD.padX * 2 + Math.max(headerW, Math.min(descW, CARD.maxWidth - CARD.padX * 2)));
    return { index, code, side, pillar, codeBlock, faceNumBlock, idealW };
  });

  const requiredTextWidth = Math.max(...preMeasured.map(({ pillar, codeBlock }) => Math.max(
    wordFitWidth(pillar.label, TYPE_SCALE.title, { maxWidth: 0, wordCap: Infinity, measureText }) + badgeDim + CARD.badgeGap + codeBlock.width + CARD.codeGap,
    wordFitWidth(pillar.description, TYPE_SCALE.small, { maxWidth: 0, wordCap: Infinity, measureText }),
  )));
  const cardWidth = evenCeil(Math.max(Math.min(CARD.maxWidth, Math.max(CARD.minWidth, ...preMeasured.map((i) => i.idealW))), requiredTextWidth + CARD.padX * 2));
  const cardInnerW = cardWidth - CARD.padX * 2;

  const measured = preMeasured.map((item) => {
    const labelMaxW = Math.max(76, cardInnerW - badgeDim - CARD.badgeGap - item.codeBlock.width - CARD.codeGap);
    const labelBlock = wrapLines(item.pillar.label, { style: TYPE_SCALE.title, maxWidth: labelMaxW, wordCap: labelMaxW, measureText });
    const descBlock = wrapLines(item.pillar.description, { style: TYPE_SCALE.small, maxWidth: cardInnerW, wordCap: cardInnerW, measureText });
    const headerH = Math.max(badgeDim, labelBlock.height);
    const cardHeight = evenCeil(CARD.padY * 2 + headerH + CARD.descGap + descBlock.height);
    return { ...item, labelBlock, descBlock, headerH, cardHeight };
  });

  // 3. Horizontal layout: left cards (01, 02) | leader gap | isometric cube | leader gap | right card (03).
  const leftCardX = 0;
  const cubeLeft = roundCoordinate(cardWidth + CARD.connectorGap);
  const originX = roundCoordinate(cubeLeft - minLocalX);
  const originY = roundCoordinate(CUBE.padY - minLocalY);
  const rightCardX = roundCoordinate(cubeLeft + cubeWidth + CARD.connectorGap);
  const totalWidth = Math.ceil(rightCardX + cardWidth);

  const worldProject = isometricProjection({ x: originX, y: originY, unitX: CUBE.unitX, unitY: CUBE.unitY, unitZ: CUBE.unitZ });
  const worldCube = buildIsometricCubeFaces(worldProject);

  // 4. Attach each pillar card cleanly to its cube face anchor.
  const items = measured.map((item, index) => {
    const face = worldCube.faces[index];
    const [anchorX, anchorY] = face.anchor;
    const connectorTargetX = roundCoordinate(item.side === "left" ? anchorX - markerR : anchorX + markerR);
    return {
      ...item,
      face,
      anchorX,
      anchorY,
      connectorTargetX,
      cardX: item.side === "left" ? leftCardX : rightCardX,
      cardWidth,
    };
  });

  // Position left cards (01 top, 02 bottom) and right card (03 centered on right wall anchor).
  const topLeft = items[0];
  const botLeft = items[1];
  const rightItem = items[2];

  topLeft.cardY = roundCoordinate(Math.max(CUBE.padY, topLeft.anchorY - topLeft.cardHeight / 2));
  topLeft.cardMidY = roundCoordinate(topLeft.cardY + topLeft.cardHeight / 2);

  const minBotLeftY = roundCoordinate(topLeft.cardY + topLeft.cardHeight + CARD.rowGap);
  botLeft.cardY = roundCoordinate(Math.max(minBotLeftY, botLeft.anchorY - botLeft.cardHeight / 2));
  botLeft.cardMidY = roundCoordinate(botLeft.cardY + botLeft.cardHeight / 2);

  rightItem.cardY = roundCoordinate(Math.max(CUBE.padY, rightItem.anchorY - rightItem.cardHeight / 2));
  rightItem.cardMidY = roundCoordinate(rightItem.cardY + rightItem.cardHeight / 2);

  const cubeBottom = CUBE.padY + cubeHeight;
  const maxCardBottom = Math.max(...items.map((i) => i.cardY + i.cardHeight));
  const totalHeight = Math.ceil(Math.max(cubeBottom, maxCardBottom) + CUBE.padY);

  return {
    items,
    floorShadow: worldCube.floorShadow,
    width: totalWidth,
    height: totalHeight,
  };
}

function IsometricCofferFace({ item, color, theme }) {
  const { face, faceNumBlock, code } = item;
  const dark = theme.mode === "dark";
  const [lightMix, shadeMix] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];

  // Directional face lighting: top brightest, right medium, left slightly deeper for crisp 3D volume.
  const faceColor = face.kind === "top"
    ? mixHex(color, lightMix, dark ? 0.14 : 0.16)
    : face.kind === "right"
      ? color
      : mixHex(color, shadeMix, dark ? 0.14 : 0.10);

  const deckFill = mixHex(accentTint(color, theme), theme.colors.surface, dark ? 0.35 : 0.20);
  const numInk = accentShade(color, theme);

  const rimFill = (shade) => (shade < 0
    ? mixHex(color, lightMix, Math.abs(shade))
    : mixHex(color, shadeMix, shade));

  const deckClipId = scopedId("cube-deck-clip", [code, face.kind]);

  return (
    <g className={`isometric-coffer-face isometric-coffer-face-${face.kind}`}>
      <defs>
        <clipPath id={deckClipId}>
          <path d={polyPath(face.inner)} />
        </clipPath>
      </defs>

      {/* Recessed tinted inner panel deck */}
      <path d={polyPath(face.inner)} fill={deckFill} />

      {/* Two visible 3D recessed inner bevel walls clipped cleanly inside the frame window */}
      <g clipPath={`url(#${deckClipId})`}>
        {face.innerBevels.map((bevel, idx) => (
          <path key={idx} d={polyPath(bevel.pts)} fill={rimFill(bevel.shade)} />
        ))}
        {/* Isometric-projected bold step index lying cleanly on the recessed deck */}
        <g transform={face.textTransform}>
          <text
            className="isometric-coffer-index"
            x={0}
            y={centeredBaseline(-faceNumBlock.style.lineSpacing / 2, faceNumBlock.style)}
            textAnchor="middle"
            fontSize={faceNumBlock.style.size}
            fontWeight={faceNumBlock.style.weight}
            fill={numInk}
          >
            {code}
          </text>
        </g>
      </g>

      {/* Outer 3D extruded slab thickness rims */}
      {face.outerRims.map((rim, idx) => (
        <path key={idx} d={polyPath(rim.pts)} fill={rimFill(rim.shade)} />
      ))}

      {/* Thick solid architectural outer frame (even-odd cutout) */}
      <path d={framePath(face.outer, face.inner)} fill={faceColor} fillRule="evenodd" />

      {/* Subtle bright rim highlight along the outer frame perimeter */}
      {!dark ? (
        <path
          d={polyPath(face.outer)}
          fill="none"
          stroke={lightMix}
          strokeOpacity={0.35}
          strokeWidth={LINE_WIDTHS.hairline}
          strokeLinejoin="round"
        />
      ) : null}
    </g>
  );
}

function PillarCalloutCard({ item, color, theme }) {
  const { side, cardX, cardY, cardWidth, cardHeight, cardMidY, anchorX, anchorY, connectorTargetX, codeBlock, labelBlock, descBlock, headerH, pillar, code } = item;
  const left = side === "left";
  const badgeDim = badgeDimensions(CARD.badgeSize).badgeSize;
  const cardEdgeX = left ? roundCoordinate(cardX + cardWidth) : cardX;

  const contentX = roundCoordinate(cardX + CARD.padX);
  const headerTopY = roundCoordinate(cardY + CARD.padY);
  const badgeY = roundCoordinate(headerTopY + (headerH - badgeDim) / 2);
  const codeX = roundCoordinate(contentX + badgeDim + CARD.badgeGap);
  const labelX = roundCoordinate(codeX + codeBlock.width + CARD.codeGap);
  const labelY = roundCoordinate(headerTopY + (headerH - labelBlock.height) / 2);
  const codeY = roundCoordinate(labelY + (labelBlock.style.lineSpacing - codeBlock.style.lineSpacing) / 2);
  const descY = roundCoordinate(headerTopY + headerH + CARD.descGap);

  const straight = Math.abs(cardMidY - anchorY) < 1;
  const elbowX = left
    ? roundCoordinate(cardEdgeX + CARD.elbowBend)
    : roundCoordinate(cardEdgeX - CARD.elbowBend);

  return (
    <g className={`isometric-cube-callout isometric-cube-callout-${code}`}>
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

      <Badge
        icon={pillar.icon}
        x={contentX}
        y={badgeY}
        size={CARD.badgeSize}
        radius="full"
        color={color}
        variant="tint"
        shell={false}
        borderStyle="none"
      />

      <TextLines textLines={codeBlock} x={codeX} y={codeY} textColor={accentShade(color, theme)} />
      <TextLines textLines={labelBlock} x={labelX} y={labelY} textColor={theme.colors.strong} />
      <TextLines textLines={descBlock} x={contentX} y={descY} textColor={theme.colors.muted} />
    </g>
  );
}

export function FramedIsometricCubeBody({ layout, options = {} }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const baseAccent = options.accent ?? theme.colors.accent;
  const palette = options.palette || theme.colors.palette;
  const faceColors = options.colors === "palette"
    ? itemColors(layout.items.length, { accent: baseAccent, colors: "palette", palette })
    : rampColors(baseAccent, layout.items.length, { faintest: 0.34, deepest: 0, theme });

  // Paint left and right vertical faces before top face for clean isometric painter's order.
  const paintOrder = [layout.items[1], layout.items[2], layout.items[0]];

  return (
    <g className="framework-framed-isometric-cube">
      {!dark ? (
        <path d={polyPath(layout.floorShadow)} fill={theme.colors.strong} fillOpacity={0.07} />
      ) : null}

      <g className="isometric-cube-faces">
        {paintOrder.map((item) => (
          <IsometricCofferFace key={item.code} item={item} color={faceColors[item.index]} theme={theme} />
        ))}
      </g>

      <g className="isometric-cube-callouts">
        {layout.items.map((item, index) => (
          <PillarCalloutCard key={item.code} item={item} color={faceColors[index]} theme={theme} />
        ))}
      </g>
    </g>
  );
}
