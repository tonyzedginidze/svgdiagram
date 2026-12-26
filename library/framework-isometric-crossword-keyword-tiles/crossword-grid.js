import { uppercaseText } from "svgdiagram-ai/kit";

// The crossword the hub word and its satellites make: the hub across row 0, each satellite down one hub column through a
// letter they share. Two words in neighboring columns may not hold tiles in the same row off the hub, or they would
// spell an unintended across word, so every placement keeps each tile's side neighbors empty.
export function crosswordGrid(hubLabel, satelliteLabels, language) {
  const hub = uppercaseText(hubLabel, language), words = satelliteLabels.map((label) => uppercaseText(label, language));
  const choices = words.map((word) => [...hub].flatMap((letter, column) => [...word].flatMap((own, cross) => (own === letter ? [{ column, cross }] : []))));
  choices.forEach((list, index) => {
    if (!list.length) throw new TypeError(`satellites[${index}].label shares no letter with the hub label`);
  });

  const rowsOf = (word, { cross }) => ({ above: cross, below: word.length - 1 - cross });
  const clashes = (placed, index, choice) => placed.some((other, otherIndex) => {
    if (other.column === choice.column) return true;
    if (Math.abs(other.column - choice.column) !== 1) return false;
    const a = rowsOf(words[index], choice), b = rowsOf(words[otherIndex], other);
    return (a.above > 0 && b.above > 0) || (a.below > 0 && b.below > 0);
  });
  // Shorter grids first, then rows balanced around the hub, then words spread apart along it.
  const score = (placed) => {
    const above = Math.max(...placed.map((choice, index) => rowsOf(words[index], choice).above));
    const below = Math.max(...placed.map((choice, index) => rowsOf(words[index], choice).below));
    const columns = placed.map((choice) => choice.column).sort((a, b) => a - b);
    const closest = Math.min(...columns.slice(1).map((column, index) => column - columns[index]));
    return [above + below, Math.abs(above - below), -closest];
  };
  const better = (a, b) => {
    const index = a.findIndex((value, at) => value !== b[at]);
    return index >= 0 && a[index] < b[index];
  };
  let best = null;
  const search = (placed, above, below) => {
    if (best && above + below > best.score[0]) return;
    if (placed.length === words.length) {
      const candidate = score(placed);
      if (!best || better(candidate, best.score)) best = { placed: [...placed], score: candidate };
      return;
    }
    const index = placed.length;
    for (const choice of choices[index]) {
      if (clashes(placed, index, choice)) continue;
      const rows = rowsOf(words[index], choice);
      search([...placed, choice], Math.max(above, rows.above), Math.max(below, rows.below));
    }
  };
  search([], 0, 0);
  if (!best) throw new TypeError("satellites cannot all cross the hub label: give each word its own shared hub letter, and run words on neighboring letters to opposite sides of the hub");

  const above = Math.max(...best.placed.map((choice, index) => rowsOf(words[index], choice).above));
  const downs = best.placed.map((choice, index) => ({ index, word: words[index], column: choice.column, row: -choice.cross }));
  // Clue numbers follow crossword convention: word starts in reading order, row by row, then column by column.
  const ordered = [...downs].sort((a, b) => a.row - b.row || a.column - b.column);
  return {
    hub,
    downs: downs.map((down) => ({ ...down, number: ordered.indexOf(down) + 1 })),
    columns: hub.length, top: -above, bottom: best.score[0] - above,
  };
}
