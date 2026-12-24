import React from "react";
import {
  englishLabels,
  ColorScale, LegendItem, Surface, TYPE_SCALE, TextLines, amountFormatter, evenCeil, geographicMap, legendColumns, measureColorScale, measureLegendItem,
  measureLines, mixHex, roundCoordinate, styleGeometry, textOn, useTheme, valuePosition, wrapEyebrow,
} from "svgdiagram-ai/kit";

// The map: its projected width, how far the lowest shade and the unvalued fill are mixed toward the surface, the
// borders' width, and the least clear room a state needs around its anchor to carry its code.
const MAP = Object.freeze({ width: 700, lowest: 0.86, unvalued: 0.78, borderWidth: 0.8, codeRoom: 10 });
// The ledger beside the map: the room between map and ledger, how many states it ranks, its widest label, and the room
// under its heading and between its rows.
const LEDGER = Object.freeze({ gap: 22, rows: 5, maxWidth: 150, headingGap: 10, rowGap: 8 });
// The key under the map: the room above it, under its heading, between its parts, and the unvalued swatch's size.
const KEY = Object.freeze({ gap: 14, headingGap: 8, partGap: 28, swatch: 12, swatchGap: 8 });

const CODE_STYLE = TYPE_SCALE.eyebrow;

export function layoutStateValues({ valueLabel, unit, nodes }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), pad = geometry.padding;
  const map = geographicMap({ region: "unitedStates", width: MAP.width });
  const values = nodes.map((node) => node.value), lowest = Math.min(...values), highest = Math.max(...values);
  const format = amountFormatter(values, undefined, localize.language);
  const valueOf = new Map(nodes.map((node) => [node.id, node.value]));
  const states = map.features.map((feature) => {
    const valued = valueOf.has(feature.id), code = measureLines([feature.id], { style: CODE_STYLE, measureText });
    const roomy = feature.clearance >= Math.max(MAP.codeRoom, code.width / 2 + 2);
    return {
      id: feature.id, path: feature.path, valued,
      // A single value, or equal values, take the ramp's full shade: there is no range to place them on.
      share: valued ? (lowest === highest ? 1 : valuePosition(valueOf.get(feature.id), lowest, highest)) : null,
      code: roomy ? { textLines: code, x: roundCoordinate(pad + feature.anchor[0]), y: roundCoordinate(pad + feature.anchor[1] - code.height / 2) } : null,
    };
  });

  const ranked = nodes.map((node, index) => ({ ...node, index })).sort((first, second) => second.value - first.value || first.index - second.index).slice(0, LEDGER.rows);
  const nameOf = new Map(map.features.map((feature) => [feature.id, feature.name]));
  const heading = wrapEyebrow(localize("Highest {0}", [ranked.length]), { maxWidth: LEDGER.maxWidth + 60, measureText });
  const items = ranked.map((node) => measureLegendItem({ label: localize(nameOf.get(node.id)), value: format(node.value) }, { size: "sm", maxWidth: LEDGER.maxWidth, measureText }));
  const columns = legendColumns(items);
  const ledgerX = pad + map.width + LEDGER.gap;
  let rowY = pad + heading.height + LEDGER.headingGap;
  const rows = items.map((legendItem, index) => {
    const row = { legendItem, x: ledgerX, y: rowY, share: lowest === highest ? 1 : valuePosition(ranked[index].value, lowest, highest) };
    rowY += legendItem.height + LEDGER.rowGap;
    return row;
  });

  const keyHeading = wrapEyebrow(`${valueLabel} (${unit})`, { maxWidth: MAP.width, measureText });
  const keyY = pad + map.height + KEY.gap, scaleY = keyY + keyHeading.height + KEY.headingGap;
  const ranged = lowest !== highest;
  const colorScale = ranged ? measureColorScale({ low: format(lowest), high: format(highest) }, { measureText }) : null;
  const single = ranged ? null : measureLines([format(highest)], { style: TYPE_SCALE.smallStrong, measureText });
  const scaleWidth = ranged ? colorScale.width : KEY.swatch + KEY.swatchGap + single.width, scaleHeight = ranged ? colorScale.height : Math.max(KEY.swatch, single.height);
  const missing = states.some((state) => !state.valued);
  const unvalued = measureLines([localize("No value supplied")], { style: TYPE_SCALE.small, measureText });
  const middle = (height) => roundCoordinate(scaleY + (scaleHeight - height) / 2);
  return {
    width: evenCeil(Math.max(ledgerX + Math.max(columns.width, heading.width) + pad, pad + scaleWidth + KEY.partGap + KEY.swatch + KEY.swatchGap + unvalued.width + pad)),
    height: evenCeil(Math.max(scaleY + scaleHeight, rowY - LEDGER.rowGap) + pad),
    origin: pad, borders: map.borders, states,
    ledger: { heading, x: ledgerX, y: pad, rows, columns },
    key: {
      heading: keyHeading, x: pad, y: keyY,
      scale: ranged ? { colorScale, x: pad, y: scaleY } : null,
      single: ranged ? null : { textLines: single, swatchY: middle(KEY.swatch), x: pad + KEY.swatch + KEY.swatchGap, y: middle(single.height) },
      unvalued: missing ? { textLines: unvalued, swatchX: pad + scaleWidth + KEY.partGap, swatchY: middle(KEY.swatch), x: pad + scaleWidth + KEY.partGap + KEY.swatch + KEY.swatchGap, y: middle(unvalued.height) } : null,
    },
  };
}

