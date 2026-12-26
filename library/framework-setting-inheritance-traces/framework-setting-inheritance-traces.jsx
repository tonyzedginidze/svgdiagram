import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, evenCeil, mixHex, readableInk, roundedPolygonPath, seriesColors, styleText,
  useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const REG = Object.freeze({ row: 60, depth: 17, pad: 11, gap: 48, minWidth: 142, radius: 3 });

export function layoutSettingInheritanceTraces({ nodes, settings, overrides }, measureText, options, localize = englishLabels) {
  const root = nodes.find(({ parent }) => parent === undefined);
  const values = new Map(nodes.map(({ id }) => [id, new Map(overrides.filter(({ scopeId }) => scopeId === id).map(({ settingId, value }) => [settingId, value]))]));
  const labels = new Map(nodes.map(({ id, label }) => [id, label]));
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 158) => wrapLines(text, { measureText, style, maxWidth, wordCap: maxWidth + 28 });
  const rows = [];
  function walk(node, inherited, depth) {
    const local = values.get(node.id);
    const effective = settings.map(({ id, value }, i) => node === root
      ? { value, source: node.id, kind: "default" }
      : local.has(id) ? { value: local.get(id), source: node.id, kind: "local" }
        : { ...inherited[i], kind: "inherited" });
    rows.push({
      id: node.id, parent: node.parent, depth, title: fit(node.label, TYPE_SCALE.smallStrong),
      values: effective.map(({ value, source, kind }) => ({
        value, source, kind, text: fit(value, TYPE_SCALE.smallStrong),
        origin: fit(kind === "default" ? localize("Root default") : kind === "local" ? localize("Local override") : localize("From {0}", [labels.get(source)])),
      })),
    });
    nodes.filter(({ parent }) => parent === node.id).forEach((child) => walk(child, effective, depth + 1));
  }
  walk(root, [], 0);
  const resolving = rows.filter(({ values }) => values.some(({ kind, source }) => kind === "inherited" && source !== root.id)).length;
  const summary = wrapTitleBlock({
    eyebrow: localize("Scopes inheriting an override"),
    title: localize("{0} of {1} downstream scopes", [resolving, rows.length - 1]),
    description: localize(overrides.length === 1 ? "{0} explicit override · " : "{0} explicit overrides · ", [overrides.length])
      + localize("{0} settings", [settings.length]),
  }, { measureText, style: styleText(options), maxWidth: 450, wordCap: 483 });
  const top = summary.height + 57;
  const rowHeight = Math.max(REG.row, ...rows.flatMap(({ values }) => values.map(({ text, origin }) => text.height + origin.height + 23)));
  const scopeLabelX = REG.pad + 34;
  const scopeWidth = Math.max(...rows.map(({ title, depth }) => title.width + depth * REG.depth)) + 57;
  const columns = settings.map(({ label }, i) => {
    const title = fit(label, TYPE_SCALE.smallStrong);
    return { title, width: Math.max(REG.minWidth, title.width + 15,
      ...rows.map(({ values }) => Math.max(values[i].text.width, values[i].origin.width) + 28)) };
  });
  let x = REG.pad + scopeWidth + REG.gap;
  columns.forEach((column) => { column.x = x; x += column.width + REG.gap; });
  const positioned = rows.map((row, i) => ({ ...row, y: top + rowHeight * i }));
  const index = new Map(positioned.map((row) => [row.id, row]));
  const links = columns.flatMap((column, setting) => positioned.flatMap(({ parent, depth, values, y }) => {
    if (!parent || values[setting].kind !== "inherited") return [];
    return [{ column, setting, from: index.get(parent).y, to: y, depth }];
  }));
  const tail = top + rows.length * rowHeight;
  const note = fit(localize("Tracks show inherited values · a stopped track marks a local replacement"), TYPE_SCALE.small, 650);
  const right = Math.max(x - REG.gap + REG.pad, summary.width + 2 * REG.pad);
  return {
    width: evenCeil(right), height: evenCeil(tail + 36 + note.height), summary, rows: positioned, index, columns, links, note,
    top, tail, rowHeight, scopeLabelX, scopeHeading: fit(localize("Scope"), TYPE_SCALE.smallStrong), right, resolving,
  };
}

