import React from "react";
import { englishLabels, amountFormatter, countShareText, evenCeil, measureLines, rampColors, roundCoordinate, styleGeometry, styleText, Surface, TextLines, TYPE_SCALE, useTheme, wrapLines } from "svgdiagram-ai/kit";

// Two funnels share one count scale and meet at a spine of stage names; each band's count and kept share sit past its end.
const FUNNEL = Object.freeze({
  halfWidth: 250, // the widest first-stage band, either side
  spineText: 136, // stage names wrap within this width before the spine widens
  spinePad: 12, // spine card padding around its text
  wordCap: 320,
  bandHeight: 34, // minimum band thickness; rows grow with their text
  attach: 4, // gap between the spine card and the bands
  endGap: 8, // gap between a band's end and its count
  captionGap: 2,
  headerGap: 10,
  noteGap: 14,
  faintest: 0.84, // transition tint between stages
  deepest: 0.5, // band tint
});


// Right share minus left share, in tenths of a percentage point rounded half away from zero, from the exact counts.
function gapText(left, leftWhole, right, rightWhole, localize) {
  if (!leftWhole || !rightWhole) return "–";
  const numerator = BigInt(right) * BigInt(leftWhole) - BigInt(left) * BigInt(rightWhole);
  if (numerator === 0n) return localize("0 pts");
  const denominator = BigInt(leftWhole) * BigInt(rightWhole);
  const magnitude = numerator < 0n ? -numerator : numerator;
  const tenths = Number((2000n * magnitude + denominator) / (2n * denominator));
  const sign = numerator < 0n ? "−" : "+";
  return tenths === 0 ? localize("{0}<0.1 pts", [sign]) : localize("{0}{1} pts", [sign, localize.decimal((tenths / 10).toFixed(1))]);
}

export function layoutMirroredFunnel({ unit, sides, stages }, measureText, options, localize = englishLabels) {
  const { padding, gap, textScale } = styleGeometry(options), style = styleText(options);
  const wordCap = FUNNEL.wordCap * textScale;
  const counts = stages.flatMap((stage) => [stage.left, stage.right]);
  const format = amountFormatter(counts, undefined, localize.language);
  const peak = Math.max(stages[0].left, stages[0].right);
  const halfWidth = evenCeil(FUNNEL.halfWidth * textScale);
  const line = (value, typeStyle) => measureLines([value], { style: typeStyle, measureText });
  const end = (count, previous) => {
    const countText = line(format(count), TYPE_SCALE.bodyStrong);
    const shareLines = previous === undefined ? null : line(countShareText(count, previous, localize.language), TYPE_SCALE.small);
    return { count, countText, shareLines, width: Math.max(countText.width, shareLines?.width ?? 0), height: countText.height + (shareLines ? FUNNEL.captionGap + shareLines.height : 0), band: peak ? (count / peak) * halfWidth : 0 };
  };
  const rows = stages.map((stage, index) => {
    const previous = stages[index - 1];
    const name = wrapLines(stage.title, { maxWidth: FUNNEL.spineText * textScale, wordCap, style: style.title, measureText });
    const gapLines = previous ? line(gapText(stage.left, previous.left, stage.right, previous.right, localize), TYPE_SCALE.smallStrong) : null;
    return { title: stage.title, name, gapLines, left: end(stage.left, previous?.left), right: end(stage.right, previous?.right) };
  });
  const overall = (key) => stages.length > 1 ? countShareText(stages.at(-1)[key], stages[0][key], localize.language) : null;
  const headers = sides.map((side, index) => {
    const key = index ? "right" : "left";
    const titleLines = wrapLines(side.title, { maxWidth: halfWidth, wordCap, style: TYPE_SCALE.bodyStrong, measureText });
    const overallLines = line(localize("{0} overall", [overall(key)]), TYPE_SCALE.small);
    return { titleLines, overallLines, width: Math.max(titleLines.width, overallLines.width), height: titleLines.height + FUNNEL.captionGap + overallLines.height };
  });
  const unitLines = unit ? line(unit, TYPE_SCALE.smallStrong) : null;
  const spineWidth = evenCeil(Math.max(...rows.flatMap((row) => [row.name.width, row.gapLines?.width ?? 0]), unitLines?.width ?? 0) + FUNNEL.spinePad * 2);
  const outer = (key) => Math.max(...rows.map((row) => row[key].band + FUNNEL.endGap + row[key].width), headers[key === "left" ? 0 : 1].width);
  const leftReach = evenCeil(outer("left")), rightReach = evenCeil(outer("right"));
  const spineX = padding + leftReach + FUNNEL.attach;
  const leftEdge = spineX - FUNNEL.attach, rightEdge = spineX + spineWidth + FUNNEL.attach;
  const headerHeight = Math.max(...headers.map((header) => header.height), unitLines?.height ?? 0);
  const rowTop = padding + headerHeight + FUNNEL.headerGap;
  const rowHeight = evenCeil(Math.max(FUNNEL.bandHeight, ...rows.flatMap((row) => [row.name.height + (row.gapLines ? FUNNEL.captionGap + row.gapLines.height : 0), row.left.height, row.right.height])) + FUNNEL.spinePad);
  rows.forEach((row, index) => {
    row.top = rowTop + index * (rowHeight + gap);
    row.center = row.top + rowHeight / 2;
    row.left.edge = roundCoordinate(leftEdge - row.left.band);
    row.right.edge = roundCoordinate(rightEdge + row.right.band);
  });
  const rowBottom = rows.at(-1).top + rowHeight;
  const width = evenCeil(spineX + spineWidth + FUNNEL.attach + rightReach + padding);
  const [leftTitle, rightTitle] = sides.map((side) => side.title);
  const note = wrapLines(localize("Band widths share one scale. Percentages are kept from the previous stage, rounded; gaps are {0} minus {1}, in percentage points.", [rightTitle, leftTitle]), { maxWidth: width - padding * 2, wordCap: width - padding * 2, style: TYPE_SCALE.small, measureText });
  const noteTop = rowBottom + FUNNEL.noteGap;
  return { width, height: evenCeil(noteTop + note.height + padding), padding, gap, rows, rowHeight, rowTop, rowBottom, spineX, spineWidth, leftEdge, rightEdge, headers, headerTop: padding, headerHeight, unitLines, note, noteTop };
}

