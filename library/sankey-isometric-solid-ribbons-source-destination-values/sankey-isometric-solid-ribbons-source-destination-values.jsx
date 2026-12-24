import React from "react";
import {
  englishLabels,
  Connector,
  StyleSolid,
  TextFitError,
  TextLines,
  TitleBlock,
  TYPE_SCALE,
  amountFormatter,
  anyBoxesOverlap,
  evenCeil,
  intersectParts,
  isometricProjection,
  mixHex,
  sumAmounts,
  useTheme,
  styleGeometry,
  wrapLines,
  wrapTitleBlock,
  styleText,
} from "svgdiagram-ai/kit";

// One upright measurement plane; only vertical front thickness represents the reported amount.
const FLOW = Object.freeze({ height: 240, length: 356, depth: 12, gap: 48, samples: 48, endpointWidth: 142, labelGap: 20, headingGap: 28, margin: 16 });
const PROJECTION = Object.freeze({ unitX: 1, unitZ: 1 });
const area = points => Math.abs(points.reduce((sum, [x, y], index) => {
  const [nextX, nextY] = points[(index + 1) % points.length];
  return sum + x * nextY - nextX * y;
}, 0)) / 2;
const rectangle = box => [[box.left, box.top], [box.right, box.top], [box.right, box.bottom], [box.left, box.bottom]];
const intersectionArea = (a, b) => intersectParts(a, b).reduce((total, rings) => total + rings.reduce((sum, ring) => sum + area(ring), 0), 0);
const polygons = faces => faces ? [faces.top, ...faces.sides.map(side => side.points)] : [];

function ribbonPoint(start, end, length, t) {
  const s = 1 - t;
  return [length * (1.5 * s * t + t ** 3), start + (end - start) * (3 * t ** 2 - 2 * t ** 3)];
}

function ribbonFaces(project, upper, thickness) {
  if (thickness === 0) return undefined;
  const at = ([x, y], back = false) => project([x / 2, -x / 2 - (back ? FLOW.depth : 0), -y]);
  const lower = upper.map(([x, y]) => [x, y + thickness]);
  const front = [...upper.map(point => at(point)), ...[...lower].reverse().map(point => at(point))];
  return {
    top: [...upper.map(point => at(point)), ...[...upper].reverse().map(point => at(point, true))],
    sides: [
      { facing: "right", points: [at(upper.at(-1)), at(lower.at(-1)), at(lower.at(-1), true), at(upper.at(-1), true)] },
      { facing: "left", points: front },
    ],
  };
}

