import React from "react";
import {
  Badge,
  Connector,
  LINE_WIDTHS,
  Marker,
  SolidShadow,
  StableIcon,
  StyleSolid,
  Surface,
  TYPE_SCALE,
  TextLines,
  badgeDimensions,
  boxFaces,
  castShadow,
  contactShadow,
  cylinderFaces,
  evenCeil,
  isometricPaintOrder,
  isometricProjection,
  itemColors,
  markerExtent,
  measureBadgeLabel,
  prismFaceFills,
  rampColors,
  roundCoordinate,
  scopedId,
  styleGeometry,
  styleText,
  textOn,
  uprightFaceTransform,
  useTheme,
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// Isometric brick grid geometry (in stud-pitch units; each brick is 2x2 studs).
const BRICK = Object.freeze({
  du: 2,
  dv: 2,
  dz: 1.45,
  unitX: 46,
  unitY: 18,
  unitZ: 60,
  studRadius: 0.3,
  studHeight: 0.26,
  studShadowSpread: 0.06,
  groundShadowSpread: 0.14,
  iconSize: 28,
});

// Stepped left-side callout cards and descending funnel guide arrow.
const CARD = Object.freeze({
  minWidth: 238,
  maxWidth: 266,
  padX: 14,
  padY: 10,
  accentBarW: 4,
  badgeGap: 10,
  titleGap: 3,
  rowGap: 10,
  stepIndent: 22,
  radius: 10,
  connectorGap: 38,
  elbowInset: 14,
});

// Vertical descending arrow anchored behind the stepped callout column.
const GUIDE_ARROW = Object.freeze({
  xOffset: 10,
  shaftWidth: 36,
  headWidth: 74,
  headHeight: 36,
  topExtend: 14,
  bottomExtend: 42,
});

// Outer frame padding and schematic note chip.
const FRAME = Object.freeze({
  padX: 18,
  padY: 16,
  notePadX: 8,
  notePadY: 4,
  noteGap: 10,
});

const SCHEMATIC_NOTE = "Schematic shape";

const pt = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const polyPath = (points) => `M${points.map(pt).join("L")}Z`;

function arrowPolygonPath(cx, topY, bottomY) {
  const halfShaft = GUIDE_ARROW.shaftWidth / 2;
  const halfHead = GUIDE_ARROW.headWidth / 2;
  const shoulderY = bottomY - GUIDE_ARROW.headHeight;
  return polyPath([
    [cx - halfShaft, topY],
    [cx + halfShaft, topY],
    [cx + halfShaft, shoulderY],
    [cx + halfHead, shoulderY],
    [cx, bottomY],
    [cx - halfHead, shoulderY],
    [cx - halfShaft, shoulderY],
  ]);
}

function brickSpecList(tierCount) {
  const specs = [];
  for (let tier = 0; tier < tierCount; tier++) {
    const level = tierCount - 1 - tier;
    const z = level * BRICK.dz;
    if (level === 0) {
      specs.push({
        id: `t${tier}-center`,
        tier,
        level,
        arm: "center",
        at: [0, 0, z],
        size: [BRICK.du, BRICK.dv, BRICK.dz],
        hasIcon: true,
      });
    } else {
      specs.push({
        id: `t${tier}-back`,
        tier,
        level,
        arm: "back",
        at: [0, -level, z],
        size: [BRICK.du, BRICK.dv, BRICK.dz],
        hasIcon: false,
      });
      specs.push({
        id: `t${tier}-front`,
        tier,
        level,
        arm: "front",
        at: [0, level, z],
        size: [BRICK.du, BRICK.dv, BRICK.dz],
        hasIcon: true,
      });
    }
  }
  return specs;
}

function exposedStudPositions(brick, allBricks) {
  const [u0, v0, z0] = brick.at;
  const zTop = z0 + brick.size[2];
  const above = allBricks.filter((other) => other.level === brick.level + 1);
  const candidates = [];
  for (let iu = 0; iu < BRICK.du; iu++) {
    for (let iv = 0; iv < BRICK.dv; iv++) {
      const su = u0 + iu + 0.5;
      const sv = v0 + iv + 0.5;
      const covered = above.some((other) => {
        const [ou, ov] = other.at;
        return su > ou && su < ou + other.size[0] && sv > ov && sv < ov + other.size[1];
      });
      if (!covered) candidates.push([su, sv, zTop]);
    }
  }
  return candidates.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
}

function pointsBounds(points) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of points) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return { minX, maxX, minY, maxY };
}

