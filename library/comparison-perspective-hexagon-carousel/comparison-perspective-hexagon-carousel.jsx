import React from "react";
import {
  LINE_WIDTHS,
  StableIcon,
  TYPE_SCALE,
  TextLines,
  evenCeil,
  mixHex,
  roundCoordinate,
  roundedPolygonPath,
  scopedId,
  styleText,
  textOn,
  useTheme,
  wrapLines,
} from "svgdiagram-ai/kit";

// Base flat-top rounded hexagon proportions for the front hero plate (scale = 1.0).
const HEX = Object.freeze({
  flatHalfW: 72,
  bevelRun: 64,
  halfH: 118,
  cornerR: 34,
  heroIconSize: 38,
  flankIconSize: 30,
  titleGap: 7,
  iconGap: 12,
  topPad: 14,
  bottomPad: 22,
  sidePad: 18,
});

// 3D perspective carousel ring stations ordered back-to-front for natural painter's depth.
// Depth 4 = farthest back pair, 3 = upper-back pair, 2 = outer wing pair, 1 = flanking data pair, 0 = front hero.
const RING_STATIONS = Object.freeze([
  { id: "back-left", side: -1, depth: 4, dx: -116, dy: -158, scale: 0.44, borderW: 2.5 },
  { id: "back-right", side: 1, depth: 4, dx: 116, dy: -158, scale: 0.44, borderW: 2.5 },
  { id: "midback-left", side: -1, depth: 3, dx: -206, dy: -124, scale: 0.56, borderW: 2.8 },
  { id: "midback-right", side: 1, depth: 3, dx: 206, dy: -124, scale: 0.56, borderW: 2.8 },
  { id: "wing-left", side: -1, depth: 2, dx: -264, dy: -66, scale: 0.7, borderW: 3 },
  { id: "wing-right", side: 1, depth: 2, dx: 264, dy: -66, scale: 0.7, borderW: 3 },
  { id: "flank-left", side: -1, depth: 1, dx: -196, dy: -22, scale: 0.86, borderW: 3.5, cardIndex: 0 },
  { id: "flank-right", side: 1, depth: 1, dx: 196, dy: -22, scale: 0.86, borderW: 3.5, cardIndex: 1 },
  { id: "hero", side: 0, depth: 0, dx: 0, dy: 0, scale: 1, borderW: 4, isHero: true },
]);

function flatTopHexPoints(cx, cy, scale) {
  const A = HEX.flatHalfW * scale;
  const B = HEX.bevelRun * scale;
  const H = HEX.halfH * scale;
  return [
    [roundCoordinate(cx - A), roundCoordinate(cy - H)],
    [roundCoordinate(cx + A), roundCoordinate(cy - H)],
    [roundCoordinate(cx + A + B), roundCoordinate(cy)],
    [roundCoordinate(cx + A), roundCoordinate(cy + H)],
    [roundCoordinate(cx - A), roundCoordinate(cy + H)],
    [roundCoordinate(cx - A - B), roundCoordinate(cy)],
  ];
}

function flatTopHexPath(cx, cy, scale) {
  return roundedPolygonPath(flatTopHexPoints(cx, cy, scale), roundCoordinate(HEX.cornerR * scale));
}

