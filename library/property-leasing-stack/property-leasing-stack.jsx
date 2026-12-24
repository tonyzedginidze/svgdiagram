import React from "react";
import {
  englishLabels,
  Connector, TextLines, TYPE_SCALE, amountFormatter, evenCeil, measureLines, mixHex, seriesColors,
  styleText, sumAmounts, useTheme, valuePosition,
} from "svgdiagram-ai/kit";

const FLOOR = Object.freeze({ pitch: 39, depth: 9, face: 228, height: 31 });

export function floorAvailableArea(area, leases) {
  return sumAmounts([area, ...leases.map(({ area }) => -area)]);
}

export function layoutPropertyLeasingStack({ floors: sourceFloors, leases: sourceLeases }, measureText, options, localize = englishLabels) {
  const line = (text, style = TYPE_SCALE.smallStrong) => measureLines([String(text)], { measureText, style });
  const format = amountFormatter([...sourceFloors, ...sourceLeases].map(({ area }) => area), undefined, localize.language);
  const leases = sourceLeases.map((lease, i) => ({
    ...lease, i, code: line(String.fromCharCode(65 + i)), name: line(lease.label), year: line(lease.expiryYear, TYPE_SCALE.small),
    areaText: line(format(lease.area), TYPE_SCALE.small), floorText: line(lease.floor, TYPE_SCALE.small),
  }));
  const total = sumAmounts(sourceFloors.map(({ area }) => area));
  const occupied = sumAmounts([0, ...leases.map(({ area }) => area)]);
  const vacancy = sumAmounts([...sourceFloors.map(({ area }) => area), ...leases.map(({ area }) => -area)]);
  const rounded = Number((occupied / total * 100).toFixed(1));
  const shareText = rounded === 0 && occupied > 0 ? localize("Under 0.1%") : rounded === 100 && vacancy > 0 ? localize("Over 99.9%") : format(rounded) + localize.percent;
  const occupancy = line(localize("{0} leased", [shareText]), styleText(options).title);
  const vacant = line(localize("{0} m² vacant", [format(vacancy)]));
  const floors = sourceFloors.map(({ label, area }) => {
    const tenants = leases.filter(({ floor }) => floor === label);
    return { label, area, name: line(label, TYPE_SCALE.small), tenants, available: floorAvailableArea(area, tenants) };
  });
  const left = Math.max(...floors.map(({ name }) => name.width)) + 13;
  const face = Math.max(FLOOR.face, occupancy.width + vacant.width + 23);
  const register = left + face + 37, base = 50 + floors.length * FLOOR.pitch;
  const headers = [localize("Rent roll"), localize("Floor"), "m²", localize("Expiry")].map((label) => line(label));
  const widths = headers.map(({ width }, i) => Math.max(width,
    ...leases.map(({ name, floorText, areaText, year }) => [name.width + 23, floorText.width, areaText.width, year.width][i])));
  const columns = widths.map((width, i) => register + (i ? sumAmounts(widths.slice(0, i + 1)) + i * 16 : 0));
  return {
    floors, leases, occupancy, vacant, left, register, face, base, headers, columns, maxArea: Math.max(...floors.map(({ area }) => area)),
    width: evenCeil(columns.at(-1) + 4), height: evenCeil(Math.max(base + 42, 32 + leases.length * 24)),
    available: line(localize("Available space"), TYPE_SCALE.small), empty: line(localize("No leases"), TYPE_SCALE.small),
  };
}

