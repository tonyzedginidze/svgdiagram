import React from "react";
import {
  englishLabels,
  Callout, Connector, Surface, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil, measureCallout, mixHex, roundCoordinate, scopedId, shareTexts, sumAmounts,
  useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The stream scale: the width of the whole inflow, which every leak's width is a share of.
const STREAM = Object.freeze({ inflow: 72 });
// The bucket: half-widths at its rim and base, its height, the ellipses that round them, and the wall of its glass.
const BUCKET = Object.freeze({ rim: 118, base: 84, height: 156, rimRound: 13, baseRound: 9, wall: 4, band: 9 });
// The share of the bucket's area the whole inflow would fill, so a full bucket still shows air under its rim.
const FILL = 0.86;
// The spout above the bucket, the drop of the inflow, and the fall of the leaks to the floor.
const SPOUT = Object.freeze({ height: 30, collar: 8, lip: 8, drop: 46 });
const FALL = Object.freeze({ height: 86, puddle: 9, gap: 20 });
const LABEL = Object.freeze({ maxWidth: 128, wordCap: 150, top: 34, gap: 16, reach: 40, calloutWidth: 170 });
const NOTE = Object.freeze({ top: 16, maxWidth: 520 });
const PADDING = 24;

export const minimumLeakWidth = 1.5;
export const minimumWaterDepth = BUCKET.baseRound + 2;
export const leakWidths = (capacity, segments) => segments.map((segment) => (segment.value / capacity) * STREAM.inflow);

export function bucketWaterArea(depth) {
  const radius = BUCKET.baseRound;
  if (depth <= radius) {
    const fraction = 1 - Math.max(0, depth) / radius;
    return BUCKET.base * radius * (Math.acos(fraction) - fraction * Math.sqrt(Math.max(0, 1 - fraction ** 2)));
  }
  const aboveBase = depth - radius;
  const flare = (BUCKET.rim - BUCKET.base) / BUCKET.height;
  return Math.PI * BUCKET.base * radius / 2 + 2 * BUCKET.base * aboveBase + flare * aboveBase ** 2;
}

export function bucketWaterDepth(share) {
  const maxDepth = BUCKET.height + BUCKET.baseRound;
  const target = share * FILL * bucketWaterArea(maxDepth);
  if (target === 0) return 0;
  let low = 0, high = maxDepth;
  for (let i = 0; i < 60; i += 1) {
    const mid = (low + high) / 2;
    if (bucketWaterArea(mid) < target) low = mid; else high = mid;
  }
  return (low + high) / 2;
}

export function layoutBucket({ prefix, suffix, capacityLabel, capacity, remainingLabel, segments }, measureText, localize = englishLabels) {
  const values = segments.map((segment) => segment.value);
  const kept = sumAmounts([capacity, ...values.map((value) => -value)]);
  const format = amountFormatter([capacity, kept, ...values], { prefix, suffix }, localize.language);
  const shares = shareTexts([...values, kept], localize.language);
  const callout = (title, description) => measureCallout({ title, description }, { maxWidth: LABEL.calloutWidth, wordCap: LABEL.calloutWidth + 40, measureText });
  const inflowCallout = callout(capacityLabel, format(capacity));
  const keptCallout = callout(remainingLabel, `${format(kept)} · ${shares[segments.length]}`);
  const leakLabels = segments.map((segment, index) => wrapTitleBlock({ title: segment.label, description: `${format(segment.value)} · ${shares[index]}` }, { maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText }));
  const labelPitch = Math.max(...leakLabels.map((label) => label.width)) + LABEL.gap;
  const labelsSpan = labelPitch * segments.length - LABEL.gap;

  const leftReach = Math.max(BUCKET.rim + LABEL.reach + inflowCallout.width, labelsSpan / 2);
  const rightReach = Math.max(BUCKET.rim + LABEL.reach + keptCallout.width, labelsSpan / 2);
  const centerX = roundCoordinate(PADDING + leftReach);
  const rimY = PADDING + SPOUT.height + SPOUT.drop;
  const baseY = rimY + BUCKET.height;
  const floorY = baseY + FALL.height;

  // The kept water's depth includes the rounded bottom as well as the sloping walls.
  const flare = (BUCKET.rim - BUCKET.base) / BUCKET.height;
  const depth = bucketWaterDepth(kept / capacity);
  const halfWidthAt = (height) => BUCKET.base + flare * height;

  const widths = leakWidths(capacity, segments);
  let leakLeft = centerX - (sumAmounts(widths) + FALL.gap * (segments.length - 1)) / 2;
  const leaks = segments.map((segment, index) => {
    const width = widths[index];
    const x = roundCoordinate(leakLeft + width / 2);
    leakLeft += width + FALL.gap;
    const labelX = roundCoordinate(centerX + (index - (segments.length - 1) / 2) * labelPitch);
    return { index, x, width, label: leakLabels[index], labelX };
  });
  const labelsTop = floorY + LABEL.top;
  const labelsBottom = labelsTop + Math.max(...leakLabels.map((label) => label.height));
  const note = wrapLines(localize("Stream widths share one scale. The water level shows the kept share by area."), { style: TYPE_SCALE.small, maxWidth: NOTE.maxWidth, measureText });
  const noteY = labelsBottom + NOTE.top;
  const inflowY = PADDING + SPOUT.height + SPOUT.drop / 2;
  const waterY = baseY + BUCKET.baseRound - depth;
  const waterHalf = waterY > baseY
    ? BUCKET.base * Math.sqrt(Math.max(0, 1 - ((waterY - baseY) / BUCKET.baseRound) ** 2))
    : halfWidthAt(baseY - waterY);

  return {
    width: evenCeil(Math.max(centerX + rightReach + PADDING, note.width + 2 * PADDING)),
    height: evenCeil(noteY + note.height + PADDING),
    centerX, rimY, baseY, floorY, depth, waterY, leaks, labelsTop,
    waterHalf, hasWater: kept > 0,
    inflow: { callout: inflowCallout, x: centerX - BUCKET.rim - LABEL.reach, y: roundCoordinate(inflowY - inflowCallout.lineY), anchorX: roundCoordinate(centerX - STREAM.inflow / 2), anchorY: roundCoordinate(inflowY) },
    kept: { callout: keptCallout, x: centerX + BUCKET.rim + LABEL.reach, y: roundCoordinate((kept > 0 ? waterY + depth / 2 : baseY - 20) - keptCallout.lineY), anchorX: roundCoordinate(centerX + halfWidthAt(Math.max(0, baseY - waterY - depth / 2)) + BUCKET.wall), anchorY: roundCoordinate(kept > 0 ? waterY + depth / 2 : baseY - 20) },
    note: { textLines: note, x: PADDING, y: noteY },
  };
}

const point = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

// The bucket's side walls and rounded base, from the left of the rim down, round the base and up to the right.
function bodyPath(centerX, rimY, baseY, inset = 0) {
  const rim = BUCKET.rim - inset, base = BUCKET.base - inset;
  return `M${point(centerX - rim, rimY)}L${point(centerX - base, baseY)}A${base} ${BUCKET.baseRound} 0 0 0 ${point(centerX + base, baseY)}L${point(centerX + rim, rimY)}`;
}

export function BucketBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const [light, dark] = theme.mode === "dark" ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const { centerX, rimY, baseY, floorY, waterY, waterHalf, leaks } = layout;
  const water = mixHex(accent, colors.surface, 0.3);
  const waterTop = mixHex(accent, colors.surface, 0.52);
  const waterDeep = mixHex(accent, dark, 0.08);
  const steel = mixHex(colors.line, colors.muted, 0.35);
  const glass = mixHex(colors.soft, colors.surface, 0.3);
  const waterRound = Math.min(layout.depth, BUCKET.baseRound + (BUCKET.rimRound - BUCKET.baseRound) * Math.max(0, baseY - waterY) / BUCKET.height);
  const waterGradient = scopedId("bucket-water", [waterTop, waterDeep]);
  const bodyClip = scopedId("bucket-body", [centerX, rimY, baseY]);
  const waterClip = scopedId("bucket-water-level", [centerX, waterY, baseY]);
  const spoutWidth = STREAM.inflow + 2 * SPOUT.lip;

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <defs>
      <linearGradient id={waterGradient} x1={0} y1={0} x2={1} y2={0}>
        <stop offset={0} stopColor={mixHex(water, light, 0.12)} /><stop offset={0.45} stopColor={water} /><stop offset={1} stopColor={waterDeep} />
      </linearGradient>
      <clipPath id={bodyClip}><path d={`${bodyPath(centerX, rimY, baseY)}Z`} /></clipPath>
      <clipPath id={waterClip}><rect x={centerX - BUCKET.rim} y={waterY} width={2 * BUCKET.rim} height={Math.max(0, baseY + BUCKET.baseRound - waterY)} /></clipPath>
    </defs>

    <rect x={roundCoordinate(centerX - BUCKET.rim - 30)} y={floorY} width={2 * BUCKET.rim + 60} height={4} rx={2} fill={mixHex(colors.edge, colors.line, 0.5)} />
    {leaks.map((leak) => <g key={leak.index}>
      <rect x={roundCoordinate(leak.x - leak.width / 2)} y={baseY} width={roundCoordinate(leak.width)} height={floorY - baseY} fill={water} />
      <ellipse cx={leak.x} cy={floorY} rx={roundCoordinate(leak.width / 2 + FALL.puddle)} ry={4} fill={water} />
    </g>)}

    <ellipse cx={centerX} cy={rimY} rx={BUCKET.rim} ry={BUCKET.rimRound} fill={mixHex(glass, colors.edge, 0.5)} stroke={steel} strokeWidth={2} />
    <rect x={roundCoordinate(centerX - STREAM.inflow / 2)} y={PADDING + SPOUT.height} width={STREAM.inflow} height={(layout.hasWater ? waterY : baseY) - PADDING - SPOUT.height} fill={water} />
    <path d={`${bodyPath(centerX, rimY, baseY)}Z`} fill={glass} opacity={0.75} />
    {layout.hasWater ? <g clipPath={`url(#${bodyClip})`}><g clipPath={`url(#${waterClip})`}>
      <rect x={centerX - BUCKET.rim} y={waterY} width={2 * BUCKET.rim} height={layout.depth} fill={`url(#${waterGradient})`} />
      <ellipse cx={centerX} cy={roundCoordinate(waterY)} rx={roundCoordinate(waterHalf)} ry={roundCoordinate(waterRound)} fill={waterTop} />
      <ellipse cx={centerX} cy={roundCoordinate(waterY)} rx={Math.min(waterHalf, STREAM.inflow / 2 + 10)} ry={roundCoordinate(waterRound * 0.5)} fill={light} opacity={0.35} />
    </g></g> : null}
    <path d={bodyPath(centerX, rimY, baseY)} fill="none" stroke={steel} strokeWidth={2} strokeLinejoin="round" />
    <path d={`M${point(centerX - BUCKET.rim + 16, rimY + 18)}L${point(centerX - BUCKET.base + 12, baseY - 14)}`} fill="none" stroke={light} strokeOpacity={0.6} strokeWidth={5} strokeLinecap="round" />
    <path d={`M${point(centerX - BUCKET.rim, rimY)}A${BUCKET.rim} ${BUCKET.rimRound} 0 0 0 ${point(centerX + BUCKET.rim, rimY)}`} fill="none" stroke={steel} strokeWidth={BUCKET.band} strokeLinecap="round" />
    <path d={`M${point(centerX - BUCKET.rim, rimY)}A${BUCKET.rim} ${BUCKET.rimRound} 0 0 0 ${point(centerX + BUCKET.rim, rimY)}`} fill="none" stroke={light} strokeOpacity={0.35} strokeWidth={2} transform="translate(0 -2.5)" />

    <rect x={roundCoordinate(centerX - spoutWidth / 2)} y={PADDING} width={spoutWidth} height={SPOUT.height} rx={3} fill={steel} />
    <rect x={roundCoordinate(centerX - spoutWidth / 2 - 4)} y={PADDING + SPOUT.height - SPOUT.collar} width={spoutWidth + 8} height={SPOUT.collar} rx={2} fill={mixHex(steel, dark, 0.2)} />
    <rect x={roundCoordinate(centerX - spoutWidth / 2 + 5)} y={PADDING} width={5} height={SPOUT.height - SPOUT.collar} fill={light} opacity={0.35} />

    <Callout callout={layout.inflow.callout} x={layout.inflow.x} y={layout.inflow.y} side="left" anchorX={layout.inflow.anchorX} anchorY={layout.inflow.anchorY} />
    <Callout callout={layout.kept.callout} x={layout.kept.x} y={layout.kept.y} side="right" anchorX={layout.kept.anchorX} anchorY={layout.kept.anchorY} />
    {leaks.map((leak) => <g key={leak.index}>
      <Connector x1={leak.x} y1={floorY + 9} x2={leak.labelX} y2={layout.labelsTop - 5} lineWidth={1} />
      <TitleBlock titleBlock={leak.label} x={leak.labelX} y={layout.labelsTop} anchor="middle" />
    </g>)}
    <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} textColor={colors.muted} />
  </g>;
}
