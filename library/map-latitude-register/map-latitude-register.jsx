import React from "react";
import {
  englishLabels,
  Badge, Connector, Marker, Surface, TextFitError, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, badgeDimensions,
  evenCeil, geographicMap, markerExtent, measureBadgeLabel, measureLines, mixHex, readableInk, roundCoordinate, seriesColors,
  styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const map = geographicMap({ width: 480, height: 256, padding: 24 });
const PIN_REACH = markerExtent("sm");
const BADGE_SIZE = badgeDimensions("xs").badgeSize;
const PAD = 14;
const KEY_GAP = 29;

function coordinate(value, negative, positive) {
  return value === 0 ? "0°" : `${Math.abs(value)}°${value < 0 ? negative : positive}`;
}

export function layoutLatitudeRegister({ nodes, valueLabel, unit }, measureText, options, localize = englishLabels) {
  const format = amountFormatter(nodes.map(({ value }) => value), { suffix: unit }, localize.language);
  const style = styleText(options);
  const fit = (title, description, maxWidth = 178) =>
    wrapTitleBlock({ title, description }, {
      measureText, style, maxWidth,
      wordCap: Math.ceil(Math.max(maxWidth, measureText(title, style.title), description ? measureText(description, style.description) : 0)),
    });
  const located = [...nodes].sort((first, second) => second.latitude - first.latitude).map((node) => {
    const at = map.point([node.longitude, node.latitude]);
    if (!at) throw new TextFitError(`${node.label} lies outside the mapped geographic frame`);
    return { ...node, x: at[0], y: at[1] };
  });
  const heading = fit(valueLabel, undefined);
  const entries = located.map(({ label, latitude, longitude, x, y, value }, index) => {
    const closeLatitude = located.some((other, i) => i !== index && Math.abs(other.y - y) < PIN_REACH * 2 + 2);
    const closePoint = located.some((other, i) => i !== index && Math.hypot(other.x - x, other.y - y) < BADGE_SIZE + 4);
    const coordinates = coordinate(latitude, "S", "N") + (closeLatitude ? ` · ${coordinate(longitude, "W", "E")}` : "");
    return {
      x, y, closeLatitude, closePoint,
      block: fit(label, `${coordinates} · ${format(value)}`),
      badge: closeLatitude ? measureBadgeLabel(String(index + 1), { size: "xs", measureText }) : null,
    };
  });
  let bottom = heading.height + 16;
  for (const entry of entries) {
    entry.top = Math.max(entry.y - entry.block.height / 2, bottom + 8);
    bottom = entry.top + Math.max(entry.block.height, entry.badge ? BADGE_SIZE : 0);
  }
  const keyed = entries.some(({ closeLatitude }) => closeLatitude);
  const dense = entries.some(({ closePoint }) => closePoint);
  const note = keyed ? measureLines([dense ? localize("Nearby sites are keyed by number or exact coordinates") : localize("Sites at close latitudes are keyed by number")], {
    style: TYPE_SCALE.small, measureText,
  }) : null;
  const keyX = map.width + KEY_GAP;
  const rowX = keyX + (keyed ? BADGE_SIZE + 7 : 0);
  const width = evenCeil(Math.max(keyX + heading.width + PAD, rowX + Math.max(...entries.map(({ block }) => block.width)) + PAD));
  const noteY = map.height + 4;
  const height = evenCeil(Math.max(map.height, bottom + 12, noteY + (note?.height ?? 0) + 5));
  return { entries, heading, keyX, rowX, width, height, note, noteY };
}

export function LatitudeRegisterBody({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const { entries, heading, keyX, rowX, width, height, note, noteY } = layout;
  const land = mixHex(colors.muted, colors.surface, 0.75);
  const mapFills = [colors.surface, colors.soft, land];
  const inks = seriesColors(entries.length, { theme, palette: colors.palette })
    .map((ink) => mapFills.reduce((mark, fill) => readableInk(mark, colors.contrast, fill, 3), ink));
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={colors.soft} border={false} />
    <path d={map.outline} fill={colors.surface} stroke={colors.edge} />
    <path d={map.graticule} stroke={colors.edge} fill="none" strokeWidth={0.6} />
    <path d={map.features.map(({ path }) => path).join("")} fill={land} />
    <path d={map.borders} stroke={colors.surface} fill="none" strokeWidth={0.6} />
    <TitleBlock titleBlock={heading} x={keyX} y={6} />
    {entries.map(({ closeLatitude, x, y, block, top }, index) => !closeLatitude && <g key={index}>
      <Connector x1={roundCoordinate(x + PIN_REACH)} y1={y} x2={map.width - 7} y2={y} color={inks[index]} lineWidth={1.25} cap="butt" />
      <Connector x1={map.width - 7} y1={y} x2={rowX - 7} y2={roundCoordinate(top + block.height / 2)}
        route="curve" orientation="horizontal" color={inks[index]} lineWidth={1.25} cap="butt" />
    </g>)}
    {entries.map(({ x, y, block, top, closeLatitude, closePoint, badge }, index) => {
      const ink = inks[index];
      return <g key={index}>
        {closeLatitude
          ? (closePoint
            ? <circle cx={x} cy={y} r={3} fill={ink} stroke={colors.surface} strokeWidth={0.7} />
            : <Badge x={x - BADGE_SIZE / 2} y={y - BADGE_SIZE / 2} label={badge} size="xs" radius="full" variant="solid" color={ink} />)
          : <Marker x={x} y={y} size="sm" color={ink} />}
        {badge && <Badge x={keyX} y={top} label={badge} size="xs" radius="full" variant="solid" color={ink} />}
        <TitleBlock titleBlock={block} x={rowX} y={top} />
      </g>;
    })}
    {note && <TextLines x={PAD} y={noteY} textLines={note} textColor={colors.muted} />}
  </g>;
}
