import React from "react";
import {
  Connector, Icon, Marker, Surface, TYPE_SCALE, TextLines, accentShade, evenCeil, markerExtent, mixHex, roundCoordinate, scopedId, seriesColors, spreadLabels, styleGeometry,
  styleText, textOn, useTheme, wrapLines,
} from "svgdiagram-ai/kit";

// The shield is halfWidth either side of its axis. Its top arches arch px down to rounded shoulders of corner px; its
// sides fall straight to shoulder of its height, then swell (belly) and narrow toward the point, passing toe of the half
// width at the last stretch. The rim is rim px wide, its outer slope bevel of it; the field's point sits tipInset rims
// above the shield's, since the outline narrows there. The field is cut into bands seam px apart.
const SHIELD = Object.freeze({ halfWidth: 150, arch: 16, corner: 24, shoulder: 0.34, belly: 0.46, toe: 0.32, toeRise: 0.12, rim: 14, bevel: 0.5, tipInset: 1.8, seam: 4 });
// Every band but the last is unit tall; the last, holding the point, is tipUnits units. Units are at least band px and
// the field at least minField px tall.
const BANDS = Object.freeze({ band: 62, minField: 300, tipUnits: 1.5, icon: 30 });
// Samples along the outline's curves.
const SAMPLES = Object.freeze({ arch: 12, corner: 6, flank: 28 });
const SHADOW = Object.freeze({ drop: 6, opacity: 0.1 });
const CALLOUT = Object.freeze({ gap: 46, text: 220, wordCap: 260, lineGap: 4, spread: 16, marker: "sm", textGap: 8 });
const NOTE = Object.freeze({ text: "Schematic shape", gap: 12 });

const pointsPath = (points) => `M${points.map((point) => point.map(roundCoordinate).join(" ")).join("L")}Z`;
const quadratic = (a, b, c, t) => a.map((part, index) => (1 - t) ** 2 * part + 2 * (1 - t) * t * b[index] + t ** 2 * c[index]);
const cubic = (a, b, c, d, t) => a.map((part, index) => (1 - t) ** 3 * part + 3 * (1 - t) ** 2 * t * b[index] + 3 * (1 - t) * t ** 2 * c[index] + t ** 3 * d[index]);
const steps = (count, from = 1) => Array.from({ length: count - from + 1 }, (_, index) => (index + from) / count);

// The right half of a heater shield from the top of its axis down to its point; y only grows along it.
function shieldHalf({ cx, top, halfWidth, height, corner }) {
  const shoulderX = halfWidth - corner, sideTop = top + SHIELD.arch + corner, flankTop = Math.max(sideTop, top + height * SHIELD.shoulder), tip = top + height;
  const arch = steps(SAMPLES.arch, 0).map((t) => [cx + shoulderX * t, top + SHIELD.arch * t * t]);
  const shoulder = steps(SAMPLES.corner).map((t) => quadratic([cx + shoulderX, top + SHIELD.arch], [cx + halfWidth, top + SHIELD.arch], [cx + halfWidth, sideTop], t));
  const flank = steps(SAMPLES.flank).map((t) => cubic(
    [cx + halfWidth, flankTop], [cx + halfWidth, flankTop + SHIELD.belly * (tip - flankTop)], [cx + halfWidth * SHIELD.toe, tip - SHIELD.toeRise * height], [cx, tip], t,
  ));
  return [...arch, ...shoulder, [cx + halfWidth, flankTop], ...flank];
}

// The shield's outline moved inset px inward all round.
function shieldOutline(shape, inset) {
  const half = shieldHalf({
    cx: shape.cx, top: shape.top + inset, halfWidth: shape.halfWidth - inset, height: shape.height - inset * (1 + SHIELD.tipInset), corner: Math.max(2, SHIELD.corner - inset * 0.6),
  });
  const mirrored = half.slice(1, -1).reverse().map(([x, y]) => [2 * shape.cx - x, y]);
  return { half, points: [...half, ...mirrored] };
}

// Where a horizontal line at y crosses the right half, mirrored to the left for side -1.
function edgeAt(half, cx, y, side) {
  const index = half.findIndex((point) => point[1] >= y);
  const [x1, y1] = half[Math.max(0, index - 1)], [x2, y2] = half[index];
  const x = y2 === y1 ? x2 : x1 + (x2 - x1) * (y - y1) / (y2 - y1);
  return cx + side * (x - cx);
}

