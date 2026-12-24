import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, accentShade, amountFormatter, boxFaces, evenCeil, mixHex,
  scopedId, seriesColors, styleGeometry, styleText, sumAmounts, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const drawing = {width: 137, depth: 40, edge: 8, pane: 333, left: 18};

export function layoutAdjustableShelfFit({unit, height, thickness, before, after, products}, measureText, options, localize = englishLabels) {
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 147) =>
    wrapLines(text, {measureText, style, maxWidth, wordCap: maxWidth + 20});
  const largest = Math.max(height, ...[before, after].map((shelf) => sumAmounts([shelf, thickness, products[1].height])), products[0].height);
  const scale = 239 / largest;
  const amount = amountFormatter([height, thickness, before, after, ...products.map((item) => item.height)], undefined, localize.language);
  const show = (value) => amount(value) + " " + unit;
  const title = wrapTitleBlock({
    eyebrow: localize("Cabinet fit"), title: localize("{0} to {1} shelf elevation", [show(before), show(after)]),
  }, {measureText, style: styleText(options), maxWidth: 620, wordCap: 660});
  const top = title.height + 48;
  const base = top + 268;
  const {width, depth, edge, left} = drawing;
  const views = [before, after].map((shelf, index) => {
    const project = ([u, v, z]) => [u + (depth - v) * 0.64, base - (depth - v) * 0.35 - z * scale];
    const shell = [
      boxFaces(project, [-edge, 0, 0], [width + edge * 2, edge, height]),
      boxFaces(project, [-edge, 0, -edge / scale], [edge, depth, height + edge * 2 / scale]),
      boxFaces(project, [0, 0, -edge / scale], [width, depth, edge / scale]),
      boxFaces(project, [0, 0, height], [width, depth, edge / scale]),
    ];
    const board = boxFaces(project, [0, 0, shelf], [width, depth, thickness]);
    const items = products.map(({name, height: itemHeight}, itemIndex) => {
      const start = itemIndex ? sumAmounts([shelf, thickness]) : 0;
      const limit = itemIndex ? height : shelf;
      const end = sumAmounts(itemIndex ? [shelf, thickness, itemHeight] : [itemHeight]);
      const gap = sumAmounts(itemIndex ? [height, -shelf, -thickness, -itemHeight] : [shelf, -itemHeight]);
      const opening = sumAmounts(itemIndex ? [height, -shelf, -thickness] : [shelf]);
      const dimensions = [66, 28, Math.min(itemHeight, opening)];
      const faces = boxFaces(project, [26, depth - dimensions[1], start], dimensions);
      const overrun = gap < 0 && end > limit ? boxFaces(project, [26, depth - dimensions[1], limit], [dimensions[0], dimensions[1], -gap]) : null;
      return {
        faces, overrun, gap, limit: project([width, depth, limit])[1], end: project([width, depth, end])[1],
        name: fit(name, TYPE_SCALE.bodyStrong), height: fit(show(itemHeight)),
        reading: fit(gap < 0 ? localize("{0} interference", [show(-gap)]) : localize("{0} clearance", [show(gap)]), TYPE_SCALE.smallStrong),
      };
    });
    return {
      shell, board, items, header: fit(index ? localize("Proposed position") : localize("Original position"), TYPE_SCALE.bodyStrong),
      elevation: fit(localize("{0} to underside", [show(shelf)])), legend: [
        fit(localize("Upper opening  {0}", [show(sumAmounts([height, -shelf, -thickness]))]), TYPE_SCALE.smallStrong),
        fit(localize("Lower opening  {0}", [show(shelf)]), TYPE_SCALE.smallStrong),
      ],
    };
  });
  const pane = evenCeil(Math.max(drawing.pane, ...views.flatMap(({ elevation, items }) => [
    167 + elevation.width + left + 12,
    ...items.map(({name, height, reading}) => width + 14 + 27 + Math.max(name.width, height.width, reading.width) + left + 12),
  ])));
  const note = fit(localize("Vertical heights share one scale · cabinet width and depth are schematic"), TYPE_SCALE.small, 625);
  const legendY = base + 19;
  const legendPitch = Math.max(18, ...views.map(({ legend }) => legend[0].height + 4));
  const noteY = Math.max(base + 62, legendY + legendPitch + Math.max(...views.map(({ legend }) => legend[1].height)) + 7);
  return {
    title, top, base, views, note, noteY, pane, legendY, legendPitch,
    width: evenCeil(Math.max(left + pane * 2, left + Math.max(title.width, note.width))),
    height: evenCeil(noteY + note.height + 21),
  };
}

