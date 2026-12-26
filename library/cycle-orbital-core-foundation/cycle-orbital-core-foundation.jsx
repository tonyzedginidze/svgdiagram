import React from "react";
import {
  englishLabels,
  Connector,
  FONT_WEIGHTS,
  Icon,
  LINE_WIDTHS,
  Pill,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  accentTint,
  arcPath,
  centeredBaseline,
  evenCeil,
  measureLines,
  measurePill,
  mixHex,
  pointOnCircle,
  roundCoordinate,
  scopedId,
  styleGeometry,
  styleText,
  textOn,
  uppercaseText,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// Core medallion, orbital track, and stage node medallion geometry.
const ORBIT = Object.freeze({
  minCoreRadius: 82,
  coreHaloWidth: 10,
  coreIconSize: 34,
  coreIconGap: 8,
  coreTitleGap: 5,
  corePillGap: 10,
  minOrbitRadius: 150,
  trackBandWidth: 10,
  nodeRadius: 26,
  nodeIconSize: 22,
  nodeArcClearance: 7,
  arrowTip: 6.5,
  arrowBack: 5,
  arrowHalfWidth: 5,
  spokeOuterGap: 8,
});

// Mirrored left and right stage callout cards and horizontal leader connectors.
const CALLOUT = Object.freeze({
  minWidth: 214,
  maxWidth: 256,
  padX: 14,
  padY: 10,
  numberGap: 7,
  titleGap: 3,
  accentBarWidth: 3,
  minVerticalGap: 14,
  leaderGap: 24,
  nodeLeaderGap: 4,
  dotRadius: 3,
});

// Bottom foundation bar anchored beneath the orbital cycle.
const FOUNDATION = Object.freeze({
  gapFromOrbit: 28,
  height: 52,
  padX: 16,
  labelGap: 12,
  sectionGap: 24,
  componentIconSize: 18,
  componentIconGap: 7,
  componentGap: 18,
  dividerHeight: 20,
  radius: 12,
});

function formatStageNumber(index) {
  return String(index + 1).padStart(2, "0");
}

// Tangent-aligned clockwise triangular arrowhead centered at angle (degrees clockwise from 12 o'clock).
function orbitArrowPath({ cx, cy, radius, angle }) {
  const [mx, my] = pointOnCircle({ cx, cy, radius, angle });
  const rad = (angle * Math.PI) / 180;
  const tx = Math.cos(rad);
  const ty = Math.sin(rad);
  const nx = -ty;
  const ny = tx;
  const tipX = mx + tx * ORBIT.arrowTip;
  const tipY = my + ty * ORBIT.arrowTip;
  const leftX = mx - tx * ORBIT.arrowBack + nx * ORBIT.arrowHalfWidth;
  const leftY = my - ty * ORBIT.arrowBack + ny * ORBIT.arrowHalfWidth;
  const rightX = mx - tx * ORBIT.arrowBack - nx * ORBIT.arrowHalfWidth;
  const rightY = my - ty * ORBIT.arrowBack - ny * ORBIT.arrowHalfWidth;
  return `M${roundCoordinate(tipX)} ${roundCoordinate(tipY)}L${roundCoordinate(leftX)} ${roundCoordinate(leftY)}L${roundCoordinate(rightX)} ${roundCoordinate(rightY)}Z`;
}

export function layoutOrbitalCore(parameters, measureText, options = {}, localize = englishLabels) {
  const { hub, stages, foundation } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const stageCount = stages.length;
  const half = stageCount / 2;
  const stepAngle = 360 / stageCount;

  const titleStyle = { ...TYPE_SCALE.title, size: Math.min(14, typography.title.size), lineSpacing: Math.min(19, typography.title.lineSpacing) };
  const descStyle = TYPE_SCALE.small;
  const numStyle = { ...TYPE_SCALE.smallStrong, size: 12, lineSpacing: titleStyle.lineSpacing };

  // 1. Measure central hub medallion content and derive core radius.
  const hubTitleStyle = { ...TYPE_SCALE.title, size: 14, lineSpacing: 18 };
  const hubDescStyle = { ...TYPE_SCALE.small, size: 11, lineSpacing: 15 };
  const hubTitle = wrapLines(hub.title, { style: hubTitleStyle, maxWidth: 126, wordCap: Infinity, measureText });
  const hubDesc = wrapLines(hub.description, { style: hubDescStyle, maxWidth: 132, wordCap: Infinity, measureText });
  const cycleBadge = measurePill(localize("{0}-STAGE CYCLE", [stageCount]), { size: "sm", measureText });

  const hubStackH = ORBIT.coreIconSize + ORBIT.coreIconGap + hubTitle.height + ORBIT.coreTitleGap + hubDesc.height + ORBIT.corePillGap + cycleBadge.height;
  const hubHalfW = Math.max(hubTitle.width, hubDesc.width, cycleBadge.width) / 2;
  const coreRadius = evenCeil(Math.max(ORBIT.minCoreRadius, Math.hypot(hubHalfW + 10, hubStackH / 2 + 6)));

  // 2. Measure mirrored side callout cards.
  const numWidth = Math.ceil(measureText("08", numStyle));
  const naturalCalloutW = Math.max(
    CALLOUT.minWidth,
    ...stages.map((stage) => {
      const titleRowW = numWidth + CALLOUT.numberGap + measureText(stage.title, titleStyle);
      const descW = measureText(stage.description, descStyle);
      return Math.ceil(Math.max(titleRowW, Math.min(descW, CALLOUT.maxWidth - CALLOUT.padX * 2)) + CALLOUT.padX * 2 + CALLOUT.accentBarWidth);
    }),
  );
  const calloutWidth = evenCeil(Math.min(CALLOUT.maxWidth, naturalCalloutW));
  const calloutTextW = calloutWidth - CALLOUT.padX * 2 - CALLOUT.accentBarWidth;

  const measuredStages = stages.map((stage, index) => {
    const number = formatStageNumber(index);
    const titleBlock = wrapLines(stage.title, { style: titleStyle, maxWidth: calloutTextW - numWidth - CALLOUT.numberGap, measureText });
    const descBlock = wrapLines(stage.description, { style: descStyle, maxWidth: calloutTextW, measureText });
    const cardHeight = evenCeil(CALLOUT.padY * 2 + titleBlock.height + CALLOUT.titleGap + descBlock.height);
    const angle = stepAngle / 2 + index * stepAngle;
    const side = index < half ? "right" : "left";
    return { index, number, stage, titleBlock, descBlock, cardHeight, angle, side };
  });

  const maxCardHeight = Math.max(...measuredStages.map((item) => item.cardHeight));

  // 3. Derive orbit radius so adjacent same-side callouts never overlap and nodes clear the core bezel.
  const rightCosines = measuredStages.slice(0, half).map((item) => Math.cos((item.angle * Math.PI) / 180));
  let minDeltaCos = Infinity;
  for (let i = 0; i < rightCosines.length - 1; i += 1) {
    minDeltaCos = Math.min(minDeltaCos, Math.abs(rightCosines[i] - rightCosines[i + 1]));
  }
  const spacingExtra = geom.spacing * 6;
  const minOrbitForCards = (maxCardHeight + CALLOUT.minVerticalGap + spacingExtra * 0.5) / Math.max(0.25, minDeltaCos);
  const minOrbitForCore = coreRadius + ORBIT.coreHaloWidth + ORBIT.nodeRadius + 34;
  const orbitRadius = evenCeil(Math.max(ORBIT.minOrbitRadius, minOrbitForCards, minOrbitForCore));

  // 4. Measure foundation bar content so total diagram width accommodates both orbital assembly and foundation bar.
  const foundationPill = measurePill(uppercaseText(foundation.label, measureText.language), { size: "sm", measureText });
  const foundationTitle = measureLines([foundation.title], { style: TYPE_SCALE.bodyStrong, measureText });
  const foundationComponents = foundation.components.map((component) => {
    const labelBlock = measureLines([component.label], { style: TYPE_SCALE.smallStrong, measureText });
    return {
      ...component,
      labelBlock,
      width: Math.ceil(FOUNDATION.componentIconSize + FOUNDATION.componentIconGap + labelBlock.width),
    };
  });
  const componentsTotalW = foundationComponents.reduce((sum, item) => sum + item.width, 0)
    + Math.max(0, foundationComponents.length - 1) * FOUNDATION.componentGap;
  const foundationLeftW = foundationPill.width + FOUNDATION.labelGap + foundationTitle.width;
  const minFoundationW = evenCeil(FOUNDATION.padX * 2 + foundationLeftW + FOUNDATION.sectionGap + componentsTotalW);

  const leaderGap = CALLOUT.leaderGap + spacingExtra;
  const naturalHalfW = calloutWidth + leaderGap + ORBIT.nodeRadius + orbitRadius;
  const width = evenCeil(Math.max(naturalHalfW * 2, minFoundationW));
  const cx = roundCoordinate(width / 2);

  // 5. Vertical coordinates: orbit center, nodes, mirrored callout cards, arcs, and foundation bar.
  const topReach = Math.max(
    orbitRadius + ORBIT.nodeRadius + 4,
    orbitRadius * Math.cos((measuredStages[0].angle * Math.PI) / 180) + maxCardHeight / 2 + 2,
  );
  const cy = evenCeil(topReach + 4);
  const orbitBottom = roundCoordinate(cy + topReach);

  const leftCalloutX = 0;
  const rightCalloutX = roundCoordinate(width - calloutWidth);

  const positionedStages = measuredStages.map((item) => {
    const [nx, ny] = pointOnCircle({ cx, cy, radius: orbitRadius, angle: item.angle });
    const nodeX = roundCoordinate(nx);
    const nodeY = roundCoordinate(ny);
    const cardX = item.side === "right" ? rightCalloutX : leftCalloutX;
    const cardY = roundCoordinate(nodeY - item.cardHeight / 2);
    const leaderX1 = item.side === "right"
      ? roundCoordinate(nodeX + ORBIT.nodeRadius + CALLOUT.nodeLeaderGap)
      : roundCoordinate(nodeX - ORBIT.nodeRadius - CALLOUT.nodeLeaderGap);
    const leaderX2 = item.side === "right"
      ? roundCoordinate(cardX - CALLOUT.dotRadius)
      : roundCoordinate(cardX + calloutWidth + CALLOUT.dotRadius);
    const [spokeX1, spokeY1] = pointOnCircle({ cx, cy, radius: coreRadius + ORBIT.coreHaloWidth + 2, angle: item.angle });
    const [spokeX2, spokeY2] = pointOnCircle({ cx, cy, radius: orbitRadius - ORBIT.nodeRadius - ORBIT.spokeOuterGap, angle: item.angle });

    return {
      ...item,
      nodeX,
      nodeY,
      cardX,
      cardY,
      leaderX1,
      leaderX2,
      spokeX1: roundCoordinate(spokeX1),
      spokeY1: roundCoordinate(spokeY1),
      spokeX2: roundCoordinate(spokeX2),
      spokeY2: roundCoordinate(spokeY2),
    };
  });

  // 6. Segmented clockwise orbital arcs and midpoint directional arrowheads between consecutive nodes.
  const nodeArcDeg = ((ORBIT.nodeRadius + ORBIT.nodeArcClearance) / orbitRadius) * (180 / Math.PI);
  const arcs = positionedStages.map((item) => {
    const start = item.angle + nodeArcDeg;
    const end = item.angle + stepAngle - nodeArcDeg;
    const mid = item.angle + stepAngle / 2;
    return {
      index: item.index,
      d: arcPath({ cx, cy, radius: orbitRadius, start, end }),
      arrowD: orbitArrowPath({ cx, cy, radius: orbitRadius, angle: mid }),
    };
  });

  // 7. Foundation bar placement.
  const foundationY = evenCeil(orbitBottom + FOUNDATION.gapFromOrbit);
  const height = evenCeil(foundationY + FOUNDATION.height);

  return {
    width,
    height,
    cx,
    cy,
    coreRadius,
    orbitRadius,
    calloutWidth,
    numWidth,
    numStyle,
    hub,
    hubTitle,
    hubDesc,
    hubStackH,
    cycleBadge,
    stages: positionedStages,
    arcs,
    foundationY,
    foundationPill,
    foundationTitle,
    foundationComponents,
  };
}

export function OrbitalCoreBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const accent = options.accent ?? colors.accent;
  const accentDark = accentShade(accent, theme);
  const coreFill = isDark ? mixHex(accent, colors.surface, 0.72) : mixHex(accent, colors.strong, 0.86);
  const coreHighlight = mixHex(accent, "#ffffff", 0.3);
  const coreInk = textOn(coreFill);
  const coreMuted = mixHex(coreInk, coreFill, 0.28);
  const coreIconColor = mixHex(accent, "#ffffff", 0.48);
  const haloFill = accentTint(accent, theme);
  const coreGradId = scopedId("orbital-core-grad", [coreFill, layout.cx, layout.cy, layout.coreRadius]);

  const hubTop = roundCoordinate(layout.cy - layout.hubStackH / 2);
  const hubIconY = hubTop;
  const hubTitleY = roundCoordinate(hubIconY + ORBIT.coreIconSize + ORBIT.coreIconGap);
  const hubDescY = roundCoordinate(hubTitleY + layout.hubTitle.height + ORBIT.coreTitleGap);
  const hubPillY = roundCoordinate(hubDescY + layout.hubDesc.height + ORBIT.corePillGap);

  // Pack foundation components from right edge of the foundation bar.
  let compCursor = layout.width - FOUNDATION.padX;
  const placedComponents = [...layout.foundationComponents].reverse().map((component) => {
    const x = roundCoordinate(compCursor - component.width);
    compCursor = x - FOUNDATION.componentGap;
    return { ...component, x };
  }).reverse();

  return (
    <g className="cycle-orbital-core-foundation">
      <defs>
        <radialGradient id={coreGradId} cx="38%" cy="32%" r="72%">
          <stop offset="0%" stopColor={mixHex(coreFill, coreHighlight, 0.22)} />
          <stop offset="100%" stopColor={coreFill} />
        </radialGradient>
      </defs>

      {/* Subtle architectural support ticks linking orbit base to foundation bar */}
      {[-40, 40].map((dx) => (
        <line
          key={dx}
          x1={roundCoordinate(layout.cx + dx)}
          y1={roundCoordinate(layout.cy + layout.orbitRadius + 10)}
          x2={roundCoordinate(layout.cx + dx)}
          y2={layout.foundationY}
          stroke={colors.edge}
          strokeWidth={LINE_WIDTHS.hairline}
          strokeDasharray="3 3"
        />
      ))}

      {/* Quiet radial spokes tethering stage nodes to the core bezel */}
      {layout.stages.map((item) => (
        <line
          key={`spoke-${item.index}`}
          x1={item.spokeX1}
          y1={item.spokeY1}
          x2={item.spokeX2}
          y2={item.spokeY2}
          stroke={accent}
          strokeWidth={LINE_WIDTHS.hairline}
          strokeOpacity={0.18}
          strokeDasharray="2 3"
        />
      ))}

      {/* Translucent orbital track band + segmented clockwise dashed arcs + tangent arrowheads */}
      <circle
        cx={layout.cx}
        cy={layout.cy}
        r={layout.orbitRadius}
        fill="none"
        stroke={accent}
        strokeWidth={ORBIT.trackBandWidth}
        strokeOpacity={isDark ? 0.12 : 0.07}
      />
      {layout.arcs.map((arc) => (
        <g key={`arc-${arc.index}`}>
          <path
            d={arc.d}
            fill="none"
            stroke={accent}
            strokeWidth={LINE_WIDTHS.light}
            strokeDasharray="4 4"
            strokeOpacity={0.55}
            strokeLinecap="round"
          />
          <path d={arc.arrowD} fill={accent} />
        </g>
      ))}

      {/* Central dark core medallion */}
      <g className="orbital-core-medallion">
        <circle cx={layout.cx} cy={layout.cy} r={layout.coreRadius + ORBIT.coreHaloWidth} fill={haloFill} stroke={mixHex(accent, colors.edge, 0.55)} strokeWidth={LINE_WIDTHS.hairline} />
        {!isDark ? (
          <circle cx={layout.cx} cy={layout.cy + 3} r={layout.coreRadius} fill={colors.strong} fillOpacity={0.14} />
        ) : null}
        <circle cx={layout.cx} cy={layout.cy} r={layout.coreRadius} fill={`url(#${coreGradId})`} />
        <circle cx={layout.cx} cy={layout.cy} r={layout.coreRadius - 3} fill="none" stroke={coreHighlight} strokeWidth={LINE_WIDTHS.hairline} strokeOpacity={0.28} />
        <Icon
          icon={layout.hub.icon}
          x={roundCoordinate(layout.cx - ORBIT.coreIconSize / 2)}
          y={hubIconY}
          size={ORBIT.coreIconSize}
          color={coreIconColor}
        />
        <TextLines textLines={layout.hubTitle} x={layout.cx} y={hubTitleY} anchor="middle" textColor={coreInk} />
        <TextLines textLines={layout.hubDesc} x={layout.cx} y={hubDescY} anchor="middle" textColor={coreMuted} />
        <Pill
          pill={layout.cycleBadge}
          x={roundCoordinate(layout.cx - layout.cycleBadge.width / 2)}
          y={hubPillY}
          color={accent}
          variant="solid"
          backdrop={coreFill}
        />
      </g>

      {/* Orbiting stage node medallions, horizontal leaders, and mirrored callout cards */}
      {layout.stages.map((item) => {
        const isRight = item.side === "right";
        const barX = isRight ? item.cardX : roundCoordinate(item.cardX + layout.calloutWidth - CALLOUT.accentBarWidth);
        const contentX = isRight
          ? roundCoordinate(item.cardX + CALLOUT.accentBarWidth + CALLOUT.padX)
          : roundCoordinate(item.cardX + layout.calloutWidth - CALLOUT.accentBarWidth - CALLOUT.padX);
        const titleY = roundCoordinate(item.cardY + CALLOUT.padY);
        const descY = roundCoordinate(titleY + item.titleBlock.height + CALLOUT.titleGap);
        const numBaseline = centeredBaseline(titleY, layout.numStyle);
        const titleAnchor = isRight ? "start" : "end";
        const titleX = isRight ? contentX + layout.numWidth + CALLOUT.numberGap : contentX;
        const numX = isRight
          ? contentX
          : roundCoordinate(contentX - item.titleBlock.width - CALLOUT.numberGap);

        return (
          <g key={`stage-${item.index}`} className="orbital-stage">
            {/* Horizontal leader connector + anchor dot */}
            <Connector
              x1={item.leaderX1}
              y1={item.nodeY}
              x2={item.leaderX2}
              y2={item.nodeY}
              color={mixHex(accent, colors.line, 0.55)}
              lineWidth={LINE_WIDTHS.hairline}
            />
            <circle cx={item.leaderX2} cy={item.nodeY} r={CALLOUT.dotRadius} fill={accent} />

            {/* Mirrored callout card */}
            <Surface
              x={item.cardX}
              y={item.cardY}
              width={layout.calloutWidth}
              height={item.cardHeight}
              fill={colors.surface}
              border={colors.edge}
              borderWidth={LINE_WIDTHS.hairline}
              radius={10}
              lift={false}
              finish="flat"
            />
            <rect
              x={barX}
              y={item.cardY + 8}
              width={CALLOUT.accentBarWidth}
              height={item.cardHeight - 16}
              rx={CALLOUT.accentBarWidth / 2}
              fill={accent}
            />
            <text
              x={numX}
              y={numBaseline}
              textAnchor={isRight ? "start" : "end"}
              fontSize={layout.numStyle.size}
              fontWeight={FONT_WEIGHTS.bold}
              fill={accentDark}
            >
              {item.number}
            </text>
            <TextLines textLines={item.titleBlock} x={titleX} y={titleY} anchor={titleAnchor} textColor={colors.strong} />
            <TextLines textLines={item.descBlock} x={contentX} y={descY} anchor={titleAnchor} textColor={colors.muted} />

            {/* Sculpted circular stage node medallion */}
            {!isDark ? (
              <circle cx={item.nodeX} cy={item.nodeY + 2} r={ORBIT.nodeRadius} fill={colors.strong} fillOpacity={0.1} />
            ) : null}
            <circle cx={item.nodeX} cy={item.nodeY} r={ORBIT.nodeRadius} fill={colors.surface} stroke={accent} strokeWidth={LINE_WIDTHS.regular} />
            <circle cx={item.nodeX} cy={item.nodeY} r={ORBIT.nodeRadius - 4} fill={haloFill} />
            <Icon
              icon={item.stage.icon}
              x={roundCoordinate(item.nodeX - ORBIT.nodeIconSize / 2)}
              y={roundCoordinate(item.nodeY - ORBIT.nodeIconSize / 2)}
              size={ORBIT.nodeIconSize}
              color={accentDark}
            />
          </g>
        );
      })}

      {/* Full-width foundation bar */}
      <g className="orbital-foundation">
        <Surface
          x={0}
          y={layout.foundationY}
          width={layout.width}
          height={FOUNDATION.height}
          fill={colors.soft}
          border={colors.edge}
          borderWidth={LINE_WIDTHS.hairline}
          radius={FOUNDATION.radius}
          lift={false}
          finish="flat"
        />
        <Pill
          pill={layout.foundationPill}
          x={FOUNDATION.padX}
          y={roundCoordinate(layout.foundationY + (FOUNDATION.height - layout.foundationPill.height) / 2)}
          color={coreFill}
          variant="solid"
          backdrop={colors.soft}
        />
        <TextLines
          textLines={layout.foundationTitle}
          x={roundCoordinate(FOUNDATION.padX + layout.foundationPill.width + FOUNDATION.labelGap)}
          y={roundCoordinate(layout.foundationY + (FOUNDATION.height - layout.foundationTitle.height) / 2)}
          textColor={colors.strong}
        />
        {placedComponents.map((component, idx) => {
          const iconY = roundCoordinate(layout.foundationY + (FOUNDATION.height - FOUNDATION.componentIconSize) / 2);
          const labelY = roundCoordinate(layout.foundationY + (FOUNDATION.height - component.labelBlock.height) / 2);
          return (
            <g key={component.label}>
              {idx > 0 ? (
                <line
                  x1={roundCoordinate(component.x - FOUNDATION.componentGap / 2)}
                  y1={roundCoordinate(layout.foundationY + (FOUNDATION.height - FOUNDATION.dividerHeight) / 2)}
                  x2={roundCoordinate(component.x - FOUNDATION.componentGap / 2)}
                  y2={roundCoordinate(layout.foundationY + (FOUNDATION.height + FOUNDATION.dividerHeight) / 2)}
                  stroke={colors.edge}
                  strokeWidth={LINE_WIDTHS.hairline}
                />
              ) : null}
              <Icon icon={component.icon} x={component.x} y={iconY} size={FOUNDATION.componentIconSize} color={accentDark} />
              <TextLines
                textLines={component.labelBlock}
                x={roundCoordinate(component.x + FOUNDATION.componentIconSize + FOUNDATION.componentIconGap)}
                y={labelY}
                textColor={colors.body}
              />
            </g>
          );
        })}
      </g>
    </g>
  );
}
