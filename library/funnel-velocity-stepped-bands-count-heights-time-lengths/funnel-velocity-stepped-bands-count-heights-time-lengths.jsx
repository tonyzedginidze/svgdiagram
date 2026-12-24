import React from "react";
import { englishLabels, accentShade, amountFormatter, Bracket, Connector, countShareText, evenCeil, measureBracket, measureLines, rampColors, roundCoordinate, styleGeometry, styleText, sumAmounts, Surface, TextFitError, TextLines, TYPE_SCALE, useTheme, wrapLines } from "svgdiagram-ai/kit";

// The bands: the first stage's height (every other height is its count at the same scale), and the shortest and longest
// the whole run of stages is drawn.
const BAND = Object.freeze({ firstHeight: 168, minLength: 620, maxLength: 1100 });
// A stage's label block: its title's wrap width and widest single word, the gap between the block and its band, the
// space kept between two blocks on the same side, and the gap between the block's lines.
const BLOCK = Object.freeze({ titleWidth: 124, wordCap: 190, gap: 10, between: 18, lineGap: 2 });
// The key of what height, length and the percentages show: the glyph's size, its gap to the text, the text's wrap width,
// and the space between entries.
const KEY = Object.freeze({ glyph: 18, glyphGap: 8, textWidth: 210, entryGap: 22 });
// The square total bracket's depth, so stage boundaries can tick its span like a ruler.
const BRACKET_DEPTH = 6;
// How far a band's tint starts from the theme's surface (the first stage) toward the full accent (the last).
const RAMP = Object.freeze({ faintest: 0.62 });


function stack(blocks) {
  return { blocks, width: Math.max(...blocks.map((block) => block.width)), height: sumAmounts(blocks.map((block) => block.height)) + BLOCK.lineGap * (blocks.length - 1) };
}

// The half-height of the tallest band a horizontal span overlaps, so a block clears every band it hangs over.
function tallestUnder(bands, from, to) {
  return Math.max(0, ...bands.filter((band) => band.x < to && band.x + band.length > from).map((band) => band.height / 2));
}

export function layoutVelocityFunnel({ stages, unit, countLabel, durationLabel, rateLabel, totalLabel }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options),
    text = styleText(options),
    { padding, gap, textScale } = geometry,
    count = stages.length,
    formatCount = amountFormatter(stages.map((stage) => stage.count), undefined, localize.language),
    total = sumAmounts(stages.map((stage) => stage.duration)),
    formatDuration = amountFormatter([...stages.map((stage) => stage.duration), total], { suffix: unit }, localize.language);

  const blocks = stages.map((stage, index) => {
    const lines = [
      wrapLines(stage.title, { style: TYPE_SCALE.bodyStrong, maxWidth: BLOCK.titleWidth * textScale, wordCap: BLOCK.wordCap * textScale, measureText }),
      measureLines([formatCount(stage.count)], { style: text.title, measureText }),
      measureLines([formatDuration(stage.duration)], { style: TYPE_SCALE.small, measureText }),
      ...(index ? [measureLines([countShareText(stage.count, stages[index - 1].count, localize.language)], { style: TYPE_SCALE.smallStrong, measureText })] : []),
    ];
    return { ...stack(lines), above: index % 2 === 0 };
  });

  // Same-side blocks two stages apart must clear each other however the lengths fall; that and the shortest run set the
  // scale of time.
  const pairScales = blocks.slice(2).map((block, offset) => {
    const [a, b, c] = stages.slice(offset, offset + 3).map((stage) => stage.duration);
    return ((blocks[offset].width + block.width) / 2 + BLOCK.between) / (a / 2 + b + c / 2);
  });
  const timeScale = Math.max(BAND.minLength / total, ...pairScales),
    length = timeScale * total;
  if (length > BAND.maxLength) throw new TextFitError(`The stage labels need a ${Math.round(length)}px run; the funnel holds ${BAND.maxLength}px. Shorten the stage titles.`);

  const countScale = BAND.firstHeight / stages[0].count;
  let start = 0;
  const relative = stages.map((stage) => {
    const band = { x: start * timeScale, length: stage.duration * timeScale, height: stage.count * countScale };
    start = sumAmounts([start, stage.duration]);
    return band;
  });
  const funnelLeft = padding + Math.max(0, ...blocks.map((block, index) => block.width / 2 - (relative[index].x + relative[index].length / 2)));
  const bands = relative.map((band) => ({ ...band, x: funnelLeft + band.x }));

  const keyEntries = [
    { kind: "height", text: countLabel },
    { kind: "length", text: durationLabel },
    { kind: "rate", text: rateLabel },
  ].map((entry) => {
    const label = wrapLines(entry.text, { style: TYPE_SCALE.small, maxWidth: KEY.textWidth * textScale, wordCap: KEY.textWidth * 1.6 * textScale, measureText });
    const percent = entry.kind === "rate" ? measureLines(["%"], { style: TYPE_SCALE.smallStrong, measureText }) : null;
    return { ...entry, label, percent, width: KEY.glyph + KEY.glyphGap + label.width, height: Math.max(KEY.glyph, label.height) };
  });
  let keyX = padding;
  const key = keyEntries.map((entry) => {
    const placed = { ...entry, x: keyX, y: padding };
    keyX += entry.width + KEY.entryGap;
    return placed;
  });
  const keyBottom = padding + Math.max(...keyEntries.map((entry) => entry.height));

  // Each block centers on its band; above blocks sit over every band they overlap, below blocks under them.
  const placed = blocks.map((block, index) => {
    const center = bands[index].x + bands[index].length / 2;
    const left = center - block.width / 2;
    return { ...block, center, left, clearance: tallestUnder(bands, left, left + block.width) };
  });
  const middle = Math.max(
    keyBottom + gap + BAND.firstHeight / 2,
    ...placed.filter((block) => block.above).map((block) => keyBottom + gap + block.height + BLOCK.gap + block.clearance),
  );
  const labelled = placed.map((block) => ({
    ...block,
    top: roundCoordinate(block.above ? middle - block.clearance - BLOCK.gap - block.height : middle + block.clearance + BLOCK.gap),
  }));
  const lowest = Math.max(middle + BAND.firstHeight / 2, ...labelled.map((block) => block.top + block.height));

  const totalText = wrapLines(`${totalLabel} · ${formatDuration(total)}`, { style: TYPE_SCALE.smallStrong, maxWidth: length, measureText });
  const bracket = measureBracket({ label: totalText }, { length, shape: "square", side: "bottom" });
  const bracketY = roundCoordinate(lowest + gap);
  const right = Math.max(funnelLeft + length, ...labelled.map((block) => block.left + block.width), keyX - KEY.entryGap);

  return {
    width: evenCeil(right + padding),
    height: evenCeil(bracketY + bracket.reach + padding),
    middle: roundCoordinate(middle),
    count,
    bands: bands.map((band, index) => ({
      x: roundCoordinate(band.x),
      end: roundCoordinate(band.x + band.length),
      top: roundCoordinate(middle - band.height / 2),
      bottom: roundCoordinate(middle + band.height / 2),
      empty: stages[index].count === 0,
    })),
    blocks: labelled,
    key,
    bracket: { bracket, x: roundCoordinate(funnelLeft), y: bracketY },
  };
}

