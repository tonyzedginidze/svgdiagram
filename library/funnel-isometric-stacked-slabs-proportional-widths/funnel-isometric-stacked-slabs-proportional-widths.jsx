import React from "react";
import {
  englishLabels,
  StyleSolid,
  TYPE_SCALE,
  TextLines,
  amountFormatter,
  countShareText,
  evenCeil,
  isometricProjection,
  itemColors,
  measureLines,
  mixHex,
  prismFaces,
  roundCoordinate,
  styleGeometry,
  styleText,
  uprightFaceTransform,
  useTheme,
  wrapLines,
  spaceSeparatedWords,
} from "svgdiagram-ai/kit";

// Every slab has the same depth and thickness, so its front width and its footprint are both exactly proportional to
// its count. Each slab sits one step forward of the slab above it, exposing a strip of its top that carries the
// conversion from the stage above.
const SLAB = Object.freeze({
  // Narrowest the first slab is drawn, so a gentle funnel still reads as a solid object.
  minTopWidth: 320,
  // Widest a stage title wraps to on a wide slab's front face.
  titleWidth: 190,
  // Depth of every slab, front to back, as a multiple of the exposed step.
  depthSteps: 2.2,
  // Room around the conversion rate on each exposed step, across the step.
  stepPadding: 5,
  // Thinnest a slab is drawn.
  minThickness: 52,
  // How much of a palette color a slab keeps; the rest is the theme's surface, giving pastel solids.
  tint: 0.42,
});
// A slab's width runs along [1, -TURN] on the floor and its depth along [TURN, 1]: turned from the u axis toward the
// page's horizontal, so its stage text reads at a gentle slope while its end face still shows the slab's depth.
const TURN = 0.5;
const WIDTH_DIRECTION = [1, -TURN], DEPTH_DIRECTION = [TURN, 1];
// Room around the stack for the faces' rounded corners.
const MARGIN = 2;
const FRONT_GAP = 2;
const NOTE = "Widths to scale · each step: kept from the stage above";


const widestWord = (text, style, measureText) => Math.max(...spaceSeparatedWords(text).map((word) => measureText(word, { size: style.size, weight: style.weight })));

// The page offset of one floor step along a direction.
function pageStep(project, [du, dv]) {
  const [x0, y0] = project([0, 0, 0]), [x, y] = project([du, dv, 0]);
  return [x - x0, y - y0];
}

export function layoutSlabFunnel(stages, measureText, options, localize = englishLabels) {
  const text = styleText(options),
    geometry = styleGeometry(options),
    padX = evenCeil(geometry.padding * 0.75),
    padY = evenCeil(geometry.padding * 0.5),
    formatCount = amountFormatter(stages.map((stage) => stage.count), undefined, localize.language),
    first = stages[0].count,
    labels = stages.map((stage, index) => ({
      count: measureLines([formatCount(stage.count)], { style: text.title, measureText }),
      share: index ? measureLines([localize("{0} of start", [countShareText(stage.count, first, localize.language)])], { style: TYPE_SCALE.small, measureText }) : null,
      rate: index ? measureLines([countShareText(stage.count, stages[index - 1].count, localize.language)], { style: TYPE_SCALE.smallStrong, measureText }) : null,
    })),
    needs = stages.map((stage, index) =>
      evenCeil(Math.max(widestWord(stage.title, text.description, measureText), labels[index].count.width, labels[index].share?.width ?? 0, labels[index].rate?.width ?? 0) + padX * 2),
    ),
    scale = Math.max(SLAB.minTopWidth / first, ...needs.map((need, index) => need / stages[index].count)),
    widths = stages.map((stage) => roundCoordinate(stage.count * scale));
  const faces = stages.map((stage, index) => {
      const title = wrapLines(stage.title, { style: text.description, maxWidth: Math.min(SLAB.titleWidth, widths[index] - padX * 2), wordCap: widths[index] - padX * 2, measureText }),
        { count, share, rate } = labels[index];
      return { title, count, share, rate, height: title.height + FRONT_GAP + count.height + (share ? share.height : 0) };
    }),
    thickness = evenCeil(Math.max(SLAB.minThickness, ...faces.map((face) => face.height + padY * 2))),
    unit = { unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 },
    draft = isometricProjection({ x: 0, y: 0, ...unit }),
    [widthX, widthY] = pageStep(draft, WIDTH_DIRECTION),
    [depthX, depthY] = pageStep(draft, DEPTH_DIRECTION),
    // The exposed step is as tall on the page as its rate needs, measured straight down between parallel slab edges.
    step = evenCeil(TYPE_SCALE.smallStrong.lineSpacing + SLAB.stepPadding * 2) / (depthY - (widthY / widthX) * depthX),
    depth = step * SLAB.depthSteps,
    count = stages.length,
    // Each slab steps one step forward of the one above and slides along its width so every front face centers on
    // one page line.
    slabs = faces.map((face, index) => {
      const length = widths[index] / widthX, along = -length / 2 - (index * step * depthX) / widthX;
      const corner = (a, d) => [a * WIDTH_DIRECTION[0] + d * DEPTH_DIRECTION[0], a * WIDTH_DIRECTION[1] + d * DEPTH_DIRECTION[1]];
      const back = index * step;
      return {
        ...face,
        index,
        width: widths[index],
        z: (count - 1 - index) * thickness,
        footprint: [corner(along, back), corner(along + length, back), corner(along + length, back + depth), corner(along, back + depth)],
        frontLeft: corner(along, back + depth),
        stepLeft: corner(along, back + depth - step / 2),
        topLeft: corner(along, back + depth / 2),
      };
    }),
    points = slabs.flatMap((slab) => {
      const solid = prismFaces(draft, slab.footprint, slab.z, thickness);
      return [...solid.top, ...solid.sides.flatMap((side) => side.points)];
    }),
    minX = Math.min(...points.map(([x]) => x)),
    minY = Math.min(...points.map(([, y]) => y)),
    maxX = Math.max(...points.map(([x]) => x)),
    maxY = Math.max(...points.map(([, y]) => y)),
    project = isometricProjection({ x: MARGIN - minX, y: MARGIN - minY, ...unit }),
    note = wrapLines(localize(NOTE), { style: TYPE_SCALE.small, maxWidth: widths[0] - padX * 2, measureText });
  return {
    width: evenCeil(maxX - minX + MARGIN * 2),
    height: evenCeil(maxY - minY + MARGIN * 2),
    // Each slab lies wholly above the next, so painting from the bottom up lets every slab cover the one below.
    slabs: [...slabs].reverse().map((slab) => placeSlab(slab, project, { thickness, note: slab.index === 0 && note })),
  };
}

