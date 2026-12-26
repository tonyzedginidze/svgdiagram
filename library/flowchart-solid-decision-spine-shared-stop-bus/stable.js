import React from "react";
import { STABLE_RESPONSE_PROPERTIES, DESIGN_STYLE_OPTIONS, requireKnownFields, requireList, requiredExactText, requiredText, requireChoice, nodeIds, edgeSchema, validEdges, labelComparisonKey, presentationInstruction, presentationText } from "svgdiagram-ai/kit";
import { DecisionSpineBody, layoutDecisionSpine } from "./flowchart-solid-decision-spine-shared-stop-bus.jsx";
export const id="flowchart-solid-decision-spine-shared-stop-bus";
const text=maxLength=>({type:"string",minLength:1,maxLength}),fields={id:text(24),kind:{type:"string",enum:["decision","complete","halt"]},title:text(28)},edge=edgeSchema({id:24,edgeLabel:18},{labelled:true});edge.additionalProperties=false;edge.required=["from","to","label"];
export const responseSchema={type:"object",additionalProperties:false,properties:{...STABLE_RESPONSE_PROPERTIES,nodes:{type:"array",minItems:5,maxItems:5,items:{type:"object",additionalProperties:false,properties:fields,required:Object.keys(fields)}},edges:{type:"array",minItems:6,maxItems:6,items:edge}},required:["nodes","edges"]};
export const systemInstruction="Show three ordered decisions that must all continue before reaching one completion, while every alternative joins one common stop. Useful for intake checks, programme eligibility or hiring qualification. nodes contains exactly five records: three kind decision records in their supplied evaluation order, one complete and one halt, each with exact internal id up to 24 and displayed title up to 28. edges contains exactly six supplied directed relations: each decision to its next decision or, for the third, completion; and each decision to the common halt. Every edge has exact from/to references and answer label up to 18. Each decision's two answers are distinct after case-insensitive whitespace normalization. Preserve wording, exact IDs and question order; terminal records and edges may be interleaved without changing roles. Never infer answers, outcomes, pass rates, priorities or retries. Dimensions are schematic. "+presentationInstruction("that names the sequential checks");
export function validate(value){
 requireKnownFields(value,"parameters",responseSchema.properties);
 const nodes=requireList(value.nodes,"nodes",{min:5,max:5}).map((node,index)=>{const field=`nodes[${index}]`;requireKnownFields(node,field,fields);return{id:requiredExactText(node.id,`${field}.id`,{max:24}),kind:requireChoice(node.kind,`${field}.kind`,["decision","complete","halt"]),title:requiredText(node.title,`${field}.title`,{max:28})};});
 const ids=nodeIds(nodes),questions=nodes.filter(node=>node.kind==='decision'),complete=nodes.filter(node=>node.kind==='complete'),halt=nodes.filter(node=>node.kind==='halt');if(questions.length!==3||complete.length!==1||halt.length!==1)throw new TypeError("The flow requires exactly three decisions, one complete and one halt terminal");
 const raw=requireList(value.edges,"edges",{min:6,max:6});raw.forEach((entry,index)=>requireKnownFields(entry,`edges[${index}]`,edge.properties));
 const edges=validEdges(raw,ids,{id:24,edgeLabel:18},{labelled:true,both:true});
 const expected=questions.flatMap((question,index)=>[[question.id,(questions[index+1]??complete[0]).id],[question.id,halt[0].id]]),actual=new Set(edges.map(entry=>JSON.stringify([entry.from,entry.to])));
 if(expected.some(pair=>!actual.has(JSON.stringify(pair))))throw new TypeError("Only the exact sequential continuation and shared halt topology is supported");
 edges.forEach((entry,index)=>requiredText(entry.label,`edges[${index}].label`,{max:18}));
 for(const question of questions){const answers=edges.filter(edge=>edge.from===question.id).map(edge=>labelComparisonKey(edge.label).replace(/\s+/g,' '));if(new Set(answers).size!==2)throw new TypeError("Each decision needs two distinct supplied answers");}
 return{...presentationText(value),nodes,edges};
}
export const options = { typography: DESIGN_STYLE_OPTIONS.typography, finish: DESIGN_STYLE_OPTIONS.finish };
export function render(parameters, { measureText, options }){const layout=layoutDecisionSpine(parameters, measureText, options);return{body:React.createElement(DecisionSpineBody,{layout}),width:layout.width,height:layout.height,text:presentationText(parameters)};}
export default{id,responseSchema,systemInstruction,options, validate,render};