export function AdjustableShelfFitBody({layout}) {
  const theme = useTheme(), {colors} = theme;
  const inks = seriesColors(3, {theme, palette: colors.palette});
  const neutral = mixHex(colors.muted, colors.surface, 0.67);
  const treatment = styleGeometry({...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none"});
  const hatch = scopedId("shelf-interference", [inks[2], colors.surface]);
  const {views, title, top, base, note, noteY, pane, legendY, legendPitch} = layout;
  return <g>
    <defs><pattern id={hatch} patternUnits="userSpaceOnUse" width={6} height={6}>
      <rect width={6} height={6} fill={mixHex(inks[2], colors.surface, 0.82)}/>
      <path d="M-1 1L1 -1M-1 7L7 -1M5 7L7 5" stroke={inks[2]} strokeWidth={1}/>
    </pattern></defs>
    <TitleBlock x={drawing.left} y={0} titleBlock={title}/>
    <Connector x1={pane} x2={pane} y1={top-26} y2={noteY-11} lineWidth={1} lineOpacity={0.65}/>
    {views.map(({items, shell, board, header, elevation, legend}, index) => {
      const datum = drawing.width + 14;
      return <g key={index} transform={`translate(${drawing.left + index * pane} 0)`}>
        <TextLines x={0} y={top-23} textLines={header} textColor={colors.strong}/>
        <TextLines x={167} y={top-21} textLines={elevation} textColor={colors.muted}/>
        {shell.map((faces, i) => <StyleSolid key={i} faces={faces} color={neutral} treatment={treatment}/>)}
        <StyleSolid faces={items[0].faces} color={inks[0]} treatment={treatment}/>
        <StyleSolid faces={board} color={neutral} treatment={treatment}/>
        <StyleSolid faces={items[1].faces} color={inks[1]} treatment={treatment}/>
        {items.map(({faces, overrun, limit, end, gap, name, height, reading}, i) => {
          const ink = overrun ? inks[2] : inks[i];
          const y = base - (i ? 199 : 102);
          const dimension = Math.abs(end - limit) > 1;
          const center = (end + limit) / 2;
          return <g key={i}>
            {overrun && [overrun.left, overrun.right, overrun.top].map((face, side) =>
              <polygon key={side} points={face.map((point) => point.join(",")).join(" ")} fill={`url(#${hatch})`} stroke={ink} strokeWidth={0.6}/>)}
            <Connector x1={faces.left[2][0]} x2={datum+5} y1={end} y2={end} lineWidth={1} color={ink} lineOpacity={0.65}/>
            {dimension && <>
              <Connector x1={datum-5} x2={datum+5} y1={limit} y2={limit} lineWidth={1} color={ink}/>
              <Connector x1={datum} x2={datum} y1={Math.min(end,limit)} y2={Math.max(end,limit)} lineWidth={1.5} color={ink}/>
            </>}
            <path d={`M${datum+6} ${center}L${datum+15} ${center}L${datum+24} ${y+5}`} fill="none" stroke={ink} strokeWidth={0.85}/>
            <TextLines x={datum+27} y={y} textLines={name} textColor={colors.strong}/>
            <TextLines x={datum+27} y={y+name.height+2} textLines={height} textColor={colors.muted}/>
            <TextLines x={datum+27} y={y+name.height+height.height+5} textLines={reading} textColor={gap < 0 ? accentShade(ink, theme) : colors.strong}/>
          </g>;
        })}
        {legend.map((textLines, i) => <TextLines key={i} x={0} y={legendY+i*legendPitch} textLines={textLines} textColor={colors.muted}/>)}
      </g>;
    })}
    <TextLines x={drawing.left} y={noteY} textLines={note} textColor={colors.muted}/>
  </g>;
}
