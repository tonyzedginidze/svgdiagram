import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, Surface, TYPE_SCALE, TextLines, accentShade, boxFaces, countShareText, evenCeil, extrusionFaces, isometricPaintOrder, itemColors, mixHex,
  roundCoordinate, scopedId, seededRandom, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// Depth (v, toward the viewer) moves page px left and down per unit, so fronts stay true rectangles and the case is
// seen from the right, front and above.
const VIEW = Object.freeze({ slantX: 0.42, slantY: 0.3 });
// The case: side panel and shelf board thickness, depth, back panel thickness, kick board height, headroom over the
// tallest book, the free run before the first book and after the bookend, and how far its neutral leans to the ink.
const CASE = Object.freeze({ panel: 14, board: 12, depth: 72, back: 6, kick: 22, headroom: 22, start: 6, end: 34, tone: 0.12, backTone: 0.05 });
// Books: spine thickness and gap, tallest height, depth and inset from the shelf front, the lean into a gap (degrees),
// the empty slot's share of the tallest height, the spine bands (thickness, share of height from the top and bottom).
// Each book takes one of a few seeded looks: a share of the tallest height and a shade (light toward the surface,
// dark toward the ink), so identical books reuse one drawing and a full case stays inside the markup budget.
const BOOK = Object.freeze({ thickness: 17, gap: 2, height: 92, depth: 58, inset: 4, lean: 17, slot: 0.86, band: 3, bandAt: 0.12, bandMix: 0.32 });
const LOOKS = Object.freeze({ heights: [0.72, 0.82, 0.91, 1], shades: [0.38, -0.18] });
// Bookend closing each shelf's set: plate thickness and height, base length, gap after the last slot.
const BOOKEND = Object.freeze({ plate: 3, height: 50, base: 22, gap: 5 });
// Shelf cards stand gap px left of the case: text column width, padding, gap between the name and the share line.
const LABEL = Object.freeze({ text: 150, pad: 10, gap: 18, line: 4, shareGap: 6 });
// The key under the case: gap above it, padding, the mini book and slot swatch, gaps between its entries.
const KEY = Object.freeze({ gap: 16, pad: 10, swatchWidth: 8, swatchHeight: 16, textGap: 6, valueGap: 5, itemGap: 20, noteGap: 4 });
const SEED = 2027;

const obliqueProjection = (x, y) => ([u, v, z]) => [roundCoordinate(x + u - VIEW.slantX * v), roundCoordinate(y - z + VIEW.slantY * v)];
// A leaning book is a tilted [u, z] profile extruded along v toward the viewer.
const alongDepth = (project) => ([u, z, v]) => project([u, v, z]);

const BOOK_BACK = CASE.depth - BOOK.inset - BOOK.depth;
const CLEAR = BOOK.height + CASE.headroom;
const PITCH = BOOK.thickness + BOOK.gap;

// Seeded looks for a shelf's books: decorative only.
function bookLooks(index, count) {
  const random = seededRandom(SEED + index * 7919);
  return Array.from({ length: count }, () => {
    const height = LOOKS.heights[Math.floor(random() * LOOKS.heights.length)], shade = LOOKS.shades[Math.floor(random() * LOOKS.shades.length)];
    return { height: Math.round(BOOK.height * height), shade };
  });
}

// Along one shelf, in u from the left panel's inner face: upright books, the last book leaning into the first gap,
// the empty slots and the bookend.
function shelfRun(group, index) {
  const looks = bookLooks(index, group.placedCount);
  const leans = group.placedCount > 0 && group.missingCount > 0;
  const upright = looks.slice(0, leans ? -1 : undefined).map((look, at) => ({ u: CASE.start + at * PITCH, ...look }));
  let next = CASE.start + upright.length * PITCH;
  let lean = null;
  if (leans) {
    const neighbour = upright.at(-1);
    const rest = neighbour ? neighbour.u + BOOK.thickness : 0;
    const height = Math.min(looks.at(-1).height, neighbour ? neighbour.height : CLEAR);
    const turn = (BOOK.lean * Math.PI) / 180, sin = Math.sin(turn), cos = Math.cos(turn);
    const foot = rest + height * sin;
    const profile = [[foot, 0], [foot + BOOK.thickness * cos, BOOK.thickness * sin], [foot + BOOK.thickness * cos - height * sin, BOOK.thickness * sin + height * cos], [rest, height * cos]];
    lean = { profile, shade: looks.at(-1).shade, foot, degrees: BOOK.lean };
    next = Math.ceil(foot + BOOK.thickness * cos) + BOOK.gap * 2;
  }
  const slots = Array.from({ length: group.missingCount }, (_, at) => next + at * PITCH);
  const lastRight = slots.length ? slots.at(-1) + BOOK.thickness : next - BOOK.gap;
  const bookend = Math.ceil(lastRight + BOOKEND.gap);
  return { upright, lean, slots, bookend, end: bookend + BOOKEND.base };
}

