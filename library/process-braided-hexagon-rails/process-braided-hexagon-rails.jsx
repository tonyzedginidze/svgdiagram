import React from "react";
import {
  Connector,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Marker,
  StableIcon,
  Surface,
  TYPE_SCALE,
  TextLines,
  accentShade,
  centeredBaseline,
  evenCeil,
  markerExtent,
  mixHex,
  rampColors,
  roundCoordinate,
  roundedPolygonPath,
  scopedId,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// Hexagonal tile and parallel braided rail geometry.
const HEX = Object.freeze({
  halfH: 52,
  flatHalfW: 32,
  bevelRun: 30,
  cornerR: 11,
  railGap: 18,
  railWidth: 9,
  railCornerR: 15,
  railCapExtend: 4,
  iconSize: 20,
  labelMaxW: 72,
  crossingHalfLen: 20,
  shadowSpan: 15,
});

// Alternating top and bottom callout cards anchored to the foreground rail crests.
const CARD = Object.freeze({
  width: 224,
  padX: 14,
  padY: 11,
  titleGap: 4,
  radius: 10,
  stemGap: 16,
  outerPad: 8,
});

function toward(a, b, dist) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (!len || dist <= 0) return [roundCoordinate(a[0]), roundCoordinate(a[1])];
  const d = Math.min(dist, len / 2);
  return [roundCoordinate(a[0] + ((b[0] - a[0]) * d) / len), roundCoordinate(a[1] + ((b[1] - a[1]) * d) / len)];
}

function roundedOpenPolylinePath(points, radius) {
  const cmds = [`M${roundCoordinate(points[0][0])} ${roundCoordinate(points[0][1])}`];
  for (let i = 1; i < points.length - 1; i += 1) {
    const enter = toward(points[i], points[i - 1], radius);
    const leave = toward(points[i], points[i + 1], radius);
    cmds.push(`L${enter[0]} ${enter[1]}Q${roundCoordinate(points[i][0])} ${roundCoordinate(points[i][1])} ${leave[0]} ${leave[1]}`);
  }
  const last = points.at(-1);
  cmds.push(`L${roundCoordinate(last[0])} ${roundCoordinate(last[1])}`);
  return cmds.join("");
}

function segmentStripPolygon(x1, y1, x2, y2, halfWidth) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * halfWidth;
  const ny = (dx / len) * halfWidth;
  const pts = [
    [x1 + nx, y1 + ny],
    [x2 + nx, y2 + ny],
    [x2 - nx, y2 - ny],
    [x1 - nx, y1 - ny],
  ];
  return `M${pts.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}Z`;
}

