import { labelComparisonKey, requireObject, requiredText } from "./parameter-validation.js";

// A branching flow: one start, process steps with one way out, yes/no decisions with two, and end nodes with none. Its
// main path follows every decision's first edge from the start to an end; the second edge opens a branch that steps off
// the main path and rejoins it later or finishes at its own end node.
export const FLOW_NODE_KINDS = Object.freeze(["start", "process", "decision", "end"]);
// A branch takes the primary side of the main path unless another branch already runs there over the same ranks.
const BRANCH_SIDES = Object.freeze(["primary", "secondary"]);
const OUT_DEGREE = Object.freeze({ start: 1, process: 1, decision: 2, end: 0 });

// An edge between two known nodes; only edges that leave a decision carry a label (its answer), and they must.
export function validFlowEdge(edge, index, kinds, { idLength, labelLength }) {
  const field = `edges[${index}]`;
  requireObject(edge, field);
  const from = requiredText(edge.from, `${field}.from`, { max: idLength });
  const to = requiredText(edge.to, `${field}.to`, { max: idLength });
  for (const end of [from, to]) if (!kinds.has(end)) throw new TypeError(`${field} names ${end}, which is not a node id`);
  if (from === to) throw new TypeError(`${field} must join two different nodes`);
  if (kinds.get(from) !== "decision") {
    if (edge.label !== undefined) throw new TypeError(`${field} leaves ${kinds.get(from)} ${from}; only edges that leave a decision have labels`);
    return { from, to };
  }
  return { from, to, label: requiredText(edge.label, `${field}.label`, { max: labelLength }) };
}

// Ranks count positions along the main path. A branch's first step shares its decision's rank, each further step takes
// the next rank, and a main step that a branch rejoins waits until the branch has passed. Throws a TypeError for any
// flow outside that shape: loops, decisions off the main path, shared or unreachable steps, or three branches side by side.
export function branchingFlow(nodes, edges, { decisions, maxBranchSteps }) {
  const count = (kind) => nodes.filter((node) => node.kind === kind).length;
  if (count("start") !== 1) throw new TypeError("nodes must hold exactly one start node");
  if (!count("end")) throw new TypeError("nodes must hold at least one end node");
  if (count("decision") < decisions[0] || count("decision") > decisions[1]) throw new TypeError(`nodes must hold ${decisions[0]}–${decisions[1]} decisions`);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const outgoing = new Map(nodes.map((node) => [node.id, []]));
  const incoming = new Map(nodes.map((node) => [node.id, 0]));
  const pairs = new Set();
  for (const edge of edges) {
    const pair = `${edge.from}→${edge.to}`;
    if (pairs.has(pair)) throw new TypeError(`The edge from ${edge.from} to ${edge.to} is listed twice`);
    pairs.add(pair);
    outgoing.get(edge.from).push(edge);
    incoming.set(edge.to, incoming.get(edge.to) + 1);
  }
  for (const node of nodes) {
    const out = outgoing.get(node.id).length;
    if (out !== OUT_DEGREE[node.kind]) throw new TypeError(`${node.kind} ${node.id} must have exactly ${OUT_DEGREE[node.kind]} outgoing edges, not ${out}`);
    if (node.kind === "start" && incoming.get(node.id)) throw new TypeError(`start ${node.id} must have no incoming edges`);
    if (node.kind === "decision") {
      const [first, second] = outgoing.get(node.id);
      if (labelComparisonKey(first.label.trim()) === labelComparisonKey(second.label.trim())) throw new TypeError(`Decision ${node.id} needs two distinct answer labels`);
    }
  }

  const mainIndex = new Map();
  const main = [];
  for (let current = nodes.find((node) => node.kind === "start"); ; ) {
    mainIndex.set(current.id, main.length);
    main.push(current.id);
    if (current.kind === "end") break;
    const next = byId.get(outgoing.get(current.id)[0].to);
    if (mainIndex.has(next.id)) throw new TypeError(`The edge from ${current.id} to ${next.id} loops back; this design draws only flows that move forward`);
    current = next;
  }
  const claimed = new Set(main);
  const branches = [];
  main.forEach((id, index) => {
    if (byId.get(id).kind !== "decision") return;
    const [mainEdge, branchEdge] = outgoing.get(id);
    const steps = [];
    let target = byId.get(branchEdge.to);
    while (!mainIndex.has(target.id)) {
      if (claimed.has(target.id)) throw new TypeError(`${target.id} is reached by two paths; give every branch its own steps and its own end node`);
      if (target.kind !== "process" && target.kind !== "end") throw new TypeError(`The branch from ${id} reaches ${target.kind} ${target.id}; only the main path may hold decisions`);
      if (incoming.get(target.id) !== 1) throw new TypeError(`${target.id} on the branch from ${id} must have exactly one incoming edge`);
      claimed.add(target.id);
      steps.push(target.id);
      if (steps.length > maxBranchSteps) throw new TypeError(`The branch from ${id} has more than ${maxBranchSteps} steps before it rejoins or ends`);
      if (target.kind === "end") break;
      target = byId.get(outgoing.get(target.id)[0].to);
    }
    const rejoin = mainIndex.has(target.id) ? target.id : null;
    if (rejoin !== null && mainIndex.get(rejoin) <= index) throw new TypeError(`The branch from ${id} loops back to ${rejoin}; this design draws only flows that move forward`);
    if (rejoin !== null && !steps.length && mainIndex.get(rejoin) === index + 1) throw new TypeError(`Both edges of decision ${id} lead to ${rejoin}; its two branches must differ`);
    branches.push({ decision: id, mainLabel: mainEdge.label, label: branchEdge.label, steps, rejoin });
  });
  const unreached = nodes.find((node) => !claimed.has(node.id));
  if (unreached) throw new TypeError(`${unreached.id} cannot be reached from the start`);

  const ranks = new Map();
  main.forEach((id, index) => {
    const joining = branches.filter((branch) => branch.rejoin === id).map((branch) => ranks.get(branch.decision) + Math.max(1, branch.steps.length));
    ranks.set(id, Math.max(index ? ranks.get(main[index - 1]) + 1 : 0, ...joining));
  });
  const taken = Object.fromEntries(BRANCH_SIDES.map((side) => [side, []]));
  const sided = branches.map((branch) => {
    const first = ranks.get(branch.decision);
    branch.steps.forEach((step, offset) => ranks.set(step, first + offset));
    const span = [first, branch.rejoin === null ? first + branch.steps.length - 1 : ranks.get(branch.rejoin)];
    const overlaps = (other) => other[0] <= span[1] && span[0] <= other[1];
    const side = BRANCH_SIDES.find((candidate) => !taken[candidate].some(overlaps));
    if (!side) throw new TypeError(`Decision ${branch.decision} opens a third branch beside two others; this design draws at most two branches side by side`);
    taken[side].push(span);
    return { ...branch, side };
  });
  return { main, branches: sided, ranks };
}
