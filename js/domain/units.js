// @ts-check
/**
 * Unit conversions. The physics runs in SI units; inputs and outputs use the
 * imperial units shooters read off ammo boxes and scopes.
 */

export const METERS_PER_YARD = 0.9144;
export const METERS_PER_INCH = 0.0254;
export const METERS_PER_FOOT = 0.3048;
export const MPS_PER_FPS = 0.3048;
export const MPS_PER_MPH = 0.44704;
const DEGREES_PER_HALF_TURN = 180;

/** @param {number} yards @returns {number} meters */
export const yardsToMeters = (yards) => yards * METERS_PER_YARD;

/** @param {number} meters @returns {number} yards */
export const metersToYards = (meters) => meters / METERS_PER_YARD;

/** @param {number} inches @returns {number} meters */
export const inchesToMeters = (inches) => inches * METERS_PER_INCH;

/** @param {number} meters @returns {number} inches */
export const metersToInches = (meters) => meters / METERS_PER_INCH;

/** @param {number} feet @returns {number} meters */
export const feetToMeters = (feet) => feet * METERS_PER_FOOT;

/** @param {number} fps feet per second @returns {number} meters per second */
export const fpsToMps = (fps) => fps * MPS_PER_FPS;

/** @param {number} mps meters per second @returns {number} feet per second */
export const mpsToFps = (mps) => mps / MPS_PER_FPS;

/** @param {number} mph @returns {number} meters per second */
export const mphToMps = (mph) => mph * MPS_PER_MPH;

/** @param {number} degrees @returns {number} radians */
export const degreesToRadians = (degrees) => (degrees * Math.PI) / DEGREES_PER_HALF_TURN;
