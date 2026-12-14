import React from "react";
import {
  Connector,
  StableIcon,
  LINE_WIDTHS,
  Marker,
  Pill,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  evenCeil,
  markerExtent,
  measurePill,
  mixHex,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Optical ring and biconvex lens proportions along the horizontal axis.
const OPTICS = Object.freeze({
  outerRadius: 72,
  midRadius: 82,
  lensHalfW: 21,
  labelGap: 8,
  outerLensHalfH: 60,
  midLensHalfH: 68,
  rimExtend: 10,
  ringStroke: 3,
  lensIconSize: 22,
  gateWidth: 136,
  gatePadX: 18,
  padY: 16,
});

// Aligned stage detail cards below each open ring.
const CARD = Object.freeze({
  width: 244,
  padX: 14,
  padY: 12,
  pillGap: 8,
  titleGap: 6,
  radius: 10,
  stemGapTop: 10,
  stemLength: 24,
  padXOuter: 8,
});

function polar(cx, cy, r, deg) {
  const rad = (deg * Math.PI) / 180;
  return [
    roundCoordinate(cx + r * Math.sin(rad)),
    roundCoordinate(cy - r * Math.cos(rad)),
  ];
}

function buildOpenArc(cx, cy, r, startDeg, endDeg, largeArc) {
  const [x1, y1] = polar(cx, cy, r, startDeg);
  const [x2, y2] = polar(cx, cy, r, endDeg);
  return `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc ? 1 : 0} 1 ${x2} ${y2}`;
}

// Exact biconvex lens formed by two opposing circular arcs through (lx, cy - h) and (lx, cy + h).
function buildLensGeometry(lx, cy, w, h, innerSide) {
  const rArc = roundCoordinate((w * w + h * h) / (2 * w));
  const topY = roundCoordinate(cy - h);
  const botY = roundCoordinate(cy + h);
  const x = roundCoordinate(lx);

  const lensD = `M ${x} ${topY} A ${rArc} ${rArc} 0 0 0 ${x} ${botY} A ${rArc} ${rArc} 0 0 0 ${x} ${topY} Z`;

  // Tapered structural rim arc hugging the inner face of the lens and extending slightly past its tips.
  const extH = h + OPTICS.rimExtend;
  const rRim = roundCoordinate(rArc + 1.5);
  const rimCenterDx = Math.sqrt(Math.max(1, rRim * rRim - h * h));
  const rimCx = innerSide === "left" ? lx + rimCenterDx : lx - rimCenterDx;
  const rimHalfAngle = Math.asin(Math.min(0.96, extH / rRim));
  const rimBaseAngle = innerSide === "left" ? Math.PI : 0;
  const xStart = roundCoordinate(rimCx + rRim * Math.cos(rimBaseAngle - rimHalfAngle));
  const yStart = roundCoordinate(cy + rRim * Math.sin(rimBaseAngle - rimHalfAngle));
  const xEnd = roundCoordinate(rimCx + rRim * Math.cos(rimBaseAngle + rimHalfAngle));
  const yEnd = roundCoordinate(cy + rRim * Math.sin(rimBaseAngle + rimHalfAngle));
  const rimD = `M ${xStart} ${yStart} A ${rRim} ${rRim} 0 0 1 ${xEnd} ${yEnd}`;

  // Specular highlight curve slightly inside the left sunlit edge of the lens.
  const hiH = roundCoordinate(h * 0.72);
  const hiR = roundCoordinate(rArc - 4);
  const hiX = roundCoordinate(lx - w * 0.28);
  const highlightD = `M ${hiX} ${roundCoordinate(cy - hiH)} A ${hiR} ${hiR} 0 0 0 ${hiX} ${roundCoordinate(cy + hiH)}`;

  return { lensD, rimD, highlightD, rArc };
}

export function layoutConvergingLensRings(parameters, measureText, options = {}) {
  const { stages, gates } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const ringLabelStyle = { ...TYPE_SCALE.title, size: 15, lineSpacing: 20 };
  const cardTitleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14.5, typography.title.size),
    lineSpacing: Math.min(19, typography.title.lineSpacing),
  };
  const gateTitleStyle = { ...TYPE_SCALE.smallStrong, size: 12.5, lineSpacing: 16 };
  const descStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  // 1. Measure stage rings, gate notes, and bottom cards.
  const pills = stages.map((_, index) => measurePill(String(index + 1).padStart(2, "0"), { measureText, size: "sm" }));
  const maxPillW = Math.max(...pills.map((p) => p.width));
  const cardWidth = evenCeil(Math.max(CARD.width, ...stages.map(stage => CARD.padX * 2 + Math.max(
    wordFitWidth(stage.title, cardTitleStyle, { maxWidth: 0, wordCap: Infinity, measureText }) + maxPillW + CARD.pillGap,
    wordFitWidth(stage.description, descStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
  ))));
  const cardTitleMaxW = cardWidth - CARD.padX * 2 - maxPillW - CARD.pillGap;
  const cardDescMaxW = cardWidth - CARD.padX * 2;

  const measuredStages = stages.map((stage, index) => {
    const minRadius = index === 1 ? OPTICS.midRadius : OPTICS.outerRadius;
    const pill = pills[index];
    const ringLabel = wrapLines(stage.label, {
      style: ringLabelStyle,
      maxWidth: minRadius * 1.48,
      wordCap: Infinity,
      measureText,
    });
    const radius = Math.ceil(Math.max(
      minRadius,
      Math.hypot(ringLabel.width, ringLabel.height) / 2 + 10,
      ringLabel.width / 2 + OPTICS.lensHalfW + OPTICS.labelGap + 4,
    ));
    const titleBlock = wrapLines(stage.title, { style: cardTitleStyle, maxWidth: cardTitleMaxW, measureText });
    const descBlock = wrapLines(stage.description, { style: descStyle, maxWidth: cardDescMaxW, measureText });
    const headerH = Math.max(pill.height, titleBlock.height);
    const cardHeight = evenCeil(CARD.padY * 2 + headerH + CARD.titleGap + descBlock.height);
    return { index, radius, pill, ringLabel, titleBlock, descBlock, headerH, cardHeight };
  });

  const uniformCardH = Math.max(...measuredStages.map((s) => s.cardHeight));

  const gateWidth = evenCeil(Math.max(OPTICS.gateWidth, ...gates.map(gate => Math.max(
    wordFitWidth(gate.label, gateTitleStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
    wordFitWidth(gate.description, descStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
  ))));
  const measuredGates = gates.map((gate, index) => {
    const labelBlock = wrapLines(gate.label, { style: gateTitleStyle, maxWidth: gateWidth, measureText });
    const descBlock = wrapLines(gate.description, { style: descStyle, maxWidth: gateWidth, measureText });
    const blockHeight = evenCeil(labelBlock.height + 4 + descBlock.height);
    return { index, gate, labelBlock, descBlock, blockHeight };
  });
  const maxGateH = Math.max(...measuredGates.map((g) => g.blockHeight));

  // 2. Horizontal optical-axis layout.
  const gatePadX = OPTICS.gatePadX + geom.spacing * 2;
  const w = OPTICS.lensHalfW;
  const rOut = Math.max(measuredStages[0].radius, measuredStages[2].radius);
  const rMid = measuredStages[1].radius;
  const outerLensHalfH = Math.round(rOut * OPTICS.outerLensHalfH / OPTICS.outerRadius);
  const midLensHalfH = Math.round(rMid * OPTICS.midLensHalfH / OPTICS.midRadius);

  const leftEdge = CARD.padXOuter;
  const cx0 = evenCeil(leftEdge + Math.max(cardWidth / 2, rOut + 4));
  const lx0 = roundCoordinate(cx0 + rOut - 2);
  const gx0 = roundCoordinate(lx0 + w + gatePadX + gateWidth / 2);
  const lx1 = roundCoordinate(gx0 + gateWidth / 2 + gatePadX + w);
  const cx1 = evenCeil(lx1 + rMid - 2);
  const lx2 = roundCoordinate(cx1 + rMid - 2);
  const gx1 = roundCoordinate(lx2 + w + gatePadX + gateWidth / 2);
  const lx3 = roundCoordinate(gx1 + gateWidth / 2 + gatePadX + w);
  const cx2 = evenCeil(lx3 + rOut - 2);
  const width = evenCeil(cx2 + Math.max(cardWidth / 2, rOut + 4) + CARD.padXOuter);

  // 3. Vertical layout.
  const topReach = Math.max(rOut + 6, rMid + 6, outerLensHalfH + OPTICS.rimExtend + 4, midLensHalfH + OPTICS.rimExtend + 4, maxGateH / 2 + 8);
  const cy = evenCeil(OPTICS.padY + topReach);
  const opticsBottom = evenCeil(cy + topReach);
  const cardY = evenCeil(opticsBottom + CARD.stemLength);
  const height = evenCeil(cardY + uniformCardH + OPTICS.padY);

  const stageCenters = [cx0, cx1, cx2];

  // 4. Open ring arcs and aligned bottom cards.
  const stageItems = measuredStages.map((item, index) => {
    const cx = stageCenters[index];
    const radius = index === 1 ? rMid : rOut;
    const arcs =
      index === 0
        ? [buildOpenArc(cx, cy, radius, 134, 46, true)]
        : index === 1
          ? [buildOpenArc(cx, cy, radius, -44, 44, false), buildOpenArc(cx, cy, radius, 136, 224, false)]
          : [buildOpenArc(cx, cy, radius, -46, -134, true)];

    const cardX = roundCoordinate(cx - cardWidth / 2);
    const stemY1 = roundCoordinate(cy + radius + CARD.stemGapTop);
    const stemY2 = roundCoordinate(cardY - 2);
    const markerY = roundCoordinate(stemY1);

    return {
      ...item,
      cx,
      radius,
      arcs,
      cardX,
      cardY,
      cardHeight: uniformCardH,
      stemY1: roundCoordinate(markerY + markerR),
      stemY2,
      markerY,
    };
  });

  // 5. Four biconvex lenses (0: stage 0 right, 1: stage 1 left, 2: stage 1 right, 3: stage 2 left).
  const lensSpecs = [
    { lx: lx0, h: outerLensHalfH, innerSide: "left", stageIndex: 0, icon: gates[0].left.icon },
    { lx: lx1, h: midLensHalfH, innerSide: "right", stageIndex: 1, icon: gates[0].right.icon },
    { lx: lx2, h: midLensHalfH, innerSide: "left", stageIndex: 1, icon: gates[1].left.icon },
    { lx: lx3, h: outerLensHalfH, innerSide: "right", stageIndex: 2, icon: gates[1].right.icon },
  ];
  const lenses = lensSpecs.map((spec, index) => {
    const geomLens = buildLensGeometry(spec.lx, cy, w, spec.h, spec.innerSide);
    return {
      index,
      ...spec,
      ...geomLens,
      iconX: roundCoordinate(spec.lx - OPTICS.lensIconSize / 2),
      iconY: roundCoordinate(cy - OPTICS.lensIconSize / 2),
    };
  });

  const gateCenters = [gx0, gx1];
  const gateItems = measuredGates.map((item, index) => {
    const gx = gateCenters[index];
    const topY = roundCoordinate(cy - item.blockHeight / 2);
    return {
      ...item,
      gx,
      topY,
      descY: roundCoordinate(topY + item.labelBlock.height + 4),
    };
  });

  return {
    width,
    height,
    cy,
    cardWidth,
    stageItems,
    lenses,
    gateItems,
  };
}

export function ConvergingLensRingsBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const stageColors = seriesColors(layout.stageItems.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const structuralStroke = isDark ? colors.line : colors.strong;
  const { cy } = layout;

  return (
    <g className="process-converging-lens-rings">
      <defs>
        {layout.lenses.map((lens) => {
          const color = stageColors[lens.stageIndex];
          const lit = mixHex(color, "#ffffff", isDark ? 0.08 : 0.18);
          const deep = mixHex(color, colors.strong, isDark ? 0.24 : 0.16);
          const gradId = scopedId("lens-grad", [lens.index, color, lens.lx, isDark ? 1 : 0]);
          const x1 = lens.innerSide === "left" ? lens.lx + OPTICS.lensHalfW : lens.lx - OPTICS.lensHalfW;
          const x2 = lens.innerSide === "left" ? lens.lx - OPTICS.lensHalfW : lens.lx + OPTICS.lensHalfW;
          return (
            <linearGradient
              key={`lens-grad-${lens.index}`}
              id={gradId}
              x1={roundCoordinate(x1)}
              y1="0"
              x2={roundCoordinate(x2)}
              y2="0"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={lit} />
              <stop offset="55%" stopColor={color} />
              <stop offset="100%" stopColor={deep} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Layer 1: Quiet horizontal optical axis guide across the gate zones */}
      {layout.gateItems.map((gate, index) => {
        const leftLens = layout.lenses[index * 2];
        const rightLens = layout.lenses[index * 2 + 1];
        const xLeft = roundCoordinate(leftLens.lx + OPTICS.lensHalfW + 4);
        const xRight = roundCoordinate(rightLens.lx - OPTICS.lensHalfW - 4);
        const rayTop = roundCoordinate(gate.topY - 12);
        const rayBot = roundCoordinate(gate.topY + gate.blockHeight + 12);
        return (
          <g key={`gate-frame-${gate.index}`} className="lens-gate-frame">
            <Connector x1={xLeft} y1={rayTop} x2={xRight} y2={rayTop} color={colors.edge} lineWidth={LINE_WIDTHS.hairline} dash="dotted" />
            <Connector x1={xLeft} y1={rayBot} x2={xRight} y2={rayBot} color={colors.edge} lineWidth={LINE_WIDTHS.hairline} dash="dotted" />
          </g>
        );
      })}

      {/* Layer 2: Open-arc circular stage rings with subtle optical inner reference circle and centered label */}
      {layout.stageItems.map((item, index) => {
        const color = stageColors[index];
        return (
          <g key={`stage-ring-${item.index}`} className="lens-stage-ring">
            {!isDark ? (
              <ellipse
                cx={item.cx}
                cy={roundCoordinate(cy + item.radius + 10)}
                rx={roundCoordinate(item.radius * 0.62)}
                ry={4.5}
                fill={colors.strong}
                fillOpacity={0.07}
              />
            ) : null}
            <circle cx={item.cx} cy={cy} r={item.radius - 1} fill={colors.surface} />
            <circle
              cx={item.cx}
              cy={cy}
              r={item.radius - 9}
              fill="none"
              stroke={colors.edge}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeDasharray="3 4"
            />
            {item.arcs.map((arcD, arcIdx) => (
              <path
                key={`arc-${arcIdx}`}
                d={arcD}
                fill="none"
                stroke={structuralStroke}
                strokeWidth={OPTICS.ringStroke}
                strokeLinecap="round"
              />
            ))}
            <TextLines
              textLines={item.ringLabel}
              x={item.cx}
              y={roundCoordinate(cy - item.ringLabel.height / 2)}
              anchor="middle"
              textColor={accentShade(color, theme)}
            />
          </g>
        );
      })}

      {/* Layer 3: Four exact biconvex optical lenses with tapered crescent rims, highlights, and icons */}
      {layout.lenses.map((lens) => {
        const color = stageColors[lens.stageIndex];
        const gradId = scopedId("lens-grad", [lens.index, color, lens.lx, isDark ? 1 : 0]);
        const iconInk = textOn(color);
        const hiStroke = mixHex(color, "#ffffff", 0.55);

        return (
          <g key={`lens-${lens.index}`} className="optical-lens">
            <path d={lens.lensD} fill={`url(#${gradId})`} />
            {!isDark ? (
              <path
                d={lens.highlightD}
                fill="none"
                stroke={hiStroke}
                strokeWidth={LINE_WIDTHS.hairline}
                strokeLinecap="round"
                strokeOpacity={0.45}
              />
            ) : null}
            <path
              d={lens.rimD}
              fill="none"
              stroke={structuralStroke}
              strokeWidth={LINE_WIDTHS.regular}
              strokeLinecap="round"
            />
            <StableIcon icon={lens.icon} x={lens.iconX} y={lens.iconY} size={OPTICS.lensIconSize} color={iconInk} />
          </g>
        );
      })}

      {/* Layer 4: Transition / convergence gate captions between opposing lens pairs */}
      {layout.gateItems.map((gate) => (
        <g key={`gate-${gate.index}`} className="lens-gate-caption">
          <TextLines
            textLines={gate.labelBlock}
            x={gate.gx}
            y={gate.topY}
            anchor="middle"
            textColor={colors.strong}
          />
          <TextLines
            textLines={gate.descBlock}
            x={gate.gx}
            y={gate.descY}
            anchor="middle"
            textColor={colors.body}
          />
        </g>
      ))}

      {/* Layer 5: Aligned bottom Surface detail cards with stems and ring markers */}
      {layout.stageItems.map((item, index) => {
        const color = stageColors[index];
        const titleInk = accentShade(color, theme);
        const pillX = roundCoordinate(item.cardX + CARD.padX);
        const pillY = roundCoordinate(item.cardY + CARD.padY + (item.headerH - item.pill.height) / 2);
        const titleX = roundCoordinate(pillX + item.pill.width + CARD.pillGap);
        const titleY = roundCoordinate(item.cardY + CARD.padY + (item.headerH - item.titleBlock.height) / 2);
        const descX = pillX;
        const descY = roundCoordinate(item.cardY + CARD.padY + item.headerH + CARD.titleGap);

        return (
          <g key={`card-${item.index}`} className="lens-stage-card">
            <Connector
              x1={item.cx}
              y1={item.stemY1}
              x2={item.cx}
              y2={item.stemY2}
              color={mixHex(color, colors.line, 0.5)}
              lineWidth={LINE_WIDTHS.hairline}
              dash="dotted"
            />
            <Marker
              x={item.cx}
              y={item.markerY}
              size="sm"
              kind="ring"
              color={color}
              backdrop={colors.surface}
            />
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
            <Pill pill={item.pill} x={pillX} y={pillY} color={color} variant="tint" />
            <TextLines textLines={item.titleBlock} x={titleX} y={titleY} textColor={titleInk} />
            <TextLines textLines={item.descBlock} x={descX} y={descY} textColor={colors.body} />
          </g>
        );
      })}
    </g>
  );
}
