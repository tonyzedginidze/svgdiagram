// The order of nodes inside the columns of a left-to-right diagram. Links join nodes of neighboring columns, or two
// nodes of one column, which stay stacked: a link inside a column puts its target directly below its source.

// The stacks of a column: nodes joined by links inside it, each a list from top to bottom, in the order their first
// node appears in ids. A node links to at most one node below it and receives from at most one above it, and the links
// never loop. label names the column in the error.
export function columnStacks(ids, links, label = "the column") {
  const next = new Map();
  const previous = new Map();
  for (const [from, to] of links) {
    if (next.has(from)) throw new TypeError(`${from} links to more than one node in ${label}; chain them, each node to the one below it`);
    if (previous.has(to)) throw new TypeError(`${to} receives links from more than one node in ${label}; chain them, each node to the one below it`);
    next.set(from, to);
    previous.set(to, from);
  }
  const stacks = ids.filter((id) => !previous.has(id)).map((head) => {
    const stack = [head];
    while (next.has(stack.at(-1))) stack.push(next.get(stack.at(-1)));
    return stack;
  });
  if (stacks.flat().length !== ids.length) throw new TypeError(`The links inside ${label} form a loop`);
  return stacks;
}

function* permutations(items) {
  if (items.length < 2) {
    yield items;
    return;
  }
  for (const [at, item] of items.entries()) {
    for (const rest of permutations([...items.slice(0, at), ...items.slice(at + 1)])) yield [item, ...rest];
  }
}

// Reorders every column so the links between neighboring columns cross as few times as possible, then run as straight
// as possible, keeping each column's stacks whole. Columns hold a handful of nodes, so the search is exact: it tries
// every order of every column's stacks, and the first of equal orders (the given one) wins. Returns the ordered ids of
// each column and how many crossings remain; a crossing needs two links with four different ends.
export function orderColumns(columns, links, labels = columns.map((_, at) => `column ${at + 1}`)) {
  const columnOf = new Map(columns.flatMap((ids, at) => ids.map((id) => [id, at])));
  const orders = columns.map((ids, at) => {
    const inside = links.filter(([from, to]) => columnOf.get(from) === at && columnOf.get(to) === at);
    return [...permutations(columnStacks(ids, inside, labels[at]))].map((stacks) => stacks.flat());
  });
  const gaps = columns.slice(1).map((_, at) => links
    .filter(([from, to]) => Math.min(columnOf.get(from), columnOf.get(to)) === at && Math.abs(columnOf.get(from) - columnOf.get(to)) === 1)
    .map(([from, to]) => (columnOf.get(from) === at ? [from, to] : [to, from])));
  const row = new Map();
  const gapCost = (pairs) => {
    let crossings = 0;
    let distance = 0;
    pairs.forEach(([left, right], at) => {
      distance += Math.abs(row.get(left) - row.get(right));
      for (const [otherLeft, otherRight] of pairs.slice(at + 1)) {
        if (left !== otherLeft && right !== otherRight && (row.get(left) - row.get(otherLeft)) * (row.get(right) - row.get(otherRight)) < 0) crossings++;
      }
    });
    return { crossings, distance };
  };
  let best = { crossings: Infinity, distance: Infinity, columns };
  const search = (at, crossings, distance, chosen) => {
    if (crossings > best.crossings || (crossings === best.crossings && distance >= best.distance)) return;
    if (at === columns.length) {
      best = { crossings, distance, columns: chosen };
      return;
    }
    for (const order of orders[at]) {
      order.forEach((id, index) => row.set(id, index - (order.length - 1) / 2));
      const gap = at ? gapCost(gaps[at - 1]) : { crossings: 0, distance: 0 };
      search(at + 1, crossings + gap.crossings, distance + gap.distance, [...chosen, order]);
    }
  };
  search(0, 0, 0, []);
  return { columns: best.columns, crossings: best.crossings };
}
