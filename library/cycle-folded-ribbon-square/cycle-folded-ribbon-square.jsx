import React from "react";
import {
  Icon,
  StyleCard,
  Surface,
  TitleBlock,
  accentPaint,
  cardShadowReach,
  evenCeil,
  itemColors,
  mixHex,
  roundCoordinate,
  roundedRectPath,
  scopedId,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Central backing plate and ribbon fold arch dimensions around the diagram center.
const PLATE = Object.freeze({
  half: 132,
  radius: 16,
  arch: 38,
  margin: 18,
});

// Single folded diagonal arrow geometry in local coordinates for Stage 0 (top-right, pointing down-right at 45deg).
const ARROW = Object.freeze({
  tipX: 104,
  tipY: -36,
  flange: 82,
  halfWidth: 31,
  tipRadius: 7,
  barbRadius: 5,
  notchRadius: 3,
  iconSize: 32,
  iconCenter: Object.freeze([74, -66]),
  shadowOffset: Object.freeze([2, 4]),
});

// Flanking callout card sizing and separation from the folded ribbon silhouette.
const CARD = Object.freeze({
  minWidth: 184,
  maxWidth: 224,
  rowGap: 24,
  gapFromRibbon: 34,
});

const SQRT2 = Math.SQRT2;

function toward([x, y], [tx, ty], distance) {
  if (distance === 0) return [roundCoordinate(x), roundCoordinate(y)];
  const length = Math.hypot(tx - x, ty - y);
  return [roundCoordinate(x + ((tx - x) * distance) / length), roundCoordinate(y + ((ty - y) * distance) / length)];
}

function cornerPoints(point, previous, next, radius) {
  const distance = Math.min(
    radius,
    Math.hypot(previous[0] - point[0], previous[1] - point[1]) / 2,
    Math.hypot(next[0] - point[0], next[1] - point[1]) / 2,
  );
  return {
    point: point.map(roundCoordinate),
    enter: toward(point, previous, distance),
    leave: toward(point, next, distance),
  };
}

function buildRibbonPaths() {
  const S = PLATE.half;
  const crestY = -(S + PLATE.arch);
  const { tipX, tipY, flange, halfWidth, tipRadius, barbRadius, notchRadius } = ARROW;

  // 45-degree centerline: x - y = axisOffset.
  const axisOffset = tipX - tipY;
  const halfDiag = halfWidth / SQRT2;
  const halfHoriz = halfWidth * SQRT2;

  const barbMid = [tipX - flange / 2, tipY - flange / 2];
  const outerBarb = [tipX, tipY - flange];
  const tip = [tipX, tipY];
  const innerBarb = [tipX - flange, tipY];
  const outerNotch = [barbMid[0] + halfDiag, barbMid[1] - halfDiag];
  const innerNotch = [barbMid[0] - halfDiag, barbMid[1] + halfDiag];

  const outerAtPlate = [-S + axisOffset + halfHoriz, -S];
  const innerAtPlate = [-S + axisOffset - halfHoriz, -S];

  const crestLeftX = roundCoordinate(crestY + axisOffset - halfHoriz + 2);
  const crestRightX = roundCoordinate(crestY + axisOffset + halfHoriz - 4);

  const cOuterNotch = cornerPoints(outerNotch, outerAtPlate, outerBarb, notchRadius);
  const cOuterBarb = cornerPoints(outerBarb, outerNotch, tip, barbRadius);
  const cTip = cornerPoints(tip, outerBarb, innerBarb, tipRadius);
  const cInnerBarb = cornerPoints(innerBarb, tip, innerNotch, barbRadius);
  const cInnerNotch = cornerPoints(innerNotch, innerBarb, innerAtPlate, notchRadius);

  const opx = roundCoordinate(outerAtPlate[0]);
  const ipx = roundCoordinate(innerAtPlate[0]);
  const py = roundCoordinate(-S);

  // Front ribbon arrow: smooth top fold crest peeling into 45deg shaft and rounded 90deg arrowhead.
  const frontPath = [
    `M ${crestLeftX} ${crestY}`,
    `L ${crestRightX} ${crestY}`,
    `C ${roundCoordinate(crestRightX + 16)} ${crestY} ${roundCoordinate(opx - 10)} ${roundCoordinate(py - 10)} ${opx} ${py}`,
    `L ${cOuterNotch.enter[0]} ${cOuterNotch.enter[1]}`,
    `Q ${cOuterNotch.point[0]} ${cOuterNotch.point[1]} ${cOuterNotch.leave[0]} ${cOuterNotch.leave[1]}`,
    `L ${cOuterBarb.enter[0]} ${cOuterBarb.enter[1]}`,
    `Q ${cOuterBarb.point[0]} ${cOuterBarb.point[1]} ${cOuterBarb.leave[0]} ${cOuterBarb.leave[1]}`,
    `L ${cTip.enter[0]} ${cTip.enter[1]}`,
    `Q ${cTip.point[0]} ${cTip.point[1]} ${cTip.leave[0]} ${cTip.leave[1]}`,
    `L ${cInnerBarb.enter[0]} ${cInnerBarb.enter[1]}`,
    `Q ${cInnerBarb.point[0]} ${cInnerBarb.point[1]} ${cInnerBarb.leave[0]} ${cInnerBarb.leave[1]}`,
    `L ${cInnerNotch.enter[0]} ${cInnerNotch.enter[1]}`,
    `Q ${cInnerNotch.point[0]} ${cInnerNotch.point[1]} ${cInnerNotch.leave[0]} ${cInnerNotch.leave[1]}`,
    `L ${ipx} ${py}`,
    `C ${roundCoordinate(ipx - 10)} ${roundCoordinate(py - 10)} ${roundCoordinate(crestLeftX + 16)} ${crestY} ${crestLeftX} ${crestY}`,
    "Z",
  ].join(" ");

  // Subtle specular ridge curve along the top fold crest (clipped inside frontPath on light mode).
  const crestHighlightPath = [
    `M ${crestLeftX} ${crestY}`,
    `L ${crestRightX} ${crestY}`,
    `C ${roundCoordinate(crestRightX + 16)} ${crestY} ${roundCoordinate(opx - 10)} ${roundCoordinate(py - 10)} ${opx} ${py}`,
  ].join(" ");

  // Shaded underside curl emerging from behind the backing plate edge (y = -S + 4) up to the crest tangent.
  const backOuterX = roundCoordinate(crestLeftX - 30);
  const tuckY = roundCoordinate(-S + 4);
  const undersidePath = [
    `M ${backOuterX} ${tuckY}`,
    `L ${backOuterX} ${py}`,
    `C ${backOuterX} ${roundCoordinate(py - PLATE.arch * 0.68)} ${roundCoordinate(backOuterX + 14)} ${crestY} ${roundCoordinate(crestLeftX + 4)} ${crestY}`,
    `L ${roundCoordinate(crestLeftX + 14)} ${crestY}`,
    `L ${roundCoordinate(ipx + 4)} ${tuckY}`,
    "Z",
  ].join(" ");

  return { frontPath, crestHighlightPath, undersidePath, crestY, plateTopY: py };
}

const RIBBON_GEOMETRY = Object.freeze(buildRibbonPaths());

function rotateClockwise([x, y], quarterTurns) {
  const turns = ((quarterTurns % 4) + 4) % 4;
  if (turns === 0) return [x, y];
  if (turns === 1) return [-y, x];
  if (turns === 2) return [-x, -y];
  return [y, -x];
}

export function layoutFoldedRibbonCycle(parameters, measureText, options = {}) {
  const treatment = styleGeometry(options);
  const textStyle = styleText(options);
  const shadowReach = cardShadowReach(options);

  const blocks = parameters.stages.map((stage, index) => wrapTitleBlock(
    { eyebrow: String(index + 1).padStart(2, "0"), title: stage.title, description: stage.description },
    {
      maxWidth: CARD.maxWidth,
      wordCap: Infinity,
      measureText,
      style: {
        title: textStyle.title,
        description: textStyle.description,
        gap: textStyle.gap,
      },
    },
  ));

  const contentWidth = Math.max(CARD.minWidth, ...blocks.map((block) => Math.ceil(block.width)));
  const contentHeight = Math.max(...blocks.map((block) => Math.ceil(block.height)));
  const cardWidth = evenCeil(contentWidth + treatment.padding * 2 + shadowReach);
  const cardHeight = evenCeil(contentHeight + treatment.padding * 2 + shadowReach);

  const centerRadius = PLATE.half + PLATE.arch;
  const sideGap = CARD.gapFromRibbon + treatment.spacing * 4;
  const rowGap = CARD.rowGap + treatment.spacing * 6;
  const cardsTotalHeight = cardHeight * 2 + rowGap;

  const width = evenCeil(cardWidth * 2 + sideGap * 2 + centerRadius * 2 + PLATE.margin * 2);
  const height = evenCeil(Math.max(centerRadius * 2, cardsTotalHeight) + PLATE.margin * 2);
  const cx = roundCoordinate(width / 2);
  const cy = roundCoordinate(height / 2);

  const leftCardX = roundCoordinate(cx - centerRadius - sideGap - cardWidth);
  const rightCardX = roundCoordinate(cx + centerRadius + sideGap);
  const topCardY = roundCoordinate(cy - rowGap / 2 - cardHeight);
  const bottomCardY = roundCoordinate(cy + rowGap / 2);

  // Clockwise starting at top-right: 0 top-right, 1 bottom-right, 2 bottom-left, 3 top-left.
  const slots = [
    { x: rightCardX, y: topCardY, anchor: "start" },
    { x: rightCardX, y: bottomCardY, anchor: "start" },
    { x: leftCardX, y: bottomCardY, anchor: "end" },
    { x: leftCardX, y: topCardY, anchor: "end" },
  ];

  const stages = parameters.stages.map((stage, index) => {
    const [ix, iy] = rotateClockwise(ARROW.iconCenter, index);
    return {
      index,
      icon: stage.icon,
      block: blocks[index],
      angle: index * 90,
      iconPosition: [roundCoordinate(cx + ix), roundCoordinate(cy + iy)],
      card: { ...slots[index], width: cardWidth, height: cardHeight },
    };
  });

  return {
    stages,
    center: { x: cx, y: cy },
    width,
    height,
    options,
    treatment,
    shadowReach,
  };
}

export function FoldedRibbonCycleBody({ layout }) {
  const theme = useTheme();
  const { stages, center, options, treatment, shadowReach } = layout;
  const isDark = theme.mode === "dark";
  const stageColors = itemColors(stages.length, {
    ...options,
    accent: options.accent ?? theme.colors.accent,
    palette: options.palette || theme.colors.palette,
  });

  const S = PLATE.half;
  const plateClipId = scopedId("folded-plate-clip", [center.x, center.y, S, PLATE.radius]);
  const platePath = roundedRectPath({ x: -S, y: -S, width: S * 2, height: S * 2, radius: PLATE.radius });
  const frontClipIds = stages.map((stage) => scopedId("folded-front-clip", [center.x, center.y, stage.index]));
  const frontGradIds = stages.map((stage, index) => scopedId("folded-front-grad", [stageColors[index], theme.colors.surface, theme.colors.strong, stage.index]));
  const underGradIds = stages.map((stage, index) => scopedId("folded-under-grad", [stageColors[index], theme.colors.strong, stage.index]));

  return (
    <g>
      <defs>
        <clipPath id={plateClipId}>
          <path d={platePath} />
        </clipPath>
        {!isDark && stages.map((stage, index) => {
          const color = stageColors[index];
          return (
            <React.Fragment key={stage.index}>
              <clipPath id={frontClipIds[index]}>
                <path d={RIBBON_GEOMETRY.frontPath} />
              </clipPath>
              <linearGradient
                id={frontGradIds[index]}
                gradientUnits="userSpaceOnUse"
                x1={-32}
                y1={RIBBON_GEOMETRY.crestY}
                x2={ARROW.tipX}
                y2={ARROW.tipY}
              >
                <stop offset="0" stopColor={mixHex(color, theme.colors.surface, 0.14)} />
                <stop offset="0.35" stopColor={color} />
                <stop offset="1" stopColor={mixHex(color, theme.colors.strong, 0.08)} />
              </linearGradient>
              <linearGradient
                id={underGradIds[index]}
                gradientUnits="userSpaceOnUse"
                x1={0}
                y1={RIBBON_GEOMETRY.plateTopY}
                x2={0}
                y2={RIBBON_GEOMETRY.crestY}
              >
                <stop offset="0" stopColor={mixHex(color, theme.colors.strong, 0.52)} />
                <stop offset="1" stopColor={mixHex(color, theme.colors.strong, 0.24)} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      <g transform={`translate(${center.x} ${center.y})`}>
        {/* Layer 1: Four shaded underside curls tucked behind the backing plate edges. */}
        {stages.map((stage, index) => {
          const color = stageColors[index];
          const fill = isDark ? mixHex(color, theme.colors.surface, 0.45) : `url(#${underGradIds[index]})`;
          return (
            <g key={`under-${stage.index}`} transform={`rotate(${stage.angle})`}>
              <path d={RIBBON_GEOMETRY.undersidePath} fill={fill} />
            </g>
          );
        })}

        {/* Layer 2: Central square backing plate. */}
        <Surface
          x={-S}
          y={-S}
          width={S * 2}
          height={S * 2}
          fill={theme.colors.soft}
          border={theme.colors.edge}
          radius={PLATE.radius}
          lift={false}
        />

        {/* Layer 3: Soft cast shadows of the four folded ribbons onto the backing plate. */}
        {!isDark && (
          <g clipPath={`url(#${plateClipId})`}>
            <g transform={`translate(${ARROW.shadowOffset[0]} ${ARROW.shadowOffset[1]})`}>
              {stages.map((stage) => (
                <g key={`shadow-${stage.index}`} transform={`rotate(${stage.angle})`}>
                  <path d={RIBBON_GEOMETRY.frontPath} fill={theme.colors.strong} fillOpacity={0.09} />
                </g>
              ))}
            </g>
          </g>
        )}

        {/* Layer 4: Four front folded diagonal ribbon arrows. */}
        {stages.map((stage, index) => {
          const color = stageColors[index];
          const fill = isDark ? color : `url(#${frontGradIds[index]})`;
          return (
            <g key={`front-${stage.index}`} transform={`rotate(${stage.angle})`}>
              <path d={RIBBON_GEOMETRY.frontPath} fill={fill} />
              {!isDark && (
                <g clipPath={`url(#${frontClipIds[index]})`}>
                  <path
                    d={RIBBON_GEOMETRY.crestHighlightPath}
                    fill="none"
                    stroke={theme.colors.surface}
                    strokeWidth={2}
                    strokeOpacity={0.28}
                    strokeLinecap="round"
                  />
                </g>
              )}
            </g>
          );
        })}
      </g>

      {/* Layer 5: Upright high-contrast icons centered inside each arrowhead. */}
      {stages.map((stage, index) => {
        const color = stageColors[index];
        const [ix, iy] = stage.iconPosition;
        return (
          <Icon
            key={`icon-${stage.index}`}
            icon={stage.icon}
            x={roundCoordinate(ix - ARROW.iconSize / 2)}
            y={roundCoordinate(iy - ARROW.iconSize / 2)}
            size={ARROW.iconSize}
            color={textOn(color)}
          />
        );
      })}

      {/* Layer 6: Symmetrical flanking stage cards paired by quadrant and stage accent. */}
      {stages.map((stage, index) => {
        const color = stageColors[index];
        const { x, y, width, height, anchor } = stage.card;
        const innerWidth = width - shadowReach;
        const innerHeight = height - shadowReach;
        const textX = anchor === "end" ? roundCoordinate(x + innerWidth - treatment.padding) : roundCoordinate(x + treatment.padding);
        const textY = roundCoordinate(y + (innerHeight - stage.block.height) / 2);
        const accentTextColor = options.cardFill === "solid"
          ? undefined
          : accentPaint(color, options.cardFill === "tinted" ? "tint" : "outline", theme).text;
        return (
          <StyleCard
            key={`card-${stage.index}`}
            x={x}
            y={y}
            width={width}
            height={height}
            color={color}
            treatment={treatment}
          >
            <TitleBlock
              titleBlock={stage.block}
              x={textX}
              y={textY}
              anchor={anchor}
              eyebrowColor={accentTextColor}
              textColor={accentTextColor}
            />
          </StyleCard>
        );
      })}
    </g>
  );
}
