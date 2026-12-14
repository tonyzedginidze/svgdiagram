import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, graphDepth, nodeIds, optionalText, presentationInstruction, presentationText,
  requireAllOrNone, requireChoice, requireList, requireObject, requiredText, validEdges,
} from "svgdiagram-ai/kit";
import { CARDINALITIES, EntityRelationshipBody, FIELD_KINDS, layoutEntityRelationship } from "./entity-relationship-field-boxes-cardinality-links.jsx";

export const id = "entity-relationship-field-boxes-cardinality-links";

const LIMITS = Object.freeze({ entities: [2, 8], fieldsPerEntity: [1, 6], edges: [1, 10], linksPerEntity: 4, layers: 4, id: 24, name: 24, fieldName: 20, dataType: 14, edgeLabel: 14 });
const MAX_FIELDS = LIMITS.entities[1] * LIMITS.fieldsPerEntity[1];

export const systemInstruction = `Show an entity-relationship diagram: the entities of a data model as boxes listing their fields, joined by relationships that state how many of one entity relate to the other, such as the tables of a shop, a booking system, or a school database.
Give ${LIMITS.entities[0]} to ${LIMITS.entities[1]} entities, each with a short unique id (such as customer) and a name of 1–${LIMITS.name} characters. Give the fields as one flat list of 2–${MAX_FIELDS} fields, each naming the id of the entity it belongs to in entity; every entity has ${LIMITS.fieldsPerEntity[0]}–${LIMITS.fieldsPerEntity[1]} fields, listed in the order they should be drawn, and a field name is unique within its entity. A field has a name of 1–${LIMITS.fieldName} characters (such as email), an optional dataType of 1–${LIMITS.dataType} characters (such as uuid, text, or timestamp) given for every field or for none, and an optional kind: primary for a field that identifies a record and foreign for a field that refers to another entity's key. Give kind only where the request or the model makes it clear.
Give ${LIMITS.edges[0]}–${LIMITS.edges[1]} edges, each a relationship from one entity id to another, preferably from the entity on the "one" side to the one that refers back to it. Every edge states fromCardinality and toCardinality, each one of: one (exactly one), zero-or-one, one-or-many, or zero-or-many; fromCardinality says how many of the from entity take part, and toCardinality how many of the to entity. An edge may carry a label of 1–${LIMITS.edgeLabel} characters naming the relationship (such as places or contains); give a label on every edge or on none. Every entity has at least one edge and at most ${LIMITS.linksPerEntity}, counting those leaving and entering it, and no chain of edges runs through more than ${LIMITS.layers} entities in a row. Preserve every supplied entity, field and relationship; never merge entities, redirect links or delete relationships to fit the drawing. Two entities may be joined by a relationship each way, but never by two edges in the same direction, and an entity never relates to itself. Optional content is omitted when absent; never supply empty text or null. Never invent counts, amounts, rates or dates. Make every name specific: use the facts the request gives and your own knowledge to fill in what it leaves out. ${presentationInstruction("that names the data model")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    entities: {
      type: "array",
      minItems: LIMITS.entities[0],
      maxItems: LIMITS.entities[1],
      items: {
        type: "object",
        properties: {
          id: { type: "string", minLength: 1, maxLength: LIMITS.id },
          name: { type: "string", minLength: 1, maxLength: LIMITS.name },
        },
        required: ["id", "name"],
      },
    },
    fields: {
      type: "array",
      minItems: LIMITS.entities[0] * LIMITS.fieldsPerEntity[0],
      maxItems: MAX_FIELDS,
      items: {
        type: "object",
        properties: {
          entity: { type: "string", minLength: 1, maxLength: LIMITS.id },
          name: { type: "string", minLength: 1, maxLength: LIMITS.fieldName },
          dataType: { type: "string", minLength: 1, maxLength: LIMITS.dataType },
          kind: { type: "string", enum: FIELD_KINDS },
        },
        required: ["entity", "name"],
      },
    },
    edges: {
      type: "array",
      minItems: LIMITS.edges[0],
      maxItems: LIMITS.edges[1],
      items: {
        type: "object",
        properties: {
          from: { type: "string", minLength: 1, maxLength: LIMITS.id },
          to: { type: "string", minLength: 1, maxLength: LIMITS.id },
          label: { type: "string", minLength: 1, maxLength: LIMITS.edgeLabel },
          fromCardinality: { type: "string", enum: CARDINALITIES },
          toCardinality: { type: "string", enum: CARDINALITIES },
        },
        required: ["from", "to", "fromCardinality", "toCardinality"],
      },
    },
  },
  required: ["entities", "fields", "edges"],
};

export const options = {
  ...Object.fromEntries(Object.entries(DESIGN_STYLE_OPTIONS).filter(([name]) => !["iconShape", "iconSize", "iconPaint", "iconShell"].includes(name))),
  ...LINE_STYLE_OPTIONS,
  accent: { type: "color", label: "Accent", optional: true },
};

function validField(field, index, entityIds) {
  const path = `fields[${index}]`;
  requireObject(field, path);
  const entity = requiredText(field.entity, `${path}.entity`, { max: LIMITS.id });
  if (!entityIds.has(entity)) throw new TypeError(`${path} names ${entity}, which is not an entity id`);
  const dataType = optionalText(field.dataType, `${path}.dataType`, { max: LIMITS.dataType });
  const kind = field.kind === undefined ? undefined : requireChoice(field.kind, `${path}.kind`, FIELD_KINDS);
  return { entity, name: requiredText(field.name, `${path}.name`, { max: LIMITS.fieldName }), ...(dataType !== undefined && { dataType }), ...(kind !== undefined && { kind }) };
}

export function validate(value) {
  requireObject(value, "parameters");
  requireList(value.entities, "entities", { min: LIMITS.entities[0], max: LIMITS.entities[1], noun: "entities" });
  requireList(value.fields, "fields", { min: LIMITS.entities[0] * LIMITS.fieldsPerEntity[0], max: MAX_FIELDS, noun: "fields" });
  requireList(value.edges, "edges", { min: LIMITS.edges[0], max: LIMITS.edges[1], noun: "edges" });
  const entities = value.entities.map((entity, index) => {
    const path = `entities[${index}]`;
    requireObject(entity, path);
    return { id: requiredText(entity.id, `${path}.id`, { max: LIMITS.id }), name: requiredText(entity.name, `${path}.name`, { max: LIMITS.name }) };
  });
  const ids = nodeIds(entities);
  const fields = value.fields.map((field, index) => validField(field, index, ids));
  requireAllOrNone(fields, "dataType", "Give a dataType on every field or on none");
  for (const entity of entities) {
    const own = fields.filter((field) => field.entity === entity.id);
    if (own.length < LIMITS.fieldsPerEntity[0] || own.length > LIMITS.fieldsPerEntity[1]) throw new TypeError(`Entity ${entity.id} has ${own.length} fields; give ${LIMITS.fieldsPerEntity[0]}–${LIMITS.fieldsPerEntity[1]}`);
    if (new Set(own.map((field) => field.name)).size !== own.length) throw new TypeError(`Entity ${entity.id} lists a field name twice`);
  }
  const links = validEdges(value.edges, ids, LIMITS, { labelled: true, both: true });
  const edges = links.map((edge, index) => {
    const path = `edges[${index}]`;
    return { ...edge, fromCardinality: requireChoice(value.edges[index].fromCardinality, `${path}.fromCardinality`, CARDINALITIES), toCardinality: requireChoice(value.edges[index].toCardinality, `${path}.toCardinality`, CARDINALITIES) };
  });
  requireAllOrNone(edges, "label", "Give a label on every edge or on none");
  for (const entity of entities) {
    const count = edges.filter((edge) => edge.from === entity.id || edge.to === entity.id).length;
    if (!count) throw new TypeError(`Entity ${entity.id} has no edge; this composition requires an explicit relationship for each entity`);
    if (count > LIMITS.linksPerEntity) throw new TypeError(`Entity ${entity.id} has ${count} edges; at most ${LIMITS.linksPerEntity} can be drawn clearly in this composition; preserve the supplied relationships`);
  }
  const layers = graphDepth(edges);
  if (layers > LIMITS.layers) throw new TypeError(`The edges chain ${layers} entities in a row; at most ${LIMITS.layers} can be drawn compactly in this composition; preserve the supplied relationships`);
  return { ...presentationText(value), entities, fields, edges };
}

export async function render({ title, subtext, entities, fields, edges }, { measureText, options }) {
  const layout = await layoutEntityRelationship({ entities, fields, edges }, measureText, options);
  return {
    body: React.createElement(EntityRelationshipBody, { entities, edges, layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
