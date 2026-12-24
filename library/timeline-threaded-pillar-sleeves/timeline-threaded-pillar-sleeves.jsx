import React from "react";
import {
  englishLabels,
  Connector, LINE_WIDTHS, Marker, PlotAnnotation, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, boxFaces, contactShadow, evenCeil,
  isometricProjection, itemColors, markerExtent, measureLines, mixHex, plotAnnotationCorners, rampColors, roundCoordinate, styleGeometry,
  uprightFaceTransform, useTheme, wordFitWidth, wrapLines,
} from "svgdiagram-ai/kit";

// The page projection: u runs right and down, v left and down at a 2:1 slope, z straight up, one page px per unit; pad px
// of clear canvas around everything painted.
const VIEW = Object.freeze({ unitX: 1, unitY: 0.5, unitZ: 1, pad: 8 });
// Each sleeve is a square box side px across (at least minSide, widened so its date clears datePad px on both sides of the
// front face), at least minHeight px tall, wall px thicker than the core on every side, with gap px of bare core between
// neighbouring sleeves. The gap must exceed the wall so the core shows behind the lower sleeve's top ring.
const SLEEVE = Object.freeze({ minSide: 64, datePad: 12, minHeight: 50, wall: 12, gap: 30 });
// The bare post: stub px under the first sleeve, rise px above the last, then a cap overhang px wider on every side and
// height px thick. Its neutral fill is the muted ink mixed surfaceMix toward the card surface, quieter than the sleeves.
const CORE = Object.freeze({ stub: 30, rise: 24, capOverhang: 4, capHeight: 8, surfaceMix: 0.6 });
// Shadows: the floor contact band spreads floor grid units past the post, the collar band where the post leaves a sleeve's
// top ring spreads collar units, and the band under each sleeve's underside darkens underside px of the post below it.
const SHADOW = Object.freeze({ floor: 3, collar: 3, underside: 7 });
// Callout cards: text between minText and maxText px wide (widened for one long word), padX/padY inner padding,
// titleGap between title and description. Column A starts leader px right of the sleeves, column B columnGap px after A.
// A leader to column B keeps leaderClear px from the column A cards it passes; same-column cards keep stackGap px apart.
const CARD = Object.freeze({ minText: 150, maxText: 210, padX: 12, padY: 10, titleGap: 3, leader: 36, columnGap: 24, leaderClear: 8, stackGap: 10 });
// The ring where each leader leaves its sleeve's side face.
const ANCHOR = Object.freeze({ size: "sm", kind: "ring" });
// The one-accent ramp from the earliest sleeve (this share of the card surface) to the latest (full accent).
const RAMP = Object.freeze({ faintest: 0.5 });
const NOTE = Object.freeze({ text: "Equal sleeves show order, not duration", gap: 12 });

const DATE_STYLE = TYPE_SCALE.title;
const TITLE_STYLE = TYPE_SCALE.title;
const DESCRIPTION_STYLE = TYPE_SCALE.small;

const square = (half, z, height) => [[-half, -half, z], [half * 2, half * 2, height]];
const footprint = (half) => [[-half, -half], [half, -half], [half, half], [-half, half]];

// Every solid and shadow of the post, in paint order, under one projection.
function pillarParts(project, { side, core, height, gap, count }) {
  const sleeveHalf = side / 2, coreHalf = core / 2;
  const bottoms = Array.from({ length: count }, (_, index) => CORE.stub + index * (height + gap));
  const coreTop = bottoms[count - 1] + height + CORE.rise;
  const capHalf = coreHalf + CORE.capOverhang;
  const box = ([at, size]) => boxFaces(project, at, size);
  const sleeves = bottoms.map((bottom, index) => {
    const top = bottom + height, next = index + 1 < count ? bottoms[index + 1] : coreTop;
    const underside = index + 1 < count ? box(square(coreHalf, next - SHADOW.underside, SHADOW.underside)) : null;
    const [anchorX, anchorY] = project([sleeveHalf, 0, bottom + height / 2]);
    return {
      faces: box(square(sleeveHalf, bottom, height)),
      dateAt: uprightFaceTransform(project, [-sleeveHalf, sleeveHalf, top], [1, 0]),
      collar: contactShadow(project, footprint(coreHalf), top, SHADOW.collar),
      post: box(square(coreHalf, top, next - top)),
      underside: underside && [underside.left, underside.right],
      anchor: { x: anchorX, y: anchorY },
    };
  });
  return {
    floor: contactShadow(project, footprint(coreHalf), 0, SHADOW.floor),
    stub: box(square(coreHalf, 0, CORE.stub)),
    sleeves,
    cap: box(square(capHalf, coreTop, CORE.capHeight)),
    extremes: [
      project([-sleeveHalf, sleeveHalf, 0]),
      project([-capHalf, -capHalf, coreTop + CORE.capHeight]),
      project([coreHalf + SHADOW.floor, coreHalf + SHADOW.floor, 0]),
      project([-coreHalf - SHADOW.floor, coreHalf + SHADOW.floor, 0]),
      project([sleeveHalf, -sleeveHalf, 0]),
    ],
  };
}

