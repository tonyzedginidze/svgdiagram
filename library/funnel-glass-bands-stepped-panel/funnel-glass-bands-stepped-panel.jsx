import React from "react";
import {
  englishLabels,
  Pill, Surface, TYPE_SCALE, TextLines, accentTint, amountFormatter, countShareText, evenCeil, itemColors, measurePill, mixHex, prismFaceFills,
  rampColors, roundCoordinate, scopedId, styleGeometry, styleText, textOn, useTheme, wrapEyebrow, wrapLines,
} from "svgdiagram-ai/kit";

// Every rim is seen slightly from above: an ellipse whose height is TILT times its width.
const TILT = 0.2;
// The tiers' cone, point down: its radius at the top of the first tier and at the foot of the last (a schematic taper,
// the same for every stage count), and the gap cut between tiers, which the bands keep as the panel's row gap.
const CONE = Object.freeze({ top: 118, bottom: 30, gap: 8 });
// The glass around the tiers: how far its wall stands outside them, how far its rim rises above the first tier, how far
// its wall runs below the last tier before narrowing, that narrowing's height, and the spout's radius and length.
const GLASS = Object.freeze({ wall: 12, headroom: 26, neck: 12, taper: 14, spout: 11, spoutLength: 26 });
// Each band's text in the panel: the space kept clear of the glass before it, its inset after, its vertical padding,
// the gap between the count and the title, the least band height, and the title's wrap width.
const ROW = Object.freeze({ clearance: 18, insetX: 14, padY: 10, lineGap: 2, minHeight: 48, titleWidth: 170 });
// The count bars: the track every bar is measured on (the first stage's count), the seam that marks its zero, the gap
// before the conversion chips, and the gap under their column heading.
const BAR = Object.freeze({ track: 270, seam: 1.5, chipGap: 12, headingGap: 8 });
// The schematic note under the spout.
const NOTE = Object.freeze({ gap: 12, width: 200 });
// How far the lit and shaded flanks of a tier's wall move toward the theme's light and shade roles, and the glass's
// back fill, mouth shade, front sheen and highlight streak.
const SHADE = Object.freeze({ lit: 0.3, mid: 0.1, shaded: 0.22, glass: 0.55, mouth: 0.1, sheen: 0.16, streak: 0.7 });

const frontArc = (x, y, radius, toward) => `A ${radius} ${roundCoordinate(radius * TILT)} 0 0 ${toward} ${x} ${y}`;

function measureRow(stage, previous, format, text, measureText, localize) {
  const count = wrapLines(format(stage.count), { style: text.title, maxWidth: ROW.titleWidth, wordCap: Infinity, measureText });
  const title = wrapLines(stage.title, { style: TYPE_SCALE.body, maxWidth: ROW.titleWidth, measureText });
  const chip = previous && measurePill(countShareText(stage.count, previous.count, localize.language), { size: "sm", measureText });
  return { count, title, chip, width: Math.max(count.width, title.width), height: count.height + ROW.lineGap + title.height };
}

