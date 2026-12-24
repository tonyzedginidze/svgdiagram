import React from "react";
import {
  englishLabels,
  Connector, DASHES, LegendItem, Marker, SOLID_FACE_RADIUS, SolidShadow, StyleShape, StyleSolid, TYPE_SCALE, TextLines, accentShade, amountFormatter, contactShadow, evenCeil,
  extrusionFaces, markerExtent, measureLegendItem, measureLines, mixHex, prismFaceFills, roundCoordinate, scopedId, styleGeometry, styleText, sumAmounts, useTheme, valueScale, wrapLines,
} from "svgdiagram-ai/kit";

// The view looks along the row of stands from its near side, slightly from the right and above: each unit of depth (v)
// recedes shear px right and squash px up, so the crossbars run straight across the page.
const VIEW = Object.freeze({ shear: 0.6, squash: 0.32 });
// The value scale spans at least plot px of upright, its lowest tick lift px above the plinth so a flight arc never
// meets the floor; tick labels stand tickGap apart and labelGap left of the first upright.
const SCALE = Object.freeze({ plot: 200, lift: 46, ticks: 5, tickGap: 10, labelGap: 8 });
// A stand's two uprights are post px square, inner px apart, rising cap px past the top tick; stands sit at least gap
// apart on a plinth depth px deep, the uprights centered in its depth.
const STAND = Object.freeze({ inner: 96, post: 10, cap: 14, gap: 36, depth: 64, graduation: 0.5 });
// Each upright stands on a base plate u by v px and z tall, with a contact shadow spreading contact px around it.
const BASE = Object.freeze({ u: 28, v: 40, z: 5, contact: 2 });
// The pegs the crossbar rests on reach length px in from each upright's inner face.
const PEG = Object.freeze({ length: 8, depth: 6, height: 5 });
// The crossbar is a round rod of radius px, sampled at samples points round its section, painted in stripes about stripe
// px long, the pale stripes mixed pale of the way toward the surface.
const ROD = Object.freeze({ radius: 4.5, stripe: 14, samples: 24, pale: 0.8 });
// A flight arc reaches reach px of depth in front of and behind the bar's plane, dropping drop px from its peak at
// each end; a clearance line shows only where more than 2 * gap px separate the peak marker from the bar.
const FLIGHT = Object.freeze({ reach: 44, drop: 30, line: 1.5, gap: 2, marker: "sm" });
// The plinth runs on runOut px past the outer base plates; its front wall holds the period labels with pad above and
// below, the plinth's quiet tint mixed tint of the way from the accent to the surface.
const PLINTH = Object.freeze({ runOut: 16, pad: 5, tint: 0.86 });
// Result columns sit drop px below the plinth, at least width wide and gap apart; their lines stack textGap apart.
const COLUMN = Object.freeze({ width: 118, gap: 14, drop: 16, textGap: 2 });
// The key sits drop px above the uprights' tops, its two entries gap apart.
const KEY = Object.freeze({ gap: 24, drop: 22, maxWidth: 260 });

const projection = (origin) => ([u, v, z]) => [roundCoordinate(origin.x + u + v * VIEW.shear), roundCoordinate(origin.y - z - v * VIEW.squash)];
const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const facePoints = (faces) => [faces.top, ...faces.sides.map((side) => side.points)].flat();
const midpoint = (a, b) => a.map((value, axis) => (value + b[axis]) / 2);

