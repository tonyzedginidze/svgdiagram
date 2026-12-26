import React from "react";
import {
  englishLabels,
  Connector, StyleSolid, TextLines, TitleBlock, TYPE_SCALE, amountFormatter, boxFaces, decimalIntegerGrid, evenCeil, isometricProjection,
  mixHex, readableInk, roundCoordinate, scopedId, seriesColors, styleGeometry, styleText, sumAmountProducts, useTheme, valueScale, wrapLines, wrapTitleBlock,
} from "svgdiagram-ai/kit";

const PAD = 18;
const MIN_ROW = 126;
const DIMENSIONS = ["length", "width", "height"];

function computeParcelMass(parcel, divisor) {
  const dimensions = DIMENSIONS.map((name) => parcel[name]);
  const dimensional = sumAmountProducts([dimensions]) / divisor;
  const displayed = Number(dimensional.toPrecision(7));
  const { exponent, values: [length, width, height, measuredMass, divisorUnits, displayedUnits] } =
    decimalIntegerGrid([...dimensions, parcel.actualMass, divisor, displayed]);
  const volume = length * width * height;
  const place = 10n ** BigInt(-exponent);
  const actualVolume = measuredMass * divisorUnits * place;
  return {
    dimensional, displayed,
    rounded: volume !== displayedUnits * divisorUnits * place,
    basis: volume === actualVolume ? "equal" : volume > actualVolume ? "dimensional" : "actual",
  };
}

export function layoutParcelBilledMass({ dimensionUnit, massUnit, volumeDivisor, parcels }, measureText, options, localize = englishLabels) {
  const fit = (text, style = TYPE_SCALE.small, maxWidth = 150) => wrapLines(text, {
    measureText, style, maxWidth, wordCap: Math.max(maxWidth + 26, Math.ceil(measureText(text, style))),
  });
  const samples = parcels.map((parcel) => ({ ...parcel, ...computeParcelMass(parcel, volumeDivisor) }));
  const format = amountFormatter([volumeDivisor, ...samples.map(({ actualMass }) => actualMass)], undefined, localize.language);
  const measureMass = (mass) => `${format(mass)} ${massUnit}`;
  const scale = valueScale([0, ...samples.flatMap(({ actualMass, dimensional }) => [actualMass, dimensional])], { ticks: 6 });
  const tickLabels = scale.ticks.map((value) => fit(format(value)));
  const span = evenCeil(Math.max(350, scale.minimumLength(tickLabels.map(({ width }) => width), 14)));
  const title = wrapTitleBlock({
    eyebrow: localize("Parcel billing basis"), title: localize("Use the higher mass before rounding"),
    description: localize("Exterior volume divided by {0} cubic {1} per {2}", [format(volumeDivisor), dimensionUnit, massUnit]),
  }, { measureText, style: styleText(options), maxWidth: 621, wordCap: 659 });
  const xFactor = Math.sqrt(3) / 2, yFactor = 0.5;
  const dimScale = Math.min(...parcels.map(({ length, width, height }) =>
    Math.min(110 / (xFactor * (length + width)), 84 / (yFactor * (length + width) + height))));
  const labels = samples.map(({ name, length, width, height, actualMass, rounded, displayed, basis }) => {
    const actualText = measureMass(actualMass);
    const dimensionalText = `${rounded ? "~" : ""}${measureMass(displayed)}`;
    const billing = basis === "equal" ? localize("Equal readings  {0}", [actualText])
      : localize("Billing basis  {0}", [basis === "actual" ? actualText : dimensionalText]);
    return {
      label: fit(name, TYPE_SCALE.bodyStrong),
      dimensions: fit(`${[length, width, height].map(format).join(" × ")} ${dimensionUnit}`),
      reading: fit(billing, TYPE_SCALE.smallStrong),
      a: fit(actualText, TYPE_SCALE.smallStrong, 105),
      d: fit(dimensionalText, TYPE_SCALE.smallStrong, 105),
    };
  });
  const left = evenCeil(Math.max(307, PAD + 151 + Math.max(...labels.flatMap(({ label, dimensions, reading }) =>
    [label.width, dimensions.width, reading.width]))));
  const x = (value) => roundCoordinate(left + span * scale.position(value));
  const actualLabel = fit(localize("Actual"), TYPE_SCALE.smallStrong);
  const dimLabel = fit(localize("Dimensional"), TYPE_SCALE.smallStrong);
  const dimLabelX = left + Math.max(70, actualLabel.width + 12);
  const labelY = title.height + 44;
  const top = labelY + Math.max(24, actualLabel.height + 8, dimLabel.height + 8);
  const actualOffset = Math.max(47, ...labels.map(({ a }) => a.height + 15));
  const dimOffset = actualOffset + 32;
  const rowHeight = evenCeil(Math.max(
    MIN_ROW,
    ...labels.map(({ label, dimensions, reading, d }) =>
      Math.max(47 + label.height + dimensions.height + reading.height, dimOffset + 14 + d.height)),
  ));
  const rows = samples.map(({ length, width, height, actualMass, dimensional }, i) => {
    const y = top + i * rowHeight;
    const projection = isometricProjection({
      x: PAD + 13 + width * dimScale * xFactor, y: y + 107 - (length + width) * dimScale * yFactor,
      unitX: dimScale * xFactor, unitY: dimScale * yFactor, unitZ: dimScale,
    });
    const faces = boxFaces(projection, [0, 0, 0], [length, width, height]);
    return { y, faces, ...labels[i], actual: x(actualMass), dimensional: x(dimensional) };
  });
  const right = x(scale.max), bottom = top + rows.length * rowHeight;
  const tickHeight = Math.max(...tickLabels.map(({ height }) => height));
  const axis = fit(localize("Mass ({0})", [massUnit]), TYPE_SCALE.smallStrong);
  const axisY = bottom + 13 + tickHeight;
  const noteY = axisY + axis.height + 7;
  const note = fit(localize("Box edges share a scale · shaded spans show gaps between readings{0}", [samples.some(({ rounded }) => rounded) ? localize(" · ~ indicates a rounded mass") : ""]), TYPE_SCALE.small, 685);
  const rightPadding = Math.max(82, tickLabels.at(-1).width / 2 + PAD, ...rows.flatMap(({ a, d }) => [a.width + 14, d.width + 14]));
  return {
    title, left, right, rows, top, bottom, note, noteY, axis, axisY, actualOffset, dimOffset,
    width: evenCeil(Math.max(right + rightPadding, dimLabelX + dimLabel.width + PAD, PAD + title.width, PAD + note.width + 2)),
    height: evenCeil(noteY + note.height + 8),
    ticks: scale.ticks.map((value, i) => ({ x: x(value), label: tickLabels[i] })),
    actualLabel, dimLabel, dimLabelX, labelY,
  };
}

