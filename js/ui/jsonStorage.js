// @ts-check
/**
 * JSON values kept in the browser's localStorage. Storage can be missing or full (private
 * browsing, sandboxed frames); the calculator then still works, it just can't remember
 * anything, and the reason is logged.
 */

export const STORAGE_FAILURE_MESSAGE = 'Couldn’t save: this browser isn’t allowing saved data.';

/**
 * @param {string} key
 * @returns {unknown} Parsed value, or null if absent or unreadable.
 */
export function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch (error) {
    console.warn(`Could not read saved data "${key}"`, error);
    return null;
  }
}

/**
 * @param {string} key
 * @param {unknown} value
 * @returns {boolean} Whether it was saved.
 */
export function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`Could not save "${key}"`, error);
    return false;
  }
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
export const isPlainObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