// A slab's faces and where its stage, its conversion step and, on the first slab, the reading note sit on them. Text
// on the top runs along the slab's width with upright letters, like the front face's, so both read at one slope.
function placeSlab(slab, project, { thickness, note }) {
  const top = slab.z + thickness,
    frontTop = (thickness - slab.height) / 2,
    along = (point) => uprightFaceTransform(project, [...point, top], WIDTH_DIRECTION),
    x = roundCoordinate(slab.width / 2);
  return {
    index: slab.index,
    faces: prismFaces(project, slab.footprint, slab.z, thickness),
    front: {
      transform: along(slab.frontLeft),
      x,
      title: { textLines: slab.title, y: roundCoordinate(frontTop) },
      count: { textLines: slab.count, y: roundCoordinate(frontTop + slab.title.height + FRONT_GAP) },
      share: slab.share && { textLines: slab.share, y: roundCoordinate(frontTop + slab.title.height + FRONT_GAP + slab.count.height) },
    },
    rate: slab.rate && { transform: along(slab.stepLeft), x, textLines: slab.rate, y: roundCoordinate(-slab.rate.height / 2) },
    note: note && { transform: along(slab.topLeft), x, textLines: note, y: roundCoordinate(-note.height / 2) },
  };
}

function FrontText({ front }) {
  const { colors } = useTheme();
  return <g transform={front.transform}>
    <TextLines textLines={front.title.textLines} x={front.x} y={front.title.y} anchor="middle" textColor={colors.strong} />
    <TextLines textLines={front.count.textLines} x={front.x} y={front.count.y} anchor="middle" textColor={colors.strong} />
    {front.share && <TextLines textLines={front.share.textLines} x={front.x} y={front.share.y} anchor="middle" textColor={colors.muted} />}
  </g>;
}

function TopText({ rate, note }) {
  const { colors } = useTheme();
  return <g>
    {rate && <g transform={rate.transform}><TextLines textLines={rate.textLines} x={rate.x} y={rate.y} anchor="middle" textColor={colors.strong} /></g>}
    {note && <g transform={note.transform}><TextLines textLines={note.textLines} x={note.x} y={note.y} anchor="middle" textColor={colors.muted} /></g>}
  </g>;
}

export function SlabFunnelBody({ layout, options }) {
  const theme = useTheme(),
    colors = itemColors(layout.slabs.length, { colors: "palette", palette: options.palette || theme.colors.palette }),
    paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return (
    <g>
      {layout.slabs.map((slab) => (
        <StyleSolid
          key={slab.index}
          faces={slab.faces}
          color={mixHex(colors[slab.index], theme.colors.surface, SLAB.tint)}
          treatment={paint}
          labels={{ left: <FrontText front={slab.front} />, top: <TopText rate={slab.rate} note={slab.note} /> }}
        />
      ))}
    </g>
  );
}
