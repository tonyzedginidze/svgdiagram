import React from "react";
import {
  Pill, SOLID_FACE_RADIUS, SolidShadow, StyleShape, Surface, TYPE_SCALE, TextLines, evenCeil, measurePill, mixHex, prismFaceFills, prismFaces, roundCoordinate, scopedId,
  seriesColors, styleGeometry, styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A front-on oblique view of [u, h, c]: u runs across, h straight up, and c comes toward the viewer; every unit of depth
// behind the boards' front moves recede px right and recede px up, so fronts stay square on and the thickness shows on
// the top and right edges. At 45 degrees the faces prismFaces keeps are exactly the ones this view shows.
const VIEW = Object.freeze({ recede: 0.5 });
// A board is as long as its widest title plus padX each side, the arrow tip and the tail notch; tip is a share of its
// height. Boards stand gap apart at least, thickness deep in front of the post.
const BOARD = Object.freeze({ text: 210, wordCap: 260, minText: 120, padX: 22, padY: 15, minHeight: 54, tip: 0.46, notch: 14, thickness: 16, gap: 22 });
// The square post is width wide and deep, rising headroom above the top board and planted foot below the lowest board,
// buried bury px into the mound; its cap overhangs by capOverhang and stands capHeight tall.
const POST = Object.freeze({ width: 24, depth: 24, headroom: 30, foot: 26, bury: 14, capOverhang: 4, capHeight: 9, metal: 0.35 });
// Bolts fix each board to the post halfway between its title and its top and bottom edges.
const BOLT = Object.freeze({ radius: 4.5, highlight: 1.6, rim: 1 });
// Each board throws a shadow drop px down the post; the board's own back hides the first recede * thickness px of it.
const BOARD_SHADOW = Object.freeze({ drop: 12, contact: 5 });
// The mound is halfWidth either side of the post and height tall, with a collar of earth heaped round the post's foot
// that hides its front and side.
const MOUND = Object.freeze({ halfWidth: 118, height: 32, shoulder: 0.34, collarHalf: 30, collarHeight: 12, top: 0.1, bottom: 0.18, pebble: 0.32, pebbles: [[-62, 9, 5, 2.6], [48, 7, 4, 2.2], [78, 14, 3.4, 1.8], [-28, 4, 3, 1.6]] });
// The post's shadows on the mound: a contact ellipse at its foot and a longer cast one falling left.
const GROUND_SHADOW = Object.freeze({ contact: [26, 6], cast: [52, 7], castShift: -34, steps: 24 });
// Notes start gap past a board's end, the step pill pillGap above the description, rows rowGap apart.
const NOTE = Object.freeze({ gap: 20, width: 200, wordCap: 240, pillGap: 6, rowGap: 18 });

const ellipsePoints = ([cx, cy], [rx, ry]) => Array.from({ length: GROUND_SHADOW.steps }, (_, step) => {
  const angle = (2 * Math.PI * step) / GROUND_SHADOW.steps;
  return [roundCoordinate(cx + rx * Math.cos(angle)), roundCoordinate(cy + ry * Math.sin(angle))];
});

// An arrow board's outline in [u, h], pointing toward side (1 right, -1 left): a notched tail and a pointed tip.
function boardOutline(side, length, top, bottom, tip) {
  const middle = (top + bottom) / 2, half = length / 2;
  return [[-half, top], [half - tip, top], [half, middle], [half - tip, bottom], [-half, bottom], [-half + BOARD.notch, middle]].map(([u, h]) => [side * u, h]);
}

export function layoutSignpost({ entries }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const titles = entries.map((entry) => wrapLines(entry.title, { style: style.title, maxWidth: BOARD.text, wordCap: BOARD.wordCap, measureText }));
  const notes = entries.map((entry, index) => {
    const pill = measurePill(String(index + 1).padStart(2, "0"), { size: "sm", measureText });
    const description = wrapLines(entry.description, { style: TYPE_SCALE.small, maxWidth: NOTE.width, wordCap: NOTE.wordCap, measureText });
    return { pill, description, width: Math.max(pill.width, description.width), height: pill.height + NOTE.pillGap + description.height };
  });
  const textWidth = Math.max(BOARD.minText, ...titles.map((title) => title.width));
  const boardHeight = evenCeil(Math.max(BOARD.minHeight, ...titles.map((title) => title.height + BOARD.padY * 2)));
  const tip = roundCoordinate(boardHeight * BOARD.tip);
  const length = Math.ceil(textWidth + BOARD.padX * 2 + tip + BOARD.notch);
  const boltOffset = (boardHeight + Math.max(...titles.map((title) => title.height))) / 4;
  const pitch = Math.ceil(Math.max(boardHeight + BOARD.gap, ...notes.map((note) => note.height + NOTE.rowGap)));

  const front = POST.depth + BOARD.thickness, k = VIEW.recede;
  const project = ([u, h, c]) => [roundCoordinate(u + (front - c) * k), roundCoordinate(-h - (front - c) * k)];
  const lowest = MOUND.height + POST.foot + boardHeight / 2;
  const boards = entries.map((entry, index) => {
    const side = entry.position ? (entry.position === "right" ? 1 : -1) : (index % 2 ? -1 : 1);
    const middle = lowest + (entries.length - 1 - index) * pitch, top = middle + boardHeight / 2, bottom = middle - boardHeight / 2;
    const faces = prismFaces(project, boardOutline(side, length, top, bottom, tip), POST.depth, BOARD.thickness);
    const textCenter = side * ((BOARD.notch - tip) / 2);
    const note = notes[index], [, noteMiddle] = project([0, middle, front]);
    const noteX = roundCoordinate(side * (length / 2 + NOTE.gap));
    const [postLeft, shadowTop] = project([-POST.width / 2, bottom, POST.depth]), [postRight] = project([POST.width / 2, bottom, POST.depth]);
    const shadow = (drop) => [[postLeft, shadowTop], [postRight, shadowTop], [postRight, shadowTop + drop], [postLeft, shadowTop + drop]];
    return {
      index, side, faces, title: titles[index], note,
      titleX: roundCoordinate(textCenter), titleY: roundCoordinate(-middle - titles[index].height / 2),
      bolts: [middle + boltOffset, middle - boltOffset].map((h) => project([0, h, front])),
      anchor: side > 0 ? "start" : "end", noteX, pillX: side > 0 ? noteX : roundCoordinate(noteX - note.pill.width),
      noteY: roundCoordinate(noteMiddle - note.height / 2),
      shadows: { cast: shadow(BOARD_SHADOW.drop + BOARD.thickness * k), contact: shadow(BOARD_SHADOW.contact + BOARD.thickness * k) },
    };
  });

  const postTop = lowest + boardHeight / 2 + POST.headroom + (entries.length - 1) * pitch;
  const postOutline = [[-POST.width / 2, MOUND.height - POST.bury], [POST.width / 2, MOUND.height - POST.bury], [POST.width / 2, postTop], [-POST.width / 2, postTop]];
  const post = prismFaces(project, postOutline, 0, POST.depth);
  const capHalf = POST.width / 2 + POST.capOverhang;
  const cap = prismFaces(project, [[-capHalf, postTop], [capHalf, postTop], [capHalf, postTop + POST.capHeight], [-capHalf, postTop + POST.capHeight]], -POST.capOverhang, POST.depth + POST.capOverhang * 2);

  const [moundX, moundBase] = project([0, 0, POST.depth / 2]), moundTop = moundBase - MOUND.height;
  const point = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
  const dome = (cx, base, half, height) => `M${point(cx - half, base)}C${point(cx - half * (1 - MOUND.shoulder), base - height * 0.92)} ${point(cx - half * MOUND.shoulder, base - height)} ${point(cx, base - height)}S${point(cx + half, base)} ${point(cx + half, base)}Z`;
  const [footX, footY] = project([0, MOUND.height - POST.bury, POST.depth]), [collarX, collarY] = project([0, MOUND.height - POST.bury, POST.depth / 2]);
  const footBase = collarY + MOUND.collarHeight / 2;
  const ground = {
    mound: dome(moundX, moundBase, MOUND.halfWidth, MOUND.height), collar: dome(collarX, footBase, MOUND.collarHalf, MOUND.collarHeight),
    top: moundTop, base: moundBase,
    pebbles: MOUND.pebbles.map(([du, dy, rx, ry]) => ({ cx: roundCoordinate(moundX + du), cy: roundCoordinate(moundBase - dy), rx, ry })),
    contact: ellipsePoints([footX, footY], GROUND_SHADOW.contact),
    cast: ellipsePoints([footX + GROUND_SHADOW.castShift, footY + 1], GROUND_SHADOW.cast),
  };

  const facePoints = (faces) => [...faces.top, ...faces.sides.flatMap((side) => side.points)];
  const painted = [...facePoints(post), ...facePoints(cap), ...boards.flatMap((board) => facePoints(board.faces)), ...ground.cast, ...ground.contact,
    [moundX - MOUND.halfWidth, moundTop], [moundX + MOUND.halfWidth, moundBase]];
  const noteEdges = boards.flatMap((board) => [[board.noteX + board.side * board.note.width, board.noteY], [board.noteX, board.noteY + board.note.height]]);
  const xs = [...painted, ...noteEdges].map(([x]) => x), ys = [...painted, ...noteEdges].map(([, y]) => y);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  return {
    width: evenCeil(Math.max(...xs) - minX + padding * 2), height: evenCeil(Math.max(...ys) - minY + padding * 2),
    shiftX: roundCoordinate(padding - minX), shiftY: roundCoordinate(padding - minY),
    boards, post, cap, ground,
  };
}

const sideFill = (facing, fills) => (facing === "right" ? fills.right : fills.top);

export function SignpostBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const tones = seriesColors(layout.boards.length, { palette: options.palette || colors.palette, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const metal = prismFaceFills(mixHex(colors.muted, colors.surface, POST.metal), theme);
  const earth = [mixHex(colors.line, colors.surface, MOUND.top), mixHex(colors.line, colors.strong, MOUND.bottom)];
  const earthId = scopedId("signpost-earth", [...earth, layout.ground.top, layout.ground.base]);
  const boltFill = mixHex(colors.surface, colors.strong, 0.22), boltRim = mixHex(colors.surface, colors.strong, 0.48);
  const boltId = scopedId("signpost-bolt", [boltFill, boltRim, BOLT.radius]);
  const solid = (faces, fills, front) => <g>
    {faces.sides.map((side, index) => <StyleShape key={index} points={side.points} color={sideFill(side.facing, fills)} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />)}
    <StyleShape points={faces.top} color={front} treatment={paint} radius={SOLID_FACE_RADIUS} light="upright" />
  </g>;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <defs>
      <linearGradient id={earthId} gradientUnits="userSpaceOnUse" x1="0" y1={layout.ground.top} x2="0" y2={layout.ground.base}>
        <stop offset="0" stopColor={earth[0]} />
        <stop offset="1" stopColor={earth[1]} />
      </linearGradient>
      <g id={boltId}>
        <circle r={BOLT.radius} fill={boltFill} stroke={boltRim} strokeWidth={BOLT.rim} />
        <circle cx={-BOLT.highlight * 0.7} cy={-BOLT.highlight * 0.7} r={BOLT.highlight} fill={colors.surface} fillOpacity={0.85} />
      </g>
    </defs>
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      <path d={layout.ground.mound} fill={`url(#${earthId})`} />
      {layout.ground.pebbles.map((pebble, index) => <ellipse key={index} {...pebble} fill={mixHex(colors.line, colors.strong, MOUND.pebble)} />)}
      <SolidShadow kind="cast" points={layout.ground.cast} />
      <SolidShadow kind="contact" points={layout.ground.contact} />
      {solid(layout.post, metal, metal.left)}
      {solid(layout.cap, metal, metal.left)}
      {layout.boards.map((board) => <g key={board.index}>
        <SolidShadow kind="cast" points={board.shadows.cast} />
        <SolidShadow kind="contact" points={board.shadows.contact} />
      </g>)}
      <path d={layout.ground.collar} fill={`url(#${earthId})`} />
      {layout.boards.map((board) => {
        const tone = tones[board.index], fills = prismFaceFills(tone, theme);
        return <g key={board.index}>
          {solid(board.faces, fills, tone)}
          {board.bolts.map(([x, y], index) => <use key={index} href={`#${boltId}`} x={x} y={y} />)}
          <TextLines textLines={board.title} x={board.titleX} y={board.titleY} anchor="middle" textColor={textOn(tone)} />
          <Pill pill={board.note.pill} x={board.pillX} y={board.noteY} color={tone} variant="solid" />
          <TextLines textLines={board.note.description} x={board.noteX} y={board.noteY + board.note.pill.height + NOTE.pillGap} anchor={board.anchor} textColor={colors.body} />
        </g>;
      })}
    </g>
  </g>;
}
