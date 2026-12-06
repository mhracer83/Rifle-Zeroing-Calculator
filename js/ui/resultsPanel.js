// @ts-check
import { VELOCITY_SOURCES, computeEffectiveMuzzleVelocity } from '../domain/muzzleVelocity.js';
import { getSampleAtYards } from '../domain/trajectoryAnalysis.js';
import { metersToInches, metersToYards } from '../domain/units.js';
import { createBold, createElement, getElement } from './dom.js';
import { INCH_MARK, describeImpact, formatMagnitude2, formatSigned, formatWhole, isDeadOn, WHOLE_NUMBER_DECIMALS } from './formatting.js';

/** @typedef {import('../domain/zeroSolution.js').ZeroSolution} ZeroSolution */
/** @typedef {import('../domain/zeroSolution.js').RifleInputs} RifleInputs */

// Below one yard there is no meaningful check distance.
const MIN_CHECK_RANGE_YARDS = 1;
// Crossings within this many yards of the zero are the zero itself, not the near crossing.
const ZERO_CROSSING_TOLERANCE_YARDS = 1;

/**
 * Shows the muzzle velocity actually used, including any barrel-length adjustment.
 * @param {RifleInputs} inputs
 */
export function renderVelocityNote(inputs) {
  const note = getElement('velocity-note');
  const { velocityFps, adjustmentFps } = computeEffectiveMuzzleVelocity(inputs);
  if (adjustmentFps) {
    const explanation = ` (${formatSigned(adjustmentFps, WHOLE_NUMBER_DECIMALS)} fps for your ${inputs.barrelLengthIn}${INCH_MARK} barrel)`;
    note.replaceChildren('Speed used: ', createBold(`${formatWhole(velocityFps)} fps`), explanation);
    return;
  }
  const suffix = inputs.velocitySource === VELOCITY_SOURCES.BOX ? ' (no barrel adjustment)' : '';
  note.replaceChildren('Speed used: ', createBold(`${inputs.ratedVelocityFps || 0} fps`), suffix);
}

/**
 * Big headline: where the bullet lands at the check distance.
 * @param {ZeroSolution} solution
 * @param {RifleInputs} inputs
 * @returns {string | null} Short impact text for the mobile dock, or null when there is no check distance.
 */
export function renderHeadline(solution, inputs) {
  const lead = getElement('result-lead');
  const headline = getElement('result-headline');
  const detail = getElement('result-detail');
  const sample = inputs.checkRangeYards >= MIN_CHECK_RANGE_YARDS ? getSampleAtYards(solution.fieldSamples, inputs.checkRangeYards) : null;

  if (!sample) {
    lead.textContent = '';
    headline.textContent = '—';
    detail.textContent = 'Enter a check distance.';
    return null;
  }

  const heightIn = metersToInches(sample.heightM);
  lead.textContent = `At ${inputs.checkRangeYards} yd, for a ${inputs.zeroRangeYards} yd zero, your bullet should hit`;
  if (isDeadOn(heightIn)) {
    headline.replaceChildren(createElement('em', { text: 'Dead on' }));
  } else {
    headline.replaceChildren(createElement('em', { text: `${formatMagnitude2(heightIn)}${INCH_MARK}` }), ` ${heightIn < 0 ? 'low' : 'high'}`);
  }
  detail.textContent = 'of your aim point, in the conditions above. Use Sight-in Clicks below to get there.';
  return describeImpact(heightIn);
}

/**
 * @param {number | undefined | null} yards
 * @returns {string}
 */
const formatYardsOrDash = (yards) => (yards ? `${formatWhole(yards)} yd` : '—');

/**
 * @param {ZeroSolution} solution
 * @param {RifleInputs} inputs
 * @returns {Array<[string, string]>} [figure, label] pairs
 */
function buildStats(solution, inputs) {
  const { zeroCrossingsYards, highestSample, pointBlankBand } = solution;
  const nearZero = zeroCrossingsYards.find((yards) => yards < inputs.zeroRangeYards - ZERO_CROSSING_TOLERANCE_YARDS);
  const farZero = zeroCrossingsYards.find((yards) => yards >= inputs.zeroRangeYards - ZERO_CROSSING_TOLERANCE_YARDS);
  const peakIn = metersToInches(highestSample.heightM);
  return [
    [formatYardsOrDash(nearZero), 'Near zero (bullet rises through sight line)'],
    [formatYardsOrDash(farZero), 'Far zero'],
    [`${peakIn > 0 ? '+' : ''}${peakIn.toFixed(1)}${INCH_MARK}`, `Highest point above sight line, at ${formatWhole(metersToYards(highestSample.rangeM))} yd`],
    [formatYardsOrDash(pointBlankBand.farYards), `Point-blank range for a ${inputs.vitalZoneIn}${INCH_MARK} target`],
  ];
}

/**
 * @param {ZeroSolution} solution
 * @param {RifleInputs} inputs
 */
export function renderStats(solution, inputs) {
  const stats = buildStats(solution, inputs).map(([figure, label]) =>
    createElement('div', { className: 'stat' }, [createBold(figure), createElement('span', { text: label })]),
  );
  getElement('result-stats').replaceChildren(...stats);
}

/**
 * Replaces the headline with a message explaining why nothing could be calculated.
 * @param {string} message
 */
export function renderResultError(message) {
  getElement('result-lead').textContent = '';
  getElement('result-headline').replaceChildren(createElement('span', { className: 'error-message', text: message }));
  getElement('result-detail').textContent = '';
  getElement('result-stats').replaceChildren();
}
