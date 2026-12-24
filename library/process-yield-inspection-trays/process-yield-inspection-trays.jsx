import React from "react";
import {
  englishLabels,
  Connector, LegendItem, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, boxFaces, evenCeil,
  isometricPaintOrder, isometricProjection, measureLegendItem, mixHex, scopedId, seriesColors, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const TRAY = Object.freeze({ unitX: 16, unitY: 9, unitZ: 16, padding: 0.38, cell: 0.76, height: 0.52, footing: 0.54, gap: 30 });

export function layoutInspectionTrays({ startCount, stages }, measureText, options, localize = englishLabels) {
  const columns = Math.ceil(Math.sqrt(startCount));
  const rows = Math.ceil(startCount / columns);
  const uSize = columns + TRAY.padding * 2;
  const vSize = rows + TRAY.padding * 2;
  const trayWidth = (uSize + vSize) * TRAY.unitX;
  const trayHeight = (uSize + vSize) * TRAY.unitY + TRAY.footing * TRAY.unitZ;
  const stageLabel = (text, style) => wrapLines(text, { measureText, style, maxWidth: 146, wordCap: 174 });
  let arriving = startCount;
  const gates = stages.map(({ label, rejectedCount }) => {
    const kept = arriving - rejectedCount;
    const gate = {
      arriving, kept,
      title: stageLabel(label, TYPE_SCALE.title),
      counts: stageLabel(localize("{0} pass · {1} removed", [kept, rejectedCount]), TYPE_SCALE.smallStrong),
    };
    arriving = kept;
    return gate;
  });
  const summary = wrapTitleBlock({
    eyebrow: localize("Final yield"),
    title: localize("{0} of {1} pass", [arriving, startCount]),
    description: localize("One block represents one unit"),
  }, { measureText, style: styleText(options), maxWidth: 185, wordCap: 240 });
  const legend = [localize("Passes this gate"), localize("Removed here"), localize("Removed earlier")].map((label) =>
    measureLegendItem({ label }, { measureText, size: "md", maxWidth: 154 }));
  const legendWidth = legend.reduce((sum, item) => sum + item.width, 0) + 18 * (legend.length - 1);
  const stageWidth = evenCeil(Math.max(trayWidth, ...gates.flatMap(({ title, counts }) => [title.width, counts.width])));
  const pitch = stageWidth + TRAY.gap;
  const sceneWidth = (stages.length - 1) * pitch + stageWidth;
  const width = evenCeil(Math.max(sceneWidth + 16, summary.width + legendWidth + 46));
  const left = (width - sceneWidth) / 2;
  const titleY = summary.height + 18;
  const trayY = titleY + Math.max(...gates.map(({ title }) => title.height)) + 18;
  const countY = trayY + trayHeight + 17;
  const trays = gates.map((gate, gateIndex) => {
    const center = left + gateIndex * pitch + stageWidth / 2;
    const origin = center + (vSize - uSize) * TRAY.unitX / 2;
    const project = isometricProjection({ x: origin, y: trayY, unitX: TRAY.unitX, unitY: TRAY.unitY, unitZ: TRAY.unitZ });
    const plate = boxFaces(project, [0, 0, -TRAY.footing], [uSize, vSize, TRAY.footing]);
    const units = Array.from({ length: startCount }, (_, i) => ({
      at: [i % columns + TRAY.padding, Math.floor(i / columns) + TRAY.padding, 0],
      size: [TRAY.cell, TRAY.cell, i < gate.arriving ? TRAY.height : 0.07],
      state: i < gate.kept ? "kept" : i < gate.arriving ? "removed" : "empty",
    }));
    return { ...gate, center, plate, units: isometricPaintOrder(units).map(({ at, state }) => ({ state, position: project(at) })) };
  });
  return { width, height: evenCeil(countY + Math.max(...gates.map(({ counts }) => counts.height)) + 6), trays, summary, legend, legendWidth, titleY, countY, trayY, trayHeight, trayWidth };
}

export function InspectionTraysBody({ layout }) {
  const theme = useTheme();
  const { colors, options } = theme;
  const paint = styleGeometry({ ...options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const { trays, summary, legend, legendWidth, titleY, countY, trayY, trayHeight, trayWidth, width } = layout;
  const [kept, removed] = seriesColors(2, { palette: colors.palette, theme });
  const paints = {
    kept,
    removed,
    empty: mixHex(colors.line, colors.surface, 0.18),
  };
  const localProject = isometricProjection({ x: 0, y: 0, unitX: TRAY.unitX, unitY: TRAY.unitY, unitZ: TRAY.unitZ });
  const prototypes = Object.entries(paints).map(([state, color]) => {
    const faces = boxFaces(localProject, [0, 0, 0], [TRAY.cell, TRAY.cell, state === "empty" ? 0.07 : TRAY.height]);
    return { state, color, faces, id: scopedId("inspection-block", [state, color, ...Object.values(faces).flat(2)]) };
  });
  const blockIds = Object.fromEntries(prototypes.map(({ state, id }) => [state, id]));
  let legendX = width - legendWidth - 8;
  const arrows = trays.slice(1).map((tray, i) => [trays[i].center + trayWidth / 2 + 5, tray.center - trayWidth / 2 - 5]);
  return <g>
    <defs>
      {prototypes.map(({ id, faces, color }) => <g key={id} id={id}><StyleSolid treatment={paint} faces={faces} color={color} /></g>)}
    </defs>
    <TitleBlock x={8} y={0} titleBlock={summary} />
    {legend.map((legendItem, i) => {
      const x = legendX;
      legendX += legendItem.width + 18;
      return <LegendItem key={i} x={x} y={summary.height - legendItem.height} legendItem={legendItem} color={Object.values(paints)[i]} />;
    })}
    <Connector x1={8} x2={width - 8} y1={summary.height + 9} y2={summary.height + 9} lineWidth={1} />
    {trays.map(({ title, center, counts, plate, units }, i) => <g key={i}>
      <TextLines x={center} y={titleY} anchor="middle" textLines={title} textColor={colors.strong} />
      <StyleSolid treatment={paint} faces={plate} color={mixHex(colors.accent, colors.surface, 0.9)} />
      {units.map(({ state, position: [x, y] }, index) => <use key={index} x={x} y={y} href={`#${blockIds[state]}`} />)}
      <TextLines x={center} y={countY} anchor="middle" textLines={counts} textColor={colors.body} />
    </g>)}
    {arrows.map(([x1, x2], i) => <Connector key={i} x1={x1} x2={x2} y1={trayY + trayHeight / 2} y2={trayY + trayHeight / 2} lineWidth={1.5} headStyle="open" head={{ length: 5, halfWidth: 3 }} />)}
  </g>;
}
