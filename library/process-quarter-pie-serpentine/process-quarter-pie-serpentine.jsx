import React from "react";
import {
  FONT_WEIGHTS,
  LINE_WIDTHS,
  StableIcon,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  accentShade,
  centeredBaseline,
  evenCeil,
  itemColors,
  mixHex,
  roundCoordinate,
  scopedId,
  styleGeometry,
  styleText,
  textOn,
  useTheme,
  wordFitWidth,
  wrapLines,
} from "svgdiagram-ai/kit";

// Serpentine quarter-pie geometry: 4 hubs spaced by R along y = cy.
const WAVE = Object.freeze({
  radius: 152,
  hubRadius: 36,
  hubCollarWidth: 5,
  halfSplit: 3,
  halfMid: 2.5,
  rimInset: 3.5,
  iconSize: 28,
  iconOffsetX: 76,
  iconOffsetY: 46,
  labelCenterX: 46,
  labelMaxWidth: 74,
  labelUpperBottomY: 78,
  labelLowerTopY: 78,
  hubNumberSize: 22,
});

// Flanking lower-left (subject) and upper-right (outcome) callout bays.
const BAY = Object.freeze({
  baseWidth: 196,
  minWidth: 176,
  hubClearance: 18,
  midClearance: 18,
  ruleGap: 7,
  titleGap: 7,
  padX: 20,
  padY: 18,
});

function buildQuarterPiePath(hx, cy, quadrant) {
  const R = WAVE.radius;
  const gs = WAVE.halfSplit;
  const gm = WAVE.halfMid;
  const dxOuter = roundCoordinate(Math.sqrt(R * R - gm * gm));
  const dyOuter = roundCoordinate(Math.sqrt(R * R - gs * gs));

  if (quadrant === "NW") {
    return [
      `M ${roundCoordinate(hx - gs)} ${roundCoordinate(cy - gm)}`,
      `L ${roundCoordinate(hx - dxOuter)} ${roundCoordinate(cy - gm)}`,
      `A ${R} ${R} 0 0 1 ${roundCoordinate(hx - gs)} ${roundCoordinate(cy - dyOuter)}`,
      "Z",
    ].join(" ");
  }
  if (quadrant === "NE") {
    return [
      `M ${roundCoordinate(hx + gs)} ${roundCoordinate(cy - gm)}`,
      `L ${roundCoordinate(hx + gs)} ${roundCoordinate(cy - dyOuter)}`,
      `A ${R} ${R} 0 0 1 ${roundCoordinate(hx + dxOuter)} ${roundCoordinate(cy - gm)}`,
      "Z",
    ].join(" ");
  }
  if (quadrant === "SW") {
    return [
      `M ${roundCoordinate(hx - gs)} ${roundCoordinate(cy + gm)}`,
      `L ${roundCoordinate(hx - gs)} ${roundCoordinate(cy + dyOuter)}`,
      `A ${R} ${R} 0 0 1 ${roundCoordinate(hx - dxOuter)} ${roundCoordinate(cy + gm)}`,
      "Z",
    ].join(" ");
  }
  return [
    `M ${roundCoordinate(hx + gs)} ${roundCoordinate(cy + gm)}`,
    `L ${roundCoordinate(hx + dxOuter)} ${roundCoordinate(cy + gm)}`,
    `A ${R} ${R} 0 0 1 ${roundCoordinate(hx + gs)} ${roundCoordinate(cy + dyOuter)}`,
    "Z",
  ].join(" ");
}

function buildRimArcPath(hx, cy, quadrant) {
  const r = WAVE.radius - WAVE.rimInset;
  const a1 = (12 * Math.PI) / 180;
  const a2 = (78 * Math.PI) / 180;
  const c1 = Math.cos(a1) * r;
  const s1 = Math.sin(a1) * r;
  const c2 = Math.cos(a2) * r;
  const s2 = Math.sin(a2) * r;

  if (quadrant === "NW") {
    return `M ${roundCoordinate(hx - c1)} ${roundCoordinate(cy - s1)} A ${r} ${r} 0 0 1 ${roundCoordinate(hx - c2)} ${roundCoordinate(cy - s2)}`;
  }
  if (quadrant === "NE") {
    return `M ${roundCoordinate(hx + c2)} ${roundCoordinate(cy - s2)} A ${r} ${r} 0 0 1 ${roundCoordinate(hx + c1)} ${roundCoordinate(cy - s1)}`;
  }
  if (quadrant === "SW") {
    return `M ${roundCoordinate(hx - c2)} ${roundCoordinate(cy + s2)} A ${r} ${r} 0 0 1 ${roundCoordinate(hx - c1)} ${roundCoordinate(cy + s1)}`;
  }
  return `M ${roundCoordinate(hx + c1)} ${roundCoordinate(cy + s1)} A ${r} ${r} 0 0 1 ${roundCoordinate(hx + c2)} ${roundCoordinate(cy + s2)}`;
}

