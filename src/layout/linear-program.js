import { halfPlaneVertices, rationalText, requireRepresentedPolygon } from './half-plane-vertices.js';
import { rationalNumber } from './rational-number.js';
import { requiredNumber } from '../stable/chart-parameters.js';
import { nodeIds } from '../stable/graph-parameters.js';
import { requireKnownFields, requireList, requiredExactText } from '../stable/parameter-validation.js';

export function linearProgram(input) {
  requireKnownFields(input, 'model', { xAxis: true, yAxis: true, constraints: true, objective: true });
  const axes = ['xAxis', 'yAxis'].map(field => {
    requireKnownFields(input[field], field, { start: true, end: true });
    const start = requiredNumber(input[field].start, `${field}.start`, { min: -100, max: 100, integer: true });
    const end = requiredNumber(input[field].end, `${field}.end`, { min: -100, max: 100, integer: true });
    if (start >= end) throw new TypeError(`${field} needs increasing continuous-variable bounds`);
    return { start, end };
  });
  function coefficients(value, field) {
    const result = requireList(value, field, { min: 2, max: 2 }).map((value, index) => requiredNumber(value, `${field}[${index}]`, { min: -100, max: 100, integer: true }));
    if (result.every(value => value === 0)) throw new TypeError(`${field} cannot be the zero vector`);
    return result.map(BigInt);
  }
  const constraints = requireList(input.constraints, 'constraints', { min: 2, max: 6 }).map((constraint, index) => {
    const field = `constraints[${index}]`;
    requireKnownFields(constraint, field, { id: true, coefficients: true, value: true });
    const id = requiredExactText(constraint.id, `${field}.id`, { max: 12 });
    const [a, b] = coefficients(constraint.coefficients, `${field}.coefficients`);
    const c = BigInt(requiredNumber(constraint.value, `${field}.value`, { min: -1000, max: 1000, integer: true }));
    return { id, a, b, c };
  });
  nodeIds(constraints);
  requireKnownFields(input.objective, 'objective', { coefficients: true });
  const [a, b] = coefficients(input.objective.coefficients, 'objective.coefficients');
  const [xAxis, yAxis] = axes;
  const bounds = [
    { role: 'x-start', a: -1n, b: 0n, c: -BigInt(xAxis.start) },
    { role: 'x-end', a: 1n, b: 0n, c: BigInt(xAxis.end) },
    { role: 'y-start', a: 0n, b: -1n, c: -BigInt(yAxis.start) },
    { role: 'y-end', a: 0n, b: 1n, c: BigInt(yAxis.end) },
  ];
  const exact = halfPlaneVertices([...bounds, ...constraints]);
  if (exact.length < 3) throw new RangeError('This direction requires a positive-area feasible domain; empty, point and line domains are unsupported');
  const score = point => a * point.x + b * point.y;
  const maximum = exact.reduce((best, point) => score(point) * best.d > score(best) * point.d ? point : best);
  const optimal = exact.filter(point => score(point) * maximum.d === score(maximum) * point.d);
  const on = (plane, point) => plane.a * point.x + plane.b * point.y === plane.c * point.d;
  const project = point => ({
    key: `${point.x}/${point.d},${point.y}/${point.d}`,
    x: rationalNumber(point.x, point.d), y: rationalNumber(point.y, point.d),
    xText: rationalText(point.x, point.d), yText: rationalText(point.y, point.d),
    activeConstraints: constraints.filter(plane => on(plane, point)).map(plane => plane.id),
    activeBounds: bounds.filter(plane => on(plane, point)).map(plane => plane.role),
  });
  const polygon = exact.map(project);
  requireRepresentedPolygon(polygon, 'Feasible polygon');
  const boundary = plane => halfPlaneVertices([...bounds, plane, { a: -plane.a, b: -plane.b, c: -plane.c }]).map(project);
  const objectivePlane = { a: a * maximum.d, b: b * maximum.d, c: score(maximum) };
  return {
    polygon,
    constraints: constraints.map(plane => ({ id: plane.id, boundary: boundary(plane) })),
    optimum: { value: rationalNumber(score(maximum), maximum.d), text: rationalText(score(maximum), maximum.d), vertices: optimal.map(project), boundary: boundary(objectivePlane) },
  };
}
