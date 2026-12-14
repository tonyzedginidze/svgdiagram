function styleChoices(schema = {}) {
  return Object.fromEntries(Object.entries(schema).flatMap(([name, spec]) => {
    let values;
    if (spec.type === "choice") values = spec.choices;
    if (spec.type === "boolean") values = [false, true];
    if (spec.type === "number") {
      const last = spec.min + Math.floor((spec.max - spec.min) / spec.step) * spec.step;
      const middle = spec.min + Math.floor((last - spec.min) / spec.step / 2) * spec.step;
      values = [spec.default, spec.min, middle, last, ...(spec.literals || [])].filter((value) => value !== undefined);
    }
    return values ? [[name, { label: spec.label, values: [...new Set(values.map((value) => typeof value === "number" ? Number(value.toFixed(8)) : value))] }]] : [];
  }));
}

export function styleResponseSchema(schema = {}, { includeColors = false } = {}) {
  const choices = styleChoices(schema);
  return {
    type: "object",
    properties: { ...Object.fromEntries(Object.entries(schema).filter(([, spec]) => includeColors && ["color", "colors"].includes(spec.type)).map(([name, spec]) => [name, spec.type === "color" ? { type: "string", pattern: "^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$", description: spec.label } : { type: "array", minItems: spec.count || spec.min, maxItems: spec.count || spec.max, items: { type: "string", pattern: "^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$" }, description: spec.label }])), ...Object.fromEntries(Object.entries(choices).map(([name, { label, values }]) => [name, {
      type: typeof values[0] === "boolean" ? "boolean" : typeof values[0] === "number" && values.every((value) => typeof value === "number") ? "number" : undefined,
      enum: values,
      description: label,
    }])) },
    required: [...Object.keys(choices), ...Object.entries(schema).filter(([, spec]) => includeColors && ["color", "colors"].includes(spec.type)).map(([name]) => name)],
    additionalProperties: false,
  };
}
