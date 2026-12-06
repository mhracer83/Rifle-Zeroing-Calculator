// @ts-check
import { metersToYards } from './units.js';

/** @typedef {import('./trajectory.js').TrajectorySample} TrajectorySample */

/**
 * Sample at a whole-yard range. Only valid for samples taken every yard.
 * @param {TrajectorySample[]} yardSamples
 * @param {number} rangeYards
 * @returns {TrajectorySample | null}
 */
export function getSampleAtYards(yardSamples, rangeYards) {
  return yardSamples[Math.round(rangeYards) - 1] ?? null;
}

/**
 * Ranges where the bullet crosses the line of sight, interpolated between samples.
 * @param {TrajectorySample[]} samples
 * @returns {number[]} yards, nearest first
 */
export function findZeroCrossingsYards(samples) {
  /** @type {number[]} */
  const crossings = [];
  for (let index = 1; index < samples.length; index++) {
    const before = samples[index - 1];
    const after = samples[index];
    if (before.heightM < 0 === after.heightM < 0) continue;
    const fraction = -before.heightM / (after.heightM - before.heightM);
    crossings.push(metersToYards(before.rangeM + (after.rangeM - before.rangeM) * fraction));
  }
  return crossings;
}

/**
 * @param {TrajectorySample[]} samples
 * @returns {TrajectorySample | null}
 */
export function findHighestSample(samples) {
  let highest = null;
  for (const sample of samples) {
    if (highest === null || sample.heightM > highest.heightM) highest = sample;
  }
  return highest;
}
