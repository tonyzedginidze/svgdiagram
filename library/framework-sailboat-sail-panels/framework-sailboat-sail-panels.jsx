import React from "react";
import {
  englishLabels,
  BADGE_SIZES, Badge, Connector, Marker, Pill, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, markerExtent, measurePill, mixHex, roundCoordinate, roundedPolygonPath,
  scopedId, seriesColors, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The rig in px, with the mast foot at the origin on deck and up negative. The mast rises mast px; the mainsail's head sits
// mainHead below its top, its foot rides boomHeight above deck along a boom boomLength long, and its leech bows out by
// roach. The forestay leaves the mast stay of its height and runs to the bow; the jib's luff runs along it from jibHead to
// jibTack of its length, its clew sits at jibClew and its leech bows out by jibRoach. Each foot sags by belly under the wind.
const RIG = Object.freeze({
  mast: 420, mastWidth: 6, mainHead: 8, boomHeight: 44, boomLength: 250, boomWidth: 6, boomOverhang: 8, roach: 30, stay: 0.84, jibHead: 0.07, jibTack: 0.94,
  jibClew: [40, -40], jibRoach: 9, belly: 9, samples: 28, seamSag: 7, seamSamples: 14, outline: 1,
});
// Light on the cloth: across each sail from luff to leech the cloth darkens by luffShade at the luff, lightens by belly at
// draft of the way aft where the wind fills it most, and darkens by leechShade at the leech. Cloth is the item tone mixed
// cloth of the way toward the light.
const CLOTH = Object.freeze({ cloth: 0.18, luffShade: 0.2, belly: 0.3, draft: 0.38, leechShade: 0.14, seam: 0.32, stitch: 0.55 });
// The hull in px: the sheer runs from stern to bow, sagging toward sheerSag; the stem curves down to the forefoot and the
// bottom to the heel, and the transom rises straight back to the stern. The waterline sits waterline px below the deck, the
// boot stripe stripe px tall just above it, and the coachroof stands roof px over the deck between its ends.
const HULL = Object.freeze({
  stern: [-226, -4], bow: [228, -20], sheerSag: [0, 8], stem: [222, 16], forefoot: [176, 46], bottom: [0, 60], heel: [-188, 44], waterline: 30,
  stripe: 6, stripeGap: 4, rail: 1.5, roof: [-100, 74], roofHeight: 18, roofSlope: 12, roofRadius: 4, ports: [-74, -46, -18], portSize: [14, 6], portRadius: 3,
});
// Calm water: crests amplitude px high every period px along the surface; the hull's reflection falls reflect of its
// freeboard below the waterline, broken by breaks; wave marks sit in rows below the surface, pitch px apart, clear of the hull.
const WATER = Object.freeze({
  depth: 64, amplitude: 2.5, period: 36, tint: 0.84, reflect: 0.32, reflectTint: 0.8, breaks: [4, 9], markTint: 0.62, markWidth: 16, markRise: 4,
  rows: [18, 34, 50], pitch: 96, clear: 24,
});
// Labels stand gap px beyond the widest part of the boat, text px wide; the badge in each panel stays inset px clear of
// its edges. The wind key sits at the top of the left column with an arrow toward the mainsail stopping arrowGap short.
const CALLOUT = Object.freeze({ gap: 44, text: 190, wordCap: 320, lineGap: 4, spread: 14, marker: "sm", textGap: 8, badge: "md", inset: 6 });
const WIND = Object.freeze({ size: "sm", icon: "tabler:wind", arrowGap: 22, gap: 12 });
const NOTE = Object.freeze({ text: "Schematic panels", gap: 22 });

const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const quadPoint = (a, c, b, t) => [0, 1].map((axis) => (1 - t) ** 2 * a[axis] + 2 * t * (1 - t) * c[axis] + t ** 2 * b[axis]);
const quadCurve = (a, c, b, samples = RIG.samples) => Array.from({ length: samples + 1 }, (_, index) => quadPoint(a, c, b, index / samples));
const pointsPath = (points, close = true) => `M${points.map((point) => point.map(roundCoordinate).join(" ")).join("L")}${close ? "Z" : ""}`;

// A curve bowed out by amount to the left of its direction of travel.
function bowedCurve(from, to, amount) {
  const dx = to[0] - from[0], dy = to[1] - from[1], length = Math.hypot(dx, dy);
  return quadCurve(from, [(from[0] + to[0]) / 2 - (dy / length) * amount, (from[1] + to[1]) / 2 + (dx / length) * amount], to);
}

// Where a polyline crosses the coordinate value along axis (0 for x, 1 for y): the other coordinate, first crossing.
function crossing(points, axis, value) {
  const other = 1 - axis;
  for (let index = 1; index < points.length; index += 1) {
    const a = points[index - 1], b = points[index];
    if ((a[axis] - value) * (b[axis] - value) <= 0 && a[axis] !== b[axis]) return a[other] + (b[other] - a[other]) * (value - a[axis]) / (b[axis] - a[axis]);
  }
  throw new Error(`Polyline does not reach ${value}`);
}

// A sail between a straight luff (head to tack) and a bowed leech (head to clew), its foot sagging from tack to clew.
function sailShape(head, tack, clew, roach) {
  const leech = bowedCurve(head, clew, roach);
  const foot = quadCurve(tack, [(tack[0] + clew[0]) / 2, (tack[1] + clew[1]) / 2 + RIG.belly], clew);
  const luffX = (y) => head[0] + (tack[0] - head[0]) * (y - head[1]) / (tack[1] - head[1]);
  const leechX = (y) => crossing(leech, 1, y);
  return { head, tack, clew, leech, foot, luffX, leechX, top: head[1], bottom: Math.min(tack[1], clew[1]), outline: [head, tack, ...foot.slice(1), ...leech.slice(1, -1).reverse()] };
}

// Seam heights cutting the sail into count panels of equal cloth area above the higher foot corner.
function equalAreaSeams(sail, count) {
  const strips = [];
  for (let y = sail.top; y < sail.bottom; y += 1) strips.push(Math.max(0, sail.luffX(y + 0.5) - sail.leechX(y + 0.5)));
  const total = strips.reduce((sum, strip) => sum + strip, 0);
  const seams = [];
  let area = 0;
  strips.forEach((strip, index) => {
    area += strip;
    if (seams.length < count - 1 && area >= (total * (seams.length + 1)) / count) seams.push(sail.top + index + 1);
  });
  return seams;
}

function seamLine(sail, y) {
  const left = sail.leechX(y), right = sail.luffX(y);
  return Array.from({ length: RIG.seamSamples + 1 }, (_, index) => {
    const t = index / RIG.seamSamples;
    return [left + (right - left) * t, y + RIG.seamSag * 4 * t * (1 - t)];
  });
}

function sailPanels(sail, count, badgeSize) {
  const seams = equalAreaSeams(sail, count);
  const edges = [sail.top, ...seams, sail.bottom];
  return Array.from({ length: count }, (_, index) => {
    const top = edges[index], bottom = edges[index + 1], last = index === count - 1;
    const upper = index === 0 ? [sail.head] : seamLine(sail, top);
    const lower = last ? sail.foot : seamLine(sail, bottom).reverse();
    const leechSide = sail.leech.filter((point) => point[1] > top && point[1] < (last ? sail.clew[1] : bottom)).reverse();
    const room = (y) => sail.luffX(y - badgeSize / 2) - sail.leechX(y - badgeSize / 2) - badgeSize - CALLOUT.inset * 2;
    const lowest = bottom - CALLOUT.inset - badgeSize / 2;
    let y = Math.min((top + bottom) / 2, lowest);
    while (room(y) < 0 && y < lowest) y += 1;
    if (room(y) < 0) throw new Error(`Sail panel ${index + 1} cannot hold its badge`);
    return { path: pointsPath([...upper, ...lower, ...leechSide]), seam: index === 0 ? null : pointsPath(upper, false), y, x: (sail.luffX(y) + sail.leechX(y)) / 2 };
  });
}

export function layoutSailboat({ parts, drivingLabel }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[CALLOUT.badge].badgeSize, markerReach = markerExtent(CALLOUT.marker);
  const blocks = parts.map((part) => {
    const title = wrapLines(part.title, { style: style.title, maxWidth: CALLOUT.text, wordCap: CALLOUT.wordCap, measureText });
    const description = wrapLines(part.description, { style: TYPE_SCALE.small, maxWidth: CALLOUT.text, wordCap: CALLOUT.wordCap, measureText });
    return { title, description, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + CALLOUT.lineGap + description.height };
  });

  const stayTop = [0, -RIG.mast * RIG.stay];
  const main = sailShape([0, -RIG.mast + RIG.mainHead], [0, -RIG.boomHeight], [-RIG.boomLength, -RIG.boomHeight], RIG.roach);
  const jib = sailShape(lerp(stayTop, HULL.bow, RIG.jibHead), lerp(stayTop, HULL.bow, RIG.jibTack), RIG.jibClew, RIG.jibRoach);
  const mainCount = Math.ceil(parts.length / 2);
  const sails = [
    { key: "main", sail: main, side: -1, panels: sailPanels(main, mainCount, badgeSize), first: 0 },
    { key: "jib", sail: jib, side: 1, panels: sailPanels(jib, parts.length - mainCount, badgeSize), first: mainCount },
  ];

  const sheer = quadCurve(HULL.stern, HULL.sheerSag, HULL.bow);
  const hullOutline = [...sheer, ...quadCurve(HULL.bow, HULL.stem, HULL.forefoot).slice(1), ...quadCurve(HULL.forefoot, HULL.bottom, HULL.heel).slice(1)];
  const deckY = (x) => crossing(sheer, 0, x);
  const waterY = HULL.waterline;
  const sternWater = crossing([HULL.heel, HULL.stern], 1, waterY), bowWater = crossing(quadCurve(HULL.bow, HULL.stem, HULL.forefoot), 1, waterY);
  const reflection = [[sternWater, waterY], ...sheer.filter(([x]) => x > sternWater && x < bowWater).map(([x, y]) => [x, waterY + (waterY - y) * WATER.reflect]), [bowWater, waterY]];
  const [roofStart, roofEnd] = HULL.roof;
  const roofTop = Math.min(deckY(roofStart), deckY(roofEnd)) - HULL.roofHeight;
  const roof = [[roofStart, deckY(roofStart)], [roofStart + HULL.roofSlope / 2, roofTop], [roofEnd - HULL.roofSlope * 2, roofTop], [roofEnd, deckY(roofEnd)]];

  const boomEnd = -RIG.boomLength - RIG.boomOverhang;
  const leftEdge = Math.min(boomEnd, HULL.stern[0], ...main.leech.map(([x]) => x)) - CALLOUT.gap;
  const rightEdge = Math.max(HULL.bow[0], ...jib.foot.map(([x]) => x)) + CALLOUT.gap;
  const wind = drivingLabel && measurePill(drivingLabel, { size: WIND.size, icon: WIND.icon, measureText });
  const mastTop = -RIG.mast;
  const windY = mastTop;
  const labelTop = wind ? windY + wind.height + WIND.gap : mastTop;

  const labels = sails.flatMap(({ sail, side, panels, first }) => {
    const tops = spreadLabels(panels.map((panel, index) => ({ center: panel.y, height: blocks[first + index].height })), { top: labelTop, gap: CALLOUT.spread });
    return panels.map((panel, index) => {
      const block = blocks[first + index], top = tops[index], edgeX = side < 0 ? sail.leechX(panel.y) : sail.luffX(panel.y);
      const textX = side < 0 ? leftEdge : rightEdge;
      return {
        index: first + index, block, anchor: side < 0 ? "end" : "start", textX, titleY: top, descriptionY: roundCoordinate(top + block.title.height + CALLOUT.lineGap), bottom: top + block.height,
        marker: { x: roundCoordinate(edgeX), y: roundCoordinate(panel.y) },
        leader: { x1: roundCoordinate(edgeX + side * markerReach), y1: roundCoordinate(panel.y), x2: textX - side * CALLOUT.textGap, y2: roundCoordinate(top + block.height / 2) },
        badge: { x: roundCoordinate(panel.x - badgeSize / 2), y: roundCoordinate(panel.y - badgeSize / 2) },
      };
    });
  });

  const leftWidth = Math.max(0, wind ? wind.width : 0, ...labels.filter((label) => label.anchor === "end").map((label) => label.block.width));
  const rightWidth = Math.max(0, ...labels.filter((label) => label.anchor === "start").map((label) => label.block.width));
  const note = wrapLines(localize(NOTE.text), { style: TYPE_SCALE.small, maxWidth: CALLOUT.text, measureText });
  const noteY = waterY + (waterY - Math.min(...sheer.map(([, y]) => y))) * WATER.reflect + NOTE.gap;
  const left = leftEdge - leftWidth, right = rightEdge + rightWidth;
  const top = Math.min(mastTop, ...labels.map((label) => label.titleY));
  const bottom = Math.max(noteY + note.height, waterY + WATER.depth, ...labels.map((label) => label.bottom));
  const ox = roundCoordinate(padding - left), oy = roundCoordinate(padding - top);
  const width = evenCeil(right - left + padding * 2), height = evenCeil(bottom - top + padding * 2);

  const surface = Array.from({ length: Math.ceil(width / (WATER.period / 4)) + 1 }, (_, index) => {
    const x = Math.min(width, (index * WATER.period) / 4) - ox;
    return [x, waterY - WATER.amplitude * Math.sin((2 * Math.PI * (x + ox)) / WATER.period)];
  });
  const marks = WATER.rows.flatMap((rowY, row) => Array.from({ length: Math.ceil(width / WATER.pitch) }, (_, index) => {
    const x = index * WATER.pitch + ((row % 2) * WATER.pitch) / 2 + WATER.clear - ox;
    return { x, y: waterY + rowY };
  })).filter(({ x }) => x + WATER.markWidth * 2 < width - ox - WATER.clear && (x + WATER.markWidth * 2 < sternWater - WATER.clear || x > bowWater + WATER.clear));

  const windArrow = wind && { x1: leftEdge + WIND.gap, x2: roundCoordinate(main.leechX(windY + wind.height / 2) - WIND.arrowGap), y: roundCoordinate(windY + wind.height / 2) };

  return {
    width, height, ox, oy, waterY, labels, note, noteY: roundCoordinate(noteY),
    wind: wind && { pill: wind, x: leftEdge - wind.width, y: windY, arrow: windArrow },
    sails: sails.map(({ key, sail, panels, first }) => ({
      key, first, outline: pointsPath(sail.outline), panels,
      luff: roundCoordinate(Math.max(sail.head[0], sail.tack[0])), leech: roundCoordinate(Math.min(...sail.leech.map(([x]) => x))),
    })),
    rig: {
      mastTop, stayTop, bow: HULL.bow, boom: { x: boomEnd, y: -RIG.boomHeight + RIG.boomWidth / 2 },
    },
    hull: {
      outline: pointsPath(hullOutline), sheer: pointsPath(sheer, false), top: Math.min(...sheer.map(([, y]) => y)), bottom: HULL.bottom[1],
      roof: roundedPolygonPath(roof.map((point) => point.map(roundCoordinate)), HULL.roofRadius), roofTop: roundCoordinate(roofTop),
      reflection: pointsPath(reflection), sternWater: roundCoordinate(sternWater), bowWater: roundCoordinate(bowWater),
    },
    surface: pointsPath([...surface, [width - ox, height - oy], [-ox, height - oy]]),
    marks: marks.map(({ x, y }) => `M${roundCoordinate(x)} ${y}q${WATER.markWidth / 2} ${-WATER.markRise} ${WATER.markWidth} 0t${WATER.markWidth} 0`),
    icons: parts.map((part) => part.icon),
  };
}

function clothStops(tone, light, ink) {
  const cloth = mixHex(tone, light, CLOTH.cloth);
  return [
    { offset: 0, color: mixHex(cloth, ink, CLOTH.luffShade) },
    { offset: CLOTH.draft, color: mixHex(cloth, light, CLOTH.belly) },
    { offset: 1, color: mixHex(cloth, ink, CLOTH.leechShade) },
  ];
}

export function SailboatBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong, light = dark ? colors.strong : colors.surface;
  const tones = seriesColors(layout.labels.length, { palette: options.palette || colors.palette, theme });
  const metal = mixHex(colors.edge, ink, 0.45);
  const hullColor = mixHex(colors.accent, dark ? colors.soft : colors.strong, 0.6);
  const water = mixHex(colors.accent, colors.surface, WATER.tint);
  const { rig, hull, ox, oy, waterY } = layout;
  const geometry = [layout.width, layout.height, ox, oy];
  const hullClip = scopedId("sailboat-hull", geometry), hullShade = scopedId("sailboat-hull-shade", [hullColor, light, ...geometry]);
  const fills = layout.sails.map((sail) => sail.panels.map((_, index) => {
    const stops = clothStops(tones[sail.first + index], light, ink);
    return { id: scopedId("sailboat-cloth", [...stops.map((stop) => stop.color), sail.luff, sail.leech]), stops, luff: sail.luff, leech: sail.leech };
  }));
  const roofFill = mixHex(colors.surface, colors.edge, 0.35);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} radius={0} />
    <g transform={`translate(${ox} ${oy})`}>
      <defs>
        <clipPath id={hullClip}><path d={hull.outline} /></clipPath>
        <linearGradient id={hullShade} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={hull.top} y2={waterY}>
          <stop offset="0" stopColor={mixHex(hullColor, light, 0.18)} />
          <stop offset="1" stopColor={mixHex(hullColor, ink, 0.25)} />
        </linearGradient>
        {fills.flat().map(({ id, stops, luff, leech }) => <linearGradient key={id} id={id} gradientUnits="userSpaceOnUse" x1={luff} x2={leech} y1="0" y2="0">
          {stops.map((stop) => <stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />)}
        </linearGradient>)}
      </defs>
      <Connector x1={rig.stayTop[0]} y1={rig.stayTop[1]} x2={rig.bow[0]} y2={rig.bow[1]} color={metal} lineWidth={1} />
      <rect x={-RIG.mastWidth / 2} y={rig.mastTop} width={RIG.mastWidth} height={-rig.mastTop + HULL.waterline} rx={2} fill={metal} />
      {layout.sails.map((sail, sailIndex) => <g key={sail.key}>
        {sail.panels.map((panel, index) => {
          const fill = fills[sailIndex][index];
          return <path key={index} d={panel.path} fill={dark ? fill.stops[1].color : `url(#${fill.id})`} />;
        })}
        {sail.panels.map((panel, index) => panel.seam && <g key={index}>
          <path d={panel.seam} fill="none" stroke={mixHex(tones[sail.first + index - 1], ink, CLOTH.seam)} strokeWidth={1} />
          <path d={panel.seam} transform="translate(0 2)" fill="none" stroke={light} strokeOpacity={CLOTH.stitch} strokeWidth={0.75} />
        </g>)}
        <path d={sail.outline} fill="none" stroke={mixHex(colors.edge, ink, 0.3)} strokeWidth={RIG.outline} strokeLinejoin="round" />
      </g>)}
      <rect x={rig.boom.x} y={rig.boom.y - RIG.boomWidth / 2} width={-rig.boom.x + RIG.mastWidth} height={RIG.boomWidth} rx={RIG.boomWidth / 2} fill={metal} />
      <rect x={-RIG.mastWidth} y={rig.mastTop - 3} width={RIG.mastWidth * 2} height={5} rx={2} fill={metal} />
      <path d={hull.outline} fill={dark ? hullColor : `url(#${hullShade})`} />
      <g clipPath={`url(#${hullClip})`}>
        <rect x={hull.sternWater - RIG.boomLength} y={waterY - HULL.stripeGap - HULL.stripe} width={hull.bowWater - hull.sternWater + RIG.boomLength * 2} height={HULL.stripe} fill={colors.accent} />
      </g>
      <path d={hull.sheer} fill="none" stroke={mixHex(hullColor, light, 0.55)} strokeWidth={HULL.rail} strokeLinecap="round" />
      <path d={hull.roof} fill={roofFill} stroke={mixHex(roofFill, ink, 0.25)} strokeWidth={1} />
      {HULL.ports.map((x) => <rect key={x} x={x} y={hull.roofTop + (HULL.roofHeight - HULL.portSize[1]) / 2} width={HULL.portSize[0]} height={HULL.portSize[1]} rx={HULL.portRadius} fill={hullColor} />)}
      <path d={layout.surface} fill={water} />
      <path d={hull.reflection} fill={mixHex(hullColor, water, WATER.reflectTint)} />
      {WATER.breaks.map((drop) => <Connector key={drop} x1={hull.sternWater} y1={waterY + drop} x2={hull.bowWater} y2={waterY + drop} color={water} lineWidth={1.5} />)}
      {layout.marks.map((mark, index) => <path key={index} d={mark} fill="none" stroke={mixHex(colors.accent, colors.surface, WATER.markTint)} strokeWidth={1.5} strokeLinecap="round" />)}
      {layout.wind && <g>
        <Pill pill={layout.wind.pill} x={layout.wind.x} y={layout.wind.y} variant="tint" />
        <Connector x1={layout.wind.arrow.x1} y1={layout.wind.arrow.y} x2={layout.wind.arrow.x2} y2={layout.wind.arrow.y} color={colors.muted} lineWidth={1.5} head dash="dashed" />
      </g>}
      {layout.labels.map((label) => <Connector key={label.index} x1={label.leader.x1} y1={label.leader.y1} x2={label.leader.x2} y2={label.leader.y2} route={label.leader.y1 === label.leader.y2 ? "straight" : "elbow"} color={colors.muted} lineWidth={1} />)}
      {layout.labels.map((label) => <g key={label.index}>
        <Badge icon={layout.icons[label.index]} size={CALLOUT.badge} x={label.badge.x} y={label.badge.y} radius="full" color={tones[label.index]} />
        <Marker x={label.marker.x} y={label.marker.y} size={CALLOUT.marker} color={tones[label.index]} />
        <TextLines textLines={label.block.title} x={label.textX} y={label.titleY} anchor={label.anchor} textColor={accentShade(tones[label.index], theme)} />
        <TextLines textLines={label.block.description} x={label.textX} y={label.descriptionY} anchor={label.anchor} textColor={colors.muted} />
      </g>)}
      <TextLines textLines={layout.note} x={0} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}
