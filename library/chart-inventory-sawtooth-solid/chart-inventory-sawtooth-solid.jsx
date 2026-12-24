import React from "react";
import {
  englishLabels,
  Bracket,
  Connector,
  DESIGN_STYLE_OPTIONS,
  Marker,
  PlotAnnotation,
  SOLID_FACE_RADIUS,
  STATUS_TONES,
  StyleShape,
  Surface,
  TYPE_SCALE,
  TextFitError,
  TextLines,
  accentShade,
  accentTint,
  amountFormatter,
  evenCeil,
  intersectParts,
  isometricProjection,
  markerExtent,
  measureBracket,
  measureLines,
  plotAnnotationCorners,
  prismFaceFills,
  roundCoordinate,
  styleGeometry,
  useTheme,
  valueScale,
  visibleParts,
} from "svgdiagram-ai/kit";

// The stock solid: the value axis height, the narrowest period, and how far the solid runs back into the page.
const PLOT = Object.freeze({ height: 230, minimumPitch: 50, depth: 44 });
// The floor plinth under the solid: its thickness and how far it reaches past the solid's right end and back face.
const PLINTH = Object.freeze({ thickness: 8, right: 14, back: 12 });
// Label spacing: from a mark to its text, clearance kept from the solid, the step of the upward label search, and the
// gap before the datum labels right of the solid.
const LABEL = Object.freeze({ gap: 8, clearance: 6, step: 2, endGap: 18, search: 600 });
// Order-to-receipt and stockout brackets under the period axis: the gap above the first row, between rows and between
// labels in a row, and the shortest span a bracket can draw (a briefer stockout keeps its exact floor patch and centers
// a bracket this long on it).
const BRACKET_ROW = Object.freeze({ top: 12, gap: 10, labelGap: 14, minimumSpan: 16 });
// How strongly the translucent safety-stock slab tints what shows through it where stock has dipped into the reserve
// (inside the opaque solid only its edge shows), and the datum line widths.
const SLAB = Object.freeze({ opacity: 0.5, edgeWidth: 1.5, backEdgeOpacity: 0.55 });
const DATUM = Object.freeze({ width: 1.5, dash: "5 4" });
// Faint seams on the front face at every period boundary, so each period's draw-down reads as its own slope.
const SEAM = Object.freeze({ width: 1, opacity: 0.4 });
const GRID_OPACITY = 0.25;
const MARGIN = 14;
const MARKER_SIZE = "sm";
const UNIT = Object.freeze({ unitX: 1, unitY: 1 / Math.sqrt(3), unitZ: 1 });
const FIXED = Object.freeze(Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS)
  .map(([name, specification]) => [name, specification.default])));

const distinctPoints = (points) => points.filter((point, index) => {
  const previous = points[(index + points.length - 1) % points.length];
  return point[0] !== previous[0] || point[1] !== previous[1];
});
const rectangle = ({ left, top, right, bottom }) => [[left, top], [right, top], [right, bottom], [left, bottom]];
const boxesTouch = (a, b, gap) => a.left < b.right + gap && b.left < a.right + gap && a.top < b.bottom + gap && b.top < a.bottom + gap;

// The on-hand profile as [period position, stock] vertices: receipts lift stock at the start of their period, demand
// draws it down evenly through the period, and demand meeting an empty shelf is unmet. Also the stock at each period
// start after its receipt, the stock just before each receipt, and the stockout spans with their unmet demand.
function stockProfile({ openingStock, periods, orders }) {
  const receipts = new Map(orders.map((order) => [order.end, order.receiptQuantity]));
  const points = [[0, openingStock]], startStock = [], beforeReceipt = new Map(), stockouts = [];
  let stock = openingStock;
  periods.forEach(({ demand }, index) => {
    if (receipts.has(index)) {
      beforeReceipt.set(index, stock);
      stock += receipts.get(index);
      points.push([index, stock]);
    }
    startStock.push(stock);
    if (stock >= demand) {
      stock -= demand;
      points.push([index + 1, stock]);
      return;
    }
    const emptyAt = index + stock / demand;
    if (stock > 0) points.push([emptyAt, 0]);
    points.push([index + 1, 0]);
    const previous = stockouts.at(-1);
    if (previous && previous.end === emptyAt) {
      previous.end = index + 1;
      previous.unmet += demand - stock;
    } else stockouts.push({ start: emptyAt, end: index + 1, unmet: demand - stock });
    stock = 0;
  });
  const vertices = points.filter((point, index) => index === 0 || point[0] !== points[index - 1][0] || point[1] !== points[index - 1][1]);
  return { vertices, startStock, beforeReceipt, stockouts, endStock: stock };
}

