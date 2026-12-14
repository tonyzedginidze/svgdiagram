import React from "react";
import {
  Connector, Marker, Surface, TITLE_BLOCK_STYLE, TYPE_SCALE, TextLines, TitleBlock, accentShade,
  accentTint, evenCeil, itemColors, markerExtent, measureMarkerLabel, mixHex, pointOnCircle,
  roundCoordinate, styleGeometry, useTheme, wrapEyebrow, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Ring radii, chevron notch angle, and outer callout column geometry.
const RING = Object.freeze({
  innerRadius: 112,
  outerRadius: 158,
  gapDeg: 2.2,
  chevronDeg: 5.5,
  markerSize: "lg",
  calloutWidth: 196,
  calloutGapY: 16,
  flankGapX: 48,
  padX: 28,
  padY: 26,
  hubRadius: 56,
  horizonOvershoot: 16,
});

// Builds a closed clockwise chevron-notched arc segment between inner and outer radii.
function chevronArcPath({ cx, cy, inner, outer, start, end, chevronDeg }) {
  const midR = (inner + outer) / 2;
  const [ox1, oy1] = pointOnCircle({ cx, cy, radius: outer, angle: start });
  const [ox2, oy2] = pointOnCircle({ cx, cy, radius: outer, angle: end });
  const [mx2, my2] = pointOnCircle({ cx, cy, radius: midR, angle: end + chevronDeg });
  const [ix2, iy2] = pointOnCircle({ cx, cy, radius: inner, angle: end });
  const [ix1, iy1] = pointOnCircle({ cx, cy, radius: inner, angle: start });
  const [mx1, my1] = pointOnCircle({ cx, cy, radius: midR, angle: start + chevronDeg });
  const large = end - start > 180 ? 1 : 0;
  return [
    `M${ox1} ${oy1}`,
    `A${outer} ${outer} 0 ${large} 1 ${ox2} ${oy2}`,
    `L${mx2} ${my2}`,
    `L${ix2} ${iy2}`,
    `A${inner} ${inner} 0 ${large} 0 ${ix1} ${iy1}`,
    `L${mx1} ${my1}`,
    "Z",
  ].join("");
}

function halfCirclePath(cx, cy, r, upper) {
  const [lx, ly] = [roundCoordinate(cx - r), roundCoordinate(cy)];
  const [rx, ry] = [roundCoordinate(cx + r), roundCoordinate(cy)];
  return upper
    ? `M${lx} ${ly}A${r} ${r} 0 0 1 ${rx} ${ry}Z`
    : `M${rx} ${ry}A${r} ${r} 0 0 1 ${lx} ${ly}Z`;
}

export function layoutHeroThresholdRing(parameters, measureText, options = {}) {
  const { center, phases, stages } = parameters;
  const hubRadius = Math.max(RING.hubRadius, Math.ceil(measureText(center, TYPE_SCALE.bodyStrong) / 2) + 12);
  const ring = { ...RING, hubRadius, innerRadius: RING.innerRadius + hubRadius - RING.hubRadius, outerRadius: RING.outerRadius + hubRadius - RING.hubRadius };
  const treatment = styleGeometry(options);
  const spacingScale = treatment.spacingScale ?? 1;
  const count = stages.length;
  const stepDeg = 360 / count;
  const markerReach = markerExtent(ring.markerSize);

  const centerText = wrapLines(center, {
    maxWidth: ring.hubRadius * 1.65,
    wordCap: Infinity,
    style: TYPE_SCALE.bodyStrong,
    measureText,
  });
  const upperPhase = wrapEyebrow(phases[0].label, { maxWidth: ring.innerRadius * 1.45, measureText });
  const lowerPhase = wrapEyebrow(phases[1].label, { maxWidth: ring.innerRadius * 1.45, measureText });

  const measuredStages = stages.map((stage, index) => {
    const startDeg = index * stepDeg + ring.gapDeg / 2;
    const endDeg = (index + 1) * stepDeg - ring.gapDeg / 2;
    const midDeg = (index + 0.5) * stepDeg;
    const isRight = midDeg < 180;
    const titleBlock = wrapTitleBlock(
      { title: stage.label, description: stage.description },
      { maxWidth: ring.calloutWidth, wordCap: Infinity, measureText, style: TITLE_BLOCK_STYLE },
    );
    const markerLabel = measureMarkerLabel(String(index + 1), { size: ring.markerSize, measureText });
    return {
      index,
      startDeg,
      endDeg,
      midDeg,
      isRight,
      isLower: midDeg > 90 && midDeg < 270,
      titleBlock,
      markerLabel,
    };
  });

  const rightStages = measuredStages.filter((s) => s.isRight);
  const leftStages = measuredStages.filter((s) => !s.isRight).reverse(); // top-to-bottom on left flank

  const calloutGapY = roundCoordinate(ring.calloutGapY * spacingScale);
  const stackHeight = (list) => list.reduce((sum, s) => sum + s.titleBlock.height, 0) + Math.max(0, list.length - 1) * calloutGapY;
  const maxFlankHeight = Math.max(stackHeight(rightStages), stackHeight(leftStages));
  const ringDiameter = (ring.outerRadius + markerReach) * 2;
  const contentHeight = Math.max(ringDiameter, maxFlankHeight);

  const maxLeftWidth = Math.max(0, ...leftStages.map((s) => s.titleBlock.width));
  const maxRightWidth = Math.max(0, ...rightStages.map((s) => s.titleBlock.width));

  const cx = roundCoordinate(ring.padX + maxLeftWidth + ring.flankGapX + ring.outerRadius + markerReach);
  const cy = roundCoordinate(ring.padY + contentHeight / 2);

  const width = evenCeil(cx + ring.outerRadius + markerReach + ring.flankGapX + maxRightWidth + ring.padX);
  const height = evenCeil(contentHeight + ring.padY * 2);

  // Place callouts evenly along each flank, centered on cy.
  const placeColumn = (list, side) => {
    const totalH = stackHeight(list);
    let y = roundCoordinate(cy - totalH / 2);
    const edgeX = side === "right"
      ? roundCoordinate(cx + ring.outerRadius + markerReach + ring.flankGapX)
      : roundCoordinate(cx - ring.outerRadius - markerReach - ring.flankGapX);
    for (const stage of list) {
      stage.side = side;
      stage.calloutX = edgeX;
      stage.calloutY = y;
      stage.leaderY = roundCoordinate(y + stage.titleBlock.title.style.lineSpacing / 2);
      y = roundCoordinate(y + stage.titleBlock.height + calloutGapY);
    }
  };
  placeColumn(rightStages, "right");
  placeColumn(leftStages, "left");

  // Compute ring anchor and leader elbow for every stage.
  for (const stage of measuredStages) {
    const markerR = ring.outerRadius;
    const [mx, my] = pointOnCircle({ cx, cy, radius: markerR, angle: stage.midDeg });
    const [ox, oy] = pointOnCircle({ cx, cy, radius: markerR + markerReach + 12, angle: stage.midDeg });
    stage.markerX = mx;
    stage.markerY = my;
    stage.path = chevronArcPath({
      cx,
      cy,
      inner: ring.innerRadius,
      outer: ring.outerRadius,
      start: stage.startDeg,
      end: stage.endDeg,
      chevronDeg: ring.chevronDeg,
    });
    const textGap = 10;
    const endX = stage.side === "right" ? stage.calloutX - textGap : stage.calloutX + textGap;
    const elbowX = stage.side === "right"
      ? Math.max(ox, roundCoordinate(endX - 18))
      : Math.min(ox, roundCoordinate(endX + 18));
    const [edgeMx, edgeMy] = pointOnCircle({ cx, cy, radius: markerR + markerReach, angle: stage.midDeg });
    stage.leaderStart = [edgeMx, edgeMy];
    stage.leaderElbow = [elbowX, stage.leaderY];
    stage.leaderEnd = [endX, stage.leaderY];
  }

  return {
    width,
    height,
    cx,
    cy,
    ring,
    centerText,
    upperPhase,
    lowerPhase,
    stages: measuredStages,
    upperField: halfCirclePath(cx, cy, ring.innerRadius - 4, true),
    lowerField: halfCirclePath(cx, cy, ring.innerRadius - 4, false),
  };
}

export function HeroThresholdRingBody({ layout, options = {} }) {
  const theme = useTheme();
  const baseAccent = options.accent ?? theme.colors.accent;
  const palette = options.palette || theme.colors.palette;
  const isPalette = options.colors === "palette";
  const ringColors = isPalette
    ? itemColors(layout.stages.length, { ...options, accent: baseAccent, palette })
    : layout.stages.map((stage) => {
        // Upper world lighter; lower world deeper; 6 o'clock abyss strongest.
        const distFromAbyss = Math.abs(stage.midDeg - 180) / 180; // 0 at abyss, 1 at top
        return mixHex(baseAccent, theme.colors.surface, roundCoordinate(distFromAbyss * 0.56));
      });

  const { cx, cy } = layout;
  const horizonLeft = roundCoordinate(cx - layout.ring.outerRadius - layout.ring.horizonOvershoot);
  const horizonRight = roundCoordinate(cx + layout.ring.outerRadius + layout.ring.horizonOvershoot);
  const upperLabelY = roundCoordinate(cy - layout.ring.hubRadius - (layout.ring.innerRadius - layout.ring.hubRadius) / 2 - layout.upperPhase.height / 2);
  const lowerLabelY = roundCoordinate(cy + layout.ring.hubRadius + (layout.ring.innerRadius - layout.ring.hubRadius) / 2 - layout.lowerPhase.height / 2);

  return (
    <g className="story-arc-heros-journey-threshold-ring">
      {/* Split-horizon inner world fields */}
      <path d={layout.upperField} fill={theme.colors.soft} />
      <path d={layout.lowerField} fill={accentTint(baseAccent, theme)} />

      {/* Horizontal threshold horizon line */}
      <Connector
        x1={horizonLeft}
        y1={cy}
        x2={horizonRight}
        y2={cy}
        route="straight"
        dash="dashed"
        lineWidth={1.5}
        color={theme.colors.line}
      />

      {/* World labels inside the upper and lower hemispheres */}
      <TextLines
        textLines={layout.upperPhase}
        x={cx}
        y={upperLabelY}
        anchor="middle"
        textColor={theme.colors.muted}
      />
      <TextLines
        textLines={layout.lowerPhase}
        x={cx}
        y={lowerLabelY}
        anchor="middle"
        textColor={accentShade(baseAccent, theme)}
      />

      {/* Clockwise directional chevron ring segments */}
      {layout.stages.map((stage) => {
        const fill = ringColors[stage.index];
        return (
          <path
            key={`arc-${stage.index}`}
            d={stage.path}
            fill={fill}
            stroke={theme.colors.surface}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        );
      })}

      {/* Central hub disc */}
      <Surface
        x={roundCoordinate(cx - layout.ring.hubRadius)}
        y={roundCoordinate(cy - layout.ring.hubRadius)}
        width={layout.ring.hubRadius * 2}
        height={layout.ring.hubRadius * 2}
        radius={layout.ring.hubRadius}
        fill={theme.colors.surface}
        border={theme.colors.edge}
        borderWidth={1.5}
      />
      <TextLines
        textLines={layout.centerText}
        x={cx}
        y={roundCoordinate(cy - layout.centerText.height / 2)}
        anchor="middle"
        textColor={theme.colors.strong}
      />

      {/* Leaders, rim markers, and outer callouts */}
      {layout.stages.map((stage) => {
        const stageColor = isPalette ? ringColors[stage.index] : baseAccent;
        const isAbyss = Math.abs(stage.midDeg - 180) <= 360 / layout.stages.length;
        return (
          <g key={`stage-${stage.index}`}>
            <Connector
              x1={stage.leaderStart[0]}
              y1={stage.leaderStart[1]}
              x2={stage.leaderElbow[0]}
              y2={stage.leaderElbow[1]}
              route="straight"
              lineWidth={1.5}
            />
            <Connector
              x1={stage.leaderElbow[0]}
              y1={stage.leaderElbow[1]}
              x2={stage.leaderEnd[0]}
              y2={stage.leaderEnd[1]}
              route="straight"
              lineWidth={1.5}
            />
            <Marker
              x={stage.markerX}
              y={stage.markerY}
              size={layout.ring.markerSize}
              kind={isAbyss ? "solid" : "ring"}
              color={stageColor}
              label={stage.markerLabel}
            />
            <TitleBlock
              titleBlock={stage.titleBlock}
              x={stage.calloutX}
              y={stage.calloutY}
              anchor={stage.side === "right" ? "start" : "end"}
              textColor={theme.colors.strong}
              mutedColor={theme.colors.muted}
            />
          </g>
        );
      })}
    </g>
  );
}