export function layoutBraidedHexagonRails(parameters, measureText, options = {}) {
  const { steps } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);
  const count = steps.length;

  const labelStyle = { ...TYPE_SCALE.bodyStrong, size: 12.5, lineSpacing: 15 };
  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14.5, typography.title.size),
    lineSpacing: Math.min(19, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const markerR = markerExtent("md", "ring");

  const cardTextW = CARD.width - CARD.padX * 2;
  const measured = steps.map((step, index) => {
    const labelBlock = wrapLines(step.label, { style: labelStyle, maxWidth: HEX.labelMaxW, measureText });
    const titleBlock = wrapLines(step.title, { style: titleStyle, maxWidth: cardTextW, measureText });
    const descBlock = wrapLines(step.description, { style: descStyle, maxWidth: cardTextW, measureText });
    const cardHeight = evenCeil(CARD.padY * 2 + titleBlock.height + CARD.titleGap + descBlock.height);
    return {
      index,
      code: String(index + 1).padStart(2, "0"),
      step,
      labelBlock,
      titleBlock,
      descBlock,
      cardHeight,
      isTop: index % 2 === 0,
    };
  });

  const topCardH = Math.max(...measured.filter((m) => m.isTop).map((m) => m.cardHeight));
  const botCardH = Math.max(...measured.filter((m) => !m.isTop).map((m) => m.cardHeight));

  // Exact parallel offset geometry so both braided rails stay uniformly spaced from every 60-degree hex bevel.
  const bevelLen = Math.hypot(HEX.halfH, HEX.bevelRun);
  const railYOff = HEX.halfH + HEX.railGap;
  const cornerDx = HEX.flatHalfW + (HEX.railGap * (bevelLen - HEX.bevelRun)) / HEX.halfH;
  const crossHalf = HEX.flatHalfW + HEX.bevelRun + (HEX.railGap * bevelLen) / HEX.halfH;
  const pitch = roundCoordinate(2 * crossHalf);

  const firstCenterX = evenCeil(Math.max(CARD.width / 2 + 4, HEX.flatHalfW + HEX.railCapExtend + 12));
  const lastCenterX = roundCoordinate(firstCenterX + (count - 1) * pitch);
  const width = evenCeil(lastCenterX + firstCenterX);

  const stemLen = CARD.stemGap + geom.spacing * 3;
  const cy = roundCoordinate(CARD.outerPad + topCardH + stemLen + markerR + railYOff);
  const height = evenCeil(cy + railYOff + markerR + stemLen + botCardH + CARD.outerPad);

  const railTopY = roundCoordinate(cy - railYOff);
  const railBotY = roundCoordinate(cy + railYOff);

  const tiles = measured.map((m) => {
    const cx = roundCoordinate(firstCenterX + m.index * pitch);
    const isFirst = m.index === 0;
    const isLast = m.index === count - 1;
    const A = HEX.flatHalfW;
    const B = HEX.bevelRun;
    const H = HEX.halfH;

    let pts;
    let contentCx = cx;
    if (isFirst) {
      pts = [
        [cx - A, cy - H],
        [cx + A, cy - H],
        [cx + A + B, cy],
        [cx + A, cy + H],
        [cx - A, cy + H],
      ];
      contentCx = roundCoordinate(cx + 4);
    } else if (isLast) {
      pts = [
        [cx - A, cy - H],
        [cx + A, cy - H],
        [cx + A, cy + H],
        [cx - A, cy + H],
        [cx - A - B, cy],
      ];
      contentCx = roundCoordinate(cx - 4);
    } else {
      pts = [
        [cx - A, cy - H],
        [cx + A, cy - H],
        [cx + A + B, cy],
        [cx + A, cy + H],
        [cx - A, cy + H],
        [cx - A - B, cy],
      ];
    }

    const path = roundedPolygonPath(pts, HEX.cornerR);
    const markerY = m.isTop ? railTopY : railBotY;
    const cardH = m.isTop ? topCardH : botCardH;
    const cardX = roundCoordinate(cx - CARD.width / 2);
    const cardY = m.isTop
      ? roundCoordinate(markerY - markerR - stemLen - cardH)
      : roundCoordinate(markerY + markerR + stemLen);
    const stemY1 = m.isTop ? roundCoordinate(cardY + cardH + 2) : roundCoordinate(markerY + markerR + 2);
    const stemY2 = m.isTop ? roundCoordinate(markerY - markerR - 2) : roundCoordinate(cardY - 2);

    return {
      ...m,
      cx,
      cy,
      contentCx,
      isFirst,
      isLast,
      path,
      topEdgeX1: roundCoordinate(cx - A + HEX.cornerR * 0.6),
      topEdgeX2: roundCoordinate(cx + A - HEX.cornerR * 0.6),
      topEdgeY: roundCoordinate(cy - H + 0.75),
      markerY,
      card: {
        x: cardX,
        y: cardY,
        width: CARD.width,
        height: cardH,
        stemY1,
        stemY2,
      },
    };
  });

  // Build the two braided rails: foreground starts top (y = railTopY) at step 0, background starts bottom (y = railBotY).
  const xStart = roundCoordinate(firstCenterX - HEX.flatHalfW - HEX.railCapExtend);
  const xEnd = roundCoordinate(lastCenterX + HEX.flatHalfW + HEX.railCapExtend);
  const fgPoints = [];
  const bgPoints = [];

  for (let i = 0; i < count; i += 1) {
    const cx = tiles[i].cx;
    const fgY = i % 2 === 0 ? railTopY : railBotY;
    const bgY = i % 2 === 0 ? railBotY : railTopY;
    if (i === 0) {
      fgPoints.push([xStart, fgY]);
      bgPoints.push([xStart, bgY]);
    } else {
      fgPoints.push([roundCoordinate(cx - cornerDx), fgY]);
      bgPoints.push([roundCoordinate(cx - cornerDx), bgY]);
    }
    if (i === count - 1) {
      fgPoints.push([xEnd, fgY]);
      bgPoints.push([xEnd, bgY]);
    } else {
      fgPoints.push([roundCoordinate(cx + cornerDx), fgY]);
      bgPoints.push([roundCoordinate(cx + cornerDx), bgY]);
    }
  }

  const fgRailPath = roundedOpenPolylinePath(fgPoints, HEX.railCornerR);
  const bgRailPath = roundedOpenPolylinePath(bgPoints, HEX.railCornerR);

  // Build exact over-under crossing geometry between consecutive tiles.
  const crossings = [];
  const diagLen = Math.hypot(pitch - 2 * cornerDx, 2 * railYOff);
  const ux = (pitch - 2 * cornerDx) / diagLen;
  const uy = (2 * railYOff) / diagLen;

  for (let i = 0; i < count - 1; i += 1) {
    const crossX = roundCoordinate((tiles[i].cx + tiles[i + 1].cx) / 2);
    const fgGoesDown = i % 2 === 0;
    const fgDirY = fgGoesDown ? uy : -uy;
    const bgDirY = fgGoesDown ? -uy : uy;

    // Alternate which strand passes over at each crossing for a true woven braid.
    const fgOver = i % 2 === 0;
    const overDirY = fgOver ? fgDirY : bgDirY;
    const underDirY = fgOver ? bgDirY : fgDirY;

    const L = HEX.crossingHalfLen;
    const overSeg = {
      x1: roundCoordinate(crossX - ux * L),
      y1: roundCoordinate(cy - overDirY * L),
      x2: roundCoordinate(crossX + ux * L),
      y2: roundCoordinate(cy + overDirY * L),
    };
    const underSeg = {
      x1: roundCoordinate(crossX - ux * L),
      y1: roundCoordinate(cy - underDirY * L),
      x2: roundCoordinate(crossX + ux * L),
      y2: roundCoordinate(cy + underDirY * L),
    };

    // Normal perpendicular to the over-rail for smooth cast-shadow gradient on the under-rail.
    const nx = -overDirY;
    const ny = ux;
    const shadowHalf = HEX.railWidth / 2 + HEX.shadowSpan;

    crossings.push({
      index: i,
      crossX,
      crossY: cy,
      fgOver,
      overSeg,
      underSeg,
      underClipPath: segmentStripPolygon(underSeg.x1, underSeg.y1, underSeg.x2, underSeg.y2, HEX.railWidth / 2 + 0.5),
      shadowRectPath: segmentStripPolygon(overSeg.x1, overSeg.y1, overSeg.x2, overSeg.y2, shadowHalf),
      shadowGrad: {
        x1: roundCoordinate(crossX - nx * shadowHalf),
        y1: roundCoordinate(cy - ny * shadowHalf),
        x2: roundCoordinate(crossX + nx * shadowHalf),
        y2: roundCoordinate(cy + ny * shadowHalf),
      },
    });
  }

  return {
    width,
    height,
    cy,
    tiles,
    fgRailPath,
    bgRailPath,
    crossings,
  };
}

