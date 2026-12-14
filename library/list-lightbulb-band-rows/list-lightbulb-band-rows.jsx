import React from "react";
import {
  Badge, BADGE_SIZES, Surface, TYPE_SCALE, TextLines, evenCeil, measureBadgeLabel, mixHex, offsetBand, roundCoordinate, scopedId, seriesColors, styleGeometry, styleText, textOn,
  useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The glass is a circle of radius (at least minRadius) that leaves its arc shoulder degrees below its middle and runs down
// a waisted neck, tangent at both ends, to a flat bottom neck of the radius either side of the axis and drop radii below
// the center. pull sets how far the neck curve leaves the shoulder and enters the neck. The arc is sampled every step
// degrees and each neck curve in curve samples.
const GLASS = Object.freeze({ minRadius: 104, shoulder: 32, neck: 0.42, drop: 1.42, shoulderPull: 0.45, neckPull: 0.36, step: 3, curve: 24, rim: 1.25, rimMix: 0.55 });
// Glass light, on the light appearance only: a white sheen at lit opacity on the left fading out by fade of the width, and
// a shade at shaded opacity on the right; a highlight arc at arc of the radius, from start to end degrees, width of the radius.
const SHEEN = Object.freeze({ lit: 0.16, fade: 0.42, shaded: 0.12, arc: 0.74, start: 198, end: 244, width: 0.055, opacity: 0.5 });
// Bands are seam px apart; the channel opens gap px of panel between the glass and the rows, following the glass's outline.
const BAND = Object.freeze({ seam: 4, gap: 10, number: "md" });
// Row text starts padX past the glass's widest channel edge, padY inside the band at the least; the text column wraps at
// text px, widening to wordCap for one long word; the title sits titleGap above its description.
const ROW = Object.freeze({ padX: 18, padY: 11, text: 290, wordCap: 340, titleGap: 3 });
// The screw base, in radii of the glass: a collar of collar height overlapping the glass by overlap px, a threaded shell of
// threads turns at pitch with crests standing crest out, an insulator ring and a contact tip. Thread lines sag sag of the
// shell's half width toward the viewer.
const BASE = Object.freeze({ collar: 0.08, overlap: 2, collarFlare: 0.03, threads: 4, pitch: 0.1, crest: 0.028, sag: 0.06, insulator: 0.1, insulatorTaper: 0.72, tip: 0.065, tipWidth: 0.34, groove: 1.5 });
// Metal shading across the shell, as fractions of the theme's edge mixed toward the surface (lit) or the strong ink (shaded).
const METAL = Object.freeze({ lit: 0.55, mid: 0.15, shaded: 0.28, groove: 0.45, crest: 0.7 });

const point = ([x, y]) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;
const pointsPath = (points) => `M${points.map(point).join("L")}Z`;

function cubicPoints(start, first, second, end, samples) {
  return Array.from({ length: samples }, (_, index) => {
    const t = (index + 1) / samples, u = 1 - t;
    return [0, 1].map((axis) => u * u * u * start[axis] + 3 * u * u * t * first[axis] + 3 * u * t * t * second[axis] + t * t * t * end[axis]);
  });
}

// The glass's right outline from its apex down to the neck's right corner; the left is its mirror.
function rightContour(cx, cy, R) {
  const shoulder = GLASS.shoulder * Math.PI / 180;
  const arc = [];
  for (let degrees = -90; degrees < GLASS.shoulder; degrees += GLASS.step) {
    const angle = degrees * Math.PI / 180;
    arc.push([cx + R * Math.cos(angle), cy + R * Math.sin(angle)]);
  }
  const start = [cx + R * Math.cos(shoulder), cy + R * Math.sin(shoulder)];
  const neck = [cx + R * GLASS.neck, cy + R * GLASS.drop];
  const first = [start[0] - Math.sin(shoulder) * R * GLASS.shoulderPull, start[1] + Math.cos(shoulder) * R * GLASS.shoulderPull];
  const second = [neck[0], neck[1] - R * GLASS.neckPull];
  return [...arc, start, ...cubicPoints(start, first, second, neck, GLASS.curve)];
}

// Where a downward-running polyline crosses the horizontal line at y; past its rounded last sample it keeps that x.
function crossingX(line, y) {
  if (y >= line.at(-1)[1]) return line.at(-1)[0];
  for (let index = 1; index < line.length; index += 1) {
    const [x0, y0] = line[index - 1], [x1, y1] = line[index];
    if (y >= y0 && y <= y1 && y1 > y0) return x0 + (x1 - x0) * (y - y0) / (y1 - y0);
  }
  throw new Error(`The channel edge does not reach y ${y}`);
}

function rowPath(edge, top, bottom, right, radius) {
  const left = [[crossingX(edge, top), top], ...edge.filter(([, y]) => y > top && y < bottom), [crossingX(edge, bottom), bottom]];
  return `M${left.map(point).join("L")}L${point([right - radius, bottom])}A${radius} ${radius} 0 0 0 ${point([right, bottom - radius])}L${point([right, top + radius])}A${radius} ${radius} 0 0 0 ${point([right - radius, top])}Z`;
}

function screwBase(cx, top, R) {
  const neckHalf = R * GLASS.neck;
  const collar = { x: cx - neckHalf - R * BASE.collarFlare, y: top - BASE.overlap, width: 2 * (neckHalf + R * BASE.collarFlare), height: R * BASE.collar + BASE.overlap };
  const shellTop = collar.y + collar.height, pitch = R * BASE.pitch, crest = R * BASE.crest, shellBottom = shellTop + BASE.threads * pitch;
  const side = (direction, phase) => {
    const samples = [];
    for (let y = shellTop; y <= shellBottom + 0.01; y += pitch / 8) {
      const bulge = crest * (0.5 + 0.5 * Math.cos(2 * Math.PI * ((y - shellTop) / pitch - phase)));
      samples.push([cx + direction * (neckHalf + bulge), y]);
    }
    return samples;
  };
  const leftSide = side(-1, 0.75), rightSide = side(1, 0.25);
  const shell = pointsPath([...leftSide, ...rightSide.reverse()]);
  const threads = Array.from({ length: BASE.threads - 1 }, (_, turn) => {
    const y = shellTop + (turn + 0.75) * pitch, start = [cx - neckHalf, y], end = [cx + neckHalf, y + pitch / 2];
    const control = [cx, y + pitch / 4 + neckHalf * BASE.sag * 2];
    return `M${point(start)}Q${point(control)} ${point(end)}`;
  });
  const insulatorBottom = shellBottom + R * BASE.insulator, insulatorHalf = neckHalf * BASE.insulatorTaper;
  const insulator = pointsPath([[cx - neckHalf, shellBottom - 1], [cx + neckHalf, shellBottom - 1], [cx + insulatorHalf, insulatorBottom], [cx - insulatorHalf, insulatorBottom]]);
  const tipHalf = neckHalf * BASE.tipWidth, tipBottom = insulatorBottom + R * BASE.tip;
  const tip = `M${point([cx - tipHalf, insulatorBottom - 1])}L${point([cx + tipHalf, insulatorBottom - 1])}L${point([cx + tipHalf * 0.8, tipBottom - R * BASE.tip * 0.4])}Q${point([cx, tipBottom + R * BASE.tip * 0.25])} ${point([cx - tipHalf * 0.8, tipBottom - R * BASE.tip * 0.4])}Z`;
  return {
    collar: { ...Object.fromEntries(Object.entries(collar).map(([key, value]) => [key, roundCoordinate(value)])), radius: roundCoordinate(collar.height / 2.4) },
    shell, threads, insulator, tip, shellLeft: roundCoordinate(cx - neckHalf - crest), shellWidth: roundCoordinate(2 * (neckHalf + crest)), bottom: tipBottom,
  };
}

export function layoutLightbulbBandRows({ steps }, measureText, options) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const count = steps.length;
  const blocks = steps.map((step) => {
    const title = wrapLines(step.title, { style: style.title, maxWidth: ROW.text, wordCap: ROW.wordCap, measureText });
    const description = wrapLines(step.description, { style: TYPE_SCALE.small, maxWidth: ROW.text, wordCap: ROW.wordCap, measureText });
    return { title, description, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + ROW.titleGap + description.height };
  });
  const contentHeight = Math.max(...blocks.map((block) => block.height)) + 2 * ROW.padY;
  const glassSpan = 1 + GLASS.drop;
  const bandHeight = Math.ceil(Math.max(contentHeight, (GLASS.minRadius * glassSpan - (count - 1) * BAND.seam) / count));
  const R = (count * bandHeight + (count - 1) * BAND.seam) / glassSpan;
  const cx = Math.round(padding + R), top = padding, cy = top + R, neckBottom = cy + R * GLASS.drop;

  const right = rightContour(cx, cy, R);
  const left = right.map(([x, y]) => [2 * cx - x, y]).reverse();
  const glass = pointsPath([...right, ...left]);
  const edge = offsetBand(right, BAND.gap).left;
  const textX = Math.ceil(cx + R + BAND.gap + ROW.padX);
  const textWidth = Math.max(...blocks.map((block) => block.width));
  const rowRight = textX + textWidth + ROW.padX;
  const numberSize = BADGE_SIZES[BAND.number].badgeSize;

  const bands = steps.map((step, index) => {
    const bandTop = top + index * (bandHeight + BAND.seam), bandBottom = bandTop + bandHeight, middle = bandTop + bandHeight / 2, block = blocks[index];
    return {
      index, block,
      strip: { x: roundCoordinate(cx - R - 1), y: roundCoordinate(bandTop), width: roundCoordinate(2 * R + 2), height: bandHeight },
      row: rowPath(edge, bandTop, bandBottom, rowRight, Math.min(8, bandHeight / 4)),
      number: measureBadgeLabel(String(index + 1), { size: BAND.number, measureText }),
      numberX: roundCoordinate(cx - numberSize / 2), numberY: roundCoordinate(middle - numberSize / 2),
      titleY: roundCoordinate(middle - block.height / 2), descriptionY: roundCoordinate(middle - block.height / 2 + block.title.height + ROW.titleGap),
    };
  });

  const shoulder = (degrees) => [cx + R * SHEEN.arc * Math.cos(degrees * Math.PI / 180), cy + R * SHEEN.arc * Math.sin(degrees * Math.PI / 180)];
  const highlight = `M${point(shoulder(SHEEN.start))}A${roundCoordinate(R * SHEEN.arc)} ${roundCoordinate(R * SHEEN.arc)} 0 0 1 ${point(shoulder(SHEEN.end))}`;
  const base = screwBase(cx, neckBottom, R);
  return {
    width: evenCeil(rowRight + padding), height: evenCeil(base.bottom + padding),
    cx, R, glass, highlight, highlightWidth: roundCoordinate(R * SHEEN.width), glassBox: { x: roundCoordinate(cx - R), width: roundCoordinate(2 * R) },
    bands, textX, base,
  };
}

