import React from "react";
import {
  englishLabels,
  amountFormatter,
  boxFaces,
  castShadow,
  Connector,
  evenCeil,
  intersectParts,
  isometricProjection,
  Marker,
  markerExtent,
  rampColors,
  roundCoordinate,
  shadowFootprint,
  SolidShadow,
  styleGeometry,
  StyleSolid,
  styleText,
  Surface,
  TextFitError,
  TextLines,
  TYPE_SCALE,
  uprightFaceTransform,
  useTheme,
  valuePosition,
  wrapEyebrow,
  wrapLines,
} from "svgdiagram-ai/kit";

// The slabs run along u, one page pixel across per u unit, receding gently down the page (recede is the page drop per
// pixel across, flatter than isometric so a rising row reads level). A phase's length is its duration times the page
// scale, measured from its captions: at least minYear pixels a year and minLength over the history. Height is the phase's value
// on one zero, the largest at plotHeight; depth is the slabs' extent along v. Colors step through one hue.
const SLAB = Object.freeze({ recede: 0.42, minYear: 18, minLength: 540, plotHeight: 150, depth: 96, faintest: 0.72, deepest: 0.3 });
// The plinth under the slabs: its margin around them (at each end at least room for half the end year, at the back room
// for the tallest slab's shadow), and its front face carrying a tick and year at every phase boundary.
const PLINTH = Object.freeze({ margin: 12, tick: 6, tickGap: 3, padding: 8, yearGap: 12 });
// Each phase's caption hangs under the plinth's front edge at the middle of its slab: value over name, kept gap below
// the edge where it runs down past the caption's right side, and gap from its neighbours.
const CAPTION = Object.freeze({ maxWidth: 136, lineGap: 2, gap: 10 });
// Milestone flags: where along the slab's depth a pole stands, its lowest and step heights, the card's padding and text
// width, how far the card reaches back past its pole, and the clearance every card keeps from solids, captions and flags.
const FLAG = Object.freeze({ depthAt: 0.7, minPole: 26, poleStep: 6, maxPole: 480, paddingX: 9, paddingY: 7, labelWidth: 150, labelGap: 2, clearance: 6, hoist: 8 });
// The key in the free lower-left corner saying what a slab's height and length show.
const KEY = Object.freeze({ maxWidth: 200, rowGap: 8, lineGap: 2 });
const MARKER = "sm";

const yearOf = (text) => Number(text);
const rectangle = (x, y, width, height) => [[x, y], [x + width, y], [x + width, y + height], [x, y + height]];
const overlaps = (a, b) => intersectParts(a, b).length > 0;
const solidPolygons = (slab) => (slab.faces ? [slab.faces.top, slab.faces.left, slab.faces.right] : [slab.outline]);

// Milestones sharing a year stand on one pole: each year in order, its labels in supplied order, on the slab of the
// phase it falls in (a boundary year on the phase that starts then).
function yearGroups(milestones, phases) {
  return milestones.reduce((groups, milestone) => {
    const group = groups.find((candidate) => candidate.year === milestone.year);
    if (group) group.labels.push(milestone.label);
    else groups.push({ year: milestone.year, labels: [milestone.label] });
    return groups;
  }, []).sort((a, b) => yearOf(a.year) - yearOf(b.year)).map((group) => {
    const phase = phases.findIndex((candidate) => yearOf(group.year) < yearOf(candidate.end));
    return { ...group, phase: phase < 0 ? phases.length - 1 : phase };
  });
}

function measureFlags(groups, measureText, style, textScale) {
  return groups.map((group) => {
    const year = wrapLines(group.year, { style: TYPE_SCALE.smallStrong, maxWidth: FLAG.labelWidth * textScale, measureText });
    const labels = group.labels.map((label) => wrapLines(label, { style: style.description, maxWidth: FLAG.labelWidth * textScale, wordCap: Infinity, measureText }));
    const textHeight = year.height + labels.reduce((sum, label) => sum + FLAG.labelGap + label.height, 0);
    const width = evenCeil(Math.max(year.width, ...labels.map((label) => label.width)) + FLAG.paddingX * 2);
    return { ...group, yearText: year, labels, width, height: evenCeil(textHeight + FLAG.paddingY * 2) };
  });
}

const boxesOverlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const grown = (box, by) => ({ x: box.x - by, y: box.y - by, width: box.width + by * 2, height: box.height + by * 2 });
const boxPolygon = (box) => rectangle(box.x, box.y, box.width, box.height);

