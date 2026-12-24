import React from "react";
import {
  englishLabels,
  Connector, LegendItem, StyleSolid, Surface, TYPE_SCALE, TextLines, TitleBlock, amountFormatter, boxFaces, evenCeil, legendColumns, measureLegendItem, mixHex,
  roundCoordinate, shareTexts, styleGeometry, styleText, sumAmounts, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

// The oblique view: page x moved left and page y moved down per unit of depth toward the viewer; the dam runs level.
const VIEW = Object.freeze({ slant: 0.42, rise: 0.36 });
// The dam's section: its height, crest width and toe depth (the upstream face stands upright at depth zero), and the
// share of its height where the cracks open.
const DAM = Object.freeze({ height: 150, crest: 26, toe: 120, crack: 0.52 });
// The reservoir behind the dam: how far back it reaches and its water level.
const RESERVOIR = Object.freeze({ depth: 170, level: 128 });
// The ground slab's thickness, how far it runs past the dam's toe, and the dam's length past its outer cracks.
const GROUND = Object.freeze({ thickness: 14, apron: 100, end: 48 });
// The width of the largest loss's jet, how far a jet throws before it lands, its curve samples, the splash ring past
// its width, and the highlight band across a jet as shares of its width.
const JET = Object.freeze({ max: 30, throw: 112, samples: 12, splash: 7, highlight: [0.16, 0.4] });
// A patch reaches margin past its crack along the dam and rise above and below it; bolts sit inset from its corners.
const PATCH = Object.freeze({ margin: 8, rise: 11, bolt: 1.6, inset: 4, thickness: 2 });
// An open crack gapes this far past its jet; hairlines run this far beyond a crack or patch.
const CRACK = Object.freeze({ open: 3, gape: 3, hair: 18 });
const LABEL = Object.freeze({ maxWidth: 112, gap: 14, top: 26, leader: 4 });
const LEDGER = Object.freeze({ maxWidth: 160, rowGap: 6, below: 18 });
const NOTE = Object.freeze({ top: 16, maxWidth: 560 });

export const minimumJetWidth = 2;
export const jetWidths = (segments) => {
  const largest = Math.max(...segments.map((segment) => segment.value));
  return segments.map((segment) => (segment.value / largest) * JET.max);
};

const faceDepth = (z) => DAM.toe - ((DAM.toe - DAM.crest) * z) / DAM.height;
const crackHeight = DAM.height * DAM.crack;
const landing = faceDepth(crackHeight) + JET.throw;

const viewAt = (x, y) => ([u, v, z]) => [roundCoordinate(x + u - VIEW.slant * v), roundCoordinate(y + VIEW.rise * v - z)];

// A point on the dam's sloping downstream face, at a position along the dam and a height.
const onFace = (u, z) => [u, faceDepth(z), z];

function sceneSolids(project, length) {
  const front = DAM.toe + GROUND.apron;
  const corner = (v, z) => [[0, v, z], [length, v, z]];
  return {
    ground: boxFaces(project, [0, -RESERVOIR.depth, -GROUND.thickness], [length, RESERVOIR.depth + front, GROUND.thickness]),
    reservoir: (({ top, right }) => ({ top, right }))(boxFaces(project, [0, -RESERVOIR.depth, 0], [length, RESERVOIR.depth, RESERVOIR.level])),
    dam: {
      top: [...corner(0, DAM.height), ...corner(DAM.crest, DAM.height).reverse()].map(project),
      left: [...corner(DAM.crest, DAM.height), ...corner(DAM.toe, 0).reverse()].map(project),
      right: [[length, 0, 0], [length, DAM.toe, 0], [length, DAM.crest, DAM.height], [length, 0, DAM.height]].map(project),
    },
  };
}

function leakMarks(project, u, width, plugged) {
  const reach = width / 2 + (plugged ? PATCH.margin : CRACK.open);
  const hair = (sign) => [0, 5, 10, CRACK.hair].map((step, index) => project(onFace(u + sign * (reach + step), crackHeight + [0, 3, -2, 2][index] * (sign < 0 ? 1 : -1))));
  const samples = Array.from({ length: JET.samples + 1 }, (_, index) => index / JET.samples);
  const stream = (from, to) => [
    ...samples.map((t) => project([from, faceDepth(crackHeight) + JET.throw * t, crackHeight * (1 - t * t)])),
    ...[...samples].reverse().map((t) => project([to, faceDepth(crackHeight) + JET.throw * t, crackHeight * (1 - t * t)])),
  ];
  const left = u - width / 2;
  const splashRadius = width / 2 + JET.splash;
  const gape = CRACK.gape + width * 0.08;
  return {
    hairlines: [hair(-1), hair(1)],
    crack: plugged ? null : [
      ...[0, 0.25, 0.5, 0.75, 1].map((share) => project(onFace(u - reach + 2 * reach * share, crackHeight + gape * Math.sin(Math.PI * share)))),
      ...[0.8, 0.5, 0.2].map((share) => project(onFace(u - reach + 2 * reach * share, crackHeight - gape * 0.7 * Math.sin(Math.PI * share)))),
    ],
    patch: plugged ? [[u - reach, crackHeight + PATCH.rise], [u + reach, crackHeight + PATCH.rise], [u + reach, crackHeight - PATCH.rise], [u - reach, crackHeight - PATCH.rise]].map(([at, z]) => project(onFace(at, z))) : null,
    bolts: plugged ? [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([su, sz]) => project(onFace(u + su * (reach - PATCH.inset), crackHeight + sz * (PATCH.rise - PATCH.inset)))) : [],
    jet: plugged ? null : stream(left, left + width),
    highlight: plugged ? null : stream(left + width * JET.highlight[0], left + width * JET.highlight[1]),
    splash: plugged ? null : Array.from({ length: 16 }, (_, index) => {
      const angle = (index / 16) * 2 * Math.PI;
      return project([u + splashRadius * Math.cos(angle), landing + splashRadius * Math.sin(angle), 0]);
    }),
    leaderFrom: plugged ? project(onFace(u, crackHeight - PATCH.rise)) : project([u, landing + splashRadius, 0]),
    labelX: project([u, landing, 0])[0],
  };
}

const boundsOf = (points) => ({
  minX: Math.min(...points.map(([x]) => x)), maxX: Math.max(...points.map(([x]) => x)),
  minY: Math.min(...points.map(([, y]) => y)), maxY: Math.max(...points.map(([, y]) => y)),
});
const facePoints = (solids) => Object.values(solids).flatMap((faces) => Object.values(faces).flat());

export function layoutDamLeaks({ prefix, suffix, segments }, measureText, options, localize = englishLabels) {
  const { padding } = styleGeometry(options), style = styleText(options);
  const values = segments.map((segment) => segment.value);
  const leaking = sumAmounts(segments.filter((segment) => !segment.plugged).map((segment) => segment.value));
  const plugged = sumAmounts(segments.filter((segment) => segment.plugged).map((segment) => segment.value));
  const format = amountFormatter([...values, leaking, plugged], { prefix, suffix }, localize.language);
  const shares = shareTexts(values, localize.language), totalShares = shareTexts([leaking, plugged], localize.language);

  const labels = segments.map((segment, index) => wrapTitleBlock(
    { ...(segment.plugged && { eyebrow: localize("Plugged") }), title: segment.label, description: `${format(segment.value)} · ${shares[index]}` },
    { maxWidth: LABEL.maxWidth, wordCap: Infinity, measureText, style: { title: style.title } },
  ));
  const ledger = [[localize("Still leaking"), leaking, totalShares[0]], [localize("Plugged"), plugged, totalShares[1]]].map(([label, amount, share]) => measureLegendItem(
    { label, value: format(amount), secondary: share },
    { size: "sm", maxWidth: LEDGER.maxWidth, measureText },
  ));
  const columns = legendColumns(ledger);
  const ledgerHeight = sumAmounts(ledger.map((item) => item.height)) + LEDGER.rowGap;

  const widths = jetWidths(segments);
  const pitch = Math.max(Math.max(...labels.map((label) => label.width)) + LABEL.gap, JET.max + 2 * (PATCH.margin + CRACK.hair) + LABEL.gap);
  const length = 2 * GROUND.end + (segments.length - 1) * pitch;
  const along = (index) => GROUND.end + index * pitch;

  const draft = viewAt(0, 0);
  const scene = boundsOf(facePoints(sceneSolids(draft, length)));
  const labelLeft = Math.min(...labels.map((label, index) => draft([along(index), landing, 0])[0] - label.width / 2));
  const labelRight = Math.max(...labels.map((label, index) => draft([along(index), landing, 0])[0] + label.width / 2));
  const shiftX = padding - Math.min(scene.minX, labelLeft);
  const project = viewAt(shiftX, padding + ledgerHeight + LEDGER.below - scene.minY);
  const solids = sceneSolids(project, length);
  const sceneBounds = boundsOf(facePoints(solids));

  const labelsTop = sceneBounds.maxY + LABEL.top;
  const leaks = segments.map((segment, index) => ({ index, plugged: segment.plugged, width: widths[index], label: labels[index], ...leakMarks(project, along(index), widths[index], segment.plugged) }));
  const labelsBottom = labelsTop + Math.max(...labels.map((label) => label.height));
  const contentRight = Math.max(sceneBounds.maxX, labelRight + shiftX, padding + columns.width);
  const note = wrapLines(localize("Jet and patch widths share one scale. Crack positions show order only; the dam is schematic."), {
    style: TYPE_SCALE.small, maxWidth: Math.min(NOTE.maxWidth, contentRight - padding), measureText,
  });
  const noteY = labelsBottom + NOTE.top;
  const liftLines = [0.22, 0.8].map((share) => [onFace(0, DAM.height * share), onFace(length, DAM.height * share)].map(project));

  return {
    width: evenCeil(contentRight + padding),
    height: evenCeil(noteY + note.height + padding),
    solids, leaks, liftLines, labelsTop,
    ledger: { columns, rows: ledger.map((item, index) => ({ item, x: padding, y: padding + index * (ledger[0].height + LEDGER.rowGap) })) },
    note: { textLines: note, x: padding, y: noteY },
  };
}

const pointsText = (points) => points.map((point) => point.join(",")).join(" ");

export function DamLeaksBody({ layout, options }) {
  const theme = useTheme(), { colors } = theme;
  const accent = options.accent ?? colors.accent;
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const water = mixHex(accent, colors.surface, 0.28);
  const jet = mixHex(accent, colors.surface, 0.14);
  const jetLight = mixHex(accent, colors.surface, 0.55);
  const concrete = mixHex(colors.surface, colors.muted, 0.32);
  const ground = mixHex(colors.edge, colors.muted, 0.12);
  const crackInk = mixHex(concrete, colors.strong, 0.6);
  const plate = mixHex(colors.muted, colors.strong, 0.2);
  const { solids, leaks, ledger } = layout;

  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} border={false} />
    {ledger.rows.map((row, index) => (
      <LegendItem key={index} legendItem={row.item} columns={ledger.columns} x={row.x} y={row.y} color={index === 0 ? jet : plate} />
    ))}

    <StyleSolid faces={solids.ground} color={ground} treatment={paint} />
    <StyleSolid faces={solids.reservoir} color={water} treatment={paint} />
    <StyleSolid faces={solids.dam} color={concrete} treatment={paint} />
    {layout.liftLines.map((line, index) => <polyline key={index} points={pointsText(line)} fill="none" stroke={mixHex(concrete, colors.strong, 0.14)} strokeWidth={1} />)}

    {leaks.map((leak) => <g key={leak.index}>
      {leak.hairlines.map((line, side) => <polyline key={side} points={pointsText(line)} fill="none" stroke={crackInk} strokeWidth={1.2} strokeLinejoin="round" strokeLinecap="round" />)}
      {leak.crack && <polygon points={pointsText(leak.crack)} fill={crackInk} />}
      {leak.patch && <g>
        <polygon points={pointsText(leak.patch)} fill={mixHex(plate, colors.strong, 0.35)} transform={`translate(0 ${PATCH.thickness})`} />
        <polygon points={pointsText(leak.patch)} fill={plate} />
        {leak.bolts.map(([x, y], index) => <circle key={index} cx={x} cy={y} r={PATCH.bolt} fill={concrete} />)}
      </g>}
    </g>)}
    {leaks.filter((leak) => leak.splash).map((leak) => <polygon key={leak.index} points={pointsText(leak.splash)} fill={jetLight} />)}
    {leaks.filter((leak) => leak.jet).map((leak) => <g key={leak.index}>
      <polygon points={pointsText(leak.jet)} fill={jet} />
      <polygon points={pointsText(leak.highlight)} fill={jetLight} opacity={0.6} />
    </g>)}

    {leaks.map((leak) => <g key={leak.index}>
      <Connector x1={leak.leaderFrom[0]} y1={leak.leaderFrom[1] + LABEL.leader} x2={leak.labelX} y2={layout.labelsTop - LABEL.leader} lineWidth={1} />
      <TitleBlock titleBlock={leak.label} x={leak.labelX} y={layout.labelsTop} anchor="middle" />
    </g>)}
    <TextLines textLines={layout.note.textLines} x={layout.note.x} y={layout.note.y} textColor={colors.muted} />
  </g>;
}