export function layoutPerspectiveHexagonCarousel(parameters, measureText, options = {}) {
  const { hero, cards } = parameters;
  const typography = styleText(options);

  const heroTitleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(17, typography.title.size + 1),
    lineSpacing: Math.min(22, typography.title.lineSpacing + 1),
  };
  const flankTitleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(14.5, typography.title.size),
    lineSpacing: Math.min(19, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;

  // Measure hero content inside its flat-top hexagon clear width.
  const heroTextW = 178;
  const heroTitleBlock = wrapLines(hero.title, { style: heroTitleStyle, maxWidth: heroTextW, measureText });
  const heroDescBlock = wrapLines(hero.description, { style: descStyle, maxWidth: heroTextW, measureText });
  const heroContentH = HEX.heroIconSize + HEX.iconGap + heroTitleBlock.height + HEX.titleGap + heroDescBlock.height;

  // Measure left/right flanking card content inside the uncovered clear zone of each flanking hexagon.
  const flankTextW = 136;
  const measuredFlanks = cards.map((card) => {
    const titleBlock = wrapLines(card.title, { style: flankTitleStyle, maxWidth: flankTextW, measureText });
    const descBlock = wrapLines(card.description, { style: descStyle, maxWidth: flankTextW, measureText });
    const contentH = HEX.flankIconSize + HEX.iconGap - 2 + titleBlock.height + HEX.titleGap - 1 + descBlock.height;
    return { card, titleBlock, descBlock, contentH };
  });

  // Compute exact canvas extents from all 9 perspective stations.
  const minRelX = Math.min(...RING_STATIONS.map((s) => s.dx - (HEX.flatHalfW + HEX.bevelRun) * s.scale - s.borderW));
  const maxRelX = Math.max(...RING_STATIONS.map((s) => s.dx + (HEX.flatHalfW + HEX.bevelRun) * s.scale + s.borderW));
  const minRelY = Math.min(...RING_STATIONS.map((s) => s.dy - HEX.halfH * s.scale - s.borderW));
  const maxRelY = Math.max(...RING_STATIONS.map((s) => s.dy + HEX.halfH * s.scale + s.borderW));

  const cx = roundCoordinate(HEX.sidePad - minRelX);
  const cy = roundCoordinate(HEX.topPad - minRelY);
  const width = evenCeil(cx + maxRelX + HEX.sidePad);
  const height = evenCeil(cy + maxRelY + HEX.bottomPad);

  const plates = RING_STATIONS.map((station) => {
    const px = roundCoordinate(cx + station.dx);
    const py = roundCoordinate(cy + station.dy);
    const halfH = roundCoordinate(HEX.halfH * station.scale);
    const path = flatTopHexPath(px, py, station.scale);
    const innerRimPath = flatTopHexPath(px, py, station.scale * 0.965);

    let content = null;
    if (station.isHero) {
      const startY = roundCoordinate(py - heroContentH / 2);
      content = {
        cx: px,
        icon: hero.icon,
        iconSize: HEX.heroIconSize,
        iconY: startY,
        titleBlock: heroTitleBlock,
        titleY: roundCoordinate(startY + HEX.heroIconSize + HEX.iconGap),
        descBlock: heroDescBlock,
        descY: roundCoordinate(startY + HEX.heroIconSize + HEX.iconGap + heroTitleBlock.height + HEX.titleGap),
      };
    } else if (station.cardIndex !== undefined) {
      const m = measuredFlanks[station.cardIndex];
      // Shift text slightly outward away from the overlapping front hero bevel.
      const textCx = roundCoordinate(px + station.side * 12);
      const startY = roundCoordinate(py - m.contentH / 2);
      content = {
        cx: textCx,
        icon: m.card.icon,
        iconSize: HEX.flankIconSize,
        iconY: startY,
        titleBlock: m.titleBlock,
        titleY: roundCoordinate(startY + HEX.flankIconSize + HEX.iconGap - 2),
        descBlock: m.descBlock,
        descY: roundCoordinate(startY + HEX.flankIconSize + HEX.iconGap - 2 + m.titleBlock.height + HEX.titleGap - 1),
      };
    }

    return {
      ...station,
      px,
      py,
      halfH,
      path,
      innerRimPath,
      content,
    };
  });

  // Precompute foreground-to-background overlap shadow casters for realistic 3D depth separation.
  const plateById = new Map(plates.map((p) => [p.id, p]));
  const shadowPairs = [
    { receiver: "midback-left", caster: "wing-left", shiftX: 6, shiftY: -6 },
    { receiver: "midback-right", caster: "wing-right", shiftX: -6, shiftY: -6 },
    { receiver: "wing-left", caster: "flank-left", shiftX: -8, shiftY: -4 },
    { receiver: "wing-right", caster: "flank-right", shiftX: 8, shiftY: -4 },
    { receiver: "flank-left", caster: "hero", shiftX: -10, shiftY: -2 },
    { receiver: "flank-right", caster: "hero", shiftX: 10, shiftY: -2 },
  ].map((pair) => {
    const caster = plateById.get(pair.caster);
    return {
      ...pair,
      nearPath: flatTopHexPath(caster.px + pair.shiftX * 0.45, caster.py + pair.shiftY * 0.45, caster.scale * 1.015),
      farPath: flatTopHexPath(caster.px + pair.shiftX, caster.py + pair.shiftY, caster.scale * 1.03),
    };
  });
  const shadowsByReceiver = new Map(shadowPairs.map((s) => [s.receiver, s]));

  return {
    width,
    height,
    cx,
    cy,
    heroBottom: roundCoordinate(cy + HEX.halfH),
    plates,
    shadowsByReceiver,
  };
}

export function PerspectiveHexagonCarouselBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const baseAccent = options.accent || colors.accent;

  // Depth-graded single-hue progression: luminous front hero receding into deep shaded background plates.
  const depthFill = (depth) => {
    if (isDark) {
      const darkMix = [0, 0.22, 0.44, 0.62, 0.74][depth];
      return darkMix === 0 ? baseAccent : mixHex(baseAccent, colors.surface, darkMix);
    }
    const lightMix = [0, 0.16, 0.34, 0.5, 0.66][depth];
    return lightMix === 0 ? mixHex(baseAccent, "#ffffff", 0.08) : mixHex(baseAccent, colors.strong, lightMix);
  };

  const plateStroke = isDark ? colors.surface : "#ffffff";

  return (
    <g className="comparison-perspective-hexagon-carousel">
      <defs>
        {layout.plates.map((plate) => {
          const fill = depthFill(plate.depth);
          const gradId = scopedId("phc-hex", [plate.id, fill, plate.px, plate.py, isDark ? 1 : 0]);
          const clipId = scopedId("phc-clip", [plate.id, plate.px, plate.py]);
          const lit = mixHex(fill, "#ffffff", isDark ? 0.1 : plate.depth === 0 ? 0.2 : 0.12);
          const deep = mixHex(fill, colors.strong, isDark ? 0.22 : 0.12);
          return (
            <React.Fragment key={`defs-${plate.id}`}>
              <linearGradient
                id={gradId}
                x1={plate.px}
                y1={roundCoordinate(plate.py - plate.halfH)}
                x2={plate.px}
                y2={roundCoordinate(plate.py + plate.halfH)}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={lit} />
                <stop offset="56%" stopColor={fill} />
                <stop offset="100%" stopColor={deep} />
              </linearGradient>
              <clipPath id={clipId}>
                <path d={plate.path} />
              </clipPath>
            </React.Fragment>
          );
        })}
      </defs>

      {/* Quiet grounded floor shadows under the front hero and flanking plates (light mode only) */}
      {!isDark ? (
        <g className="carousel-floor-shadows">
          <ellipse cx={roundCoordinate(layout.cx - 196)} cy={roundCoordinate(layout.heroBottom - 6)} rx={74} ry={6} fill={colors.strong} fillOpacity={0.05} />
          <ellipse cx={roundCoordinate(layout.cx + 196)} cy={roundCoordinate(layout.heroBottom - 6)} rx={74} ry={6} fill={colors.strong} fillOpacity={0.05} />
          <ellipse cx={layout.cx} cy={roundCoordinate(layout.heroBottom + 10)} rx={96} ry={7} fill={colors.strong} fillOpacity={0.08} />
        </g>
      ) : null}

      {/* Perspective plates painted back-to-front with clipped foreground cast shadows */}
      {layout.plates.map((plate) => {
        const fill = depthFill(plate.depth);
        const gradId = scopedId("phc-hex", [plate.id, fill, plate.px, plate.py, isDark ? 1 : 0]);
        const clipId = scopedId("phc-clip", [plate.id, plate.px, plate.py]);
        const shadow = layout.shadowsByReceiver.get(plate.id);
        const ink = textOn(fill);
        const rimColor = mixHex(fill, "#ffffff", isDark ? 0.18 : 0.45);

        return (
          <g key={plate.id} className={`carousel-plate carousel-depth-${plate.depth}`}>
            <path
              d={plate.path}
              fill={`url(#${gradId})`}
              stroke={plateStroke}
              strokeWidth={plate.borderW}
              strokeLinejoin="round"
            />
            {plate.depth <= 1 ? (
              <path
                d={plate.innerRimPath}
                fill="none"
                stroke={rimColor}
                strokeWidth={LINE_WIDTHS.hairline}
                strokeOpacity={0.32}
              />
            ) : null}

            {/* Clipped depth cast shadow from the nearer overlapping plate */}
            {shadow ? (
              <g clipPath={`url(#${clipId})`}>
                <path d={shadow.farPath} fill={colors.strong} fillOpacity={isDark ? 0.22 : 0.11} />
                <path d={shadow.nearPath} fill={colors.strong} fillOpacity={isDark ? 0.28 : 0.14} />
              </g>
            ) : null}

            {/* Foreground card content (hero + left/right flanking peers) */}
            {plate.content ? (
              <g className="carousel-plate-content">
                <StableIcon
                  icon={plate.content.icon}
                  x={roundCoordinate(plate.content.cx - plate.content.iconSize / 2)}
                  y={plate.content.iconY}
                  size={plate.content.iconSize}
                  color={ink}
                />
                <TextLines
                  textLines={plate.content.titleBlock}
                  x={plate.content.cx}
                  y={plate.content.titleY}
                  anchor="middle"
                  textColor={ink}
                />
                <TextLines
                  textLines={plate.content.descBlock}
                  x={plate.content.cx}
                  y={plate.content.descY}
                  anchor="middle"
                  textColor={ink}
                  opacity={0.9}
                />
              </g>
            ) : null}
          </g>
        );
      })}
    </g>
  );
}
