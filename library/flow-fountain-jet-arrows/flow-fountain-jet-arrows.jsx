import React from "react";
import {
  Badge,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Surface,
  TYPE_SCALE,
  TextLines,
  badgeDimensions,
  centeredBaseline,
  evenCeil,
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

// Four-jet fountain geometry: shared vertical trunk, quarter-circle arches, and sculpted arrowheads.
const JET = Object.freeze({
  shaftW: 36,
  rIn: 74,
  tierRise: 126,
  headLen: 46,
  headWing: 22,
  upperOverlap: 5,
  lowerBaseOffset: 0,
  numSize: 14,
});

// Origin plinth at trunk base and flanking callout columns.
const LAYOUT = Object.freeze({
  baseWidth: 196,
  maxWidth: 226,
  badgeGap: 12,
  titleGap: 4,
  arrowGap: 22,
  plinthPadX: 20,
  plinthPadY: 11,
  plinthMinW: 210,
  padX: 16,
  padY: 16,
});

// Builds a vertical-stem + 90-degree circular arch + sculpted horizontal arrowhead.
// side: -1 (left) or +1 (right). stemOuterX: x of the edge closest to the central trunk seam.
function buildJetPath({ stemOuterX, baseY, arcStartY, side, rIn, shaftW, headLen, headWing }) {
  const rOut = rIn + shaftW;
  const stemInnerX = stemOuterX + side * shaftW;
  const arcCx = stemInnerX + side * rIn;
  const arcCy = arcStartY;

  const topEdgeY = arcCy - rOut;
  const botEdgeY = arcCy - rIn;
  const headTipX = arcCx + side * headLen;
  const headMidY = (topEdgeY + botEdgeY) / 2;
  const topWingY = topEdgeY - headWing;
  const botWingY = botEdgeY + headWing;

  // Sweep flags differ by side so the quarter-circle always arches outward from vertical to horizontal.
  const outerSweep = side === 1 ? 1 : 0;
  const innerSweep = side === 1 ? 0 : 1;

  const pathD = [
    `M ${roundCoordinate(stemOuterX)} ${roundCoordinate(baseY)}`,
    `L ${roundCoordinate(stemOuterX)} ${roundCoordinate(arcCy)}`,
    `A ${rOut} ${rOut} 0 0 ${outerSweep} ${roundCoordinate(arcCx)} ${roundCoordinate(topEdgeY)}`,
    `L ${roundCoordinate(arcCx)} ${roundCoordinate(topWingY)}`,
    `L ${roundCoordinate(headTipX)} ${roundCoordinate(headMidY)}`,
    `L ${roundCoordinate(arcCx)} ${roundCoordinate(botWingY)}`,
    `L ${roundCoordinate(arcCx)} ${roundCoordinate(botEdgeY)}`,
    `A ${rIn} ${rIn} 0 0 ${innerSweep} ${roundCoordinate(stemInnerX)} ${roundCoordinate(arcCy)}`,
    `L ${roundCoordinate(stemInnerX)} ${roundCoordinate(baseY)}`,
    "Z",
  ].join(" ");

  // Specular highlight arc inset slightly inside the outer arch
  const rHi = rOut - 2.2;
  const rimStartX = stemOuterX + side * 2.2;
  const rimD = [
    `M ${roundCoordinate(rimStartX)} ${roundCoordinate(baseY - 4)}`,
    `L ${roundCoordinate(rimStartX)} ${roundCoordinate(arcCy)}`,
    `A ${roundCoordinate(rHi)} ${roundCoordinate(rHi)} 0 0 ${outerSweep} ${roundCoordinate(arcCx)} ${roundCoordinate(topEdgeY + 2.2)}`,
  ].join(" ");

  // Subtle curved numeral seat inside the roomy arrowhead throat
  const numX = roundCoordinate(arcCx + side * (headLen * 0.32));
  const numY = roundCoordinate(headMidY);

  return {
    pathD,
    rimD,
    headTipX: roundCoordinate(headTipX),
    headMidY: roundCoordinate(headMidY),
    topWingY: roundCoordinate(topWingY),
    botWingY: roundCoordinate(botWingY),
    numX,
    numY,
    gradStart: [roundCoordinate(stemOuterX + side * (shaftW / 2)), roundCoordinate(baseY)],
    gradEnd: [roundCoordinate(headTipX), roundCoordinate(headMidY)],
  };
}

export function layoutFountainJetArrows(parameters, measureText, options = {}) {
  const { hub, branches } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14.5, typography.title.size),
    lineSpacing: Math.min(19, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const hubTitleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14.5, typography.title.size),
    lineSpacing: Math.min(19, typography.title.lineSpacing),
  };
  const badgeSize = badgeDimensions("md").badgeSize;

  // 1. Measure uniform callout width and per-branch heights.
  let textColW = LAYOUT.baseWidth;
  for (const b of branches) {
    textColW = Math.max(
      textColW,
      wordFitWidth(b.label, titleStyle, { maxWidth: LAYOUT.baseWidth, wordCap: LAYOUT.maxWidth, measureText }),
      wordFitWidth(b.description, descStyle, { maxWidth: LAYOUT.baseWidth, wordCap: LAYOUT.maxWidth, measureText }),
    );
  }
  textColW = evenCeil(Math.min(LAYOUT.maxWidth, textColW));

  const measuredBranches = branches.map((branch, index) => {
    const numberText = String(index + 1).padStart(2, "0");
    const isLeft = index % 2 === 0;
    const isUpper = index < 2;
    const titleBlock = wrapLines(branch.label, { style: titleStyle, maxWidth: textColW, wordCap: textColW, measureText });
    const descBlock = wrapLines(branch.description, { style: descStyle, maxWidth: textColW, wordCap: textColW, measureText });
    const textH = evenCeil(titleBlock.height + LAYOUT.titleGap + descBlock.height);
    const rowH = Math.max(badgeSize, textH);
    return { index, branch, numberText, isLeft, isUpper, titleBlock, descBlock, textH, rowH };
  });

  // 2. Measure origin plinth at trunk base.
  const hubMaxW = Math.max(
    LAYOUT.plinthMinW - LAYOUT.plinthPadX * 2,
    wordFitWidth(hub.label, hubTitleStyle, { maxWidth: 220, wordCap: 260, measureText }),
    hub.description ? wordFitWidth(hub.description, descStyle, { maxWidth: 220, wordCap: 260, measureText }) : 0,
  );
  const hubTitleBlock = wrapLines(hub.label, { style: hubTitleStyle, maxWidth: hubMaxW, wordCap: hubMaxW, measureText });
  const hubDescBlock = hub.description
    ? wrapLines(hub.description, { style: descStyle, maxWidth: hubMaxW, wordCap: hubMaxW, measureText })
    : null;
  const hubContentW = Math.max(hubTitleBlock.width, hubDescBlock ? hubDescBlock.width : 0);
  const hubContentH = evenCeil(hubTitleBlock.height + (hubDescBlock ? 3 + hubDescBlock.height : 0));
  const plinthW = evenCeil(Math.max(LAYOUT.plinthMinW, hubContentW + LAYOUT.plinthPadX * 2));
  const plinthH = evenCeil(hubContentH + LAYOUT.plinthPadY * 2);

  // 3. Vertical geometry: ensure upper arrowheads and callouts clear top padding,
  //    and lower callouts clear upper callouts with generous spacing.
  const rOut = JET.rIn + JET.shaftW;
  const maxUpperRowH = Math.max(measuredBranches[0].rowH, measuredBranches[1].rowH);
  const maxLowerRowH = Math.max(measuredBranches[2].rowH, measuredBranches[3].rowH);
  const minTierRise = Math.max(JET.tierRise, Math.ceil((maxUpperRowH + maxLowerRowH) / 2 + 22));
  const tierRise = evenCeil(minTierRise);

  const upperHeadMidOffset = rInPlusHalf(JET.rIn, JET.shaftW);
  const upperWingTopReach = upperHeadMidOffset + JET.shaftW / 2 + JET.headWing;
  const upperCalloutTopReach = upperHeadMidOffset + maxUpperRowH / 2;

  const upperArcY = evenCeil(LAYOUT.padY + Math.max(upperWingTopReach, upperCalloutTopReach));
  const baseY = evenCeil(upperArcY + tierRise);
  const plinthTop = roundCoordinate(baseY - 2);
  const height = evenCeil(plinthTop + plinthH + LAYOUT.padY);

  // 4. Horizontal geometry: symmetric around cx.
  const jetHalfSpan = JET.shaftW + JET.rIn + JET.headLen;
  const sideColW = textColW + LAYOUT.badgeGap + badgeSize;
  const arrowGap = LAYOUT.arrowGap + geom.spacing;
  const cx = evenCeil(LAYOUT.padX + sideColW + arrowGap + jetHalfSpan);
  const width = evenCeil(cx + jetHalfSpan + arrowGap + sideColW + LAYOUT.padX);

  // 5. Build exact paths for all 4 jets:
  //    0 = Upper-Left (back), 1 = Upper-Right (mid-back), 2 = Lower-Left (mid-front), 3 = Lower-Right (front).
  const jets = measuredBranches.map((item) => {
    const side = item.isLeft ? -1 : 1;
    const arcStartY = item.isUpper ? upperArcY : baseY;
    // Upper jets overlap slightly across cx so Upper-Right casts a real curved seam shadow onto Upper-Left.
    const stemOuterX = item.isUpper
      ? cx - side * JET.upperOverlap
      : cx;

    const geomJet = buildJetPath({
      stemOuterX,
      baseY,
      arcStartY,
      side,
      rIn: JET.rIn,
      shaftW: JET.shaftW,
      headLen: JET.headLen,
      headWing: JET.headWing,
    });

    // Align flanking callout vertically to the arrowhead midpoint
    const rowTop = roundCoordinate(geomJet.headMidY - item.rowH / 2);
    const badgeY = roundCoordinate(rowTop + (item.rowH - badgeSize) / 2);
    const textTop = roundCoordinate(rowTop + (item.rowH - item.textH) / 2);
    const descTop = roundCoordinate(textTop + item.titleBlock.height + LAYOUT.titleGap);

    // Badge sits on the inner edge nearest the arrowhead, symmetrically framing the fountain
    const badgeX = item.isLeft
      ? roundCoordinate(geomJet.headTipX - arrowGap - badgeSize)
      : roundCoordinate(geomJet.headTipX + arrowGap);
    const textX = item.isLeft
      ? roundCoordinate(badgeX - LAYOUT.badgeGap)
      : roundCoordinate(badgeX + badgeSize + LAYOUT.badgeGap);

    return {
      ...item,
      ...geomJet,
      side,
      badgeX,
      badgeY,
      textX,
      textTop,
      descTop,
      anchor: item.isLeft ? "end" : "start",
    };
  });

  const plinthX = roundCoordinate(cx - plinthW / 2);
  const hubTitleY = roundCoordinate(plinthTop + (plinthH - hubContentH) / 2);
  const hubDescY = roundCoordinate(hubTitleY + hubTitleBlock.height + 3);

  return {
    width,
    height,
    cx,
    baseY,
    jets,
    plinth: {
      x: plinthX,
      y: plinthTop,
      width: plinthW,
      height: plinthH,
      titleBlock: hubTitleBlock,
      descBlock: hubDescBlock,
      titleY: hubTitleY,
      descY: hubDescY,
    },
  };
}

