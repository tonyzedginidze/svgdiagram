import React from "react";
import {
  englishLabels,
  Connector, Marker, PlotAnnotation, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, evenCeil,
  markerExtent, measureLines, mixHex, plotAnnotationCorners, readableInk, roundCoordinate, scopedId, seriesColors,
  styleGeometry, styleText, useTheme, valuePosition, valueScale, wrapLines,
} from "svgdiagram-ai/kit";

// Plot frame and elevation axis geometry: vertical scale height, ticks, horizontal gridlines, and baseline stroke.
const PLOT = Object.freeze({
  height: 248,
  tickCount: 5,
  tickGap: 10,
  tickLength: 5,
  tickTextGap: 8,
  sideInset: 18,
  gridWidth: 1,
  spineWidth: 1,
  baselineWidth: 1.5,
});

// Peak proportions and spacing: half-widths stay strictly below one column pitch so adjacent bases overlap near
// their lower slopes while never crossing a neighbor's summit centerline.
const PEAK = Object.freeze({
  minPitch: 136,
  baseShareMin: 0.5,
  baseShareSpan: 0.24,
  minSnowHeight: 18,
  markerSize: "sm",
  markerKind: "ring",
  valueGap: 6,
  valueHorizontalGap: 14,
  silhouetteWidth: 2.5,
});

// Captions beneath the baseline: wrapped label and optional description centered under each peak's apex.
const CAPTION = Object.freeze({
  width: 142,
  wordCap: 330,
  topGap: 14,
  descGap: 4,
  tickLength: 5,
});

// Deterministic alpine facet variations per peak (all u offsets stay strictly inside [-t, t] of the peak triangle).
const RIDGE_PROFILES = Object.freeze([
  Object.freeze({ m1: [0.27, -0.04], m2: [0.62, 0.04], foot: -0.03, leftKnee: [0.64, -0.28], leftFoot: -0.44, rightKnee: [0.6, 0.34], rightFoot: 0.52, snowL: 0.27, snowR: 0.26 }),
  Object.freeze({ m1: [0.29, 0.04], m2: [0.6, -0.04], foot: 0.03, leftKnee: [0.62, -0.32], leftFoot: -0.48, rightKnee: [0.63, 0.3], rightFoot: 0.46, snowL: 0.28, snowR: 0.29 }),
  Object.freeze({ m1: [0.26, -0.03], m2: [0.64, 0.05], foot: -0.02, leftKnee: [0.66, -0.26], leftFoot: -0.42, rightKnee: [0.58, 0.33], rightFoot: 0.5, snowL: 0.25, snowR: 0.27 }),
  Object.freeze({ m1: [0.28, 0.03], m2: [0.61, -0.03], foot: 0.04, leftKnee: [0.6, -0.3], leftFoot: -0.46, rightKnee: [0.64, 0.32], rightFoot: 0.48, snowL: 0.29, snowR: 0.26 }),
  Object.freeze({ m1: [0.27, -0.05], m2: [0.63, 0.03], foot: -0.04, leftKnee: [0.63, -0.29], leftFoot: -0.45, rightKnee: [0.61, 0.35], rightFoot: 0.53, snowL: 0.26, snowR: 0.28 }),
  Object.freeze({ m1: [0.28, 0.02], m2: [0.59, -0.05], foot: 0.02, leftKnee: [0.65, -0.31], leftFoot: -0.47, rightKnee: [0.59, 0.29], rightFoot: 0.45, snowL: 0.27, snowR: 0.27 }),
]);

