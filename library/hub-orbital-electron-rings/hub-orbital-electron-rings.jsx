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

// Four-axis orbital rings, central nucleus medallion, and dimensional satellite spheres.
const ORBIT = Object.freeze({
  rx: 142,
  ry: 56,
  angles: Object.freeze([0, 45, 90, 135]),
  strokeWidth: 4.5,
  haloWidth: 10,
  hubOuterR: 48,
  hubInnerR: 41,
  hubIconSize: 22,
  hubLabelGap: 4,
  nodeRadius: 21,
  nodeHalo: 5,
  nodeIconSize: 19,
  topPad: 12,
  bottomPad: 12,
});

// Balanced left and right detail cards with orthogonal elbow leaders.
const CARD = Object.freeze({
  minWidth: 230,
  maxWidth: 260,
  padX: 14,
  padY: 11,
  titleGap: 4,
  radius: 10,
  rowGap: 18,
  sideGap: 42,
  markerGap: 6,
});

function ellipsePoint(cx, cy, rx, ry, angleDeg, tDeg) {
  const th = (angleDeg * Math.PI) / 180;
  const t = (tDeg * Math.PI) / 180;
  const lx = rx * Math.cos(t);
  const ly = ry * Math.sin(t);
  return [
    roundCoordinate(cx + lx * Math.cos(th) - ly * Math.sin(th)),
    roundCoordinate(cy + lx * Math.sin(th) + ly * Math.cos(th)),
  ];
}

// Smooth elliptical arc path between two parametric angles (in degrees) on a tilted ellipse.
function ellipseArcPath(cx, cy, rx, ry, angleDeg, tStartDeg, tEndDeg, steps = 28) {
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = tStartDeg + ((tEndDeg - tStartDeg) * i) / steps;
    pts.push(ellipsePoint(cx, cy, rx, ry, angleDeg, t));
  }
  return `M${pts.map(([x, y]) => `${x} ${y}`).join("L")}`;
}

// Deterministic satellite slot assignments on the 4 orbits, strictly sorted top-to-bottom per side.
function satelliteSlots(count) {
  const leftSlots = count >= 5
    ? [
        { side: "left", orbit: 45, t: 186 },
        { side: "left", orbit: 0, t: 176 },
        { side: "left", orbit: 135, t: 354 },
      ]
    : [
        { side: "left", orbit: 45, t: 186 },
        { side: "left", orbit: 135, t: 354 },
      ];

  const rightSlots = count === 6
    ? [
        { side: "right", orbit: 135, t: 186 },
        { side: "right", orbit: 0, t: 4 },
        { side: "right", orbit: 45, t: 354 },
      ]
    : [
        { side: "right", orbit: 135, t: 186 },
        { side: "right", orbit: 45, t: 354 },
      ];

  return [...leftSlots, ...rightSlots];
}

