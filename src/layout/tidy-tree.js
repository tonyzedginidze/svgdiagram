// Tidy trees over the flat node lists that stable designs validate with validHierarchy (src/stable/parameter-validation.js).

// The tree of validated nodes: each node with its depth and its children in list order.
export function buildTree(nodes) {
  const build = (node, depth) => ({
    node,
    depth,
    children: nodes.filter((child) => child.parent === node.id).map((child) => build(child, depth + 1)),
  });
  return build(nodes.find((node) => node.parent === undefined), 0);
}

// Every tree entry from buildTree, parents before children.
export function flattenTree(tree) {
  return [tree, ...tree.children.flatMap(flattenTree)];
}

// Spreads a tree along its breadth axis without overlaps: a subtree is as wide as its node or its children side by side,
// whichever is wider, and a parent is centered over its first and last child within its subtree. Neighboring leaves keep
// gap between them, and neighbors of which either has children keep the wider groupGap, so each family reads as a group.
// breadthOf(entry) is a node's own extent on that axis; every entry gets its center, and the result is the total span.
export function spreadTree(tree, { breadthOf, gap, groupGap = gap }) {
  const between = (before, after) => (before.children.length || after.children.length ? groupGap : gap);
  const measure = (entry) => {
    entry.children.forEach(measure);
    entry.breadth = breadthOf(entry);
    entry.childrenSpan = entry.children.reduce((total, child, index) => total + child.span + (index ? between(entry.children[index - 1], child) : 0), 0);
    entry.span = Math.max(entry.breadth, entry.childrenSpan);
  };
  const place = (entry, start) => {
    let cursor = start + (entry.span - entry.childrenSpan) / 2;
    entry.children.forEach((child, index) => {
      if (index) cursor += between(entry.children[index - 1], child);
      place(child, cursor);
      cursor += child.span;
    });
    const middle = entry.children.length ? (entry.children[0].center + entry.children.at(-1).center) / 2 : start + entry.span / 2;
    entry.center = Math.round(Math.min(Math.max(middle, start + entry.breadth / 2), start + entry.span - entry.breadth / 2));
  };
  measure(tree);
  place(tree, 0);
  return tree.span;
}

// The straight segments of a top-down tree's links, in the order they are drawn: from each parent a stem down to a rail
// halfway through the gap above its children, the rail across their centers, and a drop to each child. A lone child gets
// one segment from its parent's center to its own. Each entry from buildTree carries the center, bottom, and top that
// the caller placed; clearance keeps a line off the boxes it joins, and rowGap is the space between one level's bottom
// and the next level's top. Every segment names its parent and its kind (only-child, stem, rail, or drop).
export function topDownLinks(entries, { clearance, rowGap }) {
  const links = [];
  const segment = (x1, y1, x2, y2, parent, kind) => {
    if (x1 !== x2 || y1 !== y2) links.push({ x1, y1, x2, y2, parent, kind });
  };
  for (const entry of entries) {
    if (!entry.children.length) continue;
    const childTop = entry.children[0].top;
    const start = entry.bottom + clearance;
    const end = childTop - clearance;
    if (entry.children.length === 1) {
      segment(entry.center, start, entry.children[0].center, end, entry.node.id, "only-child");
      continue;
    }
    const railY = childTop - rowGap / 2;
    const centers = [entry.center, ...entry.children.map((child) => child.center)];
    segment(entry.center, start, entry.center, railY, entry.node.id, "stem");
    segment(Math.min(...centers), railY, Math.max(...centers), railY, entry.node.id, "rail");
    for (const child of entry.children) segment(child.center, railY, child.center, end, entry.node.id, "drop");
  }
  return links;
}
