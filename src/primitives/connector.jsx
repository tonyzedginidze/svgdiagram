import React from "react";
import { roundCoordinate } from "../layout/coordinates.js";
import { arcPath, pointOnCircle } from "../layout/radial.js";
import { useTheme } from "../themes/theme-context.js";
import { DASHES, LINE_CAPS, LINE_WIDTHS, ORIENTATIONS } from "./lines.js";
import { dashPattern, requireColor, requireMeasured, requireNonNegative, requireOneOf, requireOpacity, requirePosition, requirePositive } from "./prop-checks.js";
import { primitiveClass, scopedId } from "./svg-ids.js";
import { TextLines } from "./text-lines.jsx";

// A head's default size. A head is drawn in one of CONNECTOR_HEAD_STYLES, always meeting the edge it points at: filled
// is a triangle whose tip sits on the end and the line stops at its base; open is a chevron of two stroked lines whose
// point sits on the end, with the line running into its point; dot is a disc of half the head's halfWidth centered on
// the end, and the line stops at its edge.
export const CONNECTOR_HEAD = Object.freeze({ length: 10, halfWidth: 6 });
export const CONNECTOR_HEAD_STYLES = Object.freeze(["filled", "open", "dot"]);
// straight runs directly between the ends; elbow turns twice at right angles through the midpoint, with rounded corners;
// curve is an S-shaped cubic. orientation is the direction an elbow or curve leaves its start and reaches its end. orthogonal
// runs through the given points, rounding every turn; arc runs clockwise along a circle.
export const CONNECTOR_ROUTES = Object.freeze(["straight", "elbow", "curve", "orthogonal", "arc"]);
// A label sits in a rounded cut from the line that pads its text, so whatever is behind the line shows around it.
export const CONNECTOR_LABEL = Object.freeze({ paddingX: 6, paddingY: 3, radius: 6 });
// How far elbow and orthogonal turns round, and the default route and the orientation an elbow or curve takes.
export const CONNECTOR = Object.freeze({ radius: 8, route: "straight", orientation: "horizontal" });

// Props a caller chooses (the route and its geometry excluded: ends, points, arc, orientation, radius, and the label), as
// an option schema for generated controls and the source of Connector's defaults. head and startHead here are the
// boolean form; an object ({ length, halfWidth }) sizes one. Unset colors follow the theme, and an unset dash draws a
// solid line.
export const CONNECTOR_PROPS = Object.freeze({
  lineWidth: { type: "number", min: LINE_WIDTHS.hairline, max: LINE_WIDTHS.regular, step: 0.5, label: "Line width", default: LINE_WIDTHS.regular },
  color: { type: "color", label: "Color", optional: true },
  dash: { type: "choice", choices: Object.keys(DASHES), label: "Dash", optional: true },
  cap: { type: "choice", choices: LINE_CAPS, label: "Cap", default: "butt" },
  head: { type: "boolean", label: "Head", default: false },
  startHead: { type: "boolean", label: "Start head", default: false },
  headStyle: { type: "choice", choices: CONNECTOR_HEAD_STYLES, label: "Head style", default: "filled" },
  lineOpacity: { type: "number", min: 0, max: 1, step: 0.05, label: "Line opacity", default: 1 },
  textColor: { type: "color", label: "Text color", optional: true },
});
const DEGREES = 180 / Math.PI;

const point = (x, y) => `${roundCoordinate(x)} ${roundCoordinate(y)}`;

// The direction the connector arrives at its end, as a unit vector.
export function connectorArrivalDirection({ x1, y1, x2, y2, route, orientation }) {
  const [dx, dy] = route === "straight" || (orientation === "horizontal" ? x1 === x2 : y1 === y2)
    ? [x2 - x1, y2 - y1]
    : orientation === "horizontal" ? [Math.sign(x2 - x1), 0] : [0, Math.sign(y2 - y1)];
  const length = Math.hypot(dx, dy);
  if (!length) throw new RangeError("Connector needs distinct ends");
  return [dx / length, dy / length];
}

