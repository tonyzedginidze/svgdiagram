import React from "react";
import {
  englishLabels,
  Connector, Surface, TextLines, TYPE_SCALE, accentTint, amountFormatter, evenCeil, mixHex, rampColors, roundCoordinate, sumAmounts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The bridge's length between its bank faces, shared out by duration, and the narrowest span drawn.
export const SPAN = Object.freeze({ total: 760, minLength: 64 });
// The deck with its railing, the stone over each arch crown, and the tallest arch rise and how it follows span width.
const DECK = Object.freeze({ thickness: 12, band: 5, rail: 9, post: 22, crown: 12 });
const ARCH = Object.freeze({ maxRise: 86, riseRatio: 0.46, ring: 5 });
// A pier between two arches, its footing in the water, and the abutment and bank at each end.
const PIER = Object.freeze({ width: 18, footing: 30, footingHeight: 8, below: 26 });
const BANK = Object.freeze({ abutment: 30, reach: 54 });
const WATER = Object.freeze({ depth: 24, wave: 4, waveLength: 28 });
const LABEL = Object.freeze({ maxWidth: 150, wordCap: 180, lineGap: 1, gap: 10, tierGap: 10, bottom: 12, leaderGap: 4 });
const MARK = Object.freeze({ top: 8 });
const NOTE = Object.freeze({ top: 12, maxWidth: 560 });
const PADDING = 24;

// Each span's length between pier centers from its duration, on one scale across the bridge.
export function spanLengths(durations) {
  const total = durations.reduce((sum, duration) => sum + duration, 0);
  return durations.map((duration) => (duration / total) * SPAN.total);
}

export function layoutBridge({ unit, phases }, measureText, localize = englishLabels) {
  const durations = phases.map((phase) => phase.duration);
  const elapsed = [0, ...durations.map((_, index) => sumAmounts(durations.slice(0, index + 1)))];
  const format = amountFormatter([...durations, ...elapsed], undefined, localize.language);
  const lengths = spanLengths(durations);
  const wrap = (text, style) => wrapLines(text, { style, maxWidth: LABEL.maxWidth, wordCap: LABEL.wordCap, measureText });

  const left = PADDING + BANK.reach;
  let cursor = left;
  const spans = phases.map((phase, index) => {
    const from = cursor;
    cursor += lengths[index];
    const name = wrap(phase.name, TYPE_SCALE.title), detail = wrap(`${format(phase.duration)} ${unit}`, TYPE_SCALE.small);
    const opening = { left: from + PIER.width / 2, right: cursor - PIER.width / 2 };
    return {
      index, from, to: cursor, opening, name, detail,
      centerX: roundCoordinate((from + cursor) / 2),
      rise: Math.min(ARCH.maxRise, (opening.right - opening.left) * ARCH.riseRatio),
      labelWidth: Math.max(name.width, detail.width),
      labelHeight: name.height + LABEL.lineGap + detail.height,
    };
  });
  const right = cursor;

  // Names sit centered over their spans; one that would touch its neighbor rises to the next tier.
  const tierRight = [];
  const tiered = spans.map((span) => {
    const labelLeft = span.centerX - span.labelWidth / 2;
    let tier = tierRight.findIndex((edge) => labelLeft >= edge + LABEL.gap);
    if (tier < 0) tier = tierRight.length;
    tierRight[tier] = labelLeft + span.labelWidth;
    return { ...span, tier };
  });
  const tierHeight = Math.max(...spans.map((span) => span.labelHeight)) + LABEL.tierGap;
  const labelsHeight = tierRight.length * tierHeight - LABEL.tierGap;
  const railTop = PADDING + labelsHeight + LABEL.bottom;
  const deckY = railTop + DECK.rail;
  const crownY = deckY + DECK.thickness + DECK.crown;
  const waterY = crownY + ARCH.maxRise + PIER.below;
  const labelled = tiered.map((span) => ({ ...span, labelY: railTop - LABEL.bottom - span.tier * tierHeight - span.labelHeight }));

  const marks = elapsed.map((value, index) => ({
    x: roundCoordinate(index === 0 ? left : index === phases.length ? right : spans[index - 1].to),
    label: wrapLines(format(value), { style: TYPE_SCALE.smallStrong, maxWidth: 80, measureText }),
  }));
  const marksY = waterY + WATER.depth + MARK.top;
  const note = wrapLines(localize("Span length is duration between pier centers; marks give elapsed {0}. Arch heights are schematic.", [unit]), { style: TYPE_SCALE.small, maxWidth: NOTE.maxWidth, measureText });
  const noteY = marksY + TYPE_SCALE.smallStrong.lineSpacing + NOTE.top;
  const labelsLeft = Math.min(...labelled.map((span) => span.centerX - span.labelWidth / 2));
  const labelsRight = Math.max(...labelled.map((span) => span.centerX + span.labelWidth / 2));

  return {
    width: evenCeil(Math.max(right + BANK.reach, labelsRight) + PADDING),
    height: evenCeil(noteY + note.height + PADDING),
    shift: Math.max(0, PADDING - labelsLeft),
    left, right, railTop, deckY, crownY, waterY, spans: labelled, marks, marksY,
    note: { textLines: note, x: left - BANK.reach, y: noteY },
  };
}

const point = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

// One arch opening from the water up its pier faces and over an elliptical arch that crowns under the deck.
function openingPath({ opening, rise }, crownY, waterY) {
  const springY = crownY + rise, radius = (opening.right - opening.left) / 2;
  return `M${point(opening.left, waterY)}L${point(opening.left, springY)}A${roundCoordinate(radius)} ${roundCoordinate(rise)} 0 0 1 ${point(opening.right, springY)}L${point(opening.right, waterY)}Z`;
}

function archRing({ opening, rise }, crownY) {
  const springY = crownY + rise, radius = (opening.right - opening.left) / 2;
  return `M${point(opening.left, springY)}A${roundCoordinate(radius)} ${roundCoordinate(rise)} 0 0 1 ${point(opening.right, springY)}`;
}

function wavePath(from, to, y) {
  const count = Math.ceil((to - from) / WATER.waveLength);
  const step = (to - from) / count;
  return `M${point(from, y)}${Array.from({ length: count }, (_, index) => `q${roundCoordinate(step / 2)} ${index % 2 ? WATER.wave : -WATER.wave} ${roundCoordinate(step)} 0`).join("")}`;
}

export function BridgeBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const [light, dark] = theme.mode === "dark" ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const { left, right, railTop, deckY, crownY, waterY, spans } = layout;

  const stone = mixHex(colors.line, colors.muted, 0.22);
  const stoneShade = mixHex(stone, dark, 0.16);
  const stoneLight = mixHex(stone, light, 0.4);
  const bands = spans.length > 1 ? rampColors(accent, spans.length, { faintest: 0.55, theme }) : [accent];
  const water = accentTint(accent, theme);
  const wallTop = deckY + DECK.thickness;
  const bankLeft = left - BANK.reach, bankRight = right + BANK.reach;
  const wall = `M${point(left - BANK.abutment, wallTop)}L${point(right + BANK.abutment, wallTop)}L${point(right + BANK.abutment, waterY)}L${point(left - BANK.abutment, waterY)}Z${spans.map((span) => openingPath(span, crownY, waterY)).join("")}`;
  const posts = Array.from({ length: Math.floor((right - left) / DECK.post) + 1 }, (_, index) => left + index * ((right - left) / Math.floor((right - left) / DECK.post)));

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <g transform={`translate(${layout.shift} 0)`}>
      <rect x={bankLeft} y={waterY} width={bankRight - bankLeft} height={WATER.depth} fill={water} />
      {[7, 15].map((offset) => <path key={offset} d={wavePath(left - BANK.abutment + offset, right + BANK.abutment - offset, waterY + offset)} fill="none" stroke={mixHex(accent, colors.surface, 0.45)} strokeWidth={1.2} strokeLinecap="round" />)}

      <path d={wall} fill={stone} fillRule="evenodd" />
      {spans.map((span) => <path key={span.index} d={archRing(span, crownY)} fill="none" stroke={stoneLight} strokeWidth={ARCH.ring} />)}
      {spans.map((span) => <path key={span.index} d={archRing(span, crownY)} fill="none" stroke={stoneShade} strokeWidth={1} />)}
      {spans.slice(1).map((span) => <g key={span.index}>
        <rect x={roundCoordinate(span.from - PIER.width / 2)} y={wallTop} width={2} height={waterY - wallTop} fill={light} opacity={0.3} />
        <rect x={roundCoordinate(span.from - PIER.footing / 2)} y={waterY - PIER.footingHeight} width={PIER.footing} height={PIER.footingHeight} rx={2} fill={stoneShade} />
      </g>)}

      <polygon points={`${bankLeft},${waterY + WATER.depth} ${bankLeft},${wallTop + 20} ${left - BANK.abutment},${wallTop} ${left - BANK.abutment},${waterY + WATER.depth}`} fill={mixHex(colors.edge, colors.line, 0.45)} />
      <polygon points={`${bankRight},${waterY + WATER.depth} ${bankRight},${wallTop + 20} ${right + BANK.abutment},${wallTop} ${right + BANK.abutment},${waterY + WATER.depth}`} fill={mixHex(colors.edge, colors.line, 0.45)} />

      <rect x={left - BANK.abutment} y={deckY} width={right - left + 2 * BANK.abutment} height={DECK.thickness} fill={stoneShade} />
      {spans.map((span) => <rect key={span.index} x={roundCoordinate(span.from + 1)} y={deckY} width={roundCoordinate(span.to - span.from - 2)} height={DECK.band} fill={bands[span.index]} />)}
      <rect x={left - BANK.abutment} y={railTop} width={right - left + 2 * BANK.abutment} height={2} rx={1} fill={colors.muted} />
      {posts.map((x) => <rect key={x} x={roundCoordinate(x - 0.75)} y={railTop} width={1.5} height={DECK.rail} fill={colors.muted} />)}

      {spans.map((span) => <g key={span.index}>
        {span.tier > 0 ? <Connector x1={span.centerX} y1={span.labelY + span.labelHeight + LABEL.leaderGap} x2={span.centerX} y2={railTop - LABEL.leaderGap} lineWidth={1} /> : null}
        <TextLines textLines={span.name} x={span.centerX} y={span.labelY} anchor="middle" textColor={colors.strong} />
        <TextLines textLines={span.detail} x={span.centerX} y={span.labelY + span.name.height + LABEL.lineGap} anchor="middle" textColor={colors.muted} />
      </g>)}
      {layout.marks.map((mark) => <g key={mark.x}>
        <rect x={mark.x - 0.75} y={waterY + WATER.depth} width={1.5} height={MARK.top - 3} fill={colors.line} />
        <TextLines textLines={mark.label} x={mark.x} y={layout.marksY} anchor="middle" textColor={colors.body} />
      </g>)}
      <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} textColor={colors.muted} />
    </g>
  </g>;
}
