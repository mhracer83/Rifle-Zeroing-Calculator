// @ts-check
import { metersToInches } from '../domain/units.js';
import { createElement, getElement } from './dom.js';
import { INCH_MARK, formatWhole } from './formatting.js';

const PEAK_DECIMALS = 1;

/**
 * How the shooter's current zero compares with the best one.
 * @param {import('../domain/zeroSolution.js').ZeroSolution} solution
 * @param {number} zeroRangeYards
 * @returns {string}
 */
function describeCurrentZero(solution, zeroRangeYards) {
  const band = solution.pointBlankBand;
  if (!band.farYards) return '';
  const risesAbove =
    band.peakHeightM > solution.vitalRadiusM
      ? ` and the bullet rises ${metersToInches(band.peakHeightM).toFixed(PEAK_DECIMALS)}${INCH_MARK}, above the zone`
      : '';
  return ` With your ${zeroRangeYards} yd zero, point-blank range ends at ${formatWhole(band.farYards)} yd${risesAbove}.`;
}

/**
 * Shows the maximum point-blank range zero.
 * @param {import('../domain/zeroSolution.js').ZeroSolution} solution
 * @param {import('../domain/zeroSolution.js').RifleInputs} inputs
 */
export function renderBestZero(solution, inputs) {
  const output = getElement('best-zero-result');
  const best = solution.bestHuntingZero;
  if (!best) {
    output.textContent = 'Not available for this load.';
    return;
  }

  const nearText = best.band.nearYards !== null ? formatWhole(best.band.nearYards) : '0';
  const farText = best.band.farYards ? formatWhole(best.band.farYards) : '—';
  const peakText = metersToInches(solution.vitalRadiusM).toFixed(PEAK_DECIMALS);
  const detail =
    `Hold dead on from ${nearText} to ${farText} yd and stay inside a ${inputs.vitalZoneIn}${INCH_MARK} vital zone. ` +
    `The bullet peaks ${peakText}${INCH_MARK} high.${describeCurrentZero(solution, inputs.zeroRangeYards)}`;

  output.replaceChildren(`Zero at ${formatWhole(best.zeroYards)} yd`, createElement('small', { text: detail }));
}
