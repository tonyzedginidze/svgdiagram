import React from "react";
import {
  englishLabels,
  Bracket, Connector, STATUS_TONES, Surface, TYPE_SCALE, TextFitError, TextLines, accentShade, amountFormatter, evenCeil, itemColors, measureBracket,
  mixHex, paletteColor, placePointLabels, pointOnCircle, roundCoordinate, scopedId, sectorPath, spreadLabels, useTheme, valueScale, wrapLines,
} from "svgdiagram-ai/kit";

// The source at the center of the system, drawn as the upper half of a lit sphere resting on the horizon.
const SUN = Object.freeze({ radius: 44 });
// The largest planet's radius; every other radius follows from its value's share of the largest area. gap is the
// clearance kept between neighboring planets.
const PLANET = Object.freeze({ maxRadius: 24, minimumRadius: 4, gap: 8 });
// Orbit distances: the scale starts innerGap beyond the sun and the largest planet, runs span long (grown in step up to
// maxSpan when planets would touch), and planets spread over ±sweep degrees from the top. rim is the painted margin past
// the last orbit.
const ORBIT = Object.freeze({ innerGap: 12, span: 300, maxSpan: 480, step: 20, sweep: 72, rim: 10, ticks: 6 });
// Orbit labels under the right half of the horizon: tick length, the gap to its label, and the least gap between labels.
const TICK = Object.freeze({ length: 5, labelGap: 4, spacing: 14, titleGap: 8 });
// Option label cards: inner padding, the gap from their planet, the leader reach when no spot beside it is clear, the
// widest wrap, and the room allowed beyond the system for labels.
const LABEL = Object.freeze({ paddingX: 8, paddingY: 5, gap: 6, leader: 18, maxWidth: 140, side: 150, top: 70, floor: 6 });
// Region brackets under the left half of the horizon: their drop below it, the gap to their labels, and label spacing.
const REGION = Object.freeze({ top: 6, labelGap: 12, spacing: 16, maxWidth: 130 });
const NOTE = Object.freeze({ gap: 14, maxWidth: 640 });
const PADDING = 20;

export const minimumPlanetRadius = PLANET.minimumRadius;

export function planetRadii(values) {
  const largest = Math.max(...values);
  return values.map((value) => PLANET.maxRadius * Math.sqrt(value / largest));
}

function placePlanets(options, radii, { scale, inner, span }) {
  const last = options.length - 1;
  return options.map((option, index) => {
    const distance = inner + scale.position(option.x) * span;
    const angle = -ORBIT.sweep + (2 * ORBIT.sweep * index) / last;
    const [x, y] = pointOnCircle({ cx: 0, cy: 0, radius: distance, angle });
    return { index, option, distance, angle, x, y, radius: radii[index] };
  });
}

const planetsClear = (planets) => planets.every((planet, index) => planets.slice(index + 1).every((other) =>
  Math.hypot(planet.x - other.x, planet.y - other.y) >= planet.radius + other.radius + PLANET.gap));