// The convex hull of page points, so a rod stripe's silhouette joins its two end sections.
function hull(points) {
  const sorted = [...new Map(points.map((point) => [point.join(","), point])).values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const chain = (list) => list.reduce((run, point) => {
    while (run.length >= 2 && cross(run[run.length - 2], run[run.length - 1], point) <= 0) run.pop();
    return [...run, point];
  }, []);
  return [...chain(sorted).slice(0, -1), ...chain([...sorted].reverse()).slice(0, -1)];
}

function marginText(margin, format, localize) {
  if (margin > 0) return localize("Cleared by {0}", [format(margin)]);
  if (margin < 0) return localize("Missed by {0}", [format(-margin)]);
  return localize("Level with the bar");
}

export function layoutHighJump({ periods, targetLabel, valueLabel, prefix, suffix }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options);
  const style = styleText(options);
  const amounts = periods.flatMap((period) => [period.target, period.value]);
  const margins = periods.map((period) => sumAmounts([period.value, -period.target]));
  const format = amountFormatter([...amounts, ...margins], { prefix, suffix }, localize.language);
  const scale = valueScale(amounts, { ticks: SCALE.ticks });
  const tickFormat = amountFormatter(scale.ticks, { prefix, suffix }, localize.language);
  const tickTexts = scale.ticks.map((tick) => measureLines([tickFormat(tick)], { style: TYPE_SCALE.small, measureText }));
  const plot = Math.ceil(Math.max(SCALE.plot, scale.minimumLength(tickTexts.map((text) => text.height), SCALE.tickGap)));
  const zOf = (amount) => SCALE.lift + scale.position(amount) * plot;
  const postTop = SCALE.lift + plot + STAND.cap;

  const wallTexts = periods.map((period) => measureLines([period.label], { style: TYPE_SCALE.smallStrong, measureText }));
  const thickness = evenCeil(Math.max(...wallTexts.map((text) => text.height)) + PLINTH.pad * 2);
  const wrap = (text, textStyle) => wrapLines(text, { style: textStyle, maxWidth: COLUMN.width, wordCap: Infinity, measureText });
  const columnTexts = periods.map((period, index) => {
    const blocks = [
      { block: wrap(format(period.value), style.title), role: "value" },
      { block: wrap(`${targetLabel} ${format(period.target)}`, TYPE_SCALE.small), role: "target" },
      { block: wrap(marginText(margins[index], format, localize), TYPE_SCALE.smallStrong), role: margins[index] < 0 ? "missed" : "cleared" },
    ];
    return {
      blocks, width: Math.max(COLUMN.width, ...blocks.map(({ block }) => block.width)),
      height: blocks.reduce((sum, { block }) => sum + block.height, 0) + COLUMN.textGap * (blocks.length - 1),
    };
  });
  const pitch = Math.ceil(Math.max(
    STAND.inner + STAND.post * 2 + STAND.gap,
    ...columnTexts.map((text) => text.width + COLUMN.gap),
    ...wallTexts.map((text) => text.width + COLUMN.gap),
  ));
  const keyItems = [
    measureLegendItem({ label: targetLabel }, { size: "sm", shape: "bar", maxWidth: KEY.maxWidth, measureText }),
    measureLegendItem({ label: valueLabel }, { size: "sm", shape: "circle", maxWidth: KEY.maxWidth, measureText }),
  ];
  const keyHeight = Math.max(...keyItems.map((item) => item.height));

  const vc = STAND.depth / 2, v0 = vc - STAND.post / 2, v1 = vc + STAND.post / 2, half = STAND.inner / 2;
  const centers = periods.map((_, index) => index * pitch);
  const reach = STAND.post / 2 + BASE.u / 2 + PLINTH.runOut;
  const plinthSpan = [centers[0] - half - reach, centers.at(-1) + half + reach];
  const markerReach = markerExtent(FLIGHT.marker);

  const build = (origin) => {
    const project = projection(origin);
    const plinth = extrusionFaces(project, [rect(plinthSpan[0], plinthSpan[1], 0, STAND.depth)], -thickness, thickness);
    const wall = wallTexts.map((text, index) => {
      const [x, y] = project([centers[index], 0, -thickness / 2]);
      return { text, x, y: roundCoordinate(y - text.height / 2) };
    });
    const stands = periods.map((period, index) => {
      const c = centers[index], zs = zOf(period.target), zv = zOf(period.value);
      const posts = [[c - half - STAND.post, c - half], [c + half, c + half + STAND.post]];
      const bases = posts.map(([u0, u1]) => {
        const middle = (u0 + u1) / 2, footprint = rect(middle - BASE.u / 2, middle + BASE.u / 2, vc - BASE.v / 2, vc + BASE.v / 2);
        return { faces: extrusionFaces(project, [footprint], 0, BASE.z), contact: contactShadow(project, footprint, 0, BASE.contact) };
      });
      const uprights = posts.map(([u0, u1]) => ({
        faces: extrusionFaces(project, [rect(u0, u1, v0, v1)], BASE.z, postTop - BASE.z),
        graduations: scale.ticks.map((tick) => [project([u0, v0, zOf(tick)]), project([u1, v0, zOf(tick)])]),
      }));
      const pegZ = zs - ROD.radius - PEG.height;
      const pegs = [
        extrusionFaces(project, [rect(posts[0][1], posts[0][1] + PEG.length, vc - PEG.depth / 2, vc + PEG.depth / 2)], pegZ, PEG.height),
        extrusionFaces(project, [rect(posts[1][0] - PEG.length, posts[1][0], vc - PEG.depth / 2, vc + PEG.depth / 2)], pegZ, PEG.height),
      ];
      const rodStart = posts[0][1], rodEnd = posts[1][0], rodLength = rodEnd - rodStart;
      const count = Math.max(3, Math.round(rodLength / ROD.stripe)) | 1;
      const section = (u) => Array.from({ length: ROD.samples }, (_, step) => {
        const angle = (step * 2 * Math.PI) / ROD.samples;
        return project([u, vc + ROD.radius * Math.cos(angle), zs + ROD.radius * Math.sin(angle)]);
      });
      const cuts = Array.from({ length: count + 1 }, (_, step) => rodStart + (rodLength * step) / count);
      const stripes = cuts.slice(1).map((cut, step) => ({ pale: step % 2 === 1, points: hull([...section(cuts[step]), ...section(cut)]) }));
      const flightPoints = [[c, vc - FLIGHT.reach, zv - FLIGHT.drop], [c, vc, zv + FLIGHT.drop], [c, vc + FLIGHT.reach, zv - FLIGHT.drop]];
      const peak3 = midpoint(midpoint(flightPoints[0], flightPoints[1]), midpoint(flightPoints[1], flightPoints[2]));
      const front = [flightPoints[0], midpoint(flightPoints[0], flightPoints[1]), peak3].map(project);
      const back = [peak3, midpoint(flightPoints[1], flightPoints[2]), flightPoints[2]].map(project);
      const peak = project([c, vc, zv]);
      const rodTop = project([c, vc, zs + ROD.radius])[1], rodBottom = project([c, vc, zs - ROD.radius])[1];
      const [from, to] = zv >= zs ? [rodTop - FLIGHT.gap, peak[1] + markerReach + FLIGHT.gap] : [rodBottom + FLIGHT.gap, peak[1] - markerReach - FLIGHT.gap];
      const clearance = Math.abs(to - from) > FLIGHT.gap * 2 && (zv >= zs ? to < from : to > from) ? { x: peak[0], from, to } : null;
      return {
        index, bases, uprights, pegs, stripes, cap: section(rodEnd), front, back, peak, clearance,
        missed: margins[index] < 0, outline: [...front, ...back, peak.map((value) => value - markerReach), peak.map((value) => value + markerReach)],
      };
    });

    const firstPost = centers[0] - half - STAND.post;
    const ticks = scale.ticks.map((tick, index) => {
      const [x, y] = project([firstPost, v0, zOf(tick)]), text = tickTexts[index];
      return { value: tick, text, x: roundCoordinate(x - SCALE.labelGap), y: roundCoordinate(y - text.height / 2) };
    });

    const wallBottom = project([0, 0, -thickness])[1];
    const columnTop = roundCoordinate(wallBottom + COLUMN.drop);
    const columns = columnTexts.map((text, index) => ({ ...text, key: periods[index].label, x: project([centers[index], 0, -thickness])[0], top: columnTop }));

    const topOfPosts = Math.min(...stands.flatMap((stand) => stand.uprights.map((upright) => Math.min(...upright.faces.top.map(([, y]) => y)))));
    const keyLeft = Math.min(...ticks.map((tick) => tick.x - tick.text.width), project([plinthSpan[0], 0, 0])[0]);
    const keyTop = roundCoordinate(topOfPosts - KEY.drop - keyHeight);
    let keyX = keyLeft;
    const key = keyItems.map((item) => {
      const placed = { item, x: roundCoordinate(keyX), y: keyTop };
      keyX += item.width + KEY.gap;
      return placed;
    });

    const points = [
      ...facePoints(plinth),
      ...stands.flatMap((stand) => [
        ...stand.bases.flatMap((base) => [...facePoints(base.faces), ...base.contact]),
        ...stand.uprights.flatMap((upright) => facePoints(upright.faces)),
        ...stand.stripes.flatMap((stripe) => stripe.points), ...stand.outline,
      ]),
      ...ticks.flatMap((tick) => [[tick.x - tick.text.width, tick.y], [tick.x, tick.y + tick.text.height]]),
      ...columns.map((column) => [[column.x - column.width / 2, column.top], [column.x + column.width / 2, column.top + column.height]]).flat(),
      ...key.flatMap(({ item, x, y }) => [[x, y], [x + item.width, y + item.height]]),
    ];
    const bounds = { minX: Math.min(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxX: Math.max(...points.map(([x]) => x)), maxY: Math.max(...points.map(([, y]) => y)) };
    return { plinth, wall, stands, ticks, columns, key, bounds };
  };

  const draft = build({ x: 0, y: 0 }).bounds;
  const drawn = build({ x: Math.ceil(padding - draft.minX), y: Math.ceil(padding - draft.minY) });
  return { ...drawn, width: evenCeil(drawn.bounds.maxX + padding), height: evenCeil(drawn.bounds.maxY + padding) };
}

const polygonPoints = (points) => points.map((point) => point.join(",")).join(" ");
const curve = ([start, control, end]) => `M${start.join(" ")}Q${control.join(" ")} ${end.join(" ")}`;

function Flight({ points, color }) {
  return <path d={curve(points)} fill="none" stroke={color} strokeWidth={FLIGHT.line} strokeDasharray={DASHES.dashed} strokeLinecap="round" />;
}

function Upright({ upright, color, treatment, tickInk }) {
  return <g>
    <StyleSolid faces={upright.faces} color={color} treatment={treatment} />
    {upright.graduations.map(([from, to], index) => <Connector key={index} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} color={tickInk} lineWidth={1} lineOpacity={STAND.graduation} />)}
  </g>;
}

