import React from "react";
import { BADGE_SIZES, Badge, CONNECTOR_HEAD, Connector, FlowShape, Pill, StyleCard, Surface, TextLines, labelComparisonKey, assignTracks, evenCeil, itemColors, measureFlowShape, measurePill, roundCoordinate, spreadPorts, styleGeometry, styleText, useTheme, wrapLines } from "svgdiagram-ai/kit";

const OUT_DEGREE = Object.freeze({ start: 1, process: 1, decision: 2, end: 0 });
const NODE = Object.freeze({ maxWidth: 160, wordCap: 400, minWidth: 100 });
const EDGE = Object.freeze({ clearance: 8, labelGap: 8, trackPitch: 32, inset: 22, gap: 48, tail: 26, crossingGap: 6 });

export function swimlaneRoutes(lanes, steps, edges, { decisions }) {
  const laneOf = new Map(steps.map((step) => [step.id, lanes.findIndex((lane) => lane.name === step.lane)]));
  const indexOf = new Map(steps.map((step, index) => [step.id, index]));
  const byId = new Map(steps.map((step) => [step.id, step]));
  if (steps[0].kind !== "start" || steps.filter((step) => step.kind === "start").length !== 1) throw new TypeError("The first step must be the only start step");
  if (!steps.some((step) => step.kind === "end")) throw new TypeError("steps must hold at least one end step");
  const decisionCount = steps.filter((step) => step.kind === "decision").length;
  if (decisionCount > decisions) throw new TypeError(`steps may hold at most ${decisions} decisions`);
  const emptyLane = lanes.find((_, index) => ![...laneOf.values()].includes(index));
  if (emptyLane) throw new TypeError(`Lane ${emptyLane.name} holds no step; every lane needs at least one`);
  const pairs = new Set();
  for (const edge of edges) {
    if (pairs.has(`${edge.from}→${edge.to}`)) throw new TypeError(`The edge from ${edge.from} to ${edge.to} is listed twice`);
    pairs.add(`${edge.from}→${edge.to}`);
    if (indexOf.get(edge.to) <= indexOf.get(edge.from)) throw new TypeError(`The edge from ${edge.from} to ${edge.to} points back; list steps in flow order and link only forward`);
  }
  for (const step of steps) {
    const out = edges.filter((edge) => edge.from === step.id);
    if (out.length !== OUT_DEGREE[step.kind]) throw new TypeError(`${step.kind} ${step.id} must have exactly ${OUT_DEGREE[step.kind]} outgoing edges, not ${out.length}`);
    if (step.kind === "decision" && labelComparisonKey(out[0].label.trim()) === labelComparisonKey(out[1].label.trim())) throw new TypeError(`Decision ${step.id} needs two distinct answers`);
    if (step.kind === "decision" && indexOf.get(out[0].to) !== indexOf.get(step.id) + 1) throw new TypeError(`The first edge of decision ${step.id} must lead to the step listed right after it`);
    if (step.kind !== "start" && !edges.some((edge) => edge.to === step.id)) throw new TypeError(`${step.id} has no incoming edge, so the flow never reaches it`);
  }

  const routes = edges.map((edge, index) => {
    const [from, to] = [indexOf.get(edge.from), indexOf.get(edge.to)];
    const [sourceLane, targetLane] = [laneOf.get(edge.from), laneOf.get(edge.to)];
    const first = edges.find((other) => other.from === edge.from) === edge;
    const answer = byId.get(edge.from).kind === "decision";
    if (first && to === from + 1) return { edge: index, from, to, kind: sourceLane === targetLane ? "straight" : "turn", answer };
    const clear = steps.slice(from + 1, to).every((step) => laneOf.get(step.id) !== sourceLane);
    if (first && sourceLane === targetLane && clear) return { edge: index, from, to, kind: "straight", answer };
    return { edge: index, from, to, kind: "channel", answer, lane: sourceLane, side: targetLane < sourceLane ? "top" : "bottom" };
  });
  for (const lane of lanes.keys()) for (const side of ["top", "bottom"]) {
    const group = routes.filter(route => route.kind === "channel" && route.lane === lane && route.side === side);
    const { tracks } = assignTracks(group.map(route => [route.from, route.to]));
    group.forEach((route, index) => route.track = tracks[index]);
  }
  return { laneOf, routes };
}

function shapeOf(step, measureText, treatment, style) {
  if (step.kind !== "process") return measureFlowShape(step.label, { shape: step.kind === "decision" ? "diamond" : "stadium", style, maxWidth: NODE.maxWidth * treatment.textScale, wordCap: NODE.wordCap * treatment.textScale, measureText });
  const text = wrapLines(step.label, { style, maxWidth: NODE.maxWidth, wordCap: NODE.wordCap * treatment.textScale, measureText });
  return { text, width: evenCeil(Math.max(NODE.minWidth, text.width + treatment.padding * 2)), height: evenCeil(text.height + treatment.padding * 2) };
}

