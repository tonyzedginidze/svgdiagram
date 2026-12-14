import React from "react";
import {
  Connector,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Marker,
  StableIcon,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  arcPath,
  centeredBaseline,
  evenCeil,
  markerExtent,
  mixHex,
  pointOnCircle,
  roundCoordinate,
  scopedId,
  sectorPath,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// Interlocking 2x2 clover geometry: exact tangency holds when offset = (outerR + innerR) / 2.
const CLOVER = Object.freeze({
  outerR: 92,
  innerR: 46,
  offset: 69,
  wellInset: 4,
  iconSize: 30,
  shadowReach: 16,
  topPad: 12,
  bottomPad: 16,
});

// Flanking callout cards (2 left, 2 right) aligned to the top and bottom lobe centers.
const CARD = Object.freeze({
  width: 244,
  padX: 16,
  padY: 12,
  titleGap: 5,
  radius: 10,
  rowGap: 18,
  leaderGap: 32,
  markerGap: 6,
});

// Clockwise stage order: 0=Top-Left, 1=Top-Right, 2=Bottom-Right, 3=Bottom-Left.
const LOBE_SPECS = Object.freeze([
  { dx: -1, dy: -1, startDeg: 180, badgeDeg: 315, side: "left", row: 0 },
  { dx: 1, dy: -1, startDeg: 270, badgeDeg: 45, side: "right", row: 0 },
  { dx: 1, dy: 1, startDeg: 0, badgeDeg: 135, side: "right", row: 1 },
  { dx: -1, dy: 1, startDeg: 90, badgeDeg: 225, side: "left", row: 1 },
]);

export function layoutFourLinkCloverLoop(parameters, measureText, options = {}) {
  const { stages } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(15, typography.title.size),
    lineSpacing: Math.min(20, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");
  const cardTextW = CARD.width - CARD.padX * 2;

  const measured = stages.map((stage, index) => {
    const titleBlock = wrapLines(stage.title, { style: titleStyle, maxWidth: cardTextW, measureText });
    const descBlock = wrapLines(stage.description, { style: descStyle, maxWidth: cardTextW, measureText });
    const cardHeight = evenCeil(CARD.padY * 2 + titleBlock.height + CARD.titleGap + descBlock.height);
    return {
      index,
      code: String(index + 1).padStart(2, "0"),
      stage,
      titleBlock,
      descBlock,
      cardHeight,
    };
  });

  const sharedCardH = Math.max(...measured.map((m) => m.cardHeight));
  const cloverHalf = CLOVER.offset + CLOVER.outerR;
  const cloverSpan = cloverHalf * 2;
  const leaderSpan = CARD.leaderGap + geom.spacing * 4;

  const leftCardX = 2;
  const cloverLeftX = evenCeil(leftCardX + CARD.width + leaderSpan);
  const cloverCx = roundCoordinate(cloverLeftX + cloverHalf);
  const cloverRightX = roundCoordinate(cloverCx + cloverHalf);
  const rightCardX = evenCeil(cloverRightX + leaderSpan);
  const width = evenCeil(rightCardX + CARD.width + 2);

  // Ensure vertical center accommodates both the clover and the stacked left/right card pairs.
  const minStackHalf = sharedCardH + CARD.rowGap / 2;
  const bodyHalfY = Math.max(cloverHalf, minStackHalf);
  const cloverCy = roundCoordinate(CLOVER.topPad + bodyHalfY);
  const height = evenCeil(cloverCy + bodyHalfY + CLOVER.bottomPad);

  // Top row centers near cloverCy - offset; bottom row near cloverCy + offset, never closer than rowGap.
  const idealTopY = cloverCy - CLOVER.offset - sharedCardH / 2;
  const maxTopY = cloverCy - CARD.rowGap / 2 - sharedCardH;
  const topCardY = roundCoordinate(Math.min(idealTopY, maxTopY));

  const idealBotY = cloverCy + CLOVER.offset - sharedCardH / 2;
  const minBotY = cloverCy + CARD.rowGap / 2;
  const botCardY = roundCoordinate(Math.max(idealBotY, minBotY));

  const midR = (CLOVER.outerR + CLOVER.innerR) / 2;
  const wellR = CLOVER.innerR - CLOVER.wellInset;

  const lobes = measured.map((m) => {
    const spec = LOBE_SPECS[m.index];
    const lx = roundCoordinate(cloverCx + spec.dx * CLOVER.offset);
    const ly = roundCoordinate(cloverCy + spec.dy * CLOVER.offset);
    const endDeg = spec.startDeg + 270;
    const path = sectorPath({ cx: lx, cy: ly, inner: CLOVER.innerR, outer: CLOVER.outerR, start: spec.startDeg, end: endDeg });
    const rimPath = arcPath({ cx: lx, cy: ly, radius: CLOVER.outerR - 0.75, start: spec.startDeg, end: endDeg });
    const [leadOutX, leadOutY] = pointOnCircle({ cx: lx, cy: ly, radius: CLOVER.outerR, angle: spec.startDeg });
    const [leadInX, leadInY] = pointOnCircle({ cx: lx, cy: ly, radius: CLOVER.innerR, angle: spec.startDeg });
    const [badgeX, badgeY] = pointOnCircle({ cx: lx, cy: ly, radius: midR, angle: spec.badgeDeg });

    const isLeft = spec.side === "left";
    const cardX = isLeft ? leftCardX : rightCardX;
    const cardY = spec.row === 0 ? topCardY : botCardY;
    const anchorY = roundCoordinate(Math.max(cardY + 20, Math.min(cardY + sharedCardH - 20, ly)));
    const markerX = isLeft
      ? roundCoordinate(cardX + CARD.width + 2 + CARD.markerGap + markerR)
      : roundCoordinate(cardX - 2 - CARD.markerGap - markerR);
    const lobeEdgeX = isLeft ? roundCoordinate(lx - CLOVER.outerR) : roundCoordinate(lx + CLOVER.outerR);
    const leaderX1 = isLeft ? roundCoordinate(markerX + markerR) : roundCoordinate(lobeEdgeX + 2);
    const leaderX2 = isLeft ? roundCoordinate(lobeEdgeX - 2) : roundCoordinate(markerX - markerR);

    return {
      ...m,
      spec,
      lx,
      ly,
      path,
      rimPath,
      leadEdge: {
        x1: roundCoordinate(leadInX),
        y1: roundCoordinate(leadInY),
        x2: roundCoordinate(leadOutX),
        y2: roundCoordinate(leadOutY),
      },
      badgeX: roundCoordinate(badgeX),
      badgeY: roundCoordinate(badgeY),
      wellR,
      card: {
        x: cardX,
        y: cardY,
        width: CARD.width,
        height: sharedCardH,
        isLeft,
        anchorY,
        markerX,
        leaderX1,
        leaderX2,
      },
    };
  });

  // Clip box isolating Lobe 0's leading 6-to-9 o'clock overpass over Lobe 3 for a true cyclic C4 weave.
  const lobe0 = lobes[0];
  const overpassClip = {
    x: roundCoordinate(lobe0.lx - CLOVER.outerR - 4),
    y: roundCoordinate(lobe0.ly + 2),
    width: roundCoordinate(CLOVER.outerR + 8),
    height: roundCoordinate(CLOVER.outerR + 4),
  };

  return {
    width,
    height,
    cloverCx,
    cloverCy,
    cloverSpan,
    cloverBottom: roundCoordinate(cloverCy + cloverHalf),
    lobes,
    overpassClip,
  };
}

function LobeShape({ lobe, gradId, rimColor, edgeHighlightColor }) {
  return (
    <g>
      <path d={lobe.path} fill={`url(#${gradId})`} />
      <path d={lobe.rimPath} fill="none" stroke={rimColor} strokeWidth={LINE_WIDTHS.hairline} strokeOpacity={0.42} />
      <line
        x1={lobe.leadEdge.x1}
        y1={lobe.leadEdge.y1}
        x2={lobe.leadEdge.x2}
        y2={lobe.leadEdge.y2}
        stroke={edgeHighlightColor}
        strokeWidth={LINE_WIDTHS.hairline}
        strokeOpacity={0.5}
      />
    </g>
  );
}

export function FourLinkCloverLoopBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const stageColors = seriesColors(layout.lobes.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const shadowOuterR = CLOVER.outerR + CLOVER.shadowReach;
  const stop0 = `${roundCoordinate(((CLOVER.outerR - 1) / shadowOuterR) * 100)}%`;
  const stop1 = `${roundCoordinate(((CLOVER.outerR + 4) / shadowOuterR) * 100)}%`;
  const stop2 = `${roundCoordinate(((CLOVER.outerR + 10) / shadowOuterR) * 100)}%`;

  const overpassClipId = scopedId("clv-over", [
    layout.overpassClip.x,
    layout.overpassClip.y,
    layout.overpassClip.width,
    layout.overpassClip.height,
  ]);

  const lobeMeta = layout.lobes.map((lobe) => {
    const color = stageColors[lobe.index];
    const gradId = scopedId("clv-lobe", [lobe.index, color, lobe.lx, lobe.ly, isDark ? 1 : 0]);
    const clipId = scopedId("clv-clip", [lobe.index, lobe.lx, lobe.ly]);
    const shadowGradId = scopedId("clv-shd", [lobe.index, color, lobe.lx, lobe.ly, isDark ? 1 : 0]);
    const lit = mixHex(color, "#ffffff", isDark ? 0.08 : 0.16);
    const deep = mixHex(color, colors.strong, isDark ? 0.2 : 0.12);
    const shadowColor = mixHex(color, colors.strong, isDark ? 0.8 : 0.72);
    const rimColor = mixHex(color, "#ffffff", isDark ? 0.24 : 0.52);
    const edgeHighlightColor = mixHex(color, "#ffffff", isDark ? 0.28 : 0.55);
    return {
      lobe,
      color,
      gradId,
      clipId,
      shadowGradId,
      lit,
      deep,
      shadowColor,
      rimColor,
      edgeHighlightColor,
    };
  });

  return (
    <g className="cycle-four-link-clover-loop">
      <defs>
        {lobeMeta.map((m) => {
          const { lobe } = m;
          // Directional gradient from outer corner inward toward the center cross.
          const [gx1, gy1] = pointOnCircle({ cx: lobe.lx, cy: lobe.ly, radius: CLOVER.outerR, angle: lobe.spec.badgeDeg });
          const [gx2, gy2] = pointOnCircle({ cx: lobe.lx, cy: lobe.ly, radius: CLOVER.outerR, angle: (lobe.spec.badgeDeg + 180) % 360 });
          return (
            <React.Fragment key={`defs-${lobe.index}`}>
              <linearGradient
                id={m.gradId}
                x1={roundCoordinate(gx1)}
                y1={roundCoordinate(gy1)}
                x2={roundCoordinate(gx2)}
                y2={roundCoordinate(gy2)}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={m.lit} />
                <stop offset="56%" stopColor={m.color} />
                <stop offset="100%" stopColor={m.deep} />
              </linearGradient>
              <clipPath id={m.clipId}>
                <path d={lobe.path} />
              </clipPath>
            </React.Fragment>
          );
        })}

        {/* Radial cast-shadow gradients centered at each overlapping clockwise neighbor */}
        {lobeMeta.map((m) => {
          const nextLobe = layout.lobes[(m.lobe.index + 1) % 4];
          return (
            <radialGradient
              key={`shd-${m.lobe.index}`}
              id={m.shadowGradId}
              cx={nextLobe.lx}
              cy={nextLobe.ly}
              r={shadowOuterR}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset={stop0} stopColor={m.shadowColor} stopOpacity={isDark ? 0.52 : 0.42} />
              <stop offset={stop1} stopColor={m.shadowColor} stopOpacity={isDark ? 0.28 : 0.22} />
              <stop offset={stop2} stopColor={m.shadowColor} stopOpacity={isDark ? 0.1 : 0.08} />
              <stop offset="100%" stopColor={m.shadowColor} stopOpacity={0} />
            </radialGradient>
          );
        })}

        <clipPath id={overpassClipId}>
          <rect
            x={layout.overpassClip.x}
            y={layout.overpassClip.y}
            width={layout.overpassClip.width}
            height={layout.overpassClip.height}
          />
        </clipPath>
      </defs>

      {/* Quiet floor contact shadow under the bottom clover lobes (light mode only) */}
      {!isDark ? (
        <ellipse
          cx={layout.cloverCx}
          cy={roundCoordinate(layout.cloverBottom + 7)}
          rx={roundCoordinate(layout.cloverSpan * 0.36)}
          ry={5}
          fill={colors.strong}
          fillOpacity={0.07}
        />
      ) : null}

      {/* Layer 1: Four interlocking clover lobes with cast shadows at each clockwise underlap */}
      {lobeMeta.map((m) => {
        const nextLobe = layout.lobes[(m.lobe.index + 1) % 4];
        return (
          <g key={`lobe-${m.lobe.index}`} className="clover-lobe">
            <LobeShape
              lobe={m.lobe}
              gradId={m.gradId}
              rimColor={m.rimColor}
              edgeHighlightColor={m.edgeHighlightColor}
            />
            <g clipPath={`url(#${m.clipId})`}>
              <circle cx={nextLobe.lx} cy={nextLobe.ly} r={shadowOuterR} fill={`url(#${m.shadowGradId})`} />
            </g>
          </g>
        );
      })}

      {/* Layer 2: Lobe 0 leading overpass over Lobe 3 to complete the true C4 cyclic weave */}
      <g clipPath={`url(#${overpassClipId})`} className="clover-lobe-overpass">
        <LobeShape
          lobe={lobeMeta[0].lobe}
          gradId={lobeMeta[0].gradId}
          rimColor={lobeMeta[0].rimColor}
          edgeHighlightColor={lobeMeta[0].edgeHighlightColor}
        />
      </g>

      {/* Layer 3: Recessed circular icon wells and step numerals on each lobe */}
      {lobeMeta.map((m) => {
        const { lobe, color } = m;
        const ink = textOn(color);
        const iconInk = accentShade(color, theme);
        return (
          <g key={`well-${lobe.index}`} className="clover-lobe-detail">
            <circle
              cx={lobe.lx}
              cy={lobe.ly}
              r={lobe.wellR}
              fill={colors.surface}
              stroke={colors.edge}
              strokeWidth={LINE_WIDTHS.hairline}
            />
            <StableIcon
              icon={lobe.stage.icon}
              x={roundCoordinate(lobe.lx - CLOVER.iconSize / 2)}
              y={roundCoordinate(lobe.ly - CLOVER.iconSize / 2)}
              size={CLOVER.iconSize}
              color={iconInk}
            />
            <text
              x={lobe.badgeX}
              y={centeredBaseline(lobe.badgeY - 7, { size: 12, lineSpacing: 14 })}
              textAnchor="middle"
              fontSize={12}
              fontWeight={FONT_WEIGHTS.bold}
              fill={ink}
              fillOpacity={0.9}
            >
              {lobe.code}
            </text>
          </g>
        );
      })}

      {/* Layer 4: Flanking callout cards with ring markers and dotted leaders */}
      {lobeMeta.map((m) => {
        const { lobe, color } = m;
        const { card } = lobe;
        const textX = card.isLeft ? roundCoordinate(card.x + card.width - CARD.padX) : roundCoordinate(card.x + CARD.padX);
        const anchor = card.isLeft ? "end" : "start";
        const titleY = roundCoordinate(card.y + CARD.padY);
        const descY = roundCoordinate(titleY + lobe.titleBlock.height + CARD.titleGap);
        return (
          <g key={`callout-${lobe.index}`} className="clover-callout">
            <Connector
              x1={card.leaderX1}
              y1={card.anchorY}
              x2={card.leaderX2}
              y2={card.anchorY}
              color={mixHex(color, colors.line, 0.45)}
              lineWidth={LINE_WIDTHS.hairline}
              dash="dotted"
            />
            <Marker
              x={card.markerX}
              y={card.anchorY}
              size="sm"
              kind="ring"
              color={color}
              backdrop={colors.surface}
            />
            <Surface
              x={card.x}
              y={card.y}
              width={card.width}
              height={card.height}
              fill={colors.surface}
              border={colors.edge}
              borderWidth={LINE_WIDTHS.hairline}
              radius={CARD.radius}
              lift={false}
              finish="flat"
            />
            <TextLines
              textLines={lobe.titleBlock}
              x={textX}
              y={titleY}
              anchor={anchor}
              textColor={accentShade(color, theme)}
            />
            <TextLines
              textLines={lobe.descBlock}
              x={textX}
              y={descY}
              anchor={anchor}
              textColor={colors.body}
            />
          </g>
        );
      })}
    </g>
  );
}
