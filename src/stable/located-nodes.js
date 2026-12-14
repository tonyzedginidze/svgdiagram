import { requiredNumber } from "./chart-parameters.js";
import { requireDistinctText, requireKnownFields, requireList, requiredText } from "./parameter-validation.js";

// A located node is a named place on a map with one supplied quantity: its label, its position in decimal degrees and
// its value. Positions are data: a map never moves a place to make a label or a mark fit.
export const LOCATED_NODE_TEXT = Object.freeze({ label: 24, valueLabel: 28, unit: 16 });

const properties = (maxValue) => ({
  label: { type: "string", minLength: 1, maxLength: LOCATED_NODE_TEXT.label },
  latitude: { type: "number", minimum: -90, maximum: 90, description: "Latitude in decimal degrees. Preserve every supplied decimal digit." },
  longitude: { type: "number", minimum: -180, maximum: 180, description: "Longitude in decimal degrees. Preserve every supplied decimal digit." },
  value: { type: "number", minimum: 0, maximum: maxValue },
});

// The schema of the nodes array with its count range and the largest value it draws.
export function locatedNodesSchema({ nodes: [min, max], value }) {
  const fields = properties(value);
  return { type: "array", minItems: min, maxItems: max, items: { type: "object", additionalProperties: false, properties: fields, required: Object.keys(fields) } };
}

// The schema properties naming what the values measure, shared by every map of located values.
export const LOCATED_VALUE_PROPERTIES = Object.freeze({
  valueLabel: { type: "string", minLength: 1, maxLength: LOCATED_NODE_TEXT.valueLabel },
  unit: { type: "string", minLength: 1, maxLength: LOCATED_NODE_TEXT.unit },
});

// The sentences every located-value map's instruction shares.
export function locatedNodesInstruction({ nodes: [min, max], value }, what = "place") {
  return `Give valueLabel of 1–${LOCATED_NODE_TEXT.valueLabel} characters naming what the values measure (such as Engineering staff or Annual visitors) and unit of 1–${LOCATED_NODE_TEXT.unit} characters naming one measured unit as it should follow a number (such as staff, visitors or t). `
    + `Give ${min} to ${max} nodes, one per ${what}, each with a label of 1–${LOCATED_NODE_TEXT.label} characters naming it, its latitude and longitude in decimal degrees (north and east positive, such as 51.51 and -0.13 for London) and its value, the supplied nonnegative amount up to ${value.toLocaleString("en-US")}. `
    + "Copy supplied coordinates exactly at their stated precision. When no coordinates are supplied for an unambiguously named place, use its established coordinates to two decimals. Never move a place to tidy the map. Values come only from the request: never invent, estimate, round or rescale them, and leave out a place whose value the request does not give.";
}

export function validLocatedNodes(value, { nodes: [min, max], value: maxValue }) {
  const fields = properties(maxValue);
  const nodes = requireList(value, "nodes", { min, max, noun: "places" }).map((node, index) => {
    const field = `nodes[${index}]`;
    requireKnownFields(node, field, fields);
    return {
      label: requiredText(node.label, `${field}.label`, { max: LOCATED_NODE_TEXT.label }),
      latitude: requiredNumber(node.latitude, `${field}.latitude`, { min: -90, max: 90 }),
      longitude: requiredNumber(node.longitude, `${field}.longitude`, { min: -180, max: 180 }),
      value: requiredNumber(node.value, `${field}.value`, { min: 0, max: maxValue }),
    };
  });
  requireDistinctText(nodes.map((node) => node.label), "place labels");
  return nodes;
}

export function validLocatedValueLabels(value) {
  return {
    valueLabel: requiredText(value.valueLabel, "valueLabel", { max: LOCATED_NODE_TEXT.valueLabel }),
    unit: requiredText(value.unit, "unit", { max: LOCATED_NODE_TEXT.unit }),
  };
}
