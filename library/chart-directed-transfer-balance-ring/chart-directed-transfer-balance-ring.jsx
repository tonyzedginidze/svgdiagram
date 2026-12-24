import React from "react";
import {
  englishLabels,
  Connector, LegendItem, TextFitError, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, directedChordPath, evenCeil,
  measureLegendItem, mixHex, placePointLabels, pointOnCircle, readableInk, sectorPath, seriesColors, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const RING = Object.freeze({ minRadius: 128, maxRadius: 242, rail: 13, gap: 6, split: 2.6, margin: 44, headLength: 10, minRibbonWidth: 2, row: 29 });
const LEGEND_GAP = 17;

export function layoutTransferBalanceRing({ unit, nodes, edges }, measureText, options, localize = englishLabels) {
  const total = edges.reduce((sum, { count }) => sum + count, 0);
  const fmt = amountFormatter(edges.map(({ count }) => count), undefined, localize.language);
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 156) => wrapLines(text, { style, measureText, maxWidth, wordCap: Math.max(maxWidth, 310) });
  const summary = wrapTitleBlock({
    eyebrow: localize("Total transferred"), title: fmt(total) + " " + unit,
    description: localize("Each transfer counts once"),
  }, { measureText, style: styleText(options), maxWidth: 229, wordCap: 350 });
  const parties = nodes.map((node, index) => {
    const out = edges.flatMap((edge, i) => edge.from === node.id ? [{ ...edge, i }] : []);
    const incoming = edges.flatMap((edge, i) => edge.to === node.id ? [{ ...edge, i }] : []);
    const sent = out.reduce((sum, edge) => sum + edge.count, 0);
    const received = incoming.reduce((sum, edge) => sum + edge.count, 0);
    return { ...node, index, out, incoming, sent, received, code: String.fromCharCode(65 + index) };
  });
  const seams = parties.filter(({ out, incoming }) => out.length && incoming.length).length;
  const angleUnit = (360 - RING.gap * parties.length - RING.split * seams) / (2 * total);
  const narrowestAngle = Math.min(...edges.map(({ count }) => count)) * angleUnit;
  const minRadius = RING.headLength + RING.minRibbonWidth / (2 * Math.sin(narrowestAngle * Math.PI / 360));
  const radius = evenCeil(Math.max(RING.minRadius, minRadius));
  if (radius > RING.maxRadius) throw new TextFitError("The smallest directed transfer is too narrow to show distinctly on the shared ring scale");
  const rim = radius + RING.rail;
  const positions = edges.map(() => ({}));
  let angle = RING.gap / 2;
  const paletteOf = new Map(parties.map(({ id, index }) => [id, index]));
  const bodyY = summary.height + RING.margin + radius + 31;
  const centerX = radius + RING.margin + 14;
  const places = parties.map(({ out, incoming, code, index }) => {
    const beginning = angle;
    const sectors = [out, incoming].flatMap((legs, side) => {
      if (!legs.length) return [];
      if (side && out.length) angle += RING.split;
      const start = angle;
      const sideName = side ? "target" : "source";
      for (const { i, count } of legs) {
        positions[i][sideName] = { start: angle, end: angle + count * angleUnit };
        angle += count * angleUnit;
      }
      return [{ start, end: angle, side, index }];
    });
    const direction = (beginning + angle) / 2;
    angle += RING.gap;
    const [x, y] = pointOnCircle({ cx: centerX, cy: bodyY, radius: rim + 8, angle: direction });
    const edge = pointOnCircle({ cx: centerX, cy: bodyY, radius: rim, angle: direction });
    return { code, text: fit(code, TYPE_SCALE.smallStrong), x, y, edge, sectors, index };
  });
  const ribbons = edges.map(({ from, count }, i) => ({
    from: paletteOf.get(from), count,
    d: directedChordPath({ radius, ...positions[i], headLength: RING.headLength }),
  })).sort((a,b) => b.count - a.count);
  const codes = placePointLabels(places.map((place) => ({ ...place, key: place.code })), {
    reach: 4, gap: 3, round: true, leader: 10,
    bounds: { x: 0, y: bodyY - radius - RING.margin, width: 2 * centerX, height: 2 * (radius + RING.margin) },
    acceptLayout: (labels) => labels.every(({ label }) => {
      const dx = Math.max(label.x - centerX, 0, centerX - label.x - label.width);
      const dy = Math.max(label.y - bodyY, 0, bodyY - label.y - label.height);
      return Math.hypot(dx, dy) >= rim + 6;
    }),
  });
  const headers = [localize("Participant"), localize("Sent"), localize("Received"), localize("Net")].map((label) => fit(label, TYPE_SCALE.smallStrong));
  const rows = parties.map(({ code, label, sent, received }) => ({
    values: [fit(code + "  " + label, TYPE_SCALE.smallStrong), fit(fmt(sent)), fit(fmt(received)),
      fit((received > sent ? "+" : "") + fmt(received - sent), TYPE_SCALE.smallStrong)],
  }));
  const start = centerX * 2 + 12;
  const sizes = headers.map((text, i) => Math.max(text.width, ...rows.map(({ values }) => values[i].width)));
  const columns = sizes.map((width, i) => start + sizes.slice(0, i).reduce((sum, item) => sum + item + 14, 0) + (i ? width + 17 : 0));
  const legend = [localize("Sending arc"), localize("Receiving arc")].map((label) => measureLegendItem({ label }, { measureText, size: "sm", maxWidth: 110, style: { title: TYPE_SCALE.small } }));
  const legendWidth = legend.reduce((sum, item) => sum + item.width, 0) + LEGEND_GAP;
  const rowPitch = Math.max(RING.row, ...rows.flatMap(({ values }) => values.map(({ height }) => height + 11)));
  const foot = fit(localize("Band width follows count · tapered ends show receiving direction"), TYPE_SCALE.small, 436);
  const tableY = summary.height + 84;
  const firstRowY = tableY + Math.max(...headers.map(({ height }) => height)) + 13;
  const footerY = Math.max(bodyY + radius + RING.margin + 5, firstRowY + rowPitch * rows.length);
  return { width: evenCeil(Math.max(columns.at(-1) + 21, start + legendWidth + 12, foot.width + 28)), height: evenCeil(footerY + foot.height + 6),
    summary, radius, rim, centerX, bodyY, ribbons, places, codes, headers, rows, columns, legend, rowPitch, start, tableY, firstRowY, footerY, foot };
}