// The bookcase's boxes and books in paint order, under one projection.
function caseGeometry(project, runs, width) {
  const count = runs.length;
  const total = CASE.kick + count * (CLEAR + CASE.board);
  const floorOf = (index) => CASE.kick + (count - 1 - index) * (CLEAR + CASE.board);
  const box = (at, size) => ({ at, size, faces: boxFaces(project, at, size) });
  const frame = {
    back: box([0, 0, 0], [width, CASE.back, total]),
    left: box([-CASE.panel, 0, 0], [CASE.panel, CASE.depth, total]),
    right: box([width, 0, 0], [CASE.panel, CASE.depth, total]),
    kick: box([0, CASE.back, 0], [width, CASE.depth - CASE.back, CASE.kick]),
  };
  const shelves = runs.map((run, index) => {
    const floor = floorOf(index);
    const books = run.upright.map((book) => ({ ...book, at: project([book.u, 0, floor]) }));
    const lean = run.lean && (() => {
      const solid = extrusionFaces(alongDepth(project), [run.lean.profile.map(([u, z]) => [u, z + floor])], BOOK_BACK, BOOK.depth);
      const upward = solid.sides.filter((side) => side.facing === "left");
      if (upward.length !== 1) throw new Error("A leaning book shows exactly one top face");
      return {
        ...run.lean,
        faces: { top: upward[0].points, sides: [{ facing: "left", points: solid.top }, ...solid.sides.filter((side) => side.facing === "right")] },
        pivot: project([run.lean.foot, CASE.depth - BOOK.inset, floor]),
      };
    })();
    const bookend = project([run.bookend, 0, floor]);
    const slots = run.slots.map((u) => project([u, 0, floor]));
    const board = box([0, CASE.back, floor + CLEAR], [width, CASE.depth - CASE.back, CASE.board]);
    const front = (z) => project([-CASE.panel, CASE.depth, z]);
    return { index, floor, books, lean, bookend, slots, board, center: front(floor + CLEAR / 2)[1] };
  });
  return { frame, shelves };
}

function extentOf(geometry) {
  const { frame, shelves } = geometry;
  const faces = [...Object.values(frame).map((part) => part.faces), ...shelves.map((shelf) => shelf.board.faces)];
  const points = faces.flatMap((faces) => [faces.top, faces.left, faces.right]).flat();
  return {
    minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
    minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
  };
}

// The drawings every book, bookend and empty slot reuses, at the origin of the projection: a book of each look, the
// bookend's base and plate back to front, and the empty slot's dashed outline.
function prototypes(looks) {
  const project = obliqueProjection(0, 0);
  const bookend = isometricPaintOrder([
    { at: [0, BOOK_BACK, 0], size: [BOOKEND.base, BOOK.depth, BOOKEND.plate] },
    { at: [0, BOOK_BACK, BOOKEND.plate], size: [BOOKEND.plate, BOOK.depth, BOOKEND.height - BOOKEND.plate] },
  ]).map((part) => boxFaces(project, part.at, part.size));
  const books = looks.map(({ height, shade }) => ({ height, shade, faces: boxFaces(project, [0, BOOK_BACK, 0], [BOOK.thickness, BOOK.depth, height]) }));
  return { books, bookend, slot: slotOutline() };
}

function slotOutline() {
  const project = obliqueProjection(0, 0), height = Math.round(BOOK.height * BOOK.slot), front = CASE.depth - BOOK.inset;
  const at = (u, v, z) => project([u, v, z]);
  const t = BOOK.thickness;
  const [fbl, fbr, ftr, ftl] = [at(0, front, 0), at(t, front, 0), at(t, front, height), at(0, front, height)];
  const [btl, btr, bbr] = [at(0, BOOK_BACK, height), at(t, BOOK_BACK, height), at(t, BOOK_BACK, 0)];
  const segments = [[fbl, fbr], [fbr, ftr], [ftr, ftl], [ftl, fbl], [ftl, btl], [btl, btr], [btr, ftr], [btr, bbr], [bbr, fbr]];
  return { segments, front: [fbl, fbr, ftr, ftl] };
}