export function ParcelBilledMassBody({layout}) {
  const theme=useTheme(),{colors}=theme;
  const series = seriesColors(2, { theme, palette: colors.palette });
  const background = theme.grounds[0].background;
  const hatchColor = series[1];
  const hatchBase = mixHex(hatchColor, colors.surface, 0.93);
  const hatchOpacity = 0.4;
  const hatchLine = mixHex(hatchColor, hatchBase, 1 - hatchOpacity);
  const [actualInk, dimInk] = series.map((color) => [background, hatchBase, hatchLine].reduce(
    (ink, fill) => readableInk(ink, colors.contrast, fill, 3.15), color,
  ));
  const [actualText, dimText] = series.map((color) => readableInk(color, colors.contrast, background));
  const neutral=mixHex(colors.muted,colors.surface,0.55);
  const paint=styleGeometry({...theme.options,cardFill:"solid",borderWeight:"none",shadow:"none"});
  const hatch=scopedId("parcel-mass-gap",[hatchColor,colors.surface]);
  const {title,left,right,rows,top,bottom,note,noteY,axis,axisY,ticks,actualLabel,dimLabel,actualOffset,dimOffset}=layout;
  return <g>
    <defs><pattern id={hatch} patternUnits="userSpaceOnUse" width={7} height={7}>
      <rect width={7} height={7} fill={hatchBase}/>
      <path d="M-1 1L1 -1M-1 8L8 -1M6 8L8 6" stroke={hatchColor} strokeOpacity={hatchOpacity} strokeWidth={0.85}/>
    </pattern></defs>
    <TitleBlock x={PAD} y={0} titleBlock={title}/>
    {ticks.map(({x},i)=><Connector key={i} x1={x} x2={x} y1={top} y2={bottom} lineWidth={0.75} lineOpacity={0.52}/>)}
    {rows.map(({y,faces,label,dimensions,reading,actual,dimensional,a,d},i)=>{
      const ax=y+actualOffset,dx=y+dimOffset;
      return <g key={i}>
        <Connector x1={PAD} x2={layout.width-PAD} y1={y} y2={y} lineWidth={1} lineOpacity={0.67}/>
        <StyleSolid faces={faces} color={neutral} treatment={paint}/>
        <TextLines x={PAD+132} y={y+24} textLines={label} textColor={colors.strong}/>
        <TextLines x={PAD+132} y={y+28+label.height} textLines={dimensions} textColor={colors.muted}/>
        <TextLines x={PAD+132} y={y+37+label.height+dimensions.height} textLines={reading} textColor={colors.strong}/>
        <path d={`M${actual} ${ax}H${dimensional}V${dx}H${actual}Z`} fill={`url(#${hatch})`}/>
        <Connector x1={left} x2={actual} y1={ax} y2={ax} color={actualInk} lineWidth={3} cap="butt"/>
        <Connector x1={left} x2={dimensional} y1={dx} y2={dx} color={dimInk} lineWidth={3} cap="butt"/>
        <Connector x1={actual} x2={actual} y1={ax-5} y2={ax+5} color={actualInk} lineWidth={1.5}/>
        <Connector x1={dimensional} x2={dimensional} y1={dx-5} y2={dx+5} color={dimInk} lineWidth={1.5}/>
        <TextLines x={actual+8} y={ax-a.height-4} textLines={a} textColor={actualText}/>
        <TextLines x={dimensional+8} y={dx+5} textLines={d} textColor={dimText}/>
      </g>;
    })}
    <TextLines x={left} y={layout.labelY} textLines={actualLabel} textColor={actualText}/>
    <TextLines x={layout.dimLabelX} y={layout.labelY} textLines={dimLabel} textColor={dimText}/>
    <Connector x1={left} x2={right} y1={bottom} y2={bottom} lineWidth={1.1}/>
    {ticks.map(({x,label},i)=><TextLines key={i} x={x} y={bottom+9} textLines={label} anchor="middle" textColor={colors.muted}/>)}
    <TextLines x={(left+right)/2} y={axisY} textLines={axis} anchor="middle" textColor={colors.strong}/>
    <TextLines x={PAD} y={noteY} textLines={note} textColor={colors.muted}/>
  </g>;
}
