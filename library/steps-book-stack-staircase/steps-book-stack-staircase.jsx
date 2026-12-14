import React from "react";
import {
  BADGE_SIZES, Badge, Connector, LINE_WIDTHS, Marker, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, boxFaces, contactShadow, evenCeil,
  markerExtent, measureBadgeLabel, mixHex, prismFaceFills, roundCoordinate, seriesColors, spreadLabels, styleGeometry, styleText, textOn,
  uprightFaceTransform, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A front-on oblique view: length runs straight across, height straight up, and depth recedes up and right by these
// shares of itself, so spines face the viewer square on while the stack climbs to the right.
const VIEW = Object.freeze({ depthX: 0.42, depthY: 0.34, ringSteps: 32 });
// A hardcover book lies flat, length long, depth deep and thickness tall: two cover boards board thick, a spine spine
// deep across its front, and a page block set overhang in from the boards' ends, ruled every pageGap from pageInset
// inside the boards. Each next book rests stride further right on the one below.
const BOOK = Object.freeze({ length: 330, depth: 150, thickness: 48, stride: 84, spine: 14, board: 6, overhang: 7, pageGap: 3.5, pageInset: 3, pastel: 0.06, floorSpread: 8, restSpread: 5 });
// The spine carries its number and title padX in from the ends, inside the raised bands at ribs from each end.
const SPINE = Object.freeze({ padX: 34, ribs: [14, 22], rib: 1.5, badge: "sm", textGap: 10 });
// The goal's mortarboard stands at a share of the top book's length: a crown radius wide and crownHeight tall under a
// diamond board radius to each corner and board thick, a button on top and a tassel hanging from the front corner,
// short enough to stop above the cover.
const CAP = Object.freeze({ at: 0.66, crown: 28, crownHeight: 20, radius: 58, board: 5, button: 4, drop: 10, tassel: 11, tasselWidth: [2, 6], tone: 0.12, shadowSpread: 3 });
// Labels sit gap px clear of the stack beside their own book, rowGap apart on each side, from a marker on the book.
const LABEL = Object.freeze({ gap: 22, width: 210, rowGap: 12, marker: "sm" });

const obliqueProjection = ([u, v, z]) => [roundCoordinate(u + (BOOK.depth - v) * VIEW.depthX), roundCoordinate((v - BOOK.depth) * VIEW.depthY - z)];

function bookParts(u, z, length, thickness) {
  const { depth, spine, board, overhang } = BOOK, back = depth - spine, pagesEnd = u + length - overhang;
  const lines = [];
  for (let level = z + board + BOOK.pageInset; level <= z + thickness - board - BOOK.pageInset; level += BOOK.pageGap) {
    lines.push([obliqueProjection([pagesEnd, overhang, level]), obliqueProjection([pagesEnd, back, level])]);
  }
  const ribs = SPINE.ribs.flatMap((inset) => [u + inset, u + length - inset]).map((at) => [obliqueProjection([at, depth, z]), obliqueProjection([at, depth, z + thickness])]);
  return {
    lower: boxFaces(obliqueProjection, [u, 0, z], [length, back, board]),
    pages: boxFaces(obliqueProjection, [u, overhang, z + board], [length - overhang, back - overhang, thickness - board * 2]),
    upper: boxFaces(obliqueProjection, [u, 0, z + thickness - board], [length, back, board]),
    spine: boxFaces(obliqueProjection, [u, back, z], [length, spine, thickness]),
    pageLines: segmentsPath(lines), ribs: segmentsPath(ribs),
  };
}

const segmentsPath = (segments) => segments.map(([[x1, y1], [x2, y2]]) => `M${x1} ${y1}L${x2} ${y2}`).join("");

// The crown's visible round side: the half of its ring nearer the viewer, between its leftmost and rightmost points.
function crownFaces([u, v, z]) {
  const ring = (level) => Array.from({ length: VIEW.ringSteps }, (_, step) => {
    const angle = (2 * Math.PI * step) / VIEW.ringSteps;
    return obliqueProjection([u + CAP.crown * Math.cos(angle), v + CAP.crown * Math.sin(angle), level]);
  });
  const base = ring(z), top = ring(z + CAP.crownHeight);
  const extreme = (pick) => top.reduce((best, point, index) => (pick(point[0], top[best][0]) ? index : best), 0);
  const leftIndex = extreme((x, best) => x < best), rightIndex = extreme((x, best) => x > best);
  const arc = (points, step) => {
    const run = [];
    for (let index = leftIndex; ; index = (index + step + points.length) % points.length) {
      run.push(points[index]);
      if (index === rightIndex) return run;
    }
  };
  const meanY = (points) => points.reduce((sum, point) => sum + point[1], 0) / points.length;
  const front = meanY(arc(base, 1)) > meanY(arc(base, -1)) ? 1 : -1;
  return { top, sides: [{ facing: "round", points: [...arc(base, front), ...arc(top, front).reverse()] }] };
}

// A diamond board: its top and the two faces toward the viewer, the lower left one lit and the lower right one shaded.
function diamondFaces([u, v, z]) {
  const corner = ([du, dv], level) => obliqueProjection([u + du * CAP.radius, v + dv * CAP.radius, level]);
  const right = [1, 0], front = [0, 1], left = [-1, 0], back = [0, -1], upper = z + CAP.board;
  return {
    top: [right, front, left, back].map((at) => corner(at, upper)),
    left: [corner(left, z), corner(front, z), corner(front, upper), corner(left, upper)],
    right: [corner(front, z), corner(right, z), corner(right, upper), corner(front, upper)],
  };
}

function capParts(bookU, coverZ, length) {
  const u = bookU + length * CAP.at, v = (BOOK.depth - BOOK.spine) / 2, boardZ = coverZ + CAP.crownHeight, topZ = boardZ + CAP.board;
  const footprint = Array.from({ length: 16 }, (_, step) => [u + CAP.crown * Math.cos((step * Math.PI) / 8), v + CAP.crown * Math.sin((step * Math.PI) / 8)]);
  const [buttonX, buttonY] = obliqueProjection([u, v, topZ]), [cornerX, cornerY] = obliqueProjection([u, v + CAP.radius, topZ]);
  const tasselTop = cornerY + CAP.drop, [narrow, wide] = CAP.tasselWidth;
  return {
    shadow: contactShadow(obliqueProjection, footprint, coverZ, CAP.shadowSpread),
    crown: crownFaces([u, v, coverZ]), board: diamondFaces([u, v, boardZ]),
    button: { x: buttonX, y: buttonY }, corner: [cornerX, cornerY], tasselTop,
    tassel: [[cornerX - narrow / 2, tasselTop], [cornerX + narrow / 2, tasselTop], [cornerX + wide / 2, tasselTop + CAP.tassel], [cornerX - wide / 2, tasselTop + CAP.tassel]].map(([x, y]) => [roundCoordinate(x), roundCoordinate(y)]),
    anchor: obliqueProjection([u + CAP.radius, v, boardZ + CAP.board / 2]),
  };
}

const solidPolygons = (faces) => [faces.top, ...(faces.sides ? faces.sides.map((side) => side.points) : [faces.left, faces.right])];

// The furthest x any polygon reaches inside the band of y from top to bottom, toward side (-1 left, 1 right).
function reachInBand(polygons, top, bottom, side) {
  const xs = polygons.flatMap((points) => points.flatMap((start, index) => {
    const end = points[(index + 1) % points.length];
    const low = Math.max(top, Math.min(start[1], end[1])), high = Math.min(bottom, Math.max(start[1], end[1]));
    if (low > high) return [];
    const at = (y) => (start[1] === end[1] ? [start[0], end[0]] : [start[0] + ((y - start[1]) / (end[1] - start[1])) * (end[0] - start[0])]);
    return [...at(low), ...at(high)];
  }));
  return side < 0 ? Math.min(...xs) : Math.max(...xs);
}

export function layoutBookStaircase({ steps, goal }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[SPINE.badge].badgeSize, markerReach = markerExtent(LABEL.marker);
  const titleInsets = SPINE.padX * 2 + badgeSize + SPINE.textGap;
  const titles = steps.map((step) => wrapLines(step.title, { style: style.title, maxWidth: BOOK.length - titleInsets, wordCap: Infinity, measureText }));
  const length = evenCeil(Math.max(BOOK.length, ...titles.map((title) => title.width + titleInsets)));
  const thickness = evenCeil(Math.max(BOOK.thickness, ...titles.map((title) => title.height + BOOK.board * 2)));
  const books = steps.map((step, index) => {
    const u = index * BOOK.stride, z = index * thickness;
    const below = index > 0 ? (index - 1) * BOOK.stride : null, spread = BOOK.restSpread;
    return {
      index, u, z, parts: bookParts(u, z, length, thickness),
      rest: below === null ? null : contactShadow(obliqueProjection, [[u, spread], [below + length - spread, spread], [below + length - spread, BOOK.depth - spread], [u, BOOK.depth - spread]], z, spread),
      faceTransform: uprightFaceTransform(obliqueProjection, [u, BOOK.depth, z + thickness], [1, 0]),
      number: measureBadgeLabel(String(index + 1), { size: SPINE.badge, measureText }),
      title: titles[index],
    };
  });
  const top = books.at(-1);
  const cap = goal === undefined ? null : capParts(top.u, top.z + thickness, length);
  const polygons = [
    ...books.flatMap((book) => ["lower", "pages", "upper", "spine"].flatMap((part) => solidPolygons(book.parts[part]))),
    ...(cap ? [...solidPolygons(cap.crown), ...solidPolygons(cap.board), cap.tassel] : []),
  ];

  const entries = [
    ...books.map((book) => {
      const side = book.index % 2 ? 1 : -1;
      const anchor = side < 0
        ? obliqueProjection([book.u, (BOOK.depth - BOOK.spine) / 2, book.z + thickness])
        : obliqueProjection([book.u + length, BOOK.depth - BOOK.spine / 2, book.z + thickness / 2]);
      return { key: `step-${book.index}`, colorIndex: book.index, side, anchor, text: wrapLines(steps[book.index].description, { style: TYPE_SCALE.body, maxWidth: LABEL.width, wordCap: Infinity, measureText }), strong: false };
    }),
    ...(cap ? [{ key: "goal", colorIndex: top.index, side: 1, anchor: cap.anchor, text: wrapLines(goal, { style: style.title, maxWidth: LABEL.width, wordCap: Infinity, measureText }), strong: true }] : []),
  ];
  [-1, 1].forEach((side) => {
    const column = entries.filter((entry) => entry.side === side);
    spreadLabels(column.map((entry) => ({ center: entry.anchor[1], height: entry.text.height })), { top: -Infinity, gap: LABEL.rowGap })
      .forEach((labelTop, index) => { column[index].top = labelTop; });
  });
  const labels = entries.map((entry) => {
    const { side, anchor, text } = entry, centerY = entry.top + text.height / 2;
    const clear = reachInBand(polygons, entry.top - LABEL.rowGap / 2, entry.top + text.height + LABEL.rowGap / 2, side);
    const edge = side < 0 ? Math.min(clear, anchor[0] - markerReach) - LABEL.gap : Math.max(clear, anchor[0] + markerReach) + LABEL.gap;
    return {
      ...entry, textX: roundCoordinate(edge), textY: roundCoordinate(entry.top), left: side < 0 ? edge - text.width : edge, right: side < 0 ? edge : edge + text.width,
      leader: { x1: roundCoordinate(anchor[0] + side * markerReach), y1: anchor[1], x2: roundCoordinate(edge - side * LABEL.rowGap / 2), y2: roundCoordinate(centerY) },
    };
  });

  const floor = contactShadow(obliqueProjection, [[0, 0], [length, 0], [length, BOOK.depth], [0, BOOK.depth]], 0, BOOK.floorSpread);
  const painted = [...polygons.flat(), ...floor, ...books.flatMap((book) => book.rest ?? [])];
  const minX = Math.min(...painted.map(([x]) => x), ...labels.map((label) => label.left));
  const maxX = Math.max(...painted.map(([x]) => x), ...labels.map((label) => label.right));
  const minY = Math.min(...painted.map(([, y]) => y), ...labels.map((label) => label.textY));
  const maxY = Math.max(...painted.map(([, y]) => y), ...labels.map((label) => label.textY + label.text.height));
  return {
    width: evenCeil(maxX - minX + padding * 2), height: evenCeil(maxY - minY + padding * 2),
    shift: [roundCoordinate(padding - minX), roundCoordinate(padding - minY)], books, cap, labels, floor, badgeSize, thickness,
  };
}

function Book({ book, fill, color, badgeSize, thickness, paint }) {
  const theme = useTheme(), { colors } = theme;
  const coverFills = prismFaceFills(fill, theme), paperFills = prismFaceFills(colors.surface, theme);
  const middle = thickness / 2;
  return <g>
    <StyleSolid faces={book.parts.lower} color={fill} treatment={paint} />
    <StyleSolid faces={book.parts.pages} color={colors.surface} treatment={paint} />
    <path d={book.parts.pageLines} fill="none" stroke={mixHex(paperFills.right, colors.strong, 0.14)} strokeWidth={LINE_WIDTHS.hairline} />
    <StyleSolid faces={book.parts.upper} color={fill} treatment={paint} />
    <StyleSolid faces={book.parts.spine} color={fill} treatment={paint} />
    <path d={book.parts.ribs} fill="none" stroke={coverFills.right} strokeWidth={SPINE.rib} />
    <g transform={book.faceTransform}>
      <Badge label={book.number} size={SPINE.badge} x={SPINE.padX} y={roundCoordinate(middle - badgeSize / 2)} radius="full" color={color} variant="tint" />
      <TextLines textLines={book.title} x={SPINE.padX + badgeSize + SPINE.textGap} y={roundCoordinate(middle - book.title.height / 2)} textColor={textOn(coverFills.left)} />
    </g>
  </g>;
}

function GraduationCap({ cap, color, paint }) {
  const { colors } = useTheme();
  const ink = mixHex(colors.strong, colors.surface, CAP.tone);
  return <g>
    <SolidShadow kind="contact" points={cap.shadow} />
    <StyleSolid faces={cap.crown} color={ink} treatment={paint} />
    <StyleSolid faces={cap.board} color={ink} treatment={paint} />
    <Connector x1={cap.button.x} y1={cap.button.y} x2={cap.corner[0]} y2={cap.corner[1]} color={color} lineWidth={LINE_WIDTHS.light} cap="round" />
    <Connector x1={cap.corner[0]} y1={cap.corner[1]} x2={cap.corner[0]} y2={cap.tasselTop} color={color} lineWidth={LINE_WIDTHS.light} cap="round" />
    <polygon points={cap.tassel.map((point) => point.join(",")).join(" ")} fill={color} />
    <circle cx={cap.button.x} cy={cap.button.y} r={CAP.button} fill={color} />
  </g>;
}

export function BookStaircaseBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const colorsByStep = seriesColors(layout.books.length, { palette: options.palette || colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shift[0]} ${layout.shift[1]})`}>
      <SolidShadow kind="contact" points={layout.floor} />
      {layout.books.map((book) => <g key={book.index}>
        {book.rest && <SolidShadow kind="contact" points={book.rest} />}
        <Book book={book} fill={mixHex(colorsByStep[book.index], colors.surface, BOOK.pastel)} color={colorsByStep[book.index]} badgeSize={layout.badgeSize} thickness={layout.thickness} paint={paint} />
      </g>)}
      {layout.cap && <GraduationCap cap={layout.cap} color={colorsByStep.at(-1)} paint={paint} />}
      {layout.labels.map((label) => <g key={label.key}>
        <Connector {...label.leader} route="curve" orientation="horizontal" color={colors.muted} lineWidth={LINE_WIDTHS.light} />
        <Marker x={label.anchor[0]} y={label.anchor[1]} size={LABEL.marker} color={colorsByStep[label.colorIndex]} />
        <TextLines textLines={label.text} x={label.textX} y={label.textY} anchor={label.side < 0 ? "end" : "start"} textColor={label.strong ? colors.strong : colors.body} />
      </g>)}
    </g>
  </g>;
}
