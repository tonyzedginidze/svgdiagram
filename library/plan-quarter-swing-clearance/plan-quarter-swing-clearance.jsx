import React from "react";
import {
  englishLabels,
  Connector, Marker, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, evenCeil, mixHex, roundCoordinate, scopedId,
  readableInk, seriesColors, styleText, useTheme, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const PLAN = Object.freeze({ maxWidth: 315, maxHeight: 233, pad: 19, separation: 48, wall: 7 });
const LETTERS = "ABC";

export function layoutQuarterSwingClearance({ unit, roomWidth, roomDepth, swingLength, beforeLabel, afterLabel, obstacles, placements }, measureText, options, localize = englishLabels) {
  const fit = (value, style = TYPE_SCALE.small, maxWidth = 310) => wrapLines(value, { measureText, style, maxWidth, wordCap: maxWidth + 30 });
  const scale = Math.min(PLAN.maxWidth / roomWidth, PLAN.maxHeight / roomDepth);
  const width = roundCoordinate(roomWidth * scale), depth = roundCoordinate(roomDepth * scale), reach = roundCoordinate(swingLength * scale);
  const format = amountFormatter([roomWidth, roomDepth, swingLength], undefined, localize.language);
  const fmt = (value) => format(value) + " " + unit;
  const obstaclesById = new Map(obstacles.map((obstacle, index) => [obstacle.id, { ...obstacle, index }]));
  const square = swingLength ** 2;
  const scene = (name) => {
    const marks = placements.filter(({ layout }) => name === layout).map(({ x, y, obstacleId }) => {
      const obstacle = obstaclesById.get(obstacleId);
      const distance = x ** 2 + y ** 2;
      const state = distance < square ? "Overlap" : distance === square ? "Touches" : "Clear";
      const left = roundCoordinate(x * scale), top = roundCoordinate((roomDepth - y - obstacle.depth) * scale);
      const right = roundCoordinate((x + obstacle.width) * scale), bottom = roundCoordinate((roomDepth - y) * scale);
      const rect = { x: left, y: top, width: roundCoordinate(right - left), height: roundCoordinate(bottom - top) };
      return { ...rect, state, distance, index: obstacle.index, badge: fit(LETTERS[obstacle.index], TYPE_SCALE.smallStrong) };
    }).sort((a, b) => a.index - b.index);
    const blocked = marks.filter(({ state }) => state !== "Clear").length;
    const nearest = marks.reduce((best, mark) => mark.distance < best.distance ? mark : best);
    const distance = Math.sqrt(nearest.distance);
    const from = [nearest.x, nearest.y + nearest.height];
    const arc = distance > 0 ? [from[0] * swingLength / distance, depth - (depth - from[1]) * swingLength / distance] : null;
    const exactMargin = Math.abs(distance - swingLength);
    const margin = Number(exactMargin.toFixed(1));
    const clearance = nearest.state === "Touches" ? localize("Nearest corner touches the sweep")
      : localize(nearest.state === "Overlap" ? "Nearest corner {0} inside the sweep" : "Nearest corner {0} past the sweep", [margin ? localize(margin === exactMargin ? "{0}" : "about {0}", [fmt(margin)]) : localize("under {0}", [fmt(0.1)])]);
    return {
      marks, blocked, name: fit(name, TYPE_SCALE.bodyStrong),
      result: fit(blocked ? localize(blocked === 1 ? "{0} obstruction" : "{0} obstructions", [blocked]) : localize("Sweep clear of supplied obstacles"), TYPE_SCALE.smallStrong),
      clearance: fit(clearance), ruler: arc && nearest.state !== "Touches" ? [arc, from] : null,
    };
  };
  const panels = [scene(beforeLabel), scene(afterLabel)];
  const summary = wrapTitleBlock({
    eyebrow: localize("Obstacles in contact with the sweep"),
    title: localize("{0} to {1}", [panels[0].blocked, panels[1].blocked]),
    description: localize("{0} panel reach · same hinge and floor in both plans", [fmt(swingLength)]),
  }, { measureText, style: styleText(options), maxWidth: 430, wordCap: 467 });
  const rowStart = summary.height + 26;
  const top = rowStart + Math.max(...panels.map(({ name }) => name.height)) + 25;
  const legend = [fit(localize("Door sweep")), fit(localize("Overlap with an obstacle")), fit(localize("Closed and open positions"))];
  const foot = fit(localize("Quarter-turn plan · excludes panel thickness and installation tolerances"), TYPE_SCALE.small, 660);
  const diagramWidth = Math.max(width + PLAN.wall + 15, ...panels.map(({ name, result, clearance }) => Math.max(name.width, result.width, clearance.width) + 17));
  const bX = PLAN.pad + diagramWidth + PLAN.separation;
  const texts = obstacles.map(({ label, width, depth }, index) => fit(LETTERS[index] + "  " + label + " · " + format(width) + " × " + fmt(depth)));
  const headerWidth = panels.map(({ name }) => name.width / 2);
  const x1 = Math.max(PLAN.pad + diagramWidth / 2, PLAN.pad + Math.max(...texts.map(({ width }) => width)) + Math.max(80, headerWidth[0] + 16));
  const x2 = Math.max(x1 + Math.max(128, headerWidth[0] + headerWidth[1] + 16), bX + diagramWidth / 2);
  const ledgerTop = top + depth + Math.max(65, ...panels.map(({ result, clearance }) => result.height + clearance.height + 36));
  let tail = ledgerTop + Math.max(29, ...panels.map(({ name }) => name.height + 12));
  const rows = texts.map((label, index) => {
    const states = panels.map(({ marks }) => fit(localize(marks[index].state), TYPE_SCALE.smallStrong));
    const height = Math.max(25, label.height + 8, ...states.map(({ height }) => height + 8));
    const row = { label, index, states, y: tail, height };
    tail += height;
    return row;
  });
  return {
    width: evenCeil(Math.max(bX + diagramWidth + PLAN.pad, x2 + Math.max(80, headerWidth[1] + PLAN.pad),
      Math.max(foot.width, summary.width, legend.reduce((sum, { width }) => sum + width + 33, 0)) + 2 * PLAN.pad)),
    height: evenCeil(tail + 27 + foot.height),
    top, depth, floorWidth: width, reach, panels, summary, rowStart, legend, rows, x1, x2, bX, ledgerTop, tail, foot,
    sweep: `M0 ${depth}H${reach}A${reach} ${reach} 0 0 0 0 ${depth - reach}Z`,
  };
}

export function QuarterSwingClearanceBody({ layout }) {
  const theme = useTheme();
  const { colors } = theme;
  const { top, depth, floorWidth, reach, panels, summary, rowStart, legend, rows, x1, x2, bX, ledgerTop, tail, foot, sweep } = layout;
  const [ink, obstruction] = seriesColors(2, { palette: colors.palette, theme });
  const obstructionText = readableInk(obstruction, colors.contrast, theme.grounds[0].background);
  const clip = scopedId("door-sweep-shape", [floorWidth, depth, reach]);
  const hatch = scopedId("door-sweep-intersection", [obstruction, colors.surface]);
  const neutral = mixHex(colors.muted, colors.surface, 0.78);
  return <g>
    <defs>
      <clipPath id={clip}><path d={sweep} /></clipPath>
      <pattern id={hatch} width={7} height={7} patternUnits="userSpaceOnUse">
        <rect width={7} height={7} fill={mixHex(obstruction, colors.surface, 0.68)} />
        <path d="M-1 1L1 -1M-1 8L8 -1M6 8L8 6" fill="none" stroke={obstruction} strokeWidth={0.9} />
      </pattern>
    </defs>
    <TitleBlock titleBlock={summary} x={PLAN.pad} y={0} />
    {panels.map(({ marks, blocked, name, result, clearance, ruler }, i) => {
      const offset = i ? bX : PLAN.pad;
      return <g key={i}>
        <TextLines x={offset} y={rowStart} textLines={name} textColor={colors.strong} />
        <g transform={`translate(${offset} ${top})`}>
          <path d={`M0 ${depth}H${floorWidth}L${floorWidth + PLAN.wall} ${depth - 5}V${depth + 5}L${floorWidth} ${depth + 10}H0Z`} fill={neutral} />
          <path d={`M${floorWidth} 0L${floorWidth + PLAN.wall} -5V${depth + 5}L${floorWidth} ${depth + 10}Z`} fill={mixHex(neutral, colors.muted, 0.22)} />
          <rect x={0} y={0} width={floorWidth} height={depth} fill={mixHex(neutral, colors.surface, 0.68)} stroke={colors.line} strokeWidth={1} />
          {[0.25, 0.5, 0.75].map((part) => <g key={part}>
            <Connector x1={floorWidth * part} x2={floorWidth * part} y1={0} y2={depth} lineWidth={1} lineOpacity={0.38} />
            <Connector x1={0} x2={floorWidth} y1={depth * part} y2={depth * part} lineWidth={1} lineOpacity={0.38} />
          </g>)}
          <path d={sweep} fill={ink} fillOpacity={0.17} stroke={ink} strokeWidth={1.35} />
          <Connector x1={0} x2={reach} y1={depth} y2={depth} color={ink} lineWidth={3} cap="butt" />
          <Connector x1={0} x2={0} y1={depth} y2={depth - reach} color={ink} lineWidth={3} cap="butt" />
          <Marker x={0} y={depth} size="sm" color={ink} />
          {marks.map(({ x, y, width, height, state, index, badge }) => <g key={index}>
            <rect x={x} y={y} width={width} height={height} fill={colors.surface} fillOpacity={0.68} stroke={colors.muted} strokeWidth={1.1} />
            {state === "Overlap" && <rect x={x} y={y} width={width} height={height} fill={`url(#${hatch})`} clipPath={`url(#${clip})`} />}
            {state === "Touches" && <Marker x={x} y={y + height} size="sm" color={obstruction} />}
            {width >= badge.width + 10 && height >= badge.height + 6 &&
              <TextLines x={x + width / 2} y={y + (height - badge.height) / 2} textLines={badge} anchor="middle" textColor={colors.strong} />}
          </g>)}
          {ruler && <g>
            <Connector x1={ruler[0][0]} y1={ruler[0][1]} x2={ruler[1][0]} y2={ruler[1][1]}
              color={blocked ? obstruction : ink} lineWidth={1.25} dash="dotted" />
            {ruler.map(([x, y], index) => <circle key={index} cx={x} cy={y} r={2.1} fill={blocked ? obstruction : ink}
              stroke={colors.surface} strokeWidth={0.65} />)}
          </g>}
        </g>
        <TextLines x={offset} y={top + depth + 23} textLines={result} textColor={blocked ? obstructionText : colors.strong} />
        <TextLines x={offset} y={top + depth + 23 + result.height + 3} textLines={clearance} textColor={colors.muted} />
      </g>;
    })}
    <Connector x1={PLAN.pad} x2={layout.width - PLAN.pad} y1={ledgerTop - 4} y2={ledgerTop - 4} lineWidth={1} />
    {panels.map(({ name }, index) => <TextLines key={index} x={index ? x2 : x1} y={ledgerTop + 4} textLines={name} anchor="middle" textColor={colors.muted} />)}
    {rows.map(({ label, index, states, y, height }) => {
      return <g key={index}>
        <TextLines x={PLAN.pad} y={y} textLines={label} textColor={colors.strong} />
        {states.map((state, column) => <TextLines key={column} x={column ? x2 : x1} y={y} textLines={state}
          anchor="middle" textColor={panels[column].marks[index].state !== "Clear" ? obstructionText : colors.muted} />)}
        <Connector x1={PLAN.pad} x2={layout.width - PLAN.pad} y1={y + height - 5} y2={y + height - 5} lineWidth={1} lineOpacity={0.54} />
      </g>;
    })}
    {legend.map((label, i) => {
      const x = PLAN.pad + legend.slice(0, i).reduce((sum, key) => sum + key.width + 33, 0);
      return <g key={i}>
        {i === 2 ? <Connector x1={x} x2={x + 12} y1={tail + 7} y2={tail + 7} color={ink} lineWidth={2} />
          : <rect x={x} y={tail + 3} width={12} height={9} fill={i ? `url(#${hatch})` : ink} fillOpacity={i ? 1 : 0.24} />}
        <TextLines x={x + 17} y={tail} textLines={label} textColor={colors.muted} />
      </g>;
    })}
    <TextLines x={PLAN.pad} y={tail + 25} textLines={foot} textColor={colors.muted} />
  </g>;
}
