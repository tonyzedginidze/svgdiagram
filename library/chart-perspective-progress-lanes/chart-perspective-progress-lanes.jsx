import React from "react";
import {
  englishLabels,
  Badge, LINE_WIDTHS, TYPE_SCALE, TextLines, badgeDimensions, evenCeil, itemColors, mixHex,
  rampColors, roundCoordinate, scopedId, seriesColors, styleText, textOn, useTheme,
  wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// 1-point perspective track parameters, foreground starting-block cards, and beacon proportions.
const TRACK = Object.freeze({
  minColWidth: 136,
  colGap: 10,
  trackHeight: 196,
  finishScale: 0.44,
  headerHeight: 38,
  headerRadius: 6,
  badgeSize: "md",
  badgeGap: 14,
  descGap: 10,
  goalGap: 18,
  scaleTickGap: 10,
  scaleLabelWidth: 34,
  beaconHeight: 28,
  beaconRadius: 10,
});
const GRID_MARKS = Object.freeze([25, 50, 75, 100]);

const pt = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const polyPath = (points) => `M${points.map(([x, y]) => pt(x, y)).join("L")}Z`;

// Exact 1-point perspective projection: scale(p) = 1 / (1 + k * p) where k = (1 - sMin) / sMin.
function projectPoint(xStart, p, cx, yStart, yFinish) {
  const sMin = TRACK.finishScale;
  const k = (1 - sMin) / sMin;
  const s = 1 / (1 + k * p);
  const ty = (1 - s) / (1 - sMin);
  return {
    x: roundCoordinate(cx + (xStart - cx) * s),
    y: roundCoordinate(yStart - ty * (yStart - yFinish)),
    scale: s,
  };
}

function formatPercent(value, localize) {
  return Number.isInteger(value) ? localize.decimal(`${value}%`) : localize.decimal(`${Number(value.toFixed(1))}%`);
}

export function layoutPerspectiveLanes({ goal, tracks }, measureText, options = {}, localize = englishLabels) {
  const textStyle = styleText(options);
  const badgeBox = badgeDimensions(TRACK.badgeSize).badgeSize;

  const goalEyebrow = wrapEyebrow(localize("100% target"), { maxWidth: 140, measureText });
  const goalTitle = wrapLines(goal, { style: styleText({ typography: "poster" }).title, maxWidth: 420, wordCap: 460, measureText });

  const measured = tracks.map((track, index) => {
    const name = wrapLines(track.name, { style: textStyle.title, maxWidth: TRACK.minColWidth - 16, wordCap: Infinity, measureText });
    const description = wrapLines(track.description, {
      style: TYPE_SCALE.small,
      maxWidth: TRACK.minColWidth - 8,
      wordCap: Infinity,
      measureText,
    });
    const pctText = wrapLines(formatPercent(track.progress, localize), { style: TYPE_SCALE.smallStrong, maxWidth: 52, measureText });
    return { ...track, index, name, description, pctText };
  });

  const colWidth = evenCeil(Math.max(
    TRACK.minColWidth,
    ...measured.map((t) => Math.max(t.name.width + 20, t.description.width + 10)),
  ));
  const count = measured.length;
  const totalTrackWidth = count * colWidth + (count - 1) * TRACK.colGap;
  const leftMargin = 8;
  const trackLeft = leftMargin;
  const trackRight = trackLeft + totalTrackWidth;
  const cx = roundCoordinate((trackLeft + trackRight) / 2);

  const goalTop = 4;
  const goalTitleY = roundCoordinate(goalTop + goalEyebrow.height + 3);
  const maxPctHeight = Math.max(...measured.map((t) => t.pctText.height));
  // Reserve full upward reach of a 100% beacon + percentage tag above the horizon finish line so no pill can touch the goal title.
  const beaconClearance = Math.ceil(TRACK.beaconHeight + TRACK.beaconRadius + maxPctHeight + 14);
  const yFinish = evenCeil(goalTitleY + goalTitle.height + beaconClearance);
  const yStart = yFinish + TRACK.trackHeight;
  const headerTop = yStart;
  const headerHeight = evenCeil(Math.max(TRACK.headerHeight, ...measured.map((t) => t.name.height + 16)));
  const badgeY = roundCoordinate(headerTop + headerHeight + TRACK.badgeGap);
  const descY = roundCoordinate(badgeY + badgeBox + TRACK.descGap);
  const maxDescHeight = Math.max(...measured.map((t) => t.description.height));

  // Project cross-track percentage gridlines (25%, 50%, 75%, 100%) in exact perspective.
  const gridLines = GRID_MARKS.map((pct) => {
    const p = pct / 100;
    const leftPt = projectPoint(trackLeft, p, cx, yStart, yFinish);
    const rightPt = projectPoint(trackRight, p, cx, yStart, yFinish);
    const label = wrapLines(localize.decimal(`${pct}%`), { style: TYPE_SCALE.eyebrow, maxWidth: TRACK.scaleLabelWidth, measureText });
    return { pct, x1: leftPt.x, x2: rightPt.x, y: leftPt.y, label };
  });

  const lanes = measured.map((item, index) => {
    const xL = trackLeft + index * (colWidth + TRACK.colGap);
    const xR = xL + colWidth;
    const xMid = roundCoordinate((xL + xR) / 2);
    const p = item.progress / 100;

    const fL = projectPoint(xL, 1, cx, yStart, yFinish);
    const fR = projectPoint(xR, 1, cx, yStart, yFinish);
    const lanePath = polyPath([[xL, yStart], [fL.x, fL.y], [fR.x, fR.y], [xR, yStart]]);

    const pL = projectPoint(xL, p, cx, yStart, yFinish);
    const pR = projectPoint(xR, p, cx, yStart, yFinish);
    const fillPath = p > 0 ? polyPath([[xL, yStart], [pL.x, pL.y], [pR.x, pR.y], [xR, yStart]]) : null;

    const beacon = projectPoint(xMid, p, cx, yStart, yFinish);
    const beaconScale = roundCoordinate(0.68 + 0.32 * beacon.scale);
    const pinH = roundCoordinate(TRACK.beaconHeight * beaconScale);
    const pinR = roundCoordinate(TRACK.beaconRadius * beaconScale);
    const crownY = roundCoordinate(beacon.y - pinH);
    const labelY = roundCoordinate(crownY - pinR - item.pctText.height - 4);

    return {
      ...item,
      xL,
      xR,
      xMid,
      lanePath,
      fillPath,
      beacon,
      pinH,
      pinR,
      crownY,
      labelY,
      nameY: roundCoordinate(headerTop + (headerHeight - item.name.height) / 2),
      badgeX: roundCoordinate(xMid - badgeBox / 2),
    };
  });

  const finishLeft = projectPoint(trackLeft, 1, cx, yStart, yFinish).x;
  const finishRight = projectPoint(trackRight, 1, cx, yStart, yFinish).x;
  const width = evenCeil(trackRight + TRACK.scaleTickGap + TRACK.scaleLabelWidth + 8);
  const height = evenCeil(descY + maxDescHeight + 8);

  return {
    width,
    height,
    cx,
    colWidth,
    yStart,
    yFinish,
    finishLeft,
    finishRight,
    goalEyebrow,
    goalTitle,
    goalTop,
    goalTitleY,
    headerTop,
    headerHeight,
    badgeY,
    descY,
    gridLines,
    lanes,
  };
}

function ProgressBeacon({ lane, color, theme }) {
  const dark = theme.mode === "dark";
  const [light, shade] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const { x, y } = lane.beacon;
  const r = lane.pinR;
  const cy = lane.crownY;
  const pinRightFill = mixHex(color, shade, dark ? 0.32 : 0.22);
  const rimLight = mixHex(color, light, 0.30);

  // Sculpted teardrop beacon pin pointing cleanly to the exact projected progress coordinate (x, y).
  const pinPath = [
    `M${pt(x, y)}`,
    `C${pt(x - r * 0.45, y - lane.pinH * 0.38)} ${pt(x - r, cy + r * 0.55)} ${pt(x - r, cy)}`,
    `A${r} ${r} 0 1 1 ${pt(x + r, cy)}`,
    `C${pt(x + r, cy + r * 0.55)} ${pt(x + r * 0.45, y - lane.pinH * 0.38)} ${pt(x, y)}Z`,
  ].join("");

  const rightHalfClip = scopedId("beacon-half", [x, y, r, cy]);
  const pillW = Math.ceil(lane.pctText.width + 12);
  const pillH = Math.ceil(lane.pctText.height + 4);
  const pillX = roundCoordinate(x - pillW / 2);
  const pillY = roundCoordinate(lane.labelY - 2);

  return (
    <g>
      {!dark && (
        <ellipse cx={x} cy={roundCoordinate(y + 1)} rx={roundCoordinate(r * 0.95)} ry={roundCoordinate(r * 0.32)} fill={theme.colors.strong} opacity={0.14} />
      )}
      <defs>
        <clipPath id={rightHalfClip}>
          <rect x={x} y={roundCoordinate(cy - r - 2)} width={roundCoordinate(r + 4)} height={roundCoordinate(lane.pinH + r + 4)} />
        </clipPath>
      </defs>
      <path d={pinPath} fill={color} />
      <path d={pinPath} fill={pinRightFill} clipPath={`url(#${rightHalfClip})`} />
      <circle cx={x} cy={cy} r={roundCoordinate(r * 0.42)} fill={theme.colors.surface} />
      <circle cx={x} cy={cy} r={roundCoordinate(r * 0.72)} fill="none" stroke={rimLight} strokeWidth={0.75} opacity={0.45} />
      {/* Clean surface-backed percentage tag above the beacon */}
      <rect
        x={pillX}
        y={pillY}
        width={pillW}
        height={pillH}
        rx={roundCoordinate(pillH / 2)}
        fill={theme.colors.surface}
        stroke={mixHex(color, theme.colors.edge, 0.55)}
        strokeWidth={LINE_WIDTHS.hairline}
      />
      <TextLines
        textLines={lane.pctText}
        x={x}
        y={lane.labelY}
        anchor="middle"
        textColor={theme.colors.strong}
      />
    </g>
  );
}

export function PerspectiveLanesBody({ layout, options = {} }) {
  const theme = useTheme();
  const dark = theme.mode === "dark";
  const [light, shade] = dark
    ? [theme.colors.strong, theme.colors.surface]
    : [theme.colors.surface, theme.colors.strong];
  const baseAccent = options.accent ?? theme.colors.accent;
  const laneColors = options.colors === "palette"
    ? seriesColors(layout.lanes.length, { palette: options.palette || theme.colors.palette, theme })
    : rampColors(baseAccent, layout.lanes.length, { faintest: 0.48, deepest: 0.04, theme });

  const trackBaseA = theme.colors.soft;
  const trackBaseB = mixHex(theme.colors.soft, theme.colors.edge, dark ? 0.35 : 0.42);
  const finishBarFill = mixHex(baseAccent, shade, dark ? 0.36 : 0.28);

  // Paint beacons back-to-front (highest progress / furthest depth first) so nearer markers overlap cleanly if close.
  const beaconsByDepth = [...layout.lanes].sort((a, b) => b.progress - a.progress);

  return (
    <g>
      <defs>
        {layout.lanes.map((lane, index) => {
          const color = laneColors[index];
          const fillId = scopedId("lane-fill-grad", [index, color, light]);
          return (
            <linearGradient key={fillId} id={fillId} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor={mixHex(color, theme.colors.surface, dark ? 0.65 : 0.78)} />
              <stop offset="1" stopColor={mixHex(color, theme.colors.surface, dark ? 0.32 : 0.42)} />
            </linearGradient>
          );
        })}
      </defs>

      {/* Shared horizon goal header */}
      <TextLines
        textLines={layout.goalEyebrow}
        x={layout.cx}
        y={layout.goalTop}
        anchor="middle"
        textColor={theme.colors.muted}
      />
      <TextLines
        textLines={layout.goalTitle}
        x={layout.cx}
        y={layout.goalTitleY}
        anchor="middle"
        textColor={theme.colors.strong}
      />

      {/* Perspective track surfaces and filled progress ribbons */}
      {layout.lanes.map((lane, index) => {
        const fillId = scopedId("lane-fill-grad", [index, laneColors[index], light]);
        return (
          <g key={`lane-${index}`}>
            <path d={lane.lanePath} fill={index % 2 === 0 ? trackBaseA : trackBaseB} />
            {lane.fillPath && <path d={lane.fillPath} fill={`url(#${fillId})`} />}
          </g>
        );
      })}

      {/* True-perspective cross-track distance gridlines (25%, 50%, 75%, 100%) */}
      {layout.gridLines.map((grid) => (
        <g key={grid.pct}>
          <line
            x1={grid.x1}
            y1={grid.y}
            x2={grid.x2}
            y2={grid.y}
            stroke={grid.pct === 100 ? finishBarFill : theme.colors.line}
            strokeWidth={grid.pct === 100 ? LINE_WIDTHS.regular : LINE_WIDTHS.hairline}
            strokeDasharray={grid.pct === 100 ? undefined : "4 3"}
            opacity={grid.pct === 100 ? 0.9 : 0.7}
          />
          <TextLines
            textLines={grid.label}
            x={roundCoordinate(grid.x2 + TRACK.scaleTickGap)}
            y={roundCoordinate(grid.y - grid.label.height / 2)}
            anchor="start"
            textColor={grid.pct === 100 ? theme.colors.strong : theme.colors.muted}
          />
        </g>
      ))}

      {/* Perspective-scaled progress beacons (painted far-to-near) */}
      {beaconsByDepth.map((lane) => (
        <ProgressBeacon key={`beacon-${lane.index}`} lane={lane} color={laneColors[lane.index]} theme={theme} />
      ))}

      {/* Foreground starting-block headers, icons, and descriptions */}
      {layout.lanes.map((lane, index) => {
        const color = laneColors[index];
        const ink = textOn(color);
        const topLip = mixHex(color, light, dark ? 0.14 : 0.22);
        return (
          <g key={`card-${index}`}>
            <rect
              x={lane.xL}
              y={layout.headerTop}
              width={layout.colWidth}
              height={layout.headerHeight}
              rx={TRACK.headerRadius}
              fill={color}
            />
            <rect
              x={lane.xL}
              y={layout.headerTop}
              width={layout.colWidth}
              height={4}
              rx={2}
              fill={topLip}
              opacity={0.55}
            />
            <TextLines
              textLines={lane.name}
              x={lane.xMid}
              y={lane.nameY}
              anchor="middle"
              textColor={ink}
            />
            <Badge
              x={lane.badgeX}
              y={layout.badgeY}
              size={TRACK.badgeSize}
              radius="full"
              variant="tint"
              shell={false}
              icon={lane.icon}
              color={color}
            />
            <TextLines
              textLines={lane.description}
              x={lane.xMid}
              y={layout.descY}
              anchor="middle"
              textColor={theme.colors.muted}
            />
          </g>
        );
      })}
    </g>
  );
}
