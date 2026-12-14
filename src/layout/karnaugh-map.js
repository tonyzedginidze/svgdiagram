import { nodeIds } from '../stable/graph-parameters.js';

const GRAY = Object.freeze(['00', '01', '11', '10']);
export const BOOLEAN_VARIABLE_ID_PATTERN = '^(?!(?:AND|OR|NOT)$)[A-Za-z][A-Za-z0-9_]*(?![\\s\\S])';
const variableIdPattern = new RegExp(BOOLEAN_VARIABLE_ID_PATTERN);
export function karnaughMap({ variables, assignments, groups }) {
  if (!Array.isArray(variables) || variables.length !== 4 || !Array.isArray(assignments) || assignments.length !== 16 || !Array.isArray(groups) || groups.length > 4) throw new TypeError('The map needs four variables, sixteen supplied assignments and zero to four supplied groups');
  const variableIds = nodeIds(variables), groupIds = nodeIds(groups);
  if ([...variableIds, ...groupIds].some(id => typeof id !== 'string' || !id || id !== id.trim())) throw new TypeError('Variable and group IDs must be exact nonempty unpadded strings');
  if ([...variableIds].some(id => !variableIdPattern.test(id))) throw new TypeError('Boolean variable IDs must begin with a letter, contain only letters, digits and underscores, and cannot be AND, OR or NOT');
  const values = new Map();
  for (const assignment of assignments) {
    if (typeof assignment.bits !== 'string' || !/^[01]{4}$/.test(assignment.bits) || ![0, 1, 'X'].includes(assignment.value)) throw new TypeError('Every assignment needs an exact four-bit key and supplied 0, 1 or X state');
    if (values.has(assignment.bits)) throw new TypeError('Every four-bit assignment must occur exactly once');
    values.set(assignment.bits, assignment.value);
  }
  const cells = GRAY.flatMap((rowBits, row) => GRAY.map((columnBits, column) => ({ bits: rowBits + columnBits, row, column, value: values.get(rowBits + columnBits) })));
  if (cells.some(cell => cell.value === undefined)) throw new TypeError('Missing Boolean assignments are never zero-filled');
  const patterns = new Set(), coveredOnes = new Set();
  const cyclicSpan = indices => {
    const count = indices.length;
    if (![1, 2, 4].includes(count)) throw new TypeError('An implicant must occupy a cyclic Gray-code interval');
    if (count === 4) return { start: 0, span: 4 };
    const start = indices.find(index => Array.from({ length: count }, (_, offset) => (index + offset) % 4).every(candidate => indices.includes(candidate)));
    if (start === undefined) throw new TypeError('An implicant must occupy a cyclic Gray-code interval');
    return { start, span: count };
  };
  const resultGroups = groups.map(group => {
    if (typeof group.pattern !== 'string' || !/^[01-]{4}$/.test(group.pattern)) throw new TypeError('Every supplied implicant pattern needs exactly four 0/1/- characters');
    if (patterns.has(group.pattern)) throw new TypeError('Duplicate supplied implicant patterns are unsupported');
    patterns.add(group.pattern);
    const members = cells.filter(cell => [...group.pattern].every((bit, i) => bit === '-' || bit === cell.bits[i]));
    if (members.some(cell => cell.value === 0)) throw new TypeError(`Implicant ${group.id} contains a supplied zero`);
    if (!members.some(cell => cell.value === 1)) throw new TypeError(`Implicant ${group.id} must contain a supplied one, not only don't-cares`);
    members.filter(cell => cell.value === 1).forEach(cell => coveredOnes.add(cell.bits));
    const rows = cyclicSpan([...new Set(members.map(cell => cell.row))]), columns = cyclicSpan([...new Set(members.map(cell => cell.column))]);
    const literals = [...group.pattern].flatMap((bit, i) => bit === '-' ? [] : [{ id: variables[i].id, value: Number(bit) }]);
    const term = literals.length ? literals.map(literal => literal.value === 0 ? `NOT(${literal.id})` : `(${literal.id})`).join(' AND ') : '1';
    return { id: group.id, pattern: group.pattern, coveredBits: members.map(cell => cell.bits), rowStart: rows.start, rowSpan: rows.span, columnStart: columns.start, columnSpan: columns.span, literals, term };
  });
  for (const cell of cells) if (cell.value === 1 && !coveredOnes.has(cell.bits)) throw new TypeError(`Supplied one ${cell.bits} is not covered by a supplied implicant`);
  return { cells, groups: resultGroups };
}