function elbowPath({ x1, y1, x2, y2, orientation, radius: cornerRadius }) {
  const horizontal = orientation === "horizontal";
  const middle = horizontal ? (x1 + x2) / 2 : (y1 + y2) / 2;
  const radius = Math.min(cornerRadius, Math.abs(x2 - x1) / 2, Math.abs(y2 - y1) / 2);
  if (!radius) return `M${point(x1, y1)}L${point(x2, y2)}`;
  const [sx, sy] = [Math.sign(x2 - x1), Math.sign(y2 - y1)];
  if (horizontal) {
    return `M${point(x1, y1)}H${roundCoordinate(middle - sx * radius)}Q${point(middle, y1)} ${point(middle, y1 + sy * radius)}`
      + `V${roundCoordinate(y2 - sy * radius)}Q${point(middle, y2)} ${point(middle + sx * radius, y2)}H${roundCoordinate(x2)}`;
  }
  return `M${point(x1, y1)}V${roundCoordinate(middle - sy * radius)}Q${point(x1, middle)} ${point(x1 + sx * radius, middle)}`
    + `H${roundCoordinate(x2 - sx * radius)}Q${point(x2, middle)} ${point(x2, middle + sy * radius)}V${roundCoordinate(y2)}`;
}

function curvePath({ x1, y1, x2, y2, orientation }) {
  const [c1, c2] = orientation === "horizontal" ? [[(x1 + x2) / 2, y1], [(x1 + x2) / 2, y2]] : [[x1, (y1 + y2) / 2], [x2, (y1 + y2) / 2]];
  return `M${point(x1, y1)}C${point(...c1)} ${point(...c2)} ${point(x2, y2)}`;
}

function segmentsOf(points) {
  return points.slice(1).map((end, index) => {
    const start = points[index];
    const [dx, dy] = [end[0] - start[0], end[1] - start[1]];
    if ((dx && dy) || (!dx && !dy)) throw new RangeError("Orthogonal connector points must make horizontal or vertical, non-empty segments");
    const length = Math.abs(dx || dy);
    return { length, direction: [dx / length, dy / length] };
  });
}

// An end with a head: the line stops at base, back from the tip along direction (the way the head points).
const headEnd = (tip, direction, back) => ({ tip, direction, base: [tip[0] - direction[0] * back, tip[1] - direction[1] * back] });
const reverse = ([x, y]) => [-x, -y];

// An orthogonal route through points: each turn rounds by up to radius, never more than half of either segment it joins
// (all of a first or last segment). An end with a head stops back from its point, and the head points along its segment.
function orthogonalRoute(points, back, radius) {
  if (!Array.isArray(points) || points.length < 2 || !points.flat().every(Number.isFinite)) throw new RangeError("An orthogonal connector needs two or more finite points");
  const segments = segmentsOf(points);
  const last = segments.length - 1;
  const lengths = segments.map((segment, index) => segment.length - (index === 0 ? back.start : 0) - (index === last ? back.end : 0));
  if (lengths[0] <= 0 || lengths[last] <= 0) throw new RangeError("An orthogonal connector's first and last segments must be longer than their heads");
  const start = back.start ? headEnd(points[0], reverse(segments[0].direction), back.start) : null;
  const end = back.end ? headEnd(points.at(-1), segments[last].direction, back.end) : null;
  const share = (index) => (index === 0 || index === last ? 1 : 0.5);
  const corners = points.slice(1, -1).map((corner, index) => {
    const [before, after] = [segments[index], segments[index + 1]];
    const r = Math.min(radius, lengths[index] * share(index), lengths[index + 1] * share(index + 1));
    const entry = [corner[0] - before.direction[0] * r, corner[1] - before.direction[1] * r];
    const exit = [corner[0] + after.direction[0] * r, corner[1] + after.direction[1] * r];
    return `L${point(...entry)}Q${point(...corner)} ${point(...exit)}`;
  });
  return { d: `M${point(...(start ? start.base : points[0]))}${corners.join("")}L${point(...(end ? end.base : points.at(-1)))}`, start, end };
}

// A head on an arc stops the arc back along the circle from its tip, and points along the chord from its base to the tip.
function arcHead({ cx, cy, radius }, tipAngle, baseAngle) {
  const base = pointOnCircle({ cx, cy, radius, angle: baseAngle });
  const tip = pointOnCircle({ cx, cy, radius, angle: tipAngle });
  const length = Math.hypot(tip[0] - base[0], tip[1] - base[1]);
  return { base, tip, direction: [(tip[0] - base[0]) / length, (tip[1] - base[1]) / length] };
}