function solidPoints(faces) {
  const pts = [...faces.top];
  if (faces.left) pts.push(...faces.left);
  if (faces.right) pts.push(...faces.right);
  if (faces.sides) {
    for (const side of faces.sides) pts.push(...side.points);
  }
  return pts;
}

export function layoutIsometricStuddedBricks(stages, measureText, options = {}, label) {
  const tierCount = stages.length;
  const textStyle = styleText(options);
  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14, textStyle.title.size),
    lineSpacing: Math.min(18, textStyle.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const noteStyle = TYPE_SCALE.small;
  const { badgeSize } = badgeDimensions("sm");
  const markerR = markerExtent("sm", "ring");

  // 1. Measure stepped callout cards.
  const textLeftInset = CARD.accentBarW + CARD.padX + badgeSize + CARD.badgeGap;
  const chromeW = textLeftInset + CARD.padX;
  const minWordW = Math.max(
    CARD.minWidth - chromeW,
    ...stages.map((s) => Math.max(
      wordFitWidth(s.title, titleStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
      wordFitWidth(s.description, descStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
    )),
  );
  const cardWidth = evenCeil(Math.max(CARD.minWidth, Math.min(CARD.maxWidth, minWordW + chromeW), minWordW + chromeW));
  const textMaxW = cardWidth - chromeW;

  const measuredStages = stages.map((stage, index) => {
    const code = String(index + 1).padStart(2, "0");
    const badgeLabel = measureBadgeLabel(code, { size: "sm", measureText });
    const titleLines = wrapLines(stage.title, { style: titleStyle, maxWidth: textMaxW, wordCap: textMaxW, measureText });
    const descLines = wrapLines(stage.description, { style: descStyle, maxWidth: textMaxW, wordCap: textMaxW, measureText });
    const textH = titleLines.height + CARD.titleGap + descLines.height;
    const height = evenCeil(Math.max(badgeSize + CARD.padY * 2, textH + CARD.padY * 2));
    return { index, code, stage, badgeLabel, titleLines, descLines, textH, height };
  });

  const cardHeight = Math.max(...measuredStages.map((m) => m.height));
  const cardsStackH = tierCount * cardHeight + (tierCount - 1) * CARD.rowGap;

  // 2. Build isometric brick assembly in raw projection space (origin 0,0) to measure exact bounds.
  const rawProject = isometricProjection({
    x: 0,
    y: 0,
    unitX: BRICK.unitX,
    unitY: BRICK.unitY,
    unitZ: BRICK.unitZ,
  });

  const orderedSpecs = isometricPaintOrder(brickSpecList(tierCount));
  const bottomFootprint = [[0, 0], [BRICK.du, 0], [BRICK.du, BRICK.dv], [0, BRICK.dv]];

  const rawPoints = [
    ...castShadow(rawProject, bottomFootprint, 0, BRICK.dz * 1.1),
    ...contactShadow(rawProject, bottomFootprint, 0, BRICK.groundShadowSpread),
  ];

  for (const spec of orderedSpecs) {
    rawPoints.push(...solidPoints(boxFaces(rawProject, spec.at, spec.size)));
    for (const studPos of exposedStudPositions(spec, orderedSpecs)) {
      rawPoints.push(...solidPoints(cylinderFaces(rawProject, studPos, BRICK.studRadius, BRICK.studHeight)));
    }
  }
  const rawBounds = pointsBounds(rawPoints);

  // Compute front-left anchor Y for each tier in raw projection space to align cards vertically.
  const rawFrontAnchorYs = Array.from({ length: tierCount }, (_, tier) => {
    const level = tierCount - 1 - tier;
    return rawProject([0, level + BRICK.dv, level * BRICK.dz + BRICK.dz * 0.5])[1];
  });
  const frontMidYRaw = (rawFrontAnchorYs[0] + rawFrontAnchorYs[tierCount - 1]) / 2;

  // 3. Place the stepped callout column on the left and the brick sculpture on the right.
  const arrowLeftEdge = FRAME.padX;
  const arrowCenterX = roundCoordinate(arrowLeftEdge + GUIDE_ARROW.headWidth / 2);
  const firstCardX = roundCoordinate(arrowCenterX - GUIDE_ARROW.shaftWidth / 2 + GUIDE_ARROW.xOffset);
  const lastCardRight = firstCardX + (tierCount - 1) * CARD.stepIndent + cardWidth;

  // Determine sculpture origin X so every card clears its corresponding brick with room for the connector.
  const rawLeftEdges = Array.from({ length: tierCount }, (_, tier) => {
    const level = tierCount - 1 - tier;
    return rawProject([0, level + BRICK.dv, level * BRICK.dz + BRICK.dz * 0.5])[0];
  });
  const originX = roundCoordinate(Math.max(
    ...Array.from({ length: tierCount }, (_, tier) => {
      const cardRight = firstCardX + tier * CARD.stepIndent + cardWidth;
      return cardRight + CARD.connectorGap - rawLeftEdges[tier];
    }),
    lastCardRight + 16 - rawBounds.minX,
  ));

  // Align the vertical midpoint of the stepped cards with the midpoint of the front-left brick arm.
  const cardsTopUnshifted = frontMidYRaw - cardsStackH / 2;
  const arrowTopUnshifted = cardsTopUnshifted - GUIDE_ARROW.topExtend;
  const arrowBottomUnshifted = cardsTopUnshifted + cardsStackH + GUIDE_ARROW.bottomExtend;
  const minContentY = Math.min(rawBounds.minY, arrowTopUnshifted);
  const originY = roundCoordinate(FRAME.padY - minContentY);

  const project = isometricProjection({
    x: originX,
    y: originY,
    unitX: BRICK.unitX,
    unitY: BRICK.unitY,
    unitZ: BRICK.unitZ,
  });

  // 4. Project final bricks, studs, shadows, and face icon transforms.
  const groundCastShadow = castShadow(project, bottomFootprint, 0, BRICK.dz * 1.1);
  const groundContactShadow = contactShadow(project, bottomFootprint, 0, BRICK.groundShadowSpread);

  const bricks = orderedSpecs.map((spec) => {
    const faces = boxFaces(project, spec.at, spec.size);
    const studs = exposedStudPositions(spec, orderedSpecs).map((studPos) => {
      const [su, sv, zTop] = studPos;
      const r = BRICK.studRadius;
      const studFootprint = [
        [su - r, sv - r],
        [su + r, sv - r],
        [su + r, sv + r],
        [su - r, sv + r],
      ];
      return {
        key: `${spec.id}-${su}-${sv}`,
        shadow: contactShadow(project, studFootprint, zTop, BRICK.studShadowSpread),
        at: project(studPos),
      };
    });
    const [u0, v0, z0] = spec.at;
    const iconTransform = spec.hasIcon
      ? uprightFaceTransform(project, [u0 + BRICK.du, v0 + BRICK.dv / 2, z0 + BRICK.dz / 2], [0, -1])
      : null;
    return { ...spec, faces, studs, iconTransform };
  });

  // 5. Place cards, guide arrow, and connectors.
  const cardsTopY = roundCoordinate(cardsTopUnshifted + originY);
  const cards = measuredStages.map((m, tier) => {
    const level = tierCount - 1 - tier;
    const x = roundCoordinate(firstCardX + tier * CARD.stepIndent);
    const y = roundCoordinate(cardsTopY + tier * (cardHeight + CARD.rowGap));
    const midY = roundCoordinate(y + cardHeight / 2);
    const cardRight = roundCoordinate(x + cardWidth);

    const [brickEdgeX, brickEdgeY] = project([0, level + BRICK.dv, level * BRICK.dz + BRICK.dz * 0.52]);
    const markerX = roundCoordinate(brickEdgeX - markerR - 4);
    const markerY = roundCoordinate(brickEdgeY);
    const lineStartX = cardRight;
    const lineEndX = roundCoordinate(markerX - markerR);
    const dy = Math.abs(markerY - midY);

    let connector;
    if (dy < 2) {
      connector = {
        route: "straight",
        x1: lineStartX,
        y1: markerY,
        x2: lineEndX,
        y2: markerY,
      };
    } else {
      const elbowX = roundCoordinate(Math.max(lineStartX + 10, lineEndX - CARD.elbowInset));
      connector = {
        route: "orthogonal",
        points: [
          [lineStartX, midY],
          [elbowX, midY],
          [elbowX, markerY],
          [lineEndX, markerY],
        ],
      };
    }

    return {
      ...m,
      x,
      y,
      width: cardWidth,
      height: cardHeight,
      midY,
      badgeX: roundCoordinate(x + CARD.accentBarW + CARD.padX),
      badgeY: roundCoordinate(y + (cardHeight - badgeSize) / 2),
      textX: roundCoordinate(x + textLeftInset),
      titleY: roundCoordinate(y + (cardHeight - m.textH) / 2),
      descY: roundCoordinate(y + (cardHeight - m.textH) / 2 + m.titleLines.height + CARD.titleGap),
      markerX,
      markerY,
      connector,
    };
  });

  const arrow = {
    path: arrowPolygonPath(
      arrowCenterX,
      roundCoordinate(arrowTopUnshifted + originY),
      roundCoordinate(arrowBottomUnshifted + originY),
    ),
    bottomY: roundCoordinate(arrowBottomUnshifted + originY),
  };

  // 6. Place schematic shape note at bottom-right under the funnel.
  const noteLines = wrapLines(label(SCHEMATIC_NOTE), { style: noteStyle, maxWidth: 180, measureText });
  const noteW = evenCeil(noteLines.width + FRAME.notePadX * 2);
  const noteH = evenCeil(noteLines.height + FRAME.notePadY * 2);

  const sculptureRight = roundCoordinate(rawBounds.maxX + originX);
  const sculptureBottom = roundCoordinate(rawBounds.maxY + originY);
  const contentBottom = Math.max(arrow.bottomY, sculptureBottom + FRAME.noteGap + noteH);

  const width = evenCeil(Math.max(sculptureRight, lastCardRight) + FRAME.padX);
  const height = evenCeil(contentBottom + FRAME.padY);

  const note = {
    x: roundCoordinate(width - FRAME.padX - noteW),
    y: roundCoordinate(height - FRAME.padY - noteH),
    width: noteW,
    height: noteH,
    textX: roundCoordinate(width - FRAME.padX - noteW + FRAME.notePadX),
    textY: roundCoordinate(height - FRAME.padY - noteH + FRAME.notePadY),
    lines: noteLines,
  };

  return {
    width,
    height,
    tierCount,
    stages,
    bricks,
    studFaces: cylinderFaces(rawProject, [0, 0, 0], BRICK.studRadius, BRICK.studHeight),
    groundCastShadow,
    groundContactShadow,
    cards,
    arrow,
    note,
  };
}

export function IsometricStuddedBricksBody({ layout, options = {} }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const tierColors = options.colors === "palette"
    ? itemColors(layout.tierCount, { colors: "palette", palette: options.palette || theme.colors.palette })
    : rampColors(accent, layout.tierCount, { faintest: 0.46, deepest: 0, theme });

  const paint = styleGeometry({ ...options, cardFill: "solid", borderWeight: "none", shadow: "none" });

  return (
    <g>
      {/* Subtle descending funnel guide arrow anchored behind the stepped callout cards */}
      <path
        d={layout.arrow.path}
        fill={theme.colors.soft}
        stroke={theme.colors.edge}
        strokeWidth={LINE_WIDTHS.hairline}
        strokeLinejoin="round"
      />

      {/* Ground shadow under the base brick */}
      <SolidShadow points={layout.groundCastShadow} kind="cast" />
      <SolidShadow points={layout.groundContactShadow} kind="contact" />

      {/* Connectors and markers linking stepped callout cards to each brick tier */}
      {layout.cards.map((card) => {
        const color = tierColors[card.index];
        return (
          <g key={`link-${card.index}`}>
            {card.connector.route === "straight" ? (
              <Connector
                route="straight"
                x1={card.connector.x1}
                y1={card.connector.y1}
                x2={card.connector.x2}
                y2={card.connector.y2}
                color={color}
                lineWidth={LINE_WIDTHS.light}
                lineOpacity={0.75}
              />
            ) : (
              <Connector
                route="orthogonal"
                points={card.connector.points}
                color={color}
                lineWidth={LINE_WIDTHS.light}
                lineOpacity={0.75}
                radius={6}
              />
            )}
            <Marker x={card.markerX} y={card.markerY} size="sm" kind="ring" color={color} />
          </g>
        );
      })}

      {/* Stepped callout cards */}
      {layout.cards.map((card) => {
        const color = tierColors[card.index];
        return (
          <g key={`card-${card.index}`}>
            <Surface
              x={card.x}
              y={card.y}
              width={card.width}
              height={card.height}
              radius={CARD.radius}
            />
            <rect
              x={card.x}
              y={card.y}
              width={CARD.accentBarW}
              height={card.height}
              rx={2}
              fill={color}
            />
            <Badge
              x={card.badgeX}
              y={card.badgeY}
              size="sm"
              shape="square"
              variant="solid"
              color={color}
              label={card.badgeLabel}
            />
            <TextLines
              x={card.textX}
              y={card.titleY}
              textLines={card.titleLines}
              color={theme.colors.strong}
            />
            <TextLines
              x={card.textX}
              y={card.descY}
              textLines={card.descLines}
              color={theme.colors.muted}
            />
          </g>
        );
      })}

      {/* Isometric 3D studded building blocks in exact back-to-front paint order */}
      <defs>
        {tierColors.map((color, tier) => (
          <g key={tier} id={scopedId("funnel-stud", [tier, color])}>
            <StyleSolid faces={layout.studFaces} color={color} treatment={paint} />
          </g>
        ))}
      </defs>
      {layout.bricks.map((brick) => {
        const color = tierColors[brick.tier];
        const stage = layout.stages[brick.tier];
        const rightFill = prismFaceFills(color, theme).right;
        const iconInk = textOn(rightFill);
        const labels = brick.hasIcon
          ? {
              right: (
                <g transform={brick.iconTransform}>
                  <StableIcon
                    icon={stage.icon}
                    x={-BRICK.iconSize / 2}
                    y={-BRICK.iconSize / 2}
                    size={BRICK.iconSize}
                    color={iconInk}
                  />
                </g>
              ),
            }
          : undefined;
        return (
          <g key={brick.id}>
            <StyleSolid faces={brick.faces} color={color} treatment={paint} labels={labels} />
            {brick.studs.map((stud) => (
              <g key={stud.key}>
                <SolidShadow points={stud.shadow} kind="contact" />
                <use href={`#${scopedId("funnel-stud", [brick.tier, color])}`} x={stud.at[0]} y={stud.at[1]} />
              </g>
            ))}
          </g>
        );
      })}

      {/* Required schematic note on its own quiet surface */}
      <Surface
        x={layout.note.x}
        y={layout.note.y}
        width={layout.note.width}
        height={layout.note.height}
        fill={theme.colors.soft}
        border={theme.colors.edge}
        borderWidth={LINE_WIDTHS.hairline}
        radius={6}
      />
      <TextLines
        x={layout.note.textX}
        y={layout.note.textY}
        textLines={layout.note.lines}
        color={theme.colors.muted}
      />
    </g>
  );
}
