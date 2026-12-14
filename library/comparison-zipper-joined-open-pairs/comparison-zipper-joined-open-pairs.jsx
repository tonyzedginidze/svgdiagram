import React from "react";
import {
  TextLines, TitleBlock, evenCeil, mixHex, roundCoordinate, roundedPolygonPath, roundedRectPath, scopedId, styleGeometry, styleText, useTheme, wrapLines,
  wrapTitleBlock,
} from "svgdiagram-ai/kit";

const TEXT = Object.freeze({ label: 150, minLabel: 96, wordCap: 200 });
const ROW_PITCH = 44;
// A tooth grips its tape at reach from the seam, crosses the seam with a neck and ends in a head taller than the neck,
// so the two heads of a pair hook behind each other with clear between every facing edge.
const TOOTH = Object.freeze({ height: 32, neck: 10, head: 20, headWidth: 10, clear: 2, reach: 34, corner: 3.5, glintInset: 4, glintDrop: 2.5 });
const TAPE = Object.freeze({ inner: 28, cord: 9, labelGap: 12, padX: 16, top: 12, nameGap: 10, end: 14, corner: 6, stitchInset: 6, stitchEnd: 8, samples: 18 });
// Below the slider each tape eases outward by spread between easeStart and easeEnd of the slider zone.
const OPENING = Object.freeze({ spread: 64, zone: 88, easeStart: 14, easeEnd: 82, gapPad: 12, blockPad: 8 });
const SLIDER = Object.freeze({
  body: [[-22, -10], [22, -10], [22, 10], [40, 32], [40, 48], [-40, 48], [-40, 32], [-22, 10]], corner: 6,
  channel: [[-13, -4], [13, -4], [13, 12], [30, 34], [30, 42], [-30, 42], [-30, 34], [-13, 12]],
  tab: { x: -10, y: 8, width: 20, height: 70, radius: 10 },
  slot: { x: -4, y: 58, width: 8, height: 13, radius: 4 },
  bridge: { x: -13, y: 3, width: 26, height: 11, radius: 4 },
});
const MARGIN = 1;

const toothHalf = TOOTH.height / 2, headNear = TOOTH.clear / 2, headFar = headNear + TOOTH.headWidth, baseStop = headFar + TOOTH.clear;
const LEFT_TOOTH = Object.freeze([
  [-TOOTH.reach, -toothHalf], [headFar, -toothHalf], [headFar, -toothHalf + TOOTH.head], [headNear, -toothHalf + TOOTH.head],
  [headNear, -toothHalf + TOOTH.neck], [-baseStop, -toothHalf + TOOTH.neck], [-baseStop, toothHalf], [-TOOTH.reach, toothHalf],
]);
const RIGHT_TOOTH = Object.freeze(LEFT_TOOTH.map(([x, y]) => [-x, -y]));
const TOOTH_PATHS = Object.freeze({ left: roundedPolygonPath(LEFT_TOOTH, TOOTH.corner), right: roundedPolygonPath(RIGHT_TOOTH, TOOTH.corner) });
const TOOTH_GLINTS = Object.freeze({
  left: `M${-TOOTH.reach + TOOTH.glintInset} ${-toothHalf + TOOTH.glintDrop}H${headFar - TOOTH.glintInset}`,
  right: `M${baseStop + TOOTH.glintInset} ${-toothHalf + TOOTH.glintDrop}H${TOOTH.reach - TOOTH.glintInset}`,
});
// The right side's teeth are paler by pale, so a joined pair still shows which half came from which tape.
const SIDES = Object.freeze([{ key: "left", sign: -1, anchor: "end", pale: 0 }, { key: "right", sign: 1, anchor: "start", pale: 0.3 }]);

const polygonPath = (points) => `M${points.map((point) => point.map(roundCoordinate).join(" ")).join("L")}Z`;
const linePath = (points) => `M${points.map((point) => point.map(roundCoordinate).join(" ")).join("L")}`;

