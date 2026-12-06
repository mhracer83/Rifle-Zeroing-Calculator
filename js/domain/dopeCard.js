// @ts-check
import { angularUnitsToClicks, inchesToAngularUnits } from './angularUnits.js';
import { getSampleAtYards } from './trajectoryAnalysis.js';
import { metersToInches, mpsToFps } from './units.js';

// Kinetic energy in ft-lb = grains × fps² / (2 × g × 7000 grains per pound).
const GRAIN_FPS_SQUARED_PER_FOOT_POUND = 450240;

/**
 * @typedef {object} DopeCardRow
 * @property {number} rangeYards
 * @property {number} pathIn Height above the aim point.
 * @property {number} elevationUnits Correction to dial; positive is up.
 * @property {number} elevationClicks
 * @property {number} driftIn Wind drift; positive is right.
 * @property {number} windageUnits Correction to dial; positive is right.
 * @property {number} velocityFps
 * @property {number} energyFtLb
 * @property {number} timeS
 * @property {boolean} isZeroRange
 * @property {boolean} isCheckRange
 */

/**
 * @typedef {object} DopeCardRequest
 * @property {import('./trajectory.js').TrajectorySample[]} yardSamples Samples taken every yard.
 * @property {number[]} rangesYards
 * @property {import('./angularUnits.js').Turret} turret
 * @property {number} bulletWeightGrains
 * @property {number} zeroRangeYards
 * @property {number} checkRangeYards
 */

/**
 * @param {number} bulletWeightGrains
 * @param {number} velocityFps
 * @returns {number}
 */
export function computeEnergyFtLb(bulletWeightGrains, velocityFps) {
  return (bulletWeightGrains * velocityFps ** 2) / GRAIN_FPS_SQUARED_PER_FOOT_POUND;
}

/**
 * Evenly spaced rows plus the zero and check distances, which shooters always want to see.
 * @param {number} rowStepYards
 * @param {number} maxRangeYards
 * @param {number} zeroRangeYards
 * @param {number} checkRangeYards
 * @returns {number[]} sorted ascending, no duplicates
 */
export function listDopeCardRanges(rowStepYards, maxRangeYards, zeroRangeYards, checkRangeYards) {
  if (!(rowStepYards > 0)) throw new RangeError('Row step must be greater than zero.');
  const ranges = new Set([zeroRangeYards]);
  for (let range = rowStepYards; range <= maxRangeYards; range += rowStepYards) ranges.add(range);
  if (checkRangeYards >= 1 && checkRangeYards <= maxRangeYards) ranges.add(checkRangeYards);
  return [...ranges].sort((first, second) => first - second);
}

/**
 * @param {DopeCardRequest} request
 * @returns {DopeCardRow[]} One row per range that the trajectory reaches.
 */
export function buildDopeCardRows(request) {
  const { turret } = request;
  /** @type {DopeCardRow[]} */
  const rows = [];
  for (const rangeYards of request.rangesYards) {
    const sample = getSampleAtYards(request.yardSamples, rangeYards);
    if (!sample) continue;
    const pathIn = metersToInches(sample.heightM);
    const driftIn = metersToInches(sample.driftM);
    const elevationUnits = inchesToAngularUnits(-pathIn, rangeYards, turret.unit);
    const velocityFps = mpsToFps(sample.speedMps);
    rows.push({
      rangeYards,
      pathIn,
      elevationUnits,
      elevationClicks: angularUnitsToClicks(elevationUnits, turret),
      driftIn,
      windageUnits: inchesToAngularUnits(-driftIn, rangeYards, turret.unit),
      velocityFps,
      energyFtLb: computeEnergyFtLb(request.bulletWeightGrains, velocityFps),
      timeS: sample.timeS,
      isZeroRange: rangeYards === request.zeroRangeYards,
      isCheckRange: rangeYards === request.checkRangeYards,
    });
  }
  return rows;
}
