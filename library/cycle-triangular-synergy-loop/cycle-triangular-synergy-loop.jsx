import React from "react";
import {
  Badge,
  Connector,
  Marker,
  Surface,
  TitleBlock,
  TYPE_SCALE,
  badgeDimensions,
  evenCeil,
  markerExtent,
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

// Geometric constants for the 3-fold rotationally symmetric interlocking triangular loop.
const TRIAD = Object.freeze({
  outerRadius: 152,
  innerRadius: 52,
  seamGap: 8,
  outerCornerRadius: 20,
  elbowCornerRadius: 18,
  innerCornerRadius: 10,
  leaderOffset: 10,
  leaderDiagRun: 22,
  leaderHorizRun: 26,
  bottomLeaderRun: 26,
});

// Measured dimensions for the three callout cards.
const CARD = Object.freeze({
  padX: 16,
  padY: 14,
  textWidth: 210,
  wordCap: 244,
  bottomTextWidth: 300,
  bottomWordCap: 340,
  sideGap: 10,
});

const SQRT3 = Math.sqrt(3);

// Rotates a point (x, y) clockwise by deg degrees around the origin.
function rotate(x, y, deg) {
  const rad = (deg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [x * c - y * s, x * s + y * c];
}

// Builds the 4 exact vertices of the canonical bottom interlocking arm in local coordinates around (0, 0),
// then rotates by 0, 120, or 240 degrees for exact 3-fold symmetry with uniform parallel seamGap.
function armPolygonPoints(cx, cy, rotationDeg) {
  const aOut = TRIAD.outerRadius / 2;
  const aIn = TRIAD.innerRadius / 2;
  const halfSideOut = (TRIAD.outerRadius * SQRT3) / 2;
  const xOuterLeftAtInner = -(aIn + TRIAD.outerRadius) / SQRT3;
  const xInnerRightAtOuter = (aOut + TRIAD.innerRadius) / SQRT3;
  const xInnerRightAtInner = (TRIAD.innerRadius * SQRT3) / 2;
  const seamHorizShift = TRIAD.seamGap / (SQRT3 / 2);

  // Bottom arm vertices (clockwise): outer bottom-left, outer bottom-right elbow, inner-right tip, outer-left shoulder.
  const local = [
    [-halfSideOut, aOut],
    [xInnerRightAtOuter - seamHorizShift, aOut],
    [xInnerRightAtInner - seamHorizShift, aIn],
    [xOuterLeftAtInner, aIn],
  ];

  return local.map(([x, y]) => {
    const [rx, ry] = rotate(x, y, rotationDeg);
    return [roundCoordinate(cx + rx), roundCoordinate(cy + ry)];
  });
}

// Visual center of the canonical bottom arm for its circular icon badge, rotated for each arm.
function armBadgeCenter(cx, cy, rotationDeg) {
  const aOut = TRIAD.outerRadius / 2;
  const aIn = TRIAD.innerRadius / 2;
  const localX = -22;
  const localY = (aOut + aIn) / 2;
  const [rx, ry] = rotate(localX, localY, rotationDeg);
  return [roundCoordinate(cx + rx), roundCoordinate(cy + ry)];
}

export function layout(parameters, measureText, options = {}) {
  const geometry = styleGeometry(options);
  const textStyle = styleText(options);
  const spacing = geometry.spacing ?? 1;
  const scale = Math.min(1.16, geometry.textScale);

  const badgeSize = badgeDimensions("md").badgeSize;

  // Stage 0 = top-left arm (120°), Stage 1 = right arm (240°), Stage 2 = bottom arm (0°).
  const rotations = [120, 240, 0];

  const measuredStages = parameters.stages.map((stage, index) => {
    const isBottom = index === 2;
    const text = wrapTitleBlock(
      { title: stage.title, description: stage.description },
      {
        maxWidth: Math.round((isBottom ? CARD.bottomTextWidth : CARD.textWidth) * scale),
        wordCap: Math.round((isBottom ? CARD.bottomWordCap : CARD.wordCap) * scale),
        measureText,
        style: {
          title: textStyle.title,
          description: TYPE_SCALE.small,
          gap: 4,
        },
      },
    );
    return {
      ...stage,
      rotation: rotations[index],
      text,
      cardWidth: evenCeil(text.width + CARD.padX * 2),
      cardHeight: evenCeil(text.height + CARD.padY * 2),
    };
  });

  const sideCardWidth = Math.max(measuredStages[0].cardWidth, measuredStages[1].cardWidth);
  measuredStages[0].cardWidth = sideCardWidth;
  measuredStages[1].cardWidth = sideCardWidth;

  const halfSideOut = (TRIAD.outerRadius * SQRT3) / 2;
  const aOut = TRIAD.outerRadius / 2;
  const leaderReachX = TRIAD.leaderOffset + TRIAD.leaderDiagRun + TRIAD.leaderHorizRun + CARD.sideGap + spacing * 4;
  const sideAnchorHalfX = roundCoordinate(halfSideOut * 0.56);

  const leftEdge = Math.min(-halfSideOut, -(sideAnchorHalfX + leaderReachX + sideCardWidth));
  const rightEdge = Math.max(halfSideOut, sideAnchorHalfX + leaderReachX + sideCardWidth);

  const cx = evenCeil(Math.abs(leftEdge) + 4);
  const cy = evenCeil(TRIAD.outerRadius + 4);
  const width = evenCeil(cx + rightEdge + 4);

  const bottomLeaderRun = TRIAD.bottomLeaderRun + spacing * 4;
  const bottomCardY = roundCoordinate(cy + aOut + TRIAD.leaderOffset + bottomLeaderRun + 8);
  const height = evenCeil(bottomCardY + measuredStages[2].cardHeight + 4);

  const arms = measuredStages.map((stage, index) => {
    const points = armPolygonPoints(cx, cy, stage.rotation);
    const path = roundedPolygonPath(points, TRIAD.outerCornerRadius);
    const [bx, by] = armBadgeCenter(cx, cy, stage.rotation);

    // Compute gradient endpoints along each arm's natural flow direction.
    const [g1x, g1y] = points[0];
    const [g2x, g2y] = points[1];

    let cardX;
    let cardY;
    let leaderPoints;
    let anchorDot;

    if (index === 0) {
      // Top-left arm: anchor on outer-left slope, bent elbow leader left to upper-left card.
      const anchorX = roundCoordinate(cx - sideAnchorHalfX - TRIAD.leaderOffset);
      const anchorY = roundCoordinate(cy - TRIAD.outerRadius * 0.2);
      const bendX = roundCoordinate(anchorX - TRIAD.leaderDiagRun);
      const bendY = roundCoordinate(anchorY - TRIAD.leaderDiagRun * 0.9);
      const endX = roundCoordinate(bendX - TRIAD.leaderHorizRun);
      anchorDot = [anchorX, anchorY];
      leaderPoints = [
        [anchorX, anchorY],
        [bendX, bendY],
        [endX, bendY],
      ];
      cardX = roundCoordinate(endX - CARD.sideGap - stage.cardWidth);
      cardY = roundCoordinate(Math.max(4, bendY - stage.cardHeight / 2));
    } else if (index === 1) {
      // Right arm: mirrored anchor on outer-right slope, bent elbow leader right to upper-right card.
      const anchorX = roundCoordinate(cx + sideAnchorHalfX + TRIAD.leaderOffset);
      const anchorY = roundCoordinate(cy - TRIAD.outerRadius * 0.2);
      const bendX = roundCoordinate(anchorX + TRIAD.leaderDiagRun);
      const bendY = roundCoordinate(anchorY - TRIAD.leaderDiagRun * 0.9);
      const endX = roundCoordinate(bendX + TRIAD.leaderHorizRun);
      anchorDot = [anchorX, anchorY];
      leaderPoints = [
        [anchorX, anchorY],
        [bendX, bendY],
        [endX, bendY],
      ];
      cardX = roundCoordinate(endX + CARD.sideGap);
      cardY = roundCoordinate(Math.max(4, bendY - stage.cardHeight / 2));
    } else {
      // Bottom arm: vertical leader straight down from bottom center to centered bottom card.
      const anchorX = cx;
      const anchorY = roundCoordinate(cy + aOut + TRIAD.leaderOffset);
      const endY = roundCoordinate(bottomCardY - 6);
      anchorDot = [anchorX, anchorY];
      leaderPoints = [
        [anchorX, anchorY],
        [anchorX, endY],
      ];
      cardX = roundCoordinate(cx - stage.cardWidth / 2);
      cardY = bottomCardY;
    }

    return {
      ...stage,
      path,
      badgeX: roundCoordinate(bx - badgeSize / 2),
      badgeY: roundCoordinate(by - badgeSize / 2),
      gradientCoords: { x1: g1x, y1: g1y, x2: g2x, y2: g2y },
      cardX,
      cardY,
      leaderPoints,
      anchorDot,
    };
  });

  return {
    cx,
    cy,
    width,
    height,
    arms,
  };
}

export function Body({ layout: measured, options = {} }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const usePalette = (options.colors ?? "palette") === "palette";
  const armColors = usePalette
    ? seriesColors(3, { palette: options.palette || theme.colors.palette, theme })
    : rampColors(accent, 3, { faintest: 0.34, deepest: 0, theme });

  return (
    <g>
      <defs>
        {measured.arms.map((arm, index) => {
          const base = armColors[index];
          const light = mixHex(base, theme.colors.surface, 0.14);
          const deep = mixHex(base, theme.colors.strong, 0.12);
          const gradId = scopedId("synergy-arm", [index, base, theme.mode]);
          return (
            <linearGradient
              key={gradId}
              id={gradId}
              gradientUnits="userSpaceOnUse"
              x1={arm.gradientCoords.x1}
              y1={arm.gradientCoords.y1}
              x2={arm.gradientCoords.x2}
              y2={arm.gradientCoords.y2}
            >
              <stop offset="0%" stopColor={light} />
              <stop offset="55%" stopColor={base} />
              <stop offset="100%" stopColor={deep} />
            </linearGradient>
          );
        })}
      </defs>

      <g className="diagram-synergy-triad">
        {measured.arms.map((arm, index) => {
          const base = armColors[index];
          const gradId = scopedId("synergy-arm", [index, base, theme.mode]);
          const rimStroke = mixHex(base, theme.colors.surface, 0.32);

          return (
            <g key={index}>
              <path
                d={arm.path}
                fill={`url(#${gradId})`}
                stroke={rimStroke}
                strokeWidth={1}
              />
              <Badge
                icon={arm.icon}
                size="md"
                radius="full"
                shell
                variant="tint"
                borderStyle="none"
                color={base}
                x={arm.badgeX}
                y={arm.badgeY}
              />
            </g>
          );
        })}
      </g>

      <g className="diagram-synergy-callouts">
        {measured.arms.map((arm, index) => {
          const base = armColors[index];
          const ringClear = markerExtent("sm", "ring");
          const solidClear = markerExtent("sm", "solid");
          const pts = arm.leaderPoints;
          const lastPoint = pts[pts.length - 1];
          const trimSegment = ([x1, y1], [x2, y2], startTrim, endTrim) => {
            const dx = x2 - x1;
            const dy = y2 - y1;
            const len = Math.hypot(dx, dy);
            const ux = dx / len;
            const uy = dy / len;
            return {
              x1: roundCoordinate(x1 + ux * startTrim),
              y1: roundCoordinate(y1 + uy * startTrim),
              x2: roundCoordinate(x2 - ux * endTrim),
              y2: roundCoordinate(y2 - uy * endTrim),
            };
          };
          const segments = pts.slice(0, -1).map((start, segIndex) =>
            trimSegment(
              start,
              pts[segIndex + 1],
              segIndex === 0 ? solidClear : 0,
              segIndex === pts.length - 2 ? ringClear : 0,
            ),
          );
          return (
            <g key={index}>
              {segments.map((seg, segIndex) => (
                <Connector
                  key={segIndex}
                  x1={seg.x1}
                  y1={seg.y1}
                  x2={seg.x2}
                  y2={seg.y2}
                  color={base}
                  lineWidth={1.5}
                />
              ))}
              <Marker
                x={arm.anchorDot[0]}
                y={arm.anchorDot[1]}
                size="sm"
                kind="solid"
                color={base}
              />
              <Marker
                x={lastPoint[0]}
                y={lastPoint[1]}
                size="sm"
                kind="ring"
                color={base}
              />
              <Surface
                x={arm.cardX}
                y={arm.cardY}
                width={arm.cardWidth}
                height={arm.cardHeight}
                fill={theme.colors.surface}
                border={theme.colors.edge}
              />
              <TitleBlock
                titleBlock={arm.text}
                x={roundCoordinate(arm.cardX + CARD.padX)}
                y={roundCoordinate(arm.cardY + CARD.padY)}
                anchor="start"
              />
            </g>
          );
        })}
      </g>
    </g>
  );
}
