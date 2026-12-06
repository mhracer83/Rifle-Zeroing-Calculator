// @ts-check
import { angularUnitsToClicks, inchesToAngularUnits } from './angularUnits.js';

/**
 * @typedef {object} SightInShot
 * @property {number} distanceYards Distance to the target that was shot.
 * @property {number} expectedHeightIn Where a correctly zeroed rifle should hit at that distance (+ high).
 * @property {number} groupVerticalIn Where the group actually landed (+ high).
 * @property {number} groupHorizontalIn Where the group actually landed (+ right).
 * @property {import('./angularUnits.js').Turret} turret
 */

/**
 * @typedef {object} SightInCorrection
 * @property {number} elevationUnits Positive means dial up.
 * @property {number} windageUnits Positive means dial right.
 * @property {number} elevationClicks
 * @property {number} windageClicks
 */

/**
 * Turret correction that moves a group onto the expected point of impact.
 * @param {SightInShot} shot
 * @returns {SightInCorrection}
 * @throws {RangeError} If the distance is not positive.
 */
export function computeSightInCorrection(shot) {
  if (!(shot.distanceYards > 0)) throw new RangeError('Sight-in distance must be greater than zero.');
  const unit = shot.turret.unit;
  const elevationUnits = inchesToAngularUnits(shot.expectedHeightIn - shot.groupVerticalIn, shot.distanceYards, unit);
  const windageUnits = inchesToAngularUnits(-shot.groupHorizontalIn, shot.distanceYards, unit);
  return {
    elevationUnits,
    windageUnits,
    elevationClicks: angularUnitsToClicks(elevationUnits, shot.turret),
    windageClicks: angularUnitsToClicks(windageUnits, shot.turret),
  };
}
