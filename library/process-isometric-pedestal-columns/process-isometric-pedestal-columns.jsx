import React from "react";
import {
  englishLabels,
  AmountLabel, Badge, Connector, LINE_WIDTHS, SolidShadow, StyleSolid, TYPE_SCALE, TextFitError,
  TextLines, TitleBlock, accentTint, amountFormatter, badgeDimensions, boxFaces, castShadow,
  contactShadow, evenCeil, flatFaceTransform, isometricProjection, itemColors, measureAmountLabel,
  mixHex, rampColors, roundCoordinate, scopedId, styleGeometry, styleText, useTheme, wordFitWidth, wrapLines,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Isometric pedestal block footprint, height scale, and column pitch.
const PEDESTAL = Object.freeze({
  side: 72,
  defaultHeight: 34,
  maxScaledHeight: 74,
  minScaledHeight: 14,
  gap: 24,
  columnGap: 20,
});

// Vertical tinted light column content spacing above each pedestal.
const RISER = Object.freeze({
  topPad: 16,
  badgeGap: 12,
  valueGap: 8,
  bottomPad: 18,
  textPadX: 12,
  radius: 10,
});

// Outer canvas margins.
const FRAME = Object.freeze({
  padX: 18,
  padY: 14,
});

const pt = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

export function layoutIsometricPedestals({ unit, steps }, measureText, options = {}, localize = englishLabels) {
  const treatment = styleGeometry({
    cardFill: "solid",
    borderWeight: "none",
    shadow: "none",
    spacing: "balanced",
    typography: options.typography || "balanced",
  });
  const textStyle = styleText(options);
  const blockStyle = { title: textStyle.title, description: TYPE_SCALE.small, gap: 4 };
  const numStyle = { size: 30, weight: 700, lineSpacing: 32 };
  const { badgeSize } = badgeDimensions("lg");
  const hasValues = steps[0].value !== undefined;
  const formatAmount = hasValues ? amountFormatter(steps.map((s) => s.value), { suffix: unit }, localize.language) : null;
  const amountLabels = steps.map(step => hasValues ? measureAmountLabel(formatAmount(step.value), measureText) : null);

  const textMaxWidth = Math.max(...steps.map(step => Math.max(
    wordFitWidth(step.title, blockStyle.title, { maxWidth: 0, wordCap: Infinity, measureText }),
    wordFitWidth(step.description, blockStyle.description, { maxWidth: 0, wordCap: Infinity, measureText }),
  )));
  const contentWidth = Math.max(textMaxWidth, ...amountLabels.map(label => label?.width ?? 0));
  const pedestalSide = Math.max(PEDESTAL.side, Math.ceil((contentWidth + RISER.textPadX * 2) / 2));
  const colWidth = pedestalSide * 2;
  const pitch = colWidth + PEDESTAL.gap;
  const textMaxW = colWidth - RISER.textPadX * 2;
  const maxVal = hasValues ? Math.max(...steps.map((s) => s.value)) : 1;

  // 1. Measure text blocks, optional value pills, top-face numerals, and pedestal heights.
  const measured = steps.map((step, index) => {
    const dz = hasValues
      ? roundCoordinate(PEDESTAL.maxScaledHeight * (step.value / maxVal))
      : PEDESTAL.defaultHeight;
    if (hasValues && dz < PEDESTAL.minScaledHeight) {
      throw new TextFitError(`Step ${index + 1} value (${step.value}) is too small relative to maximum (${maxVal}) to render legibly`);
    }
    const textBlock = wrapTitleBlock(
      { title: step.title, description: step.description },
      { maxWidth: textMaxW, wordCap: textMaxW, measureText, style: blockStyle },
    );
    const valuePill = amountLabels[index];
    const numberLines = wrapLines(String(index + 1), { style: numStyle, maxWidth: 56, measureText });
    const contentHeight = RISER.topPad
      + badgeSize
      + RISER.badgeGap
      + textBlock.height
      + (valuePill ? RISER.valueGap + valuePill.height : 0)
      + RISER.bottomPad;
    return {
      ...step,
      index,
      dz,
      textBlock,
      valuePill,
      numberLines,
      contentHeight,
    };
  });

  const maxDz = Math.max(...measured.map((m) => m.dz));
  const maxContentH = evenCeil(Math.max(...measured.map((m) => m.contentHeight)));
  const diamondHalfH = pedestalSide / Math.sqrt(3);

  // 2. Shared floor baseline so every pedestal stands on one level plane; risers align cleanly along the top.
  const riserTopY = FRAME.padY;
  const highestBackCornerY = evenCeil(riserTopY + maxContentH);
  const floorOriginY = roundCoordinate(highestBackCornerY + maxDz);

  // 3. Build isometric projection, box faces, shadows, top-face numeral transforms, and vertical light beam silhouettes.
  const footprint = [
    [0, 0],
    [pedestalSide, 0],
    [pedestalSide, pedestalSide],
    [0, pedestalSide],
  ];

  let minX = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const columns = measured.map((item, i) => {
    const cx = evenCeil(FRAME.padX + pedestalSide + i * pitch);
    const project = isometricProjection({ x: cx, y: floorOriginY, unitX: 1, unitZ: 1 });
    const faces = boxFaces(project, [0, 0, 0], [pedestalSide, pedestalSide, item.dz]);
    const cast = castShadow(project, footprint, 0, item.dz);
    const contact = contactShadow(project, footprint, 0);

    // Flat isometric transform centered on the diamond top face.
    const topTransform = flatFaceTransform(project, [pedestalSide / 2, pedestalSide / 2, item.dz], [1, 0], [0, 1]);

    // Vertical light riser path: flat rounded top corners, straight vertical sides down to the left/right
    // diamond corners, closing cleanly along the diamond's upper front-hidden V so the solid overlaps seamlessly.
    const leftCorner = faces.top[3]; // [0, side, dz]
    const rightCorner = faces.top[1]; // [side, 0, dz]
    const frontCorner = faces.top[2]; // [side, side, dz]
    const rx = RISER.radius;
    const xL = leftCorner[0];
    const xR = rightCorner[0];
    const riserPath = [
      `M${pt([xL, leftCorner[1]])}`,
      `L${pt([xL, riserTopY + rx])}`,
      `Q${pt([xL, riserTopY])} ${pt([xL + rx, riserTopY])}`,
      `L${pt([xR - rx, riserTopY])}`,
      `Q${pt([xR, riserTopY])} ${pt([xR, riserTopY + rx])}`,
      `L${pt([xR, rightCorner[1]])}`,
      `L${pt(frontCorner)}`,
      "Z",
    ].join("");

    const badgeX = roundCoordinate(cx - badgeSize / 2);
    const badgeY = roundCoordinate(riserTopY + RISER.topPad);
    const textY = roundCoordinate(badgeY + badgeSize + RISER.badgeGap);
    const valueY = item.valuePill ? roundCoordinate(textY + item.textBlock.height + RISER.valueGap) : null;
    const valueX = item.valuePill ? roundCoordinate(cx - item.valuePill.width / 2) : null;

    for (const poly of [faces.top, faces.left, faces.right, cast, contact]) {
      for (const [px, py] of poly) {
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py > maxY) maxY = py;
      }
    }

    return {
      ...item,
      cx,
      xL,
      xR,
      riserTopY,
      riserBottomY: frontCorner[1],
      riserPath,
      faces,
      cast,
      contact,
      topTransform,
      badgeX,
      badgeY,
      badgeCy: roundCoordinate(badgeY + badgeSize / 2),
      textY,
      valueX,
      valueY,
    };
  });

  // Ensure left/right padding covers cast shadows cleanly.
  const shiftX = minX < FRAME.padX ? evenCeil(FRAME.padX - minX) : 0;
  const width = evenCeil(Math.max(maxX + shiftX, columns.at(-1).xR + shiftX) + FRAME.padX);
  const height = evenCeil(maxY + FRAME.padY);

  return {
    width,
    height,
    shiftX,
    diamondHalfH,
    treatment,
    columns,
  };
}