// Consecutive vertex runs of the profile that enclose stock: a run ends where the profile lies flat on the floor.
function filledRuns(vertices) {
  const runs = [];
  let run = [vertices[0]];
  vertices.slice(1).forEach((point, index) => {
    const previous = vertices[index];
    if (previous[1] === 0 && point[1] === 0) {
      if (run.length > 1) runs.push(run);
      run = [point];
    } else run.push(point);
  });
  if (run.length > 1) runs.push(run);
  return runs;
}

// The part of a profile segment on one side of level (at or above it, or at or below it), or null when none is.
function segmentPart([[t0, s0], [t1, s1]], level, above) {
  const inside = (stock) => (above ? stock >= level : stock <= level);
  if (!inside(s0) && !inside(s1)) return null;
  if (inside(s0) && inside(s1)) return [[t0, s0], [t1, s1]];
  const cross = t0 + (t1 - t0) * (level - s0) / (s1 - s0);
  return inside(s0) ? [[t0, s0], [cross, level]] : [[cross, level], [t1, s1]];
}

// The front-plane gaps between the profile and level where stock has fallen below it, as [period position, stock]
// polygons closed along level.
function gapsBelow(vertices, level) {
  const gaps = [];
  let run = null;
  vertices.slice(1).forEach((vertex, index) => {
    const part = segmentPart([vertices[index], vertex], level, false);
    const open = part && (part[0][1] < level || part[1][1] < level);
    if (!open) {
      if (run) gaps.push(run);
      run = null;
      return;
    }
    if (!run) run = [part[0]];
    run.push(part[1]);
  });
  if (run) gaps.push(run);
  return gaps.map((points) => [[points[0][0], level], ...points, [points.at(-1)[0], level]]);
}

// The page height of the highest painted part over the column at x: where text above the solid must stay clear.
function skylineAt(polygons, x) {
  let top = Infinity;
  polygons.forEach((polygon) => polygon.forEach((point, index) => {
    const next = polygon[(index + 1) % polygon.length];
    const [left, right] = point[0] <= next[0] ? [point, next] : [next, point];
    if (x < left[0] || x > right[0]) return;
    const y = left[0] === right[0] ? Math.min(left[1], right[1]) : left[1] + (right[1] - left[1]) * (x - left[0]) / (right[0] - left[0]);
    top = Math.min(top, y);
  }));
  return top;
}

