import React from "react";
import {
  englishLabels,
  Connector, SolidShadow, StyleSolid, TYPE_SCALE, TextLines, amountFormatter, boxFaces, contactShadow, evenCeil, extrusionFaces, measureLines, mixHex, paletteColor,
  prismFaceFills, roundCoordinate, scopedId, shareTexts, styleGeometry, sumAmounts, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The sorter is seen from its front, above: depth (v, toward the viewer) squashes by squash and each unit of depth
// toward the back moves shear px right, so the base's front runs straight across the page and its right end shows.
const VIEW = Object.freeze({ squash: 0.5, shear: 0.3 });
// A coin: its radius and thickness in floor units, round outlines sampled every step degrees; reeds every reed degrees
// across its visible edge, inset reedInset from its faces, and its raised rim rim of the radius.
const COIN = Object.freeze({ radius: 24, height: 7, step: 9, reed: 10, reedInset: 1.2, rim: 0.8 });
// Each coin sits a fraction of a floor unit off the one below, cycling through these [u, v] shifts, so a stack reads as
// dropped in; shifts never change a coin's height.
const SHIFTS = Object.freeze([[0, 0], [0.9, -0.5], [-0.8, 0.4], [0.5, 0.8], [-0.6, -0.7], [0.7, 0.2], [-0.3, 0.9]]);
// A tube: clearance floor units wider than a coin, headroom coins taller than the tallest stack; glass opacities behind
// and in front of the coins; its highlight and graduation marks span these degrees from the point nearest the viewer
// (positive runs to its left).
const TUBE = Object.freeze({ clearance: 4, headroom: 2, back: 0.4, front: 0.16, shine: 0.55, shineFrom: 34, shineTo: 50, markFrom: -62, markTo: -30, rim: 1.5, seat: 0.1, contact: 2 });
// The counter strip: depth floor units deep, a mark per coin minor px long and every step coins major px long and
// labelled, its text pad px from the strip's sides and top.
const STRIP = Object.freeze({ depth: 8, minor: 4, major: 9, step: 5, pad: 6, contact: 2 });
// Each tube's slot is at least gap floor units wider than the tube; its name wraps at label px, widening to wordCap for
// one long word, with pad px either side.
const SLOT = Object.freeze({ gap: 20, label: 104, wordCap: Infinity, pad: 8 });
// The base: back and front floor units behind and in front of the tubes, its front face padY px above and below the
// tallest text block, gap px between a name and its amount; its contact shadow spreads contact units.
const BASE = Object.freeze({ back: 12, front: 14, padY: 10, gap: 2, contact: 3 });
// How far the sorter accent moves toward the surface for the plastic body, and how far the coin metal mixes in slate.
const PAINT = Object.freeze({ body: 0.72, brass: 0.22, reed: 0.35, rim: 0.3 });

const viewAt = (x, y) => ([u, v, z]) => [roundCoordinate(x + u - v * VIEW.shear), roundCoordinate(y + v * VIEW.squash - z)];
// The floor angle whose outward normal points at the viewer (the view's floor direction is [shear, 1]), in degrees.
const FRONT = (Math.atan2(1, VIEW.shear) * 180) / Math.PI;
const span = (from, to) => Array.from({ length: Math.round((to - from) / COIN.step) + 1 }, (_, index) => from + index * COIN.step);
const floorAt = ([u, v], radius, offset) => {
  const angle = ((FRONT + offset) * Math.PI) / 180;
  return [u + radius * Math.cos(angle), v + radius * Math.sin(angle)];
};
const ring = (project, centre, radius, z, offsets) => offsets.map((offset) => project([...floorAt(centre, radius, offset), z]));
const FULL = span(0, 360 - COIN.step);
const FRONT_HALF = span(-90, 90);
const BACK_HALF = span(90, 270);

const PROTOTYPE_VIEW = viewAt(0, 0);
const COIN_SHAPE = Object.freeze({
  faces: extrusionFaces(PROTOTYPE_VIEW, [FULL.map((offset) => floorAt([0, 0], COIN.radius, offset))], 0, COIN.height),
  reeds: Array.from({ length: Math.floor(180 / COIN.reed) - 1 }, (_, index) => (index + 1) * COIN.reed - 90).map((offset) => [COIN.reedInset, COIN.height - COIN.reedInset].map((z) => PROTOTYPE_VIEW([...floorAt([0, 0], COIN.radius, offset), z]))),
  rim: ring(PROTOTYPE_VIEW, [0, 0], COIN.radius * COIN.rim, COIN.height, FULL),
});

// A cut coin keeps fraction of its disc, centred on the back so both cut faces turn toward the viewer.
function cutCoinRing(centre, fraction) {
  const half = 180 * fraction;
  const arc = [180 - half, ...span(-180, 180).map((offset) => 180 + offset).filter((offset) => offset > 180 - half && offset < 180 + half), 180 + half];
  return [centre, ...arc.map((offset) => floorAt(centre, COIN.radius, offset))];
}

export function layoutCoinSorter({ prefix, suffix, unitValue, parts }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const values = parts.map((part) => part.value);
  const total = sumAmounts(values), shares = shareTexts(values, localize.language);
  const tallest = Math.max(...parts.map((part) => part.coins));
  const levels = tallest + TUBE.headroom;
  const majors = Array.from({ length: Math.floor(levels / STRIP.step) }, (_, index) => (index + 1) * STRIP.step);
  const majorAmounts = majors.map((count) => sumAmounts(Array.from({ length: count }, () => unitValue)));
  const format = amountFormatter([unitValue, total, ...values, ...majorAmounts], { prefix, suffix }, localize.language);

  const T = COIN.height, tubeRadius = COIN.radius + TUBE.clearance;
  const majorTexts = majorAmounts.map((amount) => measureLines([format(amount)], { style: TYPE_SCALE.small, measureText }));
  const markHeight = Math.max(...majorTexts.map((text) => text.height));
  const tubeHeight = evenCeil(Math.max(levels * T, majors.at(-1) * T + markHeight / 2 + STRIP.pad));
  const stripWidth = evenCeil(Math.max(...majorTexts.map((text) => text.width)) + STRIP.major + 3 * STRIP.pad);

  const unitText = measureLines([localize("1 coin = {0}", [format(unitValue)])], { style: TYPE_SCALE.smallStrong, measureText });
  const totalText = measureLines([localize("Total {0}", [format(total)])], { style: TYPE_SCALE.small, measureText });
  const labels = parts.map((part, index) => ({
    name: wrapLines(part.label, { style: TYPE_SCALE.smallStrong, maxWidth: SLOT.label, wordCap: SLOT.wordCap, measureText }),
    detail: measureLines([`${format(part.value)} · ${shares[index]}`], { style: TYPE_SCALE.small, measureText }),
  }));
  const slotWidth = evenCeil(Math.max(2 * tubeRadius + SLOT.gap, ...labels.map((label) => Math.max(label.name.width, label.detail.width) + 2 * SLOT.pad)));
  const keyWidth = evenCeil(Math.max(stripWidth, unitText.width, totalText.width) + 2 * SLOT.pad);
  const blockHeight = Math.max(unitText.height + BASE.gap + totalText.height, ...labels.map((label) => label.name.height + BASE.gap + label.detail.height));
  const apronHeight = evenCeil(blockHeight + 2 * BASE.padY);
  const baseWidth = keyWidth + parts.length * slotWidth;
  const tubeV = BASE.back + tubeRadius;
  const depth = evenCeil(tubeV + tubeRadius + BASE.front);
  const stripFront = tubeV + COIN.radius, stripLeft = (keyWidth - stripWidth) / 2;

  const build = (project) => {
    const footprint = [[0, 0], [baseWidth, 0], [baseWidth, depth], [0, depth]];
    const base = boxFaces(project, [0, 0, -apronHeight], [baseWidth, depth, apronHeight]);
    const baseShadow = contactShadow(project, footprint, -apronHeight, BASE.contact);
    const stripFootprint = [[stripLeft, stripFront - STRIP.depth], [stripLeft + stripWidth, stripFront - STRIP.depth], [stripLeft + stripWidth, stripFront], [stripLeft, stripFront]];
    const strip = boxFaces(project, [stripLeft, stripFront - STRIP.depth, 0], [stripWidth, STRIP.depth, tubeHeight]);
    const stripShadow = contactShadow(project, stripFootprint, 0, STRIP.contact);
    const stripMarks = Array.from({ length: levels }, (_, index) => {
      const count = index + 1, [right, y] = project([stripLeft + stripWidth, stripFront, count * T]);
      const major = majors.indexOf(count);
      return { count, right, y, length: major < 0 ? STRIP.minor : STRIP.major, text: major < 0 ? null : majorTexts[major] };
    });
    const tubes = parts.map((part, index) => {
      const centre = [keyWidth + slotWidth * (index + 0.5), tubeV];
      const shift = (level) => SHIFTS[(level + index * 3) % SHIFTS.length];
      const coins = Array.from({ length: part.whole }, (_, level) => {
        const [du, dv] = shift(level);
        return project([centre[0] + du, centre[1] + dv, level * T]);
      });
      const cut = part.fraction > 0 && (() => {
        const [du, dv] = shift(part.whole);
        return extrusionFaces(project, [cutCoinRing([centre[0] + du, centre[1] + dv], part.fraction)], part.whole * T, T);
      })();
      const frontAt = (z) => ring(project, centre, tubeRadius, z, FRONT_HALF);
      const [labelX, labelTop] = project([centre[0], depth, 0]);
      return {
        index, coins, cut,
        seat: ring(project, centre, tubeRadius, 0, FULL),
        contact: contactShadow(project, FULL.map((offset) => floorAt(centre, tubeRadius, offset)), 0, TUBE.contact),
        silhouette: [...frontAt(0), ...ring(project, centre, tubeRadius, tubeHeight, BACK_HALF)],
        backRim: ring(project, centre, tubeRadius, tubeHeight, BACK_HALF),
        frontWall: [...frontAt(0), ...frontAt(tubeHeight).reverse()],
        frontRim: frontAt(tubeHeight), frontFloor: frontAt(0),
        sides: [-90, 90].map((offset) => [0, tubeHeight].map((z) => project([...floorAt(centre, tubeRadius, offset), z]))),
        shine: [...ring(project, centre, tubeRadius, T, span(TUBE.shineFrom, TUBE.shineTo)), ...ring(project, centre, tubeRadius, tubeHeight - T, span(TUBE.shineFrom, TUBE.shineTo)).reverse()],
        marks: majors.map((count) => ring(project, centre, tubeRadius, count * T, span(TUBE.markFrom, TUBE.markTo))),
        label: { ...labels[index], x: labelX, y: labelTop + BASE.padY },
      };
    });
    const [keyX, keyTop] = project([keyWidth / 2, depth, 0]);
    const [dividerX] = project([keyWidth, depth, 0]);
    return {
      base, baseShadow, strip, stripShadow, stripMarks, tubes,
      key: { unit: unitText, total: totalText, x: keyX, y: keyTop + BASE.padY },
      divider: { x: dividerX, top: keyTop, bottom: keyTop + apronHeight },
    };
  };

  const draft = build(PROTOTYPE_VIEW);
  const points = [draft.base.top, draft.base.left, draft.base.right, draft.baseShadow, draft.strip.top, ...draft.tubes.map((tube) => tube.silhouette)].flat();
  const minX = Math.min(...points.map(([x]) => x)), maxX = Math.max(...points.map(([x]) => x));
  const minY = Math.min(...points.map(([, y]) => y)), maxY = Math.max(...points.map(([, y]) => y));
  return { width: evenCeil(maxX - minX + 2 * padding), height: evenCeil(maxY - minY + 2 * padding), ...build(viewAt(padding - minX, padding - minY)) };
}

const pointList = (points) => points.map((point) => point.join(",")).join(" ");

function CoinShape({ brass, treatment }) {
  const theme = useTheme(), fills = prismFaceFills(brass, theme), slate = paletteColor("slate");
  return <g>
    <StyleSolid faces={COIN_SHAPE.faces} color={brass} treatment={treatment} />
    {COIN_SHAPE.reeds.map(([from, to], index) => <line key={index} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={mixHex(fills.right, slate, PAINT.reed)} strokeWidth={1} />)}
    <polygon points={pointList(COIN_SHAPE.rim)} fill="none" stroke={mixHex(fills.top, slate, PAINT.rim)} strokeWidth={1} />
  </g>;
}

function StripMarks({ marks }) {
  const { colors } = useTheme();
  return <g>
    {marks.map((mark) => <g key={mark.count}>
      <Connector x1={mark.right - mark.length} y1={mark.y} x2={mark.right} y2={mark.y} lineWidth={1} color={colors.muted} />
      {mark.text && <TextLines textLines={mark.text} x={mark.right - STRIP.major - STRIP.pad} y={roundCoordinate(mark.y - mark.text.height / 2)} anchor="end" textColor={colors.body} />}
    </g>)}
  </g>;
}

// The unit and total under the strip, then each part's name, amount and share under its tube, on the base's front.
function ApronLabels({ keyBlock, tubes, divider }) {
  const { colors } = useTheme();
  return <g>
    <Connector x1={divider.x} y1={divider.top} x2={divider.x} y2={divider.bottom} lineWidth={1} />
    <TextLines textLines={keyBlock.unit} x={keyBlock.x} y={keyBlock.y} anchor="middle" textColor={colors.strong} />
    <TextLines textLines={keyBlock.total} x={keyBlock.x} y={keyBlock.y + keyBlock.unit.height + BASE.gap} anchor="middle" textColor={colors.body} />
    {tubes.map(({ index, label }) => <g key={index}>
      <TextLines textLines={label.name} x={label.x} y={label.y} anchor="middle" textColor={colors.strong} />
      <TextLines textLines={label.detail} x={label.x} y={label.y + label.name.height + BASE.gap} anchor="middle" textColor={colors.body} />
    </g>)}
  </g>;
}

function Tube({ tube, coinHref, brass, body, treatment }) {
  const { colors } = useTheme();
  const glass = { fill: colors.surface, stroke: "none" };
  return <g>
    <polygon points={pointList(tube.seat)} fill={mixHex(body, colors.strong, TUBE.seat)} />
    <polygon points={pointList(tube.silhouette)} {...glass} fillOpacity={TUBE.back} />
    <polyline points={pointList(tube.backRim)} fill="none" stroke={colors.line} strokeWidth={TUBE.rim} />
    {tube.coins.map((at, level) => <use key={level} href={coinHref} x={at[0]} y={at[1]} />)}
    {tube.cut && <StyleSolid faces={tube.cut} color={brass} treatment={treatment} />}
    <polygon points={pointList(tube.frontWall)} {...glass} fillOpacity={TUBE.front} />
    <polygon points={pointList(tube.shine)} {...glass} fillOpacity={TUBE.shine} />
    {tube.marks.map((points, index) => <polyline key={index} points={pointList(points)} fill="none" stroke={colors.muted} strokeWidth={1.2} strokeLinecap="round" />)}
    {tube.sides.map(([from, to], index) => <Connector key={index} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} lineWidth={TUBE.rim} />)}
    <polyline points={pointList(tube.frontFloor)} fill="none" stroke={colors.line} strokeWidth={TUBE.rim} />
    <polyline points={pointList(tube.frontRim)} fill="none" stroke={colors.line} strokeWidth={TUBE.rim} />
  </g>;
}

