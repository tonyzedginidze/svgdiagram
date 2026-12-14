import React from "react";
import {
  Connector,
  StableIcon,
  LINE_WIDTHS,
  Marker,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  evenCeil,
  markerExtent,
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

// 3D orthographic projection of the tilted mechanical gear and its extruded tooth/bore geometry.
const GEAR = Object.freeze({
  boreRadius: 62,
  rootRadius: 112,
  tipRadius: 142,
  iconRadius: 88,
  scaleX: 0.78,
  skewX: -0.09,
  pitchY: 0.11,
  extrudeX: -34,
  extrudeY: 5,
  iconSize: 23,
  padY: 16,
});

// Split left/right aligned detail cards and color-coded leaders.
const CARD = Object.freeze({
  minWidth: 224,
  maxWidth: 262,
  padX: 14,
  padY: 11,
  titleGap: 4,
  verticalGap: 18,
  radius: 10,
  sideGap: 40,
});

function projectGearPoint(cx, cy, u, v, depth = 0) {
  return [
    cx + u * GEAR.scaleX + v * GEAR.skewX + depth * GEAR.extrudeX,
    cy + u * GEAR.pitchY + v + depth * GEAR.extrudeY,
  ];
}

function pointsToClosedPath(pts) {
  return `M${pts.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}Z`;
}

// Build a clockwise 2D gear profile in local (u, v) space with T crisp trapezoidal teeth.
function buildLocalGearProfile(teeth, startAngleDeg) {
  const step = (Math.PI * 2) / teeth;
  const startRad = (startAngleDeg * Math.PI) / 180;
  const baseHalf = step * 0.255;
  const tipHalf = step * 0.165;
  const valleySteps = 5;
  const tipSteps = 3;

  const pts = [];
  for (let i = 0; i < teeth; i++) {
    const c = startRad + i * step;
    const aBaseL = c - baseHalf;
    const aTipL = c - tipHalf;
    const aTipR = c + tipHalf;
    const aBaseR = c + baseHalf;
    const nextBaseL = startRad + (i + 1) * step - baseHalf;

    pts.push([GEAR.rootRadius * Math.cos(aBaseL), GEAR.rootRadius * Math.sin(aBaseL)]);
    for (let s = 0; s <= tipSteps; s++) {
      const a = aTipL + ((aTipR - aTipL) * s) / tipSteps;
      pts.push([GEAR.tipRadius * Math.cos(a), GEAR.tipRadius * Math.sin(a)]);
    }
    pts.push([GEAR.rootRadius * Math.cos(aBaseR), GEAR.rootRadius * Math.sin(aBaseR)]);
    for (let s = 1; s < valleySteps; s++) {
      const a = aBaseR + ((nextBaseL - aBaseR) * s) / valleySteps;
      pts.push([GEAR.rootRadius * Math.cos(a), GEAR.rootRadius * Math.sin(a)]);
    }
  }
  return pts;
}

function buildLocalCircle(radius, steps = 56, clockwise = true) {
  const pts = [];
  for (let i = 0; i < steps; i++) {
    const a = ((clockwise ? 1 : -1) * Math.PI * 2 * i) / steps;
    pts.push([radius * Math.cos(a), radius * Math.sin(a)]);
  }
  return pts;
}

function partAnglesDeg(count) {
  if (count === 4) return [-55, 55, 125, -125];
  if (count === 5) return [-60, 12, 84, 156, -132];
  return [-60, 0, 60, 120, 180, -120];
}

export function layoutProjectedGearCallouts(parameters, measureText, options = {}) {
  const { parts } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const count = parts.length;
  const teeth = count === 4 ? 6 : count;

  const cardTitleStyle = { ...TYPE_SCALE.title, size: Math.min(13.5, typography.title.size), lineSpacing: Math.min(18, typography.title.lineSpacing) };
  const cardDescStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  // 1. Measure all detail cards to share one uniform width and height.
  const naturalCardW = Math.max(
    CARD.minWidth,
    ...parts.map((part) => {
      const titleW = measureText(part.title, cardTitleStyle);
      const descW = Math.min(measureText(part.description, cardDescStyle), CARD.maxWidth - CARD.padX * 2);
      return Math.ceil(CARD.padX * 2 + Math.max(titleW, descW));
    }),
  );
  const cardWidth = evenCeil(Math.min(CARD.maxWidth, naturalCardW));
  const textMaxW = cardWidth - CARD.padX * 2;

  const angles = partAnglesDeg(count);
  const measured = parts.map((part, index) => {
    const titleBlock = wrapLines(part.title, { style: cardTitleStyle, maxWidth: textMaxW, measureText });
    const descBlock = wrapLines(part.description, { style: cardDescStyle, maxWidth: textMaxW, measureText });
    const cardHeight = evenCeil(CARD.padY * 2 + titleBlock.height + CARD.titleGap + descBlock.height);
    const angleRad = (angles[index] * Math.PI) / 180;
    const side = Math.cos(angleRad) >= 0 ? "right" : "left";
    return { index, part, titleBlock, descBlock, cardHeight, angleRad, side };
  });

  const uniformCardH = Math.max(...measured.map((m) => m.cardHeight));
  const cardGapY = CARD.verticalGap + geom.spacing * 3;
  const rightItems = measured.filter((m) => m.side === "right").sort((a, b) => Math.sin(a.angleRad) - Math.sin(b.angleRad));
  const leftItems = measured.filter((m) => m.side === "left").sort((a, b) => Math.sin(a.angleRad) - Math.sin(b.angleRad));
  const maxColCount = Math.max(rightItems.length, leftItems.length);
  const maxColH = maxColCount * uniformCardH + Math.max(0, maxColCount - 1) * cardGapY;

  // 2. Measure projected 3D gear bounds around (0, 0).
  const startToothDeg = count === 6 ? -60 : count === 5 ? -60 : -60;
  const localGear = buildLocalGearProfile(teeth, startToothDeg);
  const localBoreCW = buildLocalCircle(GEAR.boreRadius, 56, true);
  const localBoreCCW = buildLocalCircle(GEAR.boreRadius, 56, false);
  const localGroove = buildLocalCircle(GEAR.iconRadius, 64, true);

  const rawFront = localGear.map(([u, v]) => projectGearPoint(0, 0, u, v, 0));
  const rawBack = localGear.map(([u, v]) => projectGearPoint(0, 0, u, v, 1));

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of [...rawFront, ...rawBack]) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  const gearH = maxY - minY;
  const height = evenCeil(Math.max(gearH + 10, maxColH) + GEAR.padY * 2);
  const cy = roundCoordinate((height - gearH) / 2 - minY);

  const sideGap = CARD.sideGap + geom.spacing * 5;
  const cx = evenCeil(cardWidth + sideGap - minX);
  const rightCardsX = evenCeil(cx + maxX + sideGap);
  const width = evenCeil(rightCardsX + cardWidth + 2);

  // 3. Project final gear front, back, bore, and visible directional outer extrusion quads.
  const frontPts = localGear.map(([u, v]) => projectGearPoint(cx, cy, u, v, 0));
  const backPts = localGear.map(([u, v]) => projectGearPoint(cx, cy, u, v, 1));
  const frontBoreCW = localBoreCW.map(([u, v]) => projectGearPoint(cx, cy, u, v, 0));
  const frontBoreCCW = localBoreCCW.map(([u, v]) => projectGearPoint(cx, cy, u, v, 0));
  const backBoreCCW = localBoreCCW.map(([u, v]) => projectGearPoint(cx, cy, u, v, 1));
  const groovePts = localGroove.map(([u, v]) => projectGearPoint(cx, cy, u, v, 0));

  const frontFaceD = `${pointsToClosedPath(frontPts)} ${pointsToClosedPath(frontBoreCCW)}`;
  const frontOuterOutlineD = pointsToClosedPath(frontPts);
  const frontBoreOutlineD = pointsToClosedPath(frontBoreCW);
  const grooveD = pointsToClosedPath(groovePts);

  // Hollow inner bore wall path: outer bounding rect (CW) + back bore (CCW), clipped to front bore.
  const boreRect = [
    [cx - GEAR.boreRadius * 2, cy - GEAR.boreRadius * 2],
    [cx + GEAR.boreRadius * 2, cy - GEAR.boreRadius * 2],
    [cx + GEAR.boreRadius * 2, cy + GEAR.boreRadius * 2],
    [cx - GEAR.boreRadius * 2, cy + GEAR.boreRadius * 2],
  ];
  const boreWallD = `${pointsToClosedPath(boreRect)} ${pointsToClosedPath(backBoreCCW)}`;

  // Extract visible outer tooth/valley extrusion quads and compute directional light factor per face.
  const n = frontPts.length;
  const lightX = 0.48;
  const lightY = -0.88;
  const outerQuads = [];
  for (let i = 0; i < n; i++) {
    const f1 = frontPts[i];
    const f2 = frontPts[(i + 1) % n];
    const b2 = backPts[(i + 1) % n];
    const b1 = backPts[i];
    const dx = f2[0] - f1[0];
    const dy = f2[1] - f1[1];
    const len = Math.hypot(dx, dy);
    if (len < 1e-4) continue;
    // Outward normal for clockwise frontPts in screen coordinates (+x right, +y down).
    const nx = dy / len;
    const ny = -dx / len;
    // Visible from front if outward normal points generally toward the extrusion vector D.
    if (nx * GEAR.extrudeX + ny * GEAR.extrudeY <= -2) continue;

    const shadeDot = nx * lightX + ny * lightY; // +1 = lit top, -1 = dark underside
    const sortKey = (f1[0] + f2[0] + b1[0] + b2[0]) / 4;
    outerQuads.push({
      d: pointsToClosedPath([f1, f2, b2, b1]),
      shadeDot,
      sortKey,
    });
  }
  outerQuads.sort((a, b) => a.sortKey - b.sortKey);

  // Grounded floor shadow directly under the bottom of the gear.
  const shadowCx = roundCoordinate(cx + GEAR.extrudeX * 0.4);
  const shadowCy = roundCoordinate(cy + maxY + 8);
  const shadowRx = roundCoordinate((maxX - minX) * 0.44);

  // 4. Position left and right card columns with clean horizontal/elbow leaders into the gear rim.
  const placeColumn = (items, cardX) => {
    const colH = items.length * uniformCardH + Math.max(0, items.length - 1) * cardGapY;
    const startY = roundCoordinate(height / 2 - colH / 2);
    return items.map((item, row) => {
      const cardY = roundCoordinate(startY + row * (uniformCardH + cardGapY));
      const cardMidY = roundCoordinate(cardY + uniformCardH / 2);

      const [iconCx, iconCy] = projectGearPoint(cx, cy, GEAR.iconRadius * Math.cos(item.angleRad), GEAR.iconRadius * Math.sin(item.angleRad), 0);
      const anchorRadius = GEAR.rootRadius + 16;
      const [anchorX, anchorY] = projectGearPoint(cx, cy, anchorRadius * Math.cos(item.angleRad), anchorRadius * Math.sin(item.angleRad), 0);

      const sideSign = item.side === "right" ? 1 : -1;
      const cardEdgeX = item.side === "right" ? roundCoordinate(cardX - 2) : roundCoordinate(cardX + cardWidth + 2);
      const markerX = roundCoordinate(anchorX);
      const markerY = roundCoordinate(anchorY);
      const leaderStartX = roundCoordinate(markerX + sideSign * markerR);
      const elbowX = roundCoordinate(cardEdgeX - sideSign * 16);

      const routePoints = Math.abs(markerY - cardMidY) <= 2
        ? [[leaderStartX, cardMidY], [cardEdgeX, cardMidY]]
        : [
            [leaderStartX, markerY],
            [elbowX, markerY],
            [elbowX, cardMidY],
            [cardEdgeX, cardMidY],
          ];

      return {
        ...item,
        iconCx: roundCoordinate(iconCx),
        iconCy: roundCoordinate(iconCy),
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

  const items = [...placeColumn(rightItems, rightCardsX), ...placeColumn(leftItems, 1)].sort((a, b) => a.index - b.index);

  return {
    width,
    height,
    cx,
    cy,
    gearBounds: { minX: roundCoordinate(cx + minX), maxX: roundCoordinate(cx + maxX), minY: roundCoordinate(cy + minY), maxY: roundCoordinate(cy + maxY) },
    cardWidth,
    frontFaceD,
    frontOuterOutlineD,
    frontBoreOutlineD,
    grooveD,
    boreWallD,
    outerQuads,
    shadowCx,
    shadowCy,
    shadowRx,
    items,
  };
}

export function ProjectedGearCalloutsBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";

  const partColors = seriesColors(layout.items.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  // Deep machined steel-indigo gear tone derived from theme roles.
  const gearBase = mixHex(colors.accent, colors.strong, isDark ? 0.36 : 0.62);
  const gearLit = mixHex(gearBase, "#ffffff", 0.12);
  const gearDeep = mixHex(gearBase, colors.strong, 0.18);
  const gearInk = textOn(gearBase);

  const faceGradId = scopedId("gear-face", [gearBase, layout.cx, layout.cy, isDark ? 1 : 0]);
  const boreGradId = scopedId("gear-bore", [gearBase, layout.cx, layout.cy, isDark ? 1 : 0]);
  const boreClipId = scopedId("gear-bore-clip", [layout.cx, layout.cy]);

  return (
    <g className="framework-projected-3d-gear-callouts">
      <defs>
        <linearGradient
          id={faceGradId}
          x1={layout.gearBounds.maxX}
          y1={layout.gearBounds.minY}
          x2={layout.gearBounds.minX}
          y2={layout.gearBounds.maxY}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={gearLit} />
          <stop offset="55%" stopColor={gearBase} />
          <stop offset="100%" stopColor={gearDeep} />
        </linearGradient>

        <linearGradient
          id={boreGradId}
          x1={layout.cx}
          y1={roundCoordinate(layout.cy - GEAR.boreRadius)}
          x2={layout.cx}
          y2={roundCoordinate(layout.cy + GEAR.boreRadius)}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={mixHex(gearBase, colors.strong, 0.56)} />
          <stop offset="55%" stopColor={mixHex(gearBase, colors.strong, 0.42)} />
          <stop offset="100%" stopColor={mixHex(gearBase, colors.strong, 0.28)} />
        </linearGradient>

        <clipPath id={boreClipId}>
          <path d={layout.frontBoreOutlineD} />
        </clipPath>
      </defs>

      {/* Layer 1: Grounded contact shadow beneath the 3D gear (Light mode only) */}
      {!isDark ? (
        <ellipse
          cx={layout.shadowCx}
          cy={layout.shadowCy}
          rx={layout.shadowRx}
          ry={8}
          fill={colors.strong}
          fillOpacity={0.08}
        />
      ) : null}

      {/* Layer 2: Extruded 3D outer tooth flanks (sorted back-to-front with directional lighting) */}
      <g className="gear-extrusion-walls">
        {layout.outerQuads.map((quad, idx) => {
          const t = Math.max(0, Math.min(1, (1 - quad.shadeDot) / 2));
          const mixAmt = roundCoordinate(0.24 + t * 0.34);
          const wallFill = mixHex(gearBase, colors.strong, mixAmt);
          return <path key={idx} d={quad.d} fill={wallFill} stroke={wallFill} strokeWidth={0.5} />;
        })}
      </g>

      {/* Layer 3: Visible hollow inner bore wall (background-independent even-odd cutout) */}
      <g className="gear-inner-bore" clipPath={`url(#${boreClipId})`}>
        <path d={layout.boreWallD} fill={`url(#${boreGradId})`} fillRule="evenodd" />
      </g>

      {/* Layer 4: Lit front gear face, bevel rims, machined groove, and upright face icons */}
      <g className="gear-front-face">
        <path d={layout.frontFaceD} fill={isDark ? gearBase : `url(#${faceGradId})`} fillRule="evenodd" />
        <path
          d={layout.grooveD}
          fill="none"
          stroke={gearInk}
          strokeWidth={LINE_WIDTHS.hairline}
          strokeOpacity={0.14}
        />
        {!isDark ? (
          <>
            <path
              d={layout.frontOuterOutlineD}
              fill="none"
              stroke={mixHex(gearBase, "#ffffff", 0.35)}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeOpacity={0.45}
            />
            <path
              d={layout.frontBoreOutlineD}
              fill="none"
              stroke={mixHex(gearBase, "#ffffff", 0.28)}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeOpacity={0.4}
            />
          </>
        ) : null}

        {layout.items.map((item) => (
          <StableIcon
            key={`icon-${item.index}`}
            icon={item.part.icon}
            x={roundCoordinate(item.iconCx - GEAR.iconSize / 2)}
            y={roundCoordinate(item.iconCy - GEAR.iconSize / 2)}
            size={GEAR.iconSize}
            color={gearInk}
          />
        ))}
      </g>

      {/* Layer 5: Color-coded leaders, rim anchor markers, and aligned split Surface cards */}
      <g className="gear-detail-cards">
        {layout.items.map((item, index) => {
          const color = partColors[index];
          const titleInk = accentShade(color, theme);
          const textX = roundCoordinate(item.cardX + CARD.padX);
          const titleY = roundCoordinate(item.cardY + CARD.padY);
          const descY = roundCoordinate(titleY + item.titleBlock.height + CARD.titleGap);

          return (
            <g key={`card-${item.index}`} className="gear-detail-card">
              <Connector
                points={item.routePoints}
                route="orthogonal"
                color={mixHex(color, colors.line, 0.35)}
                lineWidth={LINE_WIDTHS.light}
              />
              <Marker x={item.markerX} y={item.markerY} size="sm" kind="ring" color={color} backdrop={gearBase} />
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
              <TextLines textLines={item.titleBlock} x={textX} y={titleY} textColor={titleInk} />
              <TextLines textLines={item.descBlock} x={textX} y={descY} textColor={colors.body} />
            </g>
          );
        })}
      </g>
    </g>
  );
}
