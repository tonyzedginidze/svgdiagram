import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, boxFaces, evenCeil, isometricProjection,
  mixHex, roundedRectPath, scopedId, seriesColors, styleGeometry, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const TRAY = Object.freeze({ columns: 9, step: 14, token: 10, height: 4, pad: 12 });
const TRAY_PROJECTION = Object.freeze({ unitX: 1, unitY: 0.25, unitZ: 1 });
const TOKEN_FACES = boxFaces(isometricProjection({ ...TRAY_PROJECTION, x: 0, y: 0 }),
  [0, 0, 0], [TRAY.token, TRAY.token, TRAY.height]);

export function firstChoiceTallies(names, ballots) {
  return names.map((name) => ballots.reduce((sum, { ranking, count }) => sum + (ranking[0] === name ? count : 0), 0));
}

function tally(candidates, ballots) {
  const names = candidates.map(({ name }) => name);
  const first = firstChoiceTallies(names, ballots);
  const eliminated = first.indexOf(Math.min(...first));
  const moved = [0, 0, 0];
  for (const { ranking, count } of ballots.filter(({ ranking }) => ranking[0] === names[eliminated])) {
    moved[ranking.length === 1 ? eliminated : names.indexOf(ranking[1])] += count;
  }
  const final = first.map((size, i) => i === eliminated ? moved[i] : size + moved[i]);
  const continuing = final.reduce((sum, size, i) => i === eliminated ? sum : sum + size, 0);
  return { first, final, moved, eliminated, continuing };
}

function tray(x, y, count, maxRows, original) {
  const project = isometricProjection({ ...TRAY_PROJECTION, x, y });
  const trayDepth = maxRows * TRAY.step + TRAY.pad;
  const trayWidth = Math.max(TRAY.columns, 1) * TRAY.step + TRAY.pad;
  const base = boxFaces(project, [0, 0, -5], [trayWidth, trayDepth, 5]);
  const tokens = Array.from({ length: count }, (_, i) => {
    const col = i % TRAY.columns;
    const row = Math.floor(i / TRAY.columns);
    const u = col * TRAY.step + 6, v = row * TRAY.step + 6;
    return { position: project([u, v, 0]), transferred: i >= original };
  });
  const entry = project([0, trayDepth * 0.7, 0]);
  const exit = project([trayWidth, trayDepth * 0.56, 0]);
  return { base, tokens, entry, exit };
}

export function layoutRankedBallotTransferTrays({ candidates, ballots }, measureText, options, localize = englishLabels) {
  const { first, final, moved, eliminated, continuing } = tally(candidates, ballots);
  const minimum = Math.floor(continuing / 2) + 1;
  const winning = final.findIndex((size, i) => i !== eliminated && size >= minimum);
  const fit = (value, style = TYPE_SCALE.small, maxWidth = 170) => wrapLines(value, { measureText, style, maxWidth, wordCap: maxWidth + 28 });
  const summary = wrapTitleBlock({
    eyebrow: localize("Round-two result"),
    title: winning < 0 ? localize("Tied final tally") : localize("{0} takes {1} of {2}", [candidates[winning].name, final[winning], continuing]),
    description: localize("{0} continuing ballots needed for a majority", [minimum]),
  }, { measureText, style: styleText(options), maxWidth: 350, wordCap: 398 });
  const headers = [localize("First choices"), localize("After elimination")].map((value) => fit(value, TYPE_SCALE.smallStrong));
  const key = [localize("Each token is one ballot"), localize("From the eliminated choice")].map((value) => fit(value, TYPE_SCALE.small, 330));
  const names = candidates.map(({ name }) => fit(name, TYPE_SCALE.smallStrong));
  const exhausted = fit(localize("Exhausted ballots"), TYPE_SCALE.smallStrong);
  const finalLabels = final.map((size, i) => fit(i === eliminated
    ? localize("{0} exhausted", [size])
    : localize("{0} total · {1} transferred", [size, moved[i]])));
  const firstLabels = first.map((size, i) => fit(localize(i === eliminated ? "{0} · eliminated" : "{0}", [localize(size === 1 ? "{0} ballot" : "{0} ballots", [size])])));
  // Align the counts and trays across both columns, even when the replacement heading or a count wraps.
  const captions = names.map((name, index) => {
    const finalName = index === eliminated ? exhausted : name;
    const headingHeight = Math.max(name.height, finalName.height);
    const firstLabel = firstLabels[index], finalLabel = finalLabels[index];
    const textHeight = headingHeight + Math.max(firstLabel.height, finalLabel.height);
    return { index, name, finalName, headingHeight, firstLabel, finalLabel, textHeight };
  });
  const maxRows = Math.max(1, Math.ceil(Math.max(...first, ...final) / TRAY.columns));
  const trayHeight = (TRAY.columns * TRAY.step + maxRows * TRAY.step + 2 * TRAY.pad) / 4 + 12;
  const rowHeight = evenCeil(trayHeight + Math.max(...captions.map(({ textHeight }) => textHeight)) + 28);
  const left = maxRows * TRAY.step + 32;
  const right = left + 352;
  const top = summary.height + 55;
  const transfers = moved.map((size, i) => ({ size, i, label: fit(String(size), TYPE_SCALE.smallStrong) })).filter(({ size }) => size > 0);
  return {
    summary, headers, key, exhausted, eliminated, left, right, top, winning,
    height: evenCeil(top + rowHeight * names.length + 41),
    width: evenCeil(right + 154 + TRAY.pad),
    rows: captions.map((caption, index) => {
      const y = top + rowHeight * index;
      const trayY = y + caption.textHeight + 9;
      return {
        ...caption, y, countY: y + caption.headingHeight,
        before: tray(left, trayY, first[index], maxRows, first[index]),
        after: tray(right, trayY, final[index], maxRows, index === eliminated ? 0 : first[index]),
      };
    }),
    transfers, keyY: top + rowHeight * names.length + 15,
  };
}

export function RankedBallotTransferTraysBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { summary, headers, key, rows, left, right, top, eliminated, winning, transfers, keyY } = layout;
  const inks = seriesColors(rows.length + 1, { palette: colors.palette, theme });
  const transfer = inks.at(-1);
  const paint = styleGeometry({ ...theme.options, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const eliminatedInk = mixHex(inks[eliminated], colors.surface, 0.44);
  const tokenIds = new Map([...new Set([...inks, eliminatedInk])].map((color) => [color,
    scopedId("ranked-ballot-token", [theme.mode, color, ...Object.values(TOKEN_FACES).flat(2)])]));
  const markTray = ({ base, tokens }, i, faded) => <g>
    <StyleSolid faces={base} color={mixHex(colors.muted, colors.surface, 0.72)} treatment={paint} />
    {tokens.map(({ position: [x, y], transferred }, index) => <use key={index} x={x} y={y}
      href={`#${tokenIds.get(transferred ? transfer : faded ? eliminatedInk : inks[i])}`} />)}
  </g>;
  const [linkIn, tail] = rows[eliminated].before.exit;
  return <g>
    <defs>
      {[...tokenIds].map(([color, id]) => <g key={id} id={id}>
        <StyleSolid faces={TOKEN_FACES} color={color} treatment={paint} />
      </g>)}
    </defs>
    <TitleBlock titleBlock={summary} x={left - 19} y={0} />
    {headers.map((header, i) => <TextLines key={i} x={i ? right - 19 : left - 19} y={top - 24} textLines={header} textColor={colors.muted} />)}
    {rows.map(({ before, after, name, finalName, firstLabel, finalLabel, index, y, countY, textHeight }) => <g key={index}>
      {winning === index && <path d={roundedRectPath({ x: right - 76, y: y - 7, width: 238, height: textHeight + 66, radius: 9 })} fill={inks[index]} fillOpacity={0.06} />}
      <TextLines x={left - 19} y={y} textLines={name} textColor={colors.strong} />
      <TextLines x={left - 19} y={countY} textLines={firstLabel} textColor={colors.muted} />
      <TextLines x={right - 19} y={y} textLines={finalName} textColor={colors.strong} />
      <TextLines x={right - 19} y={countY} textLines={finalLabel} textColor={colors.muted} />
      {markTray(before, index, index === eliminated)}
      {markTray(after, index, false)}
      {index !== eliminated && <path d={`M${before.exit.join(" ")}C${before.exit[0] + 50} ${before.exit[1]} ${after.entry[0] - 60} ${after.entry[1]} ${after.entry.join(" ")}`}
        fill="none" stroke={inks[index]} strokeWidth={1.15} strokeOpacity={0.33} />}
    </g>)}
    {transfers.map(({ i, label }, index) => {
      const [linkOut, head] = rows[i].after.entry;
      const middle = linkIn + 35 + index * 24;
      const radius = Math.min(5, Math.abs(head - tail) / 2);
      const direction = Math.sign(head - tail);
      return <g key={i}>
        <path d={`M${linkIn} ${tail}H${middle - radius}Q${middle} ${tail} ${middle} ${tail + direction * radius}V${head - direction * radius}Q${middle} ${head} ${middle + radius} ${head}H${linkOut - 8}`}
          fill="none" stroke={transfer} strokeWidth={1.65} />
        <Connector x1={linkOut - 11} x2={linkOut} y1={head} y2={head} color={transfer} lineWidth={1.65} head={{ length: 4, halfWidth: 3 }} />
        <TextLines x={linkOut - 14} y={head - 16} textLines={label} anchor="end" textColor={colors.strong} />
      </g>;
    })}
    <rect x={left - 19} y={keyY + 2} width={8} height={8} rx={1.5} fill={colors.muted} />
    <TextLines x={left - 4} y={keyY} textLines={key[0]} textColor={colors.muted} />
    <rect x={right - 51} y={keyY + 2} width={8} height={8} rx={1.5} fill={transfer} />
    <TextLines x={right - 36} y={keyY} textLines={key[1]} textColor={colors.muted} />
  </g>;
}
