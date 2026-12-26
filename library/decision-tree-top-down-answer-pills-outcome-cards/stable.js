import React from "react";
import {
  DESIGN_STYLE_OPTIONS, LINE_STYLE_OPTIONS, NODE_ID_PROPERTIES, STABLE_RESPONSE_PROPERTIES, labelComparisonKey, optionalText, presentationInstruction, presentationText, requireChoice,
  requireAllOrNone, requireObject, requiredIcon, requiredText, validHierarchy,
} from "svgdiagram-ai/kit";
import { DecisionTreeBody, layoutDecisionTree } from "./decision-tree-top-down-answer-pills-outcome-cards.jsx";

export const id = "decision-tree-top-down-answer-pills-outcome-cards";

export const NODE_KINDS = Object.freeze(["question", "outcome"]);
const LIMITS = Object.freeze({
  min: 3, max: 10, levels: 4, maxChildren: [3, 3, 3, 0], answers: [2, 3], questions: 4, outcomes: 6,
  title: 56, description: 72, answer: 16,
});

export const systemInstruction = `Show a decision tree read from the top: a first question, an answer on every branch (such as Yes and No, or Under 10 and 10 or more), follow-up questions where needed, and an outcome at the end of every path, such as which plan to choose, whether to approve a request, how to triage a support ticket, or which tool fits a job.
List three to ten nodes, each followed by its own children, starting with the first question. Give every node a short unique id (such as q1, q2, approve), a kind (question or outcome), and a title: a short question ending in a question mark, or the outcome in a few words. Except the first question, give every node the id of the question it answers as parent and a short answer label for its branch (one to three words). Every question has two or three answers with different labels; outcomes have none. Use at most four questions, at most six outcomes, and at most four levels. Give every outcome a description or omit descriptions from every outcome. Never invent numeric thresholds, dates, prices, durations, or amounts; use only supplied facts for them. Give every outcome one Tabler icon id (such as tabler:circle-check, tabler:circle-x, tabler:clock, tabler:rocket, tabler:mail, tabler:user-check) and an optional one-sentence description of what happens; questions have neither. When an outcome is a named product, company, or technology, use its logo from thesvg-color, taking the -light variant when the logo has -light and -dark variants (such as thesvg-color:postgresql, thesvg-color:mongodb-light, thesvg-color:github-light).
${presentationInstruction("that names the decision")}`;

export const responseSchema = {
  type: "object",
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    nodes: {
      type: "array",
      minItems: LIMITS.min,
      maxItems: LIMITS.max,
      items: {
        type: "object",
        properties: {
          ...NODE_ID_PROPERTIES,
          answer: { type: "string", maxLength: LIMITS.answer },
          kind: { type: "string", enum: NODE_KINDS },
          title: { type: "string", maxLength: LIMITS.title },
          description: { type: "string", maxLength: LIMITS.description },
          icon: { type: "string", maxLength: 64 },
        },
        required: ["id", "kind", "title"],
      },
    },
  },
  required: ["nodes"],
};

export const options = { ...DESIGN_STYLE_OPTIONS, ...LINE_STYLE_OPTIONS, accent: { type: "color", label: "Accent", optional: true } };

function validNode(node, field) {
  requireChoice(node.kind, `${field}.kind`, NODE_KINDS);
  const answer = optionalText(node.answer, `${field}.answer`, { max: LIMITS.answer });
  const title = requiredText(node.title, `${field}.title`, { max: LIMITS.title });
  if (node.kind === "question") {
    if (node.icon !== undefined || node.description !== undefined) throw new TypeError(`${field}: questions have no icon or description`);
    return { ...(answer !== undefined && { answer }), kind: node.kind, title };
  }
  const description = optionalText(node.description, `${field}.description`, { max: LIMITS.description });
  return { ...(answer !== undefined && { answer }), kind: node.kind, title, ...(description !== undefined && { description }), icon: requiredIcon(node.icon, `${field}.icon`) };
}

function checkBranches(nodes) {
  const root = nodes.find((node) => node.parent === undefined);
  if (root.kind !== "question") throw new TypeError("nodes: the first node (the root) must be a question");
  if (root.answer !== undefined) throw new TypeError(`nodes: ${root.id} is the first question and answers nothing, so leave its answer out`);
  for (const node of nodes) {
    const children = nodes.filter((child) => child.parent === node.id);
    if (node.kind === "outcome" && children.length) throw new TypeError(`nodes: ${node.id} is an outcome, so nothing can answer it; make it a question`);
    const [min, max] = LIMITS.answers;
    if (node.kind === "question" && (children.length < min || children.length > max)) {
      throw new TypeError(`nodes: the question ${node.id} needs ${min}–${max} answers; it has ${children.length}`);
    }
    if (children.some((child) => child.answer === undefined)) throw new TypeError(`nodes: every answer to ${node.id} needs an answer label`);
    if (new Set(children.map((child) => labelComparisonKey(child.answer.trim()))).size !== children.length) throw new TypeError(`nodes: the answers to ${node.id} need different labels`);
  }
  const count = (kind) => nodes.filter((node) => node.kind === kind).length;
  if (count("question") > LIMITS.questions) throw new TypeError(`nodes: use at most ${LIMITS.questions} questions`);
  if (count("outcome") > LIMITS.outcomes) throw new TypeError(`nodes: use at most ${LIMITS.outcomes} outcomes`);
}

export function validate(value) {
  requireObject(value, "parameters");
  const nodes = validHierarchy(value.nodes, { ...LIMITS, noun: "nodes", validNode });
  checkBranches(nodes);
  requireAllOrNone(nodes.filter(node => node.kind === "outcome"), "description", "Give descriptions for every outcome or none");
  return { ...presentationText(value), nodes };
}

export function render({ title, subtext, nodes }, { measureText, options }) {
  const layout = layoutDecisionTree(nodes, measureText, options);
  return {
    body: React.createElement(DecisionTreeBody, { layout, options }),
    width: layout.width,
    height: layout.height,
    text: { title, subtext },
  };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
