import React from "react";
import {
  FONT_WEIGHTS,
  StableIcon,
  LINE_WIDTHS,
  Surface,
  TYPE_SCALE,
  TextLines,
  centeredBaseline,
  evenCeil,
  measureLines,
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

// Folded diagonal slat pyramid and horizontal banner dimensions.
const PYRAMID = Object.freeze({
  minRowHeight: 54,
  slopeRatio: 0.48,
  foldShadowWidth: 16,
  slatShadowWidth: 10,
  iconSize: 22,
  bannerPadLeft: 16,
  bannerPadRight: 18,
  numWidth: 28,
  numGap: 10,
  titleGap: 2,
  bannerPadY: 8,
  topPad: 10,
  noteGap: 12,
});

// Upper-left overview note card positioned cleanly clear of the pyramid left slope.
const NOTE = Object.freeze({
  width: 214,
  padX: 14,
  padY: 12,
  titleGap: 6,
  radius: 10,
  slopeClearance: 24,
  padXOuter: 8,
});

const SCHEMATIC_NOTE = "Schematic shape";

function polyPath(points) {
  return `M${points.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}Z`;
}

export function layoutFoldedSlatBanners(parameters, measureText, options = {}, label) {
  const { note, levels } = parameters;
  const count = levels.length;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const bannerTitleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14, typography.title.size),
    lineSpacing: Math.min(18, typography.title.lineSpacing),
  };
  const bannerDescStyle = TYPE_SCALE.small;
  const noteTitleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14.5, typography.title.size),
    lineSpacing: Math.min(19, typography.title.lineSpacing),
  };

  // 1. Measure banner text blocks to derive a uniform row height and comfortable banner text width.
  const bannerTextW = 310;
  const measuredLevels = levels.map((lvl, index) => {
    const numberText = String(index + 1).padStart(2, "0");
    const titleBlock = wrapLines(lvl.title, { style: bannerTitleStyle, maxWidth: bannerTextW, measureText });
    const descBlock = wrapLines(lvl.description, { style: bannerDescStyle, maxWidth: bannerTextW, measureText });
    const contentH = titleBlock.height + PYRAMID.titleGap + descBlock.height;
    const minRowH = evenCeil(PYRAMID.bannerPadY * 2 + contentH);
    return { index, numberText, level: lvl, titleBlock, descBlock, contentH, minRowH };
  });

  const rowH = Math.max(PYRAMID.minRowHeight, ...measuredLevels.map((m) => m.minRowH)) + geom.spacing * 2;
  const stepX = roundCoordinate(rowH * PYRAMID.slopeRatio);
  const topY = PYRAMID.topPad;
  const baseY = roundCoordinate(topY + count * rowH);

  // 2. Measure optional upper-left overview note and place apexX so the note clears the pyramid slope cleanly.
  let noteLayout = null;
  let apexX = evenCeil(NOTE.padXOuter + count * stepX + 8);
  if (note) {
    const noteTextW = NOTE.width - NOTE.padX * 2;
    const titleBlock = wrapLines(note.title, { style: noteTitleStyle, maxWidth: noteTextW, measureText });
    const descBlock = wrapLines(note.description, { style: bannerDescStyle, maxWidth: noteTextW, measureText });
    const noteH = evenCeil(NOTE.padY * 2 + titleBlock.height + NOTE.titleGap + descBlock.height);
    const noteX = NOTE.padXOuter;
    const noteY = topY + 4;
    const noteBottomDy = noteY + noteH - topY;
    // At vertical drop noteBottomDy below topY, the pyramid's left outer edge is at apexX - noteBottomDy * slopeRatio.
    const requiredApexX = Math.ceil(noteX + NOTE.width + NOTE.slopeClearance + noteBottomDy * PYRAMID.slopeRatio);
    apexX = evenCeil(Math.max(apexX, requiredApexX));
    noteLayout = {
      x: noteX,
      y: noteY,
      width: NOTE.width,
      height: noteH,
      titleBlock,
      descBlock,
    };
  }

  // 3. Determine right edge of all horizontal banners (widest text fits even on the bottom-most shortest banner).
  const bottomFoldRightX = roundCoordinate(apexX + count * stepX);
  const maxUsedTextW = Math.max(
    ...measuredLevels.map((m) => Math.max(m.titleBlock.width, m.descBlock.width)),
  );
  const bannerContentAreaW = Math.max(250, Math.ceil(maxUsedTextW + 12));
  const rightEdgeX = evenCeil(
    bottomFoldRightX +
      PYRAMID.foldShadowWidth +
      PYRAMID.bannerPadLeft +
      PYRAMID.numWidth +
      PYRAMID.numGap +
      bannerContentAreaW +
      PYRAMID.bannerPadRight,
  );
  const width = evenCeil(rightEdgeX + NOTE.padXOuter);

  // 4. Compute exact folded slat polygons, cast shadows, banner tracks, and text/icon coordinates.
  const tiers = measuredLevels.map((item, index) => {
    const yT = roundCoordinate(topY + index * rowH);
    const yB = roundCoordinate(yT + rowH);

    // Slat i peak, left shoulder, and baseline feet.
    const px = roundCoordinate(apexX - index * stepX);
    const lx = roundCoordinate(apexX - (index + 1) * stepX);
    const ly = roundCoordinate(yT + rowH);
    const blx = roundCoordinate(apexX + (count - 2 - 2 * index) * stepX);
    const brx = roundCoordinate(apexX + (count - 2 * index) * stepX);

    const isBase = index === count - 1;
    const slatPts = isBase
      ? [
          [px, yT],
          [lx, baseY],
          [brx, baseY],
        ]
      : [
          [px, yT],
          [lx, ly],
          [blx, baseY],
          [brx, baseY],
        ];

    // Subtle cast shadow strip along the right edge of slat i (falling onto slat i+1 beneath it?
    // Actually slat i overlaps slat i+1 along slat i's LEFT diagonal edge [lx, ly] -> [blx, baseY]).
    const castShadowPts =
      index > 0
        ? [
            [roundCoordinate(apexX - index * stepX), yT],
            [roundCoordinate(apexX - index * stepX + PYRAMID.slatShadowWidth), yT],
            [roundCoordinate(apexX + (count - 2 * index) * stepX + PYRAMID.slatShadowWidth), baseY],
            [roundCoordinate(apexX + (count - 2 * index) * stepX), baseY],
          ]
        : null;

    // Horizontal banner track emerging behind Slat 0's right diagonal edge [apexX + index*stepX, yT] -> [apexX + (index+1)*stepX, yB].
    const foldTopX = roundCoordinate(apexX + index * stepX);
    const foldBotX = roundCoordinate(apexX + (index + 1) * stepX);
    const bannerPts = [
      [foldTopX - 2, yT],
      [rightEdgeX, yT],
      [rightEdgeX, yB],
      [foldBotX - 2, yB],
    ];
    const foldShadowPts = [
      [foldTopX, yT],
      [foldTopX + PYRAMID.foldShadowWidth, yT],
      [foldBotX + PYRAMID.foldShadowWidth, yB],
      [foldBotX, yB],
    ];

    const textStartX = roundCoordinate(foldBotX + PYRAMID.foldShadowWidth + PYRAMID.bannerPadLeft);
    const numCx = roundCoordinate(textStartX + PYRAMID.numWidth / 2);
    const copyX = roundCoordinate(textStartX + PYRAMID.numWidth + PYRAMID.numGap);
    const titleY = roundCoordinate(yT + (rowH - item.contentH) / 2);
    const descY = roundCoordinate(titleY + item.titleBlock.height + PYRAMID.titleGap);

    // Icon sits cleanly centered in the exposed triangular apex zone of slat i.
    const iconCx = roundCoordinate(px);
    const iconCy = roundCoordinate(yT + rowH * 0.64);

    return {
      ...item,
      yT,
      yB,
      slatD: polyPath(slatPts),
      castShadowD: castShadowPts ? polyPath(castShadowPts) : null,
      bannerD: polyPath(bannerPts),
      foldShadowD: polyPath(foldShadowPts),
      creaseHighlight: {
        x1: px,
        y1: yT,
        x2: brx,
        y2: baseY,
      },
      numCx,
      numMidY: roundCoordinate(yT + rowH / 2),
      copyX,
      titleY,
      descY,
      iconX: roundCoordinate(iconCx - PYRAMID.iconSize / 2),
      iconY: roundCoordinate(iconCy - PYRAMID.iconSize / 2),
    };
  });

  const noteBlock = measureLines([label(SCHEMATIC_NOTE)], { style: TYPE_SCALE.small, measureText });
  const pyramidCenterX = roundCoordinate(apexX);
  const schematicNoteTop = evenCeil(baseY + PYRAMID.noteGap);
  const height = evenCeil(schematicNoteTop + noteBlock.height + 6);

  return {
    width,
    height,
    apexX,
    baseY,
    rowH,
    stepX,
    rightEdgeX,
    noteLayout,
    tiers,
    noteBlock,
    pyramidCenterX,
    schematicNoteTop,
  };
}

