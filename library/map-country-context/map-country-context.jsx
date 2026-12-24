import React from "react";
import {
  englishLabels,
  Connector, Surface, TextFitError, TitleBlock, evenCeil, geographicMap, mixHex, readableInk, roundCoordinate, styleText, useTheme, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const DETAIL = { width: 332, height: 245, padding: 34 };
const LOCATOR = { width: 212, height: 125, padding: 10, scale: 3, x: 342, y: 6 };
const LABEL = { x: 356, y: 149, width: 182 };
const world = geographicMap({
  width: LOCATOR.width * LOCATOR.scale, height: LOCATOR.height * LOCATOR.scale, padding: LOCATOR.padding * LOCATOR.scale,
});

export function layoutCountryContext({ nodes: [node] }, measureText, options, localize = englishLabels) {
  const detail = geographicMap({ ...DETAIL, focus: [node.id], focusParts: "nearby" });
  const country = detail.features.find((feature) => feature.id === node.id);
  const locator = world.features.find((feature) => feature.id === node.id);
  if (!country || !locator) throw new TextFitError(`${node.id} is outside this atlas frame at the supported scale`);
  const style = styleText(options);
  const wordCap = Math.ceil(Math.max(
    LABEL.width, measureText(localize(country.name), style.title), node.description ? measureText(node.description, style.description) : 0,
  ));
  const label = wrapTitleBlock({ eyebrow: node.id, title: localize(country.name), description: node.description },
    { measureText, style, maxWidth: LABEL.width, wordCap });
  return {
    detail, country, locator, label,
    width: evenCeil(Math.max(LOCATOR.x + LOCATOR.width, LABEL.x + label.width + 14)),
    height: evenCeil(Math.max(detail.height, LABEL.y + label.height + 15)),
  };
}

export function CountryContextBody({ layout }) {
  const { colors } = useTheme();
  const { detail, country, locator, label, width, height } = layout;
  const [pinX, pinY] = locator.anchor.map((coordinate) => roundCoordinate(coordinate / LOCATOR.scale));
  const water = mixHex(colors.accent, colors.surface, 0.94);
  const land = mixHex(colors.muted, colors.surface, 0.75);
  const selected = mixHex(colors.accent, colors.surface, 0.42);
  const outlineInk = [water, land, selected, colors.soft]
    .reduce((ink, fill) => readableInk(ink, colors.contrast, fill, 3), colors.accent);
  return <g>
    <Surface x={0} y={0} width={width} height={height} fill={colors.soft} border={false} />
    {[{ map: detail, feature: country }, { map: world, feature: locator }].map(({ map, feature }, i) => <g key={i}
      transform={i === 1 ? `translate(${LOCATOR.x} ${LOCATOR.y}) scale(${1 / LOCATOR.scale})` : undefined}>
      <path d={map.outline} fill={water} />
      <path d={map.graticule} fill="none" stroke={colors.edge} strokeWidth={0.7} vectorEffect="non-scaling-stroke" />
      <path d={map.features.map(({ path }) => path).join("")} fill={land} />
      <path d={map.borders} fill="none" stroke={colors.surface} strokeWidth={0.8} vectorEffect="non-scaling-stroke" />
      <path d={feature.path} fill={selected} stroke={outlineInk} strokeWidth={1} vectorEffect="non-scaling-stroke" />
    </g>)}
    <circle cx={LOCATOR.x + pinX} cy={LOCATOR.y + pinY} r={7} fill="none" stroke={outlineInk} strokeWidth={1.5} />
    <Connector x1={337} x2={337} y1={10} y2={height - 10} color={colors.edge} lineWidth={0.8} />
    <Connector x1={351} x2={width - 15} y1={138} y2={138} color={colors.edge} lineWidth={0.8} />
    <TitleBlock titleBlock={label} x={LABEL.x} y={LABEL.y} />
  </g>;
}
