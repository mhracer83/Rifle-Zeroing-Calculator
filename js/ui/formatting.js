// @ts-check
/** Text formatting for figures shown to the user. */

// Below this many inches an impact counts as on the aim point.
export const DEAD_ON_TOLERANCE_IN = 0.05;
const TYPOGRAPHIC_MINUS = '−';
export const INCH_MARK = '″';
export const WHOLE_NUMBER_DECIMALS = 0;

/** @param {number} value @returns {string} Absolute value to two decimal places. */
export const formatMagnitude2 = (value) => Math.abs(value).toFixed(2);

/** @param {number} value @returns {string} Rounded to a whole number. */
export const formatWhole = (value) => value.toFixed(WHOLE_NUMBER_DECIMALS);

/** @param {number} value @returns {boolean} */
export const isDeadOn = (value) => Math.abs(value) < DEAD_ON_TOLERANCE_IN;

/**
 * @param {number} value
 * @param {number} decimals
 * @returns {string} e.g. "+1.2" or "−3.4"
 */
export function formatSigned(value, decimals) {
  return `${value >= 0 ? '+' : TYPOGRAPHIC_MINUS}${Math.abs(value).toFixed(decimals)}`;
}

/**
 * @param {number} value
 * @param {string} positiveLabel
 * @param {string} negativeLabel
 * @param {number} decimals
 * @returns {string} e.g. "U 1.2"
 */
function formatDirection(value, positiveLabel, negativeLabel, decimals) {
  return `${value >= 0 ? positiveLabel : negativeLabel} ${Math.abs(value).toFixed(decimals)}`;
}

/**
 * @param {number} value Positive is up.
 * @param {number} [decimals]
 * @returns {string} e.g. "U 1.2" or "D 3.4"
 */
export const formatUpDown = (value, decimals = 1) => formatDirection(value, 'U', 'D', decimals);

/**
 * @param {number} value Positive is right.
 * @param {number} [decimals]
 * @returns {string} e.g. "R 1.2" or "L 3.4"
 */
export const formatRightLeft = (value, decimals = 1) => formatDirection(value, 'R', 'L', decimals);

/**
 * @param {number} heightIn Positive is high.
 * @returns {string} e.g. "0.63″ low", or "dead on"
 */
export function describeImpact(heightIn) {
  if (isDeadOn(heightIn)) return 'dead on';
  return `${formatMagnitude2(heightIn)}${INCH_MARK} ${heightIn < 0 ? 'low' : 'high'}`;
}

/**
 * @param {number} count
 * @returns {string} "click" or "clicks"
 */
export const pluralizeClicks = (count) => (Math.abs(count) === 1 ? 'click' : 'clicks');