export function TransferBalanceRingBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { summary, radius, rim, centerX, bodyY, ribbons, places, codes, headers, rows, columns, legend, rowPitch, start, tableY, firstRowY, footerY, foot } = layout;
  const palette = seriesColors(places.length, { palette: colors.palette, theme });
  const background = theme.grounds[0].background;
  const sending = palette.map((color) => readableInk(color, colors.contrast, background, 4.5));
  const receiving = palette.map((color) => readableInk(mixHex(color, colors.surface, 0.63), colors.contrast, background, 3.2));
  return <g>
    <TitleBlock x={16} y={0} titleBlock={summary} />
    {legend.map((legendItem, i) => {
      const x = start + (i ? legend[0].width + LEGEND_GAP : 0);
      return <LegendItem key={i} x={x} y={summary.height + 26} legendItem={legendItem}
        color={i ? receiving[0] : sending[0]} textColor={colors.muted} />;
    })}
    <g transform={`translate(${centerX} ${bodyY})`}>
      {ribbons.map(({ from, d }, i) => <path key={i} d={d} fill={palette[from]} fillOpacity={0.48}
        stroke={mixHex(palette[from], colors.surface, 0.39)} strokeWidth={0.7} />)}
      {places.flatMap(({ sectors }) => sectors).map(({ start, end, side, index }) => <path key={index + "-" + side}
        d={sectorPath({ cx: 0, cy: 0, inner: radius, outer: rim, start, end })}
        fill={side ? receiving[index] : sending[index]} />)}
    </g>
    {codes.map(({ edge: [x1,y1], x, y, key, label, text, leader, index }) => <g key={key}>
      <Connector x1={x1} y1={y1} x2={x} y2={y} color={sending[index]} lineWidth={1} />
      {leader && <Connector x1={leader.first[0]} y1={leader.first[1]} x2={leader.last[0]} y2={leader.last[1]} lineWidth={1} />}
      <TextLines x={label.x} y={label.y} textLines={text} textColor={colors.strong} />
    </g>)}
    {headers.map((text, i) => <TextLines key={i} x={columns[i] + (i ? 0 : 14)} y={tableY} textLines={text} anchor={i ? "end" : "start"} textColor={colors.muted} />)}
    {rows.map(({ values }, i) => {
      const y = firstRowY + i * rowPitch;
      return <g key={i}>
        <Connector x1={columns[0]} x2={columns.at(-1)} y1={y - 6} y2={y - 6} lineWidth={1} />
        <rect x={columns[0]} y={y + 3} width={8} height={8} rx={2} fill={sending[i]} />
        {values.map((text, j) => <TextLines key={j} x={columns[j] + (j ? 0 : 14)} y={y} textLines={text}
          anchor={j ? "end" : "start"} textColor={j === 3 ? colors.strong : colors.body} />)}
      </g>;
    })}
    <TextLines x={16} y={footerY} textLines={foot} textColor={colors.muted} />
  </g>;
}
