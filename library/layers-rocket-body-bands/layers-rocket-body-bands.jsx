import React from "react";
import {
  englishLabels,
  Badge, BADGE_SIZES, Connector, Marker, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, markerExtent, measureMarkerLabel, mixHex, paletteColor, roundCoordinate, scopedId,
  seriesColors, spreadLabels, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The hull is a solid of revolution radius px at its widest, where the nose meets the cabin. The nose is nose radii tall,
// its half-width growing as 1 - (1 - share)^noseBend; its dark cap ends cap of the way down. The cabin is cabin radii
// tall, each band band px, the dark skirt skirt px; below the nose the hull narrows by taper of its radius at the base.
// Cross-sections are ellipses tilt times as deep as wide, so every seam bows down around the front of the hull. The
// silhouette is sampled every step px and each seam at arcSamples points.
const HULL = Object.freeze({ radius: 92, nose: 1.3, noseBend: 1.8, cap: 0.6, cabin: 0.66, band: 60, skirt: 12, taper: 0.14, tilt: 0.14, step: 4, arcSamples: 18 });
// One light from the upper left: across each section the fill runs from a shaded rim, to a lit flank lit of the way
// toward the light at litAt, to the base color at baseAt, to a shaded side shade of the way toward ink. A sheen strip
// follows the hull at sheen of its half-width left of the axis, sheenWidth of the half-width across.
const SHADE = Object.freeze({ rim: 0.16, lit: 0.3, litAt: 0.3, baseAt: 0.58, shade: 0.34, sheen: 0.52, sheenWidth: 0.1, sheenOpacity: 0.3, sheenSamples: 16, seam: 0.28, seamLight: 0.4 });
// Neutral parts: the dark cap, skirt, fins and nozzle are dark of the way from the light toward ink; the cabin cabin.
const PAINT = Object.freeze({ dark: 0.74, cabin: 0.05, edge: 0.3 });
// Each fin roots root px up the hull, reaches span radii past the base and drops drop radii below it; its inner foot sits
// at inner of the base half-width. A back copy offset thickness px shows the fin's edge.
const FIN = Object.freeze({ root: 58, span: 0.56, drop: 0.66, inner: 0.52, thickness: 4, edgeShade: 0.3, rightShade: 0.22 });
// The nozzle flares from top of the base half-width to bottom radii, height radii below the hull's lowest point.
const NOZZLE = Object.freeze({ top: 0.42, bottom: 0.5, height: 0.34, rim: 3 });
// The flame: nested teardrops width of the nozzle mouth wide and length radii long, each narrowed by across, shortened
// by along and paler by pale toward the light.
const FLAME = Object.freeze({ width: 0.96, length: 1.5, layers: [{ across: 1, along: 1, pale: 0 }, { across: 0.66, along: 0.74, pale: 0.4 }, { across: 0.36, along: 0.46, pale: 0.78 }] });
// Smoke puffs as [across, down, radius] in radii from the flame's tip; each is an edge ring, a shaded body and a lit
// crown offset up and left by crown of its radius.
const SMOKE = Object.freeze({
  puffs: [[-1.24, 0.06, 0.26], [-0.94, -0.16, 0.32], [-0.62, 0.04, 0.37], [-0.28, 0.18, 0.3], [0, 0.06, 0.36], [0.3, 0.17, 0.31], [0.6, 0.03, 0.37], [0.94, -0.14, 0.31], [1.22, 0.08, 0.25]],
  edge: 1.5, shade: 0.09, crown: 0.14, crownScale: 0.82,
});
// The porthole is porthole radii across, framed by a ring ring px wide.
const PORTHOLE = Object.freeze({ radius: 0.3, ring: 6, glass: 0.5, glint: 0.42 });
// Labels stand gap px beyond the hull's widest side, text px wide; leaders run from a numbered marker on the hull's edge.
const CALLOUT = Object.freeze({ gap: 60, text: 200, wordCap: 320, lineGap: 3, spread: 18, marker: "lg", textGap: 8 });
const BADGE = "md";
const NOTE = Object.freeze({ text: "Stages read bottom-up · schematic shape", gap: 12 });

const pointsPath = (points, close = true) => `M${points.map((point) => point.map(roundCoordinate).join(" ")).join("L")}${close ? "Z" : ""}`;

function hullProfile(count) {
  const radius = HULL.radius, noseHeight = radius * HULL.nose, capY = noseHeight * HULL.cap, cabinBottom = noseHeight + radius * HULL.cabin;
  const bandsBottom = cabinBottom + count * HULL.band, baseY = bandsBottom + HULL.skirt;
  const halfWidth = (y) => (y <= noseHeight
    ? radius * (1 - (1 - y / noseHeight) ** HULL.noseBend)
    : radius * (1 - HULL.taper * ((y - noseHeight) / (baseY - noseHeight)) ** 2));
  return { radius, noseHeight, capY, cabinBottom, bandsBottom, baseY, halfWidth };
}

export function layoutRocketBodyBands({ stages }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const count = stages.length, hull = hullProfile(count), { radius, halfWidth, baseY } = hull;
  const badgeSize = BADGE_SIZES[BADGE].badgeSize;

  const seam = (y, from, to) => Array.from({ length: HULL.arcSamples + 1 }, (_, index) => {
    const angle = from + (to - from) * index / HULL.arcSamples, width = halfWidth(y);
    return [width * Math.cos(angle), y + HULL.tilt * width * Math.sin(angle)];
  });
  const silhouette = (y0, y1, side) => {
    const steps = Math.max(1, Math.ceil(Math.abs(y1 - y0) / HULL.step));
    return Array.from({ length: steps + 1 }, (_, index) => {
      const y = y0 + (y1 - y0) * index / steps;
      return [side * halfWidth(y), y];
    });
  };
  const section = (top, bottom) => pointsPath([...seam(top, Math.PI, 0), ...silhouette(top, bottom, 1), ...seam(bottom, 0, Math.PI), ...silhouette(bottom, top, -1)]);
  const frontCenter = (y) => y + HULL.tilt * halfWidth(y);

  const bandTop = (stageIndex) => hull.cabinBottom + (count - 1 - stageIndex) * HULL.band;
  const sections = [
    { kind: "dark", top: 0, bottom: hull.capY },
    { kind: "cabin", top: hull.capY, bottom: hull.cabinBottom },
    ...stages.map((_, index) => ({ kind: "stage", index, top: bandTop(index), bottom: bandTop(index) + HULL.band })).reverse(),
    { kind: "dark", top: hull.bandsBottom, bottom: baseY },
  ].map((part) => ({ ...part, path: section(part.top, part.bottom), seam: part.top > 0 ? pointsPath(seam(part.top, Math.PI, 0), false) : null }));

  const outline = pointsPath([...silhouette(0, baseY, -1), ...seam(baseY, Math.PI, 0), ...silhouette(baseY, 0, 1)]);
  const sheenEdge = (side) => {
    const top = hull.noseHeight * 0.35, bottom = hull.bandsBottom;
    return Array.from({ length: SHADE.sheenSamples + 1 }, (_, index) => {
      const along = index / SHADE.sheenSamples, y = top + (bottom - top) * along;
      return [-(SHADE.sheen + side * SHADE.sheenWidth * Math.sin(Math.PI * along) / 2) * halfWidth(y), y];
    });
  };
  const sheen = pointsPath([...sheenEdge(-1), ...sheenEdge(1).reverse()]);

  const portholeY = (frontCenter(hull.capY) + frontCenter(hull.cabinBottom)) / 2;
  const porthole = { y: roundCoordinate(portholeY), radius: roundCoordinate(radius * PORTHOLE.radius) };

  const base = halfWidth(baseY);
  const fin = (side) => {
    const rootY = baseY - FIN.root, span = radius * FIN.span, drop = radius * FIN.drop;
    const at = (across, y) => [side * across, y];
    const points = {
      root: at(halfWidth(rootY) - 10, rootY), bulge: at(halfWidth(rootY) + span * 0.55, rootY + FIN.root * 0.55), tip: at(base + span, baseY + drop),
      sweep: at(base + span * 0.2, baseY + drop * 0.38), foot: at(base * FIN.inner, baseY + drop * 0.45), heel: at(base * FIN.inner, baseY - 10),
    };
    const p = (point) => point.map(roundCoordinate).join(" ");
    return { side, path: `M${p(points.root)}Q${p(points.bulge)} ${p(points.tip)}Q${p(points.sweep)} ${p(points.foot)}L${p(points.heel)}Z`, reach: base + span, bottom: baseY + drop };
  };
  const fins = [fin(-1), fin(1)];

  const nozzleTop = base * NOZZLE.top, nozzleBottom = radius * NOZZLE.bottom, nozzleHeight = radius * NOZZLE.height;
  const mouthY = frontCenter(baseY) + nozzleHeight;
  const mouth = Array.from({ length: HULL.arcSamples + 1 }, (_, index) => {
    const angle = Math.PI * index / HULL.arcSamples;
    return [nozzleBottom * Math.cos(angle), mouthY + HULL.tilt * nozzleBottom * Math.sin(angle)];
  });
  const flare = mouthY - nozzleHeight * 0.25;
  const [mouthStart, ...mouthRest] = mouth.map((point) => point.map(roundCoordinate).join(" "));
  const [shoulder, flareY] = [nozzleTop, flare].map(roundCoordinate);
  const nozzle = `M${-shoulder} ${baseY}L${shoulder} ${baseY}Q${shoulder} ${flareY} ${mouthStart}L${mouthRest.join("L")}Q${-shoulder} ${flareY} ${-shoulder} ${baseY}Z`;
  const rim = pointsPath(mouth, false);

  const flameWidth = nozzleBottom * FLAME.width, flameLength = radius * FLAME.length;
  const teardrop = (width, length) => {
    const [y0, belly, taper, tip, pinch] = [mouthY, mouthY + length * 0.45, mouthY + length * 0.8, mouthY + length, width * 0.25].map(roundCoordinate);
    const edge = roundCoordinate(width);
    return `M${-edge} ${y0}C${-edge} ${belly} ${-pinch} ${taper} 0 ${tip}C${pinch} ${taper} ${edge} ${belly} ${edge} ${y0}Z`;
  };
  const flames = FLAME.layers.map((layer) => ({ pale: layer.pale, path: teardrop(flameWidth * layer.across, flameLength * layer.along) }));

  const flameTip = mouthY + flameLength;
  const puffs = SMOKE.puffs.map(([across, down, size]) => ({ x: roundCoordinate(across * radius), y: roundCoordinate(flameTip + down * radius), r: roundCoordinate(size * radius) }));
  const smokeReach = Math.max(...puffs.map((puff) => Math.abs(puff.x) + puff.r + SMOKE.edge));
  const smokeBottom = Math.max(...puffs.map((puff) => puff.y + puff.r + SMOKE.edge));

  const blocks = stages.map((stage) => {
    const title = wrapLines(stage.title, { style: style.title, maxWidth: CALLOUT.text, wordCap: CALLOUT.wordCap, measureText });
    const description = wrapLines(stage.description, { style: TYPE_SCALE.small, maxWidth: CALLOUT.text, wordCap: CALLOUT.wordCap, measureText });
    return { title, description, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + CALLOUT.lineGap + description.height };
  });
  const sideOf = (index) => (index % 2 === 0 ? 1 : -1);
  const markerReach = markerExtent(CALLOUT.marker);
  const labels = [-1, 1].flatMap((side) => {
    const members = stages.map((_, index) => index).filter((index) => sideOf(index) === side);
    const centers = members.map((index) => bandTop(index) + HULL.band / 2);
    const tops = spreadLabels(members.map((index, order) => ({ center: centers[order], height: blocks[index].height })), { top: -Infinity, gap: CALLOUT.spread });
    return members.map((index, order) => {
      const block = blocks[index], y = centers[order], edge = side * halfWidth(y), textX = side * (radius + CALLOUT.gap), top = tops[order];
      return {
        index, side, block, anchor: side > 0 ? "start" : "end", textX: roundCoordinate(textX),
        titleY: roundCoordinate(top), descriptionY: roundCoordinate(top + block.title.height + CALLOUT.lineGap), top, bottom: top + block.height,
        marker: { x: roundCoordinate(edge), y: roundCoordinate(y), label: measureMarkerLabel(String(index + 1), { size: CALLOUT.marker, measureText }) },
        leader: { x1: roundCoordinate(edge + side * markerReach), y1: roundCoordinate(y), x2: roundCoordinate(textX - side * CALLOUT.textGap), y2: roundCoordinate(top + block.height / 2) },
      };
    });
  }).sort((first, second) => first.index - second.index);

  const badges = stages.map((_, index) => {
    const centerY = (frontCenter(bandTop(index)) + frontCenter(bandTop(index) + HULL.band)) / 2;
    return { x: roundCoordinate(-badgeSize / 2), y: roundCoordinate(centerY - badgeSize / 2) };
  });

  const note = wrapLines(localize(NOTE.text), { style: TYPE_SCALE.small, maxWidth: 2 * smokeReach, measureText });
  const noteY = smokeBottom + NOTE.gap;
  const columnWidth = (side) => Math.max(...labels.filter((label) => label.side === side).map((label) => label.block.width));
  const reach = (side) => Math.max(radius + CALLOUT.gap + columnWidth(side), smokeReach, ...fins.map((part) => part.reach), note.width / 2);
  const left = reach(-1), right = reach(1);
  const top = Math.min(0, ...labels.map((label) => label.top));
  const bottom = Math.max(noteY + note.height, ...labels.map((label) => label.bottom));
  return {
    width: evenCeil(left + right + padding * 2), height: evenCeil(bottom - top + padding * 2),
    shiftX: roundCoordinate(padding + left), shiftY: roundCoordinate(padding - top),
    sections, outline, sheen, porthole, fins, nozzle, rim, flames, puffs, labels, badges, note, noteY: roundCoordinate(noteY),
    icons: stages.map((stage) => stage.icon), count,
  };
}

function sectionStops(base, light, ink) {
  return [
    [0, mixHex(base, ink, SHADE.rim)], [SHADE.litAt, mixHex(base, light, SHADE.lit)], [SHADE.baseAt, base], [1, mixHex(base, ink, SHADE.shade)],
  ];
}

function HorizontalGradient({ id, stops }) {
  return <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">
    {stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />)}
  </linearGradient>;
}

