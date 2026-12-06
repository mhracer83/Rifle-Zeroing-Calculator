// @ts-check
import { metersToInches, metersToYards } from '../domain/units.js';
import { createSvgElement } from './dom.js';

/**
 * @typedef {object} ChartData
 * @property {Array<{ rangeYards: number, heightIn: number }>} points Bullet path, muzzle first.
 * @property {number[]} zeroCrossingsYards
 * @property {number} vitalRadiusIn
 * @property {number} maxRangeYards
 */

const MARGIN = Object.freeze({ left: 44, right: 26, top: 12, bottom: 28 });
// Fraction of the height range left empty above and below the data.
const VERTICAL_PADDING_RATIO = 0.08;
// Narrower charts get fewer ticks so labels don't collide.
const COMPACT_WIDTH_PX = 520;
const TICK_COUNT = Object.freeze({ compact: { x: 4, y: 4 }, full: { x: 8, y: 6 } });
// "Nice" axis steps: 1, 2, 5 or 10 times a power of ten.
const NICE_STEP_THRESHOLDS = Object.freeze([
  { below: 1.5, multiplier: 1 },
  { below: 3, multiplier: 2 },
  { below: 7, multiplier: 5 },
]);
const NICE_STEP_MAX_MULTIPLIER = 10;
const LABEL_OFFSET_PX = { yAxisGap: 6, yAxisBaseline: 4, xAxisFromBottom: 8, lineOfSightAbove: 7 };
const ZERO_MARKER_RADIUS_PX = 5;
const CHART_STYLE = Object.freeze({
  pathWidthPx: 3,
  markerOutlinePx: 2,
  vitalStripOpacity: 0.1,
  lineOfSightOpacity: 0.7,
  lineOfSightDash: '5 4',
});
const PATH_DECIMALS = 1;
// Samples sit on whole yards; this keeps the last one when the range is fractional.
const RANGE_ROUNDING_YARDS = 0.5;
const LABEL_DECIMALS = 1;

/**
 * Round tick spacing that gives roughly the requested number of ticks.
 * @param {number} span
 * @param {number} tickCount
 * @returns {number}
 */
export function chooseNiceStep(span, tickCount) {
  const rawStep = span / tickCount;
  const powerOfTen = 10 ** Math.floor(Math.log10(rawStep));
  const mantissa = rawStep / powerOfTen;
  const threshold = NICE_STEP_THRESHOLDS.find((candidate) => mantissa < candidate.below);
  return (threshold ? threshold.multiplier : NICE_STEP_MAX_MULTIPLIER) * powerOfTen;
}

/**
 * Builds the points for the chart from a solved zero.
 * @param {import('../domain/zeroSolution.js').ZeroSolution} solution
 * @returns {ChartData}
 */
export function buildChartData(solution) {
  const maxRangeYards = solution.chartRangeYards;
  const muzzle = { rangeYards: 0, heightIn: -metersToInches(solution.conditions.sightHeightM) };
  const flightPoints = solution.fieldSamples
    .map((sample) => ({ rangeYards: metersToYards(sample.rangeM), heightIn: metersToInches(sample.heightM) }))
    .filter((point) => point.rangeYards <= maxRangeYards + RANGE_ROUNDING_YARDS);
  return {
    points: [muzzle, ...flightPoints],
    zeroCrossingsYards: solution.zeroCrossingsYards.filter((yards) => yards <= maxRangeYards),
    vitalRadiusIn: metersToInches(solution.vitalRadiusM),
    maxRangeYards,
  };
}

/**
 * @param {ChartData} data
 * @param {number} width
 * @param {number} height
 */
function createScales(data, width, height) {
  // The flight points are used for the scale; the muzzle sits just below the sight line anyway.
  const heights = data.points.slice(1).map((point) => point.heightIn);
  const lowest = Math.min(-data.vitalRadiusIn, ...heights);
  const highest = Math.max(data.vitalRadiusIn, ...heights);
  const padding = (highest - lowest) * VERTICAL_PADDING_RATIO;
  const minHeight = lowest - padding;
  const maxHeight = highest + padding;
  const plotWidth = width - MARGIN.left - MARGIN.right;
  const plotHeight = height - MARGIN.top - MARGIN.bottom;
  return {
    minHeight,
    maxHeight,
    plotRight: width - MARGIN.right,
    toX: (/** @type {number} */ yards) => MARGIN.left + (plotWidth * yards) / data.maxRangeYards,
    toY: (/** @type {number} */ inches) => MARGIN.top + (plotHeight * (maxHeight - inches)) / (maxHeight - minHeight),
  };
}

/** @typedef {ReturnType<typeof createScales>} ChartScales */

/**
 * @param {ChartScales} scales
 * @param {number} tickCount
 * @returns {SVGElement[]}
 */
