import React from "react";
import {
  Badge, Icon, Pill, Surface, TITLE_BLOCK_STYLE, TYPE_SCALE, TextFitError, TextLines, TitleBlock, contrastRatio, evenCeil, itemColors, measureLines,
  measurePill, mixHex, rampColors, roundCoordinate, scopedId, styleGeometry, styleText, textOn, useTheme, wordFitWidth, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Shared projection geometry: all layers fan from a lower-left vanishing apex at (0, stackHeight) to a single slanted
// crease ridge x(y) = ridgeStartX + ridgeSlope * y, with uniform vertical gaps between bands.
const FAN = Object.freeze({
  ridgeStartX: 196,
  ridgeSlope: 0.54,
  minBandHeight: 52,
  gap: 7,
  spacingGapStep: 2,
  apexTrim: 14,
});

// Two-digit tier numerals sit inside the wide right pocket of each lit fan wedge, aligned along the slanted crease.
const NUMERAL = Object.freeze({
  creaseGap: 10,
  rayMargin: 7,
  bottomPad: 10,
});

// Horizontal shaded ribbon banners extend rightward from the crease ridge to a semicircular right end-cap.
const BANNER = Object.freeze({
  padLeft: 18,
  padY: 11,
  textWidth: 252,
  wordCap: 320,
  textIconGap: 16,
  iconSize: 24,
  logoBadgeSize: "md",
  logoBadgeDiameter: 36,
  iconPadRight: 10,
});

// Two-tone 3D fold shading: lit left wedge vs deeper shaded right ribbon banner, flat on Dark appearance.
const FOLD = Object.freeze({
  lightWedgeLift: 0.12,
  lightWedgeTopLift: 0.14,
  lightBannerShade: 0.24,
  lightCreaseShade: 0.34,
  darkWedgeLift: 0.16,
  darkBannerShade: 0.28,
  rampFaintest: 0.44,
});

// Schematic note sits centered below the bottom band.
const NOTE = Object.freeze({ text: "Schematic shape", gap: 18 });

function unitVector(dx, dy) {
  const length = Math.hypot(dx, dy);
  return length > 0 ? [dx / length, dy / length] : [1, 0];
}

function topRayXAt(tipX, tipY, topX, topY, y) {
  const spanY = tipY - topY;
  if (spanY <= 0) return tipX;
  return tipX + (topX - tipX) * ((tipY - y) / spanY);
}

function readableMutedOn(fills, ink) {
  for (let step = 20; step >= 0; step -= 1) {
    const candidate = mixHex(ink, fills[0], (step / 20) * 0.24);
    if (fills.every((fill) => contrastRatio(candidate, fill) >= 4.5)) return candidate;
  }
  return ink;
}

export function layoutProjectedSideBands({ levels }, measureText, options = {}, label) {
  const { padding, spacing, textScale } = styleGeometry(options);
  const style = styleText(options);
  const count = levels.length;
  const gap = FAN.gap + spacing * FAN.spacingGapStep;
  const hasDescription = levels[0].description !== undefined;
  const hasLogo = levels.some((level) => !level.icon.startsWith("tabler:"));
  const iconFootprint = hasLogo ? BANNER.logoBadgeDiameter : BANNER.iconSize;

  const titleStyle = style.title;
  const descStyle = TYPE_SCALE.small;
  const wordCap = Math.round(BANNER.wordCap * Math.max(1, textScale));

  const minTextWidth = Math.max(
    BANNER.textWidth,
    ...levels.map((level) => wordFitWidth(level.title, titleStyle, { maxWidth: BANNER.textWidth, wordCap, measureText })),
    ...(hasDescription ? levels.map((level) => wordFitWidth(level.description, descStyle, { maxWidth: BANNER.textWidth, wordCap, measureText })) : []),
  );

  const textBlocks = levels.map((level) => (
    hasDescription
      ? wrapTitleBlock({ title: level.title, description: level.description }, {
        maxWidth: minTextWidth,
        wordCap,
        titleStyle,
        descriptionStyle: descStyle,
        gap: TITLE_BLOCK_STYLE.gap,
        measureText,
      })
      : { title: wrapLines(level.title, { maxWidth: minTextWidth, wordCap, style: titleStyle, measureText }), height: 0, width: 0 }
  ));

  const contentBlocks = textBlocks.map((block) => (
    hasDescription
      ? { kind: "titleBlock", block, width: block.width, height: block.height }
      : { kind: "titleOnly", block: block.title, width: block.title.width, height: block.title.height }
  ));

  const numbers = levels.map((_, index) => measureLines([String(index + 1).padStart(2, "0")], { style: titleStyle, measureText }));
  const maxNumberWidth = Math.max(...numbers.map((item) => item.width));
  const maxNumberHeight = Math.max(...numbers.map((item) => item.height));
  const maxContentWidth = Math.max(...contentBlocks.map((item) => item.width));
  const maxContentHeight = Math.max(...contentBlocks.map((item) => item.height));

  const bandHeight = evenCeil(Math.max(
    FAN.minBandHeight,
    iconFootprint + BANNER.padY * 2,
    maxContentHeight + BANNER.padY * 2,
    maxNumberHeight + NUMERAL.bottomPad * 2,
  ));
  const capRadius = roundCoordinate(bandHeight / 2);
  const stackHeight = roundCoordinate(count * bandHeight + (count - 1) * gap);

  // Ensure the steepest top wedge (index 0) comfortably holds its two-digit numeral without crowding the top ray.
  // At y = top + numOffsetY, horizontal width between the top ray and crease is (ridgeStartX + ridgeSlope * stackHeight) * (numOffsetY / stackHeight).
  const topNumOffsetY = Math.max(1, bandHeight - NUMERAL.bottomPad - maxNumberHeight);
  const minWedgeChord = maxNumberWidth + NUMERAL.creaseGap + NUMERAL.rayMargin + 6;
  const requiredRidgeBottom = Math.ceil((minWedgeChord * stackHeight) / topNumOffsetY);
  const ridgeStartX = evenCeil(Math.max(FAN.ridgeStartX, requiredRidgeBottom - Math.floor(FAN.ridgeSlope * stackHeight)));

  const iconSlotWidth = Math.max(capRadius * 2, iconFootprint + BANNER.iconPadRight * 2);
  const bannerBodyWidth = evenCeil(BANNER.padLeft + maxContentWidth + BANNER.textIconGap + iconSlotWidth);

  const apexX = 0;
  const apexY = stackHeight;

  const tiers = levels.map((level, index) => {
    const top = roundCoordinate(index * (bandHeight + gap));
    const bottom = roundCoordinate(top + bandHeight);
    const midY = roundCoordinate((top + bottom) / 2);
    const creaseTopX = roundCoordinate(ridgeStartX + FAN.ridgeSlope * top);
    const creaseBottomX = roundCoordinate(ridgeStartX + FAN.ridgeSlope * bottom);

    const [topUx, topUy] = unitVector(creaseTopX - apexX, top - apexY);
    const [botUx, botUy] = unitVector(creaseBottomX - apexX, bottom - apexY);
    const [midUx, midUy] = unitVector(topUx + botUx, topUy + botUy);
    const tipX = roundCoordinate(apexX + midUx * FAN.apexTrim);
    const tipY = roundCoordinate(apexY + midUy * FAN.apexTrim);

    const number = numbers[index];
    const numberY = roundCoordinate(Math.max(top + 4, bottom - NUMERAL.bottomPad - number.height));
    const creaseAtNumTop = ridgeStartX + FAN.ridgeSlope * numberY;
    const numberRight = roundCoordinate(creaseAtNumTop - NUMERAL.creaseGap);
    const numberLeft = roundCoordinate(numberRight - number.width);
    const rayLimitX = topRayXAt(tipX, tipY, creaseTopX, top, numberY) + NUMERAL.rayMargin;

    if (numberLeft < rayLimitX - 0.5) {
      throw new TextFitError(`Tier ${index + 1}'s numeral does not fit inside its projected fan wedge`);
    }

    const rightEdge = roundCoordinate(creaseBottomX + bannerBodyWidth);
    const capCenterX = roundCoordinate(rightEdge - capRadius);
    const content = contentBlocks[index];
    const textX = roundCoordinate(creaseBottomX + BANNER.padLeft);
    const textY = roundCoordinate(midY - content.height / 2);
    const iconCenterX = roundCoordinate(rightEdge - Math.max(capRadius, iconFootprint / 2 + BANNER.iconPadRight));
    const textMaxRight = iconCenterX - iconFootprint / 2 - BANNER.textIconGap;

    if (textX + content.width > textMaxRight + 0.5) {
      throw new TextFitError(`Level ${index + 1}'s text does not fit inside its horizontal ribbon banner`);
    }

    const wedgePath = `M ${tipX} ${tipY} L ${creaseTopX} ${top} L ${creaseBottomX} ${bottom} Z`;
    const bannerPath = `M ${creaseTopX} ${top} L ${capCenterX} ${top} A ${capRadius} ${capRadius} 0 0 1 ${capCenterX} ${bottom} L ${creaseBottomX} ${bottom} Z`;

    return {
      index,
      top,
      bottom,
      midY,
      creaseTopX,
      creaseBottomX,
      rightEdge,
      wedgePath,
      bannerPath,
      number,
      numberX: numberLeft,
      numberY,
      content,
      textX,
      textY,
      icon: level.icon,
      isTabler: level.icon.startsWith("tabler:"),
      iconCenterX,
      iconCenterY: midY,
    };
  });

  const note = measurePill(label(NOTE.text), { measureText });
  const maxRight = Math.max(...tiers.map((tier) => tier.rightEdge), note.width);
  const noteX = roundCoordinate((maxRight - note.width) / 2);
  const noteY = roundCoordinate(stackHeight + NOTE.gap);
  const bodyHeight = roundCoordinate(noteY + note.height);

  return {
    width: evenCeil(maxRight + padding * 2),
    height: evenCeil(bodyHeight + padding * 2),
    shiftX: roundCoordinate(padding),
    shiftY: roundCoordinate(padding),
    count,
    tiers,
    note,
    noteX,
    noteY,
  };
}

function LayerFaces({ tier, baseColor, theme }) {
  const dark = theme.mode === "dark";
  const wedgeFill = dark
    ? mixHex(baseColor, theme.colors.strong, FOLD.darkWedgeLift)
    : mixHex(baseColor, theme.colors.surface, FOLD.lightWedgeLift);
  const bannerFill = dark
    ? mixHex(baseColor, theme.colors.surface, FOLD.darkBannerShade)
    : mixHex(baseColor, theme.colors.strong, FOLD.lightBannerShade);

  const wedgeInk = textOn(wedgeFill);
  const bannerInk = textOn(bannerFill);
  const wedgeTopStop = mixHex(wedgeFill, theme.colors.surface, FOLD.lightWedgeTopLift);
  const bannerCreaseStop = mixHex(baseColor, theme.colors.strong, FOLD.lightCreaseShade);
  const bannerMuted = readableMutedOn(dark ? [bannerFill] : [bannerFill, bannerCreaseStop], bannerInk);

  const wedgeGradId = scopedId("side-band-wedge", [tier.index, wedgeFill, theme.colors.surface]);
  const bannerGradId = scopedId("side-band-banner", [tier.index, bannerFill, theme.colors.strong]);

  return <g>
    {!dark && <defs>
      <linearGradient id={wedgeGradId} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={wedgeTopStop} />
        <stop offset="1" stopColor={wedgeFill} />
      </linearGradient>
      <linearGradient id={bannerGradId} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={bannerCreaseStop} />
        <stop offset="0.14" stopColor={bannerFill} />
        <stop offset="1" stopColor={bannerFill} />
      </linearGradient>
    </defs>}
    <path d={tier.wedgePath} fill={dark ? wedgeFill : `url(#${wedgeGradId})`} />
    <path d={tier.bannerPath} fill={dark ? bannerFill : `url(#${bannerGradId})`} />
    <TextLines textLines={tier.number} x={tier.numberX} y={tier.numberY} textColor={wedgeInk} />
    {tier.content.kind === "titleBlock"
      ? <TitleBlock titleBlock={tier.content.block} x={tier.textX} y={tier.textY} textColor={bannerInk} mutedColor={bannerMuted} />
      : <TextLines textLines={tier.content.block} x={tier.textX} y={tier.textY} textColor={bannerInk} />}
    {tier.isTabler
      ? <Icon
        icon={tier.icon}
        x={roundCoordinate(tier.iconCenterX - BANNER.iconSize / 2)}
        y={roundCoordinate(tier.iconCenterY - BANNER.iconSize / 2)}
        size={BANNER.iconSize}
        color={bannerInk}
      />
      : <Badge
        icon={tier.icon}
        x={roundCoordinate(tier.iconCenterX - BANNER.logoBadgeDiameter / 2)}
        y={roundCoordinate(tier.iconCenterY - BANNER.logoBadgeDiameter / 2)}
        size={BANNER.logoBadgeSize}
        radius="full"
        borderStyle="none"
        finish="flat"
        depth="flat"
      />}
  </g>;
}

export function ProjectedSideBandsBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const baseFills = options.colors === "palette"
    ? itemColors(layout.count, { colors: "palette", accent, palette: options.palette || colors.palette })
    : rampColors(accent, layout.count, { faintest: FOLD.rampFaintest, theme });

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      {layout.tiers.map((tier) => (
        <LayerFaces key={`tier-${tier.index}`} tier={tier} baseColor={baseFills[tier.index]} theme={theme} />
      ))}
      <Pill pill={layout.note} x={layout.noteX} y={layout.noteY} color={colors.muted} variant="outline" />
    </g>
  </g>;
}