export function layoutBookshelf({ groups, placedLabel, missingLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const wrap = (text, textStyle, maxWidth = LABEL.text) => wrapLines(text, { style: textStyle, maxWidth, wordCap: Infinity, measureText });
  const cards = groups.map((group) => {
    const total = group.placedCount + group.missingCount;
    const name = wrap(group.label, style.title), share = wrap(countShareText(group.placedCount, total, localize.language), TYPE_SCALE.bodyStrong);
    const count = wrap(localize("{0} of {1}", [group.placedCount, total]), TYPE_SCALE.small);
    return { name, share, count, width: Math.max(name.width, share.width + LABEL.shareGap + count.width), height: name.height + LABEL.line + Math.max(share.height, count.height) };
  });
  const cardWidth = evenCeil(Math.max(...cards.map((card) => card.width)) + LABEL.pad * 2);
  const cardHeight = evenCeil(Math.max(...cards.map((card) => card.height)) + LABEL.pad * 2);

  const runs = groups.map(shelfRun);
  const width = Math.max(...runs.map((run) => run.end)) + CASE.end;
  const draft = extentOf(caseGeometry(obliqueProjection(0, 0), runs, width));
  const caseLeft = padding + cardWidth + LABEL.gap;
  const project = obliqueProjection(caseLeft - draft.minX, padding - draft.minY);
  const geometry = caseGeometry(project, runs, width);
  const extent = extentOf(geometry);

  const labels = geometry.shelves.map((shelf) => ({ card: cards[shelf.index], x: padding, y: roundCoordinate(shelf.center - cardHeight / 2) }));

  const placedTotal = groups.reduce((sum, group) => sum + group.placedCount, 0), missingTotal = groups.reduce((sum, group) => sum + group.missingCount, 0);
  const keyEntries = [
    { kind: "placed", label: wrap(placedLabel, TYPE_SCALE.bodyStrong), value: wrap(String(placedTotal), TYPE_SCALE.body) },
    { kind: "missing", label: wrap(missingLabel, TYPE_SCALE.bodyStrong), value: wrap(String(missingTotal), TYPE_SCALE.body) },
    { kind: "share", label: wrap(countShareText(placedTotal, placedTotal + missingTotal, localize.language), TYPE_SCALE.bodyStrong), value: wrap(localize("of all {0}", [placedTotal + missingTotal]), TYPE_SCALE.body) },
  ];
  let keyX = padding + KEY.pad;
  const keyItems = keyEntries.map((entry) => {
    const swatch = entry.kind === "share" ? 0 : KEY.swatchWidth + KEY.textGap;
    const item = { ...entry, x: keyX, textX: keyX + swatch };
    keyX = item.textX + entry.label.width + KEY.valueGap + entry.value.width + KEY.itemGap;
    item.valueX = item.textX + entry.label.width + KEY.valueGap;
    return item;
  });
  const bodyRight = Math.max(extent.maxX, keyX - KEY.itemGap + KEY.pad);
  const keyWidth = bodyRight - padding;
  const note = wrap(localize("One book per item. Book heights and shades are decorative."), TYPE_SCALE.small, keyWidth - KEY.pad * 2);
  const keyTop = evenCeil(Math.max(extent.maxY, ...labels.map((label) => label.y + cardHeight)) + KEY.gap);
  const rowHeight = Math.max(KEY.swatchHeight, ...keyItems.flatMap((item) => [item.value.height, item.label.height]));
  const key = { x: padding, y: keyTop, width: roundCoordinate(keyWidth), height: evenCeil(KEY.pad * 2 + rowHeight + KEY.noteGap + note.height), rowY: keyTop + KEY.pad, rowHeight, items: keyItems, note, noteY: keyTop + KEY.pad + rowHeight + KEY.noteGap };

  return {
    width: evenCeil(bodyRight + padding), height: evenCeil(key.y + key.height + padding),
    geometry, labels, cardWidth, cardHeight, key,
    prototypes: prototypes(LOOKS.heights.flatMap((height) => LOOKS.shades.map((shade) => ({ height: Math.round(BOOK.height * height), shade })))),
  };
}

function SlotOutline({ id, slot }) {
  const { colors } = useTheme();
  return <g id={id}>
    {slot.segments.map(([[x1, y1], [x2, y2]], index) => <Connector key={index} x1={x1} y1={y1} x2={x2} y2={y2} color={colors.muted} lineWidth={1} dash="dashed" />)}
  </g>;
}

export function BookshelfBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const tones = itemColors(layout.labels.length, { ...options, accent: options.accent ?? colors.accent, palette: options.palette || colors.palette });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const wood = mixHex(colors.edge, colors.strong, CASE.tone), back = mixHex(colors.soft, colors.strong, CASE.backTone);
  const shadeOf = (tone, shade) => (shade >= 0 ? mixHex(tone, colors.surface, shade) : mixHex(tone, colors.strong, -shade));
  const { frame, shelves } = layout.geometry, { prototypes } = layout;
  const geometryParts = [BOOK.thickness, BOOK.depth, VIEW.slantX, VIEW.slantY];
  const slotId = scopedId("bookshelf-slot", [...geometryParts, BOOK.height, BOOK.slot]);
  const bookendId = scopedId("bookshelf-bookend", [...geometryParts, BOOKEND.plate, BOOKEND.base, BOOKEND.height, colors.muted]);
  const bookId = (tone, book) => scopedId("bookshelf-book", [...geometryParts, tone, book.height, book.shade]);
  const used = [...new Map(shelves.flatMap((shelf) => shelf.books.map((book) => {
    const tone = tones[shelf.index];
    return [bookId(tone, book), { tone, look: prototypes.books.find((look) => look.height === book.height && look.shade === book.shade) }];
  }))).entries()];
  const spineBands = (x, y, width, height, fill) => {
    const ink = mixHex(fill, textOn(fill), BOOK.bandMix);
    return [BOOK.bandAt, 1 - BOOK.bandAt].map((share, index) => <rect key={index} x={x} y={roundCoordinate(y + height * share - BOOK.band / 2)} width={width} height={BOOK.band} fill={ink} />);
  };
  return <g>
    <defs>
      <SlotOutline id={slotId} slot={prototypes.slot} />
      <g id={bookendId}>{prototypes.bookend.map((faces, index) => <StyleSolid key={index} faces={faces} color={colors.muted} treatment={paint} />)}</g>
      {used.map(([id, { tone, look }]) => {
        const fill = shadeOf(tone, look.shade), [x, y] = look.faces.left[3];
        return <g key={id} id={id}>
          <StyleSolid faces={look.faces} color={fill} treatment={paint} />
          {spineBands(x, y, BOOK.thickness, look.height, fill)}
        </g>;
      })}
    </defs>
    <StyleSolid faces={frame.back.faces} color={back} treatment={paint} />
    <StyleSolid faces={frame.left.faces} color={wood} treatment={paint} />
    <StyleSolid faces={frame.kick.faces} color={wood} treatment={paint} />
    {[...shelves].reverse().map((shelf) => {
      const tone = tones[shelf.index];
      return <g key={shelf.index}>
        {shelf.books.map((book, index) => <use key={index} href={`#${bookId(tone, book)}`} x={book.at[0]} y={book.at[1]} />)}
        {shelf.lean && (() => {
          const fill = shadeOf(tone, shelf.lean.shade), [x, y] = shelf.lean.pivot, height = shelf.lean.profile[3][1] / Math.cos((shelf.lean.degrees * Math.PI) / 180);
          return <g>
            <StyleSolid faces={shelf.lean.faces} color={fill} treatment={paint} />
            <g transform={`rotate(${-shelf.lean.degrees} ${x} ${y})`}>{spineBands(x, roundCoordinate(y - height), BOOK.thickness, height, fill)}</g>
          </g>;
        })()}
        {shelf.slots.map(([x, y], index) => <use key={index} href={`#${slotId}`} x={x} y={y} />)}
        <use href={`#${bookendId}`} x={shelf.bookend[0]} y={shelf.bookend[1]} />
        <StyleSolid faces={shelf.board.faces} color={wood} treatment={paint} />
      </g>;
    })}
    <StyleSolid faces={frame.right.faces} color={wood} treatment={paint} />
    {layout.labels.map((label, index) => {
      const { card } = label, x = label.x + LABEL.pad, y = label.y + LABEL.pad, lineY = y + card.name.height + LABEL.line;
      return <g key={index}>
        <Surface x={label.x} y={label.y} width={layout.cardWidth} height={layout.cardHeight} />
        <TextLines textLines={card.name} x={x} y={y} textColor={colors.strong} />
        <TextLines textLines={card.share} x={x} y={lineY} textColor={accentShade(tones[index], theme)} />
        <TextLines textLines={card.count} x={x + card.share.width + LABEL.shareGap} y={lineY + (card.share.style.lineSpacing - card.count.style.lineSpacing) / 2} textColor={colors.muted} />
      </g>;
    })}
    <Surface x={layout.key.x} y={layout.key.y} width={layout.key.width} height={layout.key.height} />
    {layout.key.items.map((item) => {
      const textY = layout.key.rowY + (layout.key.rowHeight - item.label.style.lineSpacing) / 2, swatchY = layout.key.rowY + (layout.key.rowHeight - KEY.swatchHeight) / 2;
      return <g key={item.kind}>
        {item.kind === "placed" && <rect x={item.x} y={swatchY} width={KEY.swatchWidth} height={KEY.swatchHeight} rx={1} fill={tones[0]} />}
        {item.kind === "missing" && <rect x={item.x + 0.5} y={swatchY + 0.5} width={KEY.swatchWidth - 1} height={KEY.swatchHeight - 1} fill="none" stroke={colors.muted} strokeWidth={1} strokeDasharray="3 2" />}
        <TextLines textLines={item.label} x={item.textX} y={textY} textColor={colors.strong} />
        <TextLines textLines={item.value} x={item.valueX} y={textY} textColor={colors.muted} />
      </g>;
    })}
    <TextLines textLines={layout.key.note} x={layout.key.x + KEY.pad} y={layout.key.noteY} textColor={colors.muted} />
  </g>;
}
