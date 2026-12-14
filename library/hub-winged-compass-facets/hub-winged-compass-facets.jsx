import React from "react";
import {
  Icon, StyleShape, Surface, TYPE_SCALE, TextFitError, TextLines, evenCeil, itemColors,
  measureLines, mixHex, pointOnCircle, rampColors, roundCoordinate, roundedPolygonPath, scopedId, styleGeometry,
  styleText, textOn, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Central circular compass hub: icon, title, optional description, concentric bezel ring, and radial compass ticks.
const HUB = Object.freeze({
  minRadius: 96,
  stackRatio: 0.34,
  iconSize: 36,
  iconGap: 10,
  descGap: 4,
  bezelInset: 10,
  contentPad: 18,
  textWidth: 148,
  tickCount: 24,
  tickMajorLen: 6,
  tickMinorLen: 3.5,
  shadowOffsetY: 5,
  shadowExpand: 2,
});

// Bilateral arm stack: uniform row pitch across left and right stacks with generous vertical breathing room.
const ARM = Object.freeze({
  minRowHeight: 46,
  minDescRowHeight: 54,
  rowGap: 10,
  spacingGapStep: 2,
  padY: 9,
  titleDescGap: 2,
  radius: 2,
  outerRadius: 4,
});

// Three-facet folded collar: shaded inner neck behind the hub, tinted icon facet, and saturated number facet.
const COLLAR = Object.freeze({
  hubClearance: 18,
  iconFacetWidth: 50,
  iconSize: 22,
  numberFacetWidth: 50,
  numberInset: 8,
  bendFactor: 0.14,
  ellipseYRatio: 0.68,
  neckAnchorRatio: 0.58,
  neckDarkLight: 0.42,
  neckMidLight: 0.16,
  neckDarkMode: 0.55,
  iconFacetTintLight: 0.36,
  iconFacetTintDark: 0.28,
});

// Outer label wings: crisp surface panels extending from the number facet to one continuous bowed outer arc.
const WING = Object.freeze({
  padX: 16,
  minTextWidth: 184,
  maxTextWidth: 256,
  outerBow: 26,
});

// Single-accent ramp from top row to bottom row so the default look stays cohesive without implying categories.
const RAMP = Object.freeze({ faintest: 0.46 });

function ellipseCurveX(y, rx, ry) {
  const ratio = Math.min(0.84, Math.abs(y) / ry);
  return rx * Math.sqrt(1 - ratio * ratio);
}

function outerBowX(y, halfStack, outerEdgeX) {
  if (halfStack <= 0) return outerEdgeX;
  const normalized = Math.min(1, Math.abs(y) / halfStack);
  return outerEdgeX - WING.outerBow * normalized * normalized;
}

export function layoutWingedCompass({ hub, satellites }, measureText, options = {}) {
  const { padding, spacing } = styleGeometry(options);
  const style = styleText(options);
  const rowGap = ARM.rowGap + spacing * ARM.spacingGapStep;


  const hasDescriptions = satellites.some((item) => item.description !== undefined);
  const targetTextWidth = Math.max(
    WING.minTextWidth,
    ...satellites.map((item) => Math.max(
      wordFitWidth(item.title, style.title, { maxWidth: WING.minTextWidth, wordCap: Infinity, measureText }),
      item.description
        ? wordFitWidth(item.description, TYPE_SCALE.small, { maxWidth: WING.minTextWidth, wordCap: Infinity, measureText })
        : 0,
    )),
  );
  const wrapWidth = Math.min(Math.max(targetTextWidth, WING.minTextWidth), Math.max(WING.maxTextWidth, targetTextWidth));

  const measuredSatellites = satellites.map((item, index) => {
    const numberText = String(index + 1).padStart(2, "0");
    const numberBlock = measureLines([numberText], { style: style.title, measureText });
    const titleBlock = wrapLines(item.title, { maxWidth: wrapWidth, wordCap: Infinity, style: style.title, measureText });
    const descBlock = item.description
      ? wrapLines(item.description, { maxWidth: wrapWidth, wordCap: Infinity, style: TYPE_SCALE.small, measureText })
      : null;
    const textHeight = titleBlock.height + (descBlock ? ARM.titleDescGap + descBlock.height : 0);
    const textWidth = Math.max(titleBlock.width, descBlock ? descBlock.width : 0);
    return { index, item, numberBlock, titleBlock, descBlock, textHeight, textWidth };
  });

  const maxNumberWidth = Math.max(...measuredSatellites.map((entry) => entry.numberBlock.width));
  const numberFacetWidth = evenCeil(Math.max(COLLAR.numberFacetWidth, maxNumberWidth + COLLAR.numberInset * 2));
  const maxContentHeight = Math.max(...measuredSatellites.map((entry) => entry.textHeight));
  const maxNumberHeight = Math.max(...measuredSatellites.map((entry) => entry.numberBlock.height));
  const rowHeight = evenCeil(Math.max(
    hasDescriptions ? ARM.minDescRowHeight : ARM.minRowHeight,
    maxContentHeight + ARM.padY * 2,
    maxNumberHeight + ARM.padY * 2,
  ));
  const pitch = rowHeight + rowGap;

  const leftEntries = measuredSatellites.filter((_, index) => index % 2 === 0);
  const rightEntries = measuredSatellites.filter((_, index) => index % 2 === 1);
  const maxRows = Math.max(leftEntries.length, rightEntries.length);
  const stackHeight = maxRows * rowHeight + (maxRows - 1) * rowGap;
  const halfStack = stackHeight / 2;

  // Measure hub content and derive hub radius so the circular bezel frames it cleanly.
  const hubWrapWidth = Math.max(
    HUB.textWidth,
    wordFitWidth(hub.title, style.title, { maxWidth: HUB.textWidth, wordCap: Infinity, measureText }),
    hub.description ? wordFitWidth(hub.description, TYPE_SCALE.small, { maxWidth: HUB.textWidth, wordCap: Infinity, measureText }) : 0,
  );
  const hubTitleBlock = wrapLines(hub.title, { maxWidth: hubWrapWidth, wordCap: Infinity, style: style.title, measureText });
  const hubDescBlock = hub.description
    ? wrapLines(hub.description, { maxWidth: hubWrapWidth, wordCap: Infinity, style: TYPE_SCALE.small, measureText })
    : null;
  const hubContentHeight = HUB.iconSize + HUB.iconGap + hubTitleBlock.height + (hubDescBlock ? HUB.descGap + hubDescBlock.height : 0);
  const hubContentWidth = Math.max(HUB.iconSize, hubTitleBlock.width, hubDescBlock ? hubDescBlock.width : 0);
  const minInnerRadius = Math.hypot(hubContentWidth / 2, hubContentHeight / 2) + HUB.contentPad;
  const hubRadius = evenCeil(Math.max(HUB.minRadius, stackHeight * HUB.stackRatio, minInnerRadius + HUB.bezelInset));

  const collarRx = hubRadius + COLLAR.hubClearance + COLLAR.iconFacetWidth;
  const collarRy = Math.max(stackHeight * COLLAR.ellipseYRatio, hubRadius * 1.35);

  const maxWingTextWidth = Math.max(...measuredSatellites.map((entry) => entry.textWidth));

  // Build arm geometry for one side (dir = -1 left, +1 right) and compute required outer arc radius.
  function buildSideRaw(entries, dir) {
    const sideCount = entries.length;
    return entries.map((entry, rowIndex) => {
      const cy = roundCoordinate((rowIndex - (sideCount - 1) / 2) * pitch);
      const top = roundCoordinate(cy - rowHeight / 2);
      const bottom = roundCoordinate(cy + rowHeight / 2);

      // Crease between icon facet and number facet follows the concentric ellipse around the hub.
      const creaseTopX = roundCoordinate(ellipseCurveX(top, collarRx, collarRy));
      const creaseBotX = roundCoordinate(ellipseCurveX(bottom, collarRx, collarRy));

      // Icon facet sits inward from the crease and bends gently toward the hub center.
      const bendY = roundCoordinate(-cy * COLLAR.bendFactor);
      const iconTopX = roundCoordinate(creaseTopX - COLLAR.iconFacetWidth);
      const iconBotX = roundCoordinate(creaseBotX - COLLAR.iconFacetWidth);
      const iconTopY = roundCoordinate(top + bendY);
      const iconBotY = roundCoordinate(bottom + bendY);

      // Number facet extends outward from the crease by numberFacetWidth.
      const numTopX = roundCoordinate(creaseTopX + numberFacetWidth);
      const numBotX = roundCoordinate(creaseBotX + numberFacetWidth);

      const innerSafeX = Math.max(numTopX, numBotX) + WING.padX;
      const bowPenalty = WING.outerBow * Math.pow(Math.min(1, Math.max(Math.abs(top), Math.abs(bottom)) / Math.max(1, halfStack)), 2);
      const requiredOuterEdge = innerSafeX + maxWingTextWidth + WING.padX + bowPenalty;

      return {
        ...entry,
        dir,
        rowIndex,
        cy,
        top,
        bottom,
        creaseTopX,
        creaseBotX,
        iconTopX,
        iconBotX,
        iconTopY,
        iconBotY,
        numTopX,
        numBotX,
        innerSafeX,
        requiredOuterEdge,
      };
    });
  }

  const rawLeft = buildSideRaw(leftEntries, -1);
  const rawRight = buildSideRaw(rightEntries, 1);
  const allRaw = [...rawLeft, ...rawRight];
  const outerEdgeX = evenCeil(Math.max(...allRaw.map((arm) => arm.requiredOuterEdge)));

  const arms = allRaw.map((arm) => {
    const { dir, top, bottom, cy, creaseTopX, creaseBotX, iconTopX, iconBotX, iconTopY, iconBotY, numTopX, numBotX } = arm;
    const wingTopX = roundCoordinate(outerBowX(top, halfStack, outerEdgeX));
    const wingBotX = roundCoordinate(outerBowX(bottom, halfStack, outerEdgeX));

    // Inner back-fold neck runs from the icon facet's inner edge straight into the hub behind the circular disc.
    const neckAnchorX = roundCoordinate(hubRadius * COLLAR.neckAnchorRatio);
    const neckAnchorTopY = roundCoordinate(Math.max(-hubRadius * 0.72, Math.min(hubRadius * 0.72, iconTopY * 0.65)));
    const neckAnchorBotY = roundCoordinate(Math.max(-hubRadius * 0.72, Math.min(hubRadius * 0.72, iconBotY * 0.65)));

    const neckPoints = dir === 1
      ? [[neckAnchorX, neckAnchorTopY], [iconTopX, iconTopY], [iconBotX, iconBotY], [neckAnchorX, neckAnchorBotY]]
      : [[-iconTopX, iconTopY], [-neckAnchorX, neckAnchorTopY], [-neckAnchorX, neckAnchorBotY], [-iconBotX, iconBotY]];

    const iconFacetPoints = dir === 1
      ? [[iconTopX, iconTopY], [creaseTopX, top], [creaseBotX, bottom], [iconBotX, iconBotY]]
      : [[-creaseTopX, top], [-iconTopX, iconTopY], [-iconBotX, iconBotY], [-creaseBotX, bottom]];

    const numberFacetPoints = dir === 1
      ? [[creaseTopX, top], [numTopX, top], [numBotX, bottom], [creaseBotX, bottom]]
      : [[-numTopX, top], [-creaseTopX, top], [-creaseBotX, bottom], [-numBotX, bottom]];

    const wingPoints = dir === 1
      ? [[numTopX, top], [wingTopX, top], [wingBotX, bottom], [numBotX, bottom]]
      : [[-wingTopX, top], [-numTopX, top], [-numBotX, bottom], [-wingBotX, bottom]];

    const iconCenterX = roundCoordinate(dir * ((iconTopX + iconBotX + creaseTopX + creaseBotX) / 4));
    const iconCenterY = roundCoordinate((iconTopY + iconBotY + top + bottom) / 4);
    const numberCenterX = roundCoordinate(dir * ((creaseTopX + creaseBotX + numTopX + numBotX) / 4));

    const outerSafeX = Math.min(wingTopX, wingBotX) - WING.padX;
    const availableTextWidth = outerSafeX - arm.innerSafeX;
    if (arm.textWidth > availableTextWidth + 0.5) {
      throw new TextFitError(`Satellite ${arm.index + 1}'s text does not fit inside its wing`);
    }

    const textAnchor = dir === 1 ? "start" : "end";
    const textX = roundCoordinate(dir === 1 ? arm.innerSafeX : -arm.innerSafeX);
    const titleY = roundCoordinate(cy - arm.textHeight / 2);
    const descY = arm.descBlock ? roundCoordinate(titleY + arm.titleBlock.height + ARM.titleDescGap) : null;

    return {
      index: arm.index,
      rowIndex: arm.rowIndex,
      dir,
      item: arm.item,
      neckPoints,
      iconFacetPoints,
      numberFacetPoints,
      wingPoints,
      iconX: roundCoordinate(iconCenterX - COLLAR.iconSize / 2),
      iconY: roundCoordinate(iconCenterY - COLLAR.iconSize / 2),
      numberBlock: arm.numberBlock,
      numberX: numberCenterX,
      numberY: roundCoordinate(cy - arm.numberBlock.height / 2),
      titleBlock: arm.titleBlock,
      descBlock: arm.descBlock,
      textAnchor,
      textX,
      titleY,
      descY,
    };
  });

  // Hub vertical layout centered at (0, 0).
  const hubTopY = roundCoordinate(-hubContentHeight / 2);
  const hubIconX = roundCoordinate(-HUB.iconSize / 2);
  const hubIconY = hubTopY;
  const hubTitleY = roundCoordinate(hubIconY + HUB.iconSize + HUB.iconGap);
  const hubDescY = hubDescBlock ? roundCoordinate(hubTitleY + hubTitleBlock.height + HUB.descGap) : null;

  // Radial compass ticks around the hub bezel.
  const bezelRadius = hubRadius - HUB.bezelInset;
  const ticks = Array.from({ length: HUB.tickCount }, (_, index) => {
    const angle = (360 / HUB.tickCount) * index;
    const major = index % 6 === 0;
    const [x1, y1] = pointOnCircle({ cx: 0, cy: 0, radius: bezelRadius, angle });
    const [x2, y2] = pointOnCircle({ cx: 0, cy: 0, radius: bezelRadius - (major ? HUB.tickMajorLen : HUB.tickMinorLen), angle });
    return { index, major, x1, y1, x2, y2 };
  });

  const maxExtentY = Math.max(halfStack, hubRadius + HUB.shadowOffsetY + HUB.shadowExpand);
  const width = evenCeil(outerEdgeX * 2 + padding * 2);
  const height = evenCeil(maxExtentY * 2 + padding * 2);

  return {
    width,
    height,
    cx: roundCoordinate(width / 2),
    cy: roundCoordinate(height / 2),
    rowCount: maxRows,
    hub: {
      data: hub,
      radius: hubRadius,
      bezelRadius,
      iconX: hubIconX,
      iconY: hubIconY,
      titleBlock: hubTitleBlock,
      titleY: hubTitleY,
      descBlock: hubDescBlock,
      descY: hubDescY,
      ticks,
    },
    arms,
  };
}

function BackFoldNeck({ points, fill, dir, theme }) {
  const path = roundedPolygonPath(points, ARM.radius);
  if (theme.mode === "dark") {
    return <path d={path} fill={mixHex(fill, theme.colors.soft, COLLAR.neckDarkMode)} />;
  }
  const darkAnchor = theme.colors.strong;
  const innerStop = mixHex(fill, darkAnchor, COLLAR.neckDarkLight);
  const outerStop = mixHex(fill, darkAnchor, COLLAR.neckMidLight);
  const gradId = scopedId("compass-neck", [dir, fill, darkAnchor]);
  return <g>
    <defs>
      <linearGradient id={gradId} x1={dir === 1 ? "0" : "1"} y1="0" x2={dir === 1 ? "1" : "0"} y2="0">
        <stop offset="0" stopColor={innerStop} />
        <stop offset="1" stopColor={outerStop} />
      </linearGradient>
    </defs>
    <path d={path} fill={`url(#${gradId})`} />
  </g>;
}

export function WingedCompassBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const rowFills = options.colors === "palette"
    ? itemColors(layout.rowCount, { colors: "palette", accent, palette: options.palette || colors.palette })
    : layout.rowCount >= 2
      ? rampColors(accent, layout.rowCount, { faintest: RAMP.faintest, theme })
      : [accent];

  const geometry = styleGeometry(options);
  const facetTreatment = { ...geometry, options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const wingTreatment = { ...geometry, options: { ...options, cardFill: "solid", borderWeight: "fine", shadow: "none" } };

  const { hub } = layout;

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.cx} ${layout.cy})`}>
      {/* 1. Shaded inner back-fold necks behind the central hub */}
      {layout.arms.map((arm) => (
        <BackFoldNeck key={`neck-${arm.index}`} points={arm.neckPoints} fill={rowFills[arm.rowIndex]} dir={arm.dir} theme={theme} />
      ))}

      {/* 2. Label wings, tinted icon facets, and saturated number facets */}
      {layout.arms.map((arm) => {
        const rowFill = rowFills[arm.rowIndex];
        const iconBg = mixHex(rowFill, colors.surface, theme.mode === "dark" ? COLLAR.iconFacetTintDark : COLLAR.iconFacetTintLight);
        const iconColor = arm.item.icon.startsWith("thesvg-color:") ? undefined : textOn(iconBg);
        const numberColor = textOn(rowFill);
        return <g key={`arm-${arm.index}`}>
          <StyleShape points={arm.wingPoints} color={colors.surface} treatment={wingTreatment} radius={ARM.outerRadius}>
            <TextLines textLines={arm.titleBlock} x={arm.textX} y={arm.titleY} anchor={arm.textAnchor} color={colors.strong} />
            {arm.descBlock && (
              <TextLines textLines={arm.descBlock} x={arm.textX} y={arm.descY} anchor={arm.textAnchor} color={colors.muted} />
            )}
          </StyleShape>
          <StyleShape points={arm.iconFacetPoints} color={iconBg} treatment={facetTreatment} radius={ARM.radius} light="upright">
            <Icon icon={arm.item.icon} x={arm.iconX} y={arm.iconY} size={COLLAR.iconSize} color={iconColor} />
          </StyleShape>
          <StyleShape points={arm.numberFacetPoints} color={rowFill} treatment={facetTreatment} radius={ARM.radius} light="upright">
            <TextLines textLines={arm.numberBlock} x={arm.numberX} y={arm.numberY} anchor="middle" color={numberColor} />
          </StyleShape>
        </g>;
      })}

      {/* 3. Sculpted central compass medallion painted over the tucked-in ribbon necks */}
      {theme.mode !== "dark" && (
        <circle
          cx={0}
          cy={HUB.shadowOffsetY}
          r={hub.radius + HUB.shadowExpand}
          fill={colors.strong}
          fillOpacity={0.07}
        />
      )}
      <circle
        cx={0}
        cy={0}
        r={hub.radius}
        fill={colors.surface}
        stroke={colors.edge}
        strokeWidth={1.5}
      />
      <circle
        cx={0}
        cy={0}
        r={hub.bezelRadius}
        fill="none"
        stroke={colors.line}
        strokeWidth={1}
        strokeOpacity={0.65}
      />
      {hub.ticks.map((tick) => (
        <line
          key={`tick-${tick.index}`}
          x1={tick.x1}
          y1={tick.y1}
          x2={tick.x2}
          y2={tick.y2}
          stroke={tick.major ? accent : colors.line}
          strokeWidth={tick.major ? 1.8 : 1}
          strokeLinecap="round"
          strokeOpacity={tick.major ? 0.85 : 0.6}
        />
      ))}
      <Icon
        icon={hub.data.icon}
        x={hub.iconX}
        y={hub.iconY}
        size={HUB.iconSize}
        color={hub.data.icon.startsWith("thesvg-color:") ? undefined : accent}
      />
      <TextLines textLines={hub.titleBlock} x={0} y={hub.titleY} anchor="middle" color={colors.strong} />
      {hub.descBlock && (
        <TextLines textLines={hub.descBlock} x={0} y={hub.descY} anchor="middle" color={colors.muted} />
      )}
    </g>
  </g>;
}