export function layoutQuarterPieSerpentine(parameters, measureText, options = {}) {
  const { subject, outcome, steps } = parameters;
  const geom = styleGeometry(options);
  const typography = styleText(options);

  const stepLabelStyle = {
    ...TYPE_SCALE.smallStrong,
    size: 12.5,
    lineSpacing: 16,
  };
  const bayTitleStyle = {
    ...TYPE_SCALE.title,
    size: Math.min(15, typography.title.size),
    lineSpacing: Math.min(20, typography.title.lineSpacing),
  };
  const bayDescStyle = TYPE_SCALE.small;

  // Measure bay widths so both lower-left (subject) and upper-right (outcome) fit cleanly.
  const bayWidth = evenCeil(Math.max(
    BAY.minWidth,
    BAY.baseWidth,
    wordFitWidth(subject.title, bayTitleStyle, { maxWidth: BAY.baseWidth, wordCap: Infinity, measureText }),
    wordFitWidth(subject.description, bayDescStyle, { maxWidth: BAY.baseWidth, wordCap: Infinity, measureText }),
    wordFitWidth(outcome.title, bayTitleStyle, { maxWidth: BAY.baseWidth, wordCap: Infinity, measureText }),
    wordFitWidth(outcome.description, bayDescStyle, { maxWidth: BAY.baseWidth, wordCap: Infinity, measureText }),
  ));

  const measureBay = (bay) => {
    const titleBlock = wrapLines(bay.title, { style: bayTitleStyle, maxWidth: bayWidth, wordCap: bayWidth, measureText });
    const descBlock = wrapLines(bay.description, { style: bayDescStyle, maxWidth: bayWidth, wordCap: bayWidth, measureText });
    const height = evenCeil(titleBlock.height + BAY.ruleGap + 1 + BAY.titleGap + descBlock.height);
    return { titleBlock, descBlock, height };
  };

  const subjectMeasured = measureBay(subject);
  const outcomeMeasured = measureBay(outcome);

  // Horizontal geometry: hub 0 sits at hub0X, subsequent hubs step right by R.
  const R = WAVE.radius;
  const hubCollarOuter = WAVE.hubRadius + WAVE.hubCollarWidth;
  const bayReachFromHub = hubCollarOuter + BAY.hubClearance + bayWidth;
  const sideReach = Math.max(R, bayReachFromHub);

  const hub0X = roundCoordinate(BAY.padX + sideReach);
  const hubXs = [0, 1, 2, 3].map((h) => roundCoordinate(hub0X + h * R));
  const width = evenCeil(hubXs[3] + sideReach + BAY.padX);

  // Vertical geometry: ensure both the upper/lower arches (radius R) and the nested bay blocks fit cleanly.
  const topNeeded = Math.max(R, BAY.midClearance + outcomeMeasured.height);
  const bottomNeeded = Math.max(R, BAY.midClearance + subjectMeasured.height);
  const cy = roundCoordinate(BAY.padY + topNeeded + geom.spacing);
  const height = evenCeil(cy + bottomNeeded + BAY.padY + geom.spacing);

  // Measure and place all 8 quarter-pie sectors.
  const sectors = steps.map((step, index) => {
    const hubIndex = Math.floor(index / 2);
    const isUpper = hubIndex % 2 === 0;
    const isLeft = index % 2 === 0;
    const quadrant = isUpper ? (isLeft ? "NW" : "NE") : (isLeft ? "SW" : "SE");
    const hx = hubXs[hubIndex];

    const labelBlock = wrapLines(step.label, {
      style: stepLabelStyle,
      maxWidth: WAVE.labelMaxWidth,
      wordCap: WAVE.labelMaxWidth,
      measureText,
    });
    if (labelBlock.lines.length > 2) {
      throw new TextFitError(`steps[${index}].label must wrap to at most 2 lines inside its quarter-pie sector`);
    }

    const sx = isLeft ? -1 : 1;
    const sy = isUpper ? -1 : 1;
    const iconCenterX = roundCoordinate(hx + sx * WAVE.iconOffsetX);
    const iconCenterY = roundCoordinate(cy + sy * WAVE.iconOffsetY);
    const labelCenterX = roundCoordinate(hx + sx * WAVE.labelCenterX);
    const labelTopY = isUpper
      ? roundCoordinate(cy - WAVE.labelUpperBottomY - labelBlock.height)
      : roundCoordinate(cy + WAVE.labelLowerTopY);

    return {
      index,
      hubIndex,
      quadrant,
      isUpper,
      isLeft,
      hx,
      step,
      labelBlock,
      path: buildQuarterPiePath(hx, cy, quadrant),
      rimPath: buildRimArcPath(hx, cy, quadrant),
      iconX: roundCoordinate(iconCenterX - WAVE.iconSize / 2),
      iconY: roundCoordinate(iconCenterY - WAVE.iconSize / 2),
      labelCenterX,
      labelTopY,
    };
  });

  const hubs = hubXs.map((x, index) => ({
    index,
    numberText: String(index + 1).padStart(2, "0"),
    x,
    y: cy,
  }));

  const subjectBay = {
    ...subjectMeasured,
    x: roundCoordinate(hubXs[0] - hubCollarOuter - BAY.hubClearance - bayWidth),
    y: roundCoordinate(cy + BAY.midClearance),
    width: bayWidth,
  };

  const outcomeBay = {
    ...outcomeMeasured,
    x: roundCoordinate(hubXs[3] + hubCollarOuter + BAY.hubClearance),
    y: roundCoordinate(cy - BAY.midClearance - outcomeMeasured.height),
    width: bayWidth,
  };

  return {
    width,
    height,
    cy,
    sectors,
    hubs,
    subjectBay,
    outcomeBay,
  };
}