// One cohort's bands and the tapered joins between them; side is -1 for left, 1 for right.
function Wing({ layout, side, band, join }) {
  const key = side < 0 ? "left" : "right";
  const base = side < 0 ? layout.leftEdge : layout.rightEdge;
  const { rows, rowHeight } = layout;
  return <g data-side={key}>
    {rows.slice(1).map((row, index) => {
      const above = rows[index];
      const y1 = above.top + rowHeight, y2 = row.top;
      return <path key={`join-${index}`} d={`M${base} ${y1}L${above[key].edge} ${y1}L${row[key].edge} ${y2}L${base} ${y2}Z`} fill={join} />;
    })}
    {rows.map((row, index) => row[key].edge !== base && <rect key={index} data-count={row[key].count} x={Math.min(base, row[key].edge)} y={row.top} width={Math.abs(row[key].edge - base)} height={rowHeight} fill={band} />)}
  </g>;
}

function EndCaption({ end, side, center }) {
  const theme = useTheme();
  const x = end.edge + side * FUNNEL.endGap, anchor = side < 0 ? "end" : "start", top = roundCoordinate(center - end.height / 2);
  return <g>
    <TextLines textLines={end.countText} x={x} y={top} anchor={anchor} />
    {end.shareLines && <TextLines textLines={end.shareLines} x={x} y={top + end.countText.height + FUNNEL.captionGap} anchor={anchor} textColor={theme.colors.muted} />}
  </g>;
}

export function MirroredFunnelBody({ layout, options }) {
  const theme = useTheme();
  const [join, band] = rampColors(options.accent || theme.colors.accent, 2, { faintest: FUNNEL.faintest, deepest: FUNNEL.deepest, theme });
  const { rows, spineX, spineWidth, headers, headerTop, headerHeight } = layout;
  const spineCenter = spineX + spineWidth / 2;
  const headerBlock = (header, x, anchor) => <g>
    <TextLines textLines={header.titleLines} x={x} y={headerTop + headerHeight - header.height} anchor={anchor} />
    <TextLines textLines={header.overallLines} x={x} y={headerTop + headerHeight - header.overallLines.height} anchor={anchor} textColor={theme.colors.muted} />
  </g>;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    {headerBlock(headers[0], layout.leftEdge, "end")}
    {headerBlock(headers[1], layout.rightEdge, "start")}
    {layout.unitLines && <TextLines textLines={layout.unitLines} x={spineCenter} y={headerTop + headerHeight - layout.unitLines.height} anchor="middle" textColor={theme.colors.muted} />}
    <Wing layout={layout} side={-1} band={band} join={join} />
    <Wing layout={layout} side={1} band={band} join={join} />
    <Surface x={spineX} y={layout.rowTop} width={spineWidth} height={layout.rowBottom - layout.rowTop} />
    {rows.map((row, index) => {
      const blockHeight = row.name.height + (row.gapLines ? FUNNEL.captionGap + row.gapLines.height : 0);
      const top = roundCoordinate(row.center - blockHeight / 2);
      return <g key={index} data-stage={row.title}>
        <TextLines textLines={row.name} x={spineCenter} y={top} anchor="middle" />
        {row.gapLines && <TextLines textLines={row.gapLines} x={spineCenter} y={top + row.name.height + FUNNEL.captionGap} anchor="middle" textColor={theme.colors.muted} />}
        <EndCaption end={row.left} side={-1} center={row.center} />
        <EndCaption end={row.right} side={1} center={row.center} />
      </g>;
    })}
    <TextLines textLines={layout.note} x={layout.padding} y={layout.noteTop} textColor={theme.colors.muted} />
  </g>;
}
