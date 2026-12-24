import React from "react";
import {
  englishLabels,
  Badge,
  Connector,
  LINE_WIDTHS,
  Marker,
  Pill,
  TYPE_SCALE,
  TextLines,
  TitleBlock,
  badgeDimensions,
  extrudedWalls,
  itemColors,
  markerExtent,
  measureLines,
  measurePill,
  mixHex,
  offsetBand,
  prismFaceFills,
  rampColors,
  roundCoordinate,
  scopedId,
  useTheme,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

// Sinusoidal ribbon geometry, extrusion depth, and arrowhead dimensions.
const WAVE = Object.freeze({
  pitch: 146,
  amplitude: 28,
  halfWidth: 6,
  extrudeY: 5,
  shadowDx: 1,
  shadowDy: 8,
  shadowOpacity: 0.055,
  leadInFactor: 0.46,
  leadOutFactor: 0.54,
  samplesPerSpan: 24,
  arrowTip: 16,
  arrowBack: 4,
  arrowHalfWidth: 12.5,
});

// Milestone stems, circular icon badges, and alternating dated callout blocks.
const MILESTONE = Object.freeze({
  inkClearance: 8,
  markerSize: "md",
  badgeSize: "lg",
  stemGap: 20,
  textGap: 12,
  pillGap: 6,
  textWidth: 208,
  textWordCap: 240,
  minSameSideGap: 28,
  noteGap: 14,
});

const CALLOUT_STYLE = Object.freeze({
  title: TYPE_SCALE.title,
  description: TYPE_SCALE.small,
  gap: 3,
});

const NOTE_TEXT = "Schematic spacing";

function polygonPath(points) {
  return `M${points.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}Z`;
}

function polylinePath(points) {
  return `M${points.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}`;
}

export function layoutWaveTimeline({ milestones }, measureText, localize = englishLabels) {
  const count = milestones.length;
  const badgeDim = badgeDimensions(MILESTONE.badgeSize).badgeSize;
  const markerReach = markerExtent(MILESTONE.markerSize);

  // Measure each milestone's optional date pill and centered title/description block.
  const measured = milestones.map((milestone, index) => {
    const above = index % 2 === 0;
    const pill = milestone.date !== undefined ? measurePill(milestone.date, { size: "sm", measureText }) : null;
    const titleBlock = wrapTitleBlock(
      { title: milestone.title, description: milestone.description },
      { maxWidth: MILESTONE.textWidth, wordCap: MILESTONE.textWordCap, measureText, style: CALLOUT_STYLE },
    );
    const blockWidth = Math.max(pill?.width ?? 0, titleBlock.width);
    const blockHeight = (pill ? pill.height + MILESTONE.pillGap : 0) + titleBlock.height;
    return { index, above, milestone, pill, titleBlock, blockWidth, blockHeight };
  });

  // Ensure same-side neighbors (spaced by 2 * pitch) always clear each other cleanly.
  const maxBlockWidth = Math.ceil(Math.max(...measured.map((item) => item.blockWidth)));
  const pitch = Math.max(WAVE.pitch, Math.ceil((maxBlockWidth + MILESTONE.minSameSideGap) / 2));

  const maxTopHeight = Math.max(0, ...measured.filter((item) => item.above).map((item) => item.blockHeight));
  const maxBottomHeight = Math.max(0, ...measured.filter((item) => !item.above).map((item) => item.blockHeight));

  // Vertical layout anchored around the wave centerline waveCy.
  const stemReach = markerReach + MILESTONE.stemGap + badgeDim + MILESTONE.textGap;
  const waveCy = roundCoordinate(maxTopHeight + stemReach + WAVE.amplitude);
  const bottomEdge = roundCoordinate(waveCy + WAVE.amplitude + stemReach + maxBottomHeight);

  // Compute raw horizontal positions, then shift so leftmost painted coordinate is x = 0.
  const rawLeadIn = pitch * WAVE.leadInFactor;
  const rawFirstX = Math.max(rawLeadIn + WAVE.halfWidth + 2, maxBlockWidth / 2 + MILESTONE.inkClearance);
  const firstX = roundCoordinate(rawFirstX);
  const lastX = roundCoordinate(firstX + (count - 1) * pitch);
  const startX = roundCoordinate(firstX - rawLeadIn);
  const endX = roundCoordinate(lastX + pitch * WAVE.leadOutFactor);

  // Sample the smooth cosine centerline y(x) = waveCy - amplitude * cos(pi * (x - firstX) / pitch).
  const waveYAt = (x) => roundCoordinate(waveCy - WAVE.amplitude * Math.cos((Math.PI * (x - firstX)) / pitch));
  const totalSamples = Math.max(48, Math.round(((endX - startX) / pitch) * WAVE.samplesPerSpan));
  const centerline = Array.from({ length: totalSamples + 1 }, (_, step) => {
    const x = roundCoordinate(startX + ((endX - startX) * step) / totalSamples);
    return [x, waveYAt(x)];
  });

  const band = offsetBand(centerline, WAVE.halfWidth);
  const walls = extrudedWalls(band.points, [0, WAVE.extrudeY]);
  const shadowPoints = band.points.map(([x, y]) => [roundCoordinate(x + WAVE.shadowDx), roundCoordinate(y + WAVE.shadowDy)]);
  const ridgeLine = centerline.map(([x, y]) => [x, roundCoordinate(y - WAVE.halfWidth * 0.35)]);

  // Swept 3D arrowhead aligned to the exact tangent at the right end of the wave.
  const [prevX, prevY] = centerline[centerline.length - 2];
  const [tailX, tailY] = centerline[centerline.length - 1];
  const segLen = Math.hypot(tailX - prevX, tailY - prevY);
  const ux = (tailX - prevX) / segLen;
  const uy = (tailY - prevY) / segLen;
  const tip = [roundCoordinate(tailX + ux * WAVE.arrowTip), roundCoordinate(tailY + uy * WAVE.arrowTip)];
  const barbL = [
    roundCoordinate(tailX - ux * WAVE.arrowBack - uy * WAVE.arrowHalfWidth),
    roundCoordinate(tailY - uy * WAVE.arrowBack + ux * WAVE.arrowHalfWidth),
  ];
  const barbR = [
    roundCoordinate(tailX - ux * WAVE.arrowBack + uy * WAVE.arrowHalfWidth),
    roundCoordinate(tailY - uy * WAVE.arrowBack - ux * WAVE.arrowHalfWidth),
  ];
  const arrowPoints = [tip, barbL, [tailX, tailY], barbR];
  const arrowExtrude = arrowPoints.map(([x, y]) => [x, roundCoordinate(y + WAVE.extrudeY)]);
  const arrowShadow = arrowPoints.map(([x, y]) => [roundCoordinate(x + WAVE.shadowDx), roundCoordinate(y + WAVE.shadowDy)]);

  const items = measured.map((item) => {
    const cx = roundCoordinate(firstX + item.index * pitch);
    const waveY = waveYAt(cx);
    const dir = item.above ? -1 : 1;
    const stemStartY = roundCoordinate(waveY + dir * markerReach);
    const badgeEdgeY = roundCoordinate(waveY + dir * (markerReach + MILESTONE.stemGap));
    const badgeY = roundCoordinate(item.above ? badgeEdgeY - badgeDim : badgeEdgeY);
    const badgeX = roundCoordinate(cx - badgeDim / 2);

    // Above crests: pill over titleBlock, ending textGap above the circular badge.
    // Below troughs: pill over titleBlock, starting textGap below the circular badge.
    const blockTop = item.above
      ? roundCoordinate(badgeY - MILESTONE.textGap - item.blockHeight)
      : roundCoordinate(badgeY + badgeDim + MILESTONE.textGap);
    const pillX = item.pill ? roundCoordinate(cx - item.pill.width / 2) : null;
    const pillY = item.pill ? blockTop : null;
    const titleY = item.pill ? roundCoordinate(blockTop + item.pill.height + MILESTONE.pillGap) : blockTop;

    return {
      ...item,
      cx,
      waveY,
      stemStartY,
      stemEndY: badgeEdgeY,
      badgeX,
      badgeY,
      pillX,
      pillY,
      titleY,
    };
  });

  const note = measureLines([localize(NOTE_TEXT)], { style: TYPE_SCALE.small, measureText });
  const maxX = Math.max(
    lastX + maxBlockWidth / 2 + MILESTONE.inkClearance,
    ...arrowPoints.map(([x]) => x + 2),
    ...arrowShadow.map(([x]) => x + 2),
  );
  const width = Math.ceil(maxX);
  const noteY = roundCoordinate(bottomEdge + MILESTONE.noteGap);
  const height = Math.ceil(noteY + note.height);

  return {
    width,
    height,
    waveCy,
    axisStartX: startX,
    axisEndX: roundCoordinate(tip[0]),
    bandPoints: band.points,
    walls,
    shadowPoints,
    ridgeLine,
    arrowPoints,
    arrowExtrude,
    arrowShadow,
    items,
    note,
    noteX: width - MILESTONE.inkClearance,
    noteY,
  };
}

export function WaveTimelineBody({ layout, options = {} }) {
  const theme = useTheme();
  const baseAccent = options.accent ?? theme.colors.accent;
  const palette = options.palette || theme.colors.palette;
  const stepColors = options.colors === "palette"
    ? itemColors(layout.items.length, { accent: baseAccent, colors: "palette", palette })
    : rampColors(baseAccent, layout.items.length, { faintest: 0.35, deepest: 0, theme });

  const ribbonBase = options.colors === "palette"
    ? mixHex(theme.colors.strong, theme.colors.surface, theme.mode === "dark" ? 0.25 : 0.14)
    : mixHex(baseAccent, theme.colors.strong, theme.mode === "dark" ? 0.12 : 0.28);
  const ribbonFills = prismFaceFills(ribbonBase, theme);
  const ribbonStart = mixHex(ribbonFills.left, theme.colors.surface, theme.mode === "dark" ? 0.08 : 0.16);
  const ribbonEnd = ribbonFills.left;
  const gradId = scopedId("wave-ribbon", [ribbonStart, ribbonEnd, layout.axisStartX, layout.axisEndX]);
  const [lightRole] = theme.mode === "dark" ? [theme.colors.strong] : [theme.colors.surface];

  return (
    <g className="timeline-wave-milestone-ribbon">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={ribbonStart} />
          <stop offset="100%" stopColor={ribbonEnd} />
        </linearGradient>
      </defs>

      <Connector
        x1={layout.axisStartX}
        y1={layout.waveCy}
        x2={layout.axisEndX}
        y2={layout.waveCy}
        lineWidth={LINE_WIDTHS.hairline}
        dash="dotted"
      />

      {theme.mode !== "dark" ? (
        <g className="wave-ribbon-shadow">
          <path d={polygonPath(layout.shadowPoints)} fill={theme.colors.strong} fillOpacity={WAVE.shadowOpacity} />
          <path d={polygonPath(layout.arrowShadow)} fill={theme.colors.strong} fillOpacity={WAVE.shadowOpacity} />
        </g>
      ) : null}

      <g className="wave-ribbon-extrusion">
        {layout.walls.map((wall, index) => (
          <path key={index} d={polygonPath(wall.points)} fill={ribbonFills.right} />
        ))}
        <path d={polygonPath(layout.arrowExtrude)} fill={ribbonFills.right} />
      </g>

      <g className="wave-ribbon-face">
        <path d={polygonPath(layout.bandPoints)} fill={`url(#${gradId})`} />
        <path d={polygonPath(layout.arrowPoints)} fill={ribbonEnd} />
        <path
          d={polylinePath(layout.ridgeLine)}
          fill="none"
          stroke={lightRole}
          strokeOpacity={theme.mode === "dark" ? 0.16 : 0.28}
          strokeWidth={LINE_WIDTHS.light}
          strokeLinecap="round"
        />
      </g>

      {layout.items.map((item, index) => {
        const color = stepColors[index];
        return (
          <g key={item.index} className={`wave-milestone wave-milestone-${item.above ? "top" : "bottom"}`}>
            <Connector
              x1={item.cx}
              y1={item.stemStartY}
              x2={item.cx}
              y2={item.stemEndY}
              lineWidth={LINE_WIDTHS.light}
            />
            <Marker x={item.cx} y={item.waveY} size={MILESTONE.markerSize} kind="ring" color={color} />
            <Badge
              icon={item.milestone.icon}
              size={MILESTONE.badgeSize}
              shape="square"
              radius="full"
              x={item.badgeX}
              y={item.badgeY}
              color={color}
              shell={true}
              borderStyle="subtle"
            />
            {item.pill ? <Pill pill={item.pill} x={item.pillX} y={item.pillY} color={color} /> : null}
            <TitleBlock titleBlock={item.titleBlock} x={item.cx} y={item.titleY} anchor="middle" />
          </g>
        );
      })}

      <TextLines textLines={layout.note} x={layout.noteX} y={layout.noteY} anchor="end" textColor={theme.colors.muted} />
    </g>
  );
}
