import React from "react";
import {
  Connector,
  StyleShape,
  StyleCard,
  TextLines,
  TitleBlock,
  TYPE_SCALE,
  wrapLines,
  wrapTitleBlock,
  styleText,
  styleGeometry,
  useTheme,
} from "svgdiagram-ai/kit";

// Measured dimensions for this composition.
const ZOOM = Object.freeze({
  padding: 24,
  overview: 180,
  detail: 340,
  bridge: 110,
  gap: 18,
});
export function layout(p, measureText, options) {
  const style = styleText(options),
    heading = wrapTitleBlock(
      { title: p.itemLabel },
      { maxWidth: 180, wordCap: 300, measureText, style },
    ),
    sections = p.sections.map((s) => ({
      ...s,
      text: wrapTitleBlock(s, {
        maxWidth: 150,
        wordCap: 280,
        measureText,
        style,
      }),
    })),
    selected = sections.find((s) => s.id === p.selectedId),
    detailHeading = wrapTitleBlock(
      { eyebrow: p.selectedLabel, title: selected.title },
      { maxWidth: 300, wordCap: 360, measureText, style },
    ),
    entries = p.entries.map((e) =>
      wrapTitleBlock(e, { maxWidth: 300, wordCap: 360, measureText, style }),
    ),
    overview = Math.max(
      180,
      heading.width,
      ...sections.map((s) => s.text.width + 32),
    ),
    detail = Math.max(
      340,
      detailHeading.width + 40,
      ...entries.map((b) => b.width + 40),
    ),
    rowH = Math.max(56, ...sections.map((s) => s.text.height + 24)),
    top = 24 + heading.height + 20,
    overviewH = sections.length * rowH,
    detailH =
      detailHeading.height +
      36 +
      entries.reduce((a, b) => a + b.height + 28, 0) +
      12,
    width = 48 + overview + ZOOM.bridge + detail,
    note = wrapLines(p.relation, {
      maxWidth: width - 48,
      wordCap: 400,
      measureText,
      style: TYPE_SCALE.small,
    });
  return {
    heading,
    sections,
    selected,
    detailHeading,
    entries,
    overview,
    detail,
    rowH,
    top,
    overviewH,
    detailH,
    note,
    width,
    height: top + Math.max(overviewH, detailH) + note.height + 48,
  };
}
export function Body({ layout: l, parameters: p, options }) {
  const t = useTheme(),
    c = options.accent || t.colors.accent,
    detailX = 24 + l.overview + ZOOM.bridge,
    selectedY =
      l.top + l.sections.findIndex((s) => s.id === p.selectedId) * l.rowH,
    treatment = styleGeometry(options),
    quiet = {
      ...treatment,
      options: {
        ...options,
        cardFill: "tinted",
        shadow: "none",
        borderWeight: "none",
      },
    };
  return (
    <g>
      <TitleBlock titleBlock={l.heading} x={24} y={24} />
      <StyleShape
        points={[
          [24 + l.overview, selectedY],
          [detailX, l.top],
          [detailX, l.top + l.detailH],
          [24 + l.overview, selectedY + l.rowH],
        ]}
        color={c}
        treatment={quiet}
      />
      <Connector x1={24 + l.overview} y1={selectedY} x2={detailX} y2={l.top} />
      <Connector
        x1={24 + l.overview}
        y1={selectedY + l.rowH}
        x2={detailX}
        y2={l.top + l.detailH}
      />
      {l.sections.map((s, i) => (
        <StyleCard
          key={s.id}
          x={24}
          y={l.top + i * l.rowH}
          width={l.overview}
          height={l.rowH - 4}
          color={c}
          treatment={s.id === p.selectedId ? quiet : treatment}
        >
          <TitleBlock
            titleBlock={s.text}
            x={40}
            y={l.top + i * l.rowH + (l.rowH - 4 - s.text.height) / 2}
          />
        </StyleCard>
      ))}
      <StyleCard
        x={detailX}
        y={l.top}
        width={l.detail}
        height={l.detailH}
        color={c}
        treatment={treatment}
      >
        <TitleBlock
          titleBlock={l.detailHeading}
          x={detailX + 20}
          y={l.top + 20}
        />
        {l.entries.map((b, i) => {
          const y =
            l.top +
            l.detailHeading.height +
            44 +
            l.entries.slice(0, i).reduce((a, z) => a + z.height + 28, 0);
          return (
            <g key={i}>
              {i ? (
                <Connector
                  x1={detailX + 20}
                  y1={y - 14}
                  x2={detailX + l.detail - 20}
                  y2={y - 14}
                />
              ) : null}
              <TitleBlock titleBlock={b} x={detailX + 20} y={y} />
            </g>
          );
        })}
      </StyleCard>
      <TextLines
        textLines={l.note}
        x={l.width / 2}
        y={l.height - l.note.height - 24}
        anchor="middle"
        textColor={t.colors.muted}
      />
    </g>
  );
}
