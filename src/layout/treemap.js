// Area-exact rectangle partitions. Every part keeps its supplied order and receives exactly area × its share of the
// total; nothing is sorted, rounded, inflated or gapped inside a partition.

// The worst aspect ratio of parts with these areas laid side by side along a side of this length.
function worstRatio(areas, side) {
  const sum = areas.reduce((total, area) => total + area, 0);
  const thickness = sum / side;
  return Math.max(...areas.map((area) => Math.max((area / thickness) / thickness, thickness / (area / thickness))));
}

// Ordered squarified partition (Bruls, Huizing and van Wijk, without the size sort): rows run along the rectangle's
// shorter side and grow while their worst aspect ratio improves. Areas must total the rectangle's area.
export function squarify(areas, { x, y, width, height }) {
  const rects = [];
  let rest = { x, y, width, height };
  let index = 0;
  while (index < areas.length) {
    const side = Math.min(rest.width, rest.height);
    let end = index + 1;
    while (end < areas.length && worstRatio(areas.slice(index, end + 1), side) <= worstRatio(areas.slice(index, end), side)) end += 1;
    const row = areas.slice(index, end);
    const thickness = row.reduce((total, area) => total + area, 0) / side;
    let offset = 0;
    for (const area of row) {
      const length = area / thickness;
      rects.push(rest.width >= rest.height
        ? { x: rest.x, y: rest.y + offset, width: thickness, height: length }
        : { x: rest.x + offset, y: rest.y, width: length, height: thickness });
      offset += length;
    }
    rest = rest.width >= rest.height
      ? { x: rest.x + thickness, y: rest.y, width: rest.width - thickness, height: rest.height }
      : { x: rest.x, y: rest.y + thickness, width: rest.width, height: rest.height - thickness };
    index = end;
  }
  return rects;
}

// Ordered strip partition: parts fill full-width rows top to bottom in supplied order, split into the rows whose worst
// aspect ratio is smallest overall (a last small part never ends as a sliver row). Parts in a row sit gutter apart, so a
// row's height comes from its own usable width and every part's area is still exactly unitArea × its amount. Returns
// rows of { start, end, height, widths }.
export function stripRows(amounts, { width, unitArea, gutter }) {
  const rowOf = (start, end) => {
    const usable = width - gutter * (end - start - 1);
    const height = unitArea * amounts.slice(start, end).reduce((total, amount) => total + amount, 0) / usable;
    const widths = amounts.slice(start, end).map((amount) => unitArea * amount / height);
    return { start, end, height, widths, worst: Math.max(...widths.map((w) => Math.max(w / height, height / w))) };
  };
  const best = [{ worst: 0, rows: [] }];
  for (let end = 1; end <= amounts.length; end += 1) {
    best[end] = Array.from({ length: end }, (_, start) => {
      const row = rowOf(start, end);
      return { worst: Math.max(best[start].worst, row.worst), rows: [...best[start].rows, row] };
    }).reduce((winner, candidate) => (candidate.worst < winner.worst ? candidate : winner));
  }
  return best[amounts.length].rows;
}