export function IsometricPedestalsBody({ layout, options = {} }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const baseAccent = options.accent ?? theme.colors.accent;
  const colors = options.colors === "palette"
    ? itemColors(layout.columns.length, { ...options, accent: baseAccent, palette: options.palette || theme.colors.palette })
    : rampColors(baseAccent, layout.columns.length, { faintest: 0.54, deepest: 0.04, theme });

  return (
    <g transform={layout.shiftX ? `translate(${layout.shiftX} 0)` : undefined}>
      <defs>
        {layout.columns.map((col, index) => {
          const color = colors[index];
          const gradId = scopedId("pedestal-riser", [index, color, theme.colors.surface, dark]);
          const wash = accentTint(color, theme);
          return (
            <linearGradient key={index} id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={wash} stopOpacity={dark ? 0.14 : 0.16} />
              <stop offset="0.58" stopColor={wash} stopOpacity={dark ? 0.34 : 0.48} />
              <stop offset="1" stopColor={mixHex(color, wash, 0.32)} stopOpacity={dark ? 0.56 : 0.72} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Subtle directional arrows between adjacent columns at badge height */}
      {layout.columns.slice(0, -1).map((col, index) => {
        const next = layout.columns[index + 1];
        return (
          <Connector
            key={`step-arrow-${index}`}
            x1={roundCoordinate(col.xR + 3)}
            y1={col.badgeCy}
            x2={roundCoordinate(next.xL - 3)}
            y2={next.badgeCy}
            lineWidth={LINE_WIDTHS.light}
            cap="round"
            head={{ length: 6, halfWidth: 4 }}
          />
        );
      })}

      {/* Floor shadows painted before solids */}
      {layout.columns.map((col) => (
        <g key={`shadow-${col.index}`}>
          <SolidShadow points={col.cast} kind="cast" />
          <SolidShadow points={col.contact} kind="contact" />
        </g>
      ))}

      {/* Vertical translucent tinted light columns + 3D isometric pedestal blocks */}
      {layout.columns.map((col) => {
        const color = colors[col.index];
        const gradId = scopedId("pedestal-riser", [col.index, color, theme.colors.surface, dark]);
        return (
          <g key={`col-${col.index}`}>
            {/* Vertical light column rising from the pedestal's diamond edges */}
            <path d={col.riserPath} fill={`url(#${gradId})`} />

            {/* Subtle left/right vertical glass-edge rails */}
            <line
              x1={col.xL}
              y1={col.riserTopY + RISER.radius}
              x2={col.xL}
              y2={col.faces.top[3][1]}
              stroke={color}
              strokeOpacity={dark ? 0.2 : 0.16}
              strokeWidth={1}
            />
            <line
              x1={col.xR}
              y1={col.riserTopY + RISER.radius}
              x2={col.xR}
              y2={col.faces.top[1][1]}
              stroke={color}
              strokeOpacity={dark ? 0.2 : 0.16}
              strokeWidth={1}
            />

            {/* Icon badge, title, description, and optional value pill inside the riser */}
            <Badge
              icon={col.icon}
              x={col.badgeX}
              y={col.badgeY}
              size="lg"
              radius="full"
              color={color}
              variant="tint"
            />
            <TitleBlock
              titleBlock={col.textBlock}
              x={col.cx}
              y={col.textY}
              anchor="middle"
              textColor={theme.colors.strong}
              mutedColor={theme.colors.body}
            />
            {col.valuePill && (
              <AmountLabel
                label={col.valuePill}
                x={col.valueX}
                y={col.valueY}
                color={color}
                variant="solid"
              />
            )}

            {/* True 3D isometric pedestal block with projected flat top-face step numeral */}
            <StyleSolid
              faces={col.faces}
              color={color}
              treatment={layout.treatment}
              labels={{
                top: (
                  <g transform={col.topTransform}>
                    <TextLines
                      textLines={col.numberLines}
                      x={0}
                      y={roundCoordinate(-col.numberLines.height / 2)}
                      anchor="middle"
                    />
                  </g>
                ),
              }}
            />
          </g>
        );
      })}
    </g>
  );
}
