import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, countShareText, evenCeil,
  mixHex, readableInk, seriesColors, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const FRAME = Object.freeze({ width: 218, height: 224, pad: 15, gap: 155, row: 28 });

function positions(rows, total, top, width) {
  let sum = 0;
  return rows.map(([count, successes]) => {
    const y = top + FRAME.height * sum / total;
    sum += count;
    const end = top + FRAME.height * sum / total;
    return { y, end, fill: width * successes / count };
  });
}

function changingShape(left, right, a1, a2, b1, b2) {
  const between = (right - left) * 0.46;
  return `M${left} ${a1}C${left + between} ${a1} ${right - between} ${b1} ${right} ${b1}V${b2}C${right - between} ${b2} ${left + between} ${a2} ${left} ${a2}Z`;
}

export function layoutSegmentMixReversal({ leftLabel, rightLabel, outcomeLabel, segments }, measureText, options, localize = englishLabels) {
  const leftData = segments.map(({ leftSampleCount, leftSuccessCount }) => [leftSampleCount, leftSuccessCount]);
  const rightData = segments.map(({ rightSampleCount, rightSuccessCount }) => [rightSampleCount, rightSuccessCount]);
  const overall = (records) => records.reduce(([count, pass], [size, success]) => [count + size, pass + success], [0, 0]);
  const pools = [leftData, rightData].map(overall);
  const count = amountFormatter(pools.flat(), undefined, localize.language);
  const rates = pools.map(([size, passes]) => countShareText(passes, size, localize.language));
  const compare = ([n1, a], [n2, b]) => Math.sign(a * n2 - b * n1);
  const winner = compare(...pools);
  const reversed = winner !== 0 && leftData.every((record, i) => compare(record, rightData[i]) === -winner);
  const fit = (value, style = TYPE_SCALE.small, maxWidth = 200) => wrapLines(value, { measureText, style, maxWidth, wordCap: Math.max(maxWidth, 360) });
  const summary = wrapTitleBlock({
    eyebrow: localize("Pooled {0}", [outcomeLabel]), title: localize("{0} vs {1}", [rates[0], rates[1]]),
    description: reversed ? localize("The pooled comparison reverses the result in every segment") : localize("{0} to {1} across all measured segments", [leftLabel, rightLabel]),
  }, { measureText, style: styleText(options), maxWidth: 425, wordCap: 470 });
  const headers = [leftLabel, rightLabel].map((label, i) => ({ name: fit(label, TYPE_SCALE.bodyStrong), count: fit(localize("Sample {0}", [count(pools[i][0])])) }));
  const heading = summary.height + 27;
  const scaleLabels = [fit(localize.decimal("0%")), fit(localize.decimal("50%")), fit(localize.decimal("100%"))];
  const top = heading + Math.max(...headers.map(({ name, count }) => name.height + count.height)) + 26;
  const bottom = top + FRAME.height;
  const tableTop = bottom + 9 + Math.max(...scaleLabels.map(({ height }) => height)) + 39;
  const names = segments.map(({ label }) => fit(label, TYPE_SCALE.smallStrong, 154));
  const matrix = segments.map((_, index) => {
    const text = [leftData[index], rightData[index]].map(([total, success]) => {
      const sized = [
        fit(countShareText(success, total, localize.language), TYPE_SCALE.smallStrong),
        fit(count(success) + " / " + count(total), TYPE_SCALE.small, 145),
      ];
      return sized;
    });
    return { text, label: names[index], index };
  });
  const notes = [
    fit(localize("Height shows share of that option’s sample · filled width shows the rate for {0}", [outcomeLabel]), TYPE_SCALE.small, 616),
    fit(localize("Ribbons pair the same segment across the two options"), TYPE_SCALE.small, 616),
  ];
  const columnWidth = evenCeil(Math.max(FRAME.width, ...headers.map(({ name, count }) => Math.max(name.width, count.width) + 12),
    ...matrix.flatMap(({ text }) => text.map(([rate, counts]) => rate.width + counts.width + 30))));
  const arms = [leftData, rightData].map((sample, i) => positions(sample, pools[i][0], top, columnWidth));
  const left = FRAME.pad;
  const right = left + columnWidth + Math.max(FRAME.gap, ...names.map(({ width }) => width + 40));
  const title = fit(localize("{0} by segment", [outcomeLabel]), TYPE_SCALE.smallStrong);
  const rowPitch = Math.max(FRAME.row, ...matrix.flatMap(({ label, text }) => [label.height, ...text.flat().map(({ height }) => height)]).map((height) => height + 10));
  const firstRow = tableTop + title.height + 10;
  const tail = firstRow + matrix.length * rowPitch + 10;
  return {
    width: evenCeil(Math.max(right + columnWidth, left + summary.width, ...notes.map(({ width }) => left + width)) + FRAME.pad),
    height: evenCeil(tail + 6 + notes.reduce((sum, entry) => sum + entry.height, 0) + FRAME.pad),
    summary, headers, heading, scaleLabels, arms, columnWidth, left, right, bottom, notes, matrix, tableTop, firstRow, rowPitch, tail, title,
  };
}