function KeyGlyph({ kind, percent, x, y, color, shade }) {
  const size = KEY.glyph, head = { length: 5, halfWidth: 3 };
  if (kind === "height") return <Connector x1={x + size / 2} y1={y + size} x2={x + size / 2} y2={y} color={color} lineWidth={1.5} head={head} startHead={head} />;
  if (kind === "length") return <Connector x1={x} y1={y + size / 2} x2={x + size} y2={y + size / 2} color={color} lineWidth={1.5} head={head} startHead={head} />;
  return <TextLines textLines={percent} x={x + size / 2} y={y + (size - percent.height) / 2} anchor="middle" textColor={shade} />;
}

export function VelocityFunnelBody({ layout: l, options }) {
  const theme = useTheme(),
    accent = options.accent ?? theme.colors.accent,
    shade = accentShade(accent, theme),
    fills = rampColors(accent, l.count, { faintest: RAMP.faintest, theme });
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" />
      {l.key.map((entry) => (
        <g key={entry.kind}>
          <KeyGlyph kind={entry.kind} percent={entry.percent} x={entry.x} y={entry.y + (entry.height - KEY.glyph) / 2} color={theme.colors.muted} shade={shade} />
          <TextLines textLines={entry.label} x={entry.x + KEY.glyph + KEY.glyphGap} y={entry.y + (entry.height - entry.label.height) / 2} textColor={theme.colors.muted} />
        </g>
      ))}
      {l.bands.map((band, index) =>
        band.empty ? (
          <Connector key={index} x1={band.x} y1={l.middle} x2={band.end} y2={l.middle} color={theme.colors.line} lineWidth={1.5} dash="dashed" />
        ) : (
          <rect key={index} x={band.x} y={band.top} width={band.end - band.x} height={band.bottom - band.top} fill={fills[index]} />
        ),
      )}
      {l.blocks.map((block, index) => {
        let y = block.top;
        const colors = [theme.colors.strong, theme.colors.strong, theme.colors.muted, shade];
        return (
          <g key={index}>
            {block.blocks.map((lines, line) => {
              const element = <TextLines key={line} textLines={lines} x={block.center} y={y} anchor="middle" textColor={colors[line]} />;
              y += lines.height + BLOCK.lineGap;
              return element;
            })}
          </g>
        );
      })}
      <Bracket bracket={l.bracket.bracket} x={l.bracket.x} y={l.bracket.y} lineColor={theme.colors.line} textColor={theme.colors.body} />
      {l.bands.slice(1).map((band, index) => (
        <Connector key={index} x1={band.x} y1={l.bracket.y} x2={band.x} y2={l.bracket.y + BRACKET_DEPTH} color={theme.colors.line} lineWidth={1} />
      ))}
    </g>
  );
}