export function layoutGoldilocks({ xAxis, valueLabel, prefix, suffix, zone, belowLabel, aboveLabel, options }, measureText, localize = englishLabels) {
  const xs = options.map((option) => option.x);
  const scale = valueScale([...xs, zone.start, zone.end], { ticks: ORBIT.ticks });
  const tickText = amountFormatter(scale.ticks, undefined, localize.language);
  const tickLabels = scale.ticks.map((value) => wrapLines(tickText(value), { style: TYPE_SCALE.small, maxWidth: 120, measureText }));
  const inner = SUN.radius + PLANET.maxRadius + ORBIT.innerGap;
  const radii = planetRadii(options.map((option) => option.value));

  let span = Math.ceil(Math.max(ORBIT.span, scale.minimumLength(tickLabels.map((label) => label.width), TICK.spacing)));
  let planets = placePlanets(options, radii, { scale, inner, span });
  while (!planetsClear(planets)) {
    span += ORBIT.step;
    if (span > ORBIT.maxSpan) throw new TextFitError("Neighboring options sit too close on the scale for their planets to stay apart; use fewer options or order them so close values are not next to each other");
    planets = placePlanets(options, radii, { scale, inner, span });
  }
  const radiusOf = (value) => inner + scale.position(value) * span;
  const outer = roundCoordinate(inner + span + PLANET.maxRadius + ORBIT.rim);
  const zoneStart = roundCoordinate(radiusOf(zone.start)), zoneEnd = roundCoordinate(radiusOf(zone.end));

  const xFormat = amountFormatter([...xs, zone.start, zone.end], { suffix: xAxis.unit }, localize.language);
  const valueFormat = amountFormatter(options.map((option) => option.value), { prefix, suffix }, localize.language);
  const cards = planets.map((planet) => {
    const name = wrapLines(planet.option.name, { style: TYPE_SCALE.smallStrong, maxWidth: LABEL.maxWidth, wordCap: 180, measureText });
    const detail = wrapLines(`${xFormat(planet.option.x)} · ${valueFormat(planet.option.value)}`, { style: TYPE_SCALE.small, maxWidth: LABEL.maxWidth, wordCap: 200, measureText });
    return {
      name, detail,
      width: evenCeil(Math.max(name.width, detail.width) + LABEL.paddingX * 2),
      height: evenCeil(name.height + detail.height + LABEL.paddingY * 2),
    };
  });
  const bounds = { x: -outer - LABEL.side, y: -outer - LABEL.top, width: (outer + LABEL.side) * 2, height: outer + LABEL.top - LABEL.floor };
  const labelled = placePointLabels([
    { key: "sun", x: 0, y: 0, reach: SUN.radius },
    ...planets.map((planet) => ({ key: planet.index, x: planet.x, y: planet.y, reach: planet.radius + 2, text: { width: cards[planet.index].width, height: cards[planet.index].height } })),
  ], { bounds, gap: LABEL.gap, round: true, leader: LABEL.leader });
  const placed = planets.map((planet) => {
    const { label, leader } = labelled.find((entry) => entry.key === planet.index);
    return { ...planet, card: { ...cards[planet.index], x: roundCoordinate(label.x), y: roundCoordinate(label.y) }, leader };
  });

  const ticks = scale.ticks.map((value, index) => ({ x: roundCoordinate(radiusOf(value)), text: tickLabels[index] }));
  const tickBottom = TICK.length + TICK.labelGap + Math.max(...tickLabels.map((label) => label.height));
  const axisTitle = wrapLines(xAxis.unit ? `${xAxis.label} (${xAxis.unit})` : xAxis.label, { style: TYPE_SCALE.smallStrong, maxWidth: 260, wordCap: 320, measureText });
  const axis = { textLines: axisTitle, x: roundCoordinate(inner + span / 2), y: tickBottom + TICK.titleGap };

  const regionSpans = [
    { key: "above", from: -outer, to: -zoneEnd, color: paletteColor("cyan"), lines: [wrapLines(aboveLabel, { style: TYPE_SCALE.smallStrong, maxWidth: REGION.maxWidth, wordCap: 210, measureText })] },
    { key: "zone", from: -zoneEnd, to: -zoneStart, color: STATUS_TONES.positive, lines: [
      wrapLines(zone.label, { style: TYPE_SCALE.smallStrong, maxWidth: REGION.maxWidth, wordCap: 210, measureText }),
      wrapLines(localize("{0} to {1}", [xFormat(zone.start), xFormat(zone.end)]), { style: TYPE_SCALE.small, maxWidth: REGION.maxWidth, wordCap: 200, measureText }),
    ] },
    { key: "below", from: -zoneStart, to: -SUN.radius, color: paletteColor("amber"), lines: [wrapLines(belowLabel, { style: TYPE_SCALE.smallStrong, maxWidth: REGION.maxWidth, wordCap: 210, measureText })] },
  ];
  const regionBrackets = regionSpans.map((region) => {
    const length = region.to - region.from;
    if (length <= 16) throw new TextFitError(`The ${region.key} range is too narrow on this scale to mark; widen the zone or bring the options' values closer to it`);
    return { ...region, bracket: measureBracket({}, { length, shape: "square", side: "bottom" }), width: Math.max(...region.lines.map((line) => line.width)), height: region.lines.reduce((sum, line) => sum + line.height, 0) };
  });
  const labelTop = REGION.top + regionBrackets[0].bracket.reach + REGION.labelGap;
  const lefts = spreadLabels(regionBrackets.map((region) => ({ center: (region.from + region.to) / 2, height: region.width })), { top: -outer - LABEL.side, bottom: 0, gap: REGION.spacing });
  const regions = regionBrackets.map((region, index) => ({ ...region, labelX: roundCoordinate(lefts[index] + region.width / 2), labelY: labelTop, center: roundCoordinate((region.from + region.to) / 2) }));

  const footer = Math.max(labelTop + Math.max(...regions.map((region) => region.height)), axis.y + axisTitle.height);
  const note = wrapLines(localize("Orbit: {0} · Planet area: {1}", [xAxis.label, valueLabel]), { style: TYPE_SCALE.small, maxWidth: NOTE.maxWidth, measureText });
  const noteY = footer + NOTE.gap;

  const left = Math.min(-outer, ...placed.map((planet) => planet.card.x), ...regions.map((region) => region.labelX - region.width / 2), -note.width / 2);
  const right = Math.max(outer, ...placed.map((planet) => planet.card.x + planet.card.width), ...ticks.map((tick) => tick.x + tick.text.width / 2), axis.x + axisTitle.width / 2, note.width / 2);
  const top = Math.min(-outer, ...placed.map((planet) => planet.card.y));
  const originX = roundCoordinate(PADDING - left), originY = roundCoordinate(PADDING - top);
  return {
    width: evenCeil(originX + right + PADDING),
    height: evenCeil(originY + noteY + note.height + PADDING),
    originX, originY, inner, span, outer, zoneStart, zoneEnd, planets: placed, ticks, axis, regions,
    note: { textLines: note, y: noteY },
  };
}

