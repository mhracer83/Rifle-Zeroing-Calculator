// @ts-check
import { getAngularUnitLabel } from '../domain/angularUnits.js';
import { computeSightInCorrection } from '../domain/sightIn.js';
import { getSampleAtYards } from '../domain/trajectoryAnalysis.js';
import { metersToInches } from '../domain/units.js';
import { createElement, getElement, getInput } from './dom.js';
import { INCH_MARK, formatMagnitude2, pluralizeClicks } from './formatting.js';
import { readNumber } from './formInputs.js';

/** Inputs of the sight-in tool; editing them only refreshes this panel. */
export const SIGHT_IN_FIELD_IDS = Object.freeze([
  'sight-in-distance', 'group-vertical', 'group-vertical-direction', 'group-horizontal', 'group-horizontal-direction', 'is-zeroing-short',
]);

/**
 * @param {number} clicks
 * @param {string} positiveDirection
 * @param {string} negativeDirection
 * @returns {string} e.g. "UP 3 clicks"
 */
function describeClicks(clicks, positiveDirection, negativeDirection) {
  if (clicks === 0) return 'no change';
  return `${clicks > 0 ? positiveDirection : negativeDirection} ${Math.abs(clicks)} ${pluralizeClicks(clicks)}`;
}

/**
 * Where a zeroed rifle should hit at the sight-in distance. Zero unless the shooter is
 * zeroing short, in which case the bullet should still be rising toward the zero.
 * @param {import('../domain/zeroSolution.js').ZeroSolution} solution
 * @param {number} distanceYards
 * @returns {number} inches, positive high
 */
function findExpectedHeightIn(solution, distanceYards) {
  if (!getInput('is-zeroing-short').checked) return 0;
  const sample = getSampleAtYards(solution.zeroingSamples, distanceYards);
  return sample ? metersToInches(sample.heightM) : 0;
}

/**
 * Exact turret movement, and where the group should land when zeroing short.
 * @param {import('../domain/sightIn.js').SightInCorrection} correction
 * @param {import('../domain/angularUnits.js').Turret} turret
 * @param {number} expectedHeightIn
 * @returns {string}
 */
function describeCorrection(correction, turret, expectedHeightIn) {
  const unitLabel = getAngularUnitLabel(turret.unit);
  const expectedText = expectedHeightIn
    ? ` · target impact here is ${formatMagnitude2(expectedHeightIn)}${INCH_MARK} ${expectedHeightIn < 0 ? 'low' : 'high'} of aim`
    : '';
  return (
    `${formatMagnitude2(correction.elevationUnits)} ${unitLabel} ${correction.elevationUnits >= 0 ? 'up' : 'down'}, ` +
    `${formatMagnitude2(correction.windageUnits)} ${unitLabel} ${correction.windageUnits >= 0 ? 'right' : 'left'}` +
    `${expectedText}. Turn each turret in the direction marked on it.`
  );
}

/**
 * @param {import('../domain/zeroSolution.js').ZeroSolution | null} solution Null leaves the panel unchanged.
 * @param {import('../domain/angularUnits.js').Turret} turret
 */
export function renderSightIn(solution, turret) {
  if (!solution) return;
  const output = getElement('sight-in-result');
  const distanceYards = readNumber('sight-in-distance');
  if (!(distanceYards > 0)) {
    output.textContent = 'Enter the target distance.';
    return;
  }

  const expectedHeightIn = findExpectedHeightIn(solution, distanceYards);
  const correction = computeSightInCorrection({
    distanceYards,
    expectedHeightIn,
    groupVerticalIn: readNumber('group-vertical', 0) * readNumber('group-vertical-direction'),
    groupHorizontalIn: readNumber('group-horizontal', 0) * readNumber('group-horizontal-direction'),
    turret,
  });

  output.replaceChildren(
    `Elevation: ${describeClicks(correction.elevationClicks, 'UP', 'DOWN')}`,
    createElement('br'),
    `Windage: ${describeClicks(correction.windageClicks, 'RIGHT', 'LEFT')}`,
    createElement('small', { text: describeCorrection(correction, turret, expectedHeightIn) }),
  );
}
