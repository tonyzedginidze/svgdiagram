import React from "react";
import {
  Connector,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Marker,
  Pill,
  StableIcon,
  TYPE_SCALE,
  TextLines,
  accentPaint,
  evenCeil,
  measurePill,
  mixHex,
  roundCoordinate,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// Pull-tab funnel tier geometry: uniform taper slope, C1 tab-to-body fillets, and eyelet rings.
const FUNNEL = Object.freeze({
  minTierHeight: 74,
  tierGap: 10,
  slope: 0.48,
  tabHeight: 22,
  tabRadius: 11,
  eyeletRadius: 5.5,
  eyeletInset: 12,
  filletRadius: 14,
  cornerRadius: 10,
  apexRadius: 14,
  minTabReach: 132,
  iconSize: 28,
  apexIconSize: 24,
});

// Flanking titles under pull-tabs, opposed descriptions with leaders, and schematic note.
const SIDE = Object.freeze({
  titlePadUnderTab: 10,
  titleWallGap: 16,
  titleMaxWidth: 184,
  descBaseWidth: 214,
  leaderLength: 26,
  leaderGap: 8,
  pillGap: 6,
  padX: 18,
  padY: 14,
  noteGap: 14,
});

const SCHEMATIC_NOTE = "Schematic shape";

// Compute a C1-tangent quadratic corner between pPrev -> pCorner -> pNext with arm length r.
function qCorner(pPrev, pCorner, pNext, r) {
  const d1x = pPrev[0] - pCorner[0];
  const d1y = pPrev[1] - pCorner[1];
  const l1 = Math.hypot(d1x, d1y);
  const d2x = pNext[0] - pCorner[0];
  const d2y = pNext[1] - pCorner[1];
  const l2 = Math.hypot(d2x, d2y);
  const k1 = Math.min(r, l1 * 0.42) / l1;
  const k2 = Math.min(r, l2 * 0.42) / l2;
  return {
    inPt: [roundCoordinate(pCorner[0] + d1x * k1), roundCoordinate(pCorner[1] + d1y * k1)],
    ctrl: [roundCoordinate(pCorner[0]), roundCoordinate(pCorner[1])],
    outPt: [roundCoordinate(pCorner[0] + d2x * k2), roundCoordinate(pCorner[1] + d2y * k2)],
  };
}

// Build one monolithic pull-tab + trapezoid (or rounded apex triangle for the bottom tier) path.
function buildPullTabTier({ cx, yTop, yBot, halfTop, halfBot, tabSide, tabEndX, isApex }) {
  const tabYBot = yTop + FUNNEL.tabHeight;
  const tabR = FUNNEL.tabRadius;
  const dir = tabSide === "left" ? -1 : 1;

  // Slope width at y = tabYBot (interpolated linearly along the trapezoid wall).
  const fracTab = FUNNEL.tabHeight / (yBot - yTop);
  const halfAtTabBot = halfTop + (halfBot - halfTop) * fracTab;

  const tabInnerX = cx + dir * halfAtTabBot;
  const tabStraightEndX = tabEndX - dir * tabR;

  const oppTopX = cx - dir * halfTop;
  const oppBotX = cx - dir * halfBot;
  const tabBotX = cx + dir * halfBot;

  // Key vertices along the non-tab side and bottom.
  const pOppTop = [oppTopX, yTop];
  const pOppBot = [oppBotX, yBot];
  const pTabBot = [tabBotX, yBot];
  const pFillet = [tabInnerX, tabYBot];
  const pTabUnderEnd = [tabStraightEndX, tabYBot];
  const pTabOverEnd = [tabStraightEndX, yTop];

  const cFillet = qCorner(pTabUnderEnd, pFillet, isApex ? [cx, yBot] : pTabBot, FUNNEL.filletRadius);
  const cOppTop = qCorner(pTabOverEnd, pOppTop, isApex ? [cx, yBot] : pOppBot, FUNNEL.cornerRadius);

  const sweepTab = tabSide === "left" ? 1 : 0;

  let d;
  if (isApex) {
    const pApex = [cx, yBot];
    const cApex = qCorner(pOppTop, pApex, pFillet, FUNNEL.apexRadius);
    if (tabSide === "left") {
      d = [
        `M ${roundCoordinate(pTabOverEnd[0])} ${roundCoordinate(pTabOverEnd[1])}`,
        `L ${cOppTop.inPt[0]} ${cOppTop.inPt[1]}`,
        `Q ${cOppTop.ctrl[0]} ${cOppTop.ctrl[1]} ${cOppTop.outPt[0]} ${cOppTop.outPt[1]}`,
        `L ${cApex.inPt[0]} ${cApex.inPt[1]}`,
        `Q ${cApex.ctrl[0]} ${cApex.ctrl[1]} ${cApex.outPt[0]} ${cApex.outPt[1]}`,
        `L ${cFillet.outPt[0]} ${cFillet.outPt[1]}`,
        `Q ${cFillet.ctrl[0]} ${cFillet.ctrl[1]} ${cFillet.inPt[0]} ${cFillet.inPt[1]}`,
        `L ${roundCoordinate(pTabUnderEnd[0])} ${roundCoordinate(pTabUnderEnd[1])}`,
        `A ${tabR} ${tabR} 0 0 ${sweepTab} ${roundCoordinate(pTabOverEnd[0])} ${roundCoordinate(pTabOverEnd[1])}`,
        "Z",
      ].join(" ");
    } else {
      d = [
        `M ${roundCoordinate(pTabOverEnd[0])} ${roundCoordinate(pTabOverEnd[1])}`,
        `A ${tabR} ${tabR} 0 0 1 ${roundCoordinate(pTabUnderEnd[0])} ${roundCoordinate(pTabUnderEnd[1])}`,
        `L ${cFillet.inPt[0]} ${cFillet.inPt[1]}`,
        `Q ${cFillet.ctrl[0]} ${cFillet.ctrl[1]} ${cFillet.outPt[0]} ${cFillet.outPt[1]}`,
        `L ${cApex.outPt[0]} ${cApex.outPt[1]}`,
        `Q ${cApex.ctrl[0]} ${cApex.ctrl[1]} ${cApex.inPt[0]} ${cApex.inPt[1]}`,
        `L ${cOppTop.outPt[0]} ${cOppTop.outPt[1]}`,
        `Q ${cOppTop.ctrl[0]} ${cOppTop.ctrl[1]} ${cOppTop.inPt[0]} ${cOppTop.inPt[1]}`,
        "Z",
      ].join(" ");
    }
  } else {
    const cOppBot = qCorner(pOppTop, pOppBot, pTabBot, FUNNEL.cornerRadius);
    const cTabBot = qCorner(pOppBot, pTabBot, pFillet, FUNNEL.cornerRadius);
    if (tabSide === "left") {
      d = [
        `M ${roundCoordinate(pTabOverEnd[0])} ${roundCoordinate(pTabOverEnd[1])}`,
        `L ${cOppTop.inPt[0]} ${cOppTop.inPt[1]}`,
        `Q ${cOppTop.ctrl[0]} ${cOppTop.ctrl[1]} ${cOppTop.outPt[0]} ${cOppTop.outPt[1]}`,
        `L ${cOppBot.inPt[0]} ${cOppBot.inPt[1]}`,
        `Q ${cOppBot.ctrl[0]} ${cOppBot.ctrl[1]} ${cOppBot.outPt[0]} ${cOppBot.outPt[1]}`,
        `L ${cTabBot.inPt[0]} ${cTabBot.inPt[1]}`,
        `Q ${cTabBot.ctrl[0]} ${cTabBot.ctrl[1]} ${cTabBot.outPt[0]} ${cTabBot.outPt[1]}`,
        `L ${cFillet.outPt[0]} ${cFillet.outPt[1]}`,
        `Q ${cFillet.ctrl[0]} ${cFillet.ctrl[1]} ${cFillet.inPt[0]} ${cFillet.inPt[1]}`,
        `L ${roundCoordinate(pTabUnderEnd[0])} ${roundCoordinate(pTabUnderEnd[1])}`,
        `A ${tabR} ${tabR} 0 0 1 ${roundCoordinate(pTabOverEnd[0])} ${roundCoordinate(pTabOverEnd[1])}`,
        "Z",
      ].join(" ");
    } else {
      d = [
        `M ${roundCoordinate(pTabOverEnd[0])} ${roundCoordinate(pTabOverEnd[1])}`,
        `A ${tabR} ${tabR} 0 0 1 ${roundCoordinate(pTabUnderEnd[0])} ${roundCoordinate(pTabUnderEnd[1])}`,
        `L ${cFillet.inPt[0]} ${cFillet.inPt[1]}`,
        `Q ${cFillet.ctrl[0]} ${cFillet.ctrl[1]} ${cFillet.outPt[0]} ${cFillet.outPt[1]}`,
        `L ${cTabBot.outPt[0]} ${cTabBot.outPt[1]}`,
        `Q ${cTabBot.ctrl[0]} ${cTabBot.ctrl[1]} ${cTabBot.inPt[0]} ${cTabBot.inPt[1]}`,
        `L ${cOppBot.outPt[0]} ${cOppBot.outPt[1]}`,
        `Q ${cOppBot.ctrl[0]} ${cOppBot.ctrl[1]} ${cOppBot.inPt[0]} ${cOppBot.inPt[1]}`,
        `L ${cOppTop.outPt[0]} ${cOppTop.outPt[1]}`,
        `Q ${cOppTop.ctrl[0]} ${cOppTop.ctrl[1]} ${cOppTop.inPt[0]} ${cOppTop.inPt[1]}`,
        "Z",
      ].join(" ");
    }
  }

  // Subtle top bevel specular rim path along the flat top edge.
  const rimX1 = roundCoordinate(Math.min(pTabOverEnd[0], cOppTop.inPt[0]) + 4);
  const rimX2 = roundCoordinate(Math.max(pTabOverEnd[0], cOppTop.inPt[0]) - 4);
  const rimD = `M ${rimX1} ${roundCoordinate(yTop + 1.5)} L ${rimX2} ${roundCoordinate(yTop + 1.5)}`;

  const eyeletCx = roundCoordinate(tabEndX - dir * FUNNEL.eyeletInset);
  const eyeletCy = roundCoordinate(yTop + FUNNEL.tabHeight / 2);

  return { d, rimD, eyeletCx, eyeletCy, tabInnerX: roundCoordinate(tabInnerX) };
}

export function layoutPullTabFunnel(parameters, measureText, options = {}, label) {
  const { stages } = parameters;
  const count = stages.length;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(15, typography.title.size),
    lineSpacing: Math.min(20, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const noteStyle = TYPE_SCALE.small;

  // 1. Measure uniform title and description widths across all stages.
  let titleWidth = SIDE.titleMaxWidth;
  let descWidth = SIDE.descBaseWidth;
  for (const stage of stages) {
    titleWidth = Math.max(
      titleWidth,
      wordFitWidth(stage.label, titleStyle, { maxWidth: SIDE.titleMaxWidth, wordCap: Infinity, measureText }),
    );
    descWidth = Math.max(
      descWidth,
      wordFitWidth(stage.description, descStyle, { maxWidth: SIDE.descBaseWidth, wordCap: Infinity, measureText }),
    );
  }
  titleWidth = evenCeil(titleWidth);
  descWidth = evenCeil(descWidth);

  // 2. Measure every stage's title block, optional metric pill, and description block.
  const measured = stages.map((stage, index) => {
    const tabSide = index % 2 === 0 ? "left" : "right";
    const descSide = tabSide === "left" ? "right" : "left";
    const numberText = String(index + 1).padStart(2, "0");
    const titleBlock = wrapLines(stage.label, { style: titleStyle, maxWidth: titleWidth, wordCap: titleWidth, measureText });
    const descBlock = wrapLines(stage.description, { style: descStyle, maxWidth: descWidth, wordCap: descWidth, measureText });
    const valuePill = stage.value !== undefined ? measurePill(stage.value, { size: "sm", measureText }) : null;
    const titleAreaH = evenCeil(titleBlock.height + (valuePill ? SIDE.pillGap + valuePill.height : 0));
    return { index, stage, tabSide, descSide, numberText, titleBlock, descBlock, valuePill, titleAreaH };
  });

  // 3. Size uniform tier height so both under-tab title area and opposed description clear cleanly.
  const maxDescH = Math.max(...measured.map((m) => m.descBlock.height));
  const maxTitleBlockH = Math.max(...measured.map((m) => m.titleAreaH));
  const tierGap = evenCeil(FUNNEL.tierGap + geom.spacing);
  const tierHeight = evenCeil(
    Math.max(
      FUNNEL.minTierHeight,
      maxDescH + 12,
      FUNNEL.tabHeight + SIDE.titlePadUnderTab + maxTitleBlockH + 4,
    ),
  );

  const totalFunnelH = count * tierHeight + (count - 1) * tierGap;
  const yStart = SIDE.padY;
  const yApex = yStart + totalFunnelH;

  const noteBlock = wrapLines(label(SCHEMATIC_NOTE), { style: noteStyle, maxWidth: 200, wordCap: 200, measureText });
  const noteY = evenCeil(yApex + SIDE.noteGap);
  const height = evenCeil(noteY + noteBlock.height + SIDE.padY);

  // 4. Compute half-widths and horizontal reach on left and right sides to center the funnel cleanly.
  const halfAt = (y) => (yApex - y) * FUNNEL.slope;

  let maxLeftExtent = 0;
  let maxRightExtent = 0;

  const tierSpecs = measured.map((item, index) => {
    const yTop = roundCoordinate(yStart + index * (tierHeight + tierGap));
    const yBot = roundCoordinate(yTop + tierHeight);
    const isApex = index === count - 1;
    const halfTop = halfAt(yTop);
    const halfBot = isApex ? 0 : halfAt(yBot);

    const midY = roundCoordinate((yTop + yBot) / 2);
    const halfMid = halfAt(midY);

    // Pull-tab extends far enough past the sloped wall at tabYBot to frame the title cleanly.
    const halfAtTabBot = halfAt(yTop + FUNNEL.tabHeight);
    const contentW = Math.max(item.titleBlock.width, item.valuePill ? item.valuePill.width : 0);
    const tabReachFromWall = evenCeil(
      Math.max(FUNNEL.minTabReach, contentW + SIDE.titleWallGap + FUNNEL.eyeletInset + 8),
    );
    const tabExtentFromCx = halfAtTabBot + tabReachFromWall;

    // Opposed description starts outside the tier's sloped wall at midY plus leader length.
    const descExtentFromCx = halfMid + SIDE.leaderLength + SIDE.leaderGap + descWidth;

    if (item.tabSide === "left") {
      maxLeftExtent = Math.max(maxLeftExtent, tabExtentFromCx);
      maxRightExtent = Math.max(maxRightExtent, descExtentFromCx);
    } else {
      maxRightExtent = Math.max(maxRightExtent, tabExtentFromCx);
      maxLeftExtent = Math.max(maxLeftExtent, descExtentFromCx);
    }

    return {
      ...item,
      yTop,
      yBot,
      midY,
      isApex,
      halfTop,
      halfBot,
      halfMid,
      halfAtTabBot,
      tabExtentFromCx,
    };
  });

  const cx = evenCeil(SIDE.padX + maxLeftExtent);
  const width = evenCeil(cx + maxRightExtent + SIDE.padX);

  // 5. Finalize exact coordinates, paths, icon positions, and flanking text anchors.
  const tiers = tierSpecs.map((spec) => {
    const dir = spec.tabSide === "left" ? -1 : 1;
    const tabEndX = roundCoordinate(cx + dir * spec.tabExtentFromCx);
    const shape = buildPullTabTier({
      cx,
      yTop: spec.yTop,
      yBot: spec.yBot,
      halfTop: spec.halfTop,
      halfBot: spec.halfBot,
      tabSide: spec.tabSide,
      tabEndX,
      isApex: spec.isApex,
    });

    const iconSize = spec.isApex ? FUNNEL.apexIconSize : FUNNEL.iconSize;
    const iconCy = spec.isApex
      ? roundCoordinate(spec.yTop + tierHeight * 0.42)
      : roundCoordinate((spec.yTop + spec.yBot) / 2);

    // Title block sits cleanly beneath the pull-tab arm, aligned toward the funnel wall for tight correspondence.
    const titleAnchor = spec.tabSide === "left" ? "end" : "start";
    const titleX = spec.tabSide === "left"
      ? roundCoordinate(shape.tabInnerX - SIDE.titleWallGap)
      : roundCoordinate(shape.tabInnerX + SIDE.titleWallGap);
    const titleY = roundCoordinate(spec.yTop + FUNNEL.tabHeight + SIDE.titlePadUnderTab);
    const pillY = spec.valuePill ? roundCoordinate(titleY + spec.titleBlock.height + SIDE.pillGap) : null;
    const pillX = spec.valuePill
      ? spec.tabSide === "left"
        ? roundCoordinate(titleX - spec.valuePill.width)
        : titleX
      : null;

    // Opposed description sits vertically centered on the opposite side with a dotted leader to the sloped wall.
    const descDir = spec.descSide === "left" ? -1 : 1;
    const wallAttachX = roundCoordinate(cx + descDir * (spec.halfMid + 5));
    const leaderEndX = roundCoordinate(cx + descDir * (spec.halfMid + SIDE.leaderLength));
    const descX = roundCoordinate(cx + descDir * (spec.halfMid + SIDE.leaderLength + SIDE.leaderGap));
    const descAnchor = spec.descSide === "left" ? "end" : "start";
    const descY = roundCoordinate(spec.midY - spec.descBlock.height / 2);

    // Subtle step shadow polygon tucked in the gap below non-apex tiers.
    const shadowHalfTop = roundCoordinate(spec.halfBot - 6);
    const shadowY = roundCoordinate(spec.yBot + 2);

    return {
      ...spec,
      shape,
      iconSize,
      iconX: roundCoordinate(cx - iconSize / 2),
      iconY: roundCoordinate(iconCy - iconSize / 2),
      titleAnchor,
      titleX,
      titleY,
      pillX,
      pillY,
      wallAttachX,
      leaderEndX,
      descX,
      descY,
      descAnchor,
      shadowHalfTop,
      shadowY,
    };
  });

  return {
    width,
    height,
    cx,
    yApex,
    tierGap,
    noteBlock,
    noteY,
    tiers,
  };
}

export function PullTabFunnelBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const tierColors = seriesColors(layout.tiers.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  return (
    <g className="funnel-pull-tab-tiers">
      <defs>
        {layout.tiers.map((tier, index) => {
          const color = tierColors[index];
          const lit = mixHex(color, "#ffffff", isDark ? 0.08 : 0.18);
          const deep = mixHex(color, colors.strong, isDark ? 0.34 : 0.22);
          const gradId = scopedId("pulltab-grad", [index, color, tier.yTop, isDark ? 1 : 0]);

          return (
            <linearGradient
              key={`grad-${tier.index}`}
              id={gradId}
              x1="0"
              y1={tier.yTop}
              x2="0"
              y2={tier.yBot}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={lit} />
              <stop offset="48%" stopColor={color} />
              <stop offset="100%" stopColor={deep} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Layer 1: Quiet cast shadows in the horizontal gaps beneath stacked tiers */}
      {!isDark ? (
        <g className="funnel-tier-shadows">
          {layout.tiers.map((tier) =>
            !tier.isApex ? (
              <ellipse
                key={`shadow-${tier.index}`}
                cx={layout.cx}
                cy={roundCoordinate(tier.yBot + 4)}
                rx={Math.max(16, tier.shadowHalfTop)}
                ry={3.5}
                fill={colors.strong}
                fillOpacity={0.08}
              />
            ) : (
              <ellipse
                key={`shadow-apex-${tier.index}`}
                cx={layout.cx}
                cy={roundCoordinate(tier.yBot + 5)}
                rx={18}
                ry={3}
                fill={colors.strong}
                fillOpacity={0.07}
              />
            ),
          )}
        </g>
      ) : null}

      {/* Layer 2: Monolithic pull-tab funnel tiers, eyelets, rim bevels, and icons */}
      <g className="funnel-tiers">
        {layout.tiers.map((tier, index) => {
          const color = tierColors[index];
          const gradId = scopedId("pulltab-grad", [index, color, tier.yTop, isDark ? 1 : 0]);
          const iconInk = textOn(color);
          const eyeletRimColor = mixHex(color, colors.strong, isDark ? 0.45 : 0.32);

          return (
            <g key={`tier-${tier.index}`} className="funnel-tier">
              <path d={tier.shape.d} fill={`url(#${gradId})`} />
              {!isDark ? (
                <path
                  d={tier.shape.rimD}
                  fill="none"
                  stroke="#ffffff"
                  strokeOpacity={0.34}
                  strokeWidth={1.3}
                  strokeLinecap="round"
                />
              ) : null}
              {/* Die-cut circular eyelet hole with subtle recessed bezel */}
              <circle
                cx={tier.shape.eyeletCx}
                cy={tier.shape.eyeletCy}
                r={FUNNEL.eyeletRadius}
                fill={colors.surface}
                stroke={eyeletRimColor}
                strokeOpacity={0.45}
                strokeWidth={LINE_WIDTHS.hairline}
              />
              <StableIcon
                icon={tier.stage.icon}
                x={tier.iconX}
                y={tier.iconY}
                size={tier.iconSize}
                color={iconInk}
              />
            </g>
          );
        })}
      </g>

      {/* Layer 3: Under-tab stage titles + optional metric pills, and opposed dotted-leader descriptions */}
      <g className="funnel-callouts">
        {layout.tiers.map((tier, index) => {
          const color = tierColors[index];
          const titleInk = accentPaint(color, "outline", theme).text;

          return (
            <g key={`callout-${tier.index}`} className="funnel-tier-callout">
              <TextLines
                textLines={tier.titleBlock}
                x={tier.titleX}
                y={tier.titleY}
                anchor={tier.titleAnchor}
                textColor={titleInk}
              />
              {tier.valuePill ? (
                <Pill
                  pill={tier.valuePill}
                  x={tier.pillX}
                  y={tier.pillY}
                  color={color}
                  variant="tint"
                />
              ) : null}
              <Connector
                x1={tier.wallAttachX}
                y1={tier.midY}
                x2={tier.leaderEndX}
                y2={tier.midY}
                color={mixHex(color, colors.line, 0.45)}
                lineWidth={LINE_WIDTHS.hairline}
                dash="dotted"
              />
              <Marker
                x={tier.wallAttachX}
                y={tier.midY}
                size="sm"
                kind="ring"
                color={color}
                backdrop={colors.surface}
              />
              <TextLines
                textLines={tier.descBlock}
                x={tier.descX}
                y={tier.descY}
                anchor={tier.descAnchor}
                textColor={colors.body}
              />
            </g>
          );
        })}
      </g>

      {/* Layer 4: Truthful schematic taper note */}
      <TextLines
        textLines={layout.noteBlock}
        x={layout.cx}
        y={layout.noteY}
        anchor="middle"
        textColor={colors.muted}
      />
    </g>
  );
}