// A clockwise arc along a circle from start to end (degrees clockwise from the top).
function arcRoute(arc, back) {
  const { cx, cy, radius, start, end } = arc ?? {};
  if (![cx, cy, radius, start, end].every(Number.isFinite) || radius <= 0) throw new RangeError("An arc connector needs a finite center, angles, and a positive radius");
  if (!back.start && !back.end) return { d: arcPath({ cx, cy, radius, start, end }) };
  const startAngle = start + (back.start / radius) * DEGREES;
  const endAngle = end - (back.end / radius) * DEGREES;
  if (endAngle <= startAngle) throw new RangeError("An arc connector is shorter than its heads");
  return {
    d: arcPath({ cx, cy, radius, start: startAngle, end: endAngle }),
    start: back.start ? arcHead(arc, start, startAngle) : null,
    end: back.end ? arcHead(arc, end, endAngle) : null,
  };
}

// The route between two ends: straight, elbow, or curve. A head's base rounds to hundredths.
function endsRoute({ x1, y1, x2, y2, route, orientation, radius }, back) {
  ({ x1, y1, x2, y2 } = requirePosition({ x1, y1, x2, y2 }, "Connector"));
  const rounded = (end) => end && { ...end, base: end.base.map(roundCoordinate) };
  const start = rounded(back.start && headEnd([x1, y1], connectorArrivalDirection({ x1: x2, y1: y2, x2: x1, y2: y1, route, orientation }), back.start));
  const end = rounded(back.end && headEnd([x2, y2], connectorArrivalDirection({ x1, y1, x2, y2, route, orientation }), back.end));
  const [from, to] = [start ? start.base : [x1, y1], end ? end.base : [x2, y2]];
  if (route === "straight") return { line: { x1: from[0], y1: from[1], x2: to[0], y2: to[1] }, start, end, from, to };
  const ends = { x1: from[0], y1: from[1], x2: to[0], y2: to[1], orientation, radius };
  return { d: route === "elbow" ? elbowPath(ends) : curvePath(ends), start, end, from, to };
}

// A head's size from a head prop (false, true, or { length, halfWidth }), or null for none; what names the prop, such as
// "Axis head", for a primitive that passes its head on to a connector.
export function connectorHead(head, what) {
  if (!head) return null;
  if (head === true) return CONNECTOR_HEAD;
  if (typeof head !== "object") throw new TypeError(`${what} must be true, false, or { length, halfWidth }`);
  const size = { ...CONNECTOR_HEAD, ...head };
  requirePositive(size.length, `${what} length`);
  requirePositive(size.halfWidth, `${what} halfWidth`);
  return size;
}

// How far back from its end a head stops the line.
function headBack(head, style, lineWidth) {
  if (!head) return 0;
  return style === "filled" ? head.length : style === "open" ? lineWidth / 2 : head.halfWidth / 2;
}

function Head({ end, size, style, color, lineWidth }) {
  const [bx, by] = end.base;
  const [ux, uy] = end.direction;
  if (style === "dot") return <circle cx={roundCoordinate(end.tip[0])} cy={roundCoordinate(end.tip[1])} r={size.halfWidth / 2} fill={color} />;
  if (style === "open") {
    const corner = (side) => point(bx - ux * size.length - uy * size.halfWidth * side, by - uy * size.length + ux * size.halfWidth * side);
    return <path d={`M${corner(1)}L${point(bx, by)}L${corner(-1)}`} fill="none" stroke={color} strokeWidth={lineWidth} strokeLinecap="round" strokeLinejoin="round" />;
  }
  const corner = (side) => point(bx - uy * size.halfWidth * side, by + ux * size.halfWidth * side);
  return <path d={`M${corner(1)}L${point(...end.tip)}L${corner(-1)}Z`} fill={color} />;
}

// The point halfway along an orthogonal route through points.
function orthogonalMidpoint(points) {
  const segments = segmentsOf(points);
  let remaining = segments.reduce((sum, segment) => sum + segment.length, 0) / 2;
  for (const [index, { length, direction }] of segments.entries()) {
    if (remaining <= length || index === segments.length - 1) return [points[index][0] + direction[0] * remaining, points[index][1] + direction[1] * remaining];
    remaining -= length;
  }
}

// The route's midpoint by length: the middle of a straight run, the center of an elbow or curve between the ends it draws
// (both are symmetric about it), halfway along an orthogonal route, and the middle angle of an arc.
function routeMidpoint({ route, x1, y1, x2, y2, points, arc }, drawn) {
  if (route === "straight") return [(x1 + x2) / 2, (y1 + y2) / 2];
  if (route === "orthogonal") return orthogonalMidpoint(points);
  if (route === "arc") return pointOnCircle({ ...arc, angle: (arc.start + arc.end) / 2 });
  return [(drawn.from[0] + drawn.to[0]) / 2, (drawn.from[1] + drawn.to[1]) / 2];
}

