// Balanced rows of at most maxColumns cells (seven cells make rows of four and three), in reading order. A shorter last
// row is centered, so its column positions fall on half steps; multiply by the cell pitch to place a cell.
export function gridCells(count, maxColumns) {
  if (!Number.isInteger(count) || count < 1 || !Number.isInteger(maxColumns) || maxColumns < 1) throw new RangeError("gridCells needs a positive whole count and maxColumns");
  const rows = Math.ceil(count / maxColumns);
  const columns = Math.ceil(count / rows);
  const cells = Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns);
    const inRow = Math.min(columns, count - row * columns);
    return { row, column: (index % columns) + (columns - inRow) / 2 };
  });
  return { columns, rows, cells };
}

// Where each of a run of sizes starts when they stack one after another with gap between them: the tops of rows of
// these heights, or the lefts of columns of these widths.
export function stackOffsets(sizes, gap) {
  return sizes.map((_, index) => sizes.slice(0, index).reduce((sum, size) => sum + size + gap, 0));
}