function Stand({ stand, colors, treatment, parts }) {
  const instance = (part, faces, index) => {
    const [x, y] = faces.top[0], [originX, originY] = part.faces.top[0];
    return <use key={index} href={`#${part.id}`} x={roundCoordinate(x - originX)} y={roundCoordinate(y - originY)} />;
  };
  const theme = useTheme();
  const capFill = prismFaceFills(colors.rod, theme).top;
  return <g>
    {stand.bases.map((base, index) => <SolidShadow key={index} points={base.contact} kind="contact" />)}
    {stand.bases.map((base, index) => instance(parts.base, base.faces, index))}
    <Upright upright={stand.uprights[0]} color={colors.post} treatment={treatment} tickInk={colors.tick} />
    {stand.pegs.map((peg, index) => instance(parts.peg, peg, index))}
    <Flight points={stand.back} color={colors.flight} />
    {stand.stripes.map((stripe, index) => <StyleShape key={index} points={stripe.points} color={stripe.pale ? colors.pale : colors.rod} treatment={treatment} radius={SOLID_FACE_RADIUS} light="upright" />)}
    <polygon points={polygonPoints(stand.cap)} fill={capFill} />
    <Upright upright={stand.uprights[1]} color={colors.post} treatment={treatment} tickInk={colors.tick} />
    <Flight points={stand.front} color={colors.flight} />
    {stand.clearance && <Connector x1={stand.clearance.x} y1={stand.clearance.from} x2={stand.clearance.x} y2={stand.clearance.to} color={colors.flight} lineWidth={1} />}
    <Marker x={stand.peak[0]} y={stand.peak[1]} size={FLIGHT.marker} color={colors.accent} />
  </g>;
}

