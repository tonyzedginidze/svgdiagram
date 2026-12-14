import { requireKnownFields, requireList, requiredExactText, requiredText } from './parameter-validation.js';
import { LINE_WIDTHS } from '../primitives/lines.js';

export function geographicNodesSchema(features, count) {
  const fields = { id: { type: 'string', enum: features.map(feature => feature.id) }, description: { type: 'string', minLength: 1, maxLength: 56 } };
  return { type: 'array', minItems: count, maxItems: count, items: { type: 'object', additionalProperties: false, properties: fields, required: ['id', 'description'] } };
}

export function validateGeographicNodes(value, features, { schema, count, noun, codeLength, unsupported }) {
  const nodes = requireList(value, 'nodes', { min: count, max: count, noun }).map((node, index) => {
    const field = `nodes[${index}]`;
    requireKnownFields(node, field, schema.items.properties);
    const id = requiredExactText(node.id, `${field}.id`, { max: codeLength });
    if (!features.some(feature => feature.id === id)) throw new TypeError(`${field}.id ${unsupported}`);
    return { id, description: requiredText(node.description, `${field}.description`, { max: 56 }) };
  });
  if (new Set(nodes.map(node => node.id)).size !== nodes.length) throw new TypeError('Geographic feature ids must be distinct');
  const anchors = nodes.map(node => features.find(feature => feature.id === node.id).anchor);
  for (let i = 0; i < anchors.length; i++) for (let j = 0; j < i; j++) {
    if (Math.hypot(anchors[i][0] - anchors[j][0], anchors[i][1] - anchors[j][1]) < 2 * LINE_WIDTHS.hairline) throw new TypeError(`Geographic anchors for ${nodes[i].id} and ${nodes[j].id} are too close to distinguish at this map scale`);
  }
  return nodes;
}
