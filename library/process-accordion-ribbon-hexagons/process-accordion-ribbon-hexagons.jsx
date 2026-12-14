import React from "react";
import {
  Connector,
  FONT_WEIGHTS,
  LINE_WIDTHS,
  Marker,
  StableIcon,
  TYPE_SCALE,
  TextLines,
  accentShade,
  centeredBaseline,
  evenCeil,
  markerExtent,
  mixHex,
  roundCoordinate,
  roundedPolygonPath,
  scopedId,
  seriesColors,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// Folded accordion ribbon panel, back fold-back strap, and hexagon medallion geometry.
const RIBBON = Object.freeze({
  panelWidth: 66,
  ribbonHeight: 196,
  slant: 26,
  cornerRadius: 30,
  backVertHeight: 74,
  hexOuterR: 45,
  hexInnerR: 36,
  hexOuterCorner: 9,
  hexInnerCorner: 7,
  hexOffsetY: 6,
  iconSize: 28,
  numberSize: 16,
  numberOffsetY: 28,
  chevronSize: 8.5,
  minPitch: 132,
});

// Alternating top and bottom captions and quiet stems.
const CAPTION = Object.freeze({
  baseWidth: 196,
  colGap: 24,
  titleGap: 4,
  stemGap: 24,
  padX: 18,
  padY: 16,
});

function buildFrontPanelPath(cx, topY) {
  const halfW = RIBBON.panelWidth / 2;
  const halfS = RIBBON.slant / 2;
  const botY = topY + RIBBON.ribbonHeight;

  const tl = [cx - halfW + halfS, topY];
  const tr = [cx + halfW + halfS, topY];
  const br = [cx + halfW - halfS, botY];
  const bl = [cx - halfW - halfS, botY];

  // Round top-left and bottom-right corners; keep top-right and bottom-left sharp for crisp accordion creases.
  const r = RIBBON.cornerRadius;
  const edgeLen = Math.hypot(RIBBON.slant, RIBBON.ribbonHeight);
  const ux = -RIBBON.slant / edgeLen; // unit vector pointing down-left along slanted side
  const uy = RIBBON.ribbonHeight / edgeLen;

  const tlRight = [roundCoordinate(tl[0] + r), roundCoordinate(tl[1])];
  const tlDown = [roundCoordinate(tl[0] + ux * r), roundCoordinate(tl[1] + uy * r)];

  const brUp = [roundCoordinate(br[0] - ux * r), roundCoordinate(br[1] - uy * r)];
  const brLeft = [roundCoordinate(br[0] - r), roundCoordinate(br[1])];

  const d = [
    `M ${tlRight[0]} ${tlRight[1]}`,
    `L ${roundCoordinate(tr[0])} ${roundCoordinate(tr[1])}`,
    `L ${brUp[0]} ${brUp[1]}`,
    `Q ${roundCoordinate(br[0])} ${roundCoordinate(br[1])} ${brLeft[0]} ${brLeft[1]}`,
    `L ${roundCoordinate(bl[0])} ${roundCoordinate(bl[1])}`,
    `L ${tlDown[0]} ${tlDown[1]}`,
    `Q ${roundCoordinate(tl[0])} ${roundCoordinate(tl[1])} ${tlRight[0]} ${tlRight[1]}`,
    "Z",
  ].join(" ");

  return { d, tl, tr, br, bl };
}

function buildBackStrap(panelA, panelB, topY) {
  const h = RIBBON.ribbonHeight;
  const botY = topY + h;
  const bv = RIBBON.backVertHeight;

  const pTopLeft = [roundCoordinate(panelA.tr[0]), roundCoordinate(topY)];
  const pBotLeft = [
    roundCoordinate(panelA.tr[0] - RIBBON.slant * (bv / h)),
    roundCoordinate(topY + bv),
  ];
  const pBotRight = [roundCoordinate(panelB.bl[0]), roundCoordinate(botY)];
  const pTopRight = [
    roundCoordinate(panelB.bl[0] + RIBBON.slant * (bv / h)),
    roundCoordinate(botY - bv),
  ];

  const d = [
    `M ${pTopLeft[0]} ${pTopLeft[1]}`,
    `L ${pTopRight[0]} ${pTopRight[1]}`,
    `L ${pBotRight[0]} ${pBotRight[1]}`,
    `L ${pBotLeft[0]} ${pBotLeft[1]}`,
    "Z",
  ].join(" ");

  const cx = roundCoordinate((pTopLeft[0] + pTopRight[0] + pBotRight[0] + pBotLeft[0]) / 4);
  const cy = roundCoordinate((pTopLeft[1] + pTopRight[1] + pBotRight[1] + pBotLeft[1]) / 4);

  // Small rightward-pointing chevron centered on the back strap
  const s = RIBBON.chevronSize;
  const chevronD = [
    `M ${roundCoordinate(cx - s * 0.55)} ${roundCoordinate(cy - s * 0.85)}`,
    `Q ${roundCoordinate(cx - s * 0.1)} ${roundCoordinate(cy - s * 0.4)} ${roundCoordinate(cx + s * 0.72)} ${roundCoordinate(cy)}`,
    `Q ${roundCoordinate(cx - s * 0.1)} ${roundCoordinate(cy + s * 0.4)} ${roundCoordinate(cx - s * 0.55)} ${roundCoordinate(cy + s * 0.85)}`,
    `Q ${roundCoordinate(cx - s * 0.25)} ${roundCoordinate(cy)} ${roundCoordinate(cx - s * 0.55)} ${roundCoordinate(cy - s * 0.85)}`,
    "Z",
  ].join(" ");

  return { d, pTopLeft, pTopRight, pBotRight, pBotLeft, cx, cy, chevronD };
}

function pointyHexPoints(cx, cy, radius) {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const angle = (-90 + i * 60) * (Math.PI / 180);
    pts.push([roundCoordinate(cx + Math.cos(angle) * radius), roundCoordinate(cy + Math.sin(angle) * radius)]);
  }
  return pts;
}

