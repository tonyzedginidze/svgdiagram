import React from "react";
import {
  englishLabels,
  Connector, Surface, TextFitError, TextLines, TitleBlock, TYPE_SCALE, evenCeil, featureBounds, geographicMap,
  measureLines, mixHex, readableInk, roundCoordinate, seriesColors, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const FOLIO = { width: 202, atlasHeight: 160, gap: 10, padding: 12 };
const ATLAS = { width: 840, height: 440 };
const worlds = [0, 180].map((longitude) => geographicMap({ ...ATLAS, center: [longitude, 0] }));

function locateCountry(id) {
  const projections = worlds.flatMap((world) => {
    const country = world.features.find((feature) => feature.id === id);
    return country ? [{ country, bounds: featureBounds([country]) }] : [];
  });
  if (!projections.length) throw new TextFitError(`${id} is outside this atlas at the supported precision`);
  const [standard, shifted] = projections;
  return shifted && standard.bounds.width > ATLAS.width / 2 && shifted.bounds.width < standard.bounds.width
    ? shifted
    : standard;
}

export function layoutCountryFolios({ nodes }, measureText, options, localize = englishLabels) {
  const style = styleText(options);
  const labels = nodes.map(({ id, description }) => {
    const { country, bounds } = locateCountry(id);
    const maxWidth = FOLIO.width - FOLIO.padding * 2;
    const wordCap = Math.ceil(Math.max(
      maxWidth, measureText(localize(country.name), style.title), description ? measureText(description, style.description) : 0,
    ));
    const label = wrapTitleBlock({ eyebrow: id, title: localize(country.name), description },
      { measureText, style, maxWidth, wordCap });
    return { country, bounds, label };
  });
  const page = evenCeil(Math.max(FOLIO.width, ...labels.map(({ label }) => label.width + FOLIO.padding * 2)));
  const frames = labels.map(({ country, bounds, label }) => {
    const scale = Math.min((page - 30) / bounds.width, (FOLIO.atlasHeight - 30) / bounds.height);
    const x = roundCoordinate(-bounds.x - bounds.width / 2), y = roundCoordinate(-bounds.y - bounds.height / 2);
    return { country, label, transform: `translate(${page / 2} ${FOLIO.atlasHeight / 2}) scale(${scale}) translate(${x} ${y})` };
  });
  const note = measureLines([localize("Folios use independent map scales")], { style: TYPE_SCALE.small, measureText });
  const cardsHeight = FOLIO.atlasHeight + Math.max(...frames.map(({ label }) => label.height)) + FOLIO.padding * 2;
  return {
    frames, page, cardsHeight, note,
    width: page * frames.length + FOLIO.gap * (frames.length - 1),
    height: evenCeil(cardsHeight + note.height + 26),
  };
}

export function CountryFoliosBody({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const { frames, page, cardsHeight, note, width, height } = layout;
  const inks = seriesColors(frames.length, { theme, palette: colors.palette });
  return <g>
    {frames.map(({ country, label, transform }, index) => {
      const hue = inks[index];
      const fill = mixHex(hue, colors.surface, 0.49);
      const edge = readableInk(readableInk(hue, colors.contrast, colors.soft, 3), colors.contrast, fill, 3);
      return <g key={country.id} transform={`translate(${index * (page + FOLIO.gap)} 0)`}>
        <Surface x={0} y={0} width={page} height={cardsHeight} fill={colors.soft} border={false} />
        <path d={country.path} transform={transform} vectorEffect="non-scaling-stroke" fill={fill} stroke={edge} strokeWidth={0.9} />
        <Connector x1={0} x2={page} y1={FOLIO.atlasHeight} y2={FOLIO.atlasHeight} cap="butt" color={edge} lineWidth={2} />
        <TitleBlock titleBlock={label} x={FOLIO.padding} y={FOLIO.atlasHeight + FOLIO.padding} />
      </g>;
    })}
    <Surface x={0} y={cardsHeight + FOLIO.gap} width={width} height={height - cardsHeight - FOLIO.gap} fill={colors.soft} border={false} />
    <TextLines x={width / 2} y={cardsHeight + FOLIO.gap + 8} textLines={note} anchor="middle" textColor={colors.muted} />
  </g>;
}