export function layoutOrbitalElectronRings(parameters, measureText, options = {}) {
  const { hub, satellites } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const count = satellites.length;

  const hubLabelStyle = { ...TYPE_SCALE.smallStrong, size: 11.5, lineSpacing: 14 };
  const cardTitleStyle = { ...TYPE_SCALE.title, size: Math.min(14, typography.title.size), lineSpacing: Math.min(19, typography.title.lineSpacing) };
  const cardDescStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  const hubLabel = wrapLines(hub.label, { style: hubLabelStyle, maxWidth: ORBIT.hubInnerR * 1.72, wordCap: Infinity, measureText });
  const hubContentHeight = ORBIT.hubIconSize + ORBIT.hubLabelGap + hubLabel.height;
  const hubInnerRadius = Math.max(ORBIT.hubInnerR, Math.ceil(Math.hypot(
    Math.max(ORBIT.hubIconSize, hubLabel.width) / 2,
    hubContentHeight / 2,
  )) + 5);
  const hubOuterRadius = hubInnerRadius + ORBIT.hubOuterR - ORBIT.hubInnerR;


  // 1. Measure side detail cards at a shared uniform width and height.
  const naturalCardW = Math.max(
    CARD.minWidth,
    ...satellites.map((sat) => {
      const titleW = measureText(sat.title, cardTitleStyle);
      const descW = measureText(sat.description, cardDescStyle);
      return Math.ceil(CARD.padX * 2 + Math.max(titleW, Math.min(descW, CARD.maxWidth - CARD.padX * 2)));
    }),
  );
  const cardWidth = evenCeil(Math.min(CARD.maxWidth, naturalCardW));
  const cardTextW = cardWidth - CARD.padX * 2;

  const slots = satelliteSlots(count);
  const measuredSats = satellites.map((sat, index) => {
    const titleBlock = wrapLines(sat.title, { style: cardTitleStyle, maxWidth: cardTextW, measureText });
    const descBlock = wrapLines(sat.description, { style: cardDescStyle, maxWidth: cardTextW, measureText });
    const cardHeight = evenCeil(CARD.padY * 2 + titleBlock.height + CARD.titleGap + descBlock.height);
    return { index, sat, slot: slots[index], titleBlock, descBlock, cardHeight };
  });

  const uniformCardH = Math.max(...measuredSats.map((m) => m.cardHeight));
  const leftItems = measuredSats.filter((m) => m.slot.side === "left");
  const rightItems = measuredSats.filter((m) => m.slot.side === "right");
  const maxRows = Math.max(leftItems.length, rightItems.length);
  const rowGap = CARD.rowGap + geom.spacing * 2;
  const cardsStackH = maxRows * uniformCardH + (maxRows - 1) * rowGap;

  // 2. Center orbital system between balanced left and right card columns.
  const orbitReach = ORBIT.rx + ORBIT.nodeRadius + ORBIT.nodeHalo;
  const sideGap = CARD.sideGap + geom.spacing * 6;
  const leftCardX = 2;
  const cx = evenCeil(leftCardX + cardWidth + sideGap + orbitReach);
  const rightCardX = evenCeil(cx + orbitReach + sideGap);
  const width = evenCeil(rightCardX + cardWidth + 2);

  const bodyH = Math.max(orbitReach * 2, cardsStackH);
  const cy = evenCeil(ORBIT.topPad + bodyH / 2);
  const height = evenCeil(cy + bodyH / 2 + ORBIT.bottomPad);

  // 3. Position cards symmetrically on each side and route clean non-crossing orthogonal elbow leaders.
  const placeColumn = (colItems, isLeft) => {
    const colH = colItems.length * uniformCardH + (colItems.length - 1) * rowGap;
    const startY = roundCoordinate(cy - colH / 2);
    const cardX = isLeft ? leftCardX : rightCardX;
    const elbowX = roundCoordinate(isLeft ? cx - orbitReach - 18 : cx + orbitReach + 18);

    return colItems.map((item, rowIdx) => {
      const cardY = roundCoordinate(startY + rowIdx * (uniformCardH + rowGap));
      const cardMidY = roundCoordinate(cardY + uniformCardH / 2);
      const [nodeX, nodeY] = ellipsePoint(cx, cy, ORBIT.rx, ORBIT.ry, item.slot.orbit, item.slot.t);
      const nodeOuterR = ORBIT.nodeRadius + ORBIT.nodeHalo;

      const cardEdgeX = isLeft ? roundCoordinate(cardX + cardWidth + 2) : roundCoordinate(cardX - 2);
      const markerX = isLeft ? roundCoordinate(cardEdgeX + CARD.markerGap + markerR) : roundCoordinate(cardEdgeX - CARD.markerGap - markerR);
      const leaderStartX = isLeft ? roundCoordinate(markerX + markerR) : roundCoordinate(markerX - markerR);
      const nodeAttachX = isLeft ? roundCoordinate(nodeX - nodeOuterR - 2) : roundCoordinate(nodeX + nodeOuterR + 2);

      const points = Math.abs(cardMidY - nodeY) <= 2
        ? [
            [leaderStartX, cardMidY],
            [nodeAttachX, cardMidY],
          ]
        : [
            [leaderStartX, cardMidY],
            [elbowX, cardMidY],
            [elbowX, nodeY],
            [nodeAttachX, nodeY],
          ];

      return {
        ...item,
        isLeft,
        cardX,
        cardY,
        cardMidY,
        cardHeight: uniformCardH,
        nodeX,
        nodeY,
        markerX,
        points,
      };
    });
  };

  const placedSatellites = [...placeColumn(leftItems, true), ...placeColumn(rightItems, false)].sort((a, b) => a.index - b.index);

  // 4. Build over-crossing arc patches so the 4 tilted ellipses weave cleanly over and under each other.
  // Each orbit gets two subtle over-pass segments around its front apices to establish woven 3D depth.
  const weavePatches = [
    { angle: 0, start: -42, end: 42 },
    { angle: 0, start: 138, end: 222 },
    { angle: 90, start: 48, end: 132 },
    { angle: 90, start: 228, end: 312 },
  ].map((patch, idx) => ({
    id: idx,
    d: ellipseArcPath(cx, cy, ORBIT.rx, ORBIT.ry, patch.angle, patch.start, patch.end, 20),
  }));

  // Small decorative orbital phase accents on the vertical 90° orbit's top and bottom apices.
  const phaseDots = [
    ellipsePoint(cx, cy, ORBIT.rx, ORBIT.ry, 90, 0),
    ellipsePoint(cx, cy, ORBIT.rx, ORBIT.ry, 90, 180),
  ];

  return {
    width,
    height,
    cx,
    cy,
    cardWidth,
    hub,
    hubLabel,
    hubInnerRadius,
    hubOuterRadius,
    satellites: placedSatellites,
    weavePatches,
    phaseDots,
  };
}