function leftReach(shape, offset) {
  if (shape.kind === "decision") return shape.width / 2 * (1 - Math.abs(offset) / (shape.height / 2));
  if (shape.kind === "start" || shape.kind === "end") return (shape.width - shape.height) / 2 + Math.sqrt((shape.height / 2) ** 2 - offset ** 2);
  return shape.width / 2;
}

function clearCrossings(links) {
  const verticals = links.flatMap(link => link.points.slice(1).flatMap((b, index) => {
    const a = link.points[index];
    return a[0] === b[0] ? [{ x: a[0], top: Math.min(a[1], b[1]), bottom: Math.max(a[1], b[1]), edge: link.edge }] : [];
  }));
  const result = [];
  for (const link of links) {
    let piece = [link.points[0]];
    for (let index = 1; index < link.points.length; index++) {
      const a = link.points[index - 1], b = link.points[index];
      if (a[1] === b[1]) {
        const sign = Math.sign(b[0] - a[0]);
        const crossings = [...new Set(verticals.filter(v => v.edge !== link.edge && a[1] > v.top && a[1] < v.bottom && v.x > Math.min(a[0], b[0]) && v.x < Math.max(a[0], b[0])).map(v => v.x))].sort((x, y) => sign * (x - y));
        for (const [crossingIndex, x] of crossings.entries()) {
          const before = crossings[crossingIndex - 1] ?? a[0], after = crossings[crossingIndex + 1] ?? b[0];
          const gap = Math.min(EDGE.crossingGap, Math.abs(x - before) / 3, Math.abs(after - x) / 3);
          piece.push([x - sign * gap, a[1]]);
          result.push({ points: piece, edge: link.edge });
          piece = [[x + sign * gap, a[1]]];
        }
      }
      piece.push(b);
    }
    result.push({ points: piece, edge: link.edge, head: link.head });
  }
  return result;
}

export function layoutSwimlanes({ lanes, steps, edges }, measureText, options, limits = { decisions: 2 }) {
  const { laneOf, routes } = swimlaneRoutes(lanes, steps, edges, limits);
  const treatment = styleGeometry(options), style = styleText(options).title;
  const shapes = steps.map(step => shapeOf(step, measureText, treatment, style));
  const names = lanes.map(lane => wrapLines(lane.name, { style, maxWidth: 120, wordCap: 280 * treatment.textScale, measureText }));
  const iconSize = BADGE_SIZES[treatment.icon].badgeSize;
  const headerWidth = evenCeil(Math.max(iconSize, ...names.map(name => name.width)) + treatment.padding * 2);
  const pills = routes.map(route => route.answer ? measurePill(edges[route.edge].label, { measureText }) : null);
  const stripOf = (lane, side) => {
    const riding = routes.filter(route => route.kind === "channel" && route.lane === lane && route.side === side);
    return riding.length ? EDGE.inset + (Math.max(...riding.map(route => route.track)) + 1) * EDGE.trackPitch + EDGE.clearance + CONNECTOR_HEAD.length : treatment.padding;
  };
  const tallest = lanes.map((_, lane) => Math.max(...shapes.filter((_, index) => laneOf.get(steps[index].id) === lane).map(shape => shape.height)));
  const topInsets = lanes.map((_, lane) => stripOf(lane, "top")), bottomInsets = lanes.map((_, lane) => stripOf(lane, "bottom"));
  const laneHeights = lanes.map((_, lane) => evenCeil(Math.max(iconSize + treatment.gap + names[lane].height + treatment.padding * 2, tallest[lane] + topInsets[lane] + bottomInsets[lane])));
  const laneTops = [];let top = 0;
  laneHeights.forEach(height => { laneTops.push(top);top += height + treatment.gap; });
  const incoming = steps.map((_, index) => routes.filter(route => route.to === index));
  incoming.forEach((group, index) => {
    const offsets = spreadPorts(group.length, shapes[index].height, 0.4);
    group.forEach((route, i) => { route.portOffset = offsets[i];route.portIndex = i; });
  });
  const columns = [];let cursor = headerWidth + treatment.padding;
  shapes.forEach((shape, index) => {
    if (index) {
      const answers = routes.filter(route => route.from === index - 1 && route.answer).map(route => pills[routes.indexOf(route)].width);
      cursor += evenCeil(Math.max(EDGE.gap + treatment.gap, EDGE.clearance * 2 + EDGE.tail + (incoming[index].length - 1) * 16 + CONNECTOR_HEAD.length + EDGE.labelGap, ...answers.map(width => width + EDGE.labelGap * 2 + EDGE.clearance * 2 + EDGE.tail + incoming[index].length * 16)));
    }
    columns.push(cursor + shape.width / 2);cursor += shape.width;
  });
  const placed = steps.map((step, index) => ({ ...shapes[index], kind: step.kind, x: columns[index], y: laneTops[laneOf.get(step.id)] + (laneHeights[laneOf.get(step.id)] + topInsets[laneOf.get(step.id)] - bottomInsets[laneOf.get(step.id)]) / 2 }));
  const links = [], answers = [];
  routes.forEach((route, index) => {
    const source = placed[route.from], target = placed[route.to];
    const end = [roundCoordinate(target.x - leftReach(target, route.portOffset) - EDGE.clearance), target.y + route.portOffset];
    const bend = target.x - target.width / 2 - EDGE.clearance - EDGE.tail - route.portIndex * 16;
    let points;
    if (route.kind === "channel") {
      const sign = route.side === "top" ? -1 : 1;
      const boundary = laneTops[route.lane] + (sign > 0 ? laneHeights[route.lane] : 0);
      const track = boundary - sign * (EDGE.inset + EDGE.trackPitch * route.track);
      const start = [source.x, source.y + sign * (source.height / 2 + EDGE.clearance)];
      points = [start, [source.x, track], [bend, track], [bend, end[1]], end];
    } else {
      const start = [source.x + source.width / 2 + EDGE.clearance, source.y];
      points = source.y === end[1] ? [start, end] : [start, [bend, source.y], [bend, end[1]], end];
    }
    const pill = pills[index];
    if (pill) {
      const segment = route.kind === "channel" ? 1 : 0;
      const a = points[segment], b = points[segment + 1];
      const center = roundCoordinate((a[0] + b[0] - (segment + 1 === points.length - 1 ? CONNECTOR_HEAD.length : 0)) / 2);
      const left = center - pill.width / 2 - EDGE.labelGap, right = center + pill.width / 2 + EDGE.labelGap;
      links.push({ points: [...points.slice(0, segment + 1), [left, a[1]]], edge: route.edge });
      links.push({ points: [[right, a[1]], ...points.slice(segment + 1)], head: true, edge: route.edge });
      answers.push({ pill, x: center - pill.width / 2, y: a[1] - pill.height / 2, lane: laneOf.get(steps[route.from].id) });
    } else links.push({ points, head: true, edge: route.edge });
  });
  for (const link of links) link.points = link.points.filter((point, index, all) => !index || point[0] !== all[index - 1][0] || point[1] !== all[index - 1][1]);
  return { width: evenCeil(cursor + treatment.padding), height: top - treatment.gap, headerWidth, laneHeights, laneTops, names, placed, routes, links: clearCrossings(links), answers, pills, laneOf, treatment, iconSize };
}

