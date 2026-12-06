// @ts-check
import { lookupDragCoefficient } from './dragTables.js';

/**
 * Point-mass trajectory solver.
 *
 * Coordinates are in the line-of-sight frame, in meters: x runs downrange along the
 * sight line, y is height above it (the muzzle starts one sight height below), and
 * z is drift to the right.
 */

const GRAVITY_MPS2 = 9.80665;
const TIME_STEP_S = 0.0005;
// Stops runaway simulations of loads too weak to reach the requested range.
const MAX_FLIGHT_TIME_S = 12;
const SAMPLE_RANGE_TOLERANCE_M = 1e-6;
// Converts a ballistic coefficient in lb/in² to kg/m².
const KG_PER_M2_PER_LB_PER_IN2 = 703.0696;
const REFERENCE_DRAG_AREA_FACTOR = Math.PI / 4;
// The ½ of dynamic pressure, ½ρv².
const DYNAMIC_PRESSURE_FACTOR = 0.5;

const ZERO_SEARCH_INITIAL_STEP_RAD = 0.002;
const ZERO_SEARCH_MAX_ITERATIONS = 30;
const ZERO_SEARCH_TOLERANCE_M = 1e-7;

/**
 * @typedef {object} ShotConditions
 * @property {number} muzzleVelocityMps
 * @property {number} sightHeightM
 * @property {number} dragFactor From computeDragFactor.
 * @property {number} speedOfSoundMps
 * @property {import('./dragTables.js').DragTable} dragTable
 * @property {number} inclinationRad Uphill positive.
 * @property {number} windDownrangeMps Air velocity along the sight line (negative is a headwind).
 * @property {number} windCrossMps Air velocity to the right.
 */

/**
 * @typedef {object} TrajectorySample
 * @property {number} rangeM
 * @property {number} heightM Above the line of sight.
 * @property {number} driftM To the right.
 * @property {number} speedMps
 * @property {number} timeS
 */

/**
 * @typedef {object} Trajectory
 * @property {TrajectorySample[]} samples Evenly spaced by the requested interval; empty when none was requested.
 * @property {number | null} heightAtRangeM Null when the bullet never reaches the requested range.
 */

/**
 * @typedef {object} SimulationOptions
 * @property {boolean} [isEnvironmentApplied] Include wind and shot angle. The zero itself is set on flat ground in still air.
 * @property {number} [sampleIntervalM] Record a sample every this many meters; 0 records none.
 */

/** @typedef {{ x: number, y: number, z: number }} Vector3 */
/** @typedef {{ position: Vector3, velocity: Vector3, timeS: number }} FlightState */

/**
 * Drag constant combining air density and ballistic coefficient.
 * @param {number} airDensity kg/m³
 * @param {number} ballisticCoefficient lb/in²
 * @returns {number}
 */
export function computeDragFactor(airDensity, ballisticCoefficient) {
  return (DYNAMIC_PRESSURE_FACTOR * airDensity * REFERENCE_DRAG_AREA_FACTOR) / (ballisticCoefficient * KG_PER_M2_PER_LB_PER_IN2);
}

/**
 * @param {Vector3} base
 * @param {Vector3} delta
 * @param {number} scale
 * @returns {Vector3}
 */
function addScaled(base, delta, scale) {
  return { x: base.x + delta.x * scale, y: base.y + delta.y * scale, z: base.z + delta.z * scale };
}

/** @param {Vector3} vector */
const lengthOf = (vector) => Math.hypot(vector.x, vector.y, vector.z);

/**
 * @param {ShotConditions} conditions
 * @param {boolean} isEnvironmentApplied
 * @returns {(velocity: Vector3) => Vector3}
 */
function createAccelerationModel(conditions, isEnvironmentApplied) {
  const inclinationRad = isEnvironmentApplied ? conditions.inclinationRad : 0;
  const windX = isEnvironmentApplied ? conditions.windDownrangeMps : 0;
  const windZ = isEnvironmentApplied ? conditions.windCrossMps : 0;
  const gravityX = -GRAVITY_MPS2 * Math.sin(inclinationRad);
  const gravityY = -GRAVITY_MPS2 * Math.cos(inclinationRad);

  return (velocity) => {
    // Drag acts on the bullet's velocity relative to the moving air, not to the ground.
    const airVelocity = { x: velocity.x - windX, y: velocity.y, z: velocity.z - windZ };
    const airspeed = lengthOf(airVelocity);
    const dragCoefficient = lookupDragCoefficient(conditions.dragTable, airspeed / conditions.speedOfSoundMps);
    const deceleration = conditions.dragFactor * airspeed * dragCoefficient;
    return {
      x: -deceleration * airVelocity.x + gravityX,
      y: -deceleration * airVelocity.y + gravityY,
      z: -deceleration * airVelocity.z,
    };
  };
}

/**
 * Advances one time step with the midpoint (second-order Runge-Kutta) method.
 * @param {FlightState} state
 * @param {(velocity: Vector3) => Vector3} accelerationOf
 * @returns {FlightState}
 */