export function layoutThreadedPillar({ milestones }, measureText, localize = englishLabels) {
  const count = milestones.length;
  const dates = milestones.map(({ date }) => measureLines([date], { style: DATE_STYLE, measureText }));
  const side = evenCeil(Math.max(SLEEVE.minSide, ...dates.map(({ width }) => width + SLEEVE.datePad * 2)));
  const core = side - SLEEVE.wall * 2;

  const natural = Math.max(...milestones.map(({ title, description }) => Math.max(measureText(title, TITLE_STYLE), measureText(description, DESCRIPTION_STYLE))));
  const longestWord = Math.max(...milestones.map(({ title, description }) => Math.max(
    wordFitWidth(title, TITLE_STYLE, { maxWidth: 0, wordCap: Infinity, measureText }),
    wordFitWidth(description, DESCRIPTION_STYLE, { maxWidth: 0, wordCap: Infinity, measureText }),
  )));
  const textWidth = Math.ceil(Math.max(longestWord, Math.min(CARD.maxText, Math.max(CARD.minText, natural))));
  const blocks = milestones.map(({ title, description }) => {
    const titleBlock = wrapLines(title, { style: TITLE_STYLE, maxWidth: textWidth, wordCap: textWidth, measureText });
    const descriptionBlock = wrapLines(description, { style: DESCRIPTION_STYLE, maxWidth: textWidth, wordCap: textWidth, measureText });
    return { titleBlock, descriptionBlock, height: evenCeil(CARD.padY * 2 + titleBlock.height + CARD.titleGap + descriptionBlock.height) };
  });
  const cardWidth = evenCeil(Math.max(...blocks.flatMap(({ titleBlock, descriptionBlock }) => [titleBlock.width, descriptionBlock.width])) + CARD.padX * 2);

  // Cards alternate columns from the earliest (column A) upward; the vertical pitch between sleeves is earned by the cards.
  const column = (index) => index % 2;
  const pitchNeeds = blocks.flatMap(({ height }, index) => [
    ...(column(index) === 0 && count > 1 ? [height / 2 + CARD.leaderClear] : []),
    ...(index + 2 < count ? [(height + blocks[index + 2].height) / 4 + CARD.stackGap / 2] : []),
  ]);
  const sleeveHeight = evenCeil(Math.max(SLEEVE.minHeight, dates[0].height + SLEEVE.datePad, Math.max(0, ...pitchNeeds) - SLEEVE.gap));
  const shape = { side, core, height: sleeveHeight, gap: SLEEVE.gap, count };

  const placeCards = (parts) => {
    const columnX = [parts.sleeves[0].anchor.x + side / 2 + CARD.leader];
    columnX.push(columnX[0] + cardWidth + CARD.columnGap);
    return parts.sleeves.map(({ anchor }, index) => ({
      ...blocks[index],
      x: roundCoordinate(columnX[column(index)]),
      y: roundCoordinate(anchor.y - blocks[index].height / 2),
    }));
  };
  const note = measureLines([localize(NOTE.text)], { style: DESCRIPTION_STYLE, measureText });
  const bounds = (parts, cards) => {
    const noteY = Math.max(...cards.map((card) => card.y + card.height)) + NOTE.gap;
    const noteCorners = plotAnnotationCorners({ x: cards[0].x, y: noteY, width: note.width, height: note.height });
    const points = [...parts.extremes, ...noteCorners, ...cards.flatMap((card) => [[card.x, card.y], [card.x + cardWidth, card.y + card.height]])];
    return { noteY, left: Math.min(...points.map(([x]) => x)), top: Math.min(...points.map(([, y]) => y)), right: Math.max(...points.map(([x]) => x)), bottom: Math.max(...points.map(([, y]) => y)) };
  };

  const projection = { unitX: VIEW.unitX, unitY: VIEW.unitY, unitZ: VIEW.unitZ };
  const draft = pillarParts(isometricProjection({ x: 0, y: 0, ...projection }), shape);
  const extent = bounds(draft, placeCards(draft));
  const project = isometricProjection({ x: Math.ceil(VIEW.pad - extent.left), y: Math.ceil(VIEW.pad - extent.top), ...projection });
  const parts = pillarParts(project, shape);
  const cards = placeCards(parts);
  const placed = bounds(parts, cards);

  return {
    side,
    parts,
    dates,
    cards,
    cardWidth,
    anchorReach: markerExtent(ANCHOR.size, ANCHOR.kind),
    note: { block: note, x: cards[0].x, y: roundCoordinate(placed.noteY) },
    width: Math.ceil(placed.right + VIEW.pad),
    height: Math.ceil(placed.bottom + VIEW.pad),
    sleeveHeight,
  };
}