export function SwimlanesBody({ lanes, steps, layout, options }) {
  const theme = useTheme(), { treatment, iconSize, headerWidth } = layout;
  const colors = itemColors(lanes.length, { ...options, palette: options.palette || theme.colors.palette });
  const variant = options.cardFill === "solid" ? "solid" : options.cardFill === "tinted" || options.borderWeight === "none" ? "tint" : "outline";
  return <g>
    {lanes.map((lane, index) => {
      const name = layout.names[index], top = layout.laneTops[index], height = layout.laneHeights[index];
      const blockTop = top + (height - iconSize - treatment.gap - name.height) / 2;
      return <g key={lane.name}>
        <Surface x={0} y={top} width={layout.width} height={height} fill={theme.colors.soft} finish="flat" border={false} />
        <Badge icon={lane.icon} x={headerWidth / 2 - iconSize / 2} y={blockTop} size={treatment.icon} radius={treatment.iconRadius} shape={treatment.iconShape} shell={treatment.shell} color={colors[index]} />
        <TextLines textLines={name} x={treatment.centered ? headerWidth / 2 : treatment.padding} y={blockTop + iconSize + treatment.gap} anchor={treatment.centered ? "middle" : "start"} />
      </g>;
    })}
    {layout.links.map((link, index) => <Connector key={index} route="orthogonal" points={link.points} head={link.head} lineWidth={treatment.lineWidth} dash={treatment.dash} />)}
    {layout.answers.map((answer, index) => <Pill key={index} pill={answer.pill} x={answer.x} y={answer.y} color={colors[answer.lane]} variant="tint" />)}
    {steps.map((step, index) => {
      const shape = layout.placed[index], x = shape.x - shape.width / 2, y = shape.y - shape.height / 2, color = colors[layout.laneOf.get(step.id)];
      return step.kind === "process" ? <StyleCard key={step.id} x={x} y={y} width={shape.width} height={shape.height} treatment={treatment} color={color}>
        <TextLines textLines={shape.text} x={treatment.centered ? shape.x : x + treatment.padding} y={shape.y - shape.text.height / 2} anchor={treatment.centered ? "middle" : "start"} />
      </StyleCard> : <FlowShape key={step.id} flowShape={shape} x={x} y={y} color={color} variant={variant} border={options.borderWeight !== "none"} {...(options.borderWeight !== "none" && { borderWidth: { fine: 1, regular: 1.5, bold: 2 }[options.borderWeight] })} />;
    })}
  </g>;
}