export function HighJumpBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const colors = {
    accent, rod: accent, pale: mixHex(accent, theme.colors.surface, ROD.pale), flight: accentShade(accent, theme),
    post: mixHex(theme.colors.muted, theme.colors.surface, 0.3), tick: theme.colors.strong,
  };
  const plinthColor = mixHex(accent, theme.colors.surface, PLINTH.tint);
  const treatment = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const part = (name, faces) => ({ id: scopedId(name, [colors.post, theme.mode, faces.top]), faces });
  const parts = { base: part("jump-base", layout.stands[0].bases[0].faces), peg: part("jump-peg", layout.stands[0].pegs[0]) };
  const roleColor = { value: theme.colors.strong, target: theme.colors.muted, cleared: colors.flight, missed: theme.colors.strong };
  return <g>
    <defs>{Object.values(parts).map(({ id, faces }) => <g key={id} id={id}>
      <StyleSolid faces={faces} color={colors.post} treatment={treatment} />
    </g>)}</defs>
    <StyleSolid faces={layout.plinth} color={plinthColor} treatment={treatment} labels={{ right: <g>{layout.wall.map((label, index) => <TextLines key={index} textLines={label.text} x={label.x} y={label.y} anchor="middle" />)}</g> }} />
    {layout.ticks.map((tick) => <TextLines key={tick.value} textLines={tick.text} x={tick.x} y={tick.y} anchor="end" textColor={theme.colors.muted} />)}
    {layout.key.map(({ item, x, y }, index) => <LegendItem key={index} legendItem={item} x={x} y={y} color={accent} />)}
    {layout.stands.map((stand) => <Stand parts={parts} key={stand.index} stand={stand} colors={colors} treatment={treatment} />)}
    {layout.columns.map((column) => <g key={column.key}>
      {column.blocks.map(({ block, role }, index) => {
        const y = column.top + column.blocks.slice(0, index).reduce((sum, previous) => sum + previous.block.height + COLUMN.textGap, 0);
        return <TextLines key={index} textLines={block} x={column.x} y={y} anchor="middle" textColor={roleColor[role]} />;
      })}
    </g>)}
  </g>;
}