// Each flag's card flies right or left of its pole. Every assignment of sides is tried: a card that reaches over another
// flag's pole is raised after that flag, so it can always clear it (assignments where two cards reach over each other's
// poles are skipped); each card stands at the lowest pole clearing the obstacles and the cards and poles placed before
// it. The assignment with the shortest poles in total wins.
function placeFlags(flags, baseOf, obstacles) {
  const bases = flags.map(baseOf);
  const cardX = (index, side) => (side === "right" ? bases[index][0] - FLAG.hoist : bases[index][0] + FLAG.hoist - flags[index].width);
  const cardBox = (index, side, pole) => ({ x: cardX(index, side), y: bases[index][1] - pole - flags[index].height, width: flags[index].width, height: flags[index].height });
  const clearsObstacles = (box) => obstacles.every((polygon) => !overlaps(boxPolygon(grown(box, FLAG.clearance)), polygon));
  const lowest = flags.map((_, index) => Object.fromEntries(["right", "left"].map((side) => {
    let pole = FLAG.minPole;
    while (pole <= FLAG.maxPole && !clearsObstacles(cardBox(index, side, pole))) pole += FLAG.poleStep;
    return [side, pole];
  })));
  const reaches = (index, side, other) => {
    const box = grown(cardBox(index, side, 0), FLAG.clearance);
    return index !== other && bases[other][0] > box.x - 1 && bases[other][0] < box.x + box.width + 1;
  };
  let best;
  for (let mask = 0; mask < 2 ** flags.length; mask += 1) {
    const sides = flags.map((_, index) => ((mask >> index) & 1 ? "left" : "right"));
    const remaining = flags.map((_, index) => index), order = [];
    while (remaining.length) {
      const next = remaining.find((index) => remaining.every((other) => !reaches(index, sides[index], other)));
      if (next === undefined) break;
      order.push(next);
      remaining.splice(remaining.indexOf(next), 1);
    }
    if (remaining.length) continue;
    const spots = [];
    for (const index of order) {
      let pole = lowest[index][sides[index]];
      const blocked = (box, poleBox) => spots.some((spot) => boxesOverlap(grown(box, FLAG.clearance), spot.box) || boxesOverlap(grown(box, FLAG.clearance), spot.poleBox) || boxesOverlap(poleBox, spot.box));
      for (; pole <= FLAG.maxPole; pole += FLAG.poleStep) {
        const box = cardBox(index, sides[index], pole), poleBox = { x: bases[index][0] - 1, y: box.y + box.height, width: 2, height: pole };
        if (!blocked(box, poleBox) && clearsObstacles(box)) {
          spots.push({ index, box, poleBox, pole });
          break;
        }
      }
      if (pole > FLAG.maxPole) break;
    }
    if (spots.length < flags.length) continue;
    const total = spots.reduce((sum, spot) => sum + spot.pole, 0);
    if (!best || total < best.total) best = { total, spots };
  }
  if (!best) throw new TextFitError("The milestone flags cannot stand clear of each other: shorten their labels");
  return flags.map((flag, index) => {
    const { box, poleBox, pole } = best.spots.find((spot) => spot.index === index);
    return { ...flag, x: roundCoordinate(box.x), y: roundCoordinate(box.y), base: bases[index], pole, poleTop: roundCoordinate(box.y + box.height), box: boxPolygon(box), poleBox: boxPolygon(poleBox) };
  });
}

function measureCaptions(phases, format, measureText, style, textScale) {
  const wrap = (text, textStyle) => wrapLines(text, { style: textStyle, maxWidth: CAPTION.maxWidth * textScale, wordCap: Infinity, measureText });
  return phases.map((phase) => {
    const value = wrap(format(phase.value), style.title), name = wrap(phase.title, style.description);
    return { value, name, width: Math.max(value.width, name.width), height: value.height + CAPTION.lineGap + name.height };
  });
}

// Page pixels per year: room for every boundary year on the plinth and every caption beside its neighbours, at least
// minYear and minLength over the history.
function pageScale(durations, captions, boundaryYears, span) {
  const boundaries = durations.map((years, index) => ((boundaryYears[index].width + boundaryYears[index + 1].width) / 2 + PLINTH.yearGap) / years);
  const neighbours = durations.slice(1).map((years, index) => ((captions[index].width + captions[index + 1].width) / 2 + CAPTION.gap) / ((durations[index] + years) / 2));
  const scale = Math.max(SLAB.minYear, SLAB.minLength / span, ...boundaries, ...neighbours);
  return scale;
}

function measureKey(valueLabel, measureText, style, localize) {
  const rows = [[localize("Slab height"), valueLabel], [localize("Slab length"), localize("Years in the phase")]].map(([heading, text]) => {
    const eyebrow = wrapEyebrow(heading, { maxWidth: KEY.maxWidth, measureText });
    const body = wrapLines(text, { style: style.description, maxWidth: KEY.maxWidth, measureText });
    return { eyebrow, body, height: eyebrow.height + KEY.lineGap + body.height };
  });
  return { rows, width: Math.max(...rows.flatMap((row) => [row.eyebrow.width, row.body.width])), height: rows.reduce((sum, row) => sum + row.height, 0) + KEY.rowGap };
}