export function LightbulbBandRowsBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const fills = seriesColors(layout.bands.length, { palette: options.palette || colors.palette, theme });
  const lit = theme.mode !== "dark";
  const key = [layout.width, layout.height, layout.cx, layout.R];
  const clipId = scopedId("lightbulb-glass", key), sheenId = scopedId("lightbulb-sheen", [...key, colors.surface, colors.strong]);
  const metalId = scopedId("lightbulb-metal", [...key, colors.edge, colors.surface, colors.strong]);
  const metal = (amount, toward) => mixHex(colors.edge, toward, amount);
  const { base } = layout;
  return <g>
    <defs>
      <clipPath id={clipId}><path d={layout.glass} /></clipPath>
      <linearGradient id={sheenId} x1="0" y1="0" x2="1" y2="0">
        <stop offset={0} stopColor={colors.surface} stopOpacity={SHEEN.lit} />
        <stop offset={SHEEN.fade} stopColor={colors.surface} stopOpacity={0} />
        <stop offset={1} stopColor={colors.strong} stopOpacity={SHEEN.shaded} />
      </linearGradient>
      <linearGradient id={metalId} x1="0" y1="0" x2="1" y2="0">
        <stop offset={0} stopColor={metal(METAL.mid, colors.surface)} />
        <stop offset={0.32} stopColor={metal(METAL.lit, colors.surface)} />
        <stop offset={1} stopColor={metal(METAL.shaded, colors.strong)} />
      </linearGradient>
    </defs>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} />
    <rect x={base.collar.x} y={base.collar.y} width={base.collar.width} height={base.collar.height} rx={base.collar.radius} fill={`url(#${metalId})`} />
    <path d={base.shell} fill={`url(#${metalId})`} />
    {base.threads.map((thread, index) => <g key={index}>
      <path d={thread} fill="none" stroke={metal(METAL.groove, colors.strong)} strokeWidth={BASE.groove} strokeLinecap="round" />
      <path d={thread} transform={`translate(0 ${-BASE.groove * 1.5})`} fill="none" stroke={metal(METAL.crest, colors.surface)} strokeWidth={1} strokeLinecap="round" />
    </g>)}
    <path d={base.insulator} fill={colors.strong} />
    <path d={base.tip} fill={`url(#${metalId})`} />
    <g clipPath={`url(#${clipId})`}>
      {layout.bands.map((band) => <rect key={band.index} x={band.strip.x} y={band.strip.y} width={band.strip.width} height={band.strip.height} fill={fills[band.index]} />)}
      {lit && <rect x={layout.glassBox.x} y={0} width={layout.glassBox.width} height={layout.height} fill={`url(#${sheenId})`} />}
      {lit && <path d={layout.highlight} fill="none" stroke={colors.surface} strokeOpacity={SHEEN.opacity} strokeWidth={layout.highlightWidth} strokeLinecap="round" />}
    </g>
    <path d={layout.glass} fill="none" stroke={mixHex(colors.strong, colors.soft, GLASS.rimMix)} strokeWidth={GLASS.rim} strokeLinejoin="round" />
    {layout.bands.map((band) => {
      const fill = fills[band.index], ink = textOn(fill);
      return <g key={band.index}>
        <path d={band.row} fill={fill} />
        <Badge label={band.number} size={BAND.number} x={band.numberX} y={band.numberY} radius="full" color={fill} variant="tint" />
        <TextLines textLines={band.block.title} x={layout.textX} y={band.titleY} textColor={ink} />
        <TextLines textLines={band.block.description} x={layout.textX} y={band.descriptionY} textColor={ink} />
      </g>;
    })}
  </g>;
}
