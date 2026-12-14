import React from "react";
import {
  Badge,
  Connector,
  LINE_WIDTHS,
  Marker,
  StyleCard,
  TYPE_SCALE,
  TextLines,
  TitleBlock,
  badgeDimensions,
  cardShadowReach,
  evenCeil,
  itemColors,
  markerExtent,
  measureBadgeLabel,
  mixHex,
  rampColors,
  roundCoordinate,
  scopedId,
  styleGeometry,
  styleText,
  useTheme,
  wrapLines,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Outer canvas inset and pinwheel hub/blade proportions.
const WHEEL = Object.freeze({
  margin: 16,
  minHubRadius: 46,
  hubPadding: 14,
  hubTextMaxWidth: 76,
  hubInnerInset: 6,
  bladeReach: 142,
  baseOffsetRatio: 0.72,
  shoulderReachRatio: 0.52,
  shoulderLiftRatio: 1.12,
  flapWidth: 24,
  badgeSize: "md",
  markerSize: "sm",
});

// Flanking card widths and horizontal gutter between wheel tips and cards.
const CARD = Object.freeze({
  minTextWidth: 184,
  maxTextWidth: 236,
  gutter: 42,
  elbowRun: 18,
});

// Starting tip angle (clockwise from 12 o'clock) so left and right flanks stay vertically symmetric.
const TIP_START = Object.freeze({ 4: 45, 5: 18, 6: 30 });

const toRadians = (degrees) => ((degrees - 90) * Math.PI) / 180;

function toWorld(cx, cy, frameAngle, u, v) {
  const rad = toRadians(frameAngle);
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return [
    roundCoordinate(cx + u * cos - v * sin),
    roundCoordinate(cy + u * sin + v * cos),
  ];
}

function polygonPath(points) {
  return `M${points.map(([x, y]) => `${x} ${y}`).join("L")}Z`;
}

// Compute the exact 3-facet folded origami blade geometry in world space for blade index.
function buildBlade({ cx, cy, index, count, hubR }) {
  const deltaDeg = 360 / count;
  const deltaRad = (deltaDeg * Math.PI) / 180;
  const sinD = Math.sin(deltaRad);
  const cosD = Math.cos(deltaRad);

  const baseOffset = hubR * WHEEL.baseOffsetRatio;
  const outerU = hubR + WHEEL.bladeReach;
  const shoulderU = hubR + WHEEL.bladeReach * WHEEL.shoulderReachRatio;
  const shoulderV = -hubR * WHEEL.shoulderLiftRatio;

  const sHub = Math.sqrt(Math.max(0, hubR * hubR - baseOffset * baseOffset));
  const sTop = (-shoulderV + baseOffset * cosD) / sinD;
  const bU = sTop * cosD + baseOffset * sinD;
  const bV = shoulderV;
  const fU = Math.min(shoulderU - 14, bU + WHEEL.flapWidth);

  const hInU = sHub * cosD + baseOffset * sinD;
  const hInV = -sHub * sinD + baseOffset * cosD;

  const tipOffsetDeg = (Math.atan2(baseOffset, outerU) * 180) / Math.PI;
  const tipAngle = (TIP_START[count] ?? 18) + index * deltaDeg;
  const frameAngle = tipAngle - tipOffsetDeg;

  const pt = (u, v) => toWorld(cx, cy, frameAngle, u, v);

  const origin = [roundCoordinate(cx), roundCoordinate(cy)];
  const hIn = pt(hInU, hInV);
  const hOut = pt(sHub, baseOffset);
  const cornerB = pt(bU, bV);
  const foldF = pt(fU, bV);
  const shoulderS = pt(shoulderU, shoulderV);
  const tipT = pt(outerU, baseOffset);

  const badgeU = (fU + shoulderU) * 0.54 + 8;
  const badgeV = (baseOffset + shoulderV) * 0.34;
  const badgeCenter = pt(badgeU, badgeV);

  return {
    index,
    tipAngle,
    side: tipAngle < 180 ? "right" : "left",
    tip: tipT,
    badgeCenter,
    origin,
    hIn,
    hOut,
    cornerB,
    foldF,
    shoulderS,
    upperFacet: [hIn, foldF, shoulderS, tipT],
    lowerFacet: [origin, hIn, tipT, hOut],
    shadowFlap: [origin, hIn, cornerB, foldF],
    silhouette: [origin, cornerB, shoulderS, tipT, hOut],
  };
}

// Lay out one vertical flank of cards, centered around cy while staying in top-to-bottom tip order.
function layoutFlank(items, { cy, gap, spreadToTips }) {
  if (!items.length) return [];
  const totalHeight = items.reduce((sum, item) => sum + item.cardHeight, 0) + gap * (items.length - 1);
  if (spreadToTips && items.length === 2) {
    const [first, second] = items;
    const minSep = (first.cardHeight + second.cardHeight) / 2 + gap;
    const desiredSep = Math.max(minSep, second.tipY - first.tipY);
    const firstCenter = cy - desiredSep / 2;
    const secondCenter = cy + desiredSep / 2;
    return [
      { ...first, y: roundCoordinate(firstCenter - first.cardHeight / 2) },
      { ...second, y: roundCoordinate(secondCenter - second.cardHeight / 2) },
    ];
  }
  let cursor = cy - totalHeight / 2;
  return items.map((item) => {
    const y = roundCoordinate(cursor);
    cursor += item.cardHeight + gap;
    return { ...item, y };
  });
}

export function layoutPinwheel(parameters, measureText, options = {}) {
  const treatment = styleGeometry(options);
  const textStyle = styleText(options);
  const shadow = cardShadowReach(options);

  const centerText = wrapLines(parameters.center, {
    style: TYPE_SCALE.smallStrong,
    maxWidth: WHEEL.hubTextMaxWidth,
    wordCap: Infinity,
    measureText,
  });
  const hubR = evenCeil(
    Math.max(
      WHEEL.minHubRadius,
      Math.hypot(centerText.width, centerText.height) / 2 + WHEEL.hubPadding,
    ),
  );

  const baseOffset = hubR * WHEEL.baseOffsetRatio;
  const outerU = hubR + WHEEL.bladeReach;
  const tipRadius = Math.hypot(outerU, baseOffset);

  const stageBlocks = parameters.stages.map((stage, index) => {
    const block = wrapTitleBlock(
      { title: stage.title, description: stage.description },
      { maxWidth: CARD.maxTextWidth, wordCap: Infinity, measureText, style: textStyle },
    );
    const badgeLabel = measureBadgeLabel(String(index + 1), {
      size: WHEEL.badgeSize,
      measureText,
    });
    return { index, stage, block, badgeLabel };
  });

  const textWidth = Math.max(
    CARD.minTextWidth,
    ...stageBlocks.map((entry) => entry.block.width),
  );
  const cardWidth = evenCeil(textWidth + treatment.padding * 2 + shadow);

  // Measure blades around a temporary origin to get exact painted wheel bounds.
  const count = parameters.stages.length;
  const tempBlades = stageBlocks.map((_, index) =>
    buildBlade({ cx: 0, cy: 0, index, count, hubR }),
  );
  const allPts = tempBlades.flatMap((blade) => blade.silhouette);
  const wheelMinX = Math.min(-hubR, ...allPts.map(([x]) => x));
  const wheelMaxX = Math.max(hubR, ...allPts.map(([x]) => x));
  const wheelMinY = Math.min(-hubR, ...allPts.map(([, y]) => y));
  const wheelMaxY = Math.max(hubR, ...allPts.map(([, y]) => y));

  const leftColRight = WHEEL.margin + cardWidth;
  const cx = roundCoordinate(leftColRight + CARD.gutter - wheelMinX);
  const rightColLeft = roundCoordinate(cx + wheelMaxX + CARD.gutter);
  const width = evenCeil(rightColLeft + cardWidth + WHEEL.margin);

  const cardMeta = stageBlocks.map((entry, index) => {
    const blade = tempBlades[index];
    const cardHeight = evenCeil(entry.block.height + treatment.padding * 2 + shadow);
    return {
      ...entry,
      side: blade.side,
      tipY: blade.tip[1],
      cardHeight,
    };
  });

  const leftSorted = cardMeta.filter((entry) => entry.side === "left").sort((a, b) => a.tipY - b.tipY);
  const rightSorted = cardMeta.filter((entry) => entry.side === "right").sort((a, b) => a.tipY - b.tipY);

  const prelimLeft = layoutFlank(leftSorted, { cy: 0, gap: treatment.gap, spreadToTips: true });
  const prelimRight = layoutFlank(rightSorted, { cy: 0, gap: treatment.gap, spreadToTips: false });

  const allTops = [wheelMinY, ...prelimLeft.map((c) => c.y), ...prelimRight.map((c) => c.y)];
  const allBottoms = [
    wheelMaxY,
    ...prelimLeft.map((c) => c.y + c.cardHeight),
    ...prelimRight.map((c) => c.y + c.cardHeight),
  ];
  const minY = Math.min(...allTops);
  const maxY = Math.max(...allBottoms);

  const cy = roundCoordinate(WHEEL.margin - minY);
  const height = evenCeil(maxY - minY + WHEEL.margin * 2);

  const blades = stageBlocks.map((entry, index) => ({
    ...buildBlade({ cx, cy, index, count, hubR }),
    badgeLabel: entry.badgeLabel,
  }));

  const placedCards = [...prelimLeft, ...prelimRight]
    .map((entry) => {
      const blade = blades[entry.index];
      const x = entry.side === "left" ? WHEEL.margin : rightColLeft;
      const y = roundCoordinate(entry.y + cy);
      const bodyHeight = entry.cardHeight - shadow;
      const portX = entry.side === "left" ? roundCoordinate(x + cardWidth - shadow) : x;
      const portY = roundCoordinate(y + bodyHeight / 2);
      return {
        index: entry.index,
        side: entry.side,
        x,
        y,
        width: cardWidth,
        height: entry.cardHeight,
        block: entry.block,
        portX,
        portY,
        tip: blade.tip,
      };
    })
    .sort((a, b) => a.index - b.index);

  return {
    width,
    height,
    cx,
    cy,
    hubR,
    tipRadius,
    centerText,
    blades,
    cards: placedCards,
    padding: treatment.padding,
    shadow,
    treatment,
  };
}

function bladePalette(count, theme, options) {
  if (options.colors === "palette") {
    return itemColors(count, {
      colors: "palette",
      palette: options.palette || theme.colors.palette,
    });
  }
  const baseAccent = options.accent ?? theme.colors.accent;
  return rampColors(baseAccent, count, { faintest: 0.42, deepest: 0, theme });
}

export function Body({ layout, options = {} }) {
  const theme = useTheme();
  const colors = bladePalette(layout.blades.length, theme, options);
  const isDark = theme.mode === "dark";
  const [lightMix, shadeMix] = isDark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const { badgeSize } = badgeDimensions(WHEEL.badgeSize);
  const markerRadius = markerExtent(WHEEL.markerSize, "ring");

  return (
    <g className="diagram-pinwheel">
      <defs>
        {layout.blades.map((blade, index) => {
          const base = colors[index];
          const lit = mixHex(base, lightMix, isDark ? 0.12 : 0.18);
          const deep = mixHex(base, shadeMix, isDark ? 0.22 : 0.1);
          const gradId = scopedId("pinwheel-blade", [index, base, lit, deep]);
          return (
            <linearGradient
              key={gradId}
              id={gradId}
              gradientUnits="userSpaceOnUse"
              x1={blade.hIn[0]}
              y1={blade.hIn[1]}
              x2={blade.tip[0]}
              y2={blade.tip[1]}
            >
              <stop offset="0%" stopColor={deep} />
              <stop offset="55%" stopColor={base} />
              <stop offset="100%" stopColor={lit} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Quiet leader connectors from each blade tip to its flanking card */}
      {layout.cards.map((card) => {
        const [tx, ty] = card.tip;
        const dir = card.side === "right" ? 1 : -1;
        const endX = roundCoordinate(card.portX - dir * markerRadius);
        const startX = roundCoordinate(tx + dir * 2);
        const straight = Math.abs(ty - card.portY) <= 4;
        return (
          <g key={`leader-${card.index}`}>
            {straight ? (
              <Connector
                route="straight"
                x1={startX}
                y1={card.portY}
                x2={endX}
                y2={card.portY}
                lineWidth={LINE_WIDTHS.light}
              />
            ) : (
              <Connector
                route="elbow"
                orientation="horizontal"
                x1={startX}
                y1={ty}
                x2={endX}
                y2={card.portY}
                lineWidth={LINE_WIDTHS.light}
                radius={8}
              />
            )}
            <Marker
              x={card.portX}
              y={card.portY}
              size={WHEEL.markerSize}
              kind="ring"
              color={colors[card.index]}
              backdrop={theme.colors.surface}
            />
          </g>
        );
      })}

      {/* Three-facet interlocking folded pinwheel blades */}
      {layout.blades.map((blade, index) => {
        const base = colors[index];
        const lit = mixHex(base, lightMix, isDark ? 0.12 : 0.18);
        const deep = mixHex(base, shadeMix, isDark ? 0.22 : 0.1);
        const upperFill = mixHex(base, lightMix, isDark ? 0.1 : 0.14);
        const flapFill = mixHex(base, shadeMix, isDark ? 0.42 : 0.28);
        const gradId = scopedId("pinwheel-blade", [index, base, lit, deep]);

        return (
          <g key={`blade-${index}`} className="diagram-pinwheel-blade">
            {/* Tucked shadow flap sliding beneath the previous blade's trailing edge */}
            <path d={polygonPath(blade.shadowFlap)} fill={flapFill} />
            {/* Main lower-trailing vane facet */}
            <path d={polygonPath(blade.lowerFacet)} fill={`url(#${gradId})`} />
            {/* Lit upper-outer origami bevel facet */}
            <path d={polygonPath(blade.upperFacet)} fill={upperFill} />
            {/* Crisp origami ridge highlight along the diagonal fold */}
            <line
              x1={blade.hIn[0]}
              y1={blade.hIn[1]}
              x2={blade.tip[0]}
              y2={blade.tip[1]}
              stroke={theme.colors.surface}
              strokeOpacity={isDark ? 0.2 : 0.42}
              strokeWidth={1}
            />
            {/* Crisp fold crease separating the tucked shadow flap */}
            <line
              x1={blade.hIn[0]}
              y1={blade.hIn[1]}
              x2={blade.foldF[0]}
              y2={blade.foldF[1]}
              stroke={shadeMix}
              strokeOpacity={0.22}
              strokeWidth={1}
            />
            {/* Quiet surface seam along the overlapping trailing edge so adjacent blades never merge */}
            <line
              x1={blade.hOut[0]}
              y1={blade.hOut[1]}
              x2={blade.tip[0]}
              y2={blade.tip[1]}
              stroke={theme.colors.surface}
              strokeWidth={2}
              strokeLinecap="round"
            />
          </g>
        );
      })}

      {/* Numbered circular step badges centered on each blade */}
      {layout.blades.map((blade, index) => (
        <Badge
          key={`badge-${index}`}
          label={blade.badgeLabel}
          size={WHEEL.badgeSize}
          radius="full"
          x={roundCoordinate(blade.badgeCenter[0] - badgeSize / 2)}
          y={roundCoordinate(blade.badgeCenter[1] - badgeSize / 2)}
          color={colors[index]}
          variant="tint"
          shell={true}
          borderStyle="neutral"
        />
      ))}

      {/* Central circular hub capping the blade roots */}
      <g className="diagram-pinwheel-hub">
        <circle
          cx={layout.cx}
          cy={layout.cy}
          r={layout.hubR}
          fill={theme.colors.surface}
          stroke={theme.colors.edge}
          strokeWidth={1.5}
        />
        <circle
          cx={layout.cx}
          cy={layout.cy}
          r={layout.hubR - WHEEL.hubInnerInset}
          fill={theme.colors.soft}
          stroke={theme.colors.rule}
          strokeWidth={1}
        />
        <TextLines
          textLines={layout.centerText}
          x={layout.cx}
          y={roundCoordinate(layout.cy - layout.centerText.height / 2)}
          anchor="middle"
          textColor={theme.colors.strong}
        />
      </g>

      {/* Flanking detail cards */}
      {layout.cards.map((card) => (
        <StyleCard
          key={`card-${card.index}`}
          x={card.x}
          y={card.y}
          width={card.width}
          height={card.height}
          color={colors[card.index]}
          treatment={layout.treatment}
        >
          <TitleBlock
            titleBlock={card.block}
            x={roundCoordinate(card.x + layout.padding)}
            y={roundCoordinate(card.y + layout.padding)}
            anchor="start"
          />
        </StyleCard>
      ))}
    </g>
  );
}