const pointList = (points) => points.map(([x, y]) => `${roundCoordinate(x)},${roundCoordinate(y)}`).join(" ");
const polylinePath = (points) => `M${points.map(([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`).join("L")}`;

function unitOptions(unit) {
  if (!unit) return {};
  if (/^[$€£¥][A-Za-z%]?$/.test(unit)) return { prefix: unit[0], suffix: unit.slice(1) };
  return { suffix: unit };
}

function buildPeakGeometry({ cx, apexY, baselineY, halfWidth, profileIndex }) {
  const height = baselineY - apexY;
  const profile = RIDGE_PROFILES[profileIndex % RIDGE_PROFILES.length];
  const pt = (t, u) => [roundCoordinate(cx + u * halfWidth), roundCoordinate(apexY + t * height)];

  const apex = pt(0, 0);
  const leftToe = pt(1, -1);
  const rightToe = pt(1, 1);
  const m1 = pt(profile.m1[0], profile.m1[1]);
  const m2 = pt(profile.m2[0], profile.m2[1]);
  const foot = pt(1, profile.foot);

  const leftKnee = pt(profile.leftKnee[0], profile.leftKnee[1]);
  const leftFoot = pt(1, profile.leftFoot);
  const rightKnee = pt(profile.rightKnee[0], profile.rightKnee[1]);
  const rightFoot = pt(1, profile.rightFoot);

  let snow = null;
  if (height >= PEAK.minSnowHeight) {
    const sl = pt(profile.snowL, -profile.snowL);
    const sl1 = pt(profile.snowL + 0.06, -profile.snowL * 0.54);
    const sl2 = pt(profile.snowL - 0.03, -profile.snowL * 0.22);
    const sr = pt(profile.snowR, profile.snowR);
    const sr1 = pt(profile.snowR - 0.03, profile.snowR * 0.26);
    const sr2 = pt(profile.snowR + 0.06, profile.snowR * 0.58);
    snow = {
      lit: [apex, m1, sl2, sl1, sl],
      shade: [apex, sr, sr2, sr1, m1],
      hem: [sl, sl1, sl2, m1, sr1, sr2, sr],
    };
  }

  return {
    apex,
    leftToe,
    rightToe,
    outerSlope: [leftToe, apex, rightToe],
    litFace: [apex, m1, m2, foot, leftToe],
    litSpur: [m1, m2, foot, leftFoot, leftKnee],
    shadeFace: [apex, rightToe, foot, m2, m1],
    shadeSpur: [m1, rightKnee, rightFoot, foot, m2],
    ridgeLine: [apex, m1, m2, foot],
    snow,
  };
}

export function layoutMountainRange({ bars, unit }, measureText, options, localize = englishLabels) {
  const { padding, gap, textScale } = styleGeometry(options);
  const style = styleText(options);
  const values = bars.map((bar) => bar.value);
  const scale = valueScale([0, ...values], { ticks: PLOT.tickCount });
  const format = amountFormatter([...scale.ticks, ...values], unitOptions(unit), localize.language);

  const captionMaxWidth = Math.round(CAPTION.width * textScale);
  const captionWordCap = Math.round(CAPTION.wordCap * textScale);
  const markerReach = markerExtent(PEAK.markerSize, PEAK.markerKind);

  const tickEntries = scale.ticks.map((value) => ({
    value,
    position: scale.position(value),
    text: measureLines([format(value)], { style: TYPE_SCALE.small, measureText }),
  }));
  const tickWidth = Math.max(...tickEntries.map((tick) => tick.text.width));
  const plotHeight = evenCeil(Math.max(
    PLOT.height,
    scale.minimumLength(tickEntries.map((tick) => tick.text.height), PLOT.tickGap),
  ));

  const items = bars.map((bar, index) => {
    const label = wrapLines(bar.label, { style: style.title, maxWidth: captionMaxWidth, wordCap: captionWordCap, measureText });
    const description = bar.description
      ? wrapLines(bar.description, { style: TYPE_SCALE.small, maxWidth: captionMaxWidth, wordCap: captionWordCap, measureText })
      : null;
    const valueText = measureLines([format(bar.value)], { style: TYPE_SCALE.bodyStrong, measureText });
    const [[aLeft, aTop], [aRight, aBottom]] = plotAnnotationCorners({ x: 0, y: 0, width: valueText.width, height: valueText.height });
    const annotationWidth = aRight - aLeft;
    const annotationPadTop = -aTop;
    const annotationPadBottom = aBottom - valueText.height;
    const ratio = valuePosition(bar.value, scale.min, scale.max);
    const captionWidth = Math.max(label.width, description?.width ?? 0);
    return {
      index,
      value: bar.value,
      ratio,
      label,
      description,
      valueText,
      annotationWidth,
      annotationPadTop,
      annotationPadBottom,
      captionWidth,
      captionHeight: label.height + (description ? CAPTION.descGap + description.height : 0),
    };
  });

  const maxCaptionWidth = Math.max(...items.map((item) => item.captionWidth));
  const maxAnnotationWidth = Math.max(...items.map((item) => item.annotationWidth));
  const pitch = evenCeil(Math.max(
    PEAK.minPitch,
    maxCaptionWidth + gap,
    maxAnnotationWidth + PEAK.valueHorizontalGap,
  ));

  const halfWidthOf = (ratio) => roundCoordinate(pitch * (PEAK.baseShareMin + PEAK.baseShareSpan * Math.sqrt(Math.max(0, ratio))));

  const topTickHeight = tickEntries.at(-1).text.height;
  const maxPeakTopOverhang = Math.max(
    topTickHeight / 2,
    ...items.map((item) => {
      const valueTopOffset = item.ratio * plotHeight + markerReach + PEAK.valueGap + item.valueText.height + item.annotationPadTop;
      return Math.max(0, valueTopOffset - plotHeight);
    }),
  );

  const plotTop = roundCoordinate(padding + maxPeakTopOverhang);
  const baselineY = roundCoordinate(plotTop + plotHeight);
  const plotLeft = roundCoordinate(padding + tickWidth + PLOT.tickTextGap + PLOT.tickLength);

  const firstHalfW = halfWidthOf(items[0].ratio);
  const lastHalfW = halfWidthOf(items.at(-1).ratio);
  const firstReach = Math.max(firstHalfW, items[0].captionWidth / 2, items[0].annotationWidth / 2);
  const lastReach = Math.max(lastHalfW, items.at(-1).captionWidth / 2, items.at(-1).annotationWidth / 2);

  const firstCx = roundCoordinate(plotLeft + PLOT.sideInset + firstReach);
  const lastCx = roundCoordinate(firstCx + (items.length - 1) * pitch);
  const plotRight = roundCoordinate(lastCx + lastReach + PLOT.sideInset);

  const labelY = roundCoordinate(baselineY + CAPTION.topGap);
  const peaks = items.map((item) => {
    const cx = roundCoordinate(firstCx + item.index * pitch);
    const apexY = roundCoordinate(baselineY - item.ratio * plotHeight);
    const halfWidth = halfWidthOf(item.ratio);
    const valueY = roundCoordinate(apexY - markerReach - PEAK.valueGap - item.valueText.height);
    const valueX = roundCoordinate(cx - item.valueText.width / 2);
    const geometry = buildPeakGeometry({ cx, apexY, baselineY, halfWidth, profileIndex: item.index });
    return {
      index: item.index,
      cx,
      apexY,
      height: roundCoordinate(baselineY - apexY),
      halfWidth,
      valueText: item.valueText,
      valueX,
      valueY,
      label: item.label,
      labelY,
      description: item.description,
      descriptionY: item.description ? roundCoordinate(labelY + item.label.height + CAPTION.descGap) : null,
      geometry,
    };
  });

  // Paint taller peaks behind shorter peaks so a shorter foreground summit is never obscured by a taller neighbor.
  const paintOrder = [...peaks].sort((a, b) => (b.height - a.height) || (a.index - b.index)).map((peak) => peak.index);

  const ticks = tickEntries.map((tick) => ({
    value: tick.value,
    y: roundCoordinate(baselineY - tick.position * plotHeight),
    text: tick.text,
  }));

  const maxCaptionHeight = Math.max(...items.map((item) => item.captionHeight));
  const width = evenCeil(plotRight + padding);
  const height = evenCeil(labelY + maxCaptionHeight + padding);

  return {
    width,
    height,
    plotLeft,
    plotRight,
    plotTop,
    baselineY,
    ticks,
    peaks,
    paintOrder,
  };
}

function peakPalette(tone, theme) {
  const { colors, mode } = theme;
  if (mode === "dark") {
    return {
      litTop: mixHex(tone, colors.strong, 0.16),
      litBottom: mixHex(tone, colors.surface, 0.14),
      litSpur: mixHex(tone, colors.surface, 0.24),
      shadeTop: mixHex(tone, colors.surface, 0.34),
      shadeBottom: mixHex(tone, colors.surface, 0.48),
      shadeSpur: mixHex(tone, colors.surface, 0.2),
      snowLit: mixHex(colors.strong, tone, 0.28),
      snowShade: mixHex(mixHex(colors.strong, colors.surface, 0.45), tone, 0.22),
      snowEdge: mixHex(colors.strong, tone, 0.42),
      ridgeStroke: colors.strong,
      ridgeOpacity: 0.16,
    };
  }
  return {
    litTop: mixHex(tone, colors.surface, 0.24),
    litBottom: mixHex(tone, colors.surface, 0.04),
    litSpur: mixHex(tone, colors.strong, 0.09),
    shadeTop: mixHex(tone, colors.strong, 0.17),
    shadeBottom: mixHex(tone, colors.strong, 0.33),
    shadeSpur: mixHex(tone, colors.strong, 0.1),
    snowLit: mixHex(colors.surface, tone, 0.09),
    snowShade: mixHex(mixHex(colors.surface, colors.line, 0.42), tone, 0.14),
    snowEdge: mixHex(tone, colors.line, 0.48),
    ridgeStroke: colors.surface,
    ridgeOpacity: 0.48,
  };
}

export function MountainRangeBody({ layout, options }) {
  const theme = useTheme();
  const { colors, mode } = theme;
  const tones = seriesColors(layout.peaks.length, { palette: options.palette || colors.palette, theme });
  const peaksByIndex = layout.peaks;

  return (
    <g>
      <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} radius={0} />

      <g className="mountain-elevation-grid">
        <Connector
          x1={layout.plotLeft}
          y1={layout.plotTop}
          x2={layout.plotLeft}
          y2={layout.baselineY}
          lineWidth={PLOT.spineWidth}
          color={colors.line}
        />
        {layout.ticks.map((tick, index) => (
          <g key={index}>
            {tick.value > 0 && (
              <Connector
                x1={layout.plotLeft}
                y1={tick.y}
                x2={layout.plotRight}
                y2={tick.y}
                lineWidth={PLOT.gridWidth}
                color={colors.edge}
              />
            )}
            <Connector
              x1={roundCoordinate(layout.plotLeft - PLOT.tickLength)}
              y1={tick.y}
              x2={layout.plotLeft}
              y2={tick.y}
              lineWidth={PLOT.spineWidth}
              color={colors.line}
            />
            <TextLines
              textLines={tick.text}
              x={roundCoordinate(layout.plotLeft - PLOT.tickLength - PLOT.tickTextGap)}
              y={roundCoordinate(tick.y - tick.text.height / 2)}
              anchor="end"
              textColor={colors.muted}
            />
          </g>
        ))}
      </g>

      <defs>
        {layout.peaks.map((peak) => {
          const tone = tones[peak.index];
          const paint = peakPalette(tone, theme);
          const litGradId = scopedId("mountain-lit", [peak.index, peak.apexY, layout.baselineY, paint.litTop, paint.litBottom]);
          const shadeGradId = scopedId("mountain-shade", [peak.index, peak.apexY, layout.baselineY, paint.shadeTop, paint.shadeBottom]);
          const clipId = scopedId("mountain-clip", [peak.index, peak.cx, peak.apexY, peak.halfWidth, layout.baselineY]);
          return (
            <React.Fragment key={peak.index}>
              {mode !== "dark" && (
                <>
                  <linearGradient id={litGradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={paint.litTop} />
                    <stop offset="100%" stopColor={paint.litBottom} />
                  </linearGradient>
                  <linearGradient id={shadeGradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={paint.shadeTop} />
                    <stop offset="100%" stopColor={paint.shadeBottom} />
                  </linearGradient>
                </>
              )}
              <clipPath id={clipId}>
                <rect
                  x={roundCoordinate(peak.cx - peak.halfWidth - PEAK.silhouetteWidth)}
                  y={peak.apexY}
                  width={roundCoordinate(peak.halfWidth * 2 + PEAK.silhouetteWidth * 2)}
                  height={Math.max(0.5, roundCoordinate(layout.baselineY - peak.apexY))}
                />
              </clipPath>
            </React.Fragment>
          );
        })}
      </defs>

      <g className="mountain-peaks-layer">
        {layout.paintOrder.map((peakIndex) => {
          const peak = peaksByIndex[peakIndex];
          const tone = tones[peakIndex];
          const paint = peakPalette(tone, theme);
          const litGradId = scopedId("mountain-lit", [peak.index, peak.apexY, layout.baselineY, paint.litTop, paint.litBottom]);
          const shadeGradId = scopedId("mountain-shade", [peak.index, peak.apexY, layout.baselineY, paint.shadeTop, paint.shadeBottom]);
          const clipId = scopedId("mountain-clip", [peak.index, peak.cx, peak.apexY, peak.halfWidth, layout.baselineY]);
          const { geometry } = peak;
          return (
            <g key={peakIndex}>
              <g clipPath={`url(#${clipId})`}>
                <path
                  d={polylinePath(geometry.outerSlope)}
                  fill="none"
                  stroke={colors.soft}
                  strokeWidth={PEAK.silhouetteWidth * 2}
                  strokeLinejoin="round"
                />
              </g>
              <polygon points={pointList(geometry.litFace)} fill={mode === "dark" ? paint.litTop : `url(#${litGradId})`} />
              <polygon points={pointList(geometry.litSpur)} fill={paint.litSpur} />
              <polygon points={pointList(geometry.shadeFace)} fill={mode === "dark" ? paint.shadeBottom : `url(#${shadeGradId})`} />
              <polygon points={pointList(geometry.shadeSpur)} fill={paint.shadeSpur} />
              {geometry.snow && (
                <g>
                  <polygon points={pointList(geometry.snow.lit)} fill={paint.snowLit} />
                  <polygon points={pointList(geometry.snow.shade)} fill={paint.snowShade} />
                  <path
                    d={polylinePath([geometry.snow.lit.at(-1), geometry.apex, geometry.snow.shade[1]])}
                    fill="none"
                    stroke={paint.snowEdge}
                    strokeWidth={0.75}
                    strokeOpacity={0.55}
                    strokeLinejoin="round"
                  />
                </g>
              )}
              <path
                d={polylinePath(geometry.ridgeLine)}
                fill="none"
                stroke={paint.ridgeStroke}
                strokeWidth={1}
                strokeOpacity={paint.ridgeOpacity}
                strokeLinejoin="round"
              />
            </g>
          );
        })}
      </g>

      <Connector
        x1={layout.plotLeft}
        y1={layout.baselineY}
        x2={layout.plotRight}
        y2={layout.baselineY}
        lineWidth={PLOT.baselineWidth}
        color={colors.line}
      />

      <g className="mountain-annotations-layer">
        {layout.peaks.map((peak) => {
          const tone = tones[peak.index];
          const valueInk = readableInk(accentShade(tone, theme), colors.strong, colors.soft);
          return (
            <g key={peak.index}>
              <Marker
                x={peak.cx}
                y={peak.apexY}
                size={PEAK.markerSize}
                kind={PEAK.markerKind}
                color={tone}
                backdrop={colors.soft}
              />
              <PlotAnnotation
                x={peak.valueX}
                y={peak.valueY}
                width={peak.valueText.width}
                height={peak.valueText.height}
              >
                <TextLines
                  textLines={peak.valueText}
                  x={peak.cx}
                  y={peak.valueY}
                  anchor="middle"
                  textColor={valueInk}
                />
              </PlotAnnotation>
              <Connector
                x1={peak.cx}
                y1={layout.baselineY}
                x2={peak.cx}
                y2={roundCoordinate(layout.baselineY + CAPTION.tickLength)}
                lineWidth={PLOT.spineWidth}
                color={tone}
              />
              <TextLines
                textLines={peak.label}
                x={peak.cx}
                y={peak.labelY}
                anchor="middle"
                textColor={colors.strong}
              />
              {peak.description && (
                <TextLines
                  textLines={peak.description}
                  x={peak.cx}
                  y={peak.descriptionY}
                  anchor="middle"
                  textColor={colors.muted}
                />
              )}
            </g>
          );
        })}
      </g>
    </g>
  );
}
