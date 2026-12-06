// @ts-check

/** Where the entered muzzle velocity came from. */
export const VELOCITY_SOURCES = Object.freeze({
  /** Published figure, measured in the maker's test barrel. */
  BOX: 'box',
  /** Measured from the shooter's own rifle, so no barrel adjustment applies. */
  CHRONOGRAPH: 'chrono',
});

/**
 * @typedef {object} MuzzleVelocityInput
 * @property {number} ratedVelocityFps
 * @property {string} velocitySource One of VELOCITY_SOURCES.
 * @property {number} barrelLengthIn
 * @property {number} testBarrelLengthIn
 * @property {number} fpsPerInch Velocity change per inch of barrel length.
 */

/**
 * @typedef {object} EffectiveVelocity
 * @property {number} velocityFps
 * @property {number} adjustmentFps Zero when no barrel adjustment applies.
 */

/**
 * Adjusts a published velocity for the difference between the shooter's barrel and the maker's test barrel.
 * @param {MuzzleVelocityInput} input
 * @returns {EffectiveVelocity}
 */
export function computeEffectiveMuzzleVelocity(input) {
  const hasBarrelLengths = input.barrelLengthIn > 0 && input.testBarrelLengthIn > 0;
  if (input.velocitySource !== VELOCITY_SOURCES.BOX || !hasBarrelLengths) {
    return { velocityFps: input.ratedVelocityFps, adjustmentFps: 0 };
  }
  const adjustmentFps = (input.barrelLengthIn - input.testBarrelLengthIn) * input.fpsPerInch;
  return { velocityFps: input.ratedVelocityFps + adjustmentFps, adjustmentFps };
}
