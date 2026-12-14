import React from "react";
import {
  Badge, BADGE_SIZES, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, mixHex, paletteColor, roundCoordinate, seriesColors, styleGeometry, styleText, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The glass is a circle of radius that meets the neck at shoulder degrees below its middle; the neck narrows to neck of
// the radius at drop radii below the center.
const BULB = Object.freeze({ radius: 96, shoulder: 32, neck: 0.42, drop: 1.42, pull: 0.62, highlight: 0.62, highlightWidth: 7, highlightOpacity: 0.45, filament: 0.22, filamentLoop: 0.13 });
// The screw base: bands of band height, each a little narrower, then the cap.
const BASE = Object.freeze({ bands: 3, band: 15, gap: 3, narrow: 3, cap: 22, radius: 7 });
// Links leave rings on the glass spread across spread degrees per side and curve to discs that stand gap px out, the
// middle disc furthest; the text sits textGap past the disc.
const LINK = Object.freeze({ spread: 64, ring: 5.5, ringLine: 2, line: 2, gap: 120, bow: 26, disc: "xl", textGap: 14, text: 210, wordCap: 330, rowGap: 22, titleGap: 3 });

export function layoutLightbulbHub({ satellites }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const discSize = BADGE_SIZES[LINK.disc].badgeSize;
  const blocks = satellites.map((satellite) => {
    const title = wrapLines(satellite.title, { style: style.title, maxWidth: LINK.text, wordCap: LINK.wordCap, measureText });
    const description = wrapLines(satellite.description, { style: TYPE_SCALE.small, maxWidth: LINK.text, wordCap: LINK.wordCap, measureText });
    return { title, description, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + LINK.titleGap + description.height };
  });
  const leftCount = Math.ceil(satellites.length / 2);
  const sides = [satellites.slice(0, leftCount).map((_, index) => index), satellites.slice(leftCount).map((_, index) => leftCount + index)];
  const textWidth = Math.max(...blocks.map((block) => block.width));
  const rowHeight = Math.max(discSize, ...blocks.map((block) => block.height)) + LINK.rowGap;
  const rows = Math.max(...sides.map((side) => side.length));
  const R = BULB.radius;
  const cx = Math.round(padding + textWidth + LINK.textGap + discSize + LINK.gap + R);
  const glassTop = R, neckY = R * BULB.drop;
  const baseHeight = BASE.bands * (BASE.band + BASE.gap) + BASE.cap;
  const bulbHeight = glassTop + neckY + baseHeight;
  const contentHeight = Math.max(bulbHeight, rows * rowHeight - LINK.rowGap);
  const cy = Math.round(padding + (contentHeight - bulbHeight) / 2 + glassTop);

  const shoulder = BULB.shoulder * Math.PI / 180;
  const left = [cx - R * Math.cos(shoulder), cy + R * Math.sin(shoulder)], right = [cx + R * Math.cos(shoulder), cy + R * Math.sin(shoulder)];
  const neckHalf = R * BULB.neck, neckBottom = cy + neckY;
  const point = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
  const glass = `M${point(left)}A${R} ${R} 0 1 1 ${point(right)}C${point([right[0] - R * 0.05, right[1] + R * BULB.pull * 0.6])} ${point([cx + neckHalf, neckBottom - R * BULB.pull * 0.5])} ${point([cx + neckHalf, neckBottom])}L${point([cx - neckHalf, neckBottom])}C${point([cx - neckHalf, neckBottom - R * BULB.pull * 0.5])} ${point([left[0] + R * 0.05, left[1] + R * BULB.pull * 0.6])} ${point(left)}Z`;
  const highlight = `M${point([cx - R * BULB.highlight * Math.cos(1.0), cy - R * BULB.highlight * Math.sin(1.0) + R * 0.32])}A${R * BULB.highlight} ${R * BULB.highlight} 0 0 1 ${point([cx - R * BULB.highlight * Math.cos(1.9) * -0.1, cy - R * BULB.highlight])}`;
  const filamentTop = cy + R * 0.18, loop = R * BULB.filamentLoop, legs = R * BULB.filament;
  const filament = [-1, 1].map((side) => `M${point([cx + side * legs * 0.45, neckBottom])}L${point([cx + side * legs * 0.45, filamentTop + loop])}C${point([cx + side * legs * 0.45, filamentTop - loop * 1.2])} ${point([cx + side * (legs + loop * 1.6), filamentTop - loop * 1.2])} ${point([cx + side * (legs + loop * 0.4), filamentTop + loop * 0.8])}C${point([cx + side * legs * 0.9, filamentTop + loop * 1.8])} ${point([cx + side * legs * 0.2, filamentTop + loop * 0.4])} ${point([cx, filamentTop + loop * 0.3])}`);
  let bandTop = neckBottom + BASE.gap;
  const bands = Array.from({ length: BASE.bands }, (_, index) => {
    const half = neckHalf + 4 - index * BASE.narrow, band = { x: cx - half, y: bandTop, width: half * 2, height: BASE.band };
    bandTop += BASE.band + BASE.gap;
    return band;
  });
  const capHalf = neckHalf - BASE.bands * BASE.narrow;
  const cap = `M${point([cx - capHalf, bandTop])}L${point([cx + capHalf, bandTop])}L${point([cx + capHalf * 0.7, bandTop + BASE.cap * 0.75])}Q${point([cx, bandTop + BASE.cap * 1.15])} ${point([cx - capHalf * 0.7, bandTop + BASE.cap * 0.75])}Z`;

  const centerRow = cy + R * 0.25;
  const links = sides.flatMap((members, sideIndex) => {
    const side = sideIndex ? 1 : -1;
    return members.map((index, order) => {
      const offset = order - (members.length - 1) / 2;
      const y = centerRow + offset * rowHeight;
      const angle = (offset / Math.max(1, (members.length - 1) / 2)) * (LINK.spread / 2) * Math.PI / 180;
      const ring = [cx + side * R * Math.cos(angle), cy + R * 0.05 + R * Math.sin(angle)];
      const discCenterX = cx + side * (R + LINK.gap + discSize / 2 - Math.abs(offset) * LINK.bow);
      const end = [discCenterX - side * discSize / 2, y];
      const middle = (ring[0] + end[0]) / 2;
      const block = blocks[index];
      const textX = discCenterX + side * (discSize / 2 + LINK.textGap);
      return {
        index, side, block, anchor: side > 0 ? "start" : "end",
        ring: ring.map(roundCoordinate),
        path: `M${point([ring[0] + side * LINK.ring, ring[1]])}C${point([middle, ring[1]])} ${point([middle, end[1]])} ${point(end)}`,
        discX: roundCoordinate(discCenterX - discSize / 2), discY: roundCoordinate(y - discSize / 2),
        textX: roundCoordinate(textX), titleY: roundCoordinate(y - block.height / 2),
        extent: side > 0 ? textX + block.width : textX - block.width,
      };
    });
  });
  const rightEdge = Math.max(cx + R, ...links.map((link) => link.extent));
  const topEdge = Math.min(cy - R, ...links.map((link) => link.titleY), ...links.map((link) => link.discY));
  const bottomEdge = Math.max(bandTop + BASE.cap, ...links.map((link) => link.titleY + link.block.height), ...links.map((link) => link.discY + discSize));
  const shift = padding - topEdge;
  return {
    width: evenCeil(rightEdge + padding), height: evenCeil(bottomEdge + shift + padding), shift: roundCoordinate(shift),
    glass, highlight, filament, bands, cap, links, icons: satellites.map((satellite) => satellite.icon),
  };
}

export function LightbulbHubBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const tones = seriesColors(layout.links.length, { palette: options.palette || colors.palette, theme });
  const glass = paletteColor("amber"), metal = colors.edge;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <g transform={`translate(0 ${layout.shift})`}>
      {layout.links.map((link) => <path key={link.index} d={link.path} fill="none" stroke={tones[link.index]} strokeWidth={LINK.line} strokeLinecap="round" />)}
      <path d={layout.glass} fill={glass} stroke={mixHex(glass, colors.strong, 0.12)} strokeWidth={1.5} strokeLinejoin="round" />
      <path d={layout.highlight} fill="none" stroke={colors.surface} strokeOpacity={BULB.highlightOpacity} strokeWidth={BULB.highlightWidth} strokeLinecap="round" />
      {layout.filament.map((path, index) => <path key={index} d={path} fill="none" stroke={mixHex(glass, colors.surface, 0.75)} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />)}
      {layout.bands.map((band, index) => <rect key={index} x={band.x} y={band.y} width={band.width} height={band.height} rx={BASE.radius} fill={index % 2 ? mixHex(metal, colors.strong, 0.18) : mixHex(metal, colors.surface, 0.2)} />)}
      <path d={layout.cap} fill={colors.strong} />
      {layout.links.map((link) => {
        const tone = tones[link.index];
        return <g key={link.index}>
          <circle cx={link.ring[0]} cy={link.ring[1]} r={LINK.ring} fill={colors.surface} stroke={tone} strokeWidth={LINK.ringLine} />
          <circle cx={link.ring[0]} cy={link.ring[1]} r={2} fill={tone} />
          <Badge icon={layout.icons[link.index]} size={LINK.disc} x={link.discX} y={link.discY} radius="full" color={tone} variant="solid" />
          <TextLines textLines={link.block.title} x={link.textX} y={link.titleY} anchor={link.anchor} textColor={accentShade(tone, theme)} />
          <TextLines textLines={link.block.description} x={link.textX} y={link.titleY + link.block.title.height + LINK.titleGap} anchor={link.anchor} textColor={colors.muted} />
        </g>;
      })}
    </g>
  </g>;
}
