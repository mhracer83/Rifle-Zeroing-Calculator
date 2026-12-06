// @ts-check
/** Saved rifle profiles and the last-used values, kept in the browser's localStorage. */
import { isPlainObject, readJson, writeJson } from './jsonStorage.js';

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

/**
 * Rebuilds saved profiles, dropping any that are unreadable.
 * @param {unknown} saved
 * @returns {ProfileMap}
 */
export function parseProfiles(saved) {
  if (!isPlainObject(saved)) return {};
  /** @type {ProfileMap} */
  const profiles = {};
  for (const [name, values] of Object.entries(saved)) {
    const normalized = normalizeFormValues(values);
    if (normalized) profiles[name] = normalized;
  }
  return profiles;
}

/** @returns {ProfileMap} */
export const loadProfiles = () => parseProfiles(readJson(STORAGE_KEYS.PROFILES));

/**
 * Replaces every saved profile.
 * @param {ProfileMap} profiles
 * @returns {boolean} Whether it was saved.
 */
export const saveProfiles = (profiles) => writeJson(STORAGE_KEYS.PROFILES, profiles);

/**
 * @param {string} name
 * @param {FormValues} values
 * @returns {boolean} Whether it was saved.
 */
export function saveProfile(name, values) {
  return saveProfiles({ ...loadProfiles(), [name]: values });
}

/**
 * @param {string} name
 * @returns {boolean} Whether the change was saved.
 */
export function deleteProfile(name) {
  const profiles = loadProfiles();
  delete profiles[name];
  return saveProfiles(profiles);
}
