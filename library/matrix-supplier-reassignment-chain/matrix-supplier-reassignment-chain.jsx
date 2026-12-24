import React from "react";
import {
  englishLabels,
  Connector, TextLines, TitleBlock, TYPE_SCALE, evenCeil, mixHex, readableInk, roundedRectPath, seriesColors, styleText,
  useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const GRID = Object.freeze({ minCell: 89, row: 63, gap: 30, side: 176 });

function bestAssignments(options, original) {
  let best = { plan: [], served: -1, changes: Infinity, ties: 0 };
  function assign(row, used, plan, served, changes) {
    if (row === options.length) {
      if (served > best.served || (served === best.served && changes < best.changes)) {
        best = { plan: [...plan], served, changes, ties: 1 };
      } else if (served === best.served && changes === best.changes) best.ties++;
      return;
    }
    for (const supplier of options[row].filter((id) => !used.has(id)).concat(null)) {
      if (supplier !== null) used.add(supplier);
      plan.push(supplier);
      assign(row + 1, used, plan, served + (supplier !== null ? 1 : 0), changes + (supplier !== original[row] ? 1 : 0));
      plan.pop();
      if (supplier !== null) used.delete(supplier);
    }
  }
  assign(0, new Set(), [], 0, 0);
  return best;
}

export function layoutSupplierReassignmentChain({ tasks, suppliers, edges, failedSupplierId }, measureText, options, localize = englishLabels) {
  const initial = tasks.map(({ supplierId }) => supplierId);
  const available = tasks.map(({ id }) => suppliers.filter(({ id: supplier }) => edges.some(({ from, to }) => from === id && to === supplier)).map(({ id }) => id));
  const { plan, served, changes, ties } = bestAssignments(available.map((row) => row.filter((id) => id !== failedSupplierId)), initial);
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 151) => wrapLines(text, { measureText, style, maxWidth, wordCap: maxWidth + 33 });
  const taskNames = tasks.map(({ name }) => fit(name, TYPE_SCALE.smallStrong));
  const supplierNames = suppliers.map(({ name }) => fit(name, TYPE_SCALE.smallStrong, 105));
  const status = fit(localize("Unavailable"));
  const key = [localize("Eligible"), localize("Retained assignment"), localize("Reassigned"), localize("Original assignment")].map((value) => fit(value));
  const changed = served === tasks.length
    ? localize(changes === 1 ? "{0} reassignment" : "{0} reassignments", [changes])
    : localize("{0} of {1} tasks covered", [served, tasks.length]);
  const summary = wrapTitleBlock({
    eyebrow: localize("Coverage after supplier loss"), title: changed,
    description: ties > 1 ? localize("One of {0} equally optimal assignments", [ties]) : served === tasks.length
      ? localize("All tasks stay covered with the fewest changes") : localize("Maximum coverage using the supplied eligibility"),
  }, { measureText, style: styleText(options), maxWidth: 355, wordCap: 395 });
  const failedIndex = suppliers.findIndex(({ id }) => id === failedSupplierId);
  const titleRise = supplierNames.map(({ height }, i) => 31 + height + (i === failedIndex ? 1 : -status.height));
  const top = summary.height + Math.max(65, ...titleRise.map((rise) => rise + 12));
  const left = Math.max(...taskNames.map(({ width }) => width)) + 23;
  const col = Math.max(GRID.minCell, ...supplierNames.map(({ width }) => width + 12));
  const gridRight = left + suppliers.length * col;
  const gridBottom = top + GRID.row * tasks.length;
  const spot = (row, supplier) => [
    left + (suppliers.findIndex(({ id }) => id === supplier) + 0.5) * col,
    top + (row + 0.5) * GRID.row,
  ];
  const nodes = tasks.flatMap((_, row) => available[row].map((supplier) => {
    const status = supplier === plan[row] ? supplier === initial[row] ? "retained" : "changed"
      : supplier === initial[row] ? "previous" : "eligible";
    return { point: spot(row, supplier), status, row, supplier };
  }));
  const chain = [];
  let row = initial.indexOf(failedSupplierId);
  let original = failedSupplierId;
  while (row !== -1 && plan[row] !== null) {
    const next = plan[row];
    chain.push({ from: spot(row, original), to: spot(row, next) });
    row = initial.indexOf(next);
    original = next;
  }
  const sideX = gridRight + GRID.gap;
  const assignments = plan.map((id, index) => ({
    y: top + (index + 0.5) * GRID.row, name: fit(suppliers.find((entry) => entry.id === id)?.name ?? localize("Uncovered"), TYPE_SCALE.smallStrong),
    status: fit(initial[index] === id ? localize("Retained") : id === null ? localize("Unassigned") : localize("Reassigned")),
    changed: initial[index] !== id,
  }));
  const columns = supplierNames.map((title, i) => ({
    title, x: left + (i + 0.5) * col, titleY: top - titleRise[i], closed: i === failedIndex,
  }));
  const legendWidth = key.reduce((sum, { width }) => sum + width + 36, 0);
  return {
    width: evenCeil(Math.max(sideX + GRID.side, legendWidth + 12)),
    height: evenCeil(gridBottom + 65),
    summary, top, left, col, gridRight, gridBottom, assignments, sideX, columns, status,
    taskRows: taskNames.map((label, index) => ({ label, y: top + (index + 0.5) * GRID.row })),
    chain, key, nodes, sideTitle: fit(localize("After supplier loss"), TYPE_SCALE.smallStrong),
    failedIndex,
  };
}

