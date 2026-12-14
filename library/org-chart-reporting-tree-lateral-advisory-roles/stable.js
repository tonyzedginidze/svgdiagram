import React from "react";
import { STABLE_RESPONSE_PROPERTIES, DESIGN_STYLE_OPTIONS, PERSON_SCHEMA, PERSON_INSTRUCTION, validPerson, settlePeople, validHierarchy, requireKnownFields, requireList, requiredExactText, requiredText, presentationInstruction, presentationText } from "svgdiagram-ai/kit";
import { AdvisoryOrgBody, layoutAdvisoryOrg } from "./org-chart-reporting-tree-lateral-advisory-roles.jsx";
export const id = "org-chart-reporting-tree-lateral-advisory-roles";
const text = maxLength => ({ type: "string", minLength: 1, maxLength });
const leaderFields = { id: text(24), ...PERSON_SCHEMA.properties }, personFields = { ...leaderFields, parent: text(24) };
const person = (properties, required) => ({ ...PERSON_SCHEMA, additionalProperties: false, properties, required });
export const responseSchema = { type: "object", additionalProperties: false, properties: { ...STABLE_RESPONSE_PROPERTIES, label: text(24), valueLabel: text(24), leader: person(leaderFields,["id","role"]), people: { type: "array", minItems: 2, maxItems: 2, items: person(personFields,["id","parent","role"]) }, nodes: { type: "array", minItems: 6, maxItems: 6, items: person(personFields,["id","parent","role"]) } }, required: ["label","valueLabel","leader","people","nodes"] };
export const systemInstruction = "Show a reporting organization with two staff roles advising its one leader. Useful for service companies, schools or programme offices. label up to 24 names the dashed staff-to-leader advisory relation and valueLabel up to 24 names the solid reporting relation. leader has an exact internal id up to 24 and shared person fields. people contains exactly two separate advisory people, each with id, parent naming exactly the leader, and shared person fields. nodes contains exactly six line-reporting people with id, exact parent and person fields: two managers report to the leader and each manager has exactly two direct reports. Preserve all supplied relationships, sibling order and repeated captions; all nine internal IDs are distinct. Dashed advice does not create line authority and staff roles never become reporting parents. Arrows are omitted because the keyed relation and hierarchy establish the roles. Sizes and positions are schematic. Never invent names, authority or staffing. " + PERSON_INSTRUCTION + " " + presentationInstruction("that names the line-and-staff organization");
export function validate(value) {
 requireKnownFields(value,"parameters",responseSchema.properties);
 const read = (record,field,properties,parent) => { requireKnownFields(record,field,properties); return { id: requiredExactText(record.id,`${field}.id`,{max:24}), ...(parent?{parent:requiredExactText(record.parent,`${field}.parent`,{max:24})}:{}), ...validPerson(record,field) }; };
 const leader = read(value.leader,"leader",leaderFields,false);
 const nodes = requireList(value.nodes,"nodes",{min:6,max:6}).map((record,index)=>read(record,`nodes[${index}]`,personFields,true));
 validHierarchy([leader,...nodes],{min:7,max:7,levels:3,maxChildren:[2,2,0],noun:"reporting people",validNode:()=>({})});
 const people = requireList(value.people,"people",{min:2,max:2}).map((record,index)=>read(record,`people[${index}]`,personFields,true));
 const ids = new Set([leader,...nodes].map(person=>person.id));
 for(const person of people){if(ids.has(person.id))throw new TypeError("Every reporting and advisory person needs a distinct exact id");ids.add(person.id);if(person.parent!==leader.id)throw new TypeError("Advisory roles must name the exact leader as parent; they cannot manage reporting branches");}
 return {...presentationText(value),label:requiredText(value.label,"label",{max:24}),valueLabel:requiredText(value.valueLabel,"valueLabel",{max:24}),leader:settlePeople([leader])[0],people:settlePeople(people),nodes:settlePeople(nodes)};
}
export const options = { typography: DESIGN_STYLE_OPTIONS.typography, finish: DESIGN_STYLE_OPTIONS.finish };
export function render(parameters, { measureText, options }){const layout=layoutAdvisoryOrg(parameters, measureText, options);return{body:React.createElement(AdvisoryOrgBody,{layout}),width:layout.width,height:layout.height,text:presentationText(parameters)};}
export default{id,responseSchema,systemInstruction,options, validate,render};
