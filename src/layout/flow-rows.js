// Packs measured items ({ width }), such as pills, tags, or legend entries, into lines left to right, starting a new line
// when the next item would pass maxWidth; an item wider than maxWidth gets a line of its own. Items keep gap between them
// and lines keep rowGap, each line rowHeight tall. Every line lists its items with x from the line's start, its width
// (to center or right-align it), and its y; width is the widest line.
export function flowRows(items, { maxWidth, gap, rowGap = gap, rowHeight }) {
  if (![maxWidth, gap, rowGap, rowHeight].every(Number.isFinite)) throw new RangeError("flowRows needs a finite maxWidth, gap, rowGap, and rowHeight");
  const lines = [];
  for (const item of items) {
    const line = lines.at(-1);
    if (line && line.width + gap + item.width <= maxWidth) {
      line.items.push({ item, x: line.width + gap });
      line.width += gap + item.width;
    } else lines.push({ items: [{ item, x: 0 }], width: item.width, y: lines.length * (rowHeight + rowGap) });
  }
  return {
    lines,
    width: Math.max(0, ...lines.map((line) => line.width)),
    height: lines.length ? lines.length * rowHeight + (lines.length - 1) * rowGap : 0,
  };
}
