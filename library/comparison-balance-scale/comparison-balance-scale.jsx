import React from "react";
import {
  englishLabels,
  Badge, BADGE_SIZES, Connector, Pill, Surface, TYPE_SCALE, TextLines, accentShade, amountFormatter, evenCeil, measureLines, measurePill, mixHex, offsetBand, roundCoordinate,
  roundedPolygonPath, seriesColors, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The beam reaches half px either side of the pivot and tilts at most maxTilt degrees, when one side weighs nothing;
// otherwise by maxTilt times the difference as a share of the heavier side.
const BEAM = Object.freeze({ half: 170, maxTilt: 14, rootHalf: 7, tipHalf: 4, endRing: 9, endHole: 4 });
// The column stands height px below the pivot, tapering from foot to neck; the pivot ring and the finial crown it.
const COLUMN = Object.freeze({ height: 236, footHalf: 15, neckHalf: 8, pivot: 19, pivotHole: 8, finial: 9, finialRise: 30 });
// Plinth steps from the top down, as half widths and heights; the ground line runs ground px past the widest.
const PLINTH = Object.freeze({ steps: [[34, 14], [56, 14], [84, 18]], radius: 4, ground: 120, dash: 8 });
// A pan hangs hang px below its beam end: a bowl width wide and depth deep, its icon disc sunk sink px into it.
const PAN = Object.freeze({ hang: 118, width: 156, depth: 32, rim: 5, sink: 18, disc: "xl", discScale: 1.6 });
// Side text stands gap px beyond the pans.
const SIDE = Object.freeze({ gap: 30, width: 210, wordCap: 260, lineGap: 4 });
const NOTE = Object.freeze({ gap: 14 });

const polygonPath = (points) => `M${points.map((point) => point.map(roundCoordinate).join(" ")).join("L")}Z`;

export function layoutBalanceScale({ options: sides, unit }, measureText, styleOptions, localize = englishLabels) {
  const { padding } = styleGeometry(styleOptions), style = styleText(styleOptions);
  const format = amountFormatter(sides.map((side) => side.value), { suffix: unit }, localize.language);
  const heavier = Math.max(...sides.map((side) => side.value));
  const tilt = BEAM.maxTilt * (sides[0].value - sides[1].value) / heavier;
  const radians = tilt * Math.PI / 180;
  const blocks = sides.map((side) => ({
    pill: measurePill(side.name, { size: "md", measureText }),
    value: measureLines([format(side.value)], { style: TYPE_SCALE.display, measureText }),
    description: wrapLines(side.description, { style: TYPE_SCALE.small, maxWidth: SIDE.width, wordCap: SIDE.wordCap, measureText }),
  }));
  const textWidth = Math.ceil(Math.max(...blocks.map((block) => Math.max(block.pill.width, block.value.width, block.description.width))));
  const discSize = BADGE_SIZES[PAN.disc].badgeSize;

  const cx = Math.round(padding + textWidth + SIDE.gap + PAN.width / 2 + BEAM.half * Math.cos(radians));
  const topReach = Math.max(COLUMN.finialRise + COLUMN.finial, discSize * PAN.discScale - PAN.hang - PAN.sink + BEAM.half * Math.abs(Math.sin(radians)));
  const pivotY = Math.round(padding + topReach);
  const ends = [-1, 1].map((side) => [cx + side * BEAM.half * Math.cos(radians), pivotY + side * -BEAM.half * Math.sin(radians)]);
  const beam = polygonPath(offsetBand([ends[0], [cx, pivotY], ends[1]], [BEAM.tipHalf, BEAM.rootHalf, BEAM.tipHalf]).points);

  const pans = ends.map(([x, y], index) => {
    const rimY = y + PAN.hang, halfWidth = PAN.width / 2;
    const bowl = Array.from({ length: 17 }, (_, step) => {
      const angle = Math.PI * step / 16;
      return [x - halfWidth * Math.cos(angle), rimY + PAN.depth * Math.sin(angle)];
    });
    const discRadius = discSize * PAN.discScale / 2;
    const block = blocks[index], side = index ? 1 : -1;
    const textX = x + side * (halfWidth + SIDE.gap);
    const blockHeight = block.pill.height + SIDE.lineGap + block.value.height + SIDE.lineGap + block.description.height;
    const top = rimY - blockHeight / 2;
    return {
      end: [x, y], rimY, bowl: polygonPath(bowl), rim: { x1: x - halfWidth - PAN.rim, x2: x + halfWidth + PAN.rim },
      chains: [[x - halfWidth * 0.86, rimY], [x + halfWidth * 0.86, rimY]],
      disc: { cx: x, cy: rimY - discRadius + PAN.sink, radius: discRadius },
      block, anchor: index ? "start" : "end", textX: roundCoordinate(textX), side,
      pillX: roundCoordinate(index ? textX : textX - block.pill.width), pillY: roundCoordinate(top),
      valueY: roundCoordinate(top + block.pill.height + SIDE.lineGap), descriptionY: roundCoordinate(top + block.pill.height + SIDE.lineGap + block.value.height + SIDE.lineGap),
      bottom: Math.max(rimY + PAN.depth, top + blockHeight),
    };
  });

  const footY = pivotY + COLUMN.height;
  let stepTop = footY;
  const plinth = PLINTH.steps.map(([half, height]) => {
    const step = { x: cx - half, y: stepTop, width: half * 2, height };
    stepTop += height;
    return step;
  });
  const groundY = stepTop;
  const column = polygonPath([[cx - COLUMN.neckHalf, pivotY], [cx + COLUMN.neckHalf, pivotY], [cx + COLUMN.footHalf, footY], [cx - COLUMN.footHalf, footY]]);
  const note = measureLines([localize("Tilt = difference as a share of the heavier side")], { style: TYPE_SCALE.small, measureText });
  const right = Math.max(pans[1].textX + textWidth, cx + PLINTH.ground);
  return {
    width: evenCeil(right + padding), height: evenCeil(Math.max(groundY + NOTE.gap + note.height, ...pans.map((pan) => pan.bottom)) + padding),
    cx, pivotY, beam, ends, pans, icons: sides.map((side) => side.icon), plinth, column, groundY, discSize, note,
    noteY: groundY + NOTE.gap,
    finial: { y: pivotY - COLUMN.finialRise },
  };
}

export function BalanceScaleBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const fills = seriesColors(2, { palette: options.palette || colors.palette, theme });
  const frame = colors.strong, frameLight = mixHex(colors.strong, colors.surface, 0.18);
  const { cx, pivotY } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <Connector x1={cx - PLINTH.ground} y1={layout.groundY} x2={cx + PLINTH.ground} y2={layout.groundY} color={frameLight} lineWidth={1.5} dash="dashed" />
    {layout.plinth.map((step, index) => <path key={index} d={roundedPolygonPath([[step.x, step.y], [step.x + step.width, step.y], [step.x + step.width, step.y + step.height], [step.x, step.y + step.height]], PLINTH.radius)} fill={frame} stroke={colors.soft} strokeWidth={2} />)}
    <path d={layout.column} fill={frame} />
    <Connector x1={cx} y1={layout.finial.y + COLUMN.finial} x2={cx} y2={pivotY} color={frame} lineWidth={3} />
    <circle cx={cx} cy={layout.finial.y} r={COLUMN.finial} fill={frame} />
    {layout.pans.map((pan, index) => <g key={index}>
      {pan.chains.map(([x, y], chain) => <Connector key={chain} x1={pan.end[0]} y1={pan.end[1]} x2={x} y2={y} color={frame} lineWidth={1.5} />)}
    </g>)}
    <path d={layout.beam} fill={frame} />
    {layout.ends.map(([x, y], index) => <g key={index}>
      <circle cx={roundCoordinate(x)} cy={roundCoordinate(y)} r={BEAM.endRing} fill={frame} />
      <circle cx={roundCoordinate(x)} cy={roundCoordinate(y)} r={BEAM.endHole} fill={colors.surface} />
    </g>)}
    <circle cx={cx} cy={pivotY} r={COLUMN.pivot} fill={frame} />
    <circle cx={cx} cy={pivotY} r={COLUMN.pivotHole + 3} fill={colors.surface} />
    <circle cx={cx} cy={pivotY} r={COLUMN.pivotHole} fill={colors.accent} />
    {layout.pans.map((pan, index) => <g key={index}>
      <circle cx={roundCoordinate(pan.disc.cx)} cy={roundCoordinate(pan.disc.cy)} r={roundCoordinate(pan.disc.radius)} fill={fills[index]} />
      <g transform={`translate(${roundCoordinate(pan.disc.cx - layout.discSize / 2)} ${roundCoordinate(pan.disc.cy - layout.discSize / 2)})`}>
        <Badge icon={layout.icons[index]} size={PAN.disc} x={0} y={0} radius="full" color={fills[index]} variant="solid" shell={false} />
      </g>
      <path d={pan.bowl} fill={frame} />
      <Connector x1={pan.rim.x1} y1={pan.rimY} x2={pan.rim.x2} y2={pan.rimY} color={frame} lineWidth={PAN.rim} cap="round" />
      <Pill pill={pan.block.pill} x={pan.pillX} y={pan.pillY} color={fills[index]} variant="solid" />
      <TextLines textLines={pan.block.value} x={pan.textX} y={pan.valueY} anchor={pan.anchor} textColor={accentShade(fills[index], theme)} />
      <TextLines textLines={pan.block.description} x={pan.textX} y={pan.descriptionY} anchor={pan.anchor} textColor={colors.muted} />
    </g>)}
    <TextLines textLines={layout.note} x={cx} y={layout.noteY} anchor="middle" textColor={colors.muted} />
  </g>;
}