export function SegmentMixReversalBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const {
    summary, headers, heading, scaleLabels, arms, columnWidth, left, right, bottom, notes, matrix, title, tableTop, firstRow, rowPitch, tail,
  } = layout;
  const palette = seriesColors(matrix.length, { palette: colors.palette, theme });
  const background = theme.grounds[0].background;
  const trackOpacity = 0.20;
  const successFills = palette.map((color) => {
    const track = mixHex(color, background, 1 - trackOpacity);
    const fill = mixHex(color, track, 0.31);
    return readableInk(fill, colors.contrast, track, 3);
  });
  const keyInks = palette.map((color) => readableInk(color, colors.contrast, background, 3));
  const mid = (left + columnWidth + right) / 2;
  return <g>
    <TitleBlock titleBlock={summary} x={left} y={0} />
    {arms[0].map(({ y, end }, i) => <path key={i}
      d={changingShape(left + columnWidth, right, y, end, arms[1][i].y, arms[1][i].end)}
      fill={palette[i]} fillOpacity={0.11} stroke={colors.surface} strokeWidth={0.75} />)}
    {[left, right].map((x, i) => {
      const { name, count } = headers[i];
      return <g key={i}>
        <TextLines x={x} y={heading} textLines={name} textColor={colors.strong} />
        <TextLines x={x} y={heading + name.height + 1} textLines={count} textColor={colors.muted} />
        {arms[i].map(({ y, end, fill }, index) => <g key={index}>
          <rect x={x} y={y} width={columnWidth} height={end - y} fill={palette[index]} fillOpacity={trackOpacity} />
          {fill > 0 && <rect x={x} y={y} width={fill} height={end - y} fill={successFills[index]} />}
          <Connector x1={x} x2={x + columnWidth} y1={y} y2={y} color={colors.surface} lineWidth={1.25} />
        </g>)}
        <Connector x1={x} x2={x + columnWidth} y1={bottom} y2={bottom} lineWidth={1} />
        {scaleLabels.map((label, index) => <g key={index}>
          <Connector x1={x + columnWidth * index / 2} x2={x + columnWidth * index / 2} y1={bottom} y2={bottom + 5} lineWidth={1} />
          <TextLines x={x + columnWidth * index / 2} y={bottom + 9} textLines={label} anchor={index === 0 ? "start" : index === 1 ? "middle" : "end"} textColor={colors.muted} />
        </g>)}
      </g>;
    })}
    {matrix.map(({ label, index }) => {
      const bounds = arms.map((arm) => arm[index]);
      const y = (bounds[0].y + bounds[0].end + bounds[1].y + bounds[1].end) / 4;
      if ((bounds[0].end - bounds[0].y) + (bounds[1].end - bounds[1].y) < 2 * (label.height + 8)) return null;
      return <g key={index}>
        <rect x={mid - label.width / 2 - 5} y={y - label.height / 2 - 2} width={label.width + 10} height={label.height + 4} rx={3}
          fill={colors.surface} fillOpacity={0.82} />
        <TextLines x={mid} y={y - label.height / 2} textLines={label} anchor="middle" textColor={colors.strong} />
      </g>;
    })}
    <TextLines x={left} y={tableTop} textLines={title} textColor={colors.strong} />
    {matrix.map(({ label, text, index }) => {
      const y = firstRow + rowPitch * index;
      return <g key={index}>
        <Connector x1={left} x2={right + columnWidth} y1={y - 5} y2={y - 5} lineWidth={1} lineOpacity={0.6} />
        <rect x={mid - label.width / 2 - 14} y={y + 4} width={7} height={7} rx={1.5} fill={keyInks[index]} />
        <TextLines x={mid} y={y} textLines={label} anchor="middle" textColor={colors.strong} />
        {text.map(([rate, counts], i) => {
          const start = i ? right + 9 : left + 9;
          const end = i ? right + columnWidth - 9 : left + columnWidth - 9;
          return <g key={i}>
            <TextLines x={start} y={y} textLines={rate} textColor={colors.strong} />
            <TextLines x={end} y={y} textLines={counts} anchor="end" textColor={colors.muted} />
          </g>;
        })}
      </g>;
    })}
    {notes.map((note, i) => <TextLines key={i} x={left} y={tail + 6 + (i ? notes[0].height : 0)}
      textLines={note} textColor={colors.muted} />)}
  </g>;
}