function tapeOutlines({ centerX, sign, top, bottom, zoneTop, tapeWidth }) {
  const easeStart = zoneTop + OPENING.easeStart, easeEnd = zoneTop + OPENING.easeEnd;
  const spreadAt = (y) => {
    const t = Math.min(1, Math.max(0, (y - easeStart) / (easeEnd - easeStart)));
    return OPENING.spread * t * t * (3 - 2 * t);
  };
  const eased = Array.from({ length: TAPE.samples + 1 }, (_, index) => easeStart + (easeEnd - easeStart) * index / TAPE.samples);
  const edge = (ys, offset) => ys.map((y) => [centerX + sign * (TAPE.inner + spreadAt(y) + offset), y]);
  const full = [top, ...eased, bottom], stitched = [top + TAPE.stitchEnd, ...eased, bottom - TAPE.stitchEnd];
  return {
    tape: roundedPolygonPath([...edge(full, 0), ...edge(full, tapeWidth).reverse()].map((point) => point.map(roundCoordinate)), TAPE.corner),
    cord: polygonPath([...edge(full, 0), ...edge(full, TAPE.cord).reverse()]),
    stitch: linePath(edge(stitched, tapeWidth - TAPE.stitchInset)),
  };
}

export function layoutZipper({ sides, remainingLabel, rows }, measureText, options) {
  const style = styleText(options), { textScale } = styleGeometry(options);
  const wrap = (text, textStyle) => wrapLines(text, { style: textStyle, maxWidth: TEXT.label * textScale, wordCap: TEXT.wordCap * textScale, measureText });
  const names = sides.map((side) => wrap(side.name, style.title));
  const labels = rows.map((row) => SIDES.map(({ key }) => wrap(row[key].label, style.description)));
  const joinedCount = rows.filter((row) => row.checked).length, openCount = rows.length - joinedCount;
  const gapBlock = wrapTitleBlock({ title: String(openCount), description: remainingLabel }, {
    maxWidth: 2 * (OPENING.spread - headFar - OPENING.gapPad), wordCap: 2 * (OPENING.spread - headFar - OPENING.gapPad), measureText, style,
  });

  const textWidth = Math.ceil(Math.max(TEXT.minLabel, ...names.map((block) => block.width), ...labels.flat().map((block) => block.width)));
  const tapeWidth = TOOTH.reach + TAPE.labelGap - TAPE.inner + textWidth + TAPE.padX;
  const centerX = MARGIN + tapeWidth + TAPE.inner + OPENING.spread;
  const nameY = MARGIN + TAPE.top, nameHeight = Math.max(...names.map((block) => block.height));
  const seamTop = nameY + nameHeight + TAPE.nameGap;
  const zoneTop = seamTop + joinedCount * ROW_PITCH, openTop = zoneTop + OPENING.zone;
  const openHeight = Math.max(openCount * ROW_PITCH, gapBlock.height + OPENING.blockPad * 2);
  const bottom = openTop + openHeight + TAPE.end;

  const labelReach = TOOTH.reach + TAPE.labelGap;
  return {
    width: evenCeil(centerX * 2), height: evenCeil(bottom + MARGIN), centerX, zoneTop, gapBlock,
    gapY: roundCoordinate(openTop + (openHeight - gapBlock.height) / 2),
    tapes: SIDES.map(({ sign, anchor }, index) => ({
      ...tapeOutlines({ centerX, sign, top: MARGIN, bottom, zoneTop, tapeWidth }),
      name: names[index], nameX: centerX + sign * labelReach, nameY, anchor,
    })),
    rows: rows.map((row, index) => {
      const joined = row.checked, spread = joined ? 0 : OPENING.spread;
      const y = joined ? seamTop + (index + 0.5) * ROW_PITCH : openTop + (index - joinedCount + 0.5) * ROW_PITCH;
      return {
        joined, y,
        teeth: SIDES.map(({ key, sign, anchor, pale }, side) => ({
          key, anchor, pale, x: centerX + sign * spread, label: labels[index][side],
          labelX: centerX + sign * (spread + labelReach), labelY: roundCoordinate(y - labels[index][side].height / 2),
        })),
      };
    }),
  };
}