export function layoutShieldBands({ layers }, measureText, options, label) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const blocks = layers.map((layer) => {
    const title = wrapLines(layer.title, { style: style.title, maxWidth: CALLOUT.text, wordCap: CALLOUT.wordCap, measureText });
    const description = wrapLines(layer.description, { style: TYPE_SCALE.small, maxWidth: CALLOUT.text, wordCap: CALLOUT.wordCap, measureText });
    return { title, description, width: Math.ceil(Math.max(title.width, description.width)), height: title.height + CALLOUT.lineGap + description.height };
  });
  const sideOf = (index) => (index % 2 === 0 ? -1 : 1);
  const sideWidth = (side) => Math.max(0, ...blocks.filter((_, index) => sideOf(index) === side).map((block) => block.width));
  const half = SHIELD.halfWidth, cx = Math.round(padding + sideWidth(-1) + CALLOUT.gap + half);

  const units = layers.length - 1 + BANDS.tipUnits;
  const fieldHeight = Math.max(BANDS.minField, units * BANDS.band), unit = fieldHeight / units;
  const shape = { cx, top: padding, halfWidth: half, height: fieldHeight + SHIELD.rim * (1 + SHIELD.tipInset) };
  const outer = shieldOutline(shape, 0), slope = shieldOutline(shape, SHIELD.rim * SHIELD.bevel), field = shieldOutline(shape, SHIELD.rim), sheen = shieldOutline(shape, 1.5);
  const fieldTop = padding + SHIELD.rim, fieldBottom = fieldTop + fieldHeight;
  const bands = layers.map((_, index) => {
    const top = index === 0 ? fieldTop : fieldTop + index * unit + SHIELD.seam / 2;
    const bottom = index === layers.length - 1 ? fieldBottom : fieldTop + (index + 1) * unit - SHIELD.seam / 2;
    const anchorY = fieldTop + (index + 0.5) * unit;
    return { top: roundCoordinate(top), height: roundCoordinate(bottom - top), anchorY, icon: { x: cx - BANDS.icon / 2, y: roundCoordinate(anchorY - BANDS.icon / 2) } };
  });

  const markerReach = markerExtent(CALLOUT.marker);
  const labels = [-1, 1].flatMap((side) => {
    const members = bands.map((band, index) => ({ band, index })).filter(({ index }) => sideOf(index) === side);
    const tops = spreadLabels(members.map(({ band, index }) => ({ center: band.anchorY, height: blocks[index].height })), { top: padding, gap: CALLOUT.spread });
    return members.map(({ band, index }, order) => {
      const block = blocks[index], edgeX = edgeAt(outer.half, cx, band.anchorY, side);
      const textX = cx + side * (half + CALLOUT.gap), top = tops[order];
      return {
        index, block, anchor: side > 0 ? "start" : "end", textX: roundCoordinate(textX),
        titleY: roundCoordinate(top), descriptionY: roundCoordinate(top + block.title.height + CALLOUT.lineGap), bottom: top + block.height,
        marker: { x: roundCoordinate(edgeX), y: roundCoordinate(band.anchorY) },
        leader: { x1: roundCoordinate(edgeX + side * markerReach), y1: roundCoordinate(band.anchorY), x2: roundCoordinate(textX - side * CALLOUT.textGap), y2: roundCoordinate(top + block.height / 2) },
      };
    });
  }).sort((first, second) => first.index - second.index);

  const shieldBottom = shape.top + shape.height;
  const note = wrapLines(label(NOTE.text), { style: TYPE_SCALE.small, maxWidth: CALLOUT.text, measureText });
  const noteY = shieldBottom + SHADOW.drop + NOTE.gap;
  return {
    width: evenCeil(cx + half + CALLOUT.gap + sideWidth(1) + padding),
    height: evenCeil(Math.max(noteY + note.height, ...labels.map((label) => label.bottom)) + padding),
    cx, bands, labels, note, noteY: roundCoordinate(noteY), icons: layers.map((layer) => layer.icon),
    box: { x: cx - half, y: fieldTop, width: half * 2, height: fieldHeight },
    outerPath: pointsPath(outer.points), slopePath: pointsPath(slope.points), fieldPath: pointsPath(field.points), sheenPath: pointsPath(sheen.points),
  };
}

function Gradient({ id, stops, x2 = 0, y2 = 1 }) {
  return <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
    {stops.map(([offset, color, opacity = 1]) => <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />)}
  </linearGradient>;
}