export function layoutSolidSankey(parameters, measureText, options, localize = englishLabels) {
  const textStyle = styleText(options);
  const total = sumAmounts(parameters.edges.map(edge => edge.value));
  const sumFor = (name, reference) => {
    const values = parameters.edges.filter(edge => edge[reference] === name).map(edge => edge.value);
    return values.length ? sumAmounts(values) : 0;
  };
  const sources = parameters.sources.map(name => ({ name, value: sumFor(name, "from") }));
  const destinations = parameters.destinations.map(name => ({ name, value: sumFor(name, "to") }));
  const format = amountFormatter([...parameters.edges.map(edge => edge.value), ...sources.map(node => node.value), ...destinations.map(node => node.value)], undefined, localize.language);
  for (const node of [...sources, ...destinations]) {
    node.block = wrapTitleBlock({ title: node.name, description: format(node.value) }, { style: { title: textStyle.title, description: TYPE_SCALE.body, gap: 4 }, maxWidth: FLOW.endpointWidth, wordCap: Infinity, measureText });
    node.height = node.value / total * FLOW.height;
  }
  const gap = Math.max(FLOW.gap, ...[...sources, ...destinations].map(node => node.block.height + 12));
  const placeColumn = (nodes, offset) => {
    let cursor = offset;
    for (const node of nodes) {
      node.y = cursor;
      cursor += node.height + gap;
    }
  };
  placeColumn(sources, gap / 2);
  placeColumn(destinations, 0);
  const ordered = [...parameters.edges].sort((a, b) => parameters.sources.indexOf(a.from) - parameters.sources.indexOf(b.from) || parameters.destinations.indexOf(a.to) - parameters.destinations.indexOf(b.to));
  const heading = wrapLines(parameters.valueLabel, { style: TYPE_SCALE.bodyStrong, maxWidth: 340, wordCap: Infinity, measureText });
  const ribbons = ordered.map(edge => {
    const source = sources.findIndex(node => node.name === edge.from), destination = destinations.findIndex(node => node.name === edge.to);
    const beforeSource = ordered.filter(other => other.from === edge.from && parameters.destinations.indexOf(other.to) < destination).map(other => other.value);
    const beforeDestination = ordered.filter(other => other.to === edge.to && parameters.sources.indexOf(other.from) < source).map(other => other.value);
    const offset = values => values.length ? sumAmounts(values) / total * FLOW.height : 0;
    const y1 = sources[source].y + offset(beforeSource), y2 = destinations[destination].y + offset(beforeDestination);
    const thickness = edge.value / total * FLOW.height;
    if (edge.value > 0 && thickness < 0.02) throw new TextFitError("A positive transfer is below the visible coordinate resolution; use a less extreme allocation rather than inflating its ribbon");
    return { ...edge, source, destination, y1, y2, thickness, label: wrapLines(format(edge.value), { style: textStyle.title, maxWidth: 130, wordCap: Infinity, measureText }) };
  });
  const length = Math.max(FLOW.length, ...ribbons.map(ribbon => Math.abs(ribbon.y2 - ribbon.y1) * 4));
  const place = (x, y) => {
    const project = isometricProjection({ x, y, ...PROJECTION });
    const placed = ribbons.map(ribbon => {
      const upper = Array.from({ length: FLOW.samples + 1 }, (_, index) => ribbonPoint(ribbon.y1, ribbon.y2, length, index / FLOW.samples));
      return { ...ribbon, upper, faces: ribbonFaces(project, upper, ribbon.thickness), x1: x, x2: x + length, startY: y + ribbon.y1, endY: y + ribbon.y2 };
    });
    const labels = [];
    for (const ribbon of placed) {
      const others = placed.filter(other => other !== ribbon).flatMap(other => polygons(other.faces));
      const ownFront = ribbon.faces?.sides.find(side => side.facing === "left").points;
      let label;
      for (const t of [0.5, 0.7, 0.3, 0.86, 0.14]) {
        const [along, top] = ribbonPoint(ribbon.y1, ribbon.y2, length, t);
        const center = [x + along, y + top + ribbon.thickness / 2];
        const box = { left: center[0] - ribbon.label.width / 2, right: center[0] + ribbon.label.width / 2, top: center[1] - ribbon.label.height / 2, bottom: center[1] + ribbon.label.height / 2 };
        if (ownFront && Math.abs(intersectionArea(rectangle(box), ownFront) - ribbon.label.width * ribbon.label.height) < 0.05 && others.every(face => intersectionArea(rectangle(box), face) < 0.01) && !anyBoxesOverlap([...labels, box], 8)) {
          label = { ...box, block: ribbon.label, x: center[0], y: box.top, inside: true };
          break;
        }
        for (const above of [true, false]) {
          const labelY = above ? y + top - 10 - ribbon.label.height : y + top + ribbon.thickness + 10;
          const outside = { left: box.left, right: box.right, top: labelY, bottom: labelY + ribbon.label.height };
          if (placed.flatMap(other => polygons(other.faces)).every(face => intersectionArea(rectangle(outside), face) < 0.01) && !anyBoxesOverlap([...labels, outside], 8)) {
            label = { ...outside, block: ribbon.label, x: center[0], y: outside.top, inside: false, datum: center, leaderY: above ? outside.bottom + 3 : outside.top - 3 };
            break;
          }
        }
        if (label) break;
      }
      if (!label) throw new TextFitError(`The exact amount for ${ribbon.from} to ${ribbon.to} has no clear owned space; shorten endpoint labels or use a less extreme allocation`);
      ribbon.caption = label;
      labels.push(label);
    }
    return placed;
  };
  const leftWidth = Math.max(...sources.map(node => node.block.width));
  const rightWidth = Math.max(...destinations.map(node => node.block.width));
  const initial = place(0, 0);
  const minY = Math.min(...initial.flatMap(ribbon => [...polygons(ribbon.faces).flat().map(([, y]) => y), ribbon.caption.top]), ...sources.map(node => node.y + node.height / 2 - node.block.height / 2), ...destinations.map(node => node.y + node.height / 2 - node.block.height / 2));
  const maxY = Math.max(...initial.flatMap(ribbon => [...polygons(ribbon.faces).flat().map(([, y]) => y), ribbon.caption.bottom]), ...sources.map(node => node.y + node.height / 2 + node.block.height / 2), ...destinations.map(node => node.y + node.height / 2 + node.block.height / 2));
  const x = FLOW.margin + leftWidth + FLOW.labelGap;
  const y = FLOW.margin + heading.height + FLOW.headingGap - minY;
  const placed = place(x, y);
  const endpoints = [
    ...sources.map(node => ({ ...node, side: "source", x: x - FLOW.labelGap, y: y + node.y + node.height / 2 - node.block.height / 2, anchor: "end" })),
    ...destinations.map(node => ({ ...node, side: "destination", x: x + length + FLOW.depth + FLOW.labelGap, y: y + node.y + node.height / 2 - node.block.height / 2, anchor: "start" })),
  ];
  return {
    ribbons: placed, endpoints, total,
    quantityHeight: FLOW.height, length,
    heading: { block: heading, x: FLOW.margin, y: FLOW.margin },
    width: evenCeil(x + length + FLOW.depth + FLOW.labelGap + rightWidth + FLOW.margin),
    height: evenCeil(maxY - minY + FLOW.margin * 2 + heading.height + FLOW.headingGap),
  };
}

