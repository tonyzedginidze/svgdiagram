import React from "react";
import {
  Connector,
  LINE_WIDTHS,
  TITLE_BLOCK_STYLE,
  TYPE_SCALE,
  TextLines,
  TitleBlock,
  evenCeil,
  itemColors,
  mixHex,
  rampColors,
  readableInk,
  roundCoordinate,
  scopedId,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wordFitWidth,
  wrapLines,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Curved trumpet-wall funnel housing and nested bowl-tier proportions.
const FUNNEL = Object.freeze({
  shellTopRx: 158,
  shellBotRx: 66,
  cavityTopRx: 132,
  cavityBotRx: 50,
  tierTopRx: 110,
  tierBotRx: 42,
  curvePower: 1.5,
  mouthRy: 13,
  tierHeight: 46,
  tierGap: 10,
  sideSamples: 28,
  baseSamples: 18,
  cavityBaseDrop: 14,
  shellBaseDrop: 32,
  entryHeight: 44,
  entryTopHalfW: 22,
  entryNeckHalfW: 11,
  entryHeadHalfW: 20,
  entryHeadHeight: 16,
  entryDip: 4,
  tabNeckHalfW: 9,
  tabNeckHeight: 6,
  tabHeadHalfW: 17,
  tabHeadHeight: 15,
  exitNeckHalfW: 9,
  exitNeckHeight: 26,
  exitHeadHalfW: 19,
  exitHeadHeight: 17,
});

// Flanking odd (left) and even (right) callout columns and horizontal leader spacing.
const CALLOUT = Object.freeze({
  maxWidth: 236,
  funnelGap: 36,
  shellGap: 10,
  textGap: 12,
  dotHead: Object.freeze({ length: 5, halfWidth: 5 }),
});

// Quiet schematic scale note centered beneath the exit spout.
const NOTE = Object.freeze({ gap: 14, text: "Schematic shape" });

const MARGIN = 6;

function clampUnit(value) {
  return Math.max(0, Math.min(1, value));
}

function profileWidth(topRx, botRx, t) {
  return botRx + (topRx - botRx) * Math.pow(1 - clampUnit(t), FUNNEL.curvePower);
}

function shellHalfWidth(t) {
  return profileWidth(FUNNEL.shellTopRx, FUNNEL.shellBotRx, t);
}

function cavityHalfWidth(t) {
  return profileWidth(FUNNEL.cavityTopRx, FUNNEL.cavityBotRx, t);
}

function tierHalfWidth(t) {
  return profileWidth(FUNNEL.tierTopRx, FUNNEL.tierBotRx, t);
}

function pointsToPath(points) {
  return `M${points.map(([x, y]) => `${x} ${y}`).join("L")}Z`;
}

// Smooth closed U-cradle contour following halfWidthFn from yTop to yEnd, then rounding beneath yEnd by baseDrop.
function funnelProfilePoints(cx, yTop, yEnd, halfWidthFn, baseDrop) {
  const height = yEnd - yTop;
  const left = [];
  for (let step = 0; step <= FUNNEL.sideSamples; step += 1) {
    const t = step / FUNNEL.sideSamples;
    left.push([roundCoordinate(cx - halfWidthFn(t)), roundCoordinate(yTop + t * height)]);
  }
  const botRx = halfWidthFn(1);
  const bottom = [];
  for (let step = 1; step < FUNNEL.baseSamples; step += 1) {
    const angle = Math.PI - (Math.PI * step) / FUNNEL.baseSamples;
    bottom.push([
      roundCoordinate(cx + botRx * Math.cos(angle)),
      roundCoordinate(yEnd + baseDrop * Math.sin(angle)),
    ]);
  }
  const right = [];
  for (let step = FUNNEL.sideSamples; step >= 0; step -= 1) {
    const t = step / FUNNEL.sideSamples;
    right.push([roundCoordinate(cx + halfWidthFn(t)), roundCoordinate(yTop + t * height)]);
  }
  return [...left, ...bottom, ...right];
}

// One bowl-shaped filter tier conforming to the inner curved funnel profile with a downward arrow-tab (or exit spout).
function bowlTierPath(cx, yTop, tierHeight, stackTop, stackHeight, isLast) {
  const ySideEnd = yTop + tierHeight * 0.56;
  const yBowlFloor = yTop + tierHeight - 4;
  const neckHalfW = isLast ? FUNNEL.exitNeckHalfW : FUNNEL.tabNeckHalfW;
  const neckHeight = isLast ? FUNNEL.exitNeckHeight : FUNNEL.tabNeckHeight;
  const headHalfW = isLast ? FUNNEL.exitHeadHalfW : FUNNEL.tabHeadHalfW;
  const headHeight = isLast ? FUNNEL.exitHeadHeight : FUNNEL.tabHeadHeight;
  const yNeckBot = yBowlFloor + neckHeight;
  const yTip = yNeckBot + headHeight;

  const tAt = (y) => (y - stackTop) / stackHeight;
  const rTop = tierHalfWidth(tAt(yTop));
  const rSideEnd = tierHalfWidth(tAt(ySideEnd));

  const sideSteps = 6;
  const leftSide = [];
  for (let step = 0; step <= sideSteps; step += 1) {
    const y = yTop + ((ySideEnd - yTop) * step) / sideSteps;
    leftSide.push([roundCoordinate(cx - tierHalfWidth(tAt(y))), roundCoordinate(y)]);
  }
  const rightSide = [];
  for (let step = sideSteps; step >= 0; step -= 1) {
    const y = yTop + ((ySideEnd - yTop) * step) / sideSteps;
    rightSide.push([roundCoordinate(cx + tierHalfWidth(tAt(y))), roundCoordinate(y)]);
  }

  const leftCurveCtrlX = roundCoordinate(cx - rSideEnd * 0.68);
  const rightCurveCtrlX = roundCoordinate(cx + rSideEnd * 0.68);
  const curveCtrlY = roundCoordinate(yBowlFloor - 1);

  const segments = [
    `M${leftSide[0][0]} ${leftSide[0][1]}`,
    ...leftSide.slice(1).map(([x, y]) => `L${x} ${y}`),
    `Q${leftCurveCtrlX} ${curveCtrlY} ${roundCoordinate(cx - neckHalfW)} ${roundCoordinate(yBowlFloor)}`,
    `L${roundCoordinate(cx - neckHalfW)} ${roundCoordinate(yNeckBot)}`,
    `L${roundCoordinate(cx - headHalfW)} ${roundCoordinate(yNeckBot)}`,
    `L${roundCoordinate(cx)} ${roundCoordinate(yTip)}`,
    `L${roundCoordinate(cx + headHalfW)} ${roundCoordinate(yNeckBot)}`,
    `L${roundCoordinate(cx + neckHalfW)} ${roundCoordinate(yNeckBot)}`,
    `L${roundCoordinate(cx + neckHalfW)} ${roundCoordinate(yBowlFloor)}`,
    `Q${rightCurveCtrlX} ${curveCtrlY} ${rightSide[0][0]} ${rightSide[0][1]}`,
    ...rightSide.slice(1).map(([x, y]) => `L${x} ${y}`),
    `L${roundCoordinate(cx - rTop)} ${roundCoordinate(yTop)}Z`,
  ];

  return { path: segments.join(" "), yTip: roundCoordinate(yTip), rTop: roundCoordinate(rTop) };
}

// Sculpted downward flared entry arrow pointing into tier 01's elliptical mouth.
function entryArrowPath(cx, yTop, yTip) {
  const yHeadBase = yTip - FUNNEL.entryHeadHeight;
  const yCurveMid = yTop + (yHeadBase - yTop) * 0.52;
  return [
    `M${roundCoordinate(cx - FUNNEL.entryTopHalfW)} ${roundCoordinate(yTop)}`,
    `Q${roundCoordinate(cx - FUNNEL.entryNeckHalfW - 2)} ${roundCoordinate(yCurveMid)} ${roundCoordinate(cx - FUNNEL.entryNeckHalfW)} ${roundCoordinate(yHeadBase)}`,
    `L${roundCoordinate(cx - FUNNEL.entryHeadHalfW)} ${roundCoordinate(yHeadBase)}`,
    `L${roundCoordinate(cx)} ${roundCoordinate(yTip)}`,
    `L${roundCoordinate(cx + FUNNEL.entryHeadHalfW)} ${roundCoordinate(yHeadBase)}`,
    `L${roundCoordinate(cx + FUNNEL.entryNeckHalfW)} ${roundCoordinate(yHeadBase)}`,
    `Q${roundCoordinate(cx + FUNNEL.entryNeckHalfW + 2)} ${roundCoordinate(yCurveMid)} ${roundCoordinate(cx + FUNNEL.entryTopHalfW)} ${roundCoordinate(yTop)}`,
    "Z",
  ].join(" ");
}

export function layoutGlassConeFunnel({ stages }, measureText, options, label) {
  const { padding, gap } = styleGeometry(options);
  const text = styleText(options);
  const blockStyle = { ...TITLE_BLOCK_STYLE, title: text.title, description: TYPE_SCALE.small };
  const count = stages.length;

  const blocks = stages.map((stage, index) => {
    const code = String(index + 1).padStart(2, "0");
    const heading = `${code} - ${stage.title}`;
    const maxWidth = Math.max(
      CALLOUT.maxWidth,
      wordFitWidth(heading, text.title, { maxWidth: CALLOUT.maxWidth, wordCap: Infinity, measureText }),
      wordFitWidth(stage.description, TYPE_SCALE.small, { maxWidth: CALLOUT.maxWidth, wordCap: Infinity, measureText }),
    );
    return wrapTitleBlock({ title: heading, description: stage.description }, {
      maxWidth,
      measureText,
      style: blockStyle,
    });
  });

  const numerals = stages.map((_, index) =>
    wrapLines(String(index + 1).padStart(2, "0"), {
      measureText,
      style: TYPE_SCALE.bodyStrong,
      maxWidth: FUNNEL.tierBotRx * 2,
    }),
  );

  // Ensure same-side callouts (i and i + 2) always clear by at least gap while staying aligned to their tiers.
  const sameSidePitches = [];
  for (let index = 0; index < count - 2; index += 1) {
    const upper = blocks[index];
    const lower = blocks[index + 2];
    const titleDelta = Math.max(0, (lower.title.height - upper.title.height) / 2);
    sameSidePitches.push(Math.ceil((upper.height + gap + titleDelta) / 2));
  }
  const minTierPitch = FUNNEL.tierHeight + Math.max(FUNNEL.tierGap, Math.round(gap * 0.65));
  const pitch = evenCeil(Math.max(minTierPitch, ...sameSidePitches));
  const stackHeight = (count - 1) * pitch + FUNNEL.tierHeight;

  const leftBlocks = blocks.filter((_, index) => index % 2 === 0);
  const rightBlocks = blocks.filter((_, index) => index % 2 === 1);
  const leftColWidth = Math.max(0, ...leftBlocks.map((block) => block.width));
  const rightColWidth = Math.max(0, ...rightBlocks.map((block) => block.width));

  const leftColRight = roundCoordinate(MARGIN + padding + leftColWidth);
  const cx = roundCoordinate(leftColRight + CALLOUT.funnelGap + FUNNEL.shellTopRx);
  const rightColLeft = roundCoordinate(cx + FUNNEL.shellTopRx + CALLOUT.funnelGap);

  const entryTopY = roundCoordinate(MARGIN + padding);
  const firstYTop = roundCoordinate(entryTopY + FUNNEL.entryHeight - FUNNEL.entryDip);
  const stackBottom = firstYTop + stackHeight;

  const shellPoints = funnelProfilePoints(cx, firstYTop, stackBottom, shellHalfWidth, FUNNEL.shellBaseDrop);
  const cavityPoints = funnelProfilePoints(cx, firstYTop, stackBottom, cavityHalfWidth, FUNNEL.cavityBaseDrop);
  const entryPath = entryArrowPath(cx, entryTopY, firstYTop + FUNNEL.entryDip);

  const tiers = stages.map((_, index) => {
    const isLeft = index % 2 === 0;
    const isLast = index === count - 1;
    const yTop = firstYTop + index * pitch;
    const bowl = bowlTierPath(cx, yTop, FUNNEL.tierHeight, firstYTop, stackHeight, isLast);
    const numeral = numerals[index];
    // Tier 01 places its numeral below the elliptical mouth front lip; lower tiers clear the incoming arrow-tab tip.
    const numeralCenterY = roundCoordinate(index === 0 ? yTop + 28 : yTop + 24);
    const numeralY = roundCoordinate(numeralCenterY - numeral.height / 2);

    const anchorT = (numeralCenterY - firstYTop) / stackHeight;
    const outerRxAtAnchor = shellHalfWidth(anchorT);
    const block = blocks[index];
    const blockY = roundCoordinate(numeralCenterY - block.title.height / 2);

    const lineStartX = roundCoordinate(isLeft ? cx - outerRxAtAnchor - CALLOUT.shellGap : cx + outerRxAtAnchor + CALLOUT.shellGap);
    const lineEndX = roundCoordinate(isLeft ? leftColRight + CALLOUT.textGap : rightColLeft - CALLOUT.textGap);

    return {
      index,
      isLeft,
      isLast,
      yTop,
      path: bowl.path,
      rTop: bowl.rTop,
      yTip: bowl.yTip,
      numeral,
      numeralY,
      anchorY: numeralCenterY,
      lineStartX,
      lineEndX,
      block,
      blockX: isLeft ? leftColRight : rightColLeft,
      blockY,
    };
  });

  const exitTipY = tiers.at(-1).yTip;
  const shellBottomY = stackBottom + FUNNEL.shellBaseDrop;
  const funnelBottom = Math.max(exitTipY, shellBottomY);
  const note = wrapLines(label(NOTE.text), { measureText, style: TYPE_SCALE.small, maxWidth: FUNNEL.shellTopRx * 2 });
  const noteY = roundCoordinate(funnelBottom + NOTE.gap);

  const maxRight = Math.max(cx + FUNNEL.shellTopRx, rightColLeft + rightColWidth);
  const maxBottom = Math.max(noteY + note.height, ...tiers.map((tier) => tier.blockY + tier.block.height));

  return {
    width: evenCeil(maxRight + padding + MARGIN),
    height: evenCeil(maxBottom + padding + MARGIN),
    cx,
    firstYTop,
    stackBottom,
    shellPath: pointsToPath(shellPoints),
    cavityPath: pointsToPath(cavityPoints),
    entryPath,
    tiers,
    note,
    noteY,
  };
}

export function GlassConeFunnelBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const count = layout.tiers.length;
  const accent = options.accent ?? colors.accent;

  const tierColors = options.colors === "palette"
    ? itemColors(count, { colors: "palette", palette: options.palette || colors.palette })
    : rampColors(accent, count, { faintest: 0.48, deepest: 0.0, theme });

  const shellGradId = scopedId("glass-funnel-shell", [colors.surface, colors.edge, colors.strong, theme.mode]);
  const cavityGradId = scopedId("glass-funnel-cavity", [colors.surface, colors.strong, theme.mode]);
  const entryGradId = scopedId("glass-funnel-entry", [colors.surface, colors.edge, theme.mode]);
  const mouthGradId = scopedId("glass-funnel-mouth", [tierColors[0], colors.surface, colors.strong, theme.mode]);

  const deepTarget = dark ? colors.surface : colors.strong;
  const mouthOuter = mixHex(tierColors[0], deepTarget, dark ? 0.56 : 0.48);
  const mouthInner = mixHex(tierColors[0], deepTarget, dark ? 0.34 : 0.28);

  // Paint tiers bottom to top so each tier's downward arrow-tab overlaps cleanly over the tier below.
  const paintedTiers = [...layout.tiers].reverse();

  return (
    <g>
      <defs>
        <linearGradient id={shellGradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={dark ? mixHex(colors.surface, colors.strong, 0.14) : mixHex(colors.surface, colors.edge, 0.32)} />
          <stop offset="22%" stopColor={colors.surface} />
          <stop offset="78%" stopColor={colors.surface} />
          <stop offset="100%" stopColor={dark ? mixHex(colors.surface, colors.strong, 0.08) : mixHex(colors.surface, colors.edge, 0.42)} />
        </linearGradient>

        <linearGradient id={cavityGradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={dark ? mixHex(colors.surface, "#000000", 0.5) : mixHex(colors.surface, colors.strong, 0.3)} />
          <stop offset="18%" stopColor={dark ? mixHex(colors.surface, "#000000", 0.24) : mixHex(colors.surface, colors.strong, 0.14)} />
          <stop offset="46%" stopColor={dark ? mixHex(colors.surface, colors.strong, 0.05) : mixHex(colors.surface, colors.strong, 0.02)} />
          <stop offset="80%" stopColor={dark ? mixHex(colors.surface, "#000000", 0.24) : mixHex(colors.surface, colors.strong, 0.16)} />
          <stop offset="100%" stopColor={dark ? mixHex(colors.surface, "#000000", 0.54) : mixHex(colors.surface, colors.strong, 0.34)} />
        </linearGradient>

        <linearGradient id={entryGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={colors.surface} />
          <stop offset="100%" stopColor={dark ? mixHex(colors.surface, colors.strong, 0.12) : mixHex(colors.surface, colors.edge, 0.3)} />
        </linearGradient>

        <linearGradient id={mouthGradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={mouthOuter} />
          <stop offset="48%" stopColor={mouthInner} />
          <stop offset="100%" stopColor={mouthOuter} />
        </linearGradient>

        {layout.tiers.map((tier) => {
          const base = tierColors[tier.index];
          const gradId = scopedId("glass-funnel-tier", [tier.index, base, theme.mode]);
          const lit = mixHex(base, colors.surface, dark ? 0.06 : 0.1);
          const shaded = mixHex(base, deepTarget, dark ? 0.14 : 0.1);
          return (
            <linearGradient key={gradId} id={gradId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={shaded} />
              <stop offset="36%" stopColor={lit} />
              <stop offset="70%" stopColor={base} />
              <stop offset="100%" stopColor={shaded} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Subtle flat offset shadow beneath the sculpted funnel housing on light grounds (no blur/filters). */}
      {!dark && (
        <path
          d={layout.shellPath}
          transform="translate(0 4)"
          fill={colors.strong}
          fillOpacity={0.065}
        />
      )}

      {/* Outer sculpted curved-wall funnel housing */}
      <path
        d={layout.shellPath}
        fill={`url(#${shellGradId})`}
        stroke={dark ? colors.line : colors.edge}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />

      {/* Concave shaded inner funnel cavity */}
      <path
        d={layout.cavityPath}
        fill={`url(#${cavityGradId})`}
        stroke={colors.line}
        strokeOpacity={dark ? 0.5 : 0.45}
        strokeWidth={1}
        strokeLinejoin="round"
      />

      {/* Crisp top lip highlight along the outer funnel rim */}
      {!dark && (
        <line
          x1={roundCoordinate(layout.cx - FUNNEL.shellTopRx + 2)}
          y1={roundCoordinate(layout.firstYTop + 1)}
          x2={roundCoordinate(layout.cx + FUNNEL.shellTopRx - 2)}
          y2={roundCoordinate(layout.firstYTop + 1)}
          stroke={colors.surface}
          strokeOpacity={0.85}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      )}

      {/* Stacked bowl-shaped filter tiers (painted bottom to top for crisp downward arrow-tab overlap) */}
      {paintedTiers.map((tier) => {
        const base = tierColors[tier.index];
        const gradId = scopedId("glass-funnel-tier", [tier.index, base, theme.mode]);
        const numeralColor = textOn(base);

        return (
          <g key={`tier-${tier.index}`}>
            <path
              d={tier.path}
              fill={`url(#${gradId})`}
              stroke={colors.surface}
              strokeOpacity={dark ? 0.28 : 0.85}
              strokeWidth={1.25}
              strokeLinejoin="round"
            />
            {tier.index === 0 && (
              <ellipse
                cx={layout.cx}
                cy={tier.yTop}
                rx={tier.rTop}
                ry={FUNNEL.mouthRy}
                fill={`url(#${mouthGradId})`}
                stroke={mixHex(base, colors.surface, dark ? 0.25 : 0.4)}
                strokeOpacity={0.65}
                strokeWidth={1}
              />
            )}
            <TextLines
              textLines={tier.numeral}
              x={layout.cx}
              y={tier.numeralY}
              anchor="middle"
              textColor={numeralColor}
            />
          </g>
        );
      })}

      {/* Sculpted downward entry arrow entering tier 01's elliptical mouth */}
      {!dark && (
        <path
          d={layout.entryPath}
          transform="translate(0 2.5)"
          fill={colors.strong}
          fillOpacity={0.14}
        />
      )}
      <path
        d={layout.entryPath}
        fill={`url(#${entryGradId})`}
        stroke={dark ? colors.line : colors.edge}
        strokeWidth={1.25}
        strokeLinejoin="round"
      />

      {/* Aligned odd (left) and even (right) callout columns with horizontal leader connectors */}
      {layout.tiers.map((tier) => {
        const base = tierColors[tier.index];
        const headingColor = readableInk(base, colors.strong, colors.surface, 4.5);
        const connectorColor = readableInk(base, colors.line, colors.surface, 3);
        return (
          <g key={`callout-${tier.index}`}>
            <Connector
              x1={tier.lineStartX}
              y1={tier.anchorY}
              x2={tier.lineEndX}
              y2={tier.anchorY}
              startHead={CALLOUT.dotHead}
              headStyle="dot"
              color={connectorColor}
              lineWidth={LINE_WIDTHS.light}
            />
            <TitleBlock
              titleBlock={tier.block}
              x={tier.blockX}
              y={tier.blockY}
              anchor={tier.isLeft ? "end" : "start"}
              textColor={headingColor}
            />
          </g>
        );
      })}

      {/* Quiet schematic scale note below the exit spout */}
      <TextLines
        textLines={layout.note}
        x={layout.cx}
        y={layout.noteY}
        anchor="middle"
        textColor={colors.muted}
      />
    </g>
  );
}