export function StateValuesBody({ layout, options }) {
  const theme = useTheme(), accent = options.accent ?? theme.colors.accent;
  const low = mixHex(accent, theme.colors.surface, MAP.lowest), unvalued = mixHex(theme.colors.muted, theme.colors.surface, MAP.unvalued);
  const shade = (share) => mixHex(low, accent, share);
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} lift={false} finish="flat" />
    <g transform={`translate(${layout.origin} ${layout.origin})`}>
      {layout.states.map((state) => <path key={state.id} className="map-state" d={state.path} fill={state.valued ? shade(state.share) : unvalued} />)}
      <path className="map-borders" d={layout.borders} fill="none" stroke={theme.colors.soft} strokeWidth={MAP.borderWidth} strokeLinejoin="round" />
    </g>
    {layout.states.map((state) => state.code && <TextLines key={state.id} textLines={state.code.textLines} x={state.code.x} y={state.code.y} anchor="middle" textColor={textOn(state.valued ? shade(state.share) : unvalued)} />)}
    <TextLines textLines={layout.ledger.heading} x={layout.ledger.x} y={layout.ledger.y} textColor={theme.colors.muted} />
    {layout.ledger.rows.map((row, index) => <LegendItem key={index} legendItem={row.legendItem} x={row.x} y={row.y} color={shade(row.share)} swatchBorder columns={layout.ledger.columns} />)}
    <TextLines textLines={layout.key.heading} x={layout.key.x} y={layout.key.y} textColor={theme.colors.muted} />
    {layout.key.scale && <ColorScale colorScale={layout.key.scale.colorScale} x={layout.key.scale.x} y={layout.key.scale.y} lowColor={low} highColor={accent} />}
    {layout.key.single && <g>
      <Surface x={layout.key.x} y={layout.key.single.swatchY} width={KEY.swatch} height={KEY.swatch} radius={3} fill={accent} border={false} lift={false} finish="flat" />
      <TextLines textLines={layout.key.single.textLines} x={layout.key.single.x} y={layout.key.single.y} textColor={theme.colors.strong} />
    </g>}
    {layout.key.unvalued && <g>
      <Surface x={layout.key.unvalued.swatchX} y={layout.key.unvalued.swatchY} width={KEY.swatch} height={KEY.swatch} radius={3} fill={unvalued} border={false} lift={false} finish="flat" />
      <TextLines textLines={layout.key.unvalued.textLines} x={layout.key.unvalued.x} y={layout.key.unvalued.y} textColor={theme.colors.muted} />
    </g>}
  </g>;
}
