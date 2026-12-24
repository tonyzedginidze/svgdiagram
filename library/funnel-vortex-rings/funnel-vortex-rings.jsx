import React from "react";
import {
  englishLabels,
  AmountLabel, Connector, LINE_WIDTHS, Marker, Pill, Surface, TYPE_SCALE, TextFitError, TextLines,
  accentShade, accentTint, amountFormatter, evenCeil, itemColors, markerExtent, measureAmountLabel, measurePill,
  mixHex, rampColors, roundCoordinate, scopedId, styleText, textOn, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// Flared 3D vortex cup proportions: elliptical foreshortening, rim-to-bowl ratios, and tier heights.
const VORTEX = Object.freeze({
  topRx: 118,
  minRx: 34,
  ellipseRatio: 0.34,
  innerRatio: 0.62,
  neckRatio: 0.46,
  rimThickness: 5,
  cupHeight: 58,
  nestOverlap: 10,
  minNeckRadius: 16,
  schematicMinRatio: 0.34,
});

// Top feed arrows and bottom exit arrow geometry.
const FLOW = Object.freeze({
  inputGapY: 36,
  sideInputOffsetX: 38,
  sideInputDropY: 34,
  arrowHeadLength: 8,
  arrowHeadHalfWidth: 5,
  exitArrowLength: 30,
  outcomeGapY: 10,
});

// Alternating left/right callout card sizing and spacing.
const CARD = Object.freeze({
  width: 226,
  padX: 14,
  padY: 10,
  headerPadY: 8,
  headerGap: 8,
  rowGap: 14,
  gutter: 42,
  radius: 10,
});

// Outer canvas margins and schematic footnote spacing.
const FRAME = Object.freeze({
  padX: 14,
  padY: 12,
  noteGapY: 10,
});

const pt = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

// Smooth bell-shaped outer silhouette of one funnel cup from its elliptical rim down to its seated neck lip.
function cupBodyPath(cx, topY, outerRx, neckRx, neckRy, cupHeight) {
  const botY = topY + cupHeight;
  const xL = cx - outerRx;
  const xR = cx + outerRx;
  const nxL = cx - neckRx;
  const nxR = cx + neckRx;
  const cp1Y = topY + cupHeight * 0.44;
  const cp2Y = topY + cupHeight * 0.34;
  return [
    `M${pt(xL, topY)}`,
    `C${pt(xL, cp1Y)} ${pt(nxL, cp2Y)} ${pt(nxL, botY)}`,
    `A${roundCoordinate(neckRx)} ${roundCoordinate(neckRy)} 0 0 0 ${pt(nxR, botY)}`,
    `C${pt(nxR, cp2Y)} ${pt(xR, cp1Y)} ${pt(xR, topY)}`,
    "Z",
  ].join("");
}

// Front lit specular rim highlight along the lower half of the outer ellipse.
function rimBevelPath(cx, topY, outerRx, outerRy, rimThick) {
  const xL = cx - outerRx;
  const xR = cx + outerRx;
  const yFront = topY + rimThick;
  return [
    `M${pt(xL, topY)}`,
    `A${roundCoordinate(outerRx)} ${roundCoordinate(outerRy)} 0 0 0 ${pt(xR, topY)}`,
    `L${pt(xR, yFront)}`,
    `A${roundCoordinate(outerRx)} ${roundCoordinate(outerRy)} 0 0 1 ${pt(xL, yFront)}`,
    "Z",
  ].join("");
}

// Filled arrowhead polygon aligned with the terminal tangent (dx, dy) of a curved feed path.
function arrowheadPath(tipX, tipY, dx, dy, length, halfWidth) {
  const mag = Math.hypot(dx, dy) || 1;
  const ux = dx / mag;
  const uy = dy / mag;
  const bx = tipX - ux * length;
  const by = tipY - uy * length;
  const px = -uy * halfWidth;
  const py = ux * halfWidth;
  return `M${pt(tipX, tipY)}L${pt(bx + px, by + py)}L${pt(bx - px, by - py)}Z`;
}

// Stack callout cards vertically on one side near their target tier Y centers without overlapping.
function stackSideCards(cards, minTop) {
  const placed = [];
  for (const card of cards) {
    const desiredTop = card.anchorY - card.height / 2;
    const prevBottom = placed.length ? placed.at(-1).y + placed.at(-1).height + CARD.rowGap : minTop;
    const y = roundCoordinate(Math.max(desiredTop, prevBottom));
    placed.push({ ...card, y });
  }
  return placed;
}

export function layoutFunnelVortex({ inputs, stages, unit, outcome }, measureText, options = {}, localize = englishLabels) {
  const textStyle = styleText(options);
  const titleStyle = textStyle.title;
  const descStyle = TYPE_SCALE.small;
  const numStyle = TYPE_SCALE.bodyStrong;
  const hasValues = stages[0].value !== undefined;
  const formatAmount = hasValues ? amountFormatter(stages.map((s) => s.value), { suffix: unit }, localize.language) : null;

  // 1. Compute data-driven outer rim radii (exact cross-sectional area proportion when values are supplied).
  const count = stages.length;
  const maxVal = hasValues ? stages[0].value : 1;
  const outerRxs = stages.map((stage, i) => {
    if (hasValues) {
      const ratio = Math.sqrt(stage.value / maxVal);
      const rx = roundCoordinate(VORTEX.topRx * ratio);
      if (rx < VORTEX.minRx) {
        throw new TextFitError(`Stage ${i + 1} value (${stage.value}) is too small relative to top stage (${maxVal}) to draw legibly`);
      }
      return rx;
    }
    const t = count === 1 ? 0 : i / (count - 1);
    const scale = 1 - t * (1 - VORTEX.schematicMinRatio);
    return roundCoordinate(VORTEX.topRx * scale);
  });

  // 2. Measure top input pills and optional outcome pill.
  const inputPills = inputs.map((input) => ({
    label: input.label,
    pill: measurePill(input.label, { measureText, size: "sm" }),
  }));
  const outcomePill = outcome
    ? measurePill(outcome.label, { measureText, size: "md" })
    : null;
  const schematicNote = hasValues
    ? null
    : wrapLines(localize("Schematic proportions"), { style: TYPE_SCALE.small, maxWidth: 220, measureText });

  // 3. Measure stage cards (header with step index + title + optional value pill, and body description).
  const valuePills = stages.map(stage => hasValues
    ? measureAmountLabel(formatAmount(stage.value), measureText)
    : null);
  const cardWidth = evenCeil(Math.max(CARD.width, ...stages.map((stage, index) => {
    const titleWidth = wordFitWidth(stage.title, titleStyle, { maxWidth: 84, wordCap: Infinity, measureText });
    const descriptionWidth = wordFitWidth(stage.description, descStyle, { maxWidth: 0, wordCap: Infinity, measureText });
    const pillWidth = valuePills[index] ? valuePills[index].width + CARD.headerGap : 0;
    return CARD.padX * 2 + Math.max(titleWidth + pillWidth, descriptionWidth);
  })));
  const stageData = stages.map((stage, i) => {
    const code = String(i + 1).padStart(2, "0");
    const numberLines = wrapLines(code, { style: numStyle, maxWidth: 36, measureText });
    const valuePill = valuePills[i];
    const headerInnerW = cardWidth - CARD.padX * 2;
    const titleMaxW = valuePill
      ? Math.max(84, headerInnerW - valuePill.width - CARD.headerGap)
      : headerInnerW;
    const headerTitle = wrapLines(`${code}. ${stage.title}`, {
      style: titleStyle,
      maxWidth: titleMaxW,
      wordCap: titleMaxW,
      measureText,
    });
    const headerHeight = evenCeil(Math.max(headerTitle.height, valuePill ? valuePill.height : 0) + CARD.headerPadY * 2);
    const descLines = wrapLines(stage.description, {
      style: descStyle,
      maxWidth: headerInnerW,
      wordCap: headerInnerW,
      measureText,
    });
    const height = evenCeil(headerHeight + CARD.padY + descLines.height + CARD.padY);
    return {
      index: i,
      code,
      side: i % 2 === 0 ? "left" : "right",
      numberLines,
      valuePill,
      headerTitle,
      headerHeight,
      descLines,
      height,
    };
  });

  // 4. Horizontal layout: left column + gutter + vortex column + gutter + right column.
  const leftSidePillW = inputPills[0].pill.width;
  const rightSidePillW = inputPills.at(-1).pill.width;
  const leftColumnW = Math.max(cardWidth, leftSidePillW - FLOW.sideInputOffsetX + 20);
  const rightColumnW = Math.max(cardWidth, rightSidePillW - FLOW.sideInputOffsetX + 20);

  const leftCardX = FRAME.padX;
  const cx = evenCeil(leftCardX + leftColumnW + CARD.gutter + VORTEX.topRx);
  const rightCardX = evenCeil(cx + VORTEX.topRx + CARD.gutter);
  const width = evenCeil(rightCardX + rightColumnW + FRAME.padX);

  // 5. Vertical layout of the top inputs and nested vortex tiers.
  const hasCenterInput = inputPills.length === 3;
  const centerPill = hasCenterInput ? inputPills[1].pill : null;
  const topInputY = FRAME.padY;
  const firstRimY = evenCeil(
    topInputY
    + (centerPill ? centerPill.height + FLOW.inputGapY : Math.max(inputPills[0].pill.height, inputPills.at(-1).pill.height) + 22)
    + VORTEX.topRx * VORTEX.ellipseRatio,
  );

  // Build tier geometry from top to bottom.
  const tiers = [];
  let currentTopY = firstRimY;
  for (let i = 0; i < count; i += 1) {
    const outerRx = outerRxs[i];
    const outerRy = roundCoordinate(outerRx * VORTEX.ellipseRatio);
    const innerRx = roundCoordinate(outerRx * VORTEX.innerRatio);
    const innerRy = roundCoordinate(innerRx * VORTEX.ellipseRatio);
    const nextInnerRx = i < count - 1 ? roundCoordinate(outerRxs[i + 1] * VORTEX.innerRatio) : null;
    const rawNeckRx = roundCoordinate(outerRx * VORTEX.neckRatio);
    const neckRx = nextInnerRx !== null
      ? Math.max(VORTEX.minNeckRadius, Math.min(rawNeckRx, roundCoordinate(nextInnerRx * 0.86)))
      : Math.max(VORTEX.minNeckRadius, rawNeckRx);
    const neckRy = roundCoordinate(neckRx * VORTEX.ellipseRatio);
    const cupHeight = evenCeil(VORTEX.cupHeight - i * 2);
    const botY = currentTopY + cupHeight;

    // Step number sits cleanly on the lower cylindrical collar below the front rim edge.
    const collarTop = currentTopY + outerRy + VORTEX.rimThickness;
    const collarBot = botY + neckRy * 0.3;
    const numY = roundCoordinate(collarTop + (collarBot - collarTop - stageData[i].numberLines.height) / 2);

    // Connector anchor point sits on the outer edge of the cup rim on its callout side.
    const side = stageData[i].side;
    const anchorX = roundCoordinate(side === "left" ? cx - outerRx : cx + outerRx);
    const anchorY = roundCoordinate(currentTopY + outerRy * 0.25);

    tiers.push({
      ...stageData[i],
      outerRx,
      outerRy,
      innerRx,
      innerRy,
      neckRx,
      neckRy,
      topY: currentTopY,
      botY,
      cupHeight,
      numY,
      anchorX,
      anchorY,
      bodyPath: cupBodyPath(cx, currentTopY, outerRx, neckRx, neckRy, cupHeight),
      rimBevel: rimBevelPath(cx, currentTopY, outerRx, outerRy, VORTEX.rimThickness),
    });

    currentTopY = evenCeil(botY - VORTEX.nestOverlap);
  }

  // 6. Position top input pills and curved arrows diving into the top cup's inner bowl.
  const topTier = tiers[0];
  const bowlY = topTier.topY;
  const placedInputs = [];
  if (hasCenterInput) {
    const leftPill = inputPills[0].pill;
    const midPill = inputPills[1].pill;
    const rightPill = inputPills[2].pill;

    const midX = roundCoordinate(cx - midPill.width / 2);
    const midY = topInputY;
    const midArrowStartY = midY + midPill.height + 5;
    const midArrowEndY = roundCoordinate(bowlY + topTier.innerRy * 0.15);

    const sideY = roundCoordinate(midY + midPill.height + 10);
    const leftX = roundCoordinate(cx - topTier.outerRx - FLOW.sideInputOffsetX - leftPill.width + 24);
    const rightX = roundCoordinate(cx + topTier.outerRx + FLOW.sideInputOffsetX - 24);

    // Left curved arrow from right edge of left pill into left inner bowl.
    const lStartX = leftX + leftPill.width + 8;
    const lStartY = roundCoordinate(sideY + leftPill.height / 2);
    const lEndX = roundCoordinate(cx - topTier.innerRx * 0.52);
    const lEndY = roundCoordinate(bowlY + topTier.innerRy * 0.18);
    const lCpX = roundCoordinate((lStartX + lEndX) * 0.56);
    const lCpY = lStartY;

    // Right curved arrow from left edge of right pill into right inner bowl.
    const rStartX = rightX - 8;
    const rStartY = roundCoordinate(sideY + rightPill.height / 2);
    const rEndX = roundCoordinate(cx + topTier.innerRx * 0.52);
    const rEndY = roundCoordinate(bowlY + topTier.innerRy * 0.18);
    const rCpX = roundCoordinate((rStartX + rEndX) * 0.44);
    const rCpY = rStartY;

    placedInputs.push(
      {
        pill: leftPill,
        x: leftX,
        y: sideY,
        curvePath: `M${pt(lStartX, lStartY)}Q${pt(lCpX, lCpY)} ${pt(lEndX, lEndY)}`,
        headPath: arrowheadPath(lEndX, lEndY, lEndX - lCpX, lEndY - lCpY, FLOW.arrowHeadLength, FLOW.arrowHeadHalfWidth),
      },
      {
        pill: midPill,
        x: midX,
        y: midY,
        curvePath: `M${pt(cx, midArrowStartY)}L${pt(cx, midArrowEndY)}`,
        headPath: arrowheadPath(cx, midArrowEndY, 0, 1, FLOW.arrowHeadLength, FLOW.arrowHeadHalfWidth),
      },
      {
        pill: rightPill,
        x: rightX,
        y: sideY,
        curvePath: `M${pt(rStartX, rStartY)}Q${pt(rCpX, rCpY)} ${pt(rEndX, rEndY)}`,
        headPath: arrowheadPath(rEndX, rEndY, rEndX - rCpX, rEndY - rCpY, FLOW.arrowHeadLength, FLOW.arrowHeadHalfWidth),
      },
    );
  } else {
    const leftPill = inputPills[0].pill;
    const rightPill = inputPills[1].pill;
    const sideY = topInputY;
    const leftX = roundCoordinate(cx - topTier.outerRx - FLOW.sideInputOffsetX - leftPill.width + 28);
    const rightX = roundCoordinate(cx + topTier.outerRx + FLOW.sideInputOffsetX - 28);

    const lStartX = leftX + leftPill.width + 8;
    const lStartY = roundCoordinate(sideY + leftPill.height / 2);
    const lEndX = roundCoordinate(cx - topTier.innerRx * 0.42);
    const lEndY = roundCoordinate(bowlY + topTier.innerRy * 0.16);
    const lCpX = roundCoordinate((lStartX + lEndX) * 0.56);
    const lCpY = lStartY;

    const rStartX = rightX - 8;
    const rStartY = roundCoordinate(sideY + rightPill.height / 2);
    const rEndX = roundCoordinate(cx + topTier.innerRx * 0.42);
    const rEndY = roundCoordinate(bowlY + topTier.innerRy * 0.16);
    const rCpX = roundCoordinate((rStartX + rEndX) * 0.44);
    const rCpY = rStartY;

    placedInputs.push(
      {
        pill: leftPill,
        x: leftX,
        y: sideY,
        curvePath: `M${pt(lStartX, lStartY)}Q${pt(lCpX, lCpY)} ${pt(lEndX, lEndY)}`,
        headPath: arrowheadPath(lEndX, lEndY, lEndX - lCpX, lEndY - lCpY, FLOW.arrowHeadLength, FLOW.arrowHeadHalfWidth),
      },
      {
        pill: rightPill,
        x: rightX,
        y: sideY,
        curvePath: `M${pt(rStartX, rStartY)}Q${pt(rCpX, rCpY)} ${pt(rEndX, rEndY)}`,
        headPath: arrowheadPath(rEndX, rEndY, rEndX - rCpX, rEndY - rCpY, FLOW.arrowHeadLength, FLOW.arrowHeadHalfWidth),
      },
    );
  }

  // 7. Place left and right callout cards without overlapping top input pills or each other.
  const minCardTop = roundCoordinate(
    Math.max(...placedInputs.map((p) => p.y + p.pill.height)) + 16,
  );
  const leftCards = stackSideCards(
    tiers.filter((t) => t.side === "left").map((t) => ({ ...t, x: leftCardX })),
    minCardTop,
  );
  const rightCards = stackSideCards(
    tiers.filter((t) => t.side === "right").map((t) => ({ ...t, x: rightCardX })),
    minCardTop,
  );
  const cards = [...leftCards, ...rightCards].sort((a, b) => a.index - b.index);

  // 8. Bottom exit arrow, optional outcome pill, and schematic note if values were omitted.
  const lastTier = tiers.at(-1);
  const exitStartY = roundCoordinate(lastTier.botY + lastTier.neckRy + 6);
  const exitEndY = roundCoordinate(exitStartY + FLOW.exitArrowLength);
  let funnelBottom = exitEndY;
  let placedOutcome = null;
  if (outcomePill) {
    const oy = roundCoordinate(exitEndY + FLOW.outcomeGapY);
    placedOutcome = {
      pill: outcomePill,
      x: roundCoordinate(cx - outcomePill.width / 2),
      y: oy,
    };
    funnelBottom = oy + outcomePill.height;
  }
  let placedNote = null;
  if (schematicNote) {
    const ny = roundCoordinate(funnelBottom + FRAME.noteGapY);
    placedNote = {
      lines: schematicNote,
      x: cx,
      y: ny,
    };
    funnelBottom = ny + schematicNote.height;
  }

  const maxCardBottom = Math.max(...cards.map((c) => c.y + c.height));
  const height = evenCeil(Math.max(funnelBottom, maxCardBottom) + FRAME.padY);

  return {
    width,
    height,
    cardWidth,
    cx,
    tiers,
    cards,
    inputs: placedInputs,
    exitArrow: { x: cx, y1: exitStartY, y2: exitEndY },
    outcome: placedOutcome,
    note: placedNote,
  };
}

export function FunnelVortexBody({ layout, options = {} }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const [light, shade] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const baseAccent = options.accent ?? theme.colors.accent;
  const colors = options.colors === "palette"
    ? itemColors(layout.tiers.length, { ...options, accent: baseAccent, palette: options.palette || theme.colors.palette })
    : rampColors(baseAccent, layout.tiers.length, { faintest: 0.52, deepest: 0.02, theme }).reverse();

  const markerRadius = markerExtent("sm");
  const orderedTiers = [...layout.tiers].reverse();

  return (
    <g>
      <defs>
        {layout.tiers.map((tier, index) => {
          const color = colors[index];
          const bodyGradId = scopedId("vortex-body", [index, color, light, shade]);
          const rimGradId = scopedId("vortex-rim", [index, color, light, shade]);
          const bowlGradId = scopedId("vortex-bowl", [index, color, shade]);
          return (
            <React.Fragment key={index}>
              <linearGradient id={bodyGradId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor={mixHex(color, light, dark ? 0.14 : 0.22)} />
                <stop offset="0.34" stopColor={color} />
                <stop offset="0.72" stopColor={mixHex(color, shade, dark ? 0.14 : 0.12)} />
                <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.28 : 0.24)} />
              </linearGradient>
              <linearGradient id={rimGradId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor={mixHex(color, light, dark ? 0.22 : 0.34)} />
                <stop offset="0.55" stopColor={mixHex(color, light, dark ? 0.08 : 0.14)} />
                <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.1 : 0.08)} />
              </linearGradient>
              <linearGradient id={bowlGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={mixHex(color, shade, dark ? 0.44 : 0.38)} />
                <stop offset="1" stopColor={mixHex(color, shade, dark ? 0.2 : 0.14)} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Callout cards and horizontal/elbow connectors */}
      {layout.cards.map((card) => {
        const color = colors[card.index];
        const isLeft = card.side === "left";
        const cardEdgeX = isLeft ? card.x + layout.cardWidth : card.x;
        const cardAnchorY = roundCoordinate(card.y + card.headerHeight / 2);
        const targetX = isLeft ? card.anchorX - markerRadius - 2 : card.anchorX + markerRadius + 2;
        const headerFill = accentTint(color, theme);
        const headerInk = accentShade(color, theme);
        return (
          <g key={`card-${card.index}`}>
            <Connector
              route="elbow"
              orientation="horizontal"
              x1={cardEdgeX}
              y1={cardAnchorY}
              x2={targetX}
              y2={card.anchorY}
              lineWidth={LINE_WIDTHS.light}
              cap="round"
            />
            <Surface
              x={card.x}
              y={card.y}
              width={layout.cardWidth}
              height={card.height}
              radius={CARD.radius}
              header={{ height: card.headerHeight, fill: headerFill, rule: true }}
            />
            <TextLines
              textLines={card.headerTitle}
              x={card.x + CARD.padX}
              y={roundCoordinate(card.y + (card.headerHeight - card.headerTitle.height) / 2)}
              textColor={headerInk}
            />
            {card.valuePill && (
              <AmountLabel
                label={card.valuePill}
                x={roundCoordinate(card.x + layout.cardWidth - CARD.padX - card.valuePill.width)}
                y={roundCoordinate(card.y + (card.headerHeight - card.valuePill.height) / 2)}
                color={color}
                variant="solid"
              />
            )}
            <TextLines
              textLines={card.descLines}
              x={card.x + CARD.padX}
              y={roundCoordinate(card.y + card.headerHeight + CARD.padY)}
              textColor={theme.colors.body}
            />
          </g>
        );
      })}

      {/* Nested 3D vortex cups painted bottom-to-top so each upper neck seats cleanly into the lower bowl */}
      {orderedTiers.map((tier) => {
        const color = colors[tier.index];
        const bodyGradId = scopedId("vortex-body", [tier.index, color, light, shade]);
        const rimGradId = scopedId("vortex-rim", [tier.index, color, light, shade]);
        const bowlGradId = scopedId("vortex-bowl", [tier.index, color, shade]);
        const rimHighlight = mixHex(color, light, dark ? 0.28 : 0.45);
        const ink = textOn(color);
        const upperTier = tier.index > 0 ? layout.tiers[tier.index - 1] : null;
        return (
          <g key={`tier-${tier.index}`}>
            <path d={tier.bodyPath} fill={`url(#${bodyGradId})`} />
            <path d={tier.rimBevel} fill={rimHighlight} opacity={dark ? 0.35 : 0.55} />
            <ellipse
              cx={layout.cx}
              cy={tier.topY}
              rx={tier.outerRx}
              ry={tier.outerRy}
              fill={`url(#${rimGradId})`}
            />
            <ellipse
              cx={layout.cx}
              cy={tier.topY}
              rx={tier.innerRx}
              ry={tier.innerRy}
              fill={`url(#${bowlGradId})`}
            />
            {upperTier && !dark && (
              <ellipse
                cx={layout.cx}
                cy={roundCoordinate(tier.topY + 2)}
                rx={roundCoordinate(upperTier.neckRx * 1.08)}
                ry={roundCoordinate(upperTier.neckRy * 1.15)}
                fill={theme.colors.strong}
                opacity={0.14}
              />
            )}
            <TextLines
              textLines={tier.numberLines}
              x={layout.cx}
              y={tier.numY}
              anchor="middle"
              textColor={ink}
            />
            <Marker
              x={tier.anchorX}
              y={tier.anchorY}
              size="sm"
              color={color}
            />
          </g>
        );
      })}

      {/* Top input pills and curved arrows entering the top opening bowl */}
      {layout.inputs.map((item, index) => (
        <g key={`input-${index}`}>
          <Pill
            pill={item.pill}
            x={item.x}
            y={item.y}
            color={colors[0]}
            variant="tint"
          />
          <path
            d={item.curvePath}
            fill="none"
            stroke={theme.colors.strong}
            strokeWidth={LINE_WIDTHS.regular}
            strokeLinecap="round"
            opacity={0.82}
          />
          <path
            d={item.headPath}
            fill={theme.colors.strong}
            opacity={0.82}
          />
        </g>
      ))}

      {/* Bottom exit arrow and optional outcome pill */}
      <Connector
        x1={layout.exitArrow.x}
        y1={layout.exitArrow.y1}
        x2={layout.exitArrow.x}
        y2={layout.exitArrow.y2}
        color={theme.colors.strong}
        lineWidth={LINE_WIDTHS.regular}
        cap="round"
        head={{ length: 10, halfWidth: 6 }}
      />
      {layout.outcome && (
        <Pill
          pill={layout.outcome.pill}
          x={layout.outcome.x}
          y={layout.outcome.y}
          color={colors.at(-1)}
          variant="solid"
        />
      )}
      {layout.note && (
        <TextLines
          textLines={layout.note.lines}
          x={layout.note.x}
          y={layout.note.y}
          anchor="middle"
          textColor={theme.colors.muted}
        />
      )}
    </g>
  );
}