function Sphere({ id, cx, cy, radius, rim }) {
  return <circle cx={cx} cy={cy} r={roundCoordinate(radius)} fill={`url(#${id})`} stroke={rim} strokeWidth={1} />;
}

export function GoldilocksBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const [light, dark] = theme.mode === "dark" ? [colors.strong, colors.surface] : [colors.surface, colors.strong];
  const { outer, zoneStart, zoneEnd, planets } = layout;
  const accent = options.accent ?? colors.accent;
  const planetColors = itemColors(planets.length, { ...options, accent, palette: options.palette || colors.palette });
  const amber = paletteColor("amber"), cyan = paletteColor("cyan"), emerald = STATUS_TONES.positive;
  const sunCore = mixHex(amber, light, 0.7), sunEdge = mixHex(amber, STATUS_TONES.negative, 0.3);
  const ids = {
    sun: scopedId("goldilocks-sun", [sunCore, sunEdge]),
    warm: scopedId("goldilocks-warm", [amber, outer, zoneStart]),
    cool: scopedId("goldilocks-cool", [cyan, outer, zoneEnd]),
  };
  const at = (radius) => roundCoordinate(radius / outer);
  const planetGradient = (planet, color) => {
    const toSun = Math.hypot(planet.x, planet.y);
    const [ux, uy] = [-planet.x / toSun, -planet.y / toSun];
    return {
      id: scopedId("goldilocks-planet", [color, planet.x, planet.y, roundCoordinate(planet.radius)]),
      cx: roundCoordinate(planet.x + ux * planet.radius * 0.25), cy: roundCoordinate(planet.y + uy * planet.radius * 0.25),
      fx: roundCoordinate(planet.x + ux * planet.radius * 0.5), fy: roundCoordinate(planet.y + uy * planet.radius * 0.5),
      r: roundCoordinate(planet.radius * 1.3),
    };
  };
  const spheres = planets.map((planet, index) => ({ planet, color: planetColors[index], gradient: planetGradient(planet, planetColors[index]) }));
  const half = (inner, outerRadius) => sectorPath({ cx: 0, cy: 0, inner, outer: outerRadius, start: -90, end: 90 });

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    <defs>
      <radialGradient id={ids.sun} cx={0} cy={0} r={SUN.radius} fx={0} fy={-SUN.radius * 0.35} gradientUnits="userSpaceOnUse">
        <stop offset={0} stopColor={sunCore} /><stop offset={0.55} stopColor={amber} /><stop offset={1} stopColor={sunEdge} />
      </radialGradient>
      <radialGradient id={ids.warm} cx={0} cy={0} r={outer} gradientUnits="userSpaceOnUse">
        <stop offset={at(SUN.radius)} stopColor={mixHex(amber, colors.surface, 0.6)} /><stop offset={at(zoneStart)} stopColor={mixHex(amber, colors.surface, 0.9)} />
      </radialGradient>
      <radialGradient id={ids.cool} cx={0} cy={0} r={outer} gradientUnits="userSpaceOnUse">
        <stop offset={at(zoneEnd)} stopColor={mixHex(cyan, colors.surface, 0.92)} /><stop offset={1} stopColor={mixHex(cyan, colors.surface, 0.7)} />
      </radialGradient>
      {spheres.map(({ color, gradient }) => <radialGradient key={gradient.id} id={gradient.id} cx={gradient.cx} cy={gradient.cy} r={gradient.r} fx={gradient.fx} fy={gradient.fy} gradientUnits="userSpaceOnUse">
        <stop offset={0} stopColor={mixHex(color, light, 0.75)} /><stop offset={0.4} stopColor={mixHex(color, light, 0.2)} /><stop offset={0.8} stopColor={color} /><stop offset={1} stopColor={mixHex(color, dark, 0.35)} />
      </radialGradient>)}
    </defs>
    <g transform={`translate(${layout.originX} ${layout.originY})`}>
      <path d={half(zoneEnd, outer)} fill={`url(#${ids.cool})`} />
      <path d={half(zoneStart, zoneEnd)} fill={mixHex(emerald, colors.surface, 0.8)} />
      <path d={half(SUN.radius, zoneStart)} fill={`url(#${ids.warm})`} />
      {layout.ticks.map((tick) => <Connector key={tick.x} route="arc" arc={{ cx: 0, cy: 0, radius: tick.x, start: -90, end: 90 }} dash="dotted" lineWidth={1} />)}
      <Connector route="arc" arc={{ cx: 0, cy: 0, radius: zoneStart, start: -90, end: 90 }} color={accentShade(emerald, theme)} lineWidth={1.5} />
      <Connector route="arc" arc={{ cx: 0, cy: 0, radius: zoneEnd, start: -90, end: 90 }} color={accentShade(emerald, theme)} lineWidth={1.5} />
      <Connector x1={-outer} y1={0} x2={outer} y2={0} lineWidth={1.5} />
      <path d={`M${-SUN.radius} 0A${SUN.radius} ${SUN.radius} 0 0 1 ${SUN.radius} 0Z`} fill={`url(#${ids.sun})`} stroke={mixHex(sunEdge, dark, 0.15)} strokeWidth={1} />

      {spheres.map(({ planet, color, gradient }) => <Sphere key={planet.index} id={gradient.id} cx={planet.x} cy={planet.y} radius={planet.radius} rim={mixHex(color, dark, 0.3)} />)}
      {planets.map((planet) => <g key={planet.index}>
        {planet.leader ? <Connector x1={roundCoordinate(planet.leader.first[0])} y1={roundCoordinate(planet.leader.first[1])} x2={roundCoordinate(planet.leader.last[0])} y2={roundCoordinate(planet.leader.last[1])} lineWidth={1} /> : null}
        <Surface x={planet.card.x} y={planet.card.y} width={planet.card.width} height={planet.card.height} />
        <TextLines textLines={planet.card.name} x={planet.card.x + LABEL.paddingX} y={planet.card.y + LABEL.paddingY} textColor={colors.strong} />
        <TextLines textLines={planet.card.detail} x={planet.card.x + LABEL.paddingX} y={planet.card.y + LABEL.paddingY + planet.card.name.height} textColor={colors.muted} />
      </g>)}

      {layout.ticks.map((tick) => <g key={tick.x}>
        <Connector x1={tick.x} y1={0} x2={tick.x} y2={TICK.length} lineWidth={1} />
        <TextLines textLines={tick.text} x={tick.x} y={TICK.length + TICK.labelGap} anchor="middle" textColor={colors.muted} />
      </g>)}
      <TextLines textLines={layout.axis.textLines} x={layout.axis.x} y={layout.axis.y} anchor="middle" textColor={colors.body} />

      {layout.regions.map((region) => {
        const bracketBottom = REGION.top + region.bracket.reach;
        const color = accentShade(region.color, theme);
        let y = region.labelY;
        return <g key={region.key}>
          <Bracket bracket={region.bracket} x={region.from} y={REGION.top} lineColor={color} />
          <Connector x1={region.center} y1={bracketBottom} x2={region.labelX} y2={region.labelY - 2} color={color} lineWidth={1} />
          {region.lines.map((lines, index) => {
            const element = <TextLines key={index} textLines={lines} x={region.labelX} y={y} anchor="middle" textColor={index === 0 ? colors.strong : colors.muted} />;
            y += lines.height;
            return element;
          })}
        </g>;
      })}
      <TextLines textLines={layout.note.textLines} x={0} y={layout.note.y} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}
