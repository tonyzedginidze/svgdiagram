import React from "react";
import {
  BADGE_SIZES, Badge, Connector, Marker, Surface, TYPE_SCALE, TextLines, accentShade, accentTint, evenCeil, markerExtent, mixHex, paletteColor, roundCoordinate,
  scopedId, seriesColors, smoothPath, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// A petal is a pointed blade of length px, sampled samples times along a centerline whose heading starts at bendBase of
// its angle from vertical and curls bendRange of it back toward vertical by the tip. Its half-width follows
// sin(pi * t^widest)^fullness, so it is widest a little below the middle and pointed at both ends. The petals of one
// flower share length, grown by grow px from length until every badge clears its neighbours; width starts at width of
// the length and narrows by narrow until it fits, never below minWidth. Outer petals are foreshortened by up to
// foreshorten of the length.
const PETAL = Object.freeze({ length: 250, maxLength: 440, grow: 10, width: 0.56, minWidth: 0.22, narrow: 0.02, foreshorten: 0.2, samples: 28, widest: 1.1, fullness: 0.75, bendBase: 1.1, bendRange: 0.22, outline: 1 });
// Degrees either side of vertical that the outermost petals fan to, by petal count.
const SPREAD = Object.freeze({ 3: 46, 4: 60, 5: 68, 6: 74, 7: 78 });
// Each petal holds its badge at along of its length, inset px inside its edges and clear px from any petal in front.
const BADGE = Object.freeze({ size: "md", along: 0.6, inset: 5, clear: 6 });
// One light from the upper left along direction: a petal darkens toward ink by base at its root and lightens toward
// light by tip at its point; the half turned away from the light takes ink at shade opacity; the vein is light at vein
// opacity from veinFrom to veinTo of the length; a petal casts a flat shadow offset by shadowX, shadowY onto what is behind.
const LIGHT = Object.freeze({ direction: [-0.6, -0.8], base: 0.24, tip: 0.4, shade: 0.12, vein: 0.5, veinWidth: 1.5, veinFrom: 0.14, veinTo: 0.86, shadowX: 3, shadowY: 4, shadow: 0.08 });
// The cup of sepals in front of the petal roots, each with its angle in degrees and its length and width as shares of
// the petal length, rooted drop px below the petals.
const SEPALS = Object.freeze({ drop: 8, leaves: Object.freeze([{ angle: -58, length: 0.36, width: 0.24 }, { angle: 58, length: 0.36, width: 0.24 }, { angle: 0, length: 0.3, width: 0.3 }]) });
// The water is an ellipse drop px below the roots, reach of the flower's half-width wide and squash of that tall, with
// ripples at shares of it. The lily pad floats at padX of the petal length right of the roots, padRx by padRy of it,
// with a notch of notch radians facing the flower and veins reaching vein of the way to its rim.
const WATER = Object.freeze({ drop: 14, reach: 1.04, squash: 0.11, ripples: Object.freeze([0.5, 0.74]), ripple: 1.2, padX: 0.72, padY: 0.35, padRx: 0.3, padRy: 0.075, notch: 0.42, vein: 0.8 });
// Labels sit in a column on each side gap px past the flower; a leader runs from the petal tip to a knee px past the
// flower, then straight along the title line to textGap px from the text.
const LINK = Object.freeze({ text: 200, wordCap: 320, gap: 40, knee: 14, textGap: 8, rowGap: 16, titleGap: 3, line: 1.5, marker: "sm" });

const radians = (degrees) => degrees * Math.PI / 180;

function bladeShape({ angle, length, width, root = [0, 0] }) {
  const step = length / PETAL.samples;
  const centerline = [root];
  const headings = [];
  for (let index = 0; index <= PETAL.samples; index += 1) {
    const heading = angle * (PETAL.bendBase - PETAL.bendRange * index / PETAL.samples);
    headings.push(heading);
    if (index < PETAL.samples) {
      const [x, y] = centerline[index];
      centerline.push([x + Math.sin(heading) * step, y - Math.cos(heading) * step]);
    }
  }
  const halfWidth = (t) => width / 2 * Math.sin(Math.PI * Math.min(1, Math.max(0, t)) ** PETAL.widest) ** PETAL.fullness;
  const side = (sign) => centerline.map(([x, y], index) => {
    const reach = sign * halfWidth(index / PETAL.samples);
    return [x + Math.cos(headings[index]) * reach, y + Math.sin(headings[index]) * reach];
  });
  const at = (t) => {
    const scaled = t * PETAL.samples, index = Math.min(PETAL.samples - 1, Math.floor(scaled)), share = scaled - index;
    const [a, b] = [centerline[index], centerline[index + 1]];
    return [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share];
  };
  // How far a point lies outside the blade: its distance from the centerline less the half-width there.
  const clearance = ([px, py]) => Math.min(...centerline.map(([x, y], index) => Math.hypot(px - x, py - y) - halfWidth(index / PETAL.samples)));
  const midHeading = headings[Math.round(PETAL.samples / 2)];
  const rightLit = Math.cos(midHeading) * LIGHT.direction[0] + Math.sin(midHeading) * LIGHT.direction[1] > 0;
  return { centerline, left: side(-1), right: side(1), halfWidth, at, clearance, rightLit, tip: centerline.at(-1), root };
}

function placePetals(count, length, width) {
  const spread = radians(SPREAD[count]);
  return Array.from({ length: count }, (_, index) => {
    const angle = -spread + (2 * spread * index) / (count - 1);
    const outward = Math.abs(angle) / spread;
    const shape = bladeShape({ angle, length: length * (1 - PETAL.foreshorten * outward ** 2), width });
    return { index, angle, shape, badge: shape.at(BADGE.along) };
  });
}

// Back petals first: the upright middle stands behind, the outer petals lie in front, left before right at one depth.
function paintOrder(petals) {
  return [...petals].sort((a, b) => Math.abs(a.angle) - Math.abs(b.angle) || a.angle - b.angle).map((petal) => petal.index);
}

function petalsFit(petals, order, badgeRadius, markerReach) {
  return order.every((index, depth) => {
    const petal = petals[index];
    if (petal.shape.halfWidth(BADGE.along) < badgeRadius + BADGE.inset) return false;
    return order.slice(depth + 1).every((front) => petals[front].shape.clearance(petal.badge) >= badgeRadius + BADGE.clear
      && petals[front].shape.clearance(petal.shape.tip) >= markerReach);
  });
}

function solvePetals(count, badgeRadius, markerReach) {
  for (let length = PETAL.length; length <= PETAL.maxLength; length += PETAL.grow) {
    for (let share = PETAL.width; share >= PETAL.minWidth; share -= PETAL.narrow) {
      const petals = placePetals(count, length, length * share);
      const order = paintOrder(petals);
      if (petalsFit(petals, order, badgeRadius, markerReach)) return { petals, order, length };
    }
  }
  throw new Error(`Lotus cannot hold ${count} petal badges`);
}

const outlineOf = (shape) => [...shape.left, ...shape.right.slice(0, -1).reverse()];

export function layoutLotus({ pillars }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[BADGE.size].badgeSize, badgeRadius = badgeSize / 2, markerReach = markerExtent(LINK.marker);
  const { petals, order, length } = solvePetals(pillars.length, badgeRadius, markerReach);
  const sepals = SEPALS.leaves.map((leaf) => bladeShape({ angle: radians(leaf.angle), length: length * leaf.length, width: length * leaf.width, root: [0, SEPALS.drop] }));

  const flowerPoints = petals.flatMap((petal) => outlineOf(petal.shape));
  const flowerLeft = Math.min(...flowerPoints.map(([x]) => x)), flowerRight = Math.max(...flowerPoints.map(([x]) => x));
  const water = { cy: WATER.drop, rx: Math.max(-flowerLeft, flowerRight) * WATER.reach };
  water.ry = water.rx * WATER.squash;
  const pad = { cx: length * WATER.padX, cy: WATER.drop + water.ry * WATER.padY, rx: length * WATER.padRx, ry: length * WATER.padRy };

  const blocks = pillars.map((pillar) => {
    const title = wrapLines(pillar.title, { style: style.title, maxWidth: LINK.text, wordCap: LINK.wordCap, measureText });
    const description = wrapLines(pillar.description, { style: TYPE_SCALE.small, maxWidth: LINK.text, wordCap: LINK.wordCap, measureText });
    return { title, description, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + LINK.titleGap + description.height, lead: title.style.lineSpacing / 2 };
  });
  const sideOf = (petal) => (petal.angle <= 0 ? -1 : 1);
  const illustrationLeft = Math.min(flowerLeft, -water.rx);
  const illustrationRight = Math.max(flowerRight, water.rx, pad.cx + pad.rx);
  const illustrationEdge = (side) => side < 0 ? illustrationLeft : illustrationRight;
  const top = Math.min(...flowerPoints.map(([, y]) => y));
  const links = [-1, 1].flatMap((side) => {
    const members = petals.filter((petal) => sideOf(petal) === side);
    const tops = spreadLabels(members.map((petal) => ({ center: petal.shape.tip[1] - blocks[petal.index].lead + blocks[petal.index].height / 2, height: blocks[petal.index].height })), { top: top - blocks[members[0].index].height, gap: LINK.rowGap });
    return members.map((petal, position) => {
      const block = blocks[petal.index], titleY = tops[position], lineY = titleY + block.lead;
      const textX = illustrationEdge(side) + side * LINK.gap;
      return {
        index: petal.index, side, block, titleY, textX, anchor: side < 0 ? "end" : "start",
        points: [petal.shape.tip, [illustrationEdge(side) + side * LINK.knee, lineY], [textX - side * LINK.textGap, lineY]],
        extent: textX + side * block.width,
      };
    });
  });

  const shadowed = flowerPoints.map(([x, y]) => [x + LIGHT.shadowX, y + LIGHT.shadowY]);
  const minX = Math.min(...links.map((link) => link.extent), -water.rx, flowerLeft);
  const maxX = Math.max(...links.map((link) => link.extent), water.rx, pad.cx + pad.rx, ...shadowed.map(([x]) => x));
  const minY = Math.min(top - markerReach, ...links.map((link) => link.titleY));
  const maxY = Math.max(water.cy + water.ry, pad.cy + pad.ry, ...links.map((link) => link.titleY + link.block.height), ...shadowed.map(([, y]) => y), ...sepals.flatMap((sepal) => outlineOf(sepal).map(([, y]) => y)));
  const dx = padding - minX, dy = padding - minY;
  const move = ([x, y]) => [roundCoordinate(x + dx), roundCoordinate(y + dy)];
  const blade = (shape) => {
    const outline = outlineOf(shape).map(move), center = shape.centerline.map(move);
    const shadeSide = (shape.rightLit ? shape.left : shape.right).map(move);
    const veinFrom = Math.round(LIGHT.veinFrom * PETAL.samples), veinTo = Math.round(LIGHT.veinTo * PETAL.samples);
    return {
      outline: `${smoothPath(outline)}Z`,
      shade: `${smoothPath([...center, ...shadeSide.slice(0, -1).reverse()])}Z`,
      vein: smoothPath(center.slice(veinFrom, veinTo + 1)),
      root: move(shape.root), tip: move(shape.tip),
    };
  };
  const padCenter = move([pad.cx, pad.cy]);
  const padEdge = (angle, share = 1) => [roundCoordinate(padCenter[0] + Math.cos(angle) * pad.rx * share), roundCoordinate(padCenter[1] + Math.sin(angle) * pad.ry * share)];
  const [notchStart, notchEnd] = [Math.PI - WATER.notch / 2, Math.PI + WATER.notch / 2].map((angle) => padEdge(angle));
  return {
    width: evenCeil(maxX + dx + padding), height: evenCeil(maxY + dy + padding),
    petals: petals.map((petal) => ({ index: petal.index, ...blade(petal.shape), badgeX: roundCoordinate(petal.badge[0] + dx - badgeRadius), badgeY: roundCoordinate(petal.badge[1] + dy - badgeRadius) })),
    order, sepals: sepals.map(blade),
    water: { cx: roundCoordinate(dx), cy: roundCoordinate(water.cy + dy), rx: roundCoordinate(water.rx), ry: roundCoordinate(water.ry) },
    pad: `M${padCenter.join(" ")}L${notchStart.join(" ")}A${roundCoordinate(pad.rx)} ${roundCoordinate(pad.ry)} 0 1 0 ${notchEnd.join(" ")}Z`,
    padVeins: [-2.2, -1.1, 0, 1.1, 2.2].map((angle) => [padCenter, padEdge(angle, WATER.vein)]),
    links: links.map((link) => ({ ...link, points: link.points.map(move), titleY: roundCoordinate(link.titleY + dy), textX: roundCoordinate(link.textX + dx) })),
    icons: pillars.map((pillar) => pillar.icon),
  };
}

function Blade({ blade, tone, dark, ink, light }) {
  const gradient = scopedId("lotus-blade", [tone, ...blade.root, ...blade.tip]);
  return <g>
    {!dark && <defs>
      <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1={blade.root[0]} y1={blade.root[1]} x2={blade.tip[0]} y2={blade.tip[1]}>
        <stop offset="0" stopColor={mixHex(tone, ink, LIGHT.base)} />
        <stop offset="0.45" stopColor={tone} />
        <stop offset="1" stopColor={mixHex(tone, light, LIGHT.tip)} />
      </linearGradient>
    </defs>}
    {!dark && <path d={blade.outline} transform={`translate(${LIGHT.shadowX} ${LIGHT.shadowY})`} fill={ink} fillOpacity={LIGHT.shadow} />}
    <path d={blade.outline} fill={dark ? tone : `url(#${gradient})`} />
    <path d={blade.shade} fill={ink} fillOpacity={LIGHT.shade} />
    <path d={blade.vein} fill="none" stroke={light} strokeOpacity={LIGHT.vein} strokeWidth={LIGHT.veinWidth} strokeLinecap="round" />
    <path d={blade.outline} fill="none" stroke={mixHex(tone, ink, 0.3)} strokeWidth={PETAL.outline} strokeLinejoin="round" />
  </g>;
}

export function LotusBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong, light = dark ? colors.strong : colors.surface;
  const tones = seriesColors(layout.petals.length, { palette: options.palette || colors.palette, theme });
  const leaf = mixHex(paletteColor("emerald"), colors.muted, 0.3);
  const waterTone = paletteColor("cyan"), waterFill = accentTint(waterTone, theme);
  const { water } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <ellipse cx={water.cx} cy={water.cy} rx={water.rx} ry={water.ry} fill={waterFill} stroke={mixHex(waterFill, waterTone, 0.35)} strokeWidth={1} />
    {WATER.ripples.map((share) => <ellipse key={share} cx={water.cx} cy={water.cy} rx={roundCoordinate(water.rx * share)} ry={roundCoordinate(water.ry * share)} fill="none" stroke={mixHex(waterFill, waterTone, 0.3)} strokeWidth={WATER.ripple} />)}
    <path d={layout.pad} fill={leaf} stroke={mixHex(leaf, ink, 0.3)} strokeWidth={1} strokeLinejoin="round" />
    {layout.padVeins.map(([from, to], index) => <path key={index} d={`M${from.join(" ")}L${to.join(" ")}`} stroke={mixHex(leaf, light, 0.35)} strokeWidth={1} strokeLinecap="round" />)}
    {layout.links.flatMap((link) => link.points.slice(1).map((end, segment) => {
      const start = link.points[segment];
      return <Connector key={`${link.index}-${segment}`} x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]} color={tones[link.index]} lineWidth={LINK.line} />;
    }))}
    {layout.order.map((index) => {
      const petal = layout.petals[index], tone = tones[index];
      return <g key={index}>
        <Blade blade={petal} tone={tone} dark={dark} ink={ink} light={light} />
        <Badge icon={layout.icons[index]} size={BADGE.size} x={petal.badgeX} y={petal.badgeY} radius="full" color={tone} />
        <Marker x={petal.tip[0]} y={petal.tip[1]} size={LINK.marker} color={tone} />
      </g>;
    })}
    {layout.sepals.map((sepal, index) => <Blade key={index} blade={sepal} tone={leaf} dark={dark} ink={ink} light={light} />)}
    {layout.links.map((link) => {
      const tone = tones[link.index];
      return <g key={link.index}>
        <TextLines textLines={link.block.title} x={link.textX} y={link.titleY} anchor={link.anchor} textColor={accentShade(tone, theme)} />
        <TextLines textLines={link.block.description} x={link.textX} y={roundCoordinate(link.titleY + link.block.title.height + LINK.titleGap)} anchor={link.anchor} textColor={colors.muted} />
      </g>;
    })}
  </g>;
}