export function PropertyLeasingStackBody({ layout }) {
  const theme = useTheme(), { colors } = theme;
  const { floors, leases, maxArea, left, register, width, height, base, face, columns, headers } = layout;
  const inks = seriesColors(leases.length, { palette: colors.palette, theme });
  return <g>
    <TextLines x={left} y={0} textLines={layout.occupancy} />
    <TextLines x={left + face} y={2} anchor="end" textLines={layout.vacant} />
    {floors.map(({ label, area, name, tenants, available }, i) => {
      const w = face * valuePosition(area, 0, maxArea), x = left + (face - w) / 2, y = base - i * FLOOR.pitch;
      const vacantWidth = face * valuePosition(available, 0, maxArea);
      const occupiedEnd = sumAmounts([x, w, -vacantWidth]);
      const startOf = (index) => x + face * valuePosition(sumAmounts([0, ...tenants.slice(0, index).map(({ area }) => area)]), 0, maxArea);
      return <g key={label}>
        <TextLines x={left - 8} y={y - 25} anchor="end" textLines={name} />
        <path d={`M${x} ${y - 32}l${FLOOR.depth} -6h${w}l-${FLOOR.depth} 6Z`} fill={colors.soft} stroke={colors.edge} strokeWidth={0.7} />
        <path d={`M${x + w} ${y - 32}l${FLOOR.depth} -6v34l-${FLOOR.depth} 6Z`} fill={colors.edge} />
        {tenants.map(({ label, i: index, code }, j) => {
          const start = startOf(j), end = j === tenants.length - 1 ? occupiedEnd : startOf(j + 1);
          const span = Math.max(0, end - start);
          const pigment = inks[index];
          return <g key={label}>
            <rect x={start} y={y - 32} width={span} height={FLOOR.height} fill={mixHex(pigment, colors.surface, 0.74)} />
            {Array.from({ length: Math.floor(span / 16) }, (_, k) =>
              <path key={k} d={`M${start + (k + 0.5) * span / Math.floor(span / 16)} ${y - 31}v29`} stroke={mixHex(pigment, colors.surface, 0.55)} strokeWidth={0.8} />)}
            {span >= 21 && <g>
              <circle cx={start + span / 2} cy={y - 17} r={8} fill={colors.surface} />
              <TextLines x={start + span / 2} y={y - 17 - code.height / 2} textLines={code} anchor="middle" />
            </g>}
          </g>;
        })}
        {vacantWidth > 0 && <g>
          <rect x={occupiedEnd} y={y - 32} width={vacantWidth} height={FLOOR.height} fill={colors.soft} />
          {Array.from({ length: Math.floor(vacantWidth / 7) }, (_, j) => {
            const offset = j * 7, rise = Math.min(13, vacantWidth - offset);
            return <path key={j} d={`M${occupiedEnd + offset} ${y - 3}l${rise} -${rise}`} stroke={colors.edge} strokeWidth={1} />;
          })}
        </g>}
        <path d={`M${x - 2} ${y}h${w + 4}l${FLOOR.depth} -6v3l-${FLOOR.depth} 6h-${w + 4}Z`} fill={colors.strong} />
      </g>;
    })}
    <Connector x1={left - 4} x2={left + face + 15} y1={base + 8} y2={base + 8} lineWidth={1} />
    <path d={`M${left} ${base + 27}l9 -9m-2 9l9 -9`} stroke={colors.edge} strokeWidth={1.4} />
    <TextLines x={left + 23} y={base + 16} textLines={layout.available} />
    <Connector x1={register - 11} x2={register - 11} y1={2} y2={height - 4} lineWidth={1} />
    {headers.map((header, i) => <TextLines key={i} x={columns[i]} y={2} textLines={header} anchor={i ? "end" : "start"} />)}
    {!leases.length && <TextLines x={register} y={32} textLines={layout.empty} textColor={colors.muted} />}
    {leases.map(({ label, name, code, floorText, areaText, year, i }) => {
      const y = 32 + i * 24;
      return <g key={label}>
        <circle cx={register + 8} cy={y + 6} r={8} fill={mixHex(inks[i], colors.surface, 0.74)} />
        <TextLines x={register + 8} y={y + 6 - code.height / 2} textLines={code} anchor="middle" />
        <TextLines x={register + 23} y={y} textLines={name} />
        {[floorText, areaText, year].map((textLines, j) => <TextLines key={j} x={columns[j + 1]} y={y} textLines={textLines} anchor="end" />)}
        <Connector x1={register} x2={width - 1} y1={y + 18} y2={y + 18} lineWidth={1} />
      </g>;
    })}
  </g>;
}
