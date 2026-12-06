// @ts-check
import { computeAirDensity, computeSpeedOfSound } from './atmosphere.js';
import { DRAG_TABLES } from './dragTables.js';
import { computeEffectiveMuzzleVelocity } from './muzzleVelocity.js';
import { findBestHuntingZero, findPointBlankBand } from './pointBlank.js';
import { computeDragFactor, findZeroAngle, simulateTrajectory } from './trajectory.js';
import { findHighestSample, findZeroCrossingsYards } from './trajectoryAnalysis.js';
import { METERS_PER_YARD, degreesToRadians, fpsToMps, inchesToMeters, mphToMps, yardsToMeters } from './units.js';

/**
 * Everything the calculator needs, already parsed into numbers.
 * @typedef {object} RifleInputs
 * @property {number} ratedVelocityFps
 * @property {number} bulletWeightGrains
 * @property {number} ballisticCoefficient
 * @property {import('./dragTables.js').DragModel} dragModel
 * @property {string} velocitySource One of VELOCITY_SOURCES.
 * @property {number} barrelLengthIn
 * @property {number} testBarrelLengthIn
 * @property {number} fpsPerInch
 * @property {number} sightHeightIn
 * @property {number} zeroRangeYards
 * @property {import('./angularUnits.js').Turret} turret
 * @property {import('./atmosphere.js').Weather} weather
 * @property {number} windSpeedMph
 * @property {number} windClockHour Direction the wind blows from, with the target at 12 o'clock.
 * @property {number} inclinationDeg
 * @property {number} checkRangeYards
 * @property {number} chartRangeYards
 * @property {number} vitalZoneIn Diameter of the target's vital area.
 */

/**
 * @typedef {object} ZeroSolution
 * @property {true} isSolved
 * @property {import('./trajectory.js').ShotConditions} conditions
 * @property {number} launchAngleRad
 * @property {number} chartRangeYards Chart range after clamping to supported limits.
 * @property {number} vitalRadiusM
 * @property {import('./trajectory.js').TrajectorySample[]} fieldSamples Every yard, with wind and shot angle applied.
 * @property {import('./trajectory.js').TrajectorySample[]} zeroingSamples Every yard, flat ground and still air (how the zero is set).
 * @property {number[]} zeroCrossingsYards
 * @property {import('./trajectory.js').TrajectorySample} highestSample
 * @property {import('./pointBlank.js').PointBlankBand} pointBlankBand For the current zero.
 * @property {import('./pointBlank.js').BestHuntingZero | null} bestHuntingZero
 */

/** @typedef {{ isSolved: false, message: string }} ZeroFailure */

export const MIN_CHART_RANGE_YARDS = 50;
export const MAX_CHART_RANGE_YARDS = 2000;
// Point-blank range can end past the chart, so the band is always searched at least this far.
const MIN_POINT_BLANK_SEARCH_YARDS = 1000;
const RADIANS_PER_CLOCK_HOUR = Math.PI / 6;

/**
 * Splits wind into downrange and crosswind air velocity. A clock hour names where the
 * wind comes from, so the air moves the opposite way.
 * @param {number} speedMph
 * @param {number} clockHour
 * @returns {{ windDownrangeMps: number, windCrossMps: number }}
 */
export function resolveWind(speedMph, clockHour) {
  const speedMps = mphToMps(speedMph);
  const angleRad = clockHour * RADIANS_PER_CLOCK_HOUR;
  return { windDownrangeMps: -speedMps * Math.cos(angleRad), windCrossMps: -speedMps * Math.sin(angleRad) };
}

/**
 * @param {RifleInputs} inputs
 * @returns {import('./trajectory.js').ShotConditions}
 */
export function buildShotConditions(inputs) {
  const { velocityFps } = computeEffectiveMuzzleVelocity(inputs);
  return {
    muzzleVelocityMps: fpsToMps(velocityFps),
    sightHeightM: inchesToMeters(inputs.sightHeightIn),
    dragFactor: computeDragFactor(computeAirDensity(inputs.weather), inputs.ballisticCoefficient),
    speedOfSoundMps: computeSpeedOfSound(inputs.weather.temperatureF),
    dragTable: DRAG_TABLES[inputs.dragModel],
    inclinationRad: degreesToRadians(inputs.inclinationDeg),
    ...resolveWind(inputs.windSpeedMph, inputs.windClockHour),
  };
}

/**
 * @param {RifleInputs} inputs
 * @returns {string | null} A message for the user, or null when the inputs can be solved.
 */
export function validateInputs(inputs) {
  const isComplete =
    computeEffectiveMuzzleVelocity(inputs).velocityFps > 0 &&
    inputs.ballisticCoefficient > 0 &&
    inputs.zeroRangeYards > 0 &&
    inputs.sightHeightIn >= 0;
  return isComplete ? null : 'Fill in velocity, BC, sight height and zero distance.';
}

/**
 * @param {number} requestedYards
 * @returns {number}
 */
export function clampChartRange(requestedYards) {
  return Math.min(Math.max(requestedYards, MIN_CHART_RANGE_YARDS), MAX_CHART_RANGE_YARDS);
}

/**
 * @param {string} message
 * @returns {ZeroFailure}
 */
const fail = (message) => ({ isSolved: false, message });

/**
 * Solves the zero and everything derived from it.
 * @param {RifleInputs} inputs
 * @returns {ZeroSolution | ZeroFailure}
 */
export function calculateZeroSolution(inputs) {
  const validationMessage = validateInputs(inputs);
  if (validationMessage) return fail(validationMessage);

  const conditions = buildShotConditions(inputs);
  const launchAngleRad = findZeroAngle(conditions, yardsToMeters(inputs.zeroRangeYards));
  if (launchAngleRad === null) {
    return fail(`This load can’t reach a ${inputs.zeroRangeYards} yd zero. Try a shorter zero distance.`);
  }

  const chartRangeYards = clampChartRange(inputs.chartRangeYards);
  const trajectoryRangeYards = Math.max(chartRangeYards, inputs.checkRangeYards, inputs.zeroRangeYards);
  const trajectoryRangeM = yardsToMeters(trajectoryRangeYards);
  const everyYard = { sampleIntervalM: METERS_PER_YARD };
  const fieldSamples = simulateTrajectory(conditions, launchAngleRad, trajectoryRangeM, {
    ...everyYard,
    isEnvironmentApplied: true,
  }).samples;
  const zeroingSamples = simulateTrajectory(conditions, launchAngleRad, trajectoryRangeM, everyYard).samples;
  const highestSample = findHighestSample(zeroingSamples);
  if (fieldSamples.length === 0 || highestSample === null) return fail('Couldn’t compute a trajectory with these inputs.');

  const vitalRadiusM = inchesToMeters(inputs.vitalZoneIn / 2);
  const bandLimitYards = Math.max(trajectoryRangeYards, MIN_POINT_BLANK_SEARCH_YARDS);
  return {
    isSolved: true,
    conditions,
    launchAngleRad,
    chartRangeYards,
    vitalRadiusM,
    fieldSamples,
    zeroingSamples,
    zeroCrossingsYards: findZeroCrossingsYards(zeroingSamples),
    highestSample,
    pointBlankBand: findPointBlankBand(conditions, launchAngleRad, vitalRadiusM, bandLimitYards),
    bestHuntingZero: findBestHuntingZero(conditions, vitalRadiusM),
  };
}
