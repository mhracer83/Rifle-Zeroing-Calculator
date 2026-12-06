// @ts-check

/** @typedef {'moa' | 'mil'} AngularUnit */

/** Angular units scope turrets are graduated in. */
export const ANGULAR_UNITS = Object.freeze({ MOA: /** @type {AngularUnit} */ ('moa'), MIL: /** @type {AngularUnit} */ ('mil') });

/**
 * @typedef {object} Turret
 * @property {AngularUnit} unit
 * @property {number} clickValue Angular units moved by one click.
 */

const REFERENCE_DISTANCE_YARDS = 100;
// True minute of angle, not the 1-inch "shooter's MOA".
const INCHES_PER_MOA_AT_100_YARDS = 1.047;
const INCHES_PER_MIL_AT_100_YARDS = 3.6;

/**
 * @param {string} unit
 * @returns {unit is AngularUnit}
 */
export function isAngularUnit(unit) {
  return Object.values(ANGULAR_UNITS).includes(/** @type {AngularUnit} */ (unit));
}

/**
 * @param {AngularUnit} unit
 * @returns {string} Short label for display, e.g. "MOA".
 */
export function getAngularUnitLabel(unit) {
  return unit.toUpperCase();
}

/**
 * Inches subtended by one angular unit at a distance.
 * @param {number} distanceYards
 * @param {AngularUnit} unit
 * @returns {number}
 */
export function inchesPerAngularUnit(distanceYards, unit) {
  const inchesAtReference = unit === ANGULAR_UNITS.MIL ? INCHES_PER_MIL_AT_100_YARDS : INCHES_PER_MOA_AT_100_YARDS;
  return (inchesAtReference * distanceYards) / REFERENCE_DISTANCE_YARDS;
}

/**
 * @param {number} offsetIn
 * @param {number} distanceYards
 * @param {AngularUnit} unit
 * @returns {number}
 */
export function inchesToAngularUnits(offsetIn, distanceYards, unit) {
  return offsetIn / inchesPerAngularUnit(distanceYards, unit);
}

/**
 * @param {number} angularUnits
 * @param {Turret} turret
 * @returns {number} Whole clicks, signed like the input.
 */
export function angularUnitsToClicks(angularUnits, turret) {
  return Math.round(angularUnits / turret.clickValue);
}
