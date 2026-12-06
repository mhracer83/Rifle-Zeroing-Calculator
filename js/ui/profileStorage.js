// @ts-check
/**
 * Saved rifle profiles and the last-used values, kept in the browser's localStorage.
 * Storage can be missing or full (private browsing, sandboxed frames); the calculator
 * then still works, it just can't remember anything, and the reason is logged.
 */

/** @typedef {import('./formInputs.js').FormValues} FormValues */
/** @typedef {Record<string, FormValues>} ProfileMap */

const STORAGE_KEYS = Object.freeze({ PROFILES: 'zc.profiles', LAST_VALUES: 'zc.last' });

// Field ids used by the first version of the page, so earlier saves still load.
/** @type {Readonly<Record<string, string>>} */
const LEGACY_FIELD_IDS = Object.freeze({
  mv: 'muzzle-velocity', wt: 'bullet-weight', bc: 'ballistic-coefficient', model: 'drag-model',
  vsrc: 'velocity-source', bl: 'barrel-length', tb: 'test-barrel-length', fpi: 'fps-per-inch',
  shp: 'sight-setup', sh: 'sight-height', zr: 'zero-range', turret: 'turret', temp: 'temperature',
  alt: 'altitude', rh: 'humidity', press: 'station-pressure', ws: 'wind-speed', wd: 'wind-clock',
  inc: 'inclination', chk: 'check-range', maxr: 'chart-range', step: 'row-step', vital: 'vital-zone',
});

/**
 * @param {string} key
 * @returns {unknown} Parsed value, or null if absent or unreadable.
 */
function readJson(key) {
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
function writeJson(key, value) {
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
const isPlainObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Keeps only string values and renames legacy field ids.
 * @param {unknown} saved
 * @returns {FormValues | null}
 */
export function normalizeFormValues(saved) {
  if (!isPlainObject(saved)) return null;
  /** @type {FormValues} */
  const values = {};
  for (const [id, value] of Object.entries(saved)) {
    if (typeof value === 'string') values[LEGACY_FIELD_IDS[id] ?? id] = value;
  }
  return values;
}

/** @returns {FormValues | null} */
export const loadLastValues = () => normalizeFormValues(readJson(STORAGE_KEYS.LAST_VALUES));

/** @param {FormValues} values */
export const saveLastValues = (values) => writeJson(STORAGE_KEYS.LAST_VALUES, values);

/** @returns {ProfileMap} */
export function loadProfiles() {
  const saved = readJson(STORAGE_KEYS.PROFILES);
  if (!isPlainObject(saved)) return {};
  /** @type {ProfileMap} */
  const profiles = {};
  for (const [name, values] of Object.entries(saved)) {
    const normalized = normalizeFormValues(values);
    if (normalized) profiles[name] = normalized;
  }
  return profiles;
}

/**
 * @param {string} name
 * @param {FormValues} values
 * @returns {boolean} Whether it was saved.
 */
export function saveProfile(name, values) {
  return writeJson(STORAGE_KEYS.PROFILES, { ...loadProfiles(), [name]: values });
}

/**
 * @param {string} name
 * @returns {boolean} Whether the change was saved.
 */
export function deleteProfile(name) {
  const profiles = loadProfiles();
  delete profiles[name];
  return writeJson(STORAGE_KEYS.PROFILES, profiles);
}
