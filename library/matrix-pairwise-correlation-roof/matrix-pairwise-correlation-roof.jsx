import React from "react";
import {
  englishLabels,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  centeredBaseline,
  evenCeil,
  mixHex,
  roundCoordinate,
  roundedPolygonPath,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// Horizontal factor lanes and 45-degree triangular roof matrix geometry.
const MATRIX = Object.freeze({
  minRowHeight: 74,
  minLaneWidth: 238,
  maxLaneWidth: 292,
  lanePadLeft: 14,
  lanePadRight: 16,
  lanePadY: 10,
  badgeW: 24,
  badgeGap: 10,
  titleGap: 3,
  gutter: 8,
  chassisPad: 5,
  chassisCornerR: 16,
  laneCornerR: 11,
  diamondCornerR: 11,
  topPad: 8,
  bottomPad: 10,
});

// Right-side relationship key stack.
const LEGEND = Object.freeze({
  gapFromRoof: 32,
  width: 248,
  padX: 14,
  padY: 10,
  swatchHalf: 11,
  swatchGap: 12,
  titleGap: 3,
  cardGap: 10,
  radius: 10,
  noteGap: 10,
});

function diamondPoints(cx, cy, halfDiag) {
  return [
    [roundCoordinate(cx), roundCoordinate(cy - halfDiag)],
    [roundCoordinate(cx + halfDiag), roundCoordinate(cy)],
    [roundCoordinate(cx), roundCoordinate(cy + halfDiag)],
    [roundCoordinate(cx - halfDiag), roundCoordinate(cy)],
  ];
}

export function layoutPairwiseCorrelationRoof(parameters, measureText, options = {}, localize = englishLabels) {
  const { characteristics, codes, correlations } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const count = characteristics.length;

  const rowTitleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14.5, typography.title.size),
    lineSpacing: Math.min(19, typography.title.lineSpacing),
  };
  const rowDescStyle = TYPE_SCALE.small;
  const keyTitleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(13.5, typography.title.size),
    lineSpacing: Math.min(18, typography.title.lineSpacing),
  };
  const keyDescStyle = TYPE_SCALE.small;
  const noteStyle = TYPE_SCALE.small;

  // 1. Measure horizontal factor lanes to derive shared lane width and row pitch.
  const laneChrome = MATRIX.lanePadLeft + MATRIX.badgeW + MATRIX.badgeGap + MATRIX.lanePadRight;
  const naturalLaneW = Math.max(
    MATRIX.minLaneWidth,
    ...characteristics.map((c) => {
      const nameW = measureText(c.name, rowTitleStyle);
      const descW = c.description ? measureText(c.description, rowDescStyle) * 0.65 : 0;
      return Math.ceil(laneChrome + Math.max(nameW, descW) + 12);
    }),
  );
  const laneWidth = evenCeil(Math.min(MATRIX.maxLaneWidth, naturalLaneW));
  const laneTextW = laneWidth - laneChrome;

  const measuredRows = characteristics.map((c, index) => {
    const nameBlock = wrapLines(c.name, { style: rowTitleStyle, maxWidth: laneTextW, measureText });
    const descBlock = c.description ? wrapLines(c.description, { style: rowDescStyle, maxWidth: laneTextW, measureText }) : null;
    const contentH = nameBlock.height + (descBlock ? MATRIX.titleGap + descBlock.height : 0);
    const neededH = evenCeil(contentH + MATRIX.lanePadY * 2 + MATRIX.gutter);
    return {
      index,
      rowCode: String(index + 1).padStart(2, "0"),
      item: c,
      nameBlock,
      descBlock,
      contentH,
      neededH,
    };
  });

  const rowPitch = evenCeil(Math.max(MATRIX.minRowHeight, ...measuredRows.map((r) => r.neededH)));
  const matrixH = rowPitch * count;
  const roofDepth = roundCoordinate((count / 2) * rowPitch);

  // 2. Measure right-side relationship key cards.
  const keyTextW = LEGEND.width - LEGEND.padX * 2 - LEGEND.swatchHalf * 2 - LEGEND.swatchGap;
  const measuredKeys = codes.map((entry, index) => {
    const labelBlock = wrapLines(entry.label, { style: keyTitleStyle, maxWidth: keyTextW, measureText });
    const descBlock = wrapLines(entry.description, { style: keyDescStyle, maxWidth: keyTextW, measureText });
    const cardHeight = evenCeil(LEGEND.padY * 2 + labelBlock.height + LEGEND.titleGap + descBlock.height);
    return {
      index,
      entry,
      labelBlock,
      descBlock,
      cardHeight,
    };
  });

  const noteBlock = wrapLines(localize("Open diamond = no supplied relationship"), {
    style: noteStyle,
    maxWidth: LEGEND.width,
    measureText,
  });

  const cardGap = LEGEND.cardGap + geom.spacing * 2;
  const legendCardsH =
    measuredKeys.reduce((sum, k) => sum + k.cardHeight, 0) + cardGap * Math.max(0, measuredKeys.length - 1);
  const legendTotalH = legendCardsH + LEGEND.noteGap + noteBlock.height;

  // 3. Horizontal & vertical assembly.
  const bodyH = Math.max(matrixH + MATRIX.chassisPad * 2, legendTotalH);
  const height = evenCeil(MATRIX.topPad + bodyH + MATRIX.bottomPad);

  const matrixTopY = roundCoordinate(MATRIX.topPad + (bodyH - matrixH) / 2);
  const laneLeftX = roundCoordinate(2 + MATRIX.chassisPad);
  const roofBaseX = roundCoordinate(laneLeftX + laneWidth);
  const apexX = roundCoordinate(roofBaseX + roofDepth);
  const apexY = roundCoordinate(matrixTopY + matrixH / 2);

  const legendX = evenCeil(apexX + MATRIX.chassisPad + LEGEND.gapFromRoof + geom.spacing * 4);
  const width = evenCeil(legendX + LEGEND.width + 2);

  // Outer monolithic chassis framing all lanes and the 45-degree roof cleanly.
  const pad = MATRIX.chassisPad;
  const diagPad = roundCoordinate(pad * Math.SQRT2);
  const chassisPath = roundedPolygonPath(
    [
      [laneLeftX - pad, matrixTopY - pad],
      [roofBaseX + pad * 0.42, matrixTopY - pad],
      [apexX + diagPad, apexY],
      [roofBaseX + pad * 0.42, matrixTopY + matrixH + pad],
      [laneLeftX - pad, matrixTopY + matrixH + pad],
    ],
    MATRIX.chassisCornerR,
  );

  // 4. Build inset rounded-chevron horizontal factor lanes.
  const halfGutter = MATRIX.gutter / 2;
  const diagInset = halfGutter * Math.SQRT2;
  const rows = measuredRows.map((r) => {
    const yTop = roundCoordinate(matrixTopY + r.index * rowPitch);
    const yBot = roundCoordinate(yTop + rowPitch);
    const yMid = roundCoordinate((yTop + yBot) / 2);

    const innerTop = roundCoordinate(yTop + halfGutter);
    const innerBot = roundCoordinate(yBot - halfGutter);
    const bevelReach = roundCoordinate((innerBot - innerTop) / 2);
    const chevronRightX = roundCoordinate(roofBaseX - halfGutter * 0.4);
    const chevronTipX = roundCoordinate(chevronRightX + bevelReach);

    const lanePath = roundedPolygonPath(
      [
        [laneLeftX, innerTop],
        [chevronRightX, innerTop],
        [chevronTipX, yMid],
        [chevronRightX, innerBot],
        [laneLeftX, innerBot],
      ],
      MATRIX.laneCornerR,
    );

    const contentTopY = roundCoordinate(yMid - r.contentH / 2);
    return {
      ...r,
      yTop,
      yBot,
      yMid,
      lanePath,
      badgeX: roundCoordinate(laneLeftX + MATRIX.lanePadLeft),
      textX: roundCoordinate(laneLeftX + MATRIX.lanePadLeft + MATRIX.badgeW + MATRIX.badgeGap),
      nameY: contentTopY,
      descY: roundCoordinate(contentTopY + r.nameBlock.height + MATRIX.titleGap),
    };
  });

  // 5. Build pairwise 45-degree diamond cells for every unordered pair (i, j) with i < j.
  const nameToIndex = new Map(characteristics.map((c, idx) => [c.name, idx]));
  const codeToIndex = new Map(codes.map((c, idx) => [c.code, idx]));
  const pairToCode = new Map();
  for (const corr of correlations) {
    const a = nameToIndex.get(corr.from);
    const b = nameToIndex.get(corr.to);
    const key = a < b ? `${a}:${b}` : `${b}:${a}`;
    pairToCode.set(key, corr.code);
  }

  const diamondHalfDiag = roundCoordinate(rowPitch / 2 - diagInset);
  const cells = [];
  for (let i = 0; i < count; i += 1) {
    for (let j = i + 1; j < count; j += 1) {
      const cx = roundCoordinate(roofBaseX + ((j - i) / 2) * rowPitch);
      const cy = roundCoordinate(matrixTopY + ((i + j + 1) / 2) * rowPitch);
      const code = pairToCode.get(`${i}:${j}`) ?? null;
      const codeIndex = code !== null ? codeToIndex.get(code) : null;
      const pts = diamondPoints(cx, cy, diamondHalfDiag);
      const path = roundedPolygonPath(pts, Math.min(MATRIX.diamondCornerR, diamondHalfDiag * 0.42));
      const innerPts = diamondPoints(cx, cy, Math.max(4, diamondHalfDiag - 1.5));
      const rimPath = roundedPolygonPath(innerPts, Math.max(2, Math.min(MATRIX.diamondCornerR - 1, diamondHalfDiag * 0.38)));

      cells.push({
        key: `${i}-${j}`,
        i,
        j,
        cx,
        cy,
        code,
        codeIndex,
        halfDiag: diamondHalfDiag,
        path,
        rimPath,
      });
    }
  }

  // 6. Position right-side relationship key cards vertically centered against the matrix.
  const legendStartY = roundCoordinate(MATRIX.topPad + (bodyH - legendTotalH) / 2);
  let cursorY = legendStartY;
  const legendItems = measuredKeys.map((k) => {
    const y = roundCoordinate(cursorY);
    cursorY += k.cardHeight + cardGap;
    const swatchCx = roundCoordinate(legendX + LEGEND.padX + LEGEND.swatchHalf);
    const swatchCy = roundCoordinate(y + k.cardHeight / 2);
    const swatchPath = roundedPolygonPath(diamondPoints(swatchCx, swatchCy, LEGEND.swatchHalf), 4);
    const textX = roundCoordinate(legendX + LEGEND.padX + LEGEND.swatchHalf * 2 + LEGEND.swatchGap);
    const labelY = roundCoordinate(y + LEGEND.padY);
    const descY = roundCoordinate(labelY + k.labelBlock.height + LEGEND.titleGap);
    return {
      ...k,
      x: legendX,
      y,
      width: LEGEND.width,
      height: k.cardHeight,
      swatchCx,
      swatchCy,
      swatchPath,
      textX,
      labelY,
      descY,
    };
  });

  const noteY = roundCoordinate(cursorY - cardGap + LEGEND.noteGap);

  return {
    width,
    height,
    chassisPath,
    rows,
    cells,
    legendItems,
    legendX,
    noteBlock,
    noteY,
  };
}

export function PairwiseCorrelationRoofBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const keyColors = seriesColors(layout.legendItems.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  const chassisFill = isDark ? mixHex(colors.edge, colors.surface, 0.35) : mixHex(colors.edge, colors.line, 0.32);
  const chassisStroke = isDark ? colors.line : mixHex(colors.line, colors.edge, 0.25);

  return (
    <g className="matrix-pairwise-correlation-roof">
      <defs>
        {layout.cells.map((cell) => {
          if (cell.codeIndex === null) return null;
          const color = keyColors[cell.codeIndex];
          const gradId = scopedId("pcr-cell", [cell.key, color, cell.cx, cell.cy, isDark ? 1 : 0]);
          const lit = mixHex(color, "#ffffff", isDark ? 0.1 : 0.18);
          const deep = mixHex(color, colors.strong, isDark ? 0.22 : 0.12);
          return (
            <linearGradient
              key={`cg-${cell.key}`}
              id={gradId}
              x1={cell.cx}
              y1={roundCoordinate(cell.cy - cell.halfDiag)}
              x2={cell.cx}
              y2={roundCoordinate(cell.cy + cell.halfDiag)}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={lit} />
              <stop offset="55%" stopColor={color} />
              <stop offset="100%" stopColor={deep} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Layer 1: Unified rounded-arrow chassis framing horizontal lanes and 45-degree roof */}
      <path
        d={layout.chassisPath}
        fill={chassisFill}
        stroke={chassisStroke}
        strokeWidth={LINE_WIDTHS.hairline}
        className="roof-matrix-chassis"
      />

      {/* Layer 2: Horizontal rounded-chevron factor lanes */}
      {layout.rows.map((row) => (
        <g key={`row-${row.index}`} className="roof-factor-lane">
          <path
            d={row.lanePath}
            fill={colors.surface}
            stroke={colors.edge}
            strokeWidth={LINE_WIDTHS.hairline}
          />
          <rect
            x={row.badgeX}
            y={roundCoordinate(row.yMid - 10)}
            width={MATRIX.badgeW}
            height={20}
            rx={6}
            fill={colors.soft}
            stroke={colors.edge}
            strokeWidth={LINE_WIDTHS.hairline}
          />
          <text
            x={roundCoordinate(row.badgeX + MATRIX.badgeW / 2)}
            y={centeredBaseline(row.yMid - 6, { size: 10.5, lineSpacing: 12 })}
            textAnchor="middle"
            fontSize={10.5}
            fontWeight={FONT_WEIGHTS.bold}
            fill={colors.muted}
          >
            {row.rowCode}
          </text>
          <TextLines
            textLines={row.nameBlock}
            x={row.textX}
            y={row.nameY}
            textColor={colors.strong}
          />
          {row.descBlock ? (
            <TextLines
              textLines={row.descBlock}
              x={row.textX}
              y={row.descY}
              textColor={colors.muted}
            />
          ) : null}
        </g>
      ))}

      {/* Layer 3: 45-degree triangular roof of pairwise rounded-diamond intersection cells */}
      {layout.cells.map((cell) => {
        const hasCode = cell.codeIndex !== null;
        if (!hasCode) {
          return (
            <g key={`cell-${cell.key}`} className="roof-diamond-empty">
              <path
                d={cell.path}
                fill={colors.surface}
                stroke={colors.edge}
                strokeWidth={LINE_WIDTHS.hairline}
              />
            </g>
          );
        }
        const color = keyColors[cell.codeIndex];
        const gradId = scopedId("pcr-cell", [cell.key, color, cell.cx, cell.cy, isDark ? 1 : 0]);
        const ink = textOn(color);
        const rimColor = mixHex(color, "#ffffff", isDark ? 0.2 : 0.45);
        return (
          <g key={`cell-${cell.key}`} className="roof-diamond-coded">
            <path d={cell.path} fill={`url(#${gradId})`} />
            <path
              d={cell.rimPath}
              fill="none"
              stroke={rimColor}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeOpacity={0.35}
            />
            <text
              x={cell.cx}
              y={centeredBaseline(cell.cy - 8, { size: 14, lineSpacing: 16 })}
              textAnchor="middle"
              fontSize={14}
              fontWeight={FONT_WEIGHTS.bold}
              fill={ink}
            >
              {cell.code}
            </text>
          </g>
        );
      })}

      {/* Layer 4: Right-side coded relationship key cards */}
      {layout.legendItems.map((item) => {
        const color = keyColors[item.index];
        const ink = textOn(color);
        return (
          <g key={`key-${item.index}`} className="roof-legend-card">
            <Surface
              x={item.x}
              y={item.y}
              width={item.width}
              height={item.height}
              fill={colors.surface}
              border={colors.edge}
              borderWidth={LINE_WIDTHS.hairline}
              radius={LEGEND.radius}
              lift={false}
              finish="flat"
            />
            <path d={item.swatchPath} fill={color} />
            <text
              x={item.swatchCx}
              y={centeredBaseline(item.swatchCy - 6, { size: 10.5, lineSpacing: 12 })}
              textAnchor="middle"
              fontSize={10.5}
              fontWeight={FONT_WEIGHTS.bold}
              fill={ink}
            >
              {item.entry.code}
            </text>
            <TextLines
              textLines={item.labelBlock}
              x={item.textX}
              y={item.labelY}
              textColor={accentShade(color, theme)}
            />
            <TextLines
              textLines={item.descBlock}
              x={item.textX}
              y={item.descY}
              textColor={colors.body}
            />
          </g>
        );
      })}

      {/* Explicit open-cell key note */}
      <TextLines
        textLines={layout.noteBlock}
        x={roundCoordinate(layout.legendX + LEGEND.width / 2)}
        y={layout.noteY}
        anchor="middle"
        textColor={colors.muted}
      />
    </g>
  );
}
