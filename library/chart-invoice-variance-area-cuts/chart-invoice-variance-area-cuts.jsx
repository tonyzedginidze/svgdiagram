import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, decimalIntegerGrid, evenCeil, mixHex, readableInk, scopedId,
  seriesColors, styleText, sumAmountProducts, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const VIEW = Object.freeze({ span: 172, height: 143, gap: 37, rowGap: 9, rowMinimum: 23, ledgerAmountWidth: 190 });

function areaCut(width, height, sharedWidth, sharedHeight) {
  if (!width || !height || (width === sharedWidth && height === sharedHeight)) return null;
  return `M0 ${-height}H${width}V0H${sharedWidth}V${-sharedHeight}H0Z`;
}

function productAmount(terms, format, signed = false, localize) {
  const value = sumAmountProducts(terms);
  const { values: [represented, ...unitPrices], exponent } = decimalIntegerGrid([value, ...terms.map(([, price]) => price)]);
  const exact = terms.reduce((sum, [quantity], index) => sum + BigInt(quantity) * unitPrices[index], 0n);
  const direction = exact > 0n ? 1 : exact < 0n ? -1 : 0;
  const sign = direction < 0 ? "-" : signed && direction > 0 ? "+" : "";
  if (!value && direction) return { text: sign + (exact < 0n ? -exact : exact) + "e" + exponent, direction };
  return { text: localize(represented === exact ? "{0}" : "About {0}", [sign]) + format(Math.abs(value)), direction };
}

export function layoutInvoiceVarianceAreaCuts({ unit, priceUnit, lineItems }, measureText, options, localize = englishLabels) {
  const prices = lineItems.flatMap(({ quotedUnitPrice, billedUnitPrice }) => [quotedUnitPrice, billedUnitPrice]);
  const units = lineItems.flatMap(({ quotedQuantity, billedQuantity }) => [quotedQuantity, billedQuantity]);
  const amount = amountFormatter([...prices, ...units], undefined, localize.language);
  const fit = (value, style = TYPE_SCALE.small, maxWidth = 147) => wrapLines(value, { measureText, style, maxWidth, wordCap: Math.max(maxWidth, 355) });
  const fitAmount = (text) => fit(text, TYPE_SCALE.smallStrong, VIEW.ledgerAmountWidth);
  const total = productAmount(lineItems.flatMap((item) => [[item.billedQuantity, item.billedUnitPrice], [-item.quotedQuantity, item.quotedUnitPrice]]), amount, true, localize);
  const summary = wrapTitleBlock({
    eyebrow: localize("Billed minus quoted"), title: total.text + " " + priceUnit,
    description: localize("Width shows quantity · height shows unit price · area shows line amount"),
  }, { measureText, style: styleText(options), maxWidth: 461, wordCap: 590 });
  const largestX = Math.max(...units), largestY = Math.max(...prices);
  const x = (quantity) => quantity / largestX * VIEW.span;
  const y = (price) => price / largestY * VIEW.height;
  const prepared = lineItems.map(({ label, quotedQuantity, quotedUnitPrice, billedQuantity, billedUnitPrice }) => {
    const quoted = productAmount([[quotedQuantity, quotedUnitPrice]], amount, undefined, localize);
    const billed = productAmount([[billedQuantity, billedUnitPrice]], amount, undefined, localize);
    const sharedQuantity = Math.min(quotedQuantity, billedQuantity);
    const sharedPrice = Math.min(quotedUnitPrice, billedUnitPrice);
    const sharedWidth = x(sharedQuantity), sharedHeight = y(sharedPrice);
    const difference = productAmount([[billedQuantity, billedUnitPrice], [-quotedQuantity, quotedUnitPrice]], amount, true, localize);
    const measured = (quantity, price) => fit(amount(quantity) + " × " + amount(price));
    return {
      label: fit(label, TYPE_SCALE.bodyStrong), sharedWidth, sharedHeight, difference: difference.direction,
      quoted: { width: x(quotedQuantity), height: y(quotedUnitPrice), amount: fitAmount(quoted.text), calc: measured(quotedQuantity, quotedUnitPrice) },
      billed: { width: x(billedQuantity), height: y(billedUnitPrice), amount: fitAmount(billed.text), calc: measured(billedQuantity, billedUnitPrice) },
      net: fitAmount(difference.text),
    };
  });
  const key = [localize("Quoted only"), localize("Shared amount"), localize("Billed only")].map((label) => fit(label, TYPE_SCALE.smallStrong));
  const meta = fit(localize("Quantities in {0} · amounts in {1}", [unit, priceUnit]), TYPE_SCALE.small, 617);
  const tag = [localize("Quoted"), localize("Billed"), localize("Net")].map((text) => fit(text));
  const tagWidth = Math.max(...tag.map(({ width }) => width));
  const detailWidth = Math.max(VIEW.span, ...prepared.map(({ label, quoted, billed, net }) =>
    Math.max(label.width, Math.max(quoted.amount.width, billed.amount.width, net.width) + Math.max(quoted.calc.width, billed.calc.width) + tagWidth + 24)));
  const column = detailWidth + VIEW.gap;
  const legendWidth = key.reduce((sum, { width }) => sum + width + 34, 0);
  const top = summary.height + 38 + Math.max(...key.map(({ height }) => height));
  const base = top + Math.max(...prepared.map(({ label }) => label.height)) + 11 + VIEW.height;
  let nextDetailY = base + 13;
  const rows = tag.map((label, i) => {
    const heights = prepared.flatMap(({ quoted, billed, net }) => [[quoted.calc.height, quoted.amount.height], [billed.calc.height, billed.amount.height], [net.height]][i]);
    const row = { y: nextDetailY, label, height: Math.max(VIEW.rowMinimum, label.height + VIEW.rowGap, ...heights.map((height) => height + VIEW.rowGap)) };
    nextDetailY += row.height;
    return row;
  });
  const foot = nextDetailY + 9;
  return {
    width: evenCeil(Math.max(prepared.length * column - VIEW.gap + 12, legendWidth + 10, meta.width + 3, summary.width + 4)),
    height: evenCeil(foot + meta.height + 6),
    top, base, foot, summary, key, meta, rows, detailWidth,
    panels: prepared.map((item, i) => ({ ...item, x: i * column + 3 })),
  };
}

export function InvoiceVarianceAreaCutsBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { top, base, foot, summary, key, meta, panels, rows, detailWidth } = layout;
  const [quotedInk, billedInk] = seriesColors(2, { palette: colors.palette, theme });
  const background = theme.grounds[0].background;
  const [quotedText, billedText] = [quotedInk, billedInk].map((ink) => readableInk(ink, colors.contrast, background));
  const quotedFill = mixHex(quotedInk, colors.surface, 0.88);
  const billedFill = mixHex(billedInk, colors.surface, 0.46);
  const sharedFill = mixHex(colors.muted, colors.surface, 0.75);
  const hatchOpacity = 0.48;
  const hatchLine = mixHex(quotedInk, quotedFill, 1 - hatchOpacity);
  const outlineOn = (color, fills) => fills.reduce((ink, fill) => readableInk(ink, colors.contrast, fill, 3), color);
  const plotFills = [background, quotedFill, hatchLine, sharedFill, billedFill];
  const [quotedOutline, billedOutline] = [quotedInk, billedInk].map((color) => outlineOn(color, plotFills));
  const keyOutlines = [quotedOutline, outlineOn(colors.line, [background, sharedFill]), billedOutline];
  const hatch = scopedId("quoted-invoice-area", [quotedInk, colors.surface]);
  let keyX = 0;
  return <g>
    <defs>
      <pattern id={hatch} patternUnits="userSpaceOnUse" width={6} height={6}>
        <rect width={6} height={6} fill={quotedFill} />
        <path d="M-1 1L1 -1M-1 7L7 -1M5 7L7 5" stroke={quotedInk} strokeWidth={0.8} strokeOpacity={hatchOpacity} />
      </pattern>
    </defs>
    <TitleBlock titleBlock={summary} x={0} y={0} />
    {key.map((text, i) => {
      const x = keyX;
      keyX += text.width + 34;
      return <g key={i}>
        <rect x={x} y={summary.height + 17} width={14} height={11} rx={1.5}
          fill={i === 0 ? `url(#${hatch})` : i === 1 ? sharedFill : billedFill}
          stroke={keyOutlines[i]} strokeWidth={0.8} />
        <TextLines x={x + 20} y={summary.height + 15} textLines={text} textColor={colors.strong} />
      </g>;
    })}
    {panels.map(({ x, label, sharedWidth, sharedHeight, quoted, billed, net, difference }, i) => {
      const quoteOnly = areaCut(quoted.width, quoted.height, sharedWidth, sharedHeight);
      const billOnly = areaCut(billed.width, billed.height, sharedWidth, sharedHeight);
      return <g key={i}>
        <TextLines x={x} y={top} textLines={label} textColor={colors.strong} />
        <g transform={`translate(${x} ${base})`}>
          {[0.25, 0.5, 0.75, 1].map((part) => <g key={part}>
            <Connector x1={0} x2={VIEW.span + 3} y1={-VIEW.height * part} y2={-VIEW.height * part} lineWidth={1} lineOpacity={0.48} />
            <Connector x1={VIEW.span * part} x2={VIEW.span * part} y1={0} y2={-VIEW.height} lineWidth={1} lineOpacity={0.48} />
          </g>)}
          {sharedWidth > 0 && sharedHeight > 0 && <rect x={0} y={-sharedHeight} width={sharedWidth} height={sharedHeight} fill={sharedFill} />}
          {quoteOnly && <path d={quoteOnly} fill={`url(#${hatch})`} />}
          {billOnly && <path d={billOnly} fill={billedFill} />}
          {quoted.width > 0 && quoted.height > 0 && <path d={`M0 0V${-quoted.height}H${quoted.width}V0`} fill="none" stroke={quotedOutline} strokeWidth={1.4} strokeDasharray="4 3" />}
          {billed.width > 0 && billed.height > 0 && <path d={`M0 0V${-billed.height}H${billed.width}V0`} fill="none" stroke={billedOutline} strokeWidth={1.4} />}
          <Connector x1={0} x2={VIEW.span + 5} y1={0} y2={0} color={colors.muted} lineWidth={1} />
        </g>
        {[quoted, billed, { amount: net }].map(({ amount, calc }, j) => {
          const { y, label, height } = rows[j];
          return <g key={j}>
            <TextLines x={x} y={y} textLines={label} textColor={colors.muted} />
            {calc && <TextLines x={x + (detailWidth + label.width - amount.width) / 2} y={y} textLines={calc} anchor="middle" textColor={colors.muted} />}
            <TextLines x={x + detailWidth} y={y} textLines={amount} anchor="end"
              textColor={j === 2 && difference ? (difference > 0 ? billedText : quotedText) : colors.strong} />
            <Connector x1={x} x2={x + detailWidth} y1={y + height - 4} y2={y + height - 4} lineWidth={1} lineOpacity={0.68} />
          </g>;
        })}
      </g>;
    })}
    <TextLines x={0} y={foot} textLines={meta} textColor={colors.muted} />
  </g>;
}
