import React from "react";
import {
  englishLabels,
  TextLines, TitleBlock, TYPE_SCALE, countShareText, evenCeil, measureLines, mixHex, readableInk, roundCoordinate, scopedId, styleText,
  useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// One egg and its place in the pile: half its width and height, the step between neighbours in a row, and the rise from
// one row to the next, a little under the egg's height so each row nests into the one below.
const EGG = Object.freeze({ halfWidth: 8, halfHeight: 10.5, step: 17.5, rise: 16.5, perRow: 6 });
// The hamper, drawn with its front cut away: room between the pile and its wall, the least rows it is deep, the room over
// the tallest pile, the outline, the corner at its foot, the braided rim and its overhang, and the handle's rise.
const BASKET = Object.freeze({ pad: 6, minRows: 4, headroom: 12, outline: 2, corner: 18, rim: 10, overhang: 5, handle: 46, handleWidth: 6, gap: 34 });
// The woven back wall: the height of one course, the length of one strand, and the stakes it passes.
const WEAVE = Object.freeze({ course: 9, strand: 15, thickness: 6, step: 18, twist: 7 });
const CAPTION = Object.freeze({ gap: 12, maxWidth: 132, cap: 320 });
const KEY = Object.freeze({ gap: 9, drop: 22 });

// The outline of an egg centred on the origin, narrower toward its top.
const EGG_PATH = "M0 -10.5C4.9 -10.5 8 -3.6 8 2.4C8 7.3 4.6 10.5 0 10.5C-4.6 10.5 -8 7.3 -8 2.4C-8 -3.6 -4.9 -10.5 0 -10.5Z";
// The shade along its lower right and the highlight on its upper left, under the shared light.
const EGG_SHADE = "M6.9 -2.2C8.9 4.2 5.6 10.1 -0.6 10.5C5.2 11.3 9.5 5.6 6.9 -2.2Z";

export function layoutEggBaskets({ baskets, unit }, measureText, options = {}, localize = englishLabels) {
  const total = baskets.reduce((sum, { count }) => sum + count, 0);
  const fullest = Math.max(...baskets.map(({ count }) => count));
  const rows = Math.max(BASKET.minRows, Math.ceil(fullest / EGG.perRow));
  const inner = EGG.perRow * EGG.step + EGG.step / 2 - (EGG.step - EGG.halfWidth * 2);
  const basketWidth = evenCeil(inner + BASKET.pad * 2);
  const basketHeight = roundCoordinate((rows - 1) * EGG.rise + EGG.halfHeight * 2 + BASKET.pad + BASKET.headroom);
  const captions = baskets.map(({ label, count }) => wrapTitleBlock({
    title: label,
    description: `${count} · ${countShareText(count, total, localize.language)}`,
  }, { measureText, style: styleText(options), maxWidth: CAPTION.maxWidth, wordCap: CAPTION.cap }));
  const pitch = evenCeil(Math.max(basketWidth + BASKET.gap, ...captions.map(({ width }) => width + 18)));
  const key = measureLines([localize("One egg is {0}", [unit])], { measureText, style: TYPE_SCALE.small });
  const sum = measureLines([localize("{0} eggs in {1} baskets", [total, baskets.length])], { measureText, style: TYPE_SCALE.smallStrong });
  const keyHeight = Math.max(key.height, EGG.halfHeight * 2);
  const rimY = keyHeight + KEY.drop + BASKET.handle;
  const floorY = rimY + basketHeight;
  const span = pitch * baskets.length;
  const width = evenCeil(Math.max(span, EGG.halfWidth * 2 + KEY.gap + key.width + 28 + sum.width));
  const origin = roundCoordinate((width - span) / 2);
  const placed = baskets.map(({ count }, index) => {
    const left = roundCoordinate(origin + index * pitch + (pitch - basketWidth) / 2);
    const eggs = Array.from({ length: count }, (_, ordinal) => {
      const row = Math.floor(ordinal / EGG.perRow), column = ordinal % EGG.perRow;
      return [
        roundCoordinate(left + BASKET.pad + EGG.halfWidth + column * EGG.step + (row % 2 ? EGG.step / 2 : 0)),
        roundCoordinate(floorY - BASKET.pad - EGG.halfHeight - row * EGG.rise),
      ];
    });
    // Upper rows are painted first, so each egg keeps its lit top and rests behind the row below it.
    return { left, eggs: eggs.reverse(), marked: count === fullest, caption: captions[index], center: roundCoordinate(left + basketWidth / 2) };
  });
  const captionY = floorY + CAPTION.gap;
  return {
    baskets: placed, basketWidth, basketHeight, rimY, floorY, captionY, key, sum, keyHeight,
    width, height: evenCeil(captionY + Math.max(...captions.map(({ height }) => height)) + 2), accent: options.accent,
  };
}

const bodyPath = (left, width, rimY, floorY) => {
  const right = left + width, corner = BASKET.corner;
  return `M${left} ${rimY}V${floorY - corner}Q${left} ${floorY} ${left + corner} ${floorY}H${right - corner}Q${right} ${floorY} ${right} ${floorY - corner}V${rimY}`;
};

// The woven back wall of one hamper, behind its eggs: courses of strands, each course shifted half a step past the last.
function BasketWall({ left, layout, courseId, paint }) {
  const { basketWidth: width, basketHeight: height, rimY, floorY } = layout;
  const clip = scopedId("basket-wall", [left, rimY, width, height]);
  const courses = Array.from({ length: Math.ceil(height / WEAVE.course) }, (_, index) => index);
  return <g>
    <defs><clipPath id={clip}><path d={`${bodyPath(left, width, rimY, floorY)}Z`} /></clipPath></defs>
    <g clipPath={`url(#${clip})`}>
      <rect x={left} y={rimY} width={width} height={height} fill={paint.wall} />
      {courses.map((course) => <use key={course} href={`#${courseId}`}
        transform={`translate(${roundCoordinate(left - (course % 2 ? WEAVE.step / 2 : 0))} ${roundCoordinate(rimY + course * WEAVE.course)})`} />)}
    </g>
  </g>;
}

// What stands in front of the eggs: the cut outline, the braided rim, and the handle.
function BasketFrame({ left, layout, paint }) {
  const { basketWidth: width, rimY, floorY } = layout, right = left + width;
  const handleLeft = left + 12, handleRight = right - 12, handleTop = rimY - BASKET.handle * 1.3;
  const handle = `M${handleLeft} ${rimY}C${handleLeft} ${handleTop} ${handleRight} ${handleTop} ${handleRight} ${rimY}`;
  const rimLeft = left - BASKET.overhang, rimWidth = width + BASKET.overhang * 2, rimTop = rimY - BASKET.rim / 2;
  const twists = Array.from({ length: Math.floor(rimWidth / WEAVE.twist) - 1 }, (_, index) => roundCoordinate(rimLeft + (index + 1) * (rimWidth / Math.floor(rimWidth / WEAVE.twist))));
  return <g fill="none" strokeLinecap="round">
    <path d={handle} stroke={paint.outline} strokeWidth={BASKET.handleWidth + 2} />
    <path d={handle} stroke={paint.strand} strokeWidth={BASKET.handleWidth} />
    <path d={bodyPath(left, width, rimY, floorY)} stroke={paint.outline} strokeWidth={BASKET.outline} strokeLinejoin="round" />
    <rect x={rimLeft} y={rimTop} width={rimWidth} height={BASKET.rim} rx={BASKET.rim / 2} fill={paint.strand} stroke={paint.outline} strokeWidth={1.5} />
    {twists.map((x) => <path key={x} d={`M${x - 2} ${rimTop + BASKET.rim - 1.5}L${x + 2} ${rimTop + 1.5}`} stroke={paint.outline} strokeWidth={1} />)}
  </g>;
}

export function EggBasketsBody({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const accent = layout.accent ?? colors.accent, ground = theme.grounds[0].background;
  const shells = [
    { fill: colors.surface, edge: mixHex(accent, colors.surface, 0.3), shade: 0.3 },
    { fill: mixHex(accent, colors.surface, 0.42), edge: mixHex(accent, colors.contrast, 0.12), shade: 0.5 },
  ];
  const ids = shells.map(({ fill, edge }) => scopedId("egg", [fill, edge]));
  const paint = {
    wall: colors.soft, strand: mixHex(colors.muted, colors.surface, 0.78),
    outline: readableInk(colors.muted, colors.contrast, ground, 3), stake: colors.line,
  };
  const courseId = scopedId("weave-course", [paint.strand, paint.stake, layout.basketWidth]);
  const strands = Array.from({ length: Math.ceil(layout.basketWidth / WEAVE.step) + 1 }, (_, index) => index * WEAVE.step);
  return <g>
    <defs>
      {shells.map(({ fill, edge, shade }, index) => <g key={index} id={ids[index]}>
        <path d={EGG_PATH} fill={fill} stroke={edge} strokeWidth={1} />
        <path d={EGG_SHADE} fill={edge} fillOpacity={shade} />
        <ellipse cx={-2.6} cy={-4.4} rx={1.7} ry={2.6} transform="rotate(24 -2.6 -4.4)" fill={colors.surface} fillOpacity={index ? 0.6 : 0} />
      </g>)}
      <g id={courseId}>
        {strands.map((x) => <rect key={x} x={x + (WEAVE.step - WEAVE.strand) / 2} y={(WEAVE.course - WEAVE.thickness) / 2} width={WEAVE.strand} height={WEAVE.thickness}
          rx={WEAVE.thickness / 2} fill={paint.strand} stroke={paint.stake} strokeWidth={0.75} />)}
      </g>
    </defs>
    <use href={`#${ids[1]}`} transform={`translate(${EGG.halfWidth} ${layout.keyHeight / 2})`} />
    <TextLines textLines={layout.key} x={EGG.halfWidth * 2 + KEY.gap} y={(layout.keyHeight - layout.key.height) / 2} textColor={colors.muted} />
    <TextLines textLines={layout.sum} x={layout.width} y={(layout.keyHeight - layout.sum.height) / 2} anchor="end" textColor={colors.strong} />
    {layout.baskets.map((basket, index) => <g key={index}>
      <BasketWall left={basket.left} layout={layout} courseId={courseId} paint={paint} />
      {basket.eggs.map(([x, y], ordinal) => <use key={ordinal} href={`#${ids[basket.marked ? 1 : 0]}`} transform={`translate(${x} ${y})`} />)}
      <BasketFrame left={basket.left} layout={layout} paint={paint} />
      <TitleBlock titleBlock={basket.caption} x={basket.center} y={layout.captionY} anchor="middle" />
    </g>)}
  </g>;
}
