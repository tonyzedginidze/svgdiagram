import React from "react";
import {
  Badge,
  Marker,
  Surface,
  TitleBlock,
  TYPE_SCALE,
  badgeDimensions,
  evenCeil,
  measureBadgeLabel,
  mixHex,
  rampColors,
  roundCoordinate,
  roundedPolygonPath,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  useTheme,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Geometric constants for the 3-fold rotationally symmetric interlocking hexagonal triad.
const HEX = Object.freeze({
  outerRadius: 84,
  centerOffset: 66,
  cornerRadius: 16,
  extrudeDepth: 13,
  cardGap: 28,
  leaderReachX: 34,
  leaderLiftY: 22,
});

// Measured dimensions for the three callout cards.
const CARD = Object.freeze({
  padX: 16,
  padY: 14,
  badgeGap: 10,
  textWidth: 204,
  wordCap: 238,
  verticalGap: 24,
});

const SQRT3 = Math.sqrt(3);

// Rotates a point (x, y) clockwise by deg degrees around the origin.
function rotate(x, y, deg) {
  const rad = (deg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [x * c - y * s, x * s + y * c];
}

// Canonical Top (0°) hexagonal C-block vertices around (0, 0), rotated by 0°, 120°, 240° for exact 3-fold symmetry.
function blockPolygonPoints(cx, cy, rotationDeg, shiftX = 0, shiftY = 0) {
  const r = HEX.outerRadius;
  const d = HEX.centerOffset;
  const halfW = (r * SQRT3) / 2;

  // 6-vertex concave hexagonal C-block wrapping the top apex and right shoulder while carving the central chamber.
  const local = [
    [-halfW, -d - r * 0.48],
    [0, -d - r],
    [halfW, -d - r * 0.48],
    [halfW, -d + r * 0.56],
    [halfW * 0.52, -d + r * 0.8],
    [halfW * 0.44, -d + r * 0.4],
    [-halfW * 0.58, -d - r * 0.16],
    [-halfW, -d - r * 0.06],
  ];

  return local.map(([x, y]) => {
    const [rx, ry] = rotate(x + shiftX, y + shiftY, rotationDeg);
    return [roundCoordinate(cx + rx), roundCoordinate(cy + ry)];
  });
}

// Visual center of the canonical Top C-block for its centered circular icon medallion.
function blockBadgeCenter(cx, cy, rotationDeg) {
  const [rx, ry] = rotate(6, -HEX.centerOffset - 18, rotationDeg);
  return [roundCoordinate(cx + rx), roundCoordinate(cy + ry)];
}

export function layout(parameters, measureText, options = {}) {
  const geometry = styleGeometry(options);
  const textStyle = styleText(options);
  const spacing = geometry.spacing ?? 1;
  const scale = Math.min(1.15, geometry.textScale);

  const iconBadgeSize = badgeDimensions("lg").badgeSize;
  const cardBadgeSize = badgeDimensions("xs").badgeSize;

  // Rotations: 0 = Top (Option 1, upper-right card), 120 = Bottom-Right (Option 2, lower-right card),
  // 240 = Bottom-Left (Option 3, middle-left card).
  const rotations = [0, 120, 240];

  const measuredBlocks = parameters.blocks.map((block, index) => {
    const code = String(index + 1).padStart(2, "0");
    const cardBadge = measureBadgeLabel(code, { size: "xs", measureText });
    const text = wrapTitleBlock(
      { title: block.title, description: block.description },
      {
        maxWidth: Math.round(CARD.textWidth * scale),
        wordCap: Math.round(CARD.wordCap * scale),
        measureText,
        style: {
          title: textStyle.title,
          description: TYPE_SCALE.small,
          gap: 4,
        },
      },
    );
    return {
      ...block,
      code,
      rotation: rotations[index],
      cardBadge,
      text,
      cardWidth: evenCeil(text.width + CARD.padX * 2 + cardBadgeSize + CARD.badgeGap),
      cardHeight: evenCeil(text.height + CARD.padY * 2),
    };
  });

  const cardWidth = Math.max(...measuredBlocks.map((b) => b.cardWidth));
  for (const b of measuredBlocks) b.cardWidth = cardWidth;

  const triadExtentX = evenCeil(HEX.centerOffset + HEX.outerRadius + 10);
  const triadExtentY = evenCeil(HEX.centerOffset + HEX.outerRadius + 10);

  const leaderSpan = HEX.leaderReachX + HEX.cardGap + spacing * 4;
  const cx = evenCeil(cardWidth + leaderSpan + triadExtentX * 0.82);
  const rightStackHeight = measuredBlocks[0].cardHeight + measuredBlocks[1].cardHeight + CARD.verticalGap + spacing * 4;
  const cy = evenCeil(Math.max(triadExtentY, rightStackHeight / 2 + 12));

  const width = evenCeil(cx + triadExtentX * 0.82 + leaderSpan + cardWidth + 4);
  const height = evenCeil(Math.max(cy + triadExtentY, rightStackHeight + 24) + 4);

  const rightCardX = roundCoordinate(cx + triadExtentX * 0.82 + leaderSpan);
  const leftCardX = roundCoordinate(cx - triadExtentX * 0.82 - leaderSpan - cardWidth);

  const cardsTopRightY = roundCoordinate(Math.max(8, cy - rightStackHeight / 2));
  const cardsBotRightY = roundCoordinate(cardsTopRightY + measuredBlocks[0].cardHeight + CARD.verticalGap + spacing * 4);
  const cardLeftY = roundCoordinate(cy - measuredBlocks[2].cardHeight / 2);

  const blocks = measuredBlocks.map((block, index) => {
    const facePoints = blockPolygonPoints(cx, cy, block.rotation, 0, 0);
    // Shift inward toward the central chamber along the local +y axis (rotated by block.rotation) for 3D inner wall.
    const wallPoints = blockPolygonPoints(cx, cy, block.rotation, 0, HEX.extrudeDepth);
    const facePath = roundedPolygonPath(facePoints, HEX.cornerRadius);
    const wallPath = roundedPolygonPath(wallPoints, HEX.cornerRadius);
    const [bx, by] = blockBadgeCenter(cx, cy, block.rotation);

    const [g1x, g1y] = facePoints[1];
    const [g2x, g2y] = facePoints[4];

    let cardX;
    let cardY;
    let leaderPath;
    let dotPos;

    if (index === 0) {
      // Top block -> upper-right card with smooth curved leader.
      cardX = rightCardX;
      cardY = cardsTopRightY;
      const sx = roundCoordinate(cx + 88);
      const sy = roundCoordinate(cy - 96);
      const ex = roundCoordinate(cardX - 14);
      const ey = roundCoordinate(cardY + 26);
      const ctrlX = roundCoordinate(sx + (ex - sx) * 0.25);
      const ctrlY = roundCoordinate(ey);
      leaderPath = `M${sx} ${sy}Q${ctrlX} ${ctrlY} ${ex} ${ey}`;
      dotPos = [ex, ey];
    } else if (index === 1) {
      // Bottom-right block -> lower-right card with smooth curved leader.
      cardX = rightCardX;
      cardY = cardsBotRightY;
      const sx = roundCoordinate(cx + 132);
      const sy = roundCoordinate(cy + 36);
      const ex = roundCoordinate(cardX - 14);
      const ey = roundCoordinate(cardY + 26);
      const ctrlX = roundCoordinate(sx + (ex - sx) * 0.35);
      const ctrlY = roundCoordinate(ey);
      leaderPath = `M${sx} ${sy}Q${ctrlX} ${ctrlY} ${ex} ${ey}`;
      dotPos = [ex, ey];
    } else {
      // Bottom-left block -> middle-left card with smooth curved leader.
      cardX = leftCardX;
      cardY = cardLeftY;
      const sx = roundCoordinate(cx - 122);
      const sy = roundCoordinate(cy - 18);
      const ex = roundCoordinate(cardX + cardWidth + 14);
      const ey = roundCoordinate(cardY + 26);
      const ctrlX = roundCoordinate(sx + (ex - sx) * 0.35);
      const ctrlY = roundCoordinate(ey);
      leaderPath = `M${sx} ${sy}Q${ctrlX} ${ctrlY} ${ex} ${ey}`;
      dotPos = [ex, ey];
    }

    return {
      ...block,
      facePath,
      wallPath,
      badgeX: roundCoordinate(bx - iconBadgeSize / 2),
      badgeY: roundCoordinate(by - iconBadgeSize / 2),
      gradientCoords: { x1: g1x, y1: g1y, x2: g2x, y2: g2y },
      cardX,
      cardY,
      leaderPath,
      dotPos,
    };
  });

  return {
    cx,
    cy,
    width,
    height,
    cardBadgeSize,
    blocks,
  };
}

export function Body({ layout: measured, options = {} }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const usePalette = (options.colors ?? "palette") === "palette";
  const blockColors = usePalette
    ? seriesColors(3, { palette: options.palette || theme.colors.palette, theme })
    : rampColors(accent, 3, { faintest: 0.34, deepest: 0, theme });

  return (
    <g>
      <defs>
        {measured.blocks.map((block, index) => {
          const base = blockColors[index];
          const light = mixHex(base, theme.colors.surface, 0.14);
          const deep = mixHex(base, theme.colors.strong, 0.08);
          const gradId = scopedId("hex-triad-face", [index, base, theme.mode]);
          return (
            <linearGradient
              key={gradId}
              id={gradId}
              gradientUnits="userSpaceOnUse"
              x1={block.gradientCoords.x1}
              y1={block.gradientCoords.y1}
              x2={block.gradientCoords.x2}
              y2={block.gradientCoords.y2}
            >
              <stop offset="0%" stopColor={light} />
              <stop offset="65%" stopColor={base} />
              <stop offset="100%" stopColor={deep} />
            </linearGradient>
          );
        })}
      </defs>

      <g className="diagram-hex-triad">
        {measured.blocks.map((block, index) => {
          const base = blockColors[index];
          const wallFill = mixHex(base, theme.colors.strong, 0.26);
          const rimStroke = mixHex(base, theme.colors.surface, 0.34);
          const gradId = scopedId("hex-triad-face", [index, base, theme.mode]);

          return (
            <g key={block.code}>
              <path d={block.wallPath} fill={wallFill} />
              <path
                d={block.facePath}
                fill={`url(#${gradId})`}
                stroke={rimStroke}
                strokeWidth={1}
              />
              <Badge
                icon={block.icon}
                size="lg"
                radius="full"
                shell
                variant="tint"
                borderStyle="none"
                color={base}
                x={block.badgeX}
                y={block.badgeY}
              />
            </g>
          );
        })}
      </g>

      <g className="diagram-hex-callouts">
        {measured.blocks.map((block, index) => {
          const base = blockColors[index];
          const badgeX = roundCoordinate(block.cardX + CARD.padX);
          const badgeY = roundCoordinate(block.cardY + CARD.padY + 1);
          const textX = roundCoordinate(badgeX + measured.cardBadgeSize + CARD.badgeGap);
          const textY = roundCoordinate(block.cardY + CARD.padY);

          return (
            <g key={`card-${block.code}`}>
              <path
                d={block.leaderPath}
                fill="none"
                stroke={base}
                strokeWidth={1.5}
                strokeLinecap="round"
              />
              <Marker
                x={block.dotPos[0]}
                y={block.dotPos[1]}
                size="sm"
                kind="solid"
                color={base}
              />
              <Surface
                x={block.cardX}
                y={block.cardY}
                width={block.cardWidth}
                height={block.cardHeight}
                fill={theme.colors.surface}
                border={theme.colors.edge}
              />
              <Badge
                label={block.cardBadge}
                size="xs"
                radius="full"
                shell={false}
                variant="solid"
                borderStyle="none"
                color={base}
                x={badgeX}
                y={badgeY}
              />
              <TitleBlock
                titleBlock={block.text}
                x={textX}
                y={textY}
                anchor="start"
              />
            </g>
          );
        })}
      </g>
    </g>
  );
}