export function QuarterPieSerpentineBody({ layout, options = {} }) {
  const theme = useTheme();
  const { colors, appearance } = theme;
  const isDark = appearance === "dark";
  const isPalette = options.colors === "palette";
  const primaryAccent = options.accent ?? colors.accent;

  const paletteColors = itemColors(8, {
    ...options,
    accent: primaryAccent,
    palette: options.palette || colors.palette,
  });

  // In single-accent mode, alternate rich deep and crisp mid-light tonal steps across the 8 sectors
  // so every adjacent quarter-pie pair stays distinctly separated while keeping one cohesive hue.
  const sectorBaseColor = (index) => {
    if (isPalette) return paletteColors[index];
    const rampsLight = [
      mixHex(primaryAccent, colors.strong, 0.36),
      mixHex(primaryAccent, colors.surface, 0.16),
      mixHex(primaryAccent, colors.strong, 0.14),
      mixHex(primaryAccent, colors.surface, 0.32),
      mixHex(primaryAccent, colors.strong, 0.26),
      mixHex(primaryAccent, colors.surface, 0.08),
      mixHex(primaryAccent, colors.strong, 0.44),
      primaryAccent,
    ];
    const rampsDark = [
      mixHex(primaryAccent, colors.surface, 0.28),
      mixHex(primaryAccent, colors.strong, 0.14),
      mixHex(primaryAccent, colors.surface, 0.12),
      mixHex(primaryAccent, colors.strong, 0.24),
      mixHex(primaryAccent, colors.surface, 0.2),
      primaryAccent,
      mixHex(primaryAccent, colors.surface, 0.34),
      mixHex(primaryAccent, colors.strong, 0.18),
    ];
    return isDark ? rampsDark[index] : rampsLight[index];
  };

  const idScope = `${layout.width}-${layout.cy}-${primaryAccent}-${isPalette ? "p" : "a"}-${appearance}`;
  const hubDiscGradId = scopedId("qps-hub", [idScope, colors.surface, colors.soft]);

  return (
    <g className="quarter-pie-serpentine">
      <defs>
        <linearGradient id={hubDiscGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={colors.surface} />
          <stop offset="100%" stopColor={colors.soft} />
        </linearGradient>

        {layout.sectors.map((sector) => {
          const base = sectorBaseColor(sector.index);
          const lit = mixHex(base, colors.surface, isDark ? 0.16 : 0.22);
          const deep = mixHex(base, colors.strong, isDark ? 0.26 : 0.16);
          const gradId = scopedId("qps-sec", [idScope, sector.index, base]);
          const x1 = sector.isLeft ? "15%" : "85%";
          const y1 = sector.isUpper ? "12%" : "88%";
          const x2 = sector.isLeft ? "90%" : "10%";
          const y2 = sector.isUpper ? "92%" : "8%";
          return (
            <linearGradient key={gradId} id={gradId} x1={x1} y1={y1} x2={x2} y2={y2}>
              <stop offset="0%" stopColor={lit} />
              <stop offset="55%" stopColor={base} />
              <stop offset="100%" stopColor={deep} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Layer 1: Eight 90-degree quarter-pie sectors forming the continuous alternating serpentine wave */}
      <g className="serpentine-sectors">
        {layout.sectors.map((sector) => {
          const base = sectorBaseColor(sector.index);
          const gradId = scopedId("qps-sec", [idScope, sector.index, base]);
          const ink = textOn(base);
          return (
            <g key={`sector-${sector.index}`} className="serpentine-sector">
              <path d={sector.path} fill={`url(#${gradId})`} />
              {!isDark ? (
                <path
                  d={sector.rimPath}
                  fill="none"
                  stroke={colors.surface}
                  strokeOpacity={0.26}
                  strokeWidth={LINE_WIDTHS.light}
                  strokeLinecap="round"
                />
              ) : null}
              <StableIcon
                icon={sector.step.icon}
                x={sector.iconX}
                y={sector.iconY}
                size={WAVE.iconSize}
                color={ink}
              />
              <TextLines
                textLines={sector.labelBlock}
                x={sector.labelCenterX}
                y={sector.labelTopY}
                anchor="middle"
                textColor={ink}
              />
            </g>
          );
        })}
      </g>

      {/* Layer 2: Four machined circular hub joints (01–04) carving clean semicircular collars */}
      <g className="serpentine-hubs">
        {layout.hubs.map((hub) => {
          const hubColor = sectorBaseColor(hub.index * 2);
          const collarR = WAVE.hubRadius + WAVE.hubCollarWidth;
          return (
            <g key={`hub-${hub.index}`} className="serpentine-hub">
              {!isDark ? (
                <circle
                  cx={hub.x}
                  cy={roundCoordinate(hub.y + 2)}
                  r={collarR}
                  fill={colors.strong}
                  fillOpacity={0.07}
                />
              ) : null}
              <circle
                cx={hub.x}
                cy={hub.y}
                r={collarR}
                fill={colors.surface}
              />
              <circle
                cx={hub.x}
                cy={hub.y}
                r={WAVE.hubRadius - 1}
                fill={`url(#${hubDiscGradId})`}
                stroke={mixHex(hubColor, colors.edge, 0.55)}
                strokeWidth={LINE_WIDTHS.light}
              />
              <text
                x={hub.x}
                y={centeredBaseline(hub.y - 13, { size: WAVE.hubNumberSize, lineSpacing: 26 })}
                textAnchor="middle"
                fontSize={WAVE.hubNumberSize}
                fontWeight={FONT_WEIGHTS.bold}
                fill={colors.strong}
              >
                {hub.numberText}
              </text>
            </g>
          );
        })}
      </g>

      {/* Layer 3: Lower-left starting context bay (subject) and upper-right final outcome bay (outcome) */}
      <g className="serpentine-bays">
        {[
          { key: "subject", bay: layout.subjectBay, accent: sectorBaseColor(0), align: "end" },
          { key: "outcome", bay: layout.outcomeBay, accent: sectorBaseColor(7), align: "start" },
        ].map(({ key, bay, accent, align }) => {
          const headingColor = accentShade(accent, theme);
          const textX = align === "end" ? roundCoordinate(bay.x + bay.width) : bay.x;
          const ruleY = roundCoordinate(bay.y + bay.titleBlock.height + BAY.ruleGap);
          const descY = roundCoordinate(ruleY + 1 + BAY.titleGap);
          return (
            <g key={key} className={`serpentine-bay-${key}`}>
              <TextLines
                textLines={bay.titleBlock}
                x={textX}
                y={bay.y}
                anchor={align}
                textColor={headingColor}
              />
              <line
                x1={bay.x}
                y1={ruleY}
                x2={roundCoordinate(bay.x + bay.width)}
                y2={ruleY}
                stroke={mixHex(accent, colors.edge, 0.5)}
                strokeWidth={LINE_WIDTHS.light}
              />
              <TextLines
                textLines={bay.descBlock}
                x={textX}
                y={descY}
                anchor={align}
                textColor={colors.body}
              />
            </g>
          );
        })}
      </g>
    </g>
  );
}
