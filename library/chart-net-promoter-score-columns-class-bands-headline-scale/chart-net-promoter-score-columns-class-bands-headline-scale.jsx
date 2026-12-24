import React from "react";
import {
  englishLabels,
  Connector, Marker, STATUS_TONES, Surface, TYPE_SCALE, TextLines, accentShade, accentTint, amountFormatter, evenCeil, markerExtent,
  measureLines, mixHex, roundCoordinate, shareTexts, styleGeometry, styleText, sumAmounts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The three classes of Reichheld's Net Promoter Score, fixed by score: their names, the field that translates each, the
// scores each spans and the status tone that carries its fixed role.
export const NPS_CLASSES = Object.freeze([
  Object.freeze({ field: "detractorsLabel", name: "Detractors", from: 0, to: 6, tone: "negative" }),
  Object.freeze({ field: "passivesLabel", name: "Passives", from: 7, to: 8, tone: "neutral" }),
  Object.freeze({ field: "promotersLabel", name: "Promoters", from: 9, to: 10, tone: "positive" }),
]);

// Score columns: the narrowest a column gets, the gap between neighbours, the plot height the busiest score reaches, and
// how far each class tone is softened toward the card surface so eleven solid columns stay calm.
const COLUMN = Object.freeze({ minWidth: 34, gap: 6, plotHeight: 168, labelGap: 6, digitGap: 6, soften: 0.22 });
// Class bands under the digits: inner padding and the gap between the class name and its count line.
const BAND = Object.freeze({ padX: 8, padY: 8, lineGap: 2, top: 8 });
// The -100 to 100 scale beside the headline: track length, tick length, the stroke of the span from zero to the score,
// and the gap from the headline block.
const SCALE = Object.freeze({ width: 216, tick: 5, spanWidth: 4, markerSize: "md", labelGap: 6 });
// The headline block: the widest the score's label wraps to, and the gaps between figure, label and caption.
const HEADLINE = Object.freeze({ labelWidth: 240, wordCap: 320, lineGap: 2 });
const NOTE_WORD_CAP = 420;

function scoreText(value) {
  const rounded = Math.round(value) || 0;
  return rounded > 0 ? `+${rounded}` : `${rounded}`;
}

export function layoutNetPromoter({ label, question, unit, responses, classLabels }, measureText, options, localize = englishLabels) {
  const treatment = styleGeometry(options);
  const style = styleText(options);
  const { padding, gap, textScale } = treatment;
  const total = sumAmounts(responses);
  const format = amountFormatter(responses, undefined, localize.language);
  const classTotals = NPS_CLASSES.map(({ from, to }) => sumAmounts(responses.slice(from, to + 1)));
  const shares = shareTexts(classTotals, localize.language);
  const [detractors, , promoters] = classTotals;
  const score = ((promoters - detractors) / total) * 100;

  const figure = measureLines([scoreText(score)], { style: TYPE_SCALE.display, measureText });
  const name = wrapLines(label, { style: style.title, maxWidth: HEADLINE.labelWidth * textScale, wordCap: HEADLINE.wordCap * textScale, measureText });
  const caption = measureLines([localize("{0} {1} · score rounded", [format(total), unit ?? localize("responses")])], { style: TYPE_SCALE.small, measureText });
  const headlineWidth = Math.max(figure.width, name.width, caption.width);
  const headlineHeight = figure.height + HEADLINE.lineGap + name.height + HEADLINE.lineGap + caption.height;

  const ticks = [-100, 0, 100].map((value) => ({ value, text: measureLines([`${value}`], { style: TYPE_SCALE.small, measureText }) }));
  const marker = markerExtent(SCALE.markerSize);
  const scaleHeight = marker * 2 + SCALE.labelGap + ticks[0].text.height;
  const scaleWidth = SCALE.width * textScale;
  const headerHeight = Math.max(headlineHeight, scaleHeight);
  const trackY = roundCoordinate(padding + (headerHeight - scaleHeight) / 2 + marker);
  const headerRight = padding + headlineWidth + gap * 2 + ticks[0].text.width / 2 + scaleWidth + ticks[2].text.width / 2;

  const bands = NPS_CLASSES.map((entry, index) => ({
    ...entry,
    heading: measureLines([classLabels?.[entry.field] ?? localize(entry.name)], { style: style.title, measureText }),
    value: measureLines([`${format(classTotals[index])} · ${shares[index]}`], { style: TYPE_SCALE.small, measureText }),
  }));
  const counts = responses.map((count) => measureLines([format(count)], { style: TYPE_SCALE.smallStrong, measureText }));
  const digits = responses.map((_, score) => measureLines([`${score}`], { style: TYPE_SCALE.small, measureText }));
  // Every column shares one width: wide enough for its count, and for each band (its columns plus the gaps between
  // them) to hold its class name and count line.
  const columnWidth = evenCeil(Math.max(
    COLUMN.minWidth,
    ...counts.map((count) => count.width + 4),
    ...bands.map(({ from, to, heading, value }) => {
      const span = to - from + 1;
      return (Math.max(heading.width, value.width) + BAND.padX * 2 - (span - 1) * COLUMN.gap) / span;
    }),
  ));
  const pitch = columnWidth + COLUMN.gap;
  const plotWidth = responses.length * pitch - COLUMN.gap;
  const plotLeft = padding;
  const countHeight = Math.max(...counts.map((count) => count.height));
  const plotTop = roundCoordinate(padding + headerHeight + gap * 1.5 + countHeight + COLUMN.labelGap);
  const baseline = plotTop + COLUMN.plotHeight;
  const peak = Math.max(...responses);
  const columns = responses.map((count, score) => {
    const height = (count / peak) * COLUMN.plotHeight;
    const x = plotLeft + score * pitch;
    return {
      x, height, top: baseline - height,
      tone: NPS_CLASSES.find(({ from, to }) => score >= from && score <= to).tone,
      count: counts[score], countTop: roundCoordinate(baseline - height - COLUMN.labelGap - counts[score].height),
      digit: digits[score],
    };
  });
  const digitsTop = baseline + COLUMN.digitGap;
  const bandTop = roundCoordinate(digitsTop + Math.max(...digits.map((digit) => digit.height)) + BAND.top);
  const bandHeight = BAND.padY * 2 + Math.max(...bands.map(({ heading, value }) => heading.height + BAND.lineGap + value.height));
  for (const band of bands) {
    band.x = plotLeft + band.from * pitch;
    band.width = (band.to - band.from + 1) * pitch - COLUMN.gap;
  }

  const textWidth = Math.max(plotWidth, headerRight - padding);
  // The scale ends flush with the plot's right edge, so the header and the columns share one frame.
  const scaleLeft = roundCoordinate(padding + textWidth - ticks[2].text.width / 2 - scaleWidth);
  const questionLines = question ? wrapLines(`"${question}"`, { style: TYPE_SCALE.small, maxWidth: textWidth, wordCap: NOTE_WORD_CAP * textScale, measureText }) : undefined;
  const questionTop = bandTop + bandHeight + gap;
  const note = wrapLines(localize("Score is the promoter share minus the detractor share, from -100 to 100. Shares and score are rounded."), { style: TYPE_SCALE.small, maxWidth: textWidth, wordCap: NOTE_WORD_CAP * textScale, measureText });
  const noteTop = questionLines ? questionTop + questionLines.height + gap / 2 : questionTop;
  return {
    width: evenCeil(padding + Math.max(textWidth, note.width, questionLines?.width ?? 0) + padding),
    height: evenCeil(noteTop + note.height + padding),
    treatment,
    figure, name, caption,
    score: Math.max(-100, Math.min(100, score)),
    ticks, trackY, scaleLeft, scaleWidth,
    columns, columnWidth, plotLeft, plotWidth, baseline, digitsTop,
    bands, bandTop, bandHeight,
    questionLines, questionTop, note, noteTop,
  };
}

export function NetPromoterBody({ layout: l, options }) {
  const theme = useTheme();
  const { padding } = l.treatment;
  const at = (value) => roundCoordinate(l.scaleLeft + ((value + 100) / 200) * l.scaleWidth);
  const accent = options.accent ?? theme.colors.accent;
  let y = padding;
  const figureY = y;
  const nameY = (y += l.figure.height + HEADLINE.lineGap);
  const captionY = y + l.name.height + HEADLINE.lineGap;
  return (
    <g>
      <Surface x={0} y={0} width={l.width} height={l.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
      <TextLines textLines={l.figure} x={padding} y={figureY} textColor={theme.colors.strong} />
      <TextLines textLines={l.name} x={padding} y={nameY} />
      <TextLines textLines={l.caption} x={padding} y={captionY} textColor={theme.colors.muted} />

      <Connector x1={at(-100)} y1={l.trackY} x2={at(100)} y2={l.trackY} head={false} />
      {l.ticks.map(({ value, text }) => (
        <g key={value}>
          <Connector x1={at(value)} y1={l.trackY - SCALE.tick} x2={at(value)} y2={l.trackY + SCALE.tick} head={false} />
          <TextLines textLines={text} x={at(value)} y={l.trackY + markerExtent(SCALE.markerSize) + SCALE.labelGap} anchor="middle" textColor={theme.colors.muted} />
        </g>
      ))}
      {Math.abs(l.score) > 0 && <Connector x1={at(0)} y1={l.trackY} x2={at(l.score)} y2={l.trackY} color={accent} lineWidth={SCALE.spanWidth} head={false} />}
      <Marker x={at(l.score)} y={l.trackY} size={SCALE.markerSize} color={accent} backdrop={theme.colors.soft} />

      {l.columns.map((column, index) => (
        <g key={index}>
          {column.height > 0 && <rect x={column.x} y={roundCoordinate(column.top)} width={l.columnWidth} height={roundCoordinate(column.height)} fill={mixHex(STATUS_TONES[column.tone], theme.colors.surface, COLUMN.soften)} />}
          <TextLines textLines={column.count} x={column.x + l.columnWidth / 2} y={column.countTop} anchor="middle" />
          <TextLines textLines={column.digit} x={column.x + l.columnWidth / 2} y={l.digitsTop} anchor="middle" textColor={theme.colors.muted} />
        </g>
      ))}
      <Connector x1={l.plotLeft} y1={l.baseline} x2={l.plotLeft + l.plotWidth} y2={l.baseline} head={false} />

      {l.bands.map((band) => (
        <g key={band.field}>
          <Surface x={band.x} y={l.bandTop} width={band.width} height={l.bandHeight} fill={accentTint(STATUS_TONES[band.tone], theme)} border={false} finish="flat" lift={false} />
          <TextLines textLines={band.heading} x={band.x + band.width / 2} y={l.bandTop + BAND.padY} anchor="middle" textColor={accentShade(STATUS_TONES[band.tone], theme)} />
          <TextLines textLines={band.value} x={band.x + band.width / 2} y={l.bandTop + BAND.padY + band.heading.height + BAND.lineGap} anchor="middle" textColor={theme.colors.body} />
        </g>
      ))}
      {l.questionLines && <TextLines textLines={l.questionLines} x={padding} y={l.questionTop} textColor={theme.colors.body} />}
      <TextLines textLines={l.note} x={padding} y={l.noteTop} textColor={theme.colors.muted} />
    </g>
  );
}
