import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getSampleAtYards } from '../js/domain/trajectoryAnalysis.js';
import { calculateZeroSolution, clampChartRange, resolveWind } from '../js/domain/zeroSolution.js';
import { metersToInches } from '../js/domain/units.js';
import { createRifleInputs, requirePresent } from './fixtures.js';

/**
 * @param {ReturnType<typeof calculateZeroSolution>} result
 * @returns {import('../js/domain/zeroSolution.js').ZeroSolution}
 */
function expectSolved(result) {
  if (!result.isSolved) assert.fail(result.message);
  return result;
}

/**
 * @param {import('../js/domain/zeroSolution.js').ZeroSolution} solution
 * @param {number} yards
 */
const heightInAt = (solution, yards) => metersToInches(requirePresent(getSampleAtYards(solution.fieldSamples, yards), `a sample at ${yards} yd`).heightM);

describe('calculateZeroSolution', () => {
  it('matches the original page for the default load at 25 yd', () => {
    // Regression anchor: the first version of the page showed "0.63″ low" here.
    assert.equal(heightInAt(expectSolved(calculateZeroSolution(createRifleInputs())), 25).toFixed(2), '-0.63');
  });

  it('finds point-blank range and the best hunting zero', () => {
    const solution = expectSolved(calculateZeroSolution(createRifleInputs()));
    assert.equal(solution.pointBlankBand.farYards?.toFixed(0), '197');
    assert.equal(solution.bestHuntingZero?.zeroYards.toFixed(0), '250');
  });

  it('asks for missing inputs', () => {
    const result = calculateZeroSolution(createRifleInputs({ ballisticCoefficient: NaN }));
    assert.deepEqual(result, { isSolved: false, message: 'Fill in velocity, BC, sight height and zero distance.' });
  });

  it('explains when the zero is out of reach', () => {
    const result = calculateZeroSolution(createRifleInputs({ ratedVelocityFps: 1600, ballisticCoefficient: 0.07, zeroRangeYards: 1500 }));
    if (result.isSolved) assert.fail('Expected the zero to be out of reach');
    assert.match(result.message, /can’t reach a 1500 yd zero/);
  });

  it('pushes the bullet left in a wind from the right', () => {
    const solution = expectSolved(calculateZeroSolution(createRifleInputs({ windSpeedMph: 10, windClockHour: 3 })));
    assert.ok(requirePresent(getSampleAtYards(solution.fieldSamples, 300), 'a sample at 300 yd').driftM < 0);
  });

  it('keeps the zero on flat ground and in still air', () => {
    const calm = expectSolved(calculateZeroSolution(createRifleInputs()));
    const windy = expectSolved(calculateZeroSolution(createRifleInputs({ windSpeedMph: 20, inclinationDeg: 30 })));
    assert.equal(windy.launchAngleRad, calm.launchAngleRad);
  });
});

describe('resolveWind', () => {
  it('turns a 12 o’clock wind into a pure headwind', () => {
    const { windDownrangeMps, windCrossMps } = resolveWind(10, 12);
    assert.ok(windDownrangeMps < 0);
    assert.ok(Math.abs(windCrossMps) < 1e-9);
  });
});

describe('clampChartRange', () => {
  it('keeps the chart between 50 and 2000 yd', () => {
    assert.equal(clampChartRange(10), 50);
    assert.equal(clampChartRange(5000), 2000);
    assert.equal(clampChartRange(600), 600);
  });
});