export function layoutValueSlabs({ valueLabel, prefix, suffix, phases, milestones }, measureText, options, localize = englishLabels) {
  const geometry = styleGeometry(options), style = styleText(options);
  const first = yearOf(phases[0].start), span = yearOf(phases.at(-1).end) - first;
  const durations = phases.map((phase) => yearOf(phase.end) - yearOf(phase.start));
  const format = amountFormatter(phases.map((phase) => phase.value), { prefix, suffix }, localize.language);
  const captions = measureCaptions(phases, format, measureText, style, geometry.textScale);
  const boundaries = [...phases.map((phase) => phase.start), phases.at(-1).end];
  const boundaryYears = boundaries.map((year) => wrapLines(year, { style: TYPE_SCALE.bodyStrong, maxWidth: SLAB.minLength, measureText }));
  const scale = pageScale(durations, captions, boundaryYears, span);
  const along = (year) => roundCoordinate((yearOf(year) - first) * scale);
  const length = along(phases.at(-1).end);
  const highest = Math.max(...phases.map((phase) => phase.value));
  const heights = phases.map((phase) => roundCoordinate(valuePosition(phase.value, 0, highest) * SLAB.plotHeight));
  const plinthHeight = evenCeil(PLINTH.tick + PLINTH.tickGap + Math.max(...boundaryYears.map((year) => year.height)) + PLINTH.padding);
  const flags = measureFlags(yearGroups(milestones, phases), measureText, style, geometry.textScale);
  const key = measureKey(valueLabel, measureText, style, localize);
  const unit = { unitX: 1, unitY: SLAB.recede, unitZ: 1 };

  const place = (project) => {
    const margin = PLINTH.margin;
    const shadowBack = Math.min(...shadowFootprint(project, [[0, 0], [1, 0], [1, SLAB.depth], [0, SLAB.depth]], Math.max(...heights)).map(([, v]) => v));
    const back = Math.max(margin, roundCoordinate(margin - shadowBack));
    const ends = { start: Math.max(margin, evenCeil(boundaryYears[0].width / 2 + PLINTH.padding)), end: Math.max(margin, evenCeil(boundaryYears.at(-1).width / 2 + PLINTH.padding)) };
    const front = SLAB.depth + margin;
    const plinth = {
      faces: boxFaces(project, [-ends.start, -back, -plinthHeight], [length + ends.start + ends.end, front + back, plinthHeight]),
      front: uprightFaceTransform(project, [0, front, 0], [1, 0]),
      ticks: boundaries.map((year, index) => ({ x: along(year), year: boundaryYears[index] })),
    };
    const slabs = phases.map((phase, index) => {
      const start = along(phase.start), size = along(phase.end) - start, height = heights[index];
      const footprint = [[start, 0], [start + size, 0], [start + size, SLAB.depth], [start, SLAB.depth]];
      const [anchorX, anchorY] = project([start + size / 2, front, -plinthHeight]);
      const caption = captions[index];
      const captionY = roundCoordinate(anchorY + (caption.width / 2) * SLAB.recede + CAPTION.gap);
      return {
        height,
        ...(height > 0 ? { faces: boxFaces(project, [start, 0, 0], [size, SLAB.depth, height]), shadow: castShadow(project, footprint, 0, height) } : { outline: footprint.map(([u, v]) => project([u, v, 0])) }),
        caption: { ...caption, x: roundCoordinate(anchorX), y: captionY, box: rectangle(anchorX - caption.width / 2, captionY, caption.width, caption.height) },
      };
    });
    const solids = [[plinth.faces.top, plinth.faces.left, plinth.faces.right], ...slabs.map(solidPolygons)].flat();
    const captionBoxes = slabs.map((slab) => slab.caption.box);
    const placed = placeFlags(flags, (flag) => project([along(flag.year), SLAB.depth * FLAG.depthAt, heights[flag.phase]]), [...solids, ...captionBoxes]);
    return { plinth, slabs, flags: placed, solids, captionBoxes };
  };

  const bounds = (draft) => {
    const reach = markerExtent(MARKER);
    const points = [
      ...draft.solids.flat(),
      ...draft.captionBoxes.flat(),
      ...draft.flags.flatMap((flag) => [...flag.box, [flag.base[0] - reach, flag.base[1] + reach], [flag.base[0] + reach, flag.base[1] + reach]]),
    ];
    return { minX: Math.min(...points.map(([x]) => x)), minY: Math.min(...points.map(([, y]) => y)), maxX: Math.max(...points.map(([x]) => x)), maxY: Math.max(...points.map(([, y]) => y)) };
  };
  const draft = place(isometricProjection({ x: 0, y: 0, ...unit }));
  const extent = bounds(draft);
  // The key sits in the lower-left corner the receding row leaves free, or below everything when a caption is there.
  const corner = rectangle(extent.minX, extent.maxY - key.height, key.width, key.height);
  const keyFits = [...draft.solids, ...draft.captionBoxes].every((polygon) => !overlaps(corner, polygon));
  const keyY = keyFits ? extent.maxY - key.height : extent.maxY + geometry.gap;
  const maxY = Math.max(extent.maxY, keyY + key.height);
  const pad = geometry.padding;
  const offset = { x: roundCoordinate(pad - extent.minX), y: roundCoordinate(pad - extent.minY) };
  return {
    width: evenCeil(extent.maxX - extent.minX + pad * 2),
    height: evenCeil(maxY - extent.minY + pad * 2),
    key: { ...key, x: pad, y: roundCoordinate(keyY + offset.y) },
    ...place(isometricProjection({ ...offset, ...unit })),
  };
}