export function ShieldBandsBody({ layout, options }) {
  const theme = useTheme();
  const { colors } = theme;
  const dark = theme.mode === "dark";
  const ink = dark ? colors.soft : colors.strong, light = dark ? colors.strong : colors.surface;
  const tones = seriesColors(layout.bands.length, { palette: options.palette || colors.palette, theme });
  const steel = mixHex(colors.edge, colors.muted, 0.45);
  const rimStops = [[0, colors.surface], [0.45, colors.soft], [1, steel]];
  const slopeStops = [[0, steel], [0.55, colors.soft], [1, colors.surface]];
  const sheenStops = [[0, light, 0.9], [0.4, light, 0]];
  const rim = scopedId("shield-rim", rimStops.flat()), slope = scopedId("shield-slope", slopeStops.flat()), sheen = scopedId("shield-sheen", sheenStops.flat());
  const domeStops = [[0, light, dark ? 0.12 : 0.28], [0.5, light, 0], [1, ink, dark ? 0.3 : 0.2]];
  const dome = scopedId("shield-dome", domeStops.flat()), fieldClip = scopedId("shield-field", [layout.fieldPath]);
  const bandStops = (tone) => [[0, mixHex(tone, ink, 0.24)], [0.34, mixHex(tone, light, 0.16)], [0.68, tone], [1, mixHex(tone, ink, 0.3)]];
  const { box } = layout;
  return <g>
    <defs>
      <Gradient id={rim} stops={rimStops} x2={1} />
      <Gradient id={slope} stops={slopeStops} x2={1} />
      <Gradient id={sheen} stops={sheenStops} />
      <radialGradient id={dome} cx="0.36" cy="0.2" r="0.85">
        {domeStops.map(([offset, color, opacity]) => <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />)}
      </radialGradient>
      <clipPath id={fieldClip}><path d={layout.fieldPath} /></clipPath>
      {tones.map((tone) => <Gradient key={tone} id={scopedId("shield-band", bandStops(tone).flat())} stops={bandStops(tone)} x2={1} y2={0} />)}
    </defs>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" lift={false} radius={0} />
    {!dark && <path d={layout.outerPath} transform={`translate(0 ${SHADOW.drop})`} fill={ink} fillOpacity={SHADOW.opacity} />}
    <path d={layout.outerPath} fill={`url(#${rim})`} stroke={steel} strokeWidth={1} />
    <path d={layout.sheenPath} fill="none" stroke={`url(#${sheen})`} strokeWidth={1.5} />
    <path d={layout.slopePath} fill={`url(#${slope})`} />
    <path d={layout.fieldPath} fill={mixHex(steel, ink, 0.5)} />
    <g clipPath={`url(#${fieldClip})`}>
      {layout.bands.map((band, index) => <g key={index}>
        <rect x={box.x} y={band.top} width={box.width} height={band.height} fill={`url(#${scopedId("shield-band", bandStops(tones[index]).flat())})`} />
        {index > 0 && <rect x={box.x} y={band.top} width={box.width} height={1} fill={light} fillOpacity={0.4} />}
        {index < layout.bands.length - 1 && <rect x={box.x} y={band.top + band.height - 1} width={box.width} height={1} fill={ink} fillOpacity={0.2} />}
      </g>)}
      <rect x={box.x} y={box.y} width={box.width} height={box.height} fill={`url(#${dome})`} />
    </g>
    <path d={layout.fieldPath} fill="none" stroke={ink} strokeOpacity={0.3} strokeWidth={1.5} />
    {layout.bands.map((band, index) => <Icon key={index} icon={layout.icons[index]} x={band.icon.x} y={band.icon.y} size={BANDS.icon} color={textOn(mixHex(tones[index], light, 0.16))} />)}
    {layout.labels.map((label) => <Connector key={label.index} x1={label.leader.x1} y1={label.leader.y1} x2={label.leader.x2} y2={label.leader.y2} route={label.leader.y1 === label.leader.y2 ? "straight" : "elbow"} color={colors.muted} lineWidth={1} />)}
    {layout.labels.map((label) => <g key={label.index}>
      <Marker x={label.marker.x} y={label.marker.y} size={CALLOUT.marker} color={tones[label.index]} />
      <TextLines textLines={label.block.title} x={label.textX} y={label.titleY} anchor={label.anchor} textColor={accentShade(tones[label.index], theme)} />
      <TextLines textLines={label.block.description} x={label.textX} y={label.descriptionY} anchor={label.anchor} textColor={colors.muted} />
    </g>)}
    <TextLines textLines={layout.note} x={layout.cx} y={layout.noteY} anchor="middle" textColor={colors.muted} />
  </g>;
}