export function layoutGlassBands({ stages }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options);
  const format = amountFormatter(stages.map((stage) => stage.count), undefined, localize.language);
  const measured = stages.map((stage, index) => measureRow(stage, stages[index - 1], format, styleText(options), measureText, localize));
  const heading = wrapEyebrow(localize("From previous"), { maxWidth: 160, measureText });
  const note = wrapLines(localize("Schematic shape"), { style: TYPE_SCALE.small, maxWidth: NOTE.width, measureText });

  const band = evenCeil(Math.max(ROW.minHeight, ...measured.map((row) => row.height + ROW.padY * 2)));
  const pitch = band + CONE.gap;
  const stack = stages.length * pitch - CONE.gap;
  const radiusAt = (depth) => CONE.top - ((CONE.top - CONE.bottom) * depth) / stack;
  const rim = { depth: -GLASS.headroom, radius: radiusAt(-GLASS.headroom) + GLASS.wall };
  const neck = { depth: stack + GLASS.neck, radius: radiusAt(stack + GLASS.neck) + GLASS.wall };

  const pad = geometry.padding;
  const cx = roundCoordinate(pad + rim.radius);
  const headingRoom = heading.height + BAR.headingGap;
  const top = Math.max(rim.radius * TILT - rim.depth, headingRoom);
  const y0 = roundCoordinate(pad + top);
  const textX = roundCoordinate(cx + rim.radius + ROW.clearance);
  const zeroX = roundCoordinate(textX + Math.ceil(Math.max(...measured.map((row) => row.width))) + ROW.insetX);
  const chipX = zeroX + BAR.track + BAR.chipGap;
  const first = stages[0].count;

  const rows = measured.map((row, index) => {
    const rowTop = y0 + index * pitch, rowBottom = rowTop + band;
    const inner = Math.ceil(row.height);
    const textY = roundCoordinate(rowTop + (band - inner) / 2);
    return {
      ...row, index, top: rowTop, bottom: rowBottom,
      rTop: roundCoordinate(radiusAt(index * pitch)), rBottom: roundCoordinate(radiusAt(index * pitch + band)),
      textY, titleY: textY + Math.ceil(row.count.height) + ROW.lineGap,
      end: roundCoordinate(zeroX + (BAR.track * stages[index].count) / first),
      chipY: row.chip ? roundCoordinate(rowTop + (band - row.chip.height) / 2) : 0,
    };
  });

  const rimY = y0 + rim.depth, neckY = y0 + neck.depth, spoutY = neckY + GLASS.taper, endY = spoutY + GLASS.spoutLength;
  const glass = { cx, rimY, rimR: roundCoordinate(rim.radius), neckY, neckR: roundCoordinate(neck.radius), spoutY, endY, spoutR: GLASS.spout };
  const noteY = roundCoordinate(endY + GLASS.spout * TILT + NOTE.gap);
  const chipWidth = Math.max(heading.width, ...rows.map((row) => (row.chip ? row.chip.width : 0)));
  return {
    geometry, rows, glass, textX, zeroX, chipX,
    heading: { lines: heading, x: chipX, y: y0 - headingRoom },
    note: { lines: note, x: cx, y: noteY },
    width: evenCeil(chipX + chipWidth + pad),
    height: evenCeil(noteY + note.height + pad),
  };
}

// The glass from its rim down through the neck into the spout, as one outline: the silhouette walls, the spout's front
// rim, and the back of the mouth.
function glassOutline({ cx, rimY, rimR, neckY, neckR, spoutY, endY, spoutR }) {
  return [
    `M ${cx - rimR} ${rimY}`, `L ${cx - neckR} ${neckY}`, `L ${cx - spoutR} ${spoutY}`, `L ${cx - spoutR} ${endY}`,
    frontArc(cx + spoutR, endY, spoutR, 0), `L ${cx + spoutR} ${spoutY}`, `L ${cx + neckR} ${neckY}`, `L ${cx + rimR} ${rimY}`,
    frontArc(cx - rimR, rimY, rimR, 0), "Z",
  ].join(" ");
}

function tierWall(cx, row) {
  return [
    `M ${cx - row.rTop} ${row.top}`, frontArc(cx + row.rTop, row.top, row.rTop, 0), `L ${cx + row.rBottom} ${row.bottom}`,
    frontArc(cx - row.rBottom, row.bottom, row.rBottom, 1), "Z",
  ].join(" ");
}

// A tier's curved wall lit from the front left: lightest on the lit flank, the base color facing the reader, shaded on
// the right where its band leaves the cone.
function WallGradient({ id, base, x1, x2 }) {
  const { colors } = useTheme();
  return <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={x1} y1={0} x2={x2} y2={0}>
    <stop offset="0" stopColor={mixHex(base, colors.surface, SHADE.lit)} />
    <stop offset="0.35" stopColor={mixHex(base, colors.surface, SHADE.mid)} />
    <stop offset="0.7" stopColor={base} />
    <stop offset="1" stopColor={mixHex(base, colors.strong, SHADE.shaded)} />
  </linearGradient>;
}

function Tier({ row, cx, base, lit }) {
  const theme = useTheme();
  const wallId = scopedId("glass-bands-wall", [base, cx - row.rTop, cx + row.rTop]);
  return <g>
    {lit && <defs><WallGradient id={wallId} base={base} x1={cx - row.rTop} x2={cx + row.rTop} /></defs>}
    <path d={tierWall(cx, row)} fill={lit ? `url(#${wallId})` : base} />
    <ellipse cx={cx} cy={row.top} rx={row.rTop} ry={roundCoordinate(row.rTop * TILT)} fill={prismFaceFills(base, theme).top} />
    {lit && <path d={`M ${cx - row.rTop} ${row.top} ${frontArc(cx + row.rTop, row.top, row.rTop, 0)}`} fill="none" stroke={theme.colors.surface} strokeOpacity={0.75} strokeWidth={1} />}
  </g>;
}