export function layoutInventorySawtooth(parameters, measureText, localize = englishLabels) {
  const { unit, durationUnit, openingStock, reorderPoint, safetyStock, periods, orders } = parameters;
  const profile = stockProfile(parameters);
  const count = periods.length;
  const highest = Math.max(reorderPoint, ...profile.vertices.map(([, stock]) => stock));
  const scale = valueScale([0, highest], { ticks: 5 });
  const level = (stock) => scale.position(stock) * PLOT.height;
  const format = amountFormatter([...scale.ticks, openingStock, reorderPoint, safetyStock, ...orders.map((order) => order.receiptQuantity),
    ...profile.stockouts.map((stockout) => stockout.unmet)], undefined, localize.language);
  const text = (content, style = TYPE_SCALE.smallStrong) => measureLines([content], { style, measureText });
  const periodTexts = periods.map((period) => text(period.label));
  const pitch = evenCeil(Math.max(PLOT.minimumPitch, ...periodTexts.map((label) => label.width + LABEL.gap * 2)));
  const tickTexts = scale.ticks.map((tick) => text(format(tick), TYPE_SCALE.small));
  const axisTitle = text(localize("On hand · {0}", [unit]));
  const receiptTexts = orders.map((order) => text(localize("+{0} received", [format(order.receiptQuantity)])));
  const datumTexts = { reorder: text(localize("Reorder point {0}", [format(reorderPoint)])), safety: text(localize("Safety stock {0}", [format(safetyStock)])) };
  const spans = [
    ...orders.map((order) => ({ kind: "order", start: order.start, end: order.end, order,
      label: localize("Order to receipt · {0} {1}", [order.end - order.start, durationUnit]) })),
    ...profile.stockouts.map((stockout) => ({ kind: "stockout", start: stockout.start, end: stockout.end,
      label: localize("Stockout · {0} {1} unmet", [format(stockout.unmet), unit]) })),
  ].map((span) => {
    const length = Math.max(BRACKET_ROW.minimumSpan, (span.end - span.start) * pitch);
    return { ...span, length, bracket: measureBracket({ label: text(span.label, TYPE_SCALE.small) }, { length, shape: "square", side: "bottom" }) };
  }).sort((a, b) => a.start - b.start || a.end - b.end);

  const place = (originX, originY) => {
    const project = isometricProjection({ x: originX, y: originY, ...UNIT });
    const point = (station, back, z) => project([station * pitch / 2, -station * pitch / 2 - back, z]);
    const at = (station, stock, back = 0) => point(station, back, level(stock));
    const plotRight = count;
    const plinthRight = count + PLINTH.right / pitch;
    const plinth = {
      top: [point(0, 0, 0), point(plinthRight, 0, 0), point(plinthRight, PLOT.depth + PLINTH.back, 0), point(0, PLOT.depth + PLINTH.back, 0)],
      front: [point(0, 0, -PLINTH.thickness), point(plinthRight, 0, -PLINTH.thickness), point(plinthRight, 0, 0), point(0, 0, 0)],
      right: [point(plinthRight, 0, -PLINTH.thickness), point(plinthRight, PLOT.depth + PLINTH.back, -PLINTH.thickness),
        point(plinthRight, PLOT.depth + PLINTH.back, 0), point(plinthRight, 0, 0)],
    };
    const stockouts = profile.stockouts.map((stockout) =>
      [at(stockout.start, 0), at(stockout.end, 0), at(stockout.end, 0, PLOT.depth), at(stockout.start, 0, PLOT.depth)]);
    const segments = profile.vertices.slice(1).map((vertex, index) => [profile.vertices[index], vertex])
      .filter(([[t0, s0], [t1, s1]]) => t1 > t0 && (s0 > 0 || s1 > 0));
    const strip = ([[t0, s0], [t1, s1]]) => [at(t0, s0), at(t1, s1), at(t1, s1, PLOT.depth), at(t0, s0, PLOT.depth)];
    const tops = segments.map(strip);
    const fronts = filledRuns(profile.vertices).map((run) => distinctPoints([at(run[0][0], 0), ...run.map(([t, s]) => at(t, s)), at(run.at(-1)[0], 0)]));
    const end = profile.endStock > 0
      ? [at(plotRight, 0), at(plotRight, 0, PLOT.depth), at(plotRight, profile.endStock, PLOT.depth), at(plotRight, profile.endStock)]
      : null;
    const seams = periods.slice(1).map((_, index) => {
      const boundary = index + 1;
      const stock = Math.min(profile.startStock[boundary], profile.beforeReceipt.get(boundary) ?? profile.startStock[boundary]);
      return stock > 0 ? [at(boundary, 0), at(boundary, stock)] : null;
    }).filter(Boolean);

    const slabTop = [at(0, safetyStock), at(plotRight, safetyStock), at(plotRight, safetyStock, PLOT.depth), at(0, safetyStock, PLOT.depth)];
    const frontLevelY = at(0, safetyStock)[1];
    const above = rectangle({ left: originX - 10, top: originY - PLOT.height * 2, right: originX + plotRight * pitch + 10, bottom: frontLevelY });
    const covers = [
      ...fronts.flatMap((front) => intersectParts(front, above).map((rings) => rings[0])),
      ...segments.map((segment) => segmentPart(segment, safetyStock, true)).filter(Boolean).filter(([[t0], [t1]]) => t1 > t0).map(strip),
      ...(profile.endStock > safetyStock ? [[at(plotRight, safetyStock), at(plotRight, safetyStock, PLOT.depth),
        at(plotRight, profile.endStock, PLOT.depth), at(plotRight, profile.endStock)]] : []),
    ];
    const slab = {
      front: gapsBelow(profile.vertices, safetyStock).map((gap) => [distinctPoints(gap.map(([t, stock]) => at(t, stock)))]),
      end: profile.endStock < safetyStock ? [[[at(plotRight, profile.endStock), at(plotRight, profile.endStock, PLOT.depth),
        at(plotRight, safetyStock, PLOT.depth), at(plotRight, safetyStock)]]] : [],
      top: visibleParts(slabTop, covers),
      backEdge: visibleParts(rectangle({ left: slabTop[3][0], right: slabTop[2][0],
        top: slabTop[3][1] - SLAB.edgeWidth / 2, bottom: slabTop[3][1] + SLAB.edgeWidth / 2 }), covers),
      edge: [at(0, safetyStock), at(plotRight, safetyStock), at(plotRight, safetyStock, PLOT.depth)],
    };
    const reorder = [at(0, reorderPoint), at(plotRight, reorderPoint), at(plotRight, reorderPoint, PLOT.depth)];

    const solids = [plinth.top, plinth.front, plinth.right, ...tops, ...fronts, ...(end ? [end] : [])];
    const placed = [];
    const findClearSpot = (label, anchorX, floorY, name) => {
      const candidates = [anchorX - label.width / 2, anchorX - label.width + LABEL.gap, anchorX - LABEL.gap];
      let best = null;
      candidates.forEach((left) => {
        for (let step = 0; step < LABEL.search; step++) {
          const top = floorY - label.height - step * LABEL.step;
          const box = { left, top, right: left + label.width, bottom: top + label.height };
          const samples = Array.from({ length: Math.ceil((box.right - box.left) / LABEL.step) + 3 }, (_, index) =>
            Math.min(box.right + LABEL.clearance, box.left - LABEL.clearance + index * LABEL.step));
          const clearOfSolid = samples.every((x) => skylineAt(solids, x) >= box.bottom + LABEL.clearance);
          if (clearOfSolid && !placed.some((other) => boxesTouch(box, other, LABEL.clearance))) {
            if (!best || box.top > best.top) best = box;
            return;
          }
        }
      });
      if (!best) throw new TextFitError(`${name} label cannot clear the stock solid`);
      placed.push(best);
      return { x: roundCoordinate(best.left), y: roundCoordinate(best.top) };
    };
    const receipts = orders.map((order, index) => {
      const peak = at(order.end, profile.startStock[order.end], PLOT.depth / 2);
      return { text: receiptTexts[index], ...findClearSpot(receiptTexts[index], peak[0], peak[1] - PLOT.depth / Math.sqrt(3) / 2 - LABEL.gap, localize("Receipt")) };
    });

    const datumX = roundCoordinate(Math.max(point(plinthRight, PLOT.depth + PLINTH.back, 0)[0], reorder[2][0]) + LABEL.endGap);
    const datumOrder = [{ kind: "reorder", anchor: reorder[2] }, { kind: "safety", anchor: slab.edge[2] }];
    let previousBottom = -Infinity;
    const datums = datumOrder.map(({ kind, anchor }) => {
      const label = datumTexts[kind];
      const y = roundCoordinate(Math.max(anchor[1] - label.height / 2, previousBottom + LABEL.gap));
      previousBottom = y + label.height;
      return { kind, text: label, anchor, x: datumX, y };
    });

    const periodY = roundCoordinate(originY + PLINTH.thickness + LABEL.gap);
    const periodLabels = periodTexts.map((label, index) => ({ text: label, x: at(index + 0.5, 0)[0], y: periodY }));
    const ticks = periods.map((_, index) => at(index, 0)[0]).concat(at(count, 0)[0]);
    const rowsTop = periodY + Math.max(...periodTexts.map((label) => label.height)) + BRACKET_ROW.top;
    const rows = [];
    const bracketPlaces = spans.map((span) => {
      const { bracket } = span;
      const middle = (at(span.start, 0)[0] + at(span.end, 0)[0]) / 2;
      const left = roundCoordinate(middle - span.length / 2), right = left + span.length;
      const extent = { left: Math.min(left, middle - bracket.label.width / 2), right: Math.max(right, middle + bracket.label.width / 2) };
      let row = rows.findIndex((taken) => taken.every((other) => extent.right + BRACKET_ROW.labelGap <= other.left || other.right + BRACKET_ROW.labelGap <= extent.left));
      if (row < 0) row = rows.push([]) - 1;
      rows[row].push(extent);
      return { ...span, left, extent, row };
    });
    const rowHeight = Math.max(...spans.map((span) => span.bracket.reach)) + BRACKET_ROW.gap;
    const spanBrackets = bracketPlaces.map((place) => {
      const y = roundCoordinate(rowsTop + place.row * rowHeight);
      if (place.kind === "stockout") return { ...place, y, drops: [] };
      const { order } = place;
      const marker = at(order.start, profile.startStock[order.start]);
      const receiptBase = at(order.end, profile.beforeReceipt.get(order.end));
      return {
        ...place, y, marker,
        drops: [[marker[0], marker[1] + markerExtent(MARKER_SIZE), y], [receiptBase[0], receiptBase[1], y]],
      };
    });

    const tickLabels = scale.ticks.map((tick, index) => ({
      value: tick, text: tickTexts[index], y0: at(0, tick)[1],
      x: roundCoordinate(originX - LABEL.gap - tickTexts[index].width),
      y: roundCoordinate(at(0, tick)[1] - tickTexts[index].height / 2),
    }));
    const titleY = roundCoordinate(Math.min(...tickLabels.map((tick) => tick.y)) - axisTitle.height - LABEL.gap);
    const axis = { text: axisTitle, x: roundCoordinate(originX - LABEL.gap - axisTitle.width), y: titleY };

    const annotationPoints = [...receipts, ...datums]
      .flatMap((label) => plotAnnotationCorners({ x: label.x, y: label.y, width: label.text.width, height: label.text.height }));
    const textPoints = [
      ...periodLabels.flatMap((label) => [[label.x - label.text.width / 2, label.y], [label.x + label.text.width / 2, label.y + label.text.height]]),
      ...tickLabels.flatMap((tick) => [[tick.x, tick.y], [tick.x + tick.text.width, tick.y + tick.text.height]]),
      [axis.x, axis.y], [axis.x + axis.text.width, axis.y + axis.text.height],
      ...spanBrackets.flatMap((place) => [[place.extent.left, place.y], [place.extent.right, place.y + place.bracket.reach]]),
    ];
    return {
      pitch, plinth, stockouts, tops, fronts, end, seams, slab, reorder, receipts, datums,
      periodLabels, ticks, spanBrackets, tickLabels, axis, originX, originY,
      gridRight: at(plotRight, 0)[0],
      bounds: [...solids.flat(), ...slab.front.flat(2), ...slab.end.flat(2), ...reorder, ...annotationPoints, ...textPoints],
    };
  };

  const initial = place(0, 0);
  const minX = Math.min(...initial.bounds.map((point) => point[0])), maxX = Math.max(...initial.bounds.map((point) => point[0]));
  const minY = Math.min(...initial.bounds.map((point) => point[1])), maxY = Math.max(...initial.bounds.map((point) => point[1]));
  return {
    ...place(roundCoordinate(MARGIN - minX), roundCoordinate(MARGIN - minY)),
    width: evenCeil(maxX - minX + MARGIN * 2), height: evenCeil(maxY - minY + MARGIN * 2),
  };
}

