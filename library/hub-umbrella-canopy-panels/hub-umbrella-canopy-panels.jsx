import React from "react";
import {
  BADGE_SIZES, Badge, Connector, Marker, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, markerExtent, mixHex, paletteColor, roundCoordinate, scopedId,
  seriesColors, smoothPath, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The canopy: a spherical cap seen slightly from above. Its rim has the radius (grown by growth until every badge fits its
// panel) and hangs rise radii below the apex; meridians run arc radians down the sphere, the visible panels span sweep
// radians either side of the front, and the front rim sags tilt radii lower than the sides. Between rib tips the fabric
// lifts by scallop of the chord.
const CANOPY = Object.freeze({ radius: 280, growth: 6, maxRadius: 440, rise: 0.5, arc: 1.2, sweep: 1.1, tilt: 0.16, samples: 16, scallop: 0.13, seam: 1, outline: 1.5, solve: 30 });
// One light from the upper left at angle radians: a panel face turned toward it lightens past litFrom by up to lift, one
// turned away darkens by up to shade; the dome is lit by crown near the apex and darkens by depth toward the rim.
const LIGHT = Object.freeze({ angle: -0.5, litFrom: 0.8, lift: 0.5, shade: 0.3, crown: 0.34, crownTo: 0.4, depth: 0.2 });
// The ferrule spike rises height px over the apex cap; rib tips are small beads.
const FERRULE = Object.freeze({ height: 20, base: 6, cap: 12, capHeight: 5, tip: 3.5 });
// The shaft reaches at least reach radii below the lowest rim point; the J handle bends round a hook radius and rises
// back rise px, width px thick.
const SHAFT = Object.freeze({ width: 4, reach: 0.72, clear: 12, grip: 46, gripWidth: 11, hook: 17, rise: 14, gap: 18 });
// Each panel holds a badge inset px clear of its seams and scallop; a leader drops from it to a label row beneath the
// canopy, rows pitch apart starting drop px below the rim, gap px from the outermost leader to the text column.
const LINK = Object.freeze({ badge: "lg", inset: 6, drop: 22, gap: 18, textGap: 8, text: 200, wordCap: 330, rowGap: 18, titleGap: 3, line: 1.5, marker: "sm", radius: 8 });
// The sheltered plate on the shaft: its badge, the gap to the title, the title wrap width, and padding.
const PLATE = Object.freeze({ badge: "sm", gap: 8, text: 180, wordCap: 280, padX: 12, padY: 8, radius: 10 });

function canopyShape(radius) {
  const height = radius * CANOPY.rise, { arc, sweep, tilt } = CANOPY;
  const point = (share, along) => {
    const polar = along * arc, reach = radius * Math.sin(polar) / Math.sin(arc), azimuth = share * sweep;
    return [reach * Math.sin(azimuth) / Math.sin(sweep), height * (1 - Math.cos(polar)) / (1 - Math.cos(arc)) + tilt * reach * (Math.cos(azimuth) - Math.cos(sweep))];
  };
  const meridian = (share) => Array.from({ length: CANOPY.samples + 1 }, (_, index) => point(share, index / CANOPY.samples));
  const xAt = (share, y) => {
    let low = 0, high = 1;
    for (let step = 0; step < CANOPY.solve; step += 1) {
      const middle = (low + high) / 2;
      if (point(share, middle)[1] < y) low = middle; else high = middle;
    }
    return point(share, (low + high) / 2)[0];
  };
  return { radius, point, meridian, xAt };
}

function scallop(from, to) {
  const lift = Math.hypot(to[0] - from[0], to[1] - from[1]) * CANOPY.scallop * 2;
  const control = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - lift];
  const yAt = (x) => {
    const t = (x - from[0]) / (to[0] - from[0]);
    return (1 - t) ** 2 * from[1] + 2 * t * (1 - t) * control[1] + t ** 2 * to[1];
  };
  return { control, yAt };
}

function placePanels(shape, shares, badgeSize) {
  const tips = shares.map((share) => shape.point(share, 1));
  return tips.slice(0, -1).map((tip, position) => {
    const next = tips[position + 1], edge = scallop(tip, next);
    const crest = edge.yAt((tip[0] + next[0]) / 2);
    const y = crest - LINK.inset - badgeSize / 2;
    const span = (at) => [shape.xAt(shares[position], at), shape.xAt(shares[position + 1], at)];
    const [topLeft, topRight] = span(y - badgeSize / 2), [left, right] = span(y);
    return { position, edge, y, x: (left + right) / 2, room: topRight - topLeft - badgeSize - LINK.inset * 2 };
  });
}

export function layoutUmbrella({ satellites, hub }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const badgeSize = BADGE_SIZES[LINK.badge].badgeSize;
  const blocks = satellites.map((satellite) => {
    const title = wrapLines(satellite.title, { style: style.title, maxWidth: LINK.text, wordCap: LINK.wordCap, measureText });
    const description = wrapLines(satellite.description, { style: TYPE_SCALE.small, maxWidth: LINK.text, wordCap: LINK.wordCap, measureText });
    return { title, description, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + LINK.titleGap + description.height };
  });
  const count = satellites.length, leftCount = Math.ceil(count / 2);
  const shares = Array.from({ length: count + 1 }, (_, index) => -1 + (2 * index) / count);

  let shape = canopyShape(CANOPY.radius), panels = placePanels(shape, shares, badgeSize);
  while (Math.min(...panels.map((panel) => panel.room)) < 0) {
    if (shape.radius >= CANOPY.maxRadius) throw new Error(`Umbrella canopy cannot hold ${count} badges`);
    shape = canopyShape(shape.radius + CANOPY.growth);
    panels = placePanels(shape, shares, badgeSize);
  }
  const { radius } = shape;
  const tips = shares.map((share) => shape.point(share, 1));
  const rimBottom = Math.max(...tips.map((tip) => tip[1]));
  const pitch = Math.max(...blocks.map((block) => block.height)) + LINK.rowGap;
  const rowsTop = rimBottom + LINK.drop;
  const badgeRadius = badgeSize / 2, markerReach = markerExtent(LINK.marker);

  const links = panels.map((panel) => {
    const side = panel.position < leftCount ? -1 : 1;
    const row = side < 0 ? panel.position : count - 1 - panel.position;
    const dropX = Math.abs(panel.x) < SHAFT.clear ? side * SHAFT.clear : panel.x;
    const offset = dropX - panel.x;
    return {
      index: panel.position, side, row, dropX, badgeX: panel.x, badgeY: panel.y,
      start: panel.y + Math.sqrt(badgeRadius ** 2 - offset ** 2), exit: panel.edge.yAt(dropX), rowY: rowsTop + row * pitch + pitch / 2 - LINK.rowGap / 2,
    };
  });
  const sideLinks = [-1, 1].map((side) => links.filter((link) => link.side === side));
  const textEdge = sideLinks.map((members, sideIndex) => (sideIndex ? Math.max(...members.map((link) => link.dropX)) + markerReach + LINK.gap : Math.min(...members.map((link) => link.dropX)) - markerReach - LINK.gap));
  const sideWidth = sideLinks.map((members) => Math.max(0, ...members.map((link) => blocks[link.index].width)));
  const rowsBottom = Math.max(...links.map((link) => link.rowY + blocks[link.index].height / 2));

  const plateText = hub && wrapLines(hub.title, { style: TYPE_SCALE.bodyStrong, maxWidth: PLATE.text, wordCap: PLATE.wordCap, measureText });
  const plateBadge = BADGE_SIZES[PLATE.badge].badgeSize;
  const plate = plateText && (() => {
    const width = evenCeil(PLATE.padX * 2 + plateBadge + PLATE.gap + plateText.width);
    const height = evenCeil(PLATE.padY * 2 + Math.max(plateBadge, plateText.height));
    return { width, height, x: -width / 2, y: roundCoordinate(rowsBottom + SHAFT.gap) };
  })();
  const gripTop = Math.max(plate ? plate.y + plate.height + SHAFT.gap : rowsBottom + SHAFT.gap, rimBottom + radius * SHAFT.reach);
  const gripBottom = gripTop + SHAFT.grip;
  const hookReach = gripBottom + SHAFT.hook + SHAFT.gripWidth / 2;

  const left = Math.min(-radius, textEdge[0] - sideWidth[0], plate ? plate.x : 0);
  const right = Math.max(radius, textEdge[1] + sideWidth[1], plate ? -plate.x : 0, SHAFT.hook * 2 + SHAFT.gripWidth / 2);
  const top = -FERRULE.height;
  const cx = roundCoordinate(padding - left), dy = roundCoordinate(padding - top);
  const at = ([x, y]) => [roundCoordinate(cx + x), roundCoordinate(dy + y)];
  const reversed = (points) => smoothPath([...points].reverse()).replace(/^M/, "L");
  const meridians = shares.map((share) => shape.meridian(share).map(at));
  const edgeTo = (position) => {
    const control = at(panels[position].edge.control), tip = at(tips[position + 1]);
    return `Q${control.join(" ")} ${tip.join(" ")}`;
  };
  const panelPaths = panels.map(({ position }) => `${smoothPath(meridians[position])}${edgeTo(position)}${reversed(meridians[position + 1])}Z`);
  const outline = `${smoothPath(meridians[0])}${panels.map(({ position }) => edgeTo(position)).join("")}${reversed(meridians[count])}Z`;
  const angles = panels.map(({ position }) => [shares[position], (shares[position] + shares[position + 1]) / 2, shares[position + 1]].map((share) => share * CANOPY.sweep));

  return {
    width: evenCeil(cx + right + padding), height: evenCeil(dy + hookReach + padding),
    cx, apexY: dy, rimY: roundCoordinate(dy + rimBottom), panelPaths, outline, angles, tips: tips.map(at),
    links: links.map((link) => {
      const block = blocks[link.index], textX = roundCoordinate(cx + textEdge[link.side < 0 ? 0 : 1]);
      return {
        ...link, block, anchor: link.side < 0 ? "end" : "start", textX, titleY: roundCoordinate(dy + link.rowY - block.height / 2),
        badgeX: roundCoordinate(cx + link.badgeX - badgeRadius), badgeY: roundCoordinate(dy + link.badgeY - badgeRadius),
        dropX: roundCoordinate(cx + link.dropX), start: roundCoordinate(dy + link.start), exit: roundCoordinate(dy + link.exit), rowY: roundCoordinate(dy + link.rowY),
        endX: roundCoordinate(textX - link.side * LINK.textGap),
      };
    }),
    plate: plate && { ...plate, x: roundCoordinate(cx + plate.x), y: roundCoordinate(dy + plate.y), text: plateText, icon: hub.icon },
    gripTop: roundCoordinate(dy + gripTop), gripBottom: roundCoordinate(dy + gripBottom),
    icons: satellites.map((satellite) => satellite.icon),
    clip: scopedId("umbrella-canopy", [cx, dy, radius, count]),
  };
}

function panelTone(tone, angle, light, ink) {
  const facing = Math.cos(angle - LIGHT.angle);
  return facing >= LIGHT.litFrom
    ? mixHex(tone, light, ((facing - LIGHT.litFrom) / (1 - LIGHT.litFrom)) * LIGHT.lift)
    : mixHex(tone, ink, ((LIGHT.litFrom - facing) / LIGHT.litFrom) * LIGHT.shade);
}

function Handle({ layout, wood, ink, light }) {
  const { cx, gripTop, gripBottom } = layout;
  const hook = `M${cx} ${gripTop}V${gripBottom}A${SHAFT.hook} ${SHAFT.hook} 0 0 0 ${cx + SHAFT.hook * 2} ${gripBottom}V${gripBottom - SHAFT.rise}`;
  const lit = `M${cx - SHAFT.gripWidth / 4} ${gripTop + 4}V${gripBottom}`;
  return <g>
    <path d={hook} fill="none" stroke={mixHex(wood, ink, 0.45)} strokeWidth={SHAFT.gripWidth + 2} strokeLinecap="round" />
    <path d={hook} fill="none" stroke={wood} strokeWidth={SHAFT.gripWidth} strokeLinecap="round" />
    <path d={lit} fill="none" stroke={mixHex(wood, light, 0.45)} strokeWidth={2} strokeLinecap="round" />
    <rect x={cx - SHAFT.gripWidth / 2 - 1} y={gripTop - 3} width={SHAFT.gripWidth + 2} height={6} rx={2} fill={mixHex(wood, ink, 0.55)} />
  </g>;
}

export function UmbrellaBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.surface : colors.strong, light = dark ? colors.strong : colors.surface;
  const tones = seriesColors(layout.links.length, { palette: options.palette || colors.palette, theme });
  const metal = mixHex(colors.edge, ink, 0.35), wood = mixHex(paletteColor("amber"), colors.muted, 0.4);
  const fills = layout.angles.map((angles, position) => {
    const stops = angles.map((angle) => panelTone(tones[position], angle, light, ink));
    return { id: scopedId("umbrella-panel", stops), stops };
  });
  const dome = scopedId("umbrella-dome", [light, ink, layout.apexY, layout.rimY]);
  const { cx, apexY, plate } = layout;
  const spike = `M${cx - FERRULE.base / 2} ${apexY - FERRULE.capHeight}L${cx} ${apexY - FERRULE.height}L${cx + FERRULE.base / 2} ${apexY - FERRULE.capHeight}Z`;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <defs>
      <clipPath id={layout.clip}><path d={layout.outline} /></clipPath>
      {fills.map(({ id, stops }) => <linearGradient key={id} id={id} x1="0" x2="1" y1="0" y2="0">
        {stops.map((stop, index) => <stop key={index} offset={index / 2} stopColor={stop} />)}
      </linearGradient>)}
      <linearGradient id={dome} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={apexY} y2={layout.rimY}>
        <stop offset="0" stopColor={light} stopOpacity={LIGHT.crown} />
        <stop offset={LIGHT.crownTo} stopColor={light} stopOpacity={0} />
        <stop offset="1" stopColor={ink} stopOpacity={LIGHT.depth} />
      </linearGradient>
    </defs>
    <path d={`M${cx} ${apexY}V${layout.gripTop}`} stroke={metal} strokeWidth={SHAFT.width} />
    {layout.panelPaths.map((path, position) => <path key={position} d={path} fill={dark ? fills[position].stops[1] : `url(#${fills[position].id})`}
      stroke={mixHex(tones[position], ink, 0.35)} strokeWidth={CANOPY.seam} strokeLinejoin="round" />)}
    {!dark && <g clipPath={`url(#${layout.clip})`}><rect x={0} y={apexY} width={layout.width} height={layout.rimY - apexY} fill={`url(#${dome})`} /></g>}
    <path d={layout.outline} fill="none" stroke={mixHex(colors.edge, ink, 0.3)} strokeWidth={CANOPY.outline} strokeLinejoin="round" />
    {layout.tips.map(([x, y], index) => <circle key={index} cx={x} cy={y} r={FERRULE.tip} fill={metal} />)}
    <path d={spike} fill={metal} />
    <rect x={cx - FERRULE.cap / 2} y={apexY - FERRULE.capHeight} width={FERRULE.cap} height={FERRULE.capHeight + 1} rx={2} fill={metal} />
    {layout.links.map((link) => {
      const tone = tones[link.index];
      return <g key={link.index}>
        {link.exit - link.start > 2 && <Connector x1={link.dropX} y1={link.start} x2={link.dropX} y2={link.exit} color={light} lineWidth={LINK.line} />}
        <Connector route="orthogonal" points={[[link.dropX, link.exit], [link.dropX, link.rowY], [link.endX, link.rowY]]} radius={LINK.radius} color={tone} lineWidth={LINK.line} />
        <Marker x={link.dropX} y={link.exit} size={LINK.marker} color={tone} />
        <Badge icon={layout.icons[link.index]} size={LINK.badge} x={link.badgeX} y={link.badgeY} radius="full" color={tone} />
        <TextLines textLines={link.block.title} x={link.textX} y={link.titleY} anchor={link.anchor} textColor={accentShade(tone, theme)} />
        <TextLines textLines={link.block.description} x={link.textX} y={link.titleY + link.block.title.height + LINK.titleGap} anchor={link.anchor} textColor={colors.muted} />
      </g>;
    })}
    {plate && <g>
      <Surface x={plate.x} y={plate.y} width={plate.width} height={plate.height} radius={PLATE.radius} />
      <Badge icon={plate.icon} size={PLATE.badge} x={plate.x + PLATE.padX} y={roundCoordinate(plate.y + (plate.height - BADGE_SIZES[PLATE.badge].badgeSize) / 2)} />
      <TextLines textLines={plate.text} x={plate.x + PLATE.padX + BADGE_SIZES[PLATE.badge].badgeSize + PLATE.gap} y={roundCoordinate(plate.y + (plate.height - plate.text.height) / 2)} textColor={colors.strong} />
    </g>}
    <Handle layout={layout} wood={wood} ink={ink} light={light} />
  </g>;
}