function Flag({ flag, accent }) {
  const theme = useTheme();
  const labelY = (line) => flag.y + FLAG.paddingY + flag.yearText.height + flag.labels.slice(0, line).reduce((sum, previous) => sum + FLAG.labelGap + previous.height, 0) + FLAG.labelGap;
  return <g>
    <Connector x1={flag.base[0]} y1={flag.base[1]} x2={flag.base[0]} y2={flag.poleTop} color={theme.colors.muted} lineWidth={1} />
    <Marker x={flag.base[0]} y={flag.base[1]} size={MARKER} color={accent} />
    <Surface x={flag.x} y={flag.y} width={flag.width} height={flag.height} />
    <TextLines textLines={flag.yearText} x={flag.x + FLAG.paddingX} y={flag.y + FLAG.paddingY} textColor={theme.colors.muted} />
    {flag.labels.map((label, line) => <TextLines key={line} textLines={label} x={flag.x + FLAG.paddingX} y={labelY(line)} />)}
  </g>;
}

export function ValueSlabsBody({ layout, options }) {
  const theme = useTheme();
  const accent = options.accent ?? theme.colors.accent;
  const colors = rampColors(accent, layout.slabs.length, { faintest: SLAB.faintest, deepest: SLAB.deepest, theme });
  const paint = { ...styleGeometry(options), options: { ...options, cardFill: "solid", borderWeight: "none", shadow: "none" } };
  const { plinth, key } = layout;
  const ticks = <g transform={plinth.front}>
    {plinth.ticks.map((tick, index) => <g key={index}>
      <Connector x1={tick.x} y1={0} x2={tick.x} y2={PLINTH.tick} lineWidth={1.5} />
      <TextLines textLines={tick.year} x={tick.x} y={PLINTH.tick + PLINTH.tickGap} anchor="middle" />
    </g>)}
  </g>;
  return <g>
    <Surface x={0} y={0} width={layout.width} height={layout.height} fill={theme.colors.soft} border={false} finish="flat" />
    <StyleSolid faces={plinth.faces} color={theme.colors.edge} treatment={paint} labels={{ left: ticks }} />
    {layout.slabs.map((slab, index) => slab.shadow && <SolidShadow key={index} kind="cast" points={slab.shadow} />)}
    {layout.slabs.map((slab, index) => <g key={index}>
      {slab.faces
        ? <StyleSolid faces={slab.faces} color={colors[index]} treatment={paint} />
        : <polygon points={slab.outline.join(" ")} fill="none" stroke={colors[index]} strokeWidth={1.5} strokeDasharray="4 3" />}
      {layout.flags.filter((flag) => flag.phase === index).map((flag) => <Flag key={flag.year} flag={flag} accent={accent} />)}
    </g>)}
    {layout.slabs.map((slab, index) => <g key={index}>
      <TextLines textLines={slab.caption.value} x={slab.caption.x} y={slab.caption.y} anchor="middle" />
      <TextLines textLines={slab.caption.name} x={slab.caption.x} y={slab.caption.y + slab.caption.value.height + CAPTION.lineGap} anchor="middle" textColor={theme.colors.muted} />
    </g>)}
    {key.rows.map((row, index) => {
      const y = key.y + key.rows.slice(0, index).reduce((sum, previous) => sum + previous.height + KEY.rowGap, 0);
      return <g key={index}>
        <TextLines textLines={row.eyebrow} x={key.x} y={y} textColor={theme.colors.muted} />
        <TextLines textLines={row.body} x={key.x} y={y + row.eyebrow.height + KEY.lineGap} />
      </g>;
    })}
  </g>;
}