function createHeightGridlines(scales, tickCount) {
  const step = chooseNiceStep(scales.maxHeight - scales.minHeight, tickCount);
  const elements = [];
  for (let value = Math.ceil(scales.minHeight / step) * step; value <= scales.maxHeight; value += step) {
    const y = scales.toY(value);
    elements.push(
      createSvgElement('line', { x1: MARGIN.left, x2: scales.plotRight, y1: y, y2: y, stroke: 'var(--color-line)' }),
      createSvgElement(
        'text',
        { x: MARGIN.left - LABEL_OFFSET_PX.yAxisGap, y: y + LABEL_OFFSET_PX.yAxisBaseline, 'text-anchor': 'end', class: 'chart-label' },
        String(Number(value.toFixed(LABEL_DECIMALS))),
      ),
    );
  }
  return elements;
}

/**
 * @param {ChartScales} scales
 * @param {number} maxRangeYards
 * @param {number} tickCount
 * @param {number} height
 * @returns {SVGElement[]}
 */
function createRangeLabels(scales, maxRangeYards, tickCount, height) {
  const step = chooseNiceStep(maxRangeYards, tickCount);
  const elements = [];
  for (let yards = step; yards <= maxRangeYards; yards += step) {
    const isLast = yards + step > maxRangeYards;
    elements.push(
      createSvgElement(
        'text',
        { x: scales.toX(yards), y: height - LABEL_OFFSET_PX.xAxisFromBottom, 'text-anchor': 'middle', class: 'chart-label' },
        `${yards}${isLast ? ' yd' : ''}`,
      ),
    );
  }
  return elements;
}

/**
 * @param {ChartScales} scales
 * @returns {SVGElement[]}
 */
function createLineOfSight(scales) {
  const y = scales.toY(0);
  return [
    createSvgElement('line', { x1: MARGIN.left, x2: scales.plotRight, y1: y, y2: y, stroke: 'var(--color-ink)', 'stroke-dasharray': CHART_STYLE.lineOfSightDash, opacity: CHART_STYLE.lineOfSightOpacity }),
    createSvgElement(
      'text',
      { x: scales.plotRight, y: y - LABEL_OFFSET_PX.lineOfSightAbove, 'text-anchor': 'end', class: 'chart-label chart-label--ink' },
      'line of sight',
    ),
  ];
}

/**
 * @param {ChartData} data
 * @param {ChartScales} scales
 * @returns {SVGElement}
 */
function createBulletPath(data, scales) {
  const commands = data.points.map(
    (point, index) => `${index ? 'L' : 'M'}${scales.toX(point.rangeYards).toFixed(PATH_DECIMALS)} ${scales.toY(point.heightIn).toFixed(PATH_DECIMALS)}`,
  );
  return createSvgElement('path', { d: commands.join(''), fill: 'none', stroke: 'var(--color-accent)', 'stroke-width': CHART_STYLE.pathWidthPx, 'stroke-linejoin': 'round' });
}

/**
 * Shaded band of ± half the vital zone around the line of sight.
 * @param {ChartData} data
 * @param {ChartScales} scales
 * @returns {SVGElement}
 */
function createVitalStrip(data, scales) {
  const top = scales.toY(data.vitalRadiusIn);
  return createSvgElement('rect', {
    x: MARGIN.left,
    y: top,
    width: scales.plotRight - MARGIN.left,
    height: scales.toY(-data.vitalRadiusIn) - top,
    fill: 'var(--color-support)',
    opacity: CHART_STYLE.vitalStripOpacity,
  });
}

/**
 * @param {ChartData} data
 * @param {ChartScales} scales
 * @returns {SVGElement[]} Dots where the bullet crosses the line of sight.
 */
function createZeroMarkers(data, scales) {
  return data.zeroCrossingsYards.map((yards) =>
    createSvgElement('circle', {
      cx: scales.toX(yards),
      cy: scales.toY(0),
      r: ZERO_MARKER_RADIUS_PX,
      fill: 'var(--color-accent)',
      stroke: 'var(--color-background)',
      'stroke-width': CHART_STYLE.markerOutlinePx,
    }),
  );
}

/**
 * Draws the bullet path at the SVG's current pixel size.
 * @param {SVGSVGElement} svg
 * @param {ChartData | null} data Null clears the chart.
 */
export function renderTrajectoryChart(svg, data) {
  if (!data) {
    svg.replaceChildren();
    return;
  }
  const width = svg.clientWidth;
  const height = svg.clientHeight;
  if (!width || !height) return;

  const scales = createScales(data, width, height);
  const ticks = width < COMPACT_WIDTH_PX ? TICK_COUNT.compact : TICK_COUNT.full;
  svg.replaceChildren(
    createVitalStrip(data, scales),
    ...createHeightGridlines(scales, ticks.y),
    ...createRangeLabels(scales, data.maxRangeYards, ticks.x, height),
    ...createLineOfSight(scales),
    createBulletPath(data, scales),
    ...createZeroMarkers(data, scales),
  );
}