function tabShape(x, y, width, height) {
  const points = [[x, y], [x + width - 10, y], [x + width, y + 10],
    [x + width, y + height], [x, y + height], [x, y + height / 2 + 5], [x - 7, y + height / 2], [x, y + height / 2 - 5]];
  return roundedPolygonPath(points, REG.radius);
}

export function SettingInheritanceTracesBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { summary, columns, rows, index, links, top, tail, rowHeight, scopeLabelX, scopeHeading, note, right } = layout;
  const palette = seriesColors(columns.length, { palette: colors.palette, theme });
  const ground = theme.grounds[0].background;
  const scopeInk = readableInk(colors.line, colors.contrast, ground, 3);
  const tabFills = palette.map((color) => ({
    local: mixHex(color, colors.surface, 0.78),
    default: mixHex(color, colors.surface, 0.85),
    inherited: mixHex(color, colors.surface, 0.95),
  }));
  const trackInks = palette.map((color, i) => {
    const onGround = readableInk(mixHex(color, ground, 0.32), colors.contrast, ground, 3);
    return readableInk(onGround, colors.contrast, tabFills[i].local, 3);
  });
  const tabHeight = rowHeight - 15;
  const cy = (y) => y + tabHeight / 2;
  return <g>
    <TitleBlock titleBlock={summary} x={REG.pad} y={0} />
    <TextLines x={REG.pad} y={top - 28} textLines={scopeHeading} textColor={colors.muted} />
    {columns.map(({ x, title }, i) => <TextLines key={i} x={x} y={top - 28} textLines={title} textColor={colors.strong} />)}
    {rows.map(({ id, parent, depth, title, y }) => {
      const x = scopeLabelX + REG.depth * depth;
      const trunk = REG.pad + REG.depth * (depth - 1) + 7;
      return <g key={id}>
        {parent && <path d={`M${trunk} ${cy(index.get(parent).y)}V${cy(y) - 4}Q${trunk} ${cy(y)} ${trunk + 5} ${cy(y)}H${x - 6}`}
          fill="none" stroke={scopeInk} strokeWidth={1.15} />}
        <TextLines x={x} y={cy(y) - title.height / 2} textLines={title} textColor={colors.strong} />
        <Connector x1={REG.pad} x2={right - REG.pad} y1={y + rowHeight - 7} y2={y + rowHeight - 7} lineWidth={1} lineOpacity={0.39} />
      </g>;
    })}
    {links.map(({ column, setting, from, to, depth }, i) => {
      const x = column.x - 7;
      const rail = x - 10 - (3 - depth) * 8;
      return <g key={i}>
        <path d={`M${x} ${cy(from)}H${rail + 4}Q${rail} ${cy(from)} ${rail} ${cy(from) + 4}V${cy(to) - 4}Q${rail} ${cy(to)} ${rail + 4} ${cy(to)}H${x}`}
          fill="none" stroke={trackInks[setting]} strokeWidth={1.45} />
      </g>;
    })}
    {rows.map(({ id, y, values }) => <g key={id}>
      {values.map(({ kind, text, origin }, i) => {
        const { x, width } = columns[i];
        const color = palette[i];
        const local = kind === "local";
        const fill = tabFills[i][kind];
        const originInk = readableInk(local ? color : colors.muted, colors.contrast, fill);
        const stopInk = local ? readableInk(readableInk(color, colors.contrast, ground, 3), colors.contrast, fill, 3) : undefined;
        return <g key={i}>
          <path d={tabShape(x, y + 2, width, tabHeight)} fill={mixHex(color, colors.surface, 0.89)} stroke="none" />
          <path d={tabShape(x, y, width, tabHeight)} fill={fill}
            stroke={mixHex(color, colors.surface, local ? 0.3 : 0.62)} strokeWidth={local ? 1.25 : 0.9} />
          {local && <Connector x1={x + 1} x2={x + 1} y1={y + 8} y2={y + tabHeight - 8} color={stopInk} lineWidth={2.2} cap="round" />}
          <TextLines x={x + 13} y={y + (tabHeight - text.height - origin.height) / 2} textLines={text} textColor={colors.strong} />
          <TextLines x={x + 13} y={y + (tabHeight + text.height - origin.height) / 2 + 1} textLines={origin} textColor={originInk} />
        </g>;
      })}
    </g>)}
    <TextLines x={REG.pad} y={tail + 13} textLines={note} textColor={colors.muted} />
  </g>;
}