export function CoinSorterBody({ layout, options }) {
  const { colors } = useTheme();
  const body = mixHex(options.accent ?? colors.accent, colors.surface, PAINT.body);
  const brass = mixHex(paletteColor("amber"), paletteColor("slate"), PAINT.brass);
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const coinId = scopedId("sorter-coin", [brass, COIN.radius, COIN.height, colors.surface]);
  return <g>
    <defs><g id={coinId}><CoinShape brass={brass} treatment={treatment} /></g></defs>
    <SolidShadow kind="contact" points={layout.baseShadow} />
    <StyleSolid faces={layout.base} color={body} treatment={treatment} labels={{ left: <ApronLabels keyBlock={layout.key} tubes={layout.tubes} divider={layout.divider} /> }} />
    {layout.tubes.map((tube) => <SolidShadow key={tube.index} kind="contact" points={tube.contact} />)}
    <SolidShadow kind="contact" points={layout.stripShadow} />
    <StyleSolid faces={layout.strip} color={body} treatment={treatment} labels={{ left: <StripMarks marks={layout.stripMarks} /> }} />
    {layout.tubes.map((tube) => <Tube key={tube.index} tube={tube} coinHref={`#${coinId}`} brass={brass} body={body} treatment={treatment} />)}
  </g>;
}