const shadeId = (stops) => scopedId("zipper-shade", stops);

function Shade({ stops }) {
  return <linearGradient id={shadeId(stops)} x1={0} y1={0} x2={0} y2={1}>
    <stop offset={0} stopColor={stops[0]} />
    <stop offset={1} stopColor={stops[1]} />
  </linearGradient>;
}

export function ZipperBody({ layout, options }) {
  const { colors } = useTheme();
  const accent = options.accent ?? colors.accent;
  const lit = (base) => [mixHex(base, colors.surface, 0.32), mixHex(base, colors.strong, 0.16)];
  const metal = mixHex(colors.line, colors.muted, 0.4), steel = mixHex(colors.muted, colors.strong, 0.3);
  const toothShades = SIDES.map(({ pale }) => ({ pale, joined: lit(mixHex(accent, colors.surface, pale)), open: lit(mixHex(metal, colors.surface, pale)) }));
  const shadeOf = (tooth, joined) => toothShades.find(({ pale }) => pale === tooth.pale)[joined ? "joined" : "open"];
  const sliderShade = lit(steel), tabShade = [colors.surface, mixHex(colors.soft, colors.line, 0.35)];
  const sliderEdge = mixHex(steel, colors.strong, 0.35);
  const { centerX, zoneTop } = layout;
  return <g>
    <defs>{[...toothShades.flatMap(({ joined, open }) => [joined, open]), sliderShade, tabShade].map((stops) => <Shade key={shadeId(stops)} stops={stops} />)}</defs>
    {layout.tapes.map((tape, index) => <g key={index}>
      <path d={tape.tape} fill={colors.soft} stroke={colors.line} strokeWidth={1} />
      <path d={tape.cord} fill={colors.edge} stroke={colors.line} strokeWidth={1} strokeLinejoin="round" />
      <path d={tape.stitch} fill="none" stroke={colors.line} strokeWidth={1} strokeDasharray="5 4" strokeLinecap="round" />
      <TextLines textLines={tape.name} x={tape.nameX} y={tape.nameY} anchor={tape.anchor} textColor={colors.strong} />
    </g>)}
    {layout.rows.map((row, index) => <g key={index}>
      {row.teeth.map((tooth) => <g key={tooth.key}>
        <g transform={`translate(${roundCoordinate(tooth.x)} ${roundCoordinate(row.y)})`}>
          <path d={TOOTH_PATHS[tooth.key]} fill={`url(#${shadeId(shadeOf(tooth, row.joined))})`} stroke={mixHex(row.joined ? accent : metal, colors.strong, 0.3)} strokeWidth={0.75} />
          <path d={TOOTH_GLINTS[tooth.key]} fill="none" stroke={colors.surface} strokeOpacity={0.55} strokeWidth={1} strokeLinecap="round" />
        </g>
        <TextLines textLines={tooth.label} x={tooth.labelX} y={tooth.labelY} anchor={tooth.anchor} textColor={row.joined ? colors.strong : colors.body} />
      </g>)}
    </g>)}
    <TitleBlock titleBlock={layout.gapBlock} x={centerX} y={layout.gapY} anchor="middle" />
    <g transform={`translate(${roundCoordinate(centerX)} ${roundCoordinate(zoneTop)})`}>
      <path d={roundedPolygonPath(SLIDER.body, SLIDER.corner)} fill={`url(#${shadeId(sliderShade)})`} stroke={sliderEdge} strokeWidth={1} />
      <path d={roundedPolygonPath(SLIDER.channel, SLIDER.corner)} fill="none" stroke={colors.surface} strokeOpacity={0.35} strokeWidth={1} />
      <path d={roundedRectPath(SLIDER.tab) + roundedRectPath(SLIDER.slot)} fillRule="evenodd" fill={`url(#${shadeId(tabShade)})`} stroke={sliderEdge} strokeWidth={1} />
      <path d={roundedRectPath(SLIDER.bridge)} fill={sliderEdge} />
    </g>
  </g>;
}