const ringsPath = (rings) => rings.map((ring) => `M${ring.map((point) => point.join(",")).join("L")}Z`).join("");
const pairs = (points) => points.slice(1).map((point, index) => [points[index], point]);
const polygonPoints = (points) => points.map((point) => point.join(",")).join(" ");

export function InventorySawtoothBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const fills = prismFaceFills(accent, theme);
  const plinthFills = prismFaceFills(theme.colors.line, theme);
  const safety = STATUS_TONES.warning, stockout = STATUS_TONES.negative;
  const treatment = styleGeometry({ ...FIXED, cardFill: "solid", borderWeight: "none", shadow: "none" });
  const face = (points, color, light, key) => <StyleShape key={key} points={points} color={color} treatment={treatment} radius={SOLID_FACE_RADIUS} light={light} />;
  const { slab } = layout;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" lift={false} />
    {layout.tickLabels.map((tick) => <g key={tick.value}>
      {tick.value > 0 && <Connector x1={layout.originX} y1={tick.y0} x2={layout.gridRight} y2={tick.y0} lineWidth={1} lineOpacity={GRID_OPACITY} head={false} />}
      <TextLines textLines={tick.text} x={tick.x} y={tick.y} textColor={theme.colors.muted} />
    </g>)}
    <TextLines textLines={layout.axis.text} x={layout.axis.x} y={layout.axis.y} textColor={theme.colors.muted} />

    {face(layout.plinth.top, plinthFills.top)}
    {face(layout.plinth.right, plinthFills.right, "upright")}
    {face(layout.plinth.front, plinthFills.left, "upright")}
    {layout.stockouts.map((floor, index) => <polygon key={index} points={polygonPoints(floor)} fill={prismFaceFills(stockout, theme).top} />)}

    {layout.tops.map((points, index) => face(points, fills.top, undefined, `top-${index}`))}
    {layout.end && face(layout.end, fills.right, "upright")}
    {layout.fronts.map((points, index) => face(points, fills.left, "upright", `front-${index}`))}
    {layout.seams.map(([from, to], index) => <Connector key={index} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]}
      color={theme.colors.surface} lineWidth={SEAM.width} lineOpacity={SEAM.opacity} head={false} />)}

    {[...slab.front, ...slab.end, ...slab.top].map((rings, index) => <path key={index} d={ringsPath(rings)} fill={accentTint(safety, theme)}
      fillOpacity={SLAB.opacity} fillRule="evenodd" />)}
    {slab.backEdge.map((rings, index) => <path key={index} d={ringsPath(rings)} fill={accentShade(safety, theme)} fillOpacity={SLAB.backEdgeOpacity} />)}
    {pairs(slab.edge).map(([from, to], index) => <Connector key={index} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]}
      color={accentShade(safety, theme)} lineWidth={SLAB.edgeWidth} head={false} />)}
    {pairs(layout.reorder).map(([from, to], index) => <Connector key={index} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]}
      color={theme.colors.strong} lineWidth={DATUM.width} dash={DATUM.dash} head={false} />)}

    <Connector x1={layout.originX} y1={layout.originY + PLINTH.thickness} x2={layout.ticks.at(-1)} y2={layout.originY + PLINTH.thickness} lineWidth={1} head={false} />
    {layout.ticks.map((x, index) => <Connector key={index} x1={x} y1={layout.originY + PLINTH.thickness} x2={x} y2={layout.originY + PLINTH.thickness + 4} lineWidth={1} head={false} />)}
    {layout.periodLabels.map((label, index) => <TextLines key={index} textLines={label.text} x={label.x} y={label.y} anchor="middle" textColor={theme.colors.muted} />)}

    {layout.spanBrackets.map((place, index) => <g key={index}>
      {place.drops.map(([x, y1, y2], drop) => <Connector key={drop} x1={x} y1={y1} x2={x} y2={y2} lineWidth={1} dash="2 3" head={false} />)}
      <Bracket bracket={place.bracket} x={place.left} y={place.y} lineColor={accentShade(place.kind === "stockout" ? stockout : accent, theme)}
        textColor={place.kind === "stockout" ? accentShade(stockout, theme) : undefined} />
      {place.marker && <Marker x={place.marker[0]} y={place.marker[1]} size={MARKER_SIZE} color={accentShade(accent, theme)} backdrop={fills.left} />}
    </g>)}

    {layout.datums.map((datum) => <Connector key={datum.kind} x1={datum.anchor[0]} y1={datum.anchor[1]} x2={datum.x - 4} y2={datum.y + datum.text.height / 2}
      color={datum.kind === "safety" ? accentShade(safety, theme) : theme.colors.strong} lineWidth={1} head={false} />)}
    {[...layout.receipts, ...layout.datums].map((label, index) => <PlotAnnotation key={index} x={label.x} y={label.y}
      width={label.text.width} height={label.text.height}>
      <TextLines textLines={label.text} x={label.x} y={label.y} textColor={theme.colors.strong} />
    </PlotAnnotation>)}
  </g>;
}