function Band({ row, cx, textX, zeroX, base, track }) {
  const ink = textOn(base);
  const points = [[cx + row.rTop, row.top], [Math.max(row.end, zeroX), row.top], [Math.max(row.end, zeroX), row.bottom], [cx + row.rBottom, row.bottom]];
  return <g>
    <rect x={zeroX} y={row.top} width={BAR.track} height={row.bottom - row.top} fill={track} />
    <polygon points={points.map((point) => point.join(",")).join(" ")} fill={base} />
    <TextLines textLines={row.count} x={textX} y={row.textY} textColor={ink} />
    <TextLines textLines={row.title} x={textX} y={row.titleY} textColor={ink} />
  </g>;
}

export function GlassBandsBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const lit = theme.mode !== "dark";
  const accent = options.accent ?? colors.accent;
  const count = layout.rows.length;
  const byItem = options.colors === "palette";
  const bases = byItem
    ? itemColors(count, { colors: "palette", palette: options.palette || colors.palette, accent })
    : rampColors(accent, count, { faintest: 0.5, deepest: 0, theme });
  const chips = byItem ? bases : bases.map(() => accent);
  const { glass, zeroX } = layout;
  const { cx } = glass;
  const outline = glassOutline(glass);
  const sheenId = scopedId("glass-bands-sheen", [colors.surface, glass.rimR]);
  const mouthRy = roundCoordinate(glass.rimR * TILT);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={colors.soft} border={false} finish="flat" />
    <path d={outline} fill={colors.surface} fillOpacity={SHADE.glass} />
    <ellipse cx={cx} cy={glass.rimY} rx={glass.rimR} ry={mouthRy} fill={colors.strong} fillOpacity={SHADE.mouth} />
    {layout.rows.map((row) => <Band key={row.index} row={row} cx={cx} textX={layout.textX} zeroX={zeroX} base={bases[row.index]} track={accentTint(bases[row.index], theme)} />)}
    {[...layout.rows].reverse().map((row) => <Tier key={row.index} row={row} cx={cx} base={bases[row.index]} lit={lit} />)}
    {lit && <g>
      <defs>
        <linearGradient id={sheenId} gradientUnits="userSpaceOnUse" x1={cx - glass.rimR} y1={0} x2={cx + glass.rimR} y2={0}>
          <stop offset="0" stopColor={colors.surface} stopOpacity={SHADE.sheen * 2} />
          <stop offset="0.3" stopColor={colors.surface} stopOpacity={SHADE.sheen} />
          <stop offset="0.6" stopColor={colors.surface} stopOpacity={0} />
          <stop offset="1" stopColor={colors.surface} stopOpacity={SHADE.sheen} />
        </linearGradient>
      </defs>
      <path d={outline} fill={`url(#${sheenId})`} />
      <path
        d={`M ${roundCoordinate(cx - glass.rimR * 0.8)} ${roundCoordinate(glass.rimY + mouthRy * 1.2)} L ${roundCoordinate(cx - glass.neckR * 0.72)} ${glass.neckY - 4}`}
        stroke={colors.surface} strokeOpacity={SHADE.streak} strokeWidth={3} strokeLinecap="round" fill="none"
      />
    </g>}
    <path d={outline} fill="none" stroke={colors.line} strokeWidth={1.25} strokeLinejoin="round" />
    <path d={`M ${cx - glass.rimR} ${glass.rimY} ${frontArc(cx + glass.rimR, glass.rimY, glass.rimR, 0)}`} fill="none" stroke={lit ? colors.surface : colors.line} strokeWidth={2} />
    {layout.rows.map((row) => <line key={row.index} x1={zeroX} y1={row.top} x2={zeroX} y2={row.bottom} stroke={colors.surface} strokeOpacity={0.85} strokeWidth={BAR.seam} />)}
    <TextLines textLines={layout.heading.lines} x={layout.heading.x} y={layout.heading.y} textColor={colors.muted} />
    {layout.rows.filter((row) => row.chip).map((row) => <Pill key={row.index} pill={row.chip} x={layout.chipX} y={row.chipY} color={chips[row.index]} />)}
    <TextLines textLines={layout.note.lines} x={layout.note.x} y={layout.note.y} anchor="middle" textColor={colors.muted} />
  </g>;
}