// The cut a connector label (a block from wrapLines) takes from the line, so a layout can leave room for it.
export function connectorLabelDimensions(block) {
  requireMeasured(block, ["lines", "style", "width", "height"], "Connector label", "wrapLines");
  return { width: roundCoordinate(block.width + CONNECTOR_LABEL.paddingX * 2), height: block.height + CONNECTOR_LABEL.paddingY * 2 };
}

// The box every part of the route lies in: an elbow or curve stays within its ends, an orthogonal route within its
// points, and an arc within its circle. reach widens it by the stroke and the heads.
function routeBounds({ route, x1, y1, x2, y2, points, arc }, reach) {
  const corners = route === "orthogonal" ? points
    : route === "arc" ? [[arc.cx - arc.radius, arc.cy - arc.radius], [arc.cx + arc.radius, arc.cy + arc.radius]]
      : [[x1, y1], [x2, y2]];
  const xs = corners.map(([x]) => x);
  const ys = corners.map(([, y]) => y);
  const [left, top] = [Math.floor(Math.min(...xs) - reach), Math.floor(Math.min(...ys) - reach)];
  return { x: left, y: top, width: Math.ceil(Math.max(...xs) + reach) - left, height: Math.ceil(Math.max(...ys) + reach) - top };
}

// A mask that shows the line everywhere in bounds except the label's rounded cut.
function LabelCut({ id, bounds, cut }) {
  return (
    <defs>
      <mask id={id} maskUnits="userSpaceOnUse" {...bounds}>
        <rect {...bounds} fill="#ffffff" />
        <rect {...cut} rx={CONNECTOR_LABEL.radius} fill="#000000" />
      </mask>
    </defs>
  );
}

// The routes that run between two ends, the ones an orientation steers, and the ones whose turns a radius rounds.
const ENDS_ROUTES = Object.freeze(["straight", "elbow", "curve"]);
const ORIENTED_ROUTES = Object.freeze(["elbow", "curve"]);
const ROUNDED_ROUTES = Object.freeze(["elbow", "orthogonal"]);

// A route's orientation and radius, defaulted where it uses them; each throws on a route that would ignore it, as the
// ends do on a route through points or along an arc.
function routeSettings({ route, x1, y1, x2, y2, orientation, radius }) {
  const ends = [x1, y1, x2, y2].some((value) => value !== undefined);
  if (ends && !ENDS_ROUTES.includes(route)) throw new TypeError(`An ${route} connector takes ${route === "arc" ? "arc" : "points"}, not x1, y1, x2, y2`);
  if (orientation !== undefined && !ORIENTED_ROUTES.includes(route)) throw new TypeError("Connector orientation needs an elbow or curve route");
  if (radius !== undefined && !ROUNDED_ROUTES.includes(route)) throw new TypeError("Connector radius needs an elbow or orthogonal route");
  orientation ??= CONNECTOR.orientation;
  radius ??= CONNECTOR.radius;
  requireOneOf(orientation, ORIENTATIONS, "Connector orientation");
  requireNonNegative(radius, "Connector radius");
  return { orientation, radius };
}