export function RocketBodyBandsBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong, light = dark ? colors.strong : colors.surface;
  const tones = seriesColors(layout.count, { palette: options.palette || colors.palette, theme });
  const metal = mixHex(light, ink, PAINT.dark), cabin = mixHex(light, ink, PAINT.cabin);
  const flame = paletteColor("amber");
  const baseOf = (part) => (part.kind === "stage" ? tones[part.index] : part.kind === "cabin" ? cabin : metal);
  const gradient = (base) => {
    const stops = sectionStops(base, light, ink);
    return { id: scopedId("rocket-hull", stops.map(([, color]) => color)), stops };
  };
  const fills = layout.sections.map((part) => gradient(baseOf(part)));
  const finFills = [gradient(metal), gradient(mixHex(metal, ink, FIN.rightShade))];
  const nozzleFill = gradient(mixHex(metal, light, 0.12));
  const paint = (fill) => (dark ? fill.stops[2][1] : `url(#${fill.id})`);
  const edge = mixHex(colors.edge, ink, PAINT.edge);
  const smokeEdge = colors.edge, smokeBody = mixHex(light, ink, SMOKE.shade);
  const unique = [...new Map([...fills, ...finFills, nozzleFill].map((fill) => [fill.id, fill])).values()];
  const { porthole } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(${layout.shiftX} ${layout.shiftY})`}>
      <defs>{unique.map((fill) => <HorizontalGradient key={fill.id} id={fill.id} stops={fill.stops} />)}</defs>
      {layout.flames.map((part, index) => <path key={index} d={part.path} fill={mixHex(flame, light, part.pale)} />)}
      {layout.puffs.map((puff, index) => <circle key={index} cx={puff.x} cy={puff.y} r={puff.r + SMOKE.edge} fill={smokeEdge} />)}
      {layout.puffs.map((puff, index) => <circle key={index} cx={puff.x} cy={puff.y} r={puff.r} fill={smokeBody} />)}
      {layout.puffs.map((puff, index) => <circle key={index} cx={roundCoordinate(puff.x - puff.r * SMOKE.crown)} cy={roundCoordinate(puff.y - puff.r * SMOKE.crown)} r={roundCoordinate(puff.r * SMOKE.crownScale)} fill={light} />)}
      <path d={layout.nozzle} fill={paint(nozzleFill)} stroke={edge} strokeWidth={1} strokeLinejoin="round" />
      <path d={layout.rim} fill="none" stroke={mixHex(metal, ink, 0.3)} strokeWidth={NOZZLE.rim} strokeLinecap="round" />
      {layout.fins.map((part, index) => <g key={part.side}>
        <path d={part.path} transform={`translate(${-part.side * FIN.thickness} ${FIN.thickness / 2})`} fill={mixHex(metal, ink, FIN.edgeShade)} />
        <path d={part.path} fill={paint(finFills[index])} stroke={edge} strokeWidth={1} strokeLinejoin="round" />
      </g>)}
      {layout.sections.map((part, index) => <path key={index} d={part.path} fill={paint(fills[index])} />)}
      {!dark && layout.sections.map((part, index) => part.seam && <g key={index}>
        <path d={part.seam} fill="none" stroke={ink} strokeOpacity={SHADE.seam} strokeWidth={1.5} />
        <path d={part.seam} transform="translate(0 1.5)" fill="none" stroke={light} strokeOpacity={SHADE.seamLight} strokeWidth={1} />
      </g>)}
      {!dark && <path d={layout.sheen} fill={light} fillOpacity={SHADE.sheenOpacity} />}
      <path d={layout.outline} fill="none" stroke={edge} strokeWidth={1} strokeLinejoin="round" />
      <circle cx={0} cy={porthole.y} r={porthole.radius + PORTHOLE.ring / 2} fill={metal} stroke={edge} strokeWidth={1} />
      <circle cx={0} cy={porthole.y} r={porthole.radius - PORTHOLE.ring / 2} fill={mixHex(colors.accent, light, PORTHOLE.glass)} />
      <circle cx={roundCoordinate(-porthole.radius * 0.18)} cy={roundCoordinate(porthole.y - porthole.radius * 0.18)} r={roundCoordinate(porthole.radius * PORTHOLE.glint)} fill={light} fillOpacity={0.45} />
      {layout.labels.map((label) => <Connector key={label.index} x1={label.leader.x1} y1={label.leader.y1} x2={label.leader.x2} y2={label.leader.y2}
        route={label.leader.y1 === label.leader.y2 ? "straight" : "elbow"} color={colors.muted} lineWidth={1} />)}
      {layout.badges.map((badge, index) => <Badge key={index} icon={layout.icons[index]} size={BADGE} x={badge.x} y={badge.y} radius="full" color={tones[index]} />)}
      {layout.labels.map((label) => <g key={label.index}>
        <Marker x={label.marker.x} y={label.marker.y} size={CALLOUT.marker} label={label.marker.label} color={tones[label.index]} />
        <TextLines textLines={label.block.title} x={label.textX} y={label.titleY} anchor={label.anchor} textColor={accentShade(tones[label.index], theme)} />
        <TextLines textLines={label.block.description} x={label.textX} y={label.descriptionY} anchor={label.anchor} textColor={colors.muted} />
      </g>)}
      <TextLines textLines={layout.note} x={0} y={layout.noteY} anchor="middle" textColor={colors.muted} />
    </g>
  </g>;
}
