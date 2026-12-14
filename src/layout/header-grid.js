import { evenCeil } from "./coordinates.js";
import { stackOffsets } from "./grid.js";

// The frame of a grid with a header row over its columns and a header column beside its rows. Headers and cells are
// measured by the caller; each column is as wide as its widest cell or header and each row as tall as its tallest, with
// gap between them (columnGap between columns and rowGap between rows, each gap by default). Positions are relative to the frame's top-left corner.
export function layoutHeaderGrid({ columnHeads, rowHeads, columnWidths, rowHeights, gap, columnGap = gap, rowGap = gap }) {
  if (!columnHeads.length || !rowHeads.length || columnHeads.length !== columnWidths.length || rowHeads.length !== rowHeights.length) throw new RangeError("A header grid needs at least one column and row, each with a header and a size");
  const rowHeadWidth = Math.max(...rowHeads.map((head) => head.width));
  const columnHeadHeight = Math.max(...columnHeads.map((head) => head.height));
  const widths = columnWidths.map((width, index) => evenCeil(Math.max(width, columnHeads[index].width)));
  const heights = rowHeights.map((height, index) => evenCeil(Math.max(height, rowHeads[index].height)));
  const bodyLeft = rowHeadWidth + columnGap, bodyTop = columnHeadHeight + rowGap;
  const columns = stackOffsets(widths, columnGap).map((offset, index) => ({ left: bodyLeft + offset, width: widths[index], center: bodyLeft + offset + widths[index] / 2 }));
  const rows = stackOffsets(heights, rowGap).map((offset, index) => ({ top: bodyTop + offset, height: heights[index], center: bodyTop + offset + heights[index] / 2 }));
  const last = { column: columns.at(-1), row: rows.at(-1) };
  return { rowHeadWidth, columnHeadHeight, columns, rows, width: last.column.left + last.column.width, height: last.row.top + last.row.height };
}