function Node({ point: [x, y], status, inks, eligibleInk, colors }) {
  if (status === "retained" || status === "changed") {
    const ink = status === "retained" ? inks[0] : inks[1];
    return <g>
      <circle cx={x} cy={y} r={11} fill={ink} fillOpacity={0.22} />
      <circle cx={x} cy={y} r={6} fill={ink} stroke={colors.surface} strokeWidth={1.1} />
    </g>;
  }
  if (status === "previous") {
    return <g>
      <circle cx={x} cy={y} r={7} fill={colors.surface} stroke={colors.muted} strokeWidth={1.5} strokeDasharray="2 1" />
      <path d={`M${x - 3} ${y + 3}L${x + 3} ${y - 3}`} fill="none" stroke={colors.muted} strokeWidth={1.25} />
    </g>;
  }
  return <circle cx={x} cy={y} r={4} fill={colors.surface} stroke={eligibleInk} strokeWidth={1.1} />;
}

export function SupplierReassignmentChainBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { summary, top, left, col, gridRight, gridBottom, taskRows, chain, key, nodes, failedIndex, columns, status, sideX, assignments, sideTitle } = layout;
  const background = theme.grounds[0].background;
  const failedFill = mixHex(colors.muted, colors.surface, 0.9);
  const [retained, changed] = seriesColors(2, { palette: colors.palette, theme });
  const haloOpacity = 0.14;
  const against = (ink, fills) => fills.reduce((value, fill) => readableInk(value, colors.contrast, fill, 3.15), ink);
  const nodeInks = [retained, changed].map((ink) => against(ink, [background, colors.surface]));
  const eligibleInk = against(mixHex(colors.muted, colors.surface, 0.48), [background, colors.surface, failedFill]);
  const routeInk = against(changed, [background, failedFill].map((fill) => mixHex(changed, fill, 1 - haloOpacity)));
  const changedText = readableInk(changed, colors.contrast, background);
  const failedX = left + col * failedIndex;
  const route = chain.flatMap(({ from, to }) => [from, to]).map((point) => point.join(",")).join(" ");
  let keyX = left;
  return <g>
    <TitleBlock titleBlock={summary} x={left} y={0} />
    <path d={roundedRectPath({ x: failedX + 1, y: top - 8, width: col - 2, height: gridBottom - top + 9, radius: 6 })}
      fill={failedFill} />
    {taskRows.map(({ label, y }, index) => <g key={index}>
      <TextLines x={left - 15} y={y - label.height / 2} textLines={label} anchor="end" textColor={colors.strong} />
      <Connector x1={left} x2={gridRight} y1={y + GRID.row / 2} y2={y + GRID.row / 2} lineWidth={1} lineOpacity={0.55} />
    </g>)}
    <Connector x1={left} x2={gridRight} y1={top} y2={top} lineWidth={1} />
    <TextLines x={sideX} y={top - 30} textLines={sideTitle} textColor={colors.strong} />
    {columns.map(({ x, title, titleY, closed }, index) => <g key={index}>
      <Connector x1={x} x2={x} y1={top + 3} y2={gridBottom - 3} lineWidth={1} lineOpacity={0.53} dash="dotted" />
      <TextLines x={x} y={titleY} textLines={title} anchor="middle" textColor={colors.strong} />
      {closed && <TextLines x={x} y={top - 27} textLines={status} anchor="middle" textColor={colors.muted} />}
    </g>)}
    {chain.length > 0 && <g>
      <polyline points={route} fill="none" stroke={changed} strokeOpacity={haloOpacity} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={route} fill="none" stroke={routeInk} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" />
      {chain.map(({ from, to }, index) => {
        const x = (from[0] + to[0]) / 2;
        const direction = Math.sign(to[0] - from[0]);
        return <path key={index} d={`M${x - direction * 5} ${to[1] - 4}L${x} ${to[1]}L${x - direction * 5} ${to[1] + 4}`}
          stroke={routeInk} strokeWidth={2} fill="none" strokeLinejoin="round" />;
      })}
    </g>}
    {nodes.map(({ row, supplier, ...node }) => <Node key={row + ":" + supplier} {...node} inks={nodeInks} eligibleInk={eligibleInk} colors={colors} />)}
    {assignments.map(({ name, status: state, y, changed }, index) => <g key={index}>
      <TextLines x={sideX} y={y - name.height - 1} textLines={name} textColor={colors.strong} />
      <TextLines x={sideX} y={y + 2} textLines={state} textColor={changed ? changedText : colors.muted} />
    </g>)}
    {key.map((caption, index) => {
      const x = keyX;
      keyX += caption.width + 36;
      const kind = ["eligible", "retained", "changed", "previous"][index];
      return <g key={index}>
        <Node point={[x + 6, gridBottom + 29]} status={kind} inks={nodeInks} eligibleInk={eligibleInk} colors={colors} />
        <TextLines x={x + 22} y={gridBottom + 22} textLines={caption} textColor={colors.muted} />
      </g>;
    })}
  </g>;
}
