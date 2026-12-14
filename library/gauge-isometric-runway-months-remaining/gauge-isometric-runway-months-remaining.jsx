import React from "react";
import {
  Connector, Pill, SolidShadow, StyleSolid, Surface, TYPE_SCALE, TextLines, boxFaces, castShadow, contactShadow, contrastRatio, evenCeil, flatFaceTransform,
  isometricProjection, measureLines, measurePill, mixHex, prismFaceFills, roundCoordinate, styleGeometry, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// One floor unit is one pixel of a marking painted on the runway, so the projection's horizontal step is cos 30 degrees.
const UNIT = Object.freeze({ x: 0.866, z: 1 });
// The runway: the least length of one period's segment, the room a painted period name keeps inside its segment, the
// strip's width and thickness, and how far its paint is mixed from the ink toward the surface.
const RUNWAY = Object.freeze({ segment: 46, namePadding: 7, width: 104, thickness: 9, paint: 0 });
// Painted markings, in floor units: the edge lines' inset and width, the centerline dash's width and the gap it leaves at
// each end of its segment, the threshold bars' length, count and room at each end, and a milestone stripe's width.
const MARK = Object.freeze({ edgeInset: 7, edgeWidth: 2, dashWidth: 5, dashGap: 9, threshold: 22, bars: 6, thresholdRoom: 30, stripe: 5, nameInset: 15 });
// The ground slab around the runway: how far it runs past it on each side and its thickness.
const GROUND = Object.freeze({ back: 40, front: 24, side: 26, thickness: 7 });
// The plane over the first period: how high it flies, in pixels, and its size against its 56-unit outline.
const PLANE = Object.freeze({ height: 30, scale: 1.05, outline: "M28 0C28-3 22-4 16-4L6-4L-6-24L-12-24L-4-4L-18-4L-23-11L-27-11L-24 0L-27 11L-23 11L-18 4L-4 4L-12 24L-6 24L6 4L16 4C22 4 28 3 28 0Z" });
// A milestone sign: how far behind the runway its pole stands, clear of the painted names, the heights tried for its pill, and the room
// between two signs.
const SIGN = Object.freeze({ offset: 14, heights: Object.freeze([34, 62, 90, 118]), gap: 6 });
// The board at the far end: how far past the runway it stands, its pole height, its padding, and the room between the
// count and its caption.
const BOARD = Object.freeze({ offset: 44, pole: 78, paddingX: 14, paddingY: 10, gap: 0, maxWidth: 132 });

const boxesMeet = (first, second, gap) => !(first.x + first.width + gap <= second.x || second.x + second.width + gap <= first.x || first.y + first.height + gap <= second.y || second.y + second.height + gap <= first.y);

export function layoutRunway({ months, remainingLabel, milestones = [] }, measureText, options) {
  const geometry = styleGeometry(options), pad = geometry.padding;
  const names = months.map((month) => measureLines([month], { style: TYPE_SCALE.eyebrow, measureText }));
  const segment = Math.max(RUNWAY.segment, Math.ceil(Math.max(...names.map((name) => name.width))) + RUNWAY.namePadding * 2);
  const start = MARK.thresholdRoom, length = start * 2 + segment * months.length;
  const count = measureLines([String(months.length)], { style: TYPE_SCALE.display, measureText });
  const caption = wrapLines(remainingLabel, { style: TYPE_SCALE.smallStrong, maxWidth: BOARD.maxWidth, wordCap: Infinity, measureText });
  const board = { width: evenCeil(Math.max(count.width, caption.width) + BOARD.paddingX * 2), height: evenCeil(count.height + BOARD.gap + caption.height + BOARD.paddingY * 2) };
  const pills = milestones.map((milestone) => measurePill(milestone.label, { measureText }));
  const footprint = [[0, 0], [length, 0], [length, RUNWAY.width], [0, RUNWAY.width]];

  const build = (project) => {
    const ground = boxFaces(project, [-GROUND.side, -GROUND.back, -GROUND.thickness], [length + GROUND.side * 2 + BOARD.offset, RUNWAY.width + GROUND.back + GROUND.front, GROUND.thickness]);
    const strip = boxFaces(project, [0, 0, 0], [length, RUNWAY.width, RUNWAY.thickness]);
    const [boardX, boardFoot] = project([length + BOARD.offset, RUNWAY.width / 2, 0]);
    const boardBox = { x: roundCoordinate(boardX - board.width / 2), y: roundCoordinate(boardFoot - BOARD.pole - board.height), width: board.width, height: board.height };
    const taken = [boardBox];
    // Signs are placed from the far end back, each at the lowest height that clears the board and the signs behind it.
    const signs = milestones.map((milestone, index) => ({ milestone, index, at: months.indexOf(milestone.date) })).sort((first, second) => second.at - first.at).map(({ milestone, index, at }) => {
      const [x, foot] = project([start + (at + 0.5) * segment, -SIGN.offset, 0]), pill = pills[index];
      const boxAt = (height) => ({ x: roundCoordinate(x - pill.width / 2), y: roundCoordinate(foot - height - pill.height), width: pill.width, height: pill.height });
      const height = SIGN.heights.find((tried) => !taken.some((other) => boxesMeet(boxAt(tried), other, SIGN.gap))) ?? SIGN.heights.at(-1);
      const box = boxAt(height);
      taken.push(box);
      return { key: milestone.date, pill, x: box.x, y: box.y, pole: { x, y1: foot, y2: box.y + pill.height } };
    });
    return {
      ground, strip,
      cast: castShadow(project, footprint, 0, RUNWAY.thickness), contact: contactShadow(project, footprint, 0, 1.5),
      paintAt: flatFaceTransform(project, [0, 0, RUNWAY.thickness]),
      planeAt: flatFaceTransform(project, [start + segment * 0.5, RUNWAY.width / 2, RUNWAY.thickness + PLANE.height]),
      planeShadowAt: flatFaceTransform(project, [start + segment * 0.5, RUNWAY.width / 2, RUNWAY.thickness]),
      signs,
      board: {
        ...boardBox, poles: [boardX - board.width / 4, boardX + board.width / 4].map(roundCoordinate), foot: boardFoot,
        count: { textLines: count, x: roundCoordinate(boardX), y: boardBox.y + BOARD.paddingY },
        caption: { textLines: caption, x: roundCoordinate(boardX), y: boardBox.y + BOARD.paddingY + count.height + BOARD.gap },
      },
    };
  };

  const draft = build(isometricProjection({ x: 0, y: 0, unitX: UNIT.x, unitZ: UNIT.z }));
  const points = [
    ...Object.values(draft.ground).flat(), ...Object.values(draft.strip).flat(),
    [draft.board.x, draft.board.y], [draft.board.x + draft.board.width, draft.board.foot],
    ...draft.signs.flatMap((sign) => [[sign.x, sign.y], [sign.x + sign.pill.width, sign.pole.y1]]),
  ];
  const minX = Math.min(...points.map(([x]) => x)), minY = Math.min(...points.map(([, y]) => y)) - PLANE.height;
  const maxX = Math.max(...points.map(([x]) => x)), maxY = Math.max(...points.map(([, y]) => y));
  return {
    width: evenCeil(maxX - minX + pad * 2),
    height: evenCeil(maxY - minY + pad * 2),
    length, segment, start,
    names: names.map((textLines, index) => ({ textLines, x: start + (index + 0.5) * segment })),
    stripes: milestones.map((milestone) => start + (months.indexOf(milestone.date) + 0.5) * segment),
    ...build(isometricProjection({ x: roundCoordinate(pad - minX), y: roundCoordinate(pad - minY), unitX: UNIT.x, unitZ: UNIT.z })),
  };
}

// Everything painted on the runway's top, in floor units from its back-left corner: edge lines, threshold bars at both
// ends, one centerline dash and one painted name per period, and a stripe across the strip at each milestone, in the
// ink that reads on the strip's lit top.
function Paint({ layout, accent, ink }) {
  const bar = (RUNWAY.width - MARK.edgeInset * 2 - 8) / (MARK.bars * 2 - 1), middle = RUNWAY.width / 2;
  const thresholds = [4, layout.length - 4 - MARK.threshold].flatMap((x) => Array.from({ length: MARK.bars }, (_, index) => ({ x, y: MARK.edgeInset + 4 + index * bar * 2 })));
  return <g className="runway-paint">
    {[MARK.edgeInset, RUNWAY.width - MARK.edgeInset - MARK.edgeWidth].map((y) => <rect key={y} x={2} y={y} width={layout.length - 4} height={MARK.edgeWidth} fill={ink} />)}
    {thresholds.map((mark, index) => <rect key={index} x={mark.x} y={roundCoordinate(mark.y)} width={MARK.threshold} height={roundCoordinate(bar)} fill={ink} />)}
    {layout.stripes.map((x) => <rect key={x} x={x - MARK.stripe / 2} y={MARK.edgeInset + MARK.edgeWidth} width={MARK.stripe} height={RUNWAY.width - (MARK.edgeInset + MARK.edgeWidth) * 2} fill={accent} />)}
    {layout.names.map((name, index) => <g key={index}>
      <rect x={roundCoordinate(name.x - layout.segment / 2 + MARK.dashGap)} y={middle - MARK.dashWidth / 2} width={layout.segment - MARK.dashGap * 2} height={MARK.dashWidth} fill={ink} />
      <TextLines textLines={name.textLines} x={name.x} y={RUNWAY.width - MARK.nameInset - name.textLines.height} anchor="middle" textColor={ink} />
    </g>)}
  </g>;
}

export function RunwayBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const tarmac = mixHex(theme.colors.strong, theme.colors.surface, RUNWAY.paint), top = prismFaceFills(tarmac, theme).top;
  // Runway paint is the theme's lightest ink wherever it reads on the strip, as on a real runway.
  const ink = [theme.colors.surface, theme.colors.strong].find((color) => contrastRatio(color, top) >= 4.5) ?? theme.colors.contrast;
  const scale = `scale(${PLANE.scale})`;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} lift={false} finish="flat" />
    <StyleSolid faces={layout.ground} color={theme.colors.edge} treatment={paint} />
    <SolidShadow kind="cast" points={layout.cast} />
    <SolidShadow kind="contact" points={layout.contact} />
    <StyleSolid faces={layout.strip} color={tarmac} treatment={paint} labels={{ top: <g transform={layout.paintAt}><Paint layout={layout} accent={accent} ink={ink} /></g> }} />
    <path className="runway-plane-shadow" d={PLANE.outline} transform={`${layout.planeShadowAt} ${scale}`} fill={theme.colors.strong} fillOpacity={0.22} />
    <path className="runway-plane" d={PLANE.outline} transform={`${layout.planeAt} ${scale}`} fill={theme.colors.surface} stroke={accent} strokeWidth={2.5} strokeLinejoin="round" />
    {layout.signs.map((sign) => <g key={sign.key} className="runway-sign">
      <Connector x1={sign.pole.x} y1={sign.pole.y1} x2={sign.pole.x} y2={sign.pole.y2} lineWidth={1.5} color={theme.colors.muted} />
      <Pill pill={sign.pill} x={sign.x} y={sign.y} color={accent} variant="solid" backdrop={theme.colors.soft} />
    </g>)}
    <g className="runway-board">
      {layout.board.poles.map((x) => <Connector key={x} x1={x} y1={layout.board.foot} x2={x} y2={layout.board.y + layout.board.height} lineWidth={2} color={theme.colors.muted} />)}
      <Surface x={layout.board.x} y={layout.board.y} width={layout.board.width} height={layout.board.height} radius={8} fill={theme.colors.surface} border={theme.colors.edge} lift={false} />
      <TextLines textLines={layout.board.count.textLines} x={layout.board.count.x} y={layout.board.count.y} anchor="middle" textColor={theme.colors.strong} />
      <TextLines textLines={layout.board.caption.textLines} x={layout.board.caption.x} y={layout.board.caption.y} anchor="middle" textColor={theme.colors.muted} />
    </g>
  </g>;
}