export function OrbitalElectronRingsBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const satColors = seriesColors(layout.satellites.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const orbitColor = isDark ? mixHex(colors.line, colors.strong, 0.25) : mixHex(colors.strong, colors.line, 0.35);
  const orbitSoft = isDark ? mixHex(colors.line, colors.surface, 0.45) : mixHex(colors.line, colors.surface, 0.2);
  const hubGradId = scopedId("oer-hub", [layout.cx, layout.cy, isDark ? 1 : 0]);
  const hubFillTop = isDark ? mixHex(colors.surface, "#ffffff", 0.08) : mixHex(colors.strong, "#ffffff", 0.14);
  const hubFillBot = isDark ? colors.soft : colors.strong;
  const hubInk = textOn(hubFillBot);

  const hubContentH = ORBIT.hubIconSize + ORBIT.hubLabelGap + layout.hubLabel.height;
  const hubIconY = roundCoordinate(layout.cy - hubContentH / 2);
  const hubLabelY = roundCoordinate(hubIconY + ORBIT.hubIconSize + ORBIT.hubLabelGap);

  return (
    <g className="hub-orbital-electron-rings">
      <defs>
        <linearGradient
          id={hubGradId}
          x1="0"
          y1={roundCoordinate(layout.cy - layout.hubInnerRadius)}
          x2="0"
          y2={roundCoordinate(layout.cy + layout.hubInnerRadius)}
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={hubFillTop} />
          <stop offset="100%" stopColor={hubFillBot} />
        </linearGradient>

        {layout.satellites.map((sat) => {
          const color = satColors[sat.index];
          const gradId = scopedId("oer-node", [sat.index, color, sat.nodeX, sat.nodeY, isDark ? 1 : 0]);
          const hi = mixHex(color, "#ffffff", isDark ? 0.2 : 0.32);
          const lo = mixHex(color, colors.strong, isDark ? 0.3 : 0.22);
          return (
            <radialGradient
              key={`node-grad-${sat.index}`}
              id={gradId}
              cx={roundCoordinate(sat.nodeX - ORBIT.nodeRadius * 0.32)}
              cy={roundCoordinate(sat.nodeY - ORBIT.nodeRadius * 0.32)}
              r={roundCoordinate(ORBIT.nodeRadius * 1.35)}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={hi} />
              <stop offset="55%" stopColor={color} />
              <stop offset="100%" stopColor={lo} />
            </radialGradient>
          );
        })}
      </defs>

      {/* Layer 1: Orthogonal elbow leaders from side cards to each satellite */}
      {layout.satellites.map((sat) => {
        const color = satColors[sat.index];
        return (
          <g key={`leader-${sat.index}`} className="orbital-leader">
            <Connector
              points={sat.points}
              route="orthogonal"
              color={mixHex(color, colors.line, 0.45)}
              lineWidth={LINE_WIDTHS.hairline}
              dash="dotted"
            />
            <Marker x={sat.markerX} y={sat.cardMidY} size="sm" kind="ring" color={color} backdrop={colors.surface} />
          </g>
        );
      })}

      {/* Layer 2: Base 4-axis tilted elliptical orbits with surface cutout bridges for clean crossings */}
      <g className="orbital-rings-base">
        {ORBIT.angles.map((angle, idx) => (
          <g key={`orbit-${angle}`} transform={`rotate(${angle} ${layout.cx} ${layout.cy})`}>
            <ellipse
              cx={layout.cx}
              cy={layout.cy}
              rx={ORBIT.rx}
              ry={ORBIT.ry}
              fill="none"
              stroke={colors.surface}
              strokeWidth={ORBIT.haloWidth}
              strokeOpacity={idx === 0 ? 0 : 0.92}
            />
            <ellipse
              cx={layout.cx}
              cy={layout.cy}
              rx={ORBIT.rx}
              ry={ORBIT.ry}
              fill="none"
              stroke={idx % 2 === 0 ? orbitColor : orbitSoft}
              strokeWidth={ORBIT.strokeWidth}
            />
          </g>
        ))}

        {/* Over-crossing woven arc patches so 0° and 90° orbits interlock cleanly with 45° and 135° */}
        {layout.weavePatches.map((patch) => (
          <g key={`weave-${patch.id}`}>
            <path d={patch.d} fill="none" stroke={colors.surface} strokeWidth={ORBIT.haloWidth} strokeLinecap="round" />
            <path d={patch.d} fill="none" stroke={orbitColor} strokeWidth={ORBIT.strokeWidth} strokeLinecap="round" />
          </g>
        ))}

        {/* Small precision phase accents at the vertical orbit's north/south apices */}
        {layout.phaseDots.map(([dx, dy], idx) => (
          <g key={`phase-${idx}`}>
            <circle cx={dx} cy={dy} r={5.5} fill={colors.surface} />
            <circle cx={dx} cy={dy} r={3} fill={orbitColor} />
          </g>
        ))}
      </g>

      {/* Layer 3: Layered central nucleus medallion */}
      <g className="orbital-hub-medallion">
        <circle cx={layout.cx} cy={layout.cy} r={layout.hubOuterRadius + 4} fill={colors.surface} />
        <circle cx={layout.cx} cy={layout.cy} r={layout.hubOuterRadius} fill={colors.soft} stroke={colors.edge} strokeWidth={LINE_WIDTHS.hairline} />
        <circle cx={layout.cx} cy={layout.cy} r={layout.hubInnerRadius} fill={`url(#${hubGradId})`} />
        <circle
          cx={layout.cx}
          cy={layout.cy}
          r={roundCoordinate(layout.hubInnerRadius - 1)}
          fill="none"
          stroke="#ffffff"
          strokeWidth={LINE_WIDTHS.hairline}
          strokeOpacity={isDark ? 0.16 : 0.25}
        />
        <StableIcon
          icon={layout.hub.icon}
          x={roundCoordinate(layout.cx - ORBIT.hubIconSize / 2)}
          y={hubIconY}
          size={ORBIT.hubIconSize}
          color={hubInk}
        />
        <TextLines textLines={layout.hubLabel} x={layout.cx} y={hubLabelY} anchor="middle" textColor={hubInk} />
      </g>

      {/* Layer 4: Dimensional 3D orbital satellite spheres with surface cutout halos and centered icons */}
      {layout.satellites.map((sat) => {
        const color = satColors[sat.index];
        const gradId = scopedId("oer-node", [sat.index, color, sat.nodeX, sat.nodeY, isDark ? 1 : 0]);
        const iconInk = textOn(color);
        const rimHi = mixHex(color, "#ffffff", 0.45);
        return (
          <g key={`sat-${sat.index}`} className="orbital-satellite-node">
            <circle cx={sat.nodeX} cy={sat.nodeY} r={ORBIT.nodeRadius + ORBIT.nodeHalo} fill={colors.surface} />
            <circle cx={sat.nodeX} cy={sat.nodeY} r={ORBIT.nodeRadius} fill={`url(#${gradId})`} />
            <circle
              cx={sat.nodeX}
              cy={sat.nodeY}
              r={roundCoordinate(ORBIT.nodeRadius - 0.75)}
              fill="none"
              stroke={rimHi}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeOpacity={0.5}
            />
            <StableIcon
              icon={sat.sat.icon}
              x={roundCoordinate(sat.nodeX - ORBIT.nodeIconSize / 2)}
              y={roundCoordinate(sat.nodeY - ORBIT.nodeIconSize / 2)}
              size={ORBIT.nodeIconSize}
              color={iconInk}
            />
          </g>
        );
      })}

      {/* Layer 5: Balanced left and right detail cards */}
      {layout.satellites.map((sat) => {
        const color = satColors[sat.index];
        const titleInk = accentShade(color, theme);
        const textX = sat.isLeft
          ? roundCoordinate(sat.cardX + layout.cardWidth - CARD.padX)
          : roundCoordinate(sat.cardX + CARD.padX);
        const textAnchor = sat.isLeft ? "end" : "start";
        const contentH = sat.titleBlock.height + CARD.titleGap + sat.descBlock.height;
        const titleY = roundCoordinate(sat.cardY + (sat.cardHeight - contentH) / 2);
        const descY = roundCoordinate(titleY + sat.titleBlock.height + CARD.titleGap);

        return (
          <g key={`card-${sat.index}`} className="orbital-detail-card">
            <Surface
              x={sat.cardX}
              y={sat.cardY}
              width={layout.cardWidth}
              height={sat.cardHeight}
              fill={colors.surface}
              border={colors.edge}
              borderWidth={LINE_WIDTHS.hairline}
              radius={CARD.radius}
              lift={false}
              finish="flat"
            />
            <TextLines textLines={sat.titleBlock} x={textX} y={titleY} anchor={textAnchor} textColor={titleInk} />
            <TextLines textLines={sat.descBlock} x={textX} y={descY} anchor={textAnchor} textColor={colors.body} />
          </g>
        );
      })}
    </g>
  );
}