function stepMidpoint(state, accelerationOf) {
  const midpointVelocity = addScaled(state.velocity, accelerationOf(state.velocity), TIME_STEP_S / 2);
  return {
    position: addScaled(state.position, midpointVelocity, TIME_STEP_S),
    velocity: addScaled(state.velocity, accelerationOf(midpointVelocity), TIME_STEP_S),
    timeS: state.timeS + TIME_STEP_S,
  };
}

/**
 * @param {FlightState} before
 * @param {FlightState} after
 * @param {number} rangeM Must lie between the two states' ranges.
 * @returns {TrajectorySample}
 */
function interpolateSample(before, after, rangeM) {
  const fraction = (rangeM - before.position.x) / (after.position.x - before.position.x);
  const lerp = (/** @type {number} */ from, /** @type {number} */ to) => from + (to - from) * fraction;
  return {
    rangeM,
    heightM: lerp(before.position.y, after.position.y),
    driftM: lerp(before.position.z, after.position.z),
    speedMps: lerp(lengthOf(before.velocity), lengthOf(after.velocity)),
    timeS: lerp(before.timeS, after.timeS),
  };
}

/**
 * Appends every evenly spaced sample that falls inside one time step.
 * @param {TrajectorySample[]} samples
 * @param {FlightState} before
 * @param {FlightState} after
 * @param {number} intervalM
 * @param {number} rangeM
 */
function appendSamplesWithinStep(samples, before, after, intervalM, rangeM) {
  let targetM = (samples.length + 1) * intervalM;
  while (after.position.x >= targetM && targetM <= rangeM + SAMPLE_RANGE_TOLERANCE_M) {
    samples.push(interpolateSample(before, after, targetM));
    targetM = (samples.length + 1) * intervalM;
  }
}

/**
 * @param {ShotConditions} conditions
 * @param {number} launchAngleRad Bore angle above the line of sight.
 * @returns {FlightState}
 */
function createLaunchState(conditions, launchAngleRad) {
  return {
    position: { x: 0, y: -conditions.sightHeightM, z: 0 },
    velocity: {
      x: conditions.muzzleVelocityMps * Math.cos(launchAngleRad),
      y: conditions.muzzleVelocityMps * Math.sin(launchAngleRad),
      z: 0,
    },
    timeS: 0,
  };
}

/**
 * Flies a bullet out to a range.
 * @param {ShotConditions} conditions
 * @param {number} launchAngleRad
 * @param {number} rangeM
 * @param {SimulationOptions} [options]
 * @returns {Trajectory}
 */
export function simulateTrajectory(conditions, launchAngleRad, rangeM, options = {}) {
  const { isEnvironmentApplied = false, sampleIntervalM = 0 } = options;
  const accelerationOf = createAccelerationModel(conditions, isEnvironmentApplied);
  /** @type {TrajectorySample[]} */
  const samples = [];
  let state = createLaunchState(conditions, launchAngleRad);

  while (state.timeS < MAX_FLIGHT_TIME_S && state.velocity.x > 0) {
    const next = stepMidpoint(state, accelerationOf);
    if (sampleIntervalM > 0) appendSamplesWithinStep(samples, state, next, sampleIntervalM, rangeM);
    if (next.position.x >= rangeM) {
      return { samples, heightAtRangeM: interpolateSample(state, next, rangeM).heightM };
    }
    state = next;
  }
  return { samples, heightAtRangeM: null };
}

/**
 * Finds the bore angle that puts the bullet on the line of sight at the zero range,
 * using the secant method.
 * @param {ShotConditions} conditions
 * @param {number} zeroRangeM
 * @returns {number | null} Launch angle in radians, or null if the load cannot reach that range.
 */
export function findZeroAngle(conditions, zeroRangeM) {
  const heightAtZero = (/** @type {number} */ angle) => simulateTrajectory(conditions, angle, zeroRangeM).heightAtRangeM;

  let previousAngle = conditions.sightHeightM / zeroRangeM;
  let previousHeight = heightAtZero(previousAngle);
  let currentAngle = previousAngle + ZERO_SEARCH_INITIAL_STEP_RAD;
  let currentHeight = heightAtZero(currentAngle);

  for (let iteration = 0; iteration < ZERO_SEARCH_MAX_ITERATIONS; iteration++) {
    if (currentHeight !== null && Math.abs(currentHeight) <= ZERO_SEARCH_TOLERANCE_M) return currentAngle;
    if (previousHeight === null || currentHeight === null || currentHeight === previousHeight) return null;

    const nextAngle =
      currentAngle - (currentHeight * (currentAngle - previousAngle)) / (currentHeight - previousHeight);
    previousAngle = currentAngle;
    previousHeight = currentHeight;
    currentAngle = nextAngle;
    currentHeight = heightAtZero(currentAngle);
  }
  return currentHeight === null ? null : currentAngle;
}
