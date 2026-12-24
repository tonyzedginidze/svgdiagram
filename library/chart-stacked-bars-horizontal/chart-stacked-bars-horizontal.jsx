import React from 'react';
import { englishLabels, layoutSeriesPlot, SeriesPlotBody } from 'svgdiagram-ai/kit';
export function renderBody(parameters, { measureText, options, label: localize = englishLabels }) {
  const layout = layoutSeriesPlot(parameters, measureText, options, 'stacked-horizontal', localize.language);
  return {body: <SeriesPlotBody layout={layout} />, width:layout.width, height:layout.height};
}
