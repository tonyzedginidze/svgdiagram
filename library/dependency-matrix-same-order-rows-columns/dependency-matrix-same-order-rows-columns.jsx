import React from "react";
import { layoutTextTable, TextTable } from "svgdiagram-ai/kit";
export function layoutDependencyMatrix({ nodes, edges }, measureText, options) {
  return layoutTextTable(
    {
      columns: ["Depends on", ...nodes],
      rows: nodes.map((from, i) => [
        from,
        ...nodes.map((to, j) => ({
          text:
            i === j
              ? "Self"
              : edges.some((e) => e.from === from && e.to === to)
                ? "X"
                : "-",
          muted: i === j || !edges.some((e) => e.from === from && e.to === to),
        })),
      ]),
      note: "X: row depends on column. -: no supplied dependency. Self: diagonal excluded. Both axes follow the same supplied order.",
    },
    measureText,
    options,
  );
}
export function DependencyMatrixBody({ layout }) {
  return <TextTable layout={layout} />;
}