// A connector for spines, rails, and links between nodes, lineWidth thick, optionally dashed (a DASHES preset or a
// dasharray), with an optional head at its end (head) and at its start (startHead): true for the default size, or
// { length, halfWidth }, both in headStyle. straight, elbow, and curve run from x1, y1 to x2, y2 (a straight connector
// without heads or a label is a single <line>); orthogonal takes points ([x, y] turns, the first and last being the
// ends); arc takes arc ({ cx, cy, radius, start, end }). radius rounds the turns of elbow and orthogonal routes, and
// orientation steers an elbow or curve; each throws on another route. label (a block from wrapLines) sits at the route's
// midpoint in a cut from the line, in textColor; lineOpacity fades the line and its heads, not the label, for
// de-emphasized links. Unset, the line takes the theme's structure-line color and the label its muted text color.
export function Connector({
  x1, y1, x2, y2, points, arc, color, lineWidth = CONNECTOR_PROPS.lineWidth.default, dash, cap = CONNECTOR_PROPS.cap.default,
  head = CONNECTOR_PROPS.head.default, startHead = CONNECTOR_PROPS.startHead.default, headStyle = CONNECTOR_PROPS.headStyle.default,
  route = CONNECTOR.route, orientation, radius, label, textColor, lineOpacity = CONNECTOR_PROPS.lineOpacity.default,
}) {
  const { colors } = useTheme();
  color ??= colors.line;
  textColor ??= colors.muted;
  requirePositive(lineWidth, "Connector lineWidth");
  requireColor(color, "Connector color");
  requireOneOf(cap, LINE_CAPS, "Connector cap");
  requireOneOf(route, CONNECTOR_ROUTES, "Connector route");
  ({ orientation, radius } = routeSettings({ route, x1, y1, x2, y2, orientation, radius }));
  const dashes = dashPattern(dash, "Connector dash");
  requireOneOf(headStyle, CONNECTOR_HEAD_STYLES, "Connector headStyle");
  if ((points !== undefined) !== (route === "orthogonal")) throw new TypeError("Connector takes points exactly when its route is orthogonal");
  if ((arc !== undefined) !== (route === "arc")) throw new TypeError("Connector takes arc exactly when its route is arc");
  requireOpacity(lineOpacity, "Connector lineOpacity");
  requireColor(textColor, "Connector textColor");
  const endSize = connectorHead(head, "Connector head");
  const startSize = connectorHead(startHead, "Connector startHead");
  if (headStyle !== CONNECTOR_PROPS.headStyle.default && !endSize && !startSize) throw new TypeError("Connector headStyle needs head or startHead");
  const back = { start: headBack(startSize, headStyle, lineWidth), end: headBack(endSize, headStyle, lineWidth) };
  const drawn = route === "orthogonal" ? orthogonalRoute(points, back, radius)
    : route === "arc" ? arcRoute(arc, back)
      : endsRoute({ x1, y1, x2, y2, route, orientation, radius }, back);
  const faded = lineOpacity !== 1;
  const heads = Boolean(endSize || startSize);
  const stroke = {
    stroke: color, strokeWidth: lineWidth, ...(dashes && { strokeDasharray: dashes }), ...(cap !== CONNECTOR_PROPS.cap.default && { strokeLinecap: cap }), ...(faded && !heads && { opacity: lineOpacity }),
  };
  const className = primitiveClass("connector", [
    route !== CONNECTOR.route && route, ["elbow", "curve"].includes(route) && orientation !== CONNECTOR.orientation && orientation, dashes && "dashed",
    cap !== CONNECTOR_PROPS.cap.default && cap, endSize && "head", startSize && "start-head", heads && headStyle !== CONNECTOR_PROPS.headStyle.default && `head-${headStyle}`,
  ]);
  const bare = !heads && label === undefined;
  const body = drawn.line
    ? <line {...(bare && { className })} {...drawn.line} {...stroke} />
    : <path {...(bare && { className })} d={drawn.d} fill="none" {...stroke} />;
  if (bare) return body;
  const style = { style: headStyle, color, lineWidth };
  const line = (
    <>
      {body}
      {startSize ? <Head end={drawn.start} size={startSize} {...style} /> : null}
      {endSize ? <Head end={drawn.end} size={endSize} {...style} /> : null}
    </>
  );
  const shown = faded && heads ? <g opacity={lineOpacity}>{line}</g> : line;
  if (label === undefined) return <g className={className}>{shown}</g>;
  const geometry = { route, x1, y1, x2, y2, points, arc };
  const at = routeMidpoint(geometry, drawn);
  const size = connectorLabelDimensions(label);
  const cut = { x: roundCoordinate(at[0] - size.width / 2), y: roundCoordinate(at[1] - size.height / 2), ...size };
  const reach = lineWidth / 2 + Math.max(0, ...[endSize, startSize].filter(Boolean).flatMap(({ length, halfWidth }) => [length, halfWidth])) + 1;
  const bounds = routeBounds(geometry, reach);
  const id = scopedId("diagram-connector-cut", [...Object.values(bounds), cut.x, cut.y, cut.width, cut.height]);
  return (
    <g className={className}>
      <LabelCut id={id} bounds={bounds} cut={cut} />
      <g mask={`url(#${id})`}>{shown}</g>
      <TextLines textLines={label} x={roundCoordinate(at[0])} y={cut.y + CONNECTOR_LABEL.paddingY} anchor="middle" textColor={textColor} />
    </g>
  );
}
