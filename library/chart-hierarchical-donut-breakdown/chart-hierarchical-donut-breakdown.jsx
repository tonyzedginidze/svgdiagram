import React from "react";
import {
  englishLabels,
  Connector,
  Divider,
  LINE_WIDTHS,
  Marker,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  amountFormatter,
  evenCeil,
  markerExtent,
  measureLines,
  mixHex,
  roundCoordinate,
  sectorPath,
  seriesColors,
  sharesOf,
  shareTexts,
  styleGeometry,
  styleText,
  sumAmounts,
  useTheme,
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// Master and child donut ring proportions and tree-rail spacing.
const DONUT = Object.freeze({
  masterOuter: 68,
  masterInner: 45,
  childOuter: 46,
  childInner: 30,
  topPad: 14,
  railDropGap: 20,
  railToMarkerGap: 18,
  markerToChildGap: 14,
  childToCardGap: 16,
  bottomPad: 10,
});

// Aligned child breakdown cards with color-keyed sub-segment ledgers.
const CARD = Object.freeze({
  width4: 204,
  width5: 176,
  width3: 236,
  colGap: 16,
  padX: 12,
  padY: 11,
  titleGap: 3,
  dividerGap: 9,
  rowHeight: 20,
  swatchRadius: 4,
  swatchGap: 7,
  radius: 10,
  padXOuter: 8,
});

export function layoutHierarchicalDonutBreakdown(parameters, measureText, options = {}, localize = englishLabels) {
  const { totalLabel, unit, groups, segments } = parameters;
  const count = groups.length;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14, typography.title.size),
    lineSpacing: Math.min(18, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const ledgerLabelStyle = { ...TYPE_SCALE.small, size: 11.5, lineSpacing: 15 };
  const ledgerValStyle = { ...TYPE_SCALE.smallStrong, size: 11.5, lineSpacing: 15 };
  const markerR = markerExtent("sm", "ring");

  // 1. Group segments and compute exact totals and shares.
  const byGroup = new Map(groups.map((g) => [g.name, []]));
  for (const seg of segments) {
    byGroup.get(seg.group).push(seg);
  }
  const groupTotals = groups.map((g) => sumAmounts(byGroup.get(g.name).map((s) => s.value)));
  const grandTotal = sumAmounts(segments.map(segment => segment.value));
  const groupShares = sharesOf(groupTotals);
  const groupShareTexts = shareTexts(groupTotals, localize.language);
  const allValues = [grandTotal, ...groupTotals, ...segments.map((s) => s.value)];
  const fmt = amountFormatter(allValues, undefined, localize.language);

  // 2. Column width and horizontal layout.
  const masterTotal = measureLines([fmt(grandTotal)], { style: TYPE_SCALE.title, measureText });
  const masterCaption = wrapLines(unit ? `${totalLabel} (${unit})` : totalLabel, {
    style: TYPE_SCALE.small, maxWidth: DONUT.masterInner * 1.72, wordCap: Infinity, measureText,
  });
  const masterTextHeight = masterTotal.height + masterCaption.height;
  const masterInner = Math.max(DONUT.masterInner, Math.ceil(Math.hypot(
    Math.max(masterTotal.width, masterCaption.width) / 2, masterTextHeight / 2,
  )) + 5);
  const masterOuter = masterInner + DONUT.masterOuter - DONUT.masterInner;

  const childCenter = groupTotals.map((subtotal, index) => {
    const shareLabel = measureLines([groupShareTexts[index]], { style: TYPE_SCALE.bodyStrong, measureText });
    const subtotalLabel = wrapLines(unit ? `${fmt(subtotal)} ${unit}` : fmt(subtotal), {
      style: TYPE_SCALE.small, maxWidth: DONUT.childInner * 1.72, wordCap: Infinity, measureText,
    });
    const height = shareLabel.height + subtotalLabel.height;
    const minRadius = Math.ceil(Math.hypot(Math.max(shareLabel.width, subtotalLabel.width) / 2, height / 2)) + 5;
    return { shareLabel, subtotalLabel, height, minRadius };
  });
  const childInner = Math.max(DONUT.childInner, ...childCenter.map(center => center.minRadius));
  const childOuter = childInner + DONUT.childOuter - DONUT.childInner;
  const rowWidths = segments.map(segment => (
    measureText(segment.label, ledgerLabelStyle) + measureText(fmt(segment.value), ledgerValStyle)
      + CARD.swatchRadius * 2 + CARD.swatchGap + 12
  ));
  const headerWidths = groups.map(group => Math.max(
    wordFitWidth(group.name, titleStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
    wordFitWidth(group.description, descStyle, { maxWidth: 0, wordCap: Infinity, measureText }),
  ));
  const defaultCardWidth = count === 3 ? CARD.width3 : count === 5 ? CARD.width5 : CARD.width4;
  const cardWidth = evenCeil(Math.max(defaultCardWidth, 2 * childOuter, CARD.padX * 2 + Math.max(...rowWidths, ...headerWidths)));
  const colGap = CARD.colGap + geom.spacing * 2;
  const totalRowW = count * cardWidth + (count - 1) * colGap;
  const width = evenCeil(Math.max(totalRowW, masterOuter * 2) + CARD.padXOuter * 2);
  const rowStartX = (width - totalRowW) / 2;
  const masterCx = roundCoordinate(width / 2);

  // 3. Measure child breakdown cards uniformly.
  const textMaxW = cardWidth - CARD.padX * 2;
  const measuredGroups = groups.map((g, index) => {
    const groupSegs = byGroup.get(g.name);
    const subtotal = groupTotals[index];
    const titleBlock = wrapLines(g.name, { style: titleStyle, maxWidth: textMaxW, measureText });
    const descBlock = wrapLines(g.description, { style: descStyle, maxWidth: textMaxW, measureText });
    const segRows = groupSegs.map((s) => ({
      ...s,
      valueText: fmt(s.value),
      labelBlock: measureLines([s.label], { style: ledgerLabelStyle, measureText }),
      valueBlock: measureLines([fmt(s.value)], { style: ledgerValStyle, measureText }),
    }));
    const headerBlockH = titleBlock.height + CARD.titleGap + descBlock.height;
    return {
      index,
      group: g,
      subtotal,
      center: childCenter[index],
      titleBlock,
      descBlock,
      headerBlockH,
      segRows,
    };
  });

  const maxHeaderBlockH = Math.max(...measuredGroups.map(group => group.headerBlockH));
  const maxRows = Math.max(...measuredGroups.map(group => group.segRows.length));
  const uniformCardH = evenCeil(CARD.padY * 2 + maxHeaderBlockH + CARD.dividerGap * 2 + 1 + maxRows * CARD.rowHeight);

  // 4. Vertical layout: master donut -> orthogonal tree bus -> child markers -> child donuts -> breakdown cards.
  const masterCy = evenCeil(DONUT.topPad + masterOuter);
  const railBusY = evenCeil(masterCy + masterOuter + DONUT.railDropGap);
  const childMarkerY = evenCeil(railBusY + DONUT.railToMarkerGap);
  const childCy = evenCeil(childMarkerY + markerR + DONUT.markerToChildGap + childOuter);
  const cardY = evenCeil(childCy + childOuter + DONUT.childToCardGap);
  const height = evenCeil(cardY + uniformCardH + DONUT.bottomPad);

  // 5. Master donut exact proportional slices (clockwise from 12 o'clock).
  let masterCursor = 0;
  const masterSlices = measuredGroups.map((_, index) => {
    const sweep = groupShares[index] * 360;
    const start = masterCursor;
    const end = index === count - 1 ? 360 : Math.min(360, masterCursor + sweep);
    masterCursor = end;
    const pathD = start < end ? sectorPath({
      cx: masterCx,
      cy: masterCy,
      inner: masterInner,
      outer: masterOuter,
      start,
      end,
    }) : null;
    return { index, pathD };
  });

  // 6. Child donuts and orthogonal tree rails.
  const childItems = measuredGroups.map((m, index) => {
    const cardX = roundCoordinate(rowStartX + index * (cardWidth + colGap));
    const cx = roundCoordinate(cardX + cardWidth / 2);

    let subCursor = 0;
    const shares = sharesOf(m.segRows.map(segment => segment.value));
    const slices = m.segRows.map((_, sIdx) => {
      const sweep = shares[sIdx] * 360;
      const start = subCursor;
      const end = sIdx === m.segRows.length - 1 ? 360 : Math.min(360, subCursor + sweep);
      subCursor = end;
      const pathD = start < end ? sectorPath({
        cx,
        cy: childCy,
        inner: childInner,
        outer: childOuter,
        start,
        end,
      }) : null;
      return { index: sIdx, pathD };
    });

    return {
      ...m,
      cx,
      cardX,
      cardY,
      cardHeight: uniformCardH,
      dividerY: roundCoordinate(cardY + CARD.padY + maxHeaderBlockH + CARD.dividerGap),
      ledgerTopY: roundCoordinate(cardY + CARD.padY + maxHeaderBlockH + CARD.dividerGap * 2 + 1),
      slices,
    };
  });

  return {
    width,
    height,
    cardWidth,
    masterCx,
    masterCy,
    masterTotal,
    masterCaption,
    masterTextHeight,
    masterInner,
    masterOuter,
    childInner,
    childOuter,
    masterSlices,
    railBusY,
    childMarkerY,
    childCy,
    markerR,
    childItems,
  };
}

export function HierarchicalDonutBreakdownBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const groupColors = seriesColors(layout.childItems.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const firstChildCx = layout.childItems[0].cx;
  const lastChildCx = layout.childItems[layout.childItems.length - 1].cx;
  const masterTextY = roundCoordinate(layout.masterCy - layout.masterTextHeight / 2);
  const masterStemY1 = roundCoordinate(layout.masterCy + layout.masterOuter + 4);

  return (
    <g className="chart-hierarchical-donut-breakdown">
      {/* Layer 1: Quiet orthogonal tree rails connecting Master Donut to Child Donuts */}
      <g className="donut-hierarchy-rails">
        <Connector
          x1={layout.masterCx}
          y1={masterStemY1}
          x2={layout.masterCx}
          y2={layout.railBusY}
          color={colors.line}
          lineWidth={LINE_WIDTHS.hairline}
        />
        <Connector
          x1={firstChildCx}
          y1={layout.railBusY}
          x2={lastChildCx}
          y2={layout.railBusY}
          color={colors.line}
          lineWidth={LINE_WIDTHS.hairline}
        />
        {layout.childItems.map((child, index) => (
          <g key={`rail-${child.index}`}>
            <Connector
              x1={child.cx}
              y1={layout.railBusY}
              x2={child.cx}
              y2={roundCoordinate(layout.childMarkerY - layout.markerR)}
              color={colors.line}
              lineWidth={LINE_WIDTHS.hairline}
            />
            <Marker
              x={child.cx}
              y={layout.childMarkerY}
              size="sm"
              kind="ring"
              color={groupColors[index]}
              backdrop={colors.surface}
            />
          </g>
        ))}
      </g>

      {/* Layer 2: Master Donut Chart at top-center */}
      <g className="master-donut">
        {!isDark ? (
          <circle
            cx={layout.masterCx}
            cy={roundCoordinate(layout.masterCy + 3)}
            r={layout.masterOuter}
            fill={colors.strong}
            fillOpacity={0.07}
          />
        ) : null}
        {layout.masterSlices.map((slice, index) => slice.pathD && (
          <path
            key={`master-slice-${slice.index}`}
            d={slice.pathD}
            fill={groupColors[index]}
          />
        ))}
        {/* Raised inner center medallion */}
        {!isDark ? (
          <circle
            cx={layout.masterCx}
            cy={roundCoordinate(layout.masterCy + 2)}
            r={layout.masterInner}
            fill={colors.strong}
            fillOpacity={0.1}
          />
        ) : null}
        <circle
          cx={layout.masterCx}
          cy={layout.masterCy}
          r={layout.masterInner}
          fill={colors.surface}
          stroke={colors.edge}
          strokeWidth={LINE_WIDTHS.hairline}
        />
        <TextLines textLines={layout.masterTotal} x={layout.masterCx} y={masterTextY} anchor="middle" textColor={colors.strong} />
        <TextLines textLines={layout.masterCaption} x={layout.masterCx} y={roundCoordinate(masterTextY + layout.masterTotal.height)} anchor="middle" textColor={colors.muted} />
      </g>

      {/* Layer 3: Child Breakdown Donuts + Color-Keyed Breakdown Cards */}
      {layout.childItems.map((child, index) => {
        const baseColor = groupColors[index];
        const titleInk = accentShade(baseColor, theme);
        const segCount = child.segRows.length;
        // Monochromatic tonal ramp per child donut from deep shade -> full accent -> lighter tints.
        const segPalette = child.segRows.map((_, sIdx) => {
          if (sIdx === 0) return mixHex(baseColor, colors.strong, isDark ? 0.12 : 0.14);
          if (sIdx === 1) return baseColor;
          const t = (sIdx - 1) / Math.max(1, segCount - 1);
          return mixHex(baseColor, colors.surface, isDark ? 0.28 + t * 0.26 : 0.34 + t * 0.32);
        });

        const textX = roundCoordinate(child.cardX + CARD.padX);
        const rightEdgeX = roundCoordinate(child.cardX + layout.cardWidth - CARD.padX);
        const titleY = roundCoordinate(child.cardY + CARD.padY);
        const descY = roundCoordinate(titleY + child.titleBlock.height + CARD.titleGap);

        return (
          <g key={`child-${child.index}`} className="child-donut-column">
            {/* Child Donut */}
            {!isDark ? (
              <circle
                cx={child.cx}
                cy={roundCoordinate(layout.childCy + 2)}
                r={layout.childOuter}
                fill={colors.strong}
                fillOpacity={0.06}
              />
            ) : null}
            {child.slices.map((slice, sIdx) => slice.pathD && (
              <path
                key={`child-slice-${sIdx}`}
                d={slice.pathD}
                fill={segPalette[sIdx]}
              />
            ))}
            {!isDark ? (
              <circle
                cx={child.cx}
                cy={roundCoordinate(layout.childCy + 1.5)}
                r={layout.childInner}
                fill={colors.strong}
                fillOpacity={0.09}
              />
            ) : null}
            <circle
              cx={child.cx}
              cy={layout.childCy}
              r={layout.childInner}
              fill={colors.surface}
              stroke={colors.edge}
              strokeWidth={LINE_WIDTHS.hairline}
            />
            <TextLines textLines={child.center.shareLabel} x={child.cx} y={roundCoordinate(layout.childCy - child.center.height / 2)} anchor="middle" textColor={titleInk} />
            <TextLines textLines={child.center.subtotalLabel} x={child.cx} y={roundCoordinate(layout.childCy - child.center.height / 2 + child.center.shareLabel.height)} anchor="middle" textColor={colors.muted} />

            {/* Aligned Breakdown Surface Card */}
            <Surface
              x={child.cardX}
              y={child.cardY}
              width={layout.cardWidth}
              height={child.cardHeight}
              fill={colors.surface}
              border={colors.edge}
              borderWidth={LINE_WIDTHS.hairline}
              radius={CARD.radius}
              lift={false}
              finish="flat"
            />
            <TextLines textLines={child.titleBlock} x={textX} y={titleY} textColor={titleInk} />
            <TextLines textLines={child.descBlock} x={textX} y={descY} textColor={colors.muted} />
            <Divider
              x={textX}
              y={child.dividerY}
              length={roundCoordinate(layout.cardWidth - CARD.padX * 2)}
              color={colors.edge}
            />

            {/* Color-keyed sub-segment breakdown rows */}
            {child.segRows.map((row, sIdx) => {
              const rowTop = roundCoordinate(child.ledgerTopY + sIdx * CARD.rowHeight);
              const rowMidY = roundCoordinate(rowTop + CARD.rowHeight / 2);
              const labelX = roundCoordinate(textX + CARD.swatchRadius * 2 + CARD.swatchGap);
              return (
                <g key={`seg-row-${sIdx}`}>
                  <circle
                    cx={roundCoordinate(textX + CARD.swatchRadius)}
                    cy={rowMidY}
                    r={CARD.swatchRadius}
                    fill={segPalette[sIdx]}
                  />
                  <TextLines
                    textLines={row.labelBlock}
                    x={labelX}
                    y={roundCoordinate(rowMidY - row.labelBlock.height / 2)}
                    textColor={colors.body}
                  />
                  <TextLines
                    textLines={row.valueBlock}
                    x={rightEdgeX}
                    y={roundCoordinate(rowMidY - row.valueBlock.height / 2)}
                    anchor="end"
                    textColor={colors.strong}
                  />
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}