export function FoldedSlatBannersBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const tierColors = seriesColors(layout.tiers.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  // Paint slats from bottom-left base (N-1) up to top-front (0) so every upper slat overlaps the one beneath it.
  const slatPaintOrder = [...layout.tiers].reverse();

  return (
    <g className="pyramid-folded-slat-banners">
      <defs>
        {layout.tiers.map((tier, index) => {
          const color = tierColors[index];
          const slatLit = mixHex(color, "#ffffff", isDark ? 0.08 : 0.14);
          const slatDeep = mixHex(color, colors.strong, isDark ? 0.2 : 0.12);
          const bannerStart = mixHex(color, colors.strong, isDark ? 0.1 : 0.04);
          const bannerEnd = color;
          const slatGradId = scopedId("slat-grad", [index, color, tier.yT, isDark ? 1 : 0]);
          const bannerGradId = scopedId("banner-grad", [index, color, layout.rightEdgeX, isDark ? 1 : 0]);
          const slatClipId = scopedId("slat-clip", [index, tier.yT, layout.apexX]);
          return (
            <React.Fragment key={`defs-${tier.index}`}>
              <linearGradient
                id={slatGradId}
                x1="0"
                y1={tier.yT}
                x2="0"
                y2={layout.baseY}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={slatLit} />
                <stop offset="100%" stopColor={slatDeep} />
              </linearGradient>
              <linearGradient
                id={bannerGradId}
                x1={layout.apexX}
                y1="0"
                x2={layout.rightEdgeX}
                y2="0"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={bannerStart} />
                <stop offset="100%" stopColor={bannerEnd} />
              </linearGradient>
              <clipPath id={slatClipId}>
                <path d={tier.slatD} />
              </clipPath>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Optional upper-left overview note card */}
      {layout.noteLayout ? (
        <g className="pyramid-overview-note">
          <Surface
            x={layout.noteLayout.x}
            y={layout.noteLayout.y}
            width={layout.noteLayout.width}
            height={layout.noteLayout.height}
            fill={colors.surface}
            border={colors.edge}
            borderWidth={LINE_WIDTHS.hairline}
            radius={NOTE.radius}
            lift={false}
            finish="flat"
          />
          <TextLines
            textLines={layout.noteLayout.titleBlock}
            x={roundCoordinate(layout.noteLayout.x + NOTE.padX)}
            y={roundCoordinate(layout.noteLayout.y + NOTE.padY)}
            textColor={colors.strong}
          />
          <TextLines
            textLines={layout.noteLayout.descBlock}
            x={roundCoordinate(layout.noteLayout.x + NOTE.padX)}
            y={roundCoordinate(layout.noteLayout.y + NOTE.padY + layout.noteLayout.titleBlock.height + NOTE.titleGap)}
            textColor={colors.body}
          />
        </g>
      ) : null}

      {/* Layer 2: Horizontal numbered banner tracks behind the front folded diagonal ridge */}
      {layout.tiers.map((tier, index) => {
        const color = tierColors[index];
        const bannerGradId = scopedId("banner-grad", [index, color, layout.rightEdgeX, isDark ? 1 : 0]);
        const ink = textOn(color);

        return (
          <g key={`banner-${tier.index}`} className="pyramid-banner-track">
            <path d={tier.bannerD} fill={`url(#${bannerGradId})`} />
            <path d={tier.foldShadowD} fill={colors.strong} fillOpacity={isDark ? 0.34 : 0.2} />
            <text
              x={tier.numCx}
              y={centeredBaseline(tier.numMidY - 11, { size: 17, lineSpacing: 22 })}
              textAnchor="middle"
              fontSize={17}
              fontWeight={FONT_WEIGHTS.bold}
              fill={ink}
            >
              {tier.numberText}
            </text>
            <TextLines textLines={tier.titleBlock} x={tier.copyX} y={tier.titleY} textColor={ink} />
            <TextLines
              textLines={tier.descBlock}
              x={tier.copyX}
              y={tier.descY}
              textColor={ink}
              opacity={0.86}
            />
          </g>
        );
      })}

      {/* Layer 3: Overlapping diagonal folded slats painted base-to-apex with cast shadows and icons */}
      {slatPaintOrder.map((tier) => {
        const color = tierColors[tier.index];
        const slatGradId = scopedId("slat-grad", [tier.index, color, tier.yT, isDark ? 1 : 0]);
        const slatClipId = scopedId("slat-clip", [tier.index, tier.yT, layout.apexX]);
        const ink = textOn(color);
        const edgeHi = mixHex(color, "#ffffff", 0.45);

        return (
          <g key={`slat-${tier.index}`} className="pyramid-folded-slat">
            <path d={tier.slatD} fill={`url(#${slatGradId})`} />
            {tier.castShadowD ? (
              <g clipPath={`url(#${slatClipId})`}>
                <path d={tier.castShadowD} fill={colors.strong} fillOpacity={isDark ? 0.32 : 0.18} />
              </g>
            ) : null}
            {!isDark ? (
              <line
                x1={tier.creaseHighlight.x1}
                y1={tier.creaseHighlight.y1}
                x2={tier.creaseHighlight.x2}
                y2={tier.creaseHighlight.y2}
                stroke={edgeHi}
                strokeWidth={LINE_WIDTHS.hairline}
                strokeOpacity={0.5}
              />
            ) : null}
            <StableIcon icon={tier.level.icon} x={tier.iconX} y={tier.iconY} size={PYRAMID.iconSize} color={ink} />
          </g>
        );
      })}

      {/* Schematic shape note */}
      <TextLines
        textLines={layout.noteBlock}
        x={layout.pyramidCenterX}
        y={layout.schematicNoteTop}
        anchor="middle"
        textColor={colors.muted}
      />
    </g>
  );
}
