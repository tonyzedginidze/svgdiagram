import React from "react";
import {
  Badge, BADGE_SIZES, Connector, Marker, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, mixHex, paletteColor, roundCoordinate, scopedId, seriesColors, smoothPath,
  styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The envelope: a dome of the starting radius over a taper taper radii tall that pulls in to a mouth of mouth radii, bent
// by taperBend; the radius grows by growth until every badge fits its gore. Seams are meridians foreshortened by sweep
// radians, sampled domeSamples times over the dome and taperSamples times over the taper.
const ENVELOPE = Object.freeze({ radius: 150, growth: 6, maxRadius: 340, taper: 1.16, mouth: 0.2, taperBend: 1.7, sweep: 1.0, domeSamples: 14, taperSamples: 10, seam: 1, outline: 1.5 });
// One light from the upper left at angle radians: a gore face turned toward it lightens past litFrom by up to lift, one
// turned away darkens by up to shade; the lower envelope darkens by depth from depthFrom of its height down.
const LIGHT = Object.freeze({ angle: -0.55, litFrom: 0.74, lift: 0.62, shade: 0.46, depth: 0.26, depthFrom: 0.45 });
// A sheen along the lit flank: it follows the meridian at share of the half-width, from the start to the end of the
// envelope's height, at most width of the half-width across.
const SHEEN = Object.freeze({ share: -0.6, start: 0.1, end: 0.58, width: 0.07, samples: 12, opacity: 0.32 });
// The skirt hangs height radii below the mouth and narrows to narrow of its width; the load ring at the mouth is ring tall.
const SKIRT = Object.freeze({ height: 0.14, narrow: 0.86, ring: 5, darken: 0.18 });
// Ropes drop drop px from the skirt to the basket rim, the inner pair inner of the way in; the burner hangs rise px above
// the rim, coils rings deep.
const RIGGING = Object.freeze({ drop: 50, rope: 1.5, inner: 0.4, basketInner: 0.2 });
const BURNER = Object.freeze({ width: 34, height: 14, rise: 18, radius: 4, coils: 3, strut: 1.5 });
// The basket: its least front width and height, the padded rim and its overhang, how much narrower it stands at its foot,
// the foot's corner, and the room around a goal plate.
const BASKET = Object.freeze({ width: 104, height: 58, rim: 11, overhang: 4, taper: 6, corner: 7, pad: 16, edgeShade: 0.22 });
// The wicker: course height and weaver thickness, the step between stakes, and the width a stake shows where it passes
// over a weaver, every other stake in turn.
const WEAVE = Object.freeze({ course: 8, thickness: 6, step: 12, stake: 5 });
// The goal plate on the basket front: wrap width and word cap, and its padding.
const GOAL = Object.freeze({ maxWidth: 150, wordCap: 250, padX: 10, padY: 6 });
// Each gore holds a badge inset px clear of its seams; a leader runs from it past the silhouette, gap px to the text column.
const LINK = Object.freeze({ badge: "md", inset: 5, gap: 34, textGap: 8, text: 200, wordCap: 330, rowGap: 22, titleGap: 3, line: 1.5, marker: "sm" });

const seamShare = (t) => Math.sin(t * ENVELOPE.sweep) / Math.sin(ENVELOPE.sweep);

function envelopeShape(radius) {
  const taper = radius * ENVELOPE.taper, mouth = radius * ENVELOPE.mouth;
  const halfWidth = (y) => (y <= radius
    ? Math.sqrt(Math.max(0, radius * radius - (radius - y) ** 2))
    : mouth + (radius - mouth) * (1 - ((y - radius) / taper) ** ENVELOPE.taperBend));
  const dome = Array.from({ length: ENVELOPE.domeSamples + 1 }, (_, index) => radius * (1 - Math.cos((index / ENVELOPE.domeSamples) * Math.PI / 2)));
  const lower = Array.from({ length: ENVELOPE.taperSamples }, (_, index) => radius + taper * ((index + 1) / ENVELOPE.taperSamples));
  return { radius, mouth, height: radius + taper, halfWidth, ys: [...dome, ...lower] };
}

function permutations(values) {
  if (values.length <= 1) return [values];
  return values.flatMap((value, index) => permutations([...values.slice(0, index), ...values.slice(index + 1)]).map((rest) => [value, ...rest]));
}

// Places each side's rows on the gores: row r of a side centers on the equator by pitch, and takes the gore depth (0 is
// the outermost) that leaves every badge the most room inside its seams.
function placeBadges(shape, count, sides, pitch, badgeSize) {
  const shares = Array.from({ length: count + 1 }, (_, index) => seamShare(-1 + (2 * index) / count));
  const goreWidth = (position, y) => (shares[position + 1] - shares[position]) * shape.halfWidth(y);
  const room = (position, y) => Math.min(goreWidth(position, y - badgeSize / 2), goreWidth(position, y + badgeSize / 2)) - badgeSize - LINK.inset * 2;
  const rowY = (rows, row) => shape.radius + (row - (rows - 1) / 2) * pitch;
  const placements = sides.map((members, sideIndex) => {
    const position = (depth) => (sideIndex ? count - 1 - depth : depth);
    const depths = members.map((_, row) => members.length - 1 - row);
    const scored = permutations(depths).map((order) => ({ order, room: Math.min(...order.map((depth, row) => room(position(depth), rowY(members.length, row)))) }));
    const best = scored.reduce((winner, candidate) => (candidate.room > winner.room ? candidate : winner));
    return { room: best.room, rows: members.map((index, row) => ({ index, side: sideIndex ? 1 : -1, position: position(best.order[row]), y: rowY(members.length, row) })) };
  });
  return { shares, room: Math.min(...placements.map((placement) => placement.room)), rows: placements.flatMap((placement) => placement.rows) };
}

export function layoutHotAirBalloon({ satellites, goal }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[LINK.badge].badgeSize;
  const blocks = satellites.map((satellite) => {
    const title = wrapLines(satellite.title, { style: style.title, maxWidth: LINK.text, wordCap: LINK.wordCap, measureText });
    const description = wrapLines(satellite.description, { style: TYPE_SCALE.small, maxWidth: LINK.text, wordCap: LINK.wordCap, measureText });
    return { title, description, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + LINK.titleGap + description.height };
  });
  const count = satellites.length, leftCount = Math.ceil(count / 2);
  const sides = [satellites.slice(0, leftCount).map((_, index) => index), satellites.slice(leftCount).map((_, index) => leftCount + index)];
  const pitch = Math.max(badgeSize, ...blocks.map((block) => block.height)) + LINK.rowGap;

  let shape = envelopeShape(ENVELOPE.radius), placed = placeBadges(shape, count, sides, pitch, badgeSize);
  while (placed.room < 0) {
    if (shape.radius >= ENVELOPE.maxRadius) throw new Error(`Hot air balloon gores cannot hold ${count} badges at a ${pitch}px pitch`);
    shape = envelopeShape(shape.radius + ENVELOPE.growth);
    placed = placeBadges(shape, count, sides, pitch, badgeSize);
  }
  const { radius, halfWidth, mouth } = shape;
  const textWidth = Math.max(...blocks.map((block) => block.width));
  const cx = Math.round(padding + textWidth + LINK.gap + radius);
  const point = (x, y) => [roundCoordinate(x), roundCoordinate(y)];
  const seam = (share) => shape.ys.map((y) => point(cx + share * halfWidth(y), y));
  const seams = placed.shares.map(seam);
  const reversed = (points) => smoothPath([...points].reverse()).replace(/^M/, "L");
  const gores = Array.from({ length: count }, (_, position) => {
    const middle = (-1 + (2 * position + 1) / count) * ENVELOPE.sweep;
    const tilt = [-1 + (2 * position) / count, -1 + (2 * position + 2) / count].map((t) => t * ENVELOPE.sweep);
    return { position, path: `${smoothPath(seams[position])}${reversed(seams[position + 1])}Z`, angles: [tilt[0], middle, tilt[1]] };
  });
  const outline = `${smoothPath(seams[0])}${reversed(seams[count])}Z`;
  const sheenEdge = (side) => Array.from({ length: SHEEN.samples + 1 }, (_, index) => {
    const along = index / SHEEN.samples, y = shape.height * (SHEEN.start + (SHEEN.end - SHEEN.start) * along);
    return point(cx + (SHEEN.share + side * SHEEN.width * Math.sin(Math.PI * along) / 2) * halfWidth(y), y);
  });
  const sheen = `${smoothPath(sheenEdge(-1))}${reversed(sheenEdge(1))}Z`;

  const skirtTop = shape.height, skirtBottom = skirtTop + radius * SKIRT.height;
  const skirt = gores.map(({ position }) => {
    const corners = [
      point(cx + placed.shares[position] * mouth, skirtTop), point(cx + placed.shares[position + 1] * mouth, skirtTop),
      point(cx + placed.shares[position + 1] * mouth * SKIRT.narrow, skirtBottom), point(cx + placed.shares[position] * mouth * SKIRT.narrow, skirtBottom),
    ];
    return `M${corners.map((corner) => corner.join(" ")).join("L")}Z`;
  });

  const goalText = goal === undefined ? undefined : wrapLines(goal, { style: TYPE_SCALE.smallStrong, maxWidth: GOAL.maxWidth, wordCap: GOAL.wordCap, measureText });
  const plate = goalText && { width: evenCeil(goalText.width + GOAL.padX * 2), height: evenCeil(goalText.height + GOAL.padY * 2) };
  const basketWidth = evenCeil(Math.max(BASKET.width, plate ? plate.width + BASKET.pad * 2 : 0));
  const basketHeight = evenCeil(Math.max(BASKET.height, plate ? plate.height + BASKET.pad * 2 : 0));
  const rimTop = skirtBottom + RIGGING.drop, wallTop = rimTop + BASKET.rim, floor = wallTop + basketHeight;
  const half = basketWidth / 2, skirtHalf = mouth * SKIRT.narrow;
  const ropes = [-1, 1].flatMap((side) => [[skirtHalf, half - BASKET.overhang], [skirtHalf * RIGGING.inner, half * RIGGING.basketInner]]
    .map(([from, to]) => [point(cx + side * from, skirtBottom), point(cx + side * to, rimTop)]));
  const burnerTop = rimTop - BURNER.rise - BURNER.height;
  const corner = BASKET.corner, footHalf = half - BASKET.taper;
  const wall = `M${cx - half} ${wallTop}H${cx + half}L${cx + footHalf} ${floor - corner}Q${cx + footHalf} ${floor} ${cx + footHalf - corner} ${floor}H${cx - footHalf + corner}Q${cx - footHalf} ${floor} ${cx - footHalf} ${floor - corner}Z`;

  const links = placed.rows.map((row) => {
    const block = blocks[row.index];
    const [left, right] = [placed.shares[row.position], placed.shares[row.position + 1]].map((share) => cx + share * halfWidth(row.y));
    const badgeX = (left + right) / 2;
    const rim = cx + row.side * halfWidth(row.y);
    const textX = cx + row.side * (radius + LINK.gap);
    return {
      ...row, block, anchor: row.side > 0 ? "start" : "end",
      badgeX: roundCoordinate(badgeX - badgeSize / 2), badgeY: roundCoordinate(row.y - badgeSize / 2),
      inner: [roundCoordinate(badgeX + row.side * badgeSize / 2), roundCoordinate(rim)], outer: [roundCoordinate(rim), roundCoordinate(textX - row.side * LINK.textGap)],
      textX: roundCoordinate(textX), titleY: roundCoordinate(row.y - block.height / 2),
    };
  });
  const textReach = cx + radius + LINK.gap + textWidth;
  const top = Math.min(0, ...links.map((link) => link.titleY)), bottom = Math.max(floor, ...links.map((link) => link.titleY + link.block.height));
  const shift = padding - top;
  return {
    width: evenCeil(textReach + padding), height: evenCeil(bottom + shift + padding), shift: roundCoordinate(shift),
    cx, envelopeHeight: shape.height, outline, sheen, gores, skirt, skirtTop, skirtBottom, mouth, ropes, links,
    burner: { x: roundCoordinate(cx - BURNER.width / 2), y: roundCoordinate(burnerTop) },
    basket: { left: cx - half, width: basketWidth, half, rimTop, wallTop, floor, wall, height: basketHeight },
    goal: goalText && { text: goalText, plate, x: roundCoordinate(cx - plate.width / 2), y: roundCoordinate(wallTop + (basketHeight - plate.height) / 2) },
    icons: satellites.map((satellite) => satellite.icon),
    clip: scopedId("balloon-envelope", [cx, radius, count]), weaveClip: scopedId("balloon-basket", [cx, rimTop, basketWidth, basketHeight]),
  };
}

function goreTone(tone, angle, light, ink) {
  const facing = Math.cos(angle - LIGHT.angle);
  return facing >= LIGHT.litFrom
    ? mixHex(tone, light, ((facing - LIGHT.litFrom) / (1 - LIGHT.litFrom)) * LIGHT.lift)
    : mixHex(tone, ink, ((LIGHT.litFrom - facing) / LIGHT.litFrom) * LIGHT.shade);
}

function Basket({ basket, paint }) {
  const { left, width, half, rimTop, wallTop, floor, wall, height } = basket, cx = left + half;
  const courses = Array.from({ length: Math.ceil(height / WEAVE.course) }, (_, index) => index);
  const stakes = Array.from({ length: Math.floor(width / WEAVE.step) + 1 }, (_, index) => index);
  const edgeShade = scopedId("balloon-basket-shade", [paint.ink, width]);
  return <g>
    <defs>
      <clipPath id={basket.clip}><path d={wall} /></clipPath>
      <linearGradient id={edgeShade} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor={paint.ink} stopOpacity={BASKET.edgeShade} />
        <stop offset="0.28" stopColor={paint.ink} stopOpacity={0} />
        <stop offset="0.72" stopColor={paint.ink} stopOpacity={0} />
        <stop offset="1" stopColor={paint.ink} stopOpacity={BASKET.edgeShade * 1.5} />
      </linearGradient>
    </defs>
    <g clipPath={`url(#${basket.clip})`}>
      <rect x={left} y={wallTop} width={width} height={height} fill={paint.stake} />
      {courses.map((course) => <rect key={course} x={left} y={roundCoordinate(wallTop + course * WEAVE.course + (WEAVE.course - WEAVE.thickness) / 2)}
        width={width} height={WEAVE.thickness} rx={WEAVE.thickness / 2} fill={paint.strand} />)}
      {courses.map((course) => stakes.filter((stake) => (stake + course) % 2 === 0).map((stake) => <rect key={`${course}-${stake}`}
        x={roundCoordinate(left + stake * WEAVE.step - WEAVE.stake / 2)} y={roundCoordinate(wallTop + course * WEAVE.course)}
        width={WEAVE.stake} height={WEAVE.course} rx={WEAVE.stake / 2} fill={paint.strandLit} stroke={paint.stake} strokeWidth={0.75} />))}
      {paint.shaded && <rect x={left} y={wallTop} width={width} height={height} fill={`url(#${edgeShade})`} />}
    </g>
    <path d={wall} fill="none" stroke={paint.rim} strokeWidth={1.5} strokeLinejoin="round" />
    <rect x={roundCoordinate(cx - half - BASKET.overhang)} y={rimTop} width={width + BASKET.overhang * 2} height={BASKET.rim} rx={BASKET.rim / 2} fill={paint.rim} />
    <rect x={roundCoordinate(cx - half)} y={rimTop + 2} width={width} height={2} rx={1} fill={paint.strandLit} opacity={0.5} />
    <path d={`M${cx - half + BASKET.taper + BASKET.corner} ${floor}H${cx + half - BASKET.taper - BASKET.corner}`} stroke={paint.rim} strokeWidth={3} strokeLinecap="round" />
  </g>;
}

export function HotAirBalloonBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong, light = dark ? colors.strong : colors.surface;
  const tones = seriesColors(layout.links.length, { palette: options.palette || colors.palette, theme });
  const toneAt = Object.fromEntries(layout.links.map((link) => [link.position, tones[link.index]]));
  const wicker = mixHex(paletteColor("amber"), colors.muted, 0.38);
  const paint = {
    ink, shaded: !dark, stake: mixHex(wicker, ink, 0.45), strand: wicker, strandLit: mixHex(wicker, light, 0.22), rim: mixHex(wicker, ink, 0.55),
  };
  const metal = colors.edge, rope = mixHex(wicker, ink, 0.4);
  const depth = scopedId("balloon-depth", [ink, layout.envelopeHeight]);
  const goreFill = (gore) => {
    const stops = gore.angles.map((angle) => goreTone(toneAt[gore.position], angle, light, ink));
    return { id: scopedId("balloon-gore", stops), stops };
  };
  const fills = layout.gores.map(goreFill);
  const { burner, basket, goal } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(0 ${layout.shift})`}>
      <defs>
        <clipPath id={layout.clip}><path d={layout.outline} /></clipPath>
        {fills.map(({ id, stops }) => <linearGradient key={id} id={id} x1="0" x2="1" y1="0" y2="0">
          {stops.map((stop, index) => <stop key={index} offset={index / 2} stopColor={stop} />)}
        </linearGradient>)}
        <linearGradient id={depth} x1="0" x2="0" y1="0" y2="1">
          <stop offset={LIGHT.depthFrom} stopColor={ink} stopOpacity={0} />
          <stop offset="1" stopColor={ink} stopOpacity={LIGHT.depth} />
        </linearGradient>
      </defs>
      {layout.ropes.map(([from, to], index) => <path key={index} d={`M${from.join(" ")}L${to.join(" ")}`} stroke={rope} strokeWidth={RIGGING.rope} strokeLinecap="round" />)}
      {[-1, 1].map((side) => <path key={side} d={`M${burner.x + (side > 0 ? BURNER.width - 4 : 4)} ${burner.y + BURNER.height}V${basket.rimTop}`} stroke={metal} strokeWidth={BURNER.strut} />)}
      <rect x={burner.x} y={burner.y} width={BURNER.width} height={BURNER.height} rx={BURNER.radius} fill={mixHex(metal, light, 0.3)} stroke={mixHex(metal, ink, 0.35)} strokeWidth={1} />
      {Array.from({ length: BURNER.coils }, (_, index) => <path key={index} d={`M${burner.x + 4} ${roundCoordinate(burner.y + (BURNER.height * (index + 1)) / (BURNER.coils + 1))}H${burner.x + BURNER.width - 4}`} stroke={mixHex(metal, ink, 0.35)} strokeWidth={1} />)}
      {layout.skirt.map((path, position) => <path key={position} d={path} fill={mixHex(toneAt[position], ink, SKIRT.darken + LIGHT.shade / 2)} stroke={mixHex(toneAt[position], ink, 0.5)} strokeWidth={ENVELOPE.seam} strokeLinejoin="round" />)}
      {layout.gores.map((gore, index) => <path key={gore.position} d={gore.path} fill={dark ? fills[index].stops[1] : `url(#${fills[index].id})`}
        stroke={mixHex(toneAt[gore.position], ink, 0.3)} strokeWidth={ENVELOPE.seam} strokeLinejoin="round" />)}
      {!dark && <g clipPath={`url(#${layout.clip})`}><rect x={0} y={0} width={layout.width} height={layout.envelopeHeight} fill={`url(#${depth})`} /></g>}
      {!dark && <path d={layout.sheen} fill={light} fillOpacity={SHEEN.opacity} />}
      <path d={layout.outline} fill="none" stroke={mixHex(colors.edge, ink, 0.3)} strokeWidth={ENVELOPE.outline} strokeLinejoin="round" />
      <rect x={roundCoordinate(layout.cx - layout.mouth - 2)} y={roundCoordinate(layout.skirtTop - SKIRT.ring / 2)} width={roundCoordinate(layout.mouth * 2 + 4)} height={SKIRT.ring} rx={SKIRT.ring / 2} fill={paint.rim} />
      <Basket basket={{ ...basket, clip: layout.weaveClip }} paint={paint} />
      {goal && <g>
        <Surface x={goal.x} y={goal.y} width={goal.plate.width} height={goal.plate.height} radius={6} />
        <TextLines textLines={goal.text} x={layout.cx} y={goal.y + GOAL.padY} anchor="middle" textColor={colors.strong} />
      </g>}
      {layout.links.map((link) => {
        const tone = tones[link.index];
        return <g key={link.index}>
          {Math.abs(link.inner[1] - link.inner[0]) > 2 && <Connector x1={link.inner[0]} y1={link.y} x2={link.inner[1]} y2={link.y} color={light} lineWidth={LINK.line} />}
          <Connector x1={link.outer[0]} y1={link.y} x2={link.outer[1]} y2={link.y} color={tone} lineWidth={LINK.line} />
          <Marker x={link.outer[0]} y={link.y} size={LINK.marker} color={tone} />
          <Badge icon={layout.icons[link.index]} size={LINK.badge} x={link.badgeX} y={link.badgeY} radius="full" color={tone} />
          <TextLines textLines={link.block.title} x={link.textX} y={link.titleY} anchor={link.anchor} textColor={accentShade(tone, theme)} />
          <TextLines textLines={link.block.description} x={link.textX} y={link.titleY + link.block.title.height + LINK.titleGap} anchor={link.anchor} textColor={colors.muted} />
        </g>;
      })}
    </g>
  </g>;
}