function rInPlusHalf(rIn, shaftW) {
  return rIn + shaftW / 2;
}

export function FountainJetArrowsBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";

  const jetColors = seriesColors(layout.jets.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const [upperLeft, upperRight, lowerLeft, lowerRight] = layout.jets;
  const ulClipId = scopedId("jet-clip-ul", [upperLeft.headTipX, upperLeft.headMidY]);
  const urClipId = scopedId("jet-clip-ur", [upperRight.headTipX, upperRight.headMidY]);
  const llClipId = scopedId("jet-clip-ll", [lowerLeft.headTipX, lowerLeft.headMidY]);

  const plinthFill = isDark ? mixHex(colors.surface, colors.strong, 0.18) : colors.strong;
  const plinthInk = textOn(plinthFill);
  const plinthMutedInk = mixHex(plinthInk, plinthFill, 0.28);

  const renderJet = (jet, index, extraOverlay = null) => {
    const color = jetColors[index];
    const ink = textOn(color);
    const gradId = scopedId("jet-grad", [index, color, jet.gradStart[1], jet.gradEnd[0], isDark ? 1 : 0]);

    return (
      <g key={`jet-${jet.index}`} className="fountain-jet">
        <path d={jet.pathD} fill={`url(#${gradId})`} />
        <path
          d={jet.rimD}
          fill="none"
          stroke="#ffffff"
          strokeOpacity={isDark ? 0.16 : 0.3}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
        {extraOverlay}
        <text
          x={jet.numX}
          y={centeredBaseline(jet.numY - JET.numSize / 2, { size: JET.numSize, lineSpacing: JET.numSize })}
          textAnchor="middle"
          fontSize={JET.numSize}
          fontWeight={FONT_WEIGHTS.bold}
          fill={ink}
          fillOpacity={0.92}
        >
          {jet.numberText}
        </text>
      </g>
    );
  };

  return (
    <g className="flow-fountain-jet-arrows">
      <defs>
        <clipPath id={ulClipId}>
          <path d={upperLeft.pathD} />
        </clipPath>
        <clipPath id={urClipId}>
          <path d={upperRight.pathD} />
        </clipPath>
        <clipPath id={llClipId}>
          <path d={lowerLeft.pathD} />
        </clipPath>

        {layout.jets.map((jet, index) => {
          const color = jetColors[index];
          const baseShade = mixHex(color, colors.strong, isDark ? 0.32 : 0.18);
          const tipLit = mixHex(color, "#ffffff", isDark ? 0.08 : 0.14);
          const gradId = scopedId("jet-grad", [index, color, jet.gradStart[1], jet.gradEnd[0], isDark ? 1 : 0]);
          return (
            <linearGradient
              key={`grad-${index}`}
              id={gradId}
              x1={jet.gradStart[0]}
              y1={jet.gradStart[1]}
              x2={jet.gradEnd[0]}
              y2={jet.gradEnd[1]}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={baseShade} />
              <stop offset="52%" stopColor={color} />
              <stop offset="100%" stopColor={tipLit} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Layer 1: Grounded soft shadow silhouette behind the fountain on light mode */}
      {!isDark ? (
        <g className="fountain-shadow" transform="translate(0, 3.5)">
          {layout.jets.map((jet) => (
            <path key={`sh-${jet.index}`} d={jet.pathD} fill={colors.strong} fillOpacity={0.08} />
          ))}
        </g>
      ) : null}

      {/* Layer 2: Back-to-front layered fountain jets with true clipped overlap cast shadows */}
      <g className="fountain-jets">
        {/* 1. Upper-Left (back): receives curved overlap shadows from Upper-Right and Lower-Left */}
        {renderJet(
          upperLeft,
          0,
          <g clipPath={`url(#${ulClipId})`}>
            <path
              d={upperRight.pathD}
              transform="translate(-5, -2)"
              fill={colors.strong}
              fillOpacity={0.18}
            />
            <path
              d={lowerLeft.pathD}
              transform="translate(2, -7)"
              fill={colors.strong}
              fillOpacity={0.22}
            />
          </g>,
        )}

        {/* 2. Upper-Right (mid-back): receives curved overlap shadow from Lower-Right */}
        {renderJet(
          upperRight,
          1,
          <g clipPath={`url(#${urClipId})`}>
            <path
              d={lowerRight.pathD}
              transform="translate(-2, -7)"
              fill={colors.strong}
              fillOpacity={0.22}
            />
          </g>,
        )}

        {/* 3. Lower-Left (mid-front): receives subtle seam shadow at trunk center from Lower-Right */}
        {renderJet(
          lowerLeft,
          2,
          <g clipPath={`url(#${llClipId})`}>
            <path
              d={lowerRight.pathD}
              transform="translate(-4, 0)"
              fill={colors.strong}
              fillOpacity={0.14}
            />
          </g>,
        )}

        {/* 4. Lower-Right (front) */}
        {renderJet(lowerRight, 3)}
      </g>

      {/* Layer 3: Sculpted origin plinth anchoring the shared fountain trunk */}
      <g className="fountain-origin-plinth">
        <Surface
          x={layout.plinth.x}
          y={layout.plinth.y}
          width={layout.plinth.width}
          height={layout.plinth.height}
          fill={plinthFill}
          border={isDark ? colors.edge : false}
          radius={12}
        />
        <TextLines
          textLines={layout.plinth.titleBlock}
          x={layout.cx}
          y={layout.plinth.titleY}
          anchor="middle"
          textColor={plinthInk}
        />
        {layout.plinth.descBlock ? (
          <TextLines
            textLines={layout.plinth.descBlock}
            x={layout.cx}
            y={layout.plinth.descY}
            anchor="middle"
            textColor={plinthMutedInk}
          />
        ) : null}
      </g>

      {/* Layer 4: Flanking icon-badged callouts aligned cleanly to the four arrowheads */}
      <g className="fountain-callouts">
        {layout.jets.map((jet, index) => {
          const color = jetColors[index];
          return (
            <g key={`callout-${jet.index}`} className="fountain-callout">
              <Badge
                x={jet.badgeX}
                y={jet.badgeY}
                size="md"
                radius="full"
                variant="tint"
                color={color}
                icon={jet.branch.icon}
              />
              <TextLines
                textLines={jet.titleBlock}
                x={jet.textX}
                y={jet.textTop}
                anchor={jet.anchor}
                textColor={colors.strong}
              />
              <TextLines
                textLines={jet.descBlock}
                x={jet.textX}
                y={jet.descTop}
                anchor={jet.anchor}
                textColor={colors.muted}
              />
            </g>
          );
        })}
      </g>
    </g>
  );
}