export function SolidSankeyBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent || theme.colors.accent;
  const colors = [0.22, 0.5].map(ratio => mixHex(accent, theme.colors.surface, ratio));
  const treatment = { ...styleGeometry({}), options: { cardFill: "solid", borderWeight: "none", shadow: "none" } };
  return <g>
    <TextLines textLines={layout.heading.block} x={layout.heading.x} y={layout.heading.y} textColor={theme.colors.strong} />
    {[...layout.ribbons].reverse().filter(ribbon => ribbon.faces).map(ribbon => <StyleSolid
      key={`${ribbon.from}-${ribbon.to}`} faces={ribbon.faces} color={colors[ribbon.source]} treatment={treatment}
      labels={ribbon.caption.inside ? { left: <TextLines textLines={ribbon.caption.block} x={ribbon.caption.x} y={ribbon.caption.y} anchor="middle" /> } : {}}
    />)}
    {layout.ribbons.filter(ribbon => !ribbon.faces).map(ribbon => <Connector key={`${ribbon.from}-${ribbon.to}`} x1={ribbon.x1} y1={ribbon.startY} x2={ribbon.x2} y2={ribbon.endY} route="curve" dash="dashed" color={theme.colors.muted} lineWidth={1} />)}
    {layout.ribbons.filter(ribbon => !ribbon.caption.inside).map(ribbon => <g key={`${ribbon.from}-${ribbon.to}`}>
      <Connector x1={ribbon.caption.x} y1={ribbon.caption.leaderY} x2={ribbon.caption.datum[0]} y2={ribbon.caption.datum[1]} color={theme.colors.surface} lineWidth={3} />
      <Connector x1={ribbon.caption.x} y1={ribbon.caption.leaderY} x2={ribbon.caption.datum[0]} y2={ribbon.caption.datum[1]} color={theme.colors.muted} lineWidth={1} />
      <TextLines textLines={ribbon.caption.block} x={ribbon.caption.x} y={ribbon.caption.y} anchor="middle" textColor={theme.colors.strong} />
    </g>)}
    {layout.endpoints.map(endpoint => <TitleBlock key={`${endpoint.side}-${endpoint.name}`} titleBlock={endpoint.block} x={endpoint.x} y={endpoint.y} anchor={endpoint.anchor} />)}
  </g>;
}