export function BraidedHexagonRailsBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const baseAccent = options.accent || colors.accent;

  // Progressive tonal ramp from calm light wash (step 01) to deep saturated anchor (final step).
  const deepEnd = mixHex(baseAccent, colors.strong, isDark ? 0.14 : 0.24);
  const tileFills = rampColors(deepEnd, layout.tiles.length, {
    faintest: isDark ? 0.56 : 0.72,
    deepest: 0,
    theme,
  });

  const fgRailColor = isDark ? mixHex(colors.strong, colors.line, 0.35) : mixHex(colors.strong, colors.muted, 0.42);
  const fgRailHi = mixHex(fgRailColor, "#ffffff", isDark ? 0.18 : 0.28);
  const bgRailColor = isDark ? mixHex(colors.line, colors.surface, 0.45) : mixHex(colors.line, colors.edge, 0.35);
  const bgRailHi = mixHex(bgRailColor, "#ffffff", isDark ? 0.1 : 0.32);

  const shadowEdgePct = roundCoordinate(((HEX.railWidth / 2) / (HEX.railWidth / 2 + HEX.shadowSpan)) * 100);
  const shadowMidPct = roundCoordinate(((HEX.railWidth / 2 + 5) / (HEX.railWidth / 2 + HEX.shadowSpan)) * 100);

  return (
    <g className="process-braided-hexagon-rails">
      <defs>
        {layout.tiles.map((tile) => {
          const fill = tileFills[tile.index];
          const gradId = scopedId("bhr-hex", [tile.index, fill, tile.cx, tile.cy, isDark ? 1 : 0]);
          const lit = mixHex(fill, "#ffffff", isDark ? 0.08 : 0.14);
          const deep = mixHex(fill, colors.strong, isDark ? 0.18 : 0.09);
          return (
            <linearGradient
              key={`hg-${tile.index}`}
              id={gradId}
              x1={tile.cx}
              y1={roundCoordinate(tile.cy - HEX.halfH)}
              x2={tile.cx}
              y2={roundCoordinate(tile.cy + HEX.halfH)}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={lit} />
              <stop offset="55%" stopColor={fill} />
              <stop offset="100%" stopColor={deep} />
            </linearGradient>
          );
        })}

        {layout.crossings.map((c) => {
          const clipId = scopedId("bhr-uclip", [c.index, c.crossX, c.crossY]);
          const gradId = scopedId("bhr-shd", [c.index, c.crossX, c.crossY, isDark ? 1 : 0]);
          const shadowColor = colors.strong;
          const peakOpacity = isDark ? 0.62 : 0.42;
          const midOpacity = isDark ? 0.26 : 0.16;
          return (
            <React.Fragment key={`cd-${c.index}`}>
              <clipPath id={clipId}>
                <path d={c.underClipPath} />
              </clipPath>
              <linearGradient
                id={gradId}
                x1={c.shadowGrad.x1}
                y1={c.shadowGrad.y1}
                x2={c.shadowGrad.x2}
                y2={c.shadowGrad.y2}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={shadowColor} stopOpacity={0} />
                <stop offset={`${50 - shadowMidPct / 2}%`} stopColor={shadowColor} stopOpacity={midOpacity} />
                <stop offset={`${50 - shadowEdgePct / 2}%`} stopColor={shadowColor} stopOpacity={peakOpacity} />
                <stop offset={`${50 + shadowEdgePct / 2}%`} stopColor={shadowColor} stopOpacity={peakOpacity} />
                <stop offset={`${50 + shadowMidPct / 2}%`} stopColor={shadowColor} stopOpacity={midOpacity} />
                <stop offset="100%" stopColor={shadowColor} stopOpacity={0} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Layer 1: Continuous background and foreground braided rails */}
      <g className="braid-rails-base">
        <path
          d={layout.bgRailPath}
          fill="none"
          stroke={bgRailColor}
          strokeWidth={HEX.railWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={layout.bgRailPath}
          fill="none"
          stroke={bgRailHi}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity={0.5}
        />
        <path
          d={layout.fgRailPath}
          fill="none"
          stroke={fgRailColor}
          strokeWidth={HEX.railWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={layout.fgRailPath}
          fill="none"
          stroke={fgRailHi}
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity={0.45}
        />
      </g>

      {/* Layer 2: True alternating over-under braid crossings with clipped cast shadows */}
      {layout.crossings.map((c) => {
        const clipId = scopedId("bhr-uclip", [c.index, c.crossX, c.crossY]);
        const gradId = scopedId("bhr-shd", [c.index, c.crossX, c.crossY, isDark ? 1 : 0]);
        const overColor = c.fgOver ? fgRailColor : bgRailColor;
        const overHi = c.fgOver ? fgRailHi : bgRailHi;
        return (
          <g key={`cx-${c.index}`} className="braid-crossing">
            <g clipPath={`url(#${clipId})`}>
              <path d={c.shadowRectPath} fill={`url(#${gradId})`} />
            </g>
            <line
              x1={c.overSeg.x1}
              y1={c.overSeg.y1}
              x2={c.overSeg.x2}
              y2={c.overSeg.y2}
              stroke={overColor}
              strokeWidth={HEX.railWidth}
              strokeLinecap="butt"
            />
            <line
              x1={c.overSeg.x1}
              y1={c.overSeg.y1}
              x2={c.overSeg.x2}
              y2={c.overSeg.y2}
              stroke={overHi}
              strokeWidth={1.5}
              strokeLinecap="butt"
              strokeOpacity={0.48}
            />
          </g>
        );
      })}

      {/* Layer 3: Progressive rounded hexagon step tiles with icon, numeral, and phase label */}
      {layout.tiles.map((tile) => {
        const fill = tileFills[tile.index];
        const gradId = scopedId("bhr-hex", [tile.index, fill, tile.cx, tile.cy, isDark ? 1 : 0]);
        const ink = textOn(fill);
        const rimColor = mixHex(fill, "#ffffff", isDark ? 0.2 : 0.48);

        // Optically stack numeral + icon + phase label centered inside each hexagon.
        const totalInnerH = 18 + 6 + HEX.iconSize + 6 + tile.labelBlock.height;
        const startY = roundCoordinate(tile.cy - totalInnerH / 2);
        const numY = centeredBaseline(startY, { size: 17, lineSpacing: 18 });
        const iconY = roundCoordinate(startY + 18 + 6);
        const labelY = roundCoordinate(iconY + HEX.iconSize + 6);

        return (
          <g key={`tile-${tile.index}`} className="braid-hex-tile">
            <path
              d={tile.path}
              fill={`url(#${gradId})`}
              stroke={mixHex(fill, colors.strong, isDark ? 0.25 : 0.1)}
              strokeWidth={LINE_WIDTHS.hairline}
            />
            <line
              x1={tile.topEdgeX1}
              y1={tile.topEdgeY}
              x2={tile.topEdgeX2}
              y2={tile.topEdgeY}
              stroke={rimColor}
              strokeWidth={LINE_WIDTHS.hairline}
              strokeOpacity={0.55}
            />
            <text
              x={tile.contentCx}
              y={numY}
              textAnchor="middle"
              fontSize={17}
              fontWeight={FONT_WEIGHTS.bold}
              fill={ink}
            >
              {tile.code}
            </text>
            <StableIcon
              icon={tile.step.icon}
              x={roundCoordinate(tile.contentCx - HEX.iconSize / 2)}
              y={iconY}
              size={HEX.iconSize}
              color={ink}
            />
            <TextLines
              textLines={tile.labelBlock}
              x={tile.contentCx}
              y={labelY}
              anchor="middle"
              textColor={ink}
            />
          </g>
        );
      })}

      {/* Layer 4: Anchor markers on the foreground rail crests and alternating callout cards */}
      {layout.tiles.map((tile) => {
        const tileColor = tileFills[tile.index];
        const accentColor = accentShade(baseAccent, theme);
        const { card } = tile;
        const titleY = roundCoordinate(card.y + CARD.padY);
        const descY = roundCoordinate(titleY + tile.titleBlock.height + CARD.titleGap);
        const textX = roundCoordinate(card.x + card.width / 2);

        return (
          <g key={`callout-${tile.index}`} className="braid-callout">
            <Connector
              x1={tile.cx}
              y1={card.stemY1}
              x2={tile.cx}
              y2={card.stemY2}
              color={mixHex(fgRailColor, colors.line, 0.4)}
              lineWidth={LINE_WIDTHS.hairline}
              dash="dotted"
            />
            <Marker
              x={tile.cx}
              y={tile.markerY}
              size="md"
              kind="ring"
              color={tile.index === 0 ? baseAccent : tileColor}
              backdrop={colors.surface}
            />
            <Surface
              x={card.x}
              y={card.y}
              width={card.width}
              height={card.height}
              fill={colors.surface}
              border={colors.edge}
              borderWidth={LINE_WIDTHS.hairline}
              radius={CARD.radius}
              lift={false}
              finish="flat"
            />
            <TextLines
              textLines={tile.titleBlock}
              x={textX}
              y={titleY}
              anchor="middle"
              textColor={accentColor}
            />
            <TextLines
              textLines={tile.descBlock}
              x={textX}
              y={descY}
              anchor="middle"
              textColor={colors.body}
            />
          </g>
        );
      })}
    </g>
  );
}
