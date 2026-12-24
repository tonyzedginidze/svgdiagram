import React from "react";
import {
  englishLabels,
  DESIGN_STYLE_OPTIONS, STABLE_RESPONSE_PROPERTIES, presentationInstruction, presentationText, requireChoice, requireDistinctText, requireKnownFields, requireList, requireObject,
  requiredExactText, requiredNumber, requiredText,
} from "svgdiagram-ai/kit";
import { SECTION_KINDS, TheaterBody, layoutTheater } from "./chart-theater-raked-seat-sales.jsx";

export const id = "chart-theater-raked-seat-sales";

const LIMITS = Object.freeze({
  sections: { min: 2, max: 3 }, name: 16, unit: 8,
  classes: { min: 2, max: 4 }, label: 14, price: 100000,
  rows: { min: 6, max: 14 }, balconyRows: 4, sideSeats: 5, centerSeats: { min: 4, max: 14 }, rowSeats: 24, seats: 260,
});

export const systemInstruction = `Show how many seats of a seated venue are sold, and what they earn, as one raked auditorium seen from the stage: stalls rows rising on stepped tiers away from the stage and an optional balcony lifted behind them, with one solid seat per seat in every row. Each row's sold seats are tinted by the row's price class and unsold seats stay neutral; each section carries its sell-through, seats sold over seats and derived revenue, and the whole house its totals and price key. Use for theater, concert hall, cinema or lecture venue ticket sales, conference keynote seating, stadium stands, or any seat inventory sold row by row in priced classes.
Give unit, the currency unit of every price (1 to ${LIMITS.unit} characters, such as USD). Give sections, ${LIMITS.sections.min} to ${LIMITS.sections.max} in front-to-back order, each with a distinct name (1 to ${LIMITS.name} characters) and kind: "stalls" for a tier rising from the stage floor, or "balcony" for a lifted tier; the first section is stalls, and balcony sections come after every stalls section. Give classes, ${LIMITS.classes.min} to ${LIMITS.classes.max} price classes, highest price first, each with a distinct label (1 to ${LIMITS.label} characters) and price, the supplied face value of one seat from 0 to ${LIMITS.price}. Give rows, ${LIMITS.rows.min} to ${LIMITS.rows.max} in front-to-back order, every section's rows together and in section order, at most ${LIMITS.balconyRows} in a balcony, each with section, exactly naming its section; group, exactly naming the price class every seat of the row sells at; sideSeats, the whole number of seats in each of its two side blocks (0 to ${LIMITS.sideSeats}); centerSeats, the whole number of seats in its center block (${LIMITS.centerSeats.min} to ${LIMITS.centerSeats.max}); and activeCount, the supplied whole number of the row's seats sold. A row holds at most ${LIMITS.rowSeats} seats and the house at most ${LIMITS.seats}; every class prices at least one row. Use only supplied counts and prices; never invent, round or rescale them. Sell-through and revenue are derived from them.
${presentationInstruction("that names the venue or event and what is measured")}`;

const sectionProperties = {
  name: { type: "string", minLength: 1, maxLength: LIMITS.name, description: "Section name." },
  kind: { type: "string", enum: SECTION_KINDS, description: "stalls rises from the stage floor; balcony is a lifted tier behind every stalls section." },
};

const classProperties = {
  label: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Price class name." },
  price: { type: "number", minimum: 0, maximum: LIMITS.price, description: "Supplied face value of one seat in the unit." },
};

const rowProperties = {
  section: { type: "string", minLength: 1, maxLength: LIMITS.name, description: "Exact name of the row's section." },
  group: { type: "string", minLength: 1, maxLength: LIMITS.label, description: "Exact label of the price class every seat of the row sells at." },
  sideSeats: { type: "integer", minimum: 0, maximum: LIMITS.sideSeats, description: "Seats in each of the row's two side blocks." },
  centerSeats: { type: "integer", minimum: LIMITS.centerSeats.min, maximum: LIMITS.centerSeats.max, description: "Seats in the row's center block." },
  activeCount: { type: "integer", minimum: 0, maximum: LIMITS.rowSeats, description: "Supplied whole number of the row's seats sold." },
};

export const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    ...STABLE_RESPONSE_PROPERTIES,
    unit: { type: "string", minLength: 1, maxLength: LIMITS.unit, description: "Currency unit of every price." },
    sections: {
      type: "array", minItems: LIMITS.sections.min, maxItems: LIMITS.sections.max, description: "Seating sections in front-to-back order, stalls before balcony.",
      items: { type: "object", additionalProperties: false, properties: sectionProperties, required: Object.keys(sectionProperties) },
    },
    classes: {
      type: "array", minItems: LIMITS.classes.min, maxItems: LIMITS.classes.max, description: "Price classes, highest price first.",
      items: { type: "object", additionalProperties: false, properties: classProperties, required: Object.keys(classProperties) },
    },
    rows: {
      type: "array", minItems: LIMITS.rows.min, maxItems: LIMITS.rows.max, description: "Seat rows in front-to-back order, grouped by section in section order.",
      items: { type: "object", additionalProperties: false, properties: rowProperties, required: Object.keys(rowProperties) },
    },
  },
  required: ["unit", "sections", "classes", "rows"],
};

