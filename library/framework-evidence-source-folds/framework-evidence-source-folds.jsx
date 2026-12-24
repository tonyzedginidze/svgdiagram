import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, evenCeil, mixHex, readableInk, roundedPolygonPath, seriesColors, styleText,
  useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const SHEET = Object.freeze({ inset: 13, fold: 14, top: 13, bottom: 12, minWidth: 140, gutter: 67, groupGap: 24, rowGap: 12, layerStep: 3.2 });

function paperHeight(measure, root) {
  return measure.height + SHEET.top + SHEET.bottom + (root?.height ?? 0) + (root ? 3 : 0);
}

function paperPath(x, y, width, height) {
  return roundedPolygonPath([[x, y], [x + width - SHEET.fold, y], [x + width, y + SHEET.fold], [x + width, y + height], [x, y + height]], 3);
}

export function layoutEvidenceSourceFolds({ evidenceRecords }, measureText, options, localize = englishLabels) {
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 168) => wrapLines(text, { measureText, style, maxWidth, wordCap: maxWidth + 26 });
  const children = new Map(evidenceRecords.map(({ id }) => [id, evidenceRecords.filter(({ parent }) => parent === id)]));
  const roots = evidenceRecords.filter(({ parent }) => parent === undefined);
  const leaves = evidenceRecords.filter(({ id }) => children.get(id).length === 0);
  const summary = wrapTitleBlock({
    eyebrow: localize("Traceable reports and source artifacts"), title: localize("{0} reports · {1} roots", [leaves.length, roots.length]),
    description: localize("Each branch ends at a report with one recorded provenance path"),
  }, { measureText, style: styleText(options), maxWidth: 431, wordCap: 470 });
  const labels = new Map(evidenceRecords.map(({ id, label }) => [id, fit(label, TYPE_SCALE.smallStrong)]));
  const countUnder = (id) => children.get(id).length === 0 ? 1 : children.get(id).reduce((sum, item) => sum + countUnder(item.id), 0);
  const rootNotes = new Map(roots.map(({ id }) => {
    const count = countUnder(id);
    return [id, fit(localize(count === 1 ? "{0} final report" : "{0} final reports", [count]))];
  }));
  const level = (item) => item.parent === undefined ? 0 : children.get(item.id).length > 0 ? 1 : 2;
  const tiers = [...new Set(evidenceRecords.map(level))].sort((a, b) => a - b);
  const widths = tiers.map((tier) => Math.max(SHEET.minWidth, ...evidenceRecords
    .filter((item) => level(item) === tier)
    .map(({ id }) => Math.max(labels.get(id).width, rootNotes.get(id)?.width ?? 0) + 2 * SHEET.inset + SHEET.fold)));
  const columns = widths.map((_, i) => widths.slice(0, i).reduce((sum, width) => sum + width + SHEET.gutter, 0) + 11);
  const rowHeight = Math.max(...evidenceRecords.map(({ id }) => paperHeight(labels.get(id), rootNotes.get(id)))) + SHEET.rowGap;
  const top = summary.height + 51;
  let cursor = top + 2;
  const units = [], paths = [], groups = [];
  function place(item, family) {
    const kids = children.get(item.id).map((child) => place(child, family));
    const kind = level(item);
    const tier = tiers.indexOf(kind);
    const text = labels.get(item.id), note = rootNotes.get(item.id);
    const size = { width: widths[tier], height: paperHeight(text, note) };
    const y = kids.length ? (kids[0].center + kids.at(-1).center) / 2 : cursor + rowHeight / 2;
    if (!kids.length) cursor += rowHeight;
    const node = { id: item.id, text, note, tier, kind, family, center: y, x: columns[tier], y: y - size.height / 2, ...size,
      layers: kind === 0 ? countUnder(item.id) : 1 };
    units.push(node);
    kids.forEach((kid) => paths.push({ from: node, to: kid, family, weight: countUnder(kid.id) }));
    return node;
  }
  roots.forEach((root, family) => {
    const start = cursor;
    place(root, family);
    groups.push({ family, top: start - 4, height: cursor - start + 5 });
    cursor += SHEET.groupGap;
  });
  const headers = tiers.map((tier) => fit([localize("Original artifacts"), localize("Intermediate reuse"), localize("Final reports")][tier], TYPE_SCALE.smallStrong));
  const note = fit(localize("One sheet layer per final report · line width follows downstream report count"), TYPE_SCALE.small, 650);
  return {
    width: evenCeil(Math.max(columns.at(-1) + widths.at(-1) + 19, note.width + 17, summary.width + 22)),
    height: evenCeil(cursor + 17 + note.height),
    summary, columns, widths, groups, paths, units, headers, top, footer: cursor, note,
  };
}

export function EvidenceSourceFoldsBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { summary, groups, columns, widths, paths, units, headers, top, note, footer } = layout;
  const palette = seriesColors(groups.length, { palette: colors.palette, theme });
  const familyPaint = palette.map((color) => {
    const band = mixHex(color, colors.surface, 0.94);
    const sourceFace = mixHex(color, colors.surface, 0.87);
    const onBand = readableInk(mixHex(color, band, 0.54), colors.contrast, band, 3);
    const onSource = readableInk(onBand, colors.contrast, sourceFace, 3);
    const track = readableInk(onSource, colors.contrast, colors.surface, 3);
    return { band, sourceFace, track };
  });
  return <g>
    <TitleBlock titleBlock={summary} x={columns[0]} y={0} />
    {headers.map((label, i) => <TextLines key={i} x={columns[i]} y={top - 29} textLines={label} textColor={colors.muted} />)}
    {groups.map(({ family, top, height }) => <g key={family}>
      <rect x={3} y={top} width={columns.at(-1) + widths.at(-1) + 14} height={height} rx={8}
        fill={familyPaint[family].band} />
      <Connector x1={3} x2={3} y1={top + 10} y2={top + height - 9}
        color={palette[family]} lineWidth={2.3} lineOpacity={0.62} cap="round" />
    </g>)}
    {paths.map(({ from, to, family, weight }) => {
      const x1 = from.x + from.width + (from.layers - 1) * SHEET.layerStep,
        x2 = to.x, y1 = from.center, y2 = to.center;
      const near = Math.min(36, (x2 - x1) / 2);
      const color = familyPaint[family].track;
      const lineWidth = weight * 1.35;
      const bend = to.tier - from.tier > 1 ? columns[1] - 10 : x2 - 6;
      return <g key={to.id}>
        <path d={`M${x1} ${y1}C${Math.min(x1 + near, bend)} ${y1} ${Math.max(x1, bend - near)} ${y2} ${bend} ${y2}H${x2 - 6}`}
          fill="none" stroke={color} strokeWidth={lineWidth} />
        <Connector x1={x2 - 11} x2={x2} y1={y2} y2={y2}
          color={color} lineWidth={lineWidth} head={{ length: 5, halfWidth: 3 }} />
      </g>;
    })}
    {units.map(({ id, x, y, width, height, text, note, kind, family, layers }) => {
      const color = palette[family];
      const corner = x + width - SHEET.fold;
      const fill = kind === 0 ? familyPaint[family].sourceFace : colors.surface;
      return <g key={id}>
        {Array.from({ length: layers - 1 }, (_, i) => {
          const offset = (layers - i - 1) * SHEET.layerStep;
          return <path key={i} d={paperPath(x + offset, y + offset * 0.82, width, height)}
            fill={mixHex(color, colors.surface, 0.84)} stroke={mixHex(color, colors.surface, 0.5)} strokeWidth={0.85} />;
        })}
        <path d={paperPath(x, y, width, height)}
          fill={fill}
          stroke={mixHex(color, colors.surface, 0.59)} strokeWidth={0.9} />
        <path d={`M${corner} ${y + 1}V${y + SHEET.fold}H${x + width - 1}Z`}
          fill={mixHex(color, colors.surface, 0.74)} />
        <TextLines x={x + SHEET.inset} y={y + SHEET.top} textLines={text} textColor={colors.strong} />
        {note && <TextLines x={x + SHEET.inset} y={y + SHEET.top + text.height + 3} textLines={note}
          textColor={readableInk(colors.muted, colors.contrast, fill)} />}
      </g>;
    })}
    <TextLines x={columns[0]} y={footer} textLines={note} textColor={colors.muted} />
  </g>;
}