// A sleeve's date, centered in its front face and laid into the face's plane, in the face's own strongest ink.
function FaceDate({ transform, date, side, height }) {
  return <g transform={transform}>
    <TextLines textLines={date} x={roundCoordinate(side / 2)} y={roundCoordinate((height - date.height) / 2)} anchor="middle" textColor={useTheme().colors.strong} />
  </g>;
}

export function ThreadedPillarBody({ layout, options = {} }) {
  const theme = useTheme();
  const { parts, cards, cardWidth } = layout;
  const accent = options.accent ?? theme.colors.accent;
  const colors = options.colors === "palette"
    ? itemColors(cards.length, { accent, colors: "palette", palette: options.palette || theme.colors.palette })
    : rampColors(accent, cards.length, { faintest: RAMP.faintest, theme });
  const postColor = mixHex(theme.colors.muted, theme.colors.surface, CORE.surfaceMix);
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });

  return <g className="timeline-threaded-pillar-sleeves">
    <g className="threaded-pillar">
      <SolidShadow points={parts.floor} kind="contact" />
      <StyleSolid faces={parts.stub} color={postColor} treatment={paint} />
      {parts.sleeves.map((sleeve, index) => (
        <g key={index} className="threaded-pillar-level">
          <StyleSolid
            faces={sleeve.faces}
            color={colors[index]}
            treatment={paint}
            labels={{ left: <FaceDate transform={sleeve.dateAt} date={layout.dates[index]} side={layout.side} height={layout.sleeveHeight} /> }}
          />
          <SolidShadow points={sleeve.collar} kind="contact" />
          <StyleSolid faces={sleeve.post} color={postColor} treatment={paint} />
          {sleeve.underside && sleeve.underside.map((points, face) => <SolidShadow key={face} points={points} kind="contact" />)}
        </g>
      ))}
      <StyleSolid faces={parts.cap} color={postColor} treatment={paint} />
    </g>
    <g className="threaded-pillar-callouts">
      {cards.map((card, index) => {
        const { anchor } = parts.sleeves[index];
        const textX = card.x + CARD.padX;
        const descriptionY = card.y + CARD.padY + card.titleBlock.height + CARD.titleGap;
        return <g key={index}>
          <Connector x1={roundCoordinate(anchor.x + layout.anchorReach)} y1={anchor.y} x2={card.x} y2={anchor.y} dash="dashed" lineWidth={LINE_WIDTHS.light} />
          <Marker x={anchor.x} y={anchor.y} size={ANCHOR.size} kind={ANCHOR.kind} color={colors[index]} />
          <Surface x={card.x} y={card.y} width={cardWidth} height={card.height} />
          <TextLines textLines={card.titleBlock} x={textX} y={card.y + CARD.padY} textColor={theme.colors.strong} />
          <TextLines textLines={card.descriptionBlock} x={textX} y={roundCoordinate(descriptionY)} textColor={theme.colors.muted} />
        </g>;
      })}
    </g>
    <PlotAnnotation x={layout.note.x} y={layout.note.y} width={layout.note.block.width} height={layout.note.block.height}>
      <TextLines textLines={layout.note.block} x={layout.note.x} y={layout.note.y} textColor={theme.colors.muted} />
    </PlotAnnotation>
  </g>;
}