export const options = {
  ...Object.fromEntries(["typography", "spacing"].map((key) => [key, DESIGN_STYLE_OPTIONS[key]])),
  accent: { type: "color", label: "Seat color", optional: true },
};

function validSection(section, index) {
  const path = `sections[${index}]`;
  requireKnownFields(requireObject(section, path), path, sectionProperties);
  return { name: requiredExactText(section.name, `${path}.name`, { max: LIMITS.name }), kind: requireChoice(section.kind, `${path}.kind`, SECTION_KINDS) };
}

function validClass(priceClass, index) {
  const path = `classes[${index}]`;
  requireKnownFields(requireObject(priceClass, path), path, classProperties);
  return {
    label: requiredExactText(priceClass.label, `${path}.label`, { max: LIMITS.label }),
    price: requiredNumber(priceClass.price, `${path}.price`, { min: 0, max: LIMITS.price }),
  };
}

function validRow(row, index) {
  const path = `rows[${index}]`;
  requireKnownFields(requireObject(row, path), path, rowProperties);
  const sideSeats = requiredNumber(row.sideSeats, `${path}.sideSeats`, { min: 0, max: LIMITS.sideSeats, integer: true });
  const centerSeats = requiredNumber(row.centerSeats, `${path}.centerSeats`, { ...LIMITS.centerSeats, integer: true });
  const seats = sideSeats * 2 + centerSeats;
  if (seats > LIMITS.rowSeats) throw new TypeError(`${path} holds ${seats} seats; at most ${LIMITS.rowSeats}`);
  return {
    section: requiredExactText(row.section, `${path}.section`, { max: LIMITS.name }),
    group: requiredExactText(row.group, `${path}.group`, { max: LIMITS.label }),
    sideSeats, centerSeats,
    activeCount: requiredNumber(row.activeCount, `${path}.activeCount`, { min: 0, max: seats, integer: true }),
  };
}

export function validate(value) {
  requireKnownFields(requireObject(value, "parameters"), "parameters", responseSchema.properties);
  const unit = requiredText(value.unit, "unit", { max: LIMITS.unit });
  const sections = requireList(value.sections, "sections", { ...LIMITS.sections, noun: "sections" }).map(validSection);
  requireDistinctText(sections.map((section) => section.name), "section names");
  if (sections[0].kind !== "stalls") throw new TypeError("sections[0] must be a stalls section");
  sections.forEach((section, index) => {
    if (section.kind === "stalls" && sections[index - 1]?.kind === "balcony") throw new TypeError(`sections[${index}] is stalls behind a balcony; balcony sections come after every stalls section`);
  });
  const classes = requireList(value.classes, "classes", { ...LIMITS.classes, noun: "classes" }).map(validClass);
  requireDistinctText(classes.map((priceClass) => priceClass.label), "class labels");
  const rows = requireList(value.rows, "rows", { ...LIMITS.rows, noun: "rows" }).map(validRow);
  const order = sections.map((section) => section.name);
  let current = 0;
  rows.forEach((row, index) => {
    const at = order.indexOf(row.section);
    if (at < 0) throw new TypeError(`rows[${index}].section must exactly name a supplied section`);
    if (at < current) throw new TypeError(`rows[${index}] is in ${row.section} after a row of ${order[current]}; give every section's rows together in section order`);
    current = at;
    if (!classes.some((priceClass) => priceClass.label === row.group)) throw new TypeError(`rows[${index}].group must exactly name a supplied class`);
  });
  sections.forEach((section) => {
    const own = rows.filter((row) => row.section === section.name);
    if (!own.length) throw new TypeError(`Section ${section.name} needs at least one row`);
    if (section.kind === "balcony" && own.length > LIMITS.balconyRows) throw new TypeError(`Balcony ${section.name} has ${own.length} rows; at most ${LIMITS.balconyRows}`);
  });
  classes.forEach((priceClass) => {
    if (!rows.some((row) => row.group === priceClass.label)) throw new TypeError(`Class ${priceClass.label} prices no row; every class prices at least one row`);
  });
  const seats = rows.reduce((sum, row) => sum + row.sideSeats * 2 + row.centerSeats, 0);
  if (seats > LIMITS.seats) throw new TypeError(`rows hold ${seats} seats in all; at most ${LIMITS.seats}`);
  return { ...presentationText(value), unit, sections, classes, rows };
}

export function render(parameters, { measureText, options, theme, label: localize = englishLabels }) {
  const layout = layoutTheater(parameters, measureText, options, theme, localize);
  return { body: React.createElement(TheaterBody, { layout, options }), width: layout.width, height: layout.height, text: presentationText(parameters) };
}

export default { id, systemInstruction, responseSchema, options, validate, render };