function buildHexCastShadowPath(cx, cy, radius, botY) {
  // Project a crisp 45-degree-ish long diagonal shadow from the hexagon down-right to below the panel bottom
  // (clipped by the front panel's silhouette).
  const pts = pointyHexPoints(cx, cy, radius);
  // Top-right vertex (idx 1) and bottom-left vertex (idx 4) form the silhouette extrema for a down-right cast.
  const dx = 72;
  const dy = Math.max(96, botY - cy + 36);
  const pTR = pts[1];
  const pR = pts[2];
  const pB = pts[3];
  const pBL = pts[4];
  return [
    `M ${pTR[0]} ${pTR[1]}`,
    `L ${roundCoordinate(pTR[0] + dx)} ${roundCoordinate(pTR[1] + dy)}`,
    `L ${roundCoordinate(pBL[0] + dx * 0.6)} ${roundCoordinate(pBL[1] + dy)}`,
    `L ${pBL[0]} ${pBL[1]}`,
    `L ${pB[0]} ${pB[1]}`,
    `L ${pR[0]} ${pR[1]}`,
    "Z",
  ].join(" ");
}

export function layoutAccordionRibbonHexagons(parameters, measureText, options = {}) {
  const { steps } = parameters;
  const count = steps.length;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const titleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(15, typography.title.size),
    lineSpacing: Math.min(19.5, typography.title.lineSpacing),
  };
  const descStyle = TYPE_SCALE.small;
  const markerR = markerExtent("sm", "ring");

  // 1. Measure caption column width and horizontal ribbon pitch.
  let colWidth = count >= 6 ? 176 : CAPTION.baseWidth;
  for (const step of steps) {
    colWidth = Math.max(
      colWidth,
      wordFitWidth(step.label, titleStyle, { maxWidth: colWidth, wordCap: Infinity, measureText }),
      wordFitWidth(step.description, descStyle, { maxWidth: colWidth, wordCap: Infinity, measureText }),
    );
  }
  colWidth = evenCeil(colWidth);

  // Adjacent captions on the same side (top or bottom) are 2 pitches apart.
  const pitchX = evenCeil(Math.max(RIBBON.minPitch, (colWidth + CAPTION.colGap) / 2 + geom.spacing));

  // 2. Measure every step's caption block.
  const measured = steps.map((step, index) => {
    const isTop = index % 2 === 1;
    const numberText = String(index + 1).padStart(2, "0");
    const titleBlock = wrapLines(step.label, {
      style: titleStyle,
      maxWidth: colWidth,
      wordCap: colWidth,
      measureText,
    });
    const descBlock = wrapLines(step.description, {
      style: descStyle,
      maxWidth: colWidth,
      wordCap: colWidth,
      measureText,
    });
    const captionHeight = evenCeil(titleBlock.height + CAPTION.titleGap + descBlock.height);
    return { index, step, isTop, numberText, titleBlock, descBlock, captionHeight };
  });

  // 3. Vertical bounds: reserve top captions (odd indices), ribbon body, and bottom captions (even indices).
  const padX = evenCeil(CAPTION.padX + geom.spacing);
  const padY = evenCeil(CAPTION.padY + geom.spacing);

  const topCaptions = measured.filter((m) => m.isTop);
  const botCaptions = measured.filter((m) => !m.isTop);
  const maxTopH = topCaptions.length ? Math.max(...topCaptions.map((m) => m.captionHeight)) : 0;
  const maxBotH = botCaptions.length ? Math.max(...botCaptions.map((m) => m.captionHeight)) : 0;

  const ribbonTop = evenCeil(padY + (maxTopH > 0 ? maxTopH + CAPTION.stemGap : 0));
  const ribbonBot = ribbonTop + RIBBON.ribbonHeight;
  const ribbonMidY = roundCoordinate(ribbonTop + RIBBON.ribbonHeight / 2);
  const height = evenCeil(ribbonBot + (maxBotH > 0 ? CAPTION.stemGap + maxBotH : 0) + padY);

  // 4. Horizontal bounds: first and last panels + their captions.
  const firstHalfReach = Math.max(
    colWidth / 2,
    RIBBON.hexOuterR,
    RIBBON.panelWidth / 2 + RIBBON.slant / 2,
  );
  const firstCx = evenCeil(padX + firstHalfReach);
  const lastCx = firstCx + (count - 1) * pitchX;
  const width = evenCeil(lastCx + firstHalfReach + padX);

  // 5. Build front panels, hexagons, shadows, and captions.
  const panels = measured.map((item, index) => {
    const cx = roundCoordinate(firstCx + index * pitchX);
    const front = buildFrontPanelPath(cx, ribbonTop);
    const hexCy = roundCoordinate(ribbonMidY + RIBBON.hexOffsetY);
    const hexOuterD = roundedPolygonPath(pointyHexPoints(cx, hexCy, RIBBON.hexOuterR), RIBBON.hexOuterCorner);
    const hexInnerD = roundedPolygonPath(pointyHexPoints(cx, hexCy, RIBBON.hexInnerR), RIBBON.hexInnerCorner);
    const shadowD = buildHexCastShadowPath(cx, hexCy, RIBBON.hexOuterR, ribbonBot);

    const numX = roundCoordinate(cx + RIBBON.slant * 0.34);
    const numY = roundCoordinate(ribbonTop + RIBBON.numberOffsetY);

    // Stem and caption anchor
    const anchorX = item.isTop
      ? roundCoordinate((front.tl[0] + front.tr[0]) / 2)
      : roundCoordinate((front.bl[0] + front.br[0]) / 2);
    const captionTopY = item.isTop
      ? roundCoordinate(ribbonTop - CAPTION.stemGap - item.captionHeight)
      : roundCoordinate(ribbonBot + CAPTION.stemGap);
    const stemY1 = item.isTop
      ? roundCoordinate(captionTopY + item.captionHeight + 6)
      : roundCoordinate(ribbonBot + 4);
    const stemY2 = item.isTop
      ? roundCoordinate(ribbonTop - 4)
      : roundCoordinate(captionTopY - 6);
    const markerY = item.isTop ? stemY1 : stemY2;

    return {
      ...item,
      cx,
      front,
      hexCy,
      hexOuterD,
      hexInnerD,
      shadowD,
      numX,
      numY,
      anchorX,
      captionTopY,
      stemY1,
      stemY2,
      markerY,
    };
  });

  // 6. Build diagonal back fold-back straps connecting panel i -> panel i + 1.
  const backStraps = [];
  for (let i = 0; i < count - 1; i++) {
    backStraps.push({
      index: i,
      ...buildBackStrap(panels[i].front, panels[i + 1].front, ribbonTop),
    });
  }

  return {
    width,
    height,
    ribbonTop,
    ribbonBot,
    markerR,
    panels,
    backStraps,
  };
}

export function AccordionRibbonHexagonsBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors } = theme;
  const isDark = theme.mode === "dark";
  const stepColors = seriesColors(layout.panels.length, {
    palette: options.palette?.length ? options.palette : colors.palette,
    theme,
  });

  return (
    <g className="process-accordion-ribbon-hexagons">
      <defs>
        {layout.panels.map((panel, index) => {
          const base = stepColors[index];
          const topLit = mixHex(base, "#ffffff", isDark ? 0.14 : 0.18);
          const botShade = mixHex(base, colors.strong, isDark ? 0.24 : 0.14);
          const panelGradId = scopedId("acc-panel-grad", [index, base, layout.ribbonTop, isDark ? 1 : 0]);
          const panelClipId = scopedId("acc-panel-clip", [index, panel.cx, layout.ribbonTop]);
          const hexGradId = scopedId("acc-hex-grad", [index, base, panel.hexCy, isDark ? 1 : 0]);
          return (
            <React.Fragment key={`panel-defs-${index}`}>
              <linearGradient
                id={panelGradId}
                x1="0"
                y1={layout.ribbonTop}
                x2="0"
                y2={layout.ribbonBot}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={topLit} />
                <stop offset="52%" stopColor={base} />
                <stop offset="100%" stopColor={botShade} />
              </linearGradient>
              <clipPath id={panelClipId}>
                <path d={panel.front.d} />
              </clipPath>
              <linearGradient
                id={hexGradId}
                x1="0"
                y1={roundCoordinate(panel.hexCy - RIBBON.hexOuterR)}
                x2="0"
                y2={roundCoordinate(panel.hexCy + RIBBON.hexOuterR)}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor={mixHex(base, "#ffffff", isDark ? 0.18 : 0.24)} />
                <stop offset="100%" stopColor={mixHex(base, colors.strong, isDark ? 0.28 : 0.18)} />
              </linearGradient>
            </React.Fragment>
          );
        })}

        {layout.backStraps.map((strap, index) => {
          const base = stepColors[index];
          const deep = mixHex(base, colors.strong, isDark ? 0.56 : 0.44);
          const mid = mixHex(base, colors.strong, isDark ? 0.4 : 0.26);
          const strapGradId = scopedId("acc-back-grad", [index, base, strap.cx, isDark ? 1 : 0]);
          return (
            <linearGradient
              key={strapGradId}
              id={strapGradId}
              x1={strap.pTopLeft[0]}
              y1={strap.pTopLeft[1]}
              x2={strap.pBotRight[0]}
              y2={strap.pBotRight[1]}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={deep} />
              <stop offset="48%" stopColor={mid} />
              <stop offset="100%" stopColor={deep} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Layer 1: Shaded diagonal fold-back connector straps + directional chevrons */}
      <g className="accordion-back-straps">
        {layout.backStraps.map((strap, index) => {
          const base = stepColors[index];
          const strapGradId = scopedId("acc-back-grad", [index, base, strap.cx, isDark ? 1 : 0]);
          const midDark = mixHex(base, colors.strong, isDark ? 0.4 : 0.26);
          const chevronInk = textOn(midDark);
          return (
            <g key={`back-${index}`}>
              <path d={strap.d} fill={`url(#${strapGradId})`} />
              <path d={strap.chevronD} fill={chevronInk} fillOpacity={0.92} />
            </g>
          );
        })}
      </g>

      {/* Layer 2: Upright slanted front panels, clipped diagonal cast shadows, numerals, and proud hexagon medallions */}
      <g className="accordion-front-panels">
        {layout.panels.map((panel, index) => {
          const base = stepColors[index];
          const panelGradId = scopedId("acc-panel-grad", [index, base, layout.ribbonTop, isDark ? 1 : 0]);
          const panelClipId = scopedId("acc-panel-clip", [index, panel.cx, layout.ribbonTop]);
          const hexGradId = scopedId("acc-hex-grad", [index, base, panel.hexCy, isDark ? 1 : 0]);
          const panelInk = textOn(base);
          const iconInk = accentShade(base, theme);

          return (
            <g key={`panel-${index}`} className="accordion-panel">
              <path d={panel.front.d} fill={`url(#${panelGradId})`} />

              {/* Long flat-material diagonal cast shadow from the proud hexagon onto the front panel */}
              <g clipPath={`url(#${panelClipId})`}>
                <path
                  d={panel.shadowD}
                  fill={colors.strong}
                  fillOpacity={isDark ? 0.24 : 0.16}
                />
              </g>

              {/* Step numeral in the upper section of the front panel */}
              <text
                x={panel.numX}
                y={centeredBaseline(panel.numY - 10, { size: RIBBON.numberSize, lineSpacing: 20 })}
                textAnchor="middle"
                fontSize={RIBBON.numberSize}
                fontWeight={FONT_WEIGHTS.bold}
                fill={panelInk}
              >
                {panel.numberText}
              </text>

              {/* Proud rounded-hexagon medallion: subtle ground halo, colored bevel rim, crisp surface core, icon */}
              {!isDark ? (
                <path
                  d={panel.hexOuterD}
                  transform="translate(2 3)"
                  fill={colors.strong}
                  fillOpacity={0.12}
                />
              ) : null}
              <path d={panel.hexOuterD} fill={`url(#${hexGradId})`} />
              <path
                d={panel.hexInnerD}
                fill={colors.surface}
                stroke={colors.edge}
                strokeOpacity={0.5}
                strokeWidth={LINE_WIDTHS.hairline}
              />
              <StableIcon
                icon={panel.step.icon}
                x={roundCoordinate(panel.cx - RIBBON.iconSize / 2)}
                y={roundCoordinate(panel.hexCy - RIBBON.iconSize / 2)}
                size={RIBBON.iconSize}
                color={iconInk}
              />
            </g>
          );
        })}
      </g>

      {/* Layer 3: Alternating top/bottom captions and quiet dotted stems */}
      <g className="accordion-captions">
        {layout.panels.map((panel, index) => {
          const base = stepColors[index];
          const titleInk = accentShade(base, theme);
          const stemColor = mixHex(base, colors.line, 0.45);
          const descY = roundCoordinate(panel.captionTopY + panel.titleBlock.height + CAPTION.titleGap);
          const lineY1 = panel.isTop ? roundCoordinate(panel.markerY + layout.markerR) : panel.stemY1;
          const lineY2 = panel.isTop ? panel.stemY2 : roundCoordinate(panel.markerY - layout.markerR);

          return (
            <g key={`caption-${index}`}>
              {lineY2 - lineY1 >= 4 ? (
                <Connector
                  x1={panel.anchorX}
                  y1={lineY1}
                  x2={panel.anchorX}
                  y2={lineY2}
                  color={stemColor}
                  lineWidth={LINE_WIDTHS.hairline}
                  dash="dotted"
                />
              ) : null}
              <Marker
                x={panel.anchorX}
                y={panel.markerY}
                size="sm"
                kind="ring"
                color={base}
                backdrop={colors.surface}
              />
              <TextLines
                textLines={panel.titleBlock}
                x={panel.anchorX}
                y={panel.captionTopY}
                anchor="middle"
                textColor={titleInk}
              />
              <TextLines
                textLines={panel.descBlock}
                x={panel.anchorX}
                y={descY}
                anchor="middle"
                textColor={colors.body}
              />
            </g>
          );
        })}
      </g>
    </g>
  );
}
